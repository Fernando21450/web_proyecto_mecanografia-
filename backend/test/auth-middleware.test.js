import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { after, before, describe, it } from 'node:test'

import express from 'express'

import { cerrarPool, consultarUno, ejecutar } from '../src/db/queries.js'
import { autenticacionOpcional, requiereAutenticacion } from '../src/middlewares/auth.js'
import { errorHandler } from '../src/middlewares/errorHandler.js'
import { firmarTokenAcceso } from '../src/services/tokens.js'
import { pedir } from './helpers/servidor.js'

/**
 * El middleware de autenticación, contra la base de datos de verdad.
 *
 * Se monta en una app mínima en vez de usar `crearApp()` porque las rutas
 * protegidas todavía no existen: la Fase 0 solo entrega el esqueleto. Lo que se
 * prueba aquí es el middleware, que es lo que usarán esas rutas.
 */

let url
let servidor

/** Emails creados durante la prueba, para borrarlos al terminar. */
const creados = []

/**
 * Crea un usuario en la base y devuelve su fila.
 *
 * Cada usuario lleva un email propio porque `usuarios.email` es único: con un
 * email compartido, la segunda inserción fallaría y el fallo parecería un
 * problema del middleware en vez de un choque de datos.
 */
async function crearUsuario() {
  const email = `prueba-${randomUUID()}@ejemplo.com`
  const username = `prueba_${randomUUID().slice(0, 8)}`
  // No es un hash real: lo que importa es que la columna exista y que nunca se
  // devuelva al cliente.
  const passwordHash = '$2b$12$abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ012'

  const { insertId } = await ejecutar(
    'INSERT INTO usuarios (email, username, password_hash) VALUES (?, ?, ?)',
    [email, username, passwordHash],
  )

  creados.push({ id: insertId, email })

  return { id: insertId, email, username }
}

before(async () => {
  const app = express()

  app.get('/privado', requiereAutenticacion, (req, res) => {
    res.json({ ok: true, data: { usuario: req.user }, error: null })
  })

  app.get('/opcional', autenticacionOpcional, (req, res) => {
    res.json({ ok: true, data: { hayUsuario: Boolean(req.user) }, error: null })
  })

  app.use(errorHandler)

  servidor = app.listen(0)
  await once(servidor, 'listening')
  url = `http://127.0.0.1:${servidor.address().port}`
})

// Va arriba y no dentro del `before`: un `after` registrado desde un hook se
// ejecuta justo después de ese hook, y cerraba el servidor antes de que
// empezara el primer test.
after(async () => {
  servidor.close()
  await once(servidor, 'close')

  for (const { id } of creados) {
    await ejecutar('DELETE FROM usuarios WHERE id = ?', [id])
  }

  await cerrarPool()
})

describe('requiereAutenticacion', () => {
  it('sin cabecera Authorization responde 401', async () => {
    const { estado, cuerpo } = await pedir(`${url}/privado`)

    assert.equal(estado, 401)
    assert.equal(cuerpo.error.codigo, 'NO_AUTORIZADO')
  })

  it('con una cabecera que no es Bearer responde 401', async () => {
    const { estado, cuerpo } = await pedir(`${url}/privado`, {
      cabeceras: { Authorization: 'Basic dXNlcjpwYXNz' },
    })

    assert.equal(estado, 401)
    assert.match(cuerpo.error.mensaje, /Bearer/)
  })

  it('con un token que no existe da 401', async () => {
    const { estado } = await pedir(`${url}/privado`, {
      cabeceras: { Authorization: 'Bearer inventado' },
    })

    assert.equal(estado, 401)
  })

  it('con un token válido deja el usuario en req.user', async () => {
    const usuario = await crearUsuario()
    const token = firmarTokenAcceso(usuario)

    const { estado, cuerpo } = await pedir(`${url}/privado`, {
      cabeceras: { Authorization: `Bearer ${token}` },
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.usuario.id, usuario.id)
    assert.equal(cuerpo.data.usuario.email, usuario.email)
  })

  it('nunca devuelve el hash de la contraseña', async () => {
    const usuario = await crearUsuario()
    const token = firmarTokenAcceso(usuario)

    const { cuerpo } = await pedir(`${url}/privado`, {
      cabeceras: { Authorization: `Bearer ${token}` },
    })

    assert.equal('password_hash' in cuerpo.data.usuario, false)
  })

  it('un token válido de un usuario borrado da 401', async () => {
    // El token lo firma nuestro servidor, así que sigue siendo criptográficamente
    // válido. Si solo nos limitáramos a comprobar la firma, esta cuenta
    // conservaría el acceso durante los 15 minutos de vigencia del token, y
    // otros siete días con el refresh.
    const usuario = await crearUsuario()
    const token = firmarTokenAcceso(usuario)

    await ejecutar('DELETE FROM usuarios WHERE id = ?', [usuario.id])

    const { estado, cuerpo } = await pedir(`${url}/privado`, {
      cabeceras: { Authorization: `Bearer ${token}` },
    })

    assert.equal(estado, 401)
    assert.equal(cuerpo.error.codigo, 'NO_AUTORIZADO')
  })

  it('el usuario borrado de verdad no está en la base', async () => {
    const usuario = await crearUsuario()
    await ejecutar('DELETE FROM usuarios WHERE id = ?', [usuario.id])

    const fila = await consultarUno('SELECT id FROM usuarios WHERE id = ?', [usuario.id])

    assert.equal(fila, null)
  })
})

describe('autenticacionOpcional', () => {
  it('sin token no da error, simplemente no hay usuario', async () => {
    const { estado, cuerpo } = await pedir(`${url}/opcional`)

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.hayUsuario, false)
  })

  it('con un token no válido tampoco da error', async () => {
    const { estado, cuerpo } = await pedir(`${url}/opcional`, {
      cabeceras: { Authorization: 'Bearer lo-que-sea' },
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.hayUsuario, false)
  })

  it('con token válido sí reconoce al usuario', async () => {
    const usuario = await crearUsuario()
    const token = firmarTokenAcceso(usuario)

    const { estado, cuerpo } = await pedir(`${url}/opcional`, {
      cabeceras: { Authorization: `Bearer ${token}` },
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.hayUsuario, true)
  })
})
