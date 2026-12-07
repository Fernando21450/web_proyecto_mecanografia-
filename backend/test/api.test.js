import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { levantarServidor, pedir, pedirConCrudo } from './helpers/servidor.js'

/**
 * El esqueleto de la API: que todo lo que sale por HTTP tenga la misma forma y
 * que /api/health responda de verdad.
 */
const { url } = await levantarServidor()

describe('salud', () => {
  it('GET /api/health responde 200 con la base conectada', async () => {
    const { estado, cuerpo } = await pedir(`${url}/api/health`)

    assert.equal(estado, 200)
    assert.equal(cuerpo.ok, true)
    assert.equal(cuerpo.data.status, 'ok')
    assert.equal(cuerpo.data.baseDeDatos, 'ok')
    assert.match(cuerpo.data.versionMysql, /^8\./)
  })

  it('GET / sirve el índice de endpoints', async () => {
    const { estado, cuerpo } = await pedir(`${url}/`)

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.endpoints.salud, 'GET /api/health')
  })
})

describe('forma de las respuestas', () => {
  it('toda respuesta lleva ok, data y error, los tres', async () => {
    const respuestas = [
      await pedir(`${url}/api/health`), // 200
      await pedir(`${url}/api/no-existe`), // 404
      await pedir(`${url}/no-existe-tampoco`), // 404
    ]

    for (const { cuerpo } of respuestas) {
      assert.ok('ok' in cuerpo, 'falta la clave ok')
      assert.ok('data' in cuerpo, 'falta la clave data')
      assert.ok('error' in cuerpo, 'falta la clave error')
    }
  })

  it('un error trae codigo y mensaje legible', async () => {
    const { cuerpo } = await pedir(`${url}/api/no-existe`)

    assert.equal(cuerpo.ok, false)
    assert.equal(cuerpo.data, null)
    assert.equal(cuerpo.error.codigo, 'NO_ENCONTRADO')
    // El mensaje se guardaba antes solo en error.message, que JSON.stringify no
    // serializa, y llegaba undefined.
    assert.equal(cuerpo.error.mensaje, 'No existe el endpoint GET /api/no-existe.')
  })
})

describe('errores', () => {
  it('una ruta inexistente da 404 en JSON, no en HTML', async () => {
    const { estado, cuerpo } = await pedir(`${url}/api/inventada`)

    assert.equal(estado, 404)
    assert.equal(cuerpo.error.codigo, 'NO_ENCONTRADO')
  })

  it('un método que no existe en una ruta que sí existe da 404 en JSON', async () => {
    const { estado, cuerpo } = await pedir(`${url}/api/health`, { metodo: 'POST' })

    assert.equal(estado, 404)
    assert.equal(cuerpo.error.codigo, 'NO_ENCONTRADO')
  })

  it('JSON mal formado da 400 y no revienta el servidor', async () => {
    const { estado, cuerpo } = await pedirConCrudo(`${url}/api/health`, '{ esto no es json')

    assert.equal(estado, 400)
    assert.equal(cuerpo.error.codigo, 'VALIDACION')

    // Y el servidor sigue respondiendo después del error.
    const despues = await pedir(`${url}/api/health`)
    assert.equal(despues.estado, 200)
  })
})

describe('cabeceras de seguridad', () => {
  it('helmet añade sus cabeceras y oculta la tecnología', async () => {
    const respuesta = await fetch(`${url}/api/health`)

    assert.equal(respuesta.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(respuesta.headers.get('x-frame-options'), 'SAMEORIGIN')
    assert.equal(respuesta.headers.get('x-powered-by'), null)
  })

  it('CORS permite solo el origen del frontend', async () => {
    const respuesta = await fetch(`${url}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    })

    assert.equal(respuesta.headers.get('access-control-allow-origin'), 'http://localhost:5173')
  })

  it('CORS no acepta un origen cualquiera', async () => {
    const respuesta = await fetch(`${url}/api/health`, {
      headers: { Origin: 'https://sitio-malicioso.example' },
    })

    assert.equal(respuesta.headers.get('access-control-allow-origin'), null)
  })
})
