import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Progreso de la sección de programadores, contra la base real.
 *
 * El catálogo es compartido con el panel de contenido, así que las pruebas no
 * fijan fragmentos concretos: usan el primero que devuelve la API y comparan
 * contra sus propios datos.
 */
const DOMINIO = 'prueba-progreso-programadores.test'

const { url } = await levantarServidor()

const { cuerpo: catalogo } = await pedir(`${url}/api/programadores`)
const FRAGMENTO = catalogo.data.fragmentos[0]

function autorizacion(token) {
  return { Authorization: `Bearer ${token}` }
}

/** Registra una cuenta y devuelve su access token. */
async function sesionNueva() {
  const id = randomUUID().slice(0, 8)
  const datos = {
    email: `usuario-${id}@${DOMINIO}`,
    username: `progreso_${id}`,
    password: 'contrasena-segura-123',
  }

  const { cuerpo } = await pedir(`${url}/api/auth/registro`, { metodo: 'POST', cuerpo: datos })
  return cuerpo.data.accessToken
}

function progreso(token) {
  return pedir(`${url}/api/programadores/progreso`, { cabeceras: autorizacion(token) })
}

function completar(token, fragmentoId, datos = {}) {
  return pedir(`${url}/api/programadores/${fragmentoId}/completado`, {
    metodo: 'POST',
    cabeceras: autorizacion(token),
    cuerpo: {
      wpm: 40,
      precision: 95,
      consistencia: 80,
      caracteres: 120,
      errores: 3,
      ...datos,
    },
  })
}

describe('progreso de programadores', () => {
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('exige sesión para consultar el progreso', async () => {
    const { estado } = await pedir(`${url}/api/programadores/progreso`)

    assert.equal(estado, 401)
  })

  it('empieza a cero sin prácticas', async () => {
    const token = await sesionNueva()

    const { estado, cuerpo } = await progreso(token)

    assert.equal(estado, 200)
    assert.ok(cuerpo.data.totalFragmentos >= catalogo.data.fragmentos.length)
    assert.equal(cuerpo.data.completados, 0)
    assert.equal(cuerpo.data.intentos, 0)
    assert.equal(cuerpo.data.porcentaje, 0)
    assert.equal(cuerpo.data.mejorWpm, 0)
    assert.equal(cuerpo.data.mejorPrecision, 0)
    assert.deepEqual(cuerpo.data.recientes, [])
    assert.equal(
      cuerpo.data.lenguajes.reduce((total, lenguaje) => total + lenguaje.completados, 0),
      0,
    )
  })

  it('suma intentos y conserva las mejores marcas', async () => {
    const token = await sesionNueva()

    const primera = await completar(token, FRAGMENTO.id, {
      wpm: 30,
      precision: 80,
      consistencia: 60,
    })
    const segunda = await completar(token, FRAGMENTO.id, {
      wpm: 55,
      precision: 70,
      consistencia: 90,
    })

    assert.equal(primera.estado, 200)
    assert.equal(segunda.estado, 200)

    const { cuerpo } = segunda
    assert.equal(cuerpo.data.progreso.completados, 1)
    assert.equal(cuerpo.data.progreso.intentos, 2)
    assert.equal(cuerpo.data.progreso.mejorWpm, 55)
    assert.equal(cuerpo.data.progreso.mejorPrecision, 80)
    assert.ok(cuerpo.data.progreso.ultimaPractica)

    assert.equal(cuerpo.data.progreso.recientes.length, 1)
    assert.equal(cuerpo.data.progreso.recientes[0].id, FRAGMENTO.id)
    assert.equal(cuerpo.data.progreso.recientes[0].intentos, 2)
    assert.equal(cuerpo.data.progreso.recientes[0].mejorWpm, 55)
    assert.equal(typeof cuerpo.data.progreso.recientes[0].mejorPrecision, 'number')

    const lenguaje = cuerpo.data.progreso.lenguajes.find(
      (entrada) => entrada.id === FRAGMENTO.lenguaje,
    )
    assert.equal(lenguaje.completados, 1)
  })

  it('no mezcla el progreso de dos cuentas', async () => {
    const ana = await sesionNueva()
    const luis = await sesionNueva()

    await completar(ana, FRAGMENTO.id)

    const deLuis = await progreso(luis)

    assert.equal(deLuis.cuerpo.data.completados, 0)
    assert.equal(deLuis.cuerpo.data.intentos, 0)
  })

  it('responde 404 para un fragmento inexistente', async () => {
    const token = await sesionNueva()

    const { estado, cuerpo } = await completar(token, 999999)

    assert.equal(estado, 404)
    assert.equal(cuerpo.error.codigo, 'NO_ENCONTRADO')
  })

  it('valida las métricas y el id del fragmento', async () => {
    const token = await sesionNueva()

    const wpm = await completar(token, FRAGMENTO.id, { wpm: 500 })
    const precision = await completar(token, FRAGMENTO.id, { precision: 101 })
    const id = await completar(token, 'abc')

    assert.equal(wpm.estado, 400)
    assert.equal(precision.estado, 400)
    assert.equal(id.estado, 400)
  })
})
