import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import {
  formatearTecla,
  fusionarTeclas,
  precisionDe,
  resumenDeTeclas,
} from '../src/utils/teclado.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Análisis de teclado contra la base real.
 *
 * Cada usuario de prueba usa un dominio propio para borrarlo en bloque al
 * terminar. El `ON DELETE CASCADE` se lleva también sus estadísticas de teclas.
 */
const DOMINIO = 'prueba-teclado.test'

const { url } = await levantarServidor()

function datosNuevos() {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `teclado_${id}`,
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

function testValido(extra = {}) {
  return {
    wpm: 60,
    precision: 97.5,
    consistencia: 82.3,
    modo: 'tiempo',
    duracion: 30,
    caracteres: 150,
    errores: 4,
    ...extra,
  }
}

function guardar(token, cuerpo = testValido()) {
  return pedir(`${url}/api/tests`, { metodo: 'POST', cuerpo, cabeceras: autorizacion(token) })
}

function analisis(token) {
  return pedir(`${url}/api/teclado`, { cabeceras: autorizacion(token) })
}

function buscar(teclas, tecla) {
  return teclas.find((entrada) => entrada.tecla === tecla)
}

const TECLAS = [
  { tecla: 'a', pulsaciones: 10, errores: 2, tiempoMs: 1500, muestrasTiempo: 9 },
  { tecla: 'e', pulsaciones: 20, errores: 0, tiempoMs: 3000, muestrasTiempo: 19 },
  { tecla: ' ', pulsaciones: 5, errores: 0 },
]

describe('reglas puras del análisis', () => {
  it('fusiona las entradas repetidas de una misma tecla', () => {
    const fusionadas = fusionarTeclas([
      { tecla: 'a', pulsaciones: 3, errores: 1, tiempoMs: 300, muestrasTiempo: 2 },
      { tecla: 'b', pulsaciones: 4, errores: 0 },
      { tecla: 'a', pulsaciones: 2, errores: 1, tiempoMs: 200, muestrasTiempo: 2 },
    ])

    assert.equal(fusionadas.length, 2)

    const a = fusionadas.find((tecla) => tecla.tecla === 'a')
    assert.deepEqual(a, {
      tecla: 'a',
      pulsaciones: 5,
      errores: 2,
      tiempoMs: 500,
      muestrasTiempo: 4,
    })

    const b = fusionadas.find((tecla) => tecla.tecla === 'b')
    assert.equal(b.tiempoMs, 0)
    assert.equal(b.muestrasTiempo, 0)
  })

  it('calcula la precisión con dos decimales', () => {
    assert.equal(precisionDe(35, 2), 94.29)
    assert.equal(precisionDe(10, 0), 100)
    assert.equal(precisionDe(0, 0), 0)
  })

  it('formatea una tecla y deja el tiempo en null si no hay muestras', () => {
    const conTiempo = formatearTecla({
      tecla: 'a',
      pulsaciones: 10,
      errores: 2,
      tiempo_ms: 1500,
      muestras_tiempo: 9,
    })

    assert.deepEqual(conTiempo, {
      tecla: 'a',
      pulsaciones: 10,
      aciertos: 8,
      errores: 2,
      precision: 80,
      tiempoMedioMs: 167,
      muestrasTiempo: 9,
    })

    const sinTiempo = formatearTecla({ tecla: ' ', pulsaciones: 5, errores: 0 })
    assert.equal(sinTiempo.tiempoMedioMs, null)
    assert.equal(sinTiempo.precision, 100)
  })

  it('pondera el tiempo medio por muestras, no por teclas', () => {
    const resumen = resumenDeTeclas([
      formatearTecla({ tecla: 'a', pulsaciones: 10, errores: 2, tiempoMs: 1500, muestrasTiempo: 9 }),
      formatearTecla({ tecla: 'e', pulsaciones: 20, errores: 0, tiempoMs: 3000, muestrasTiempo: 19 }),
      formatearTecla({ tecla: ' ', pulsaciones: 5, errores: 0 }),
    ])

    assert.deepEqual(resumen, {
      pulsaciones: 35,
      aciertos: 33,
      errores: 2,
      precision: 94.29,
      teclasMedidas: 3,
      tiempoMedioMs: 161,
    })

    assert.equal(resumenDeTeclas([]).tiempoMedioMs, null)
  })
})

describe('GET /api/teclado', () => {
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('exige sesión', async () => {
    const { estado } = await analisis(null)

    assert.equal(estado, 401)
  })

  it('un usuario nuevo empieza sin datos', async () => {
    const { token } = await sesionNueva()
    const { estado, cuerpo } = await analisis(token)

    assert.equal(estado, 200)
    assert.deepEqual(cuerpo.data, {
      resumen: {
        pulsaciones: 0,
        aciertos: 0,
        errores: 0,
        precision: 0,
        teclasMedidas: 0,
        tiempoMedioMs: null,
      },
      teclas: [],
    })
  })

  it('guarda las teclas de un test y calcula el análisis', async () => {
    const { token } = await sesionNueva()
    const { estado } = await guardar(token, testValido({ teclas: TECLAS }))
    assert.equal(estado, 201)

    const { cuerpo } = await analisis(token)
    const { resumen, teclas } = cuerpo.data

    assert.equal(resumen.pulsaciones, 35)
    assert.equal(resumen.aciertos, 33)
    assert.equal(resumen.errores, 2)
    assert.equal(resumen.precision, 94.29)
    assert.equal(resumen.teclasMedidas, 3)
    assert.equal(resumen.tiempoMedioMs, 161)

    assert.deepEqual(
      teclas.map((entrada) => entrada.tecla),
      ['a', 'e', ' '],
    )

    assert.deepEqual(buscar(teclas, 'a'), {
      tecla: 'a',
      pulsaciones: 10,
      aciertos: 8,
      errores: 2,
      precision: 80,
      tiempoMedioMs: 167,
      muestrasTiempo: 9,
    })
    assert.equal(buscar(teclas, 'e').precision, 100)
    assert.equal(buscar(teclas, ' ').tiempoMedioMs, null)
  })

  it('acumula varias sesiones sobre la misma tecla', async () => {
    const { token } = await sesionNueva()

    await guardar(token, testValido({ teclas: TECLAS }))
    await guardar(
      token,
      testValido({
        teclas: [{ tecla: 'a', pulsaciones: 5, errores: 1, tiempoMs: 800, muestrasTiempo: 4 }],
      }),
    )

    const { cuerpo } = await analisis(token)
    const a = buscar(cuerpo.data.teclas, 'a')

    assert.equal(a.pulsaciones, 15)
    assert.equal(a.errores, 3)
    assert.equal(a.precision, 80)
    assert.equal(a.tiempoMedioMs, 177)
    assert.equal(cuerpo.data.resumen.pulsaciones, 40)
    assert.equal(cuerpo.data.resumen.precision, 92.5)
    assert.equal(cuerpo.data.resumen.tiempoMedioMs, 166)
  })

  it('fusiona teclas repetidas dentro de la misma petición', async () => {
    const { token } = await sesionNueva()

    await guardar(
      token,
      testValido({
        teclas: [
          { tecla: 'x', pulsaciones: 4, errores: 1, tiempoMs: 400, muestrasTiempo: 3 },
          { tecla: 'x', pulsaciones: 6, errores: 0, tiempoMs: 600, muestrasTiempo: 5 },
        ],
      }),
    )

    const { cuerpo } = await analisis(token)
    const x = buscar(cuerpo.data.teclas, 'x')

    assert.equal(cuerpo.data.teclas.length, 1)
    assert.equal(x.pulsaciones, 10)
    assert.equal(x.errores, 1)
    assert.equal(x.tiempoMedioMs, 125)
    assert.equal(x.precision, 90)
  })

  it('no falla si el cliente no manda teclas', async () => {
    const { token } = await sesionNueva()
    const { estado } = await guardar(token)

    assert.equal(estado, 201)

    const { cuerpo } = await analisis(token)
    assert.deepEqual(cuerpo.data.teclas, [])
  })

  it('las lecciones también alimentan el análisis', async () => {
    const { token } = await sesionNueva()
    const { cuerpo: listado } = await pedir(`${url}/api/lecciones`)
    const leccion = listado.data.lecciones[0]

    const { estado } = await pedir(`${url}/api/lecciones/${leccion.id}/completar`, {
      metodo: 'POST',
      cuerpo: {
        wpm: 90,
        precision: 97,
        teclas: [{ tecla: 'l', pulsaciones: 5, errores: 1, tiempoMs: 500, muestrasTiempo: 4 }],
      },
      cabeceras: autorizacion(token),
    })
    assert.equal(estado, 200)

    const { cuerpo } = await analisis(token)
    const l = buscar(cuerpo.data.teclas, 'l')

    assert.equal(l.pulsaciones, 5)
    assert.equal(l.errores, 1)
    assert.equal(l.precision, 80)
    assert.equal(l.tiempoMedioMs, 125)
  })

  it('separa mayúsculas y acentos de la letra base', async () => {
    const { token } = await sesionNueva()

    await guardar(
      token,
      testValido({
        teclas: [
          { tecla: 'a', pulsaciones: 2, errores: 0, tiempoMs: 200, muestrasTiempo: 1 },
          { tecla: 'A', pulsaciones: 3, errores: 1, tiempoMs: 300, muestrasTiempo: 2 },
          { tecla: 'á', pulsaciones: 4, errores: 2, tiempoMs: 400, muestrasTiempo: 3 },
        ],
      }),
    )

    const { cuerpo } = await analisis(token)

    // Con la collation general de la base, las tres acabarían en una sola fila.
    assert.deepEqual(
      cuerpo.data.teclas.map((entrada) => entrada.tecla).sort(),
      ['A', 'a', 'á'],
    )
  })

  it('aísla las estadísticas entre usuarios', async () => {
    const primero = await sesionNueva()
    const segundo = await sesionNueva()

    await guardar(primero.token, testValido({ teclas: TECLAS }))

    const { cuerpo } = await analisis(segundo.token)
    assert.deepEqual(cuerpo.data.teclas, [])
    assert.equal(cuerpo.data.resumen.pulsaciones, 0)
  })

  it('valida la forma de las teclas', async () => {
    const { token } = await sesionNueva()

    const casos = [
      testValido({ teclas: [{ tecla: 'a', pulsaciones: 2, errores: 3 }] }),
      testValido({ teclas: [{ tecla: '', pulsaciones: 1, errores: 0 }] }),
      testValido({ teclas: [{ tecla: 'a', pulsaciones: 0, errores: 0 }] }),
      testValido({ teclas: [{ tecla: 'a', pulsaciones: 1, errores: 0, muestrasTiempo: 2 }] }),
      testValido({ teclas: [{ tecla: 'a', pulsaciones: 1, errores: 0, tiempoMs: -1 }] }),
      testValido({ teclas: [{ tecla: '\n', pulsaciones: 1, errores: 0 }] }),
      testValido({
        teclas: Array.from({ length: 201 }, (_, indice) => ({
          tecla: String.fromCharCode(33 + indice),
          pulsaciones: 1,
          errores: 0,
        })),
      }),
    ]

    for (const cuerpo of casos) {
      const { estado } = await guardar(token, cuerpo)
      assert.equal(estado, 400, JSON.stringify(cuerpo.teclas?.slice(0, 2)))
    }
  })

  it('valida también las teclas de una lección', async () => {
    const { token } = await sesionNueva()
    const { cuerpo: listado } = await pedir(`${url}/api/lecciones`)
    const leccion = listado.data.lecciones[0]

    const { estado } = await pedir(`${url}/api/lecciones/${leccion.id}/completar`, {
      metodo: 'POST',
      cuerpo: {
        wpm: 90,
        precision: 97,
        teclas: [{ tecla: 'l', pulsaciones: 1, errores: 2 }],
      },
      cabeceras: autorizacion(token),
    })

    assert.equal(estado, 400)
  })
})
