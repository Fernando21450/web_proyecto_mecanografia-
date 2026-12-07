import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, describe, it } from 'node:test'

import express from 'express'

import { limitadorSensible } from '../src/middlewares/limitadores.js'
import { errorHandler } from '../src/middlewares/errorHandler.js'
import { pedir } from './helpers/servidor.js'

/**
 * El limitador de los endpoints sensibles.
 *
 * Se prueba contra una app propia, y no contra `crearApp()`, porque el limitador
 * es una instancia compartida: montarlo en dos apps a la vez es justo lo que
 * hace que express-rate-limit avise del almacén de memoria compartido.
 */
const { url } = await (async () => {
  const app = express()

  // Imprescindible, y no por decoración: el limitador lee `req.body.email` para
  // contar por email. Sin el analizador de cuerpos llega `undefined` y todas las
  // peticiones comparten clave, con lo que bloquear un email deja bloqueada a
  // toda la oficina. En `crearApp()` el orden es el mismo: express.json() antes
  // que las rutas.
  app.use(express.json())

  app.post('/login', limitadorSensible, (req, res) => {
    res.json({ ok: true, data: null, error: null })
  })
  app.use(errorHandler)

  const servidor = app.listen(0)
  await once(servidor, 'listening')

  after(() => {
    servidor.close()
  })

  return { url: `http://127.0.0.1:${servidor.address().port}` }
})()

describe('limitador de endpoints sensibles', () => {
  it('deja pasar los primeros intentos', async () => {
    const { estado } = await pedir(`${url}/login`, {
      metodo: 'POST',
      cuerpo: { email: 'ana@ejemplo.com' },
    })

    assert.equal(estado, 200)
  })

  it('a partir del décimo intento bloquea con 429 y el JSON esperado', async () => {
    // El límite es de 10 por cada 15 minutos. El primer test ya gastó uno, así
    // que se mandan 12 más y tiene que aparecer el 429.
    let ultimo

    for (let intento = 0; intento < 12; intento++) {
      ultimo = await pedir(`${url}/login`, {
        metodo: 'POST',
        cuerpo: { email: 'ana@ejemplo.com' },
      })
    }

    assert.equal(ultimo.estado, 429)
    assert.equal(ultimo.cuerpo.ok, false)
    assert.equal(ultimo.cuerpo.error.codigo, 'DEMASIADAS_PETICIONES')
    assert.ok(ultimo.cuerpo.error.mensaje)
  })

  it('el bloqueo cuenta por email, no solo por IP', async () => {
    // Otra persona en la misma oficina tiene la misma IP, pero si intenta
    // registrarse con su propio email debe poder: bloquear un email concreto no
    // puede dejar sin servicio a toda la NAT.
    const { estado } = await pedir(`${url}/login`, {
      metodo: 'POST',
      cuerpo: { email: 'otro@ejemplo.com' },
    })

    assert.equal(estado, 200)
  })

  it('devuelve las cabeceras de límite para que el frontend pueda avisar', async () => {
    const respuesta = await fetch(`${url}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ana@ejemplo.com' }),
    })

    assert.ok(respuesta.headers.get('ratelimit-policy'), 'falta RateLimit-Policy')
    assert.ok(respuesta.headers.get('ratelimit'), 'falta RateLimit')
  })
})
