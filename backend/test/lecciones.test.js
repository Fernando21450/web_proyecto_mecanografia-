import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import { calcularEstrellas, objetivoWpm, objetivos } from '../src/utils/lecciones.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Lecciones y progreso, contra la base real.
 *
 * Las lecciones base vienen de la migración `002_lecciones.sql`; el panel puede
 * añadir más, así que las comprobaciones no fijan un total exacto. Cada usuario
 * de prueba lleva su propio dominio para limpiarlo en bloque al terminar (el
 * CASCADE se lleva sus completadas).
 */
const DOMINIO = 'prueba-lecciones.test'

const { url } = await levantarServidor()

const { cuerpo: listadoInicial } = await pedir(`${url}/api/lecciones`)
const LECCIONES = listadoInicial.data.lecciones

if (LECCIONES.length === 0) {
  throw new Error('No hay lecciones cargadas. Ejecuta `npm run migrate` antes de las pruebas.')
}

const PRIMERA = LECCIONES[0]
const SEGUNDA = LECCIONES[1]
// El panel puede añadir lecciones por encima del catálogo base. Para probar el
// final de la cadena se usa la última de las 50 originales, que no se retira.
const ULTIMA = LECCIONES.filter((leccion) => leccion.nivel <= 50).at(-1)

function datosNuevos() {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `leccion_${id}`,
    password: 'contrasena-segura-123',
  }
}

async function sesionNueva() {
  const datos = datosNuevos()
  const { cuerpo } = await pedir(`${url}/api/auth/registro`, { metodo: 'POST', cuerpo: datos })
  return { datos, token: cuerpo.data.accessToken, usuario: cuerpo.data.usuario }
}

function autorizacion(token) {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function listado(token = null) {
  return pedir(`${url}/api/lecciones`, { cabeceras: autorizacion(token) })
}

function detalle(id, token = null) {
  return pedir(`${url}/api/lecciones/${id}`, { cabeceras: autorizacion(token) })
}

function completar(id, token, cuerpo) {
  return pedir(`${url}/api/lecciones/${id}/completar`, {
    metodo: 'POST',
    cuerpo,
    cabeceras: autorizacion(token),
  })
}

function buscar(cuerpo, id) {
  return cuerpo.data.lecciones.find((leccion) => leccion.id === id)
}

describe('reglas de estrellas', () => {
  it('el objetivo sube con el nivel', () => {
    assert.equal(objetivoWpm(1), 17)
    assert.equal(objetivoWpm(50), 115)
    assert.equal(objetivos(1).tres.wpm, 32)
  })

  it('tres estrellas exigen velocidad y precisión', () => {
    assert.equal(calcularEstrellas(1, 32, 97), 3)
    assert.equal(calcularEstrellas(1, 100, 96.9), 2)
    assert.equal(calcularEstrellas(1, 31, 100), 2)
  })

  it('dos estrellas piden el objetivo de velocidad', () => {
    assert.equal(calcularEstrellas(1, 17, 90), 2)
    assert.equal(calcularEstrellas(1, 16, 100), 1)
  })

  it('con precisión baja no se supera la lección', () => {
    assert.equal(calcularEstrellas(1, 100, 85), 1)
    assert.equal(calcularEstrellas(1, 100, 79.9), 0)
  })
})

describe('GET /api/lecciones', () => {
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('es público y devuelve las lecciones publicadas en orden', async () => {
    const { estado, cuerpo } = await listado()

    assert.equal(estado, 200)
    assert.ok(cuerpo.data.lecciones.length >= 50)
    assert.equal(cuerpo.data.lecciones[0].nivel, 1)
    assert.ok(cuerpo.data.lecciones.at(-1).nivel >= 50)

    for (let indice = 1; indice < cuerpo.data.lecciones.length; indice++) {
      assert.ok(cuerpo.data.lecciones[indice].nivel > cuerpo.data.lecciones[indice - 1].nivel)
    }
  })

  it('sin sesión no hay progreso y la lista no arrastra el texto', async () => {
    const { cuerpo } = await listado()

    assert.equal(cuerpo.data.lecciones[0].completada, false)
    assert.equal(cuerpo.data.lecciones[0].superada, false)
    assert.equal(cuerpo.data.lecciones[0].estrellas, 0)
    assert.equal('texto' in cuerpo.data.lecciones[0], false)
  })

  it('con sesión devuelve el progreso propio, no el ajeno', async () => {
    const ana = await sesionNueva()
    const luis = await sesionNueva()

    await completar(PRIMERA.id, ana.token, { wpm: 120, precision: 100 })

    const deAna = buscar((await listado(ana.token)).cuerpo, PRIMERA.id)
    const deLuis = buscar((await listado(luis.token)).cuerpo, PRIMERA.id)

    assert.equal(deAna.completada, true)
    assert.equal(deAna.superada, true)
    assert.equal(deAna.estrellas, 3)
    assert.equal(deLuis.completada, false)
    assert.equal(deLuis.estrellas, 0)
  })
})

describe('GET /api/lecciones/:id', () => {
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('devuelve el texto, los objetivos y las lecciones vecinas', async () => {
    const { estado, cuerpo } = await detalle(PRIMERA.id)

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.leccion.nivel, 1)
    assert.ok(cuerpo.data.leccion.texto.length > 0)
    assert.equal(cuerpo.data.leccion.anterior, null)
    assert.equal(cuerpo.data.leccion.siguiente.id, SEGUNDA.id)
    assert.equal(cuerpo.data.leccion.objetivos.una.precision, 80)
    assert.equal(cuerpo.data.leccion.objetivos.dos.wpm, objetivoWpm(1))
  })

  it('el final del catálogo base enlaza con el anterior', async () => {
    const { cuerpo } = await detalle(ULTIMA.id)

    // Si otra prueba publicó una lección nueva, puede haber un siguiente mayor.
    assert.ok(
      cuerpo.data.leccion.siguiente === null ||
        cuerpo.data.leccion.siguiente.nivel > ULTIMA.nivel,
    )
    assert.ok(cuerpo.data.leccion.anterior)
  })

  it('una lección que no existe da 404', async () => {
    const { estado, cuerpo } = await detalle(999999)

    assert.equal(estado, 404)
    assert.equal(cuerpo.error.codigo, 'NO_ENCONTRADO')
  })

  it('un id que no es un número da 400', async () => {
    assert.equal((await detalle('abc')).estado, 400)
    assert.equal((await detalle(0)).estado, 400)
  })

  it('muestra las estrellas propias', async () => {
    const { token } = await sesionNueva()
    await completar(PRIMERA.id, token, { wpm: 40, precision: 95 })

    const { cuerpo } = await detalle(PRIMERA.id, token)

    assert.equal(cuerpo.data.leccion.completada, true)
    assert.equal(cuerpo.data.leccion.estrellas, 2)
  })
})

describe('POST /api/lecciones/:id/completar', () => {
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('exige sesión', async () => {
    const { estado } = await completar(PRIMERA.id, null, { wpm: 60, precision: 95 })

    assert.equal(estado, 401)
  })

  it('calcula las estrellas y marca la lección como superada', async () => {
    const { token } = await sesionNueva()
    const { estado, cuerpo } = await completar(PRIMERA.id, token, {
      wpm: 120,
      precision: 100,
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.estrellas, 3)
    assert.equal(cuerpo.data.mejoresEstrellas, 3)
    assert.equal(cuerpo.data.superada, true)
  })

  it('repetir con peor resultado no baja la mejor marca', async () => {
    const { token } = await sesionNueva()
    await completar(PRIMERA.id, token, { wpm: 400, precision: 100 })

    const { cuerpo } = await completar(PRIMERA.id, token, { wpm: 10, precision: 85 })

    assert.equal(cuerpo.data.estrellas, 1)
    assert.equal(cuerpo.data.mejoresEstrellas, 3)
    assert.equal(cuerpo.data.superada, true)
  })

  it('un intento con mala precisión no supera la lección', async () => {
    const { token } = await sesionNueva()
    const { cuerpo } = await completar(SEGUNDA.id, token, { wpm: 60, precision: 50 })

    assert.equal(cuerpo.data.estrellas, 0)
    assert.equal(cuerpo.data.mejoresEstrellas, 0)
    assert.equal(cuerpo.data.superada, false)

    // Hay intento (la fila existe), pero no está superada.
    const fila = buscar((await listado(token)).cuerpo, SEGUNDA.id)
    assert.equal(fila.completada, true)
    assert.equal(fila.superada, false)
    assert.equal(fila.estrellas, 0)
  })

  it('valida el cuerpo', async () => {
    const { token } = await sesionNueva()

    assert.equal((await completar(PRIMERA.id, token, { wpm: -1, precision: 90 })).estado, 400)
    assert.equal((await completar(PRIMERA.id, token, { wpm: 60, precision: 101 })).estado, 400)
    assert.equal((await completar(PRIMERA.id, token, {})).estado, 400)
  })

  it('una lección que no existe da 404', async () => {
    const { token } = await sesionNueva()
    const { estado, cuerpo } = await completar(999999, token, { wpm: 60, precision: 95 })

    assert.equal(estado, 404)
    assert.equal(cuerpo.error.codigo, 'NO_ENCONTRADO')
  })
})
