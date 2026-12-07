import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Endpoints de tests guardados y estadísticas, contra la base real.
 *
 * Cada usuario de prueba lleva un dominio propio para poder borrarlos en bloque
 * al terminar; el `ON DELETE CASCADE` se lleva sus tests.
 */
const DOMINIO = 'prueba-tests.test'

const { url } = await levantarServidor()

function datosNuevos() {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `usuario_${id}`,
    password: 'contrasena-segura-123',
  }
}

/** Registra una cuenta y devuelve su access token y su usuario. */
async function sesionNueva() {
  const datos = datosNuevos()
  const { cuerpo } = await pedir(`${url}/api/auth/registro`, { metodo: 'POST', cuerpo: datos })
  return { datos, token: cuerpo.data.accessToken, usuario: cuerpo.data.usuario }
}

function autorizacion(token) {
  return { Authorization: `Bearer ${token}` }
}

/** Un test válido, con lo que se quiera cambiar encima. */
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

function historial(token, consulta = '') {
  return pedir(`${url}/api/tests${consulta}`, { cabeceras: autorizacion(token) })
}

function estadisticas(token) {
  return pedir(`${url}/api/estadisticas`, { cabeceras: autorizacion(token) })
}

function mapaDeCalor(token, id) {
  return pedir(`${url}/api/tests/${id}/teclado`, { cabeceras: autorizacion(token) })
}

describe('tests guardados', () => {
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  describe('POST /api/tests', () => {
    it('exige sesión', async () => {
      const { estado } = await pedir(`${url}/api/tests`, { metodo: 'POST', cuerpo: testValido() })

      assert.equal(estado, 401)
    })

    it('guarda el test y lo devuelve con id y fecha', async () => {
      const { token } = await sesionNueva()
      const { estado, cuerpo } = await guardar(token)

      assert.equal(estado, 201)
      assert.equal(cuerpo.data.test.wpm, 60)
      // Número, no la cadena "97.50": la conexión va con `decimalNumbers`.
      assert.equal(cuerpo.data.test.precision, 97.5)
      assert.equal(typeof cuerpo.data.test.id, 'number')
      assert.ok(cuerpo.data.test.created_at)
    })

    it('un WPM negativo da 400', async () => {
      const { token } = await sesionNueva()
      const { estado, cuerpo } = await guardar(token, testValido({ wpm: -10 }))

      assert.equal(estado, 400)
      assert.equal(cuerpo.error.codigo, 'VALIDACION')
    })

    it('un modo que no existe da 400', async () => {
      const { token } = await sesionNueva()
      const { estado } = await guardar(token, testValido({ modo: 'inventado' }))

      assert.equal(estado, 400)
    })

    it('una precisión mayor que 100 da 400', async () => {
      const { token } = await sesionNueva()
      const { estado } = await guardar(token, testValido({ precision: 150 }))

      assert.equal(estado, 400)
    })

    it('ignora el user_id que venga en el cuerpo', async () => {
      const victima = await sesionNueva()
      const atacante = await sesionNueva()

      // El atacante intenta guardar un test a nombre de la víctima.
      const { estado } = await guardar(atacante.token, testValido({ user_id: victima.usuario.id }))
      assert.equal(estado, 201)

      // El test aparece en el historial del atacante, no en el de la víctima.
      const delAtacante = await historial(atacante.token)
      const deLaVictima = await historial(victima.token)

      assert.equal(delAtacante.cuerpo.data.paginacion.total, 1)
      assert.equal(deLaVictima.cuerpo.data.paginacion.total, 0)
    })
  })

  describe('GET /api/tests', () => {
    it('exige sesión', async () => {
      const { estado } = await pedir(`${url}/api/tests`)

      assert.equal(estado, 401)
    })

    it('devuelve los tests del usuario, el más nuevo primero', async () => {
      const { token } = await sesionNueva()
      await guardar(token, testValido({ wpm: 40 }))
      await guardar(token, testValido({ wpm: 70 }))

      const { estado, cuerpo } = await historial(token)

      assert.equal(estado, 200)
      assert.equal(cuerpo.data.paginacion.total, 2)
      // El más nuevo (70) va primero.
      assert.equal(cuerpo.data.tests[0].wpm, 70)
      assert.equal(cuerpo.data.tests[1].wpm, 40)
    })

    it('pagina el historial', async () => {
      const { token } = await sesionNueva()
      for (const wpm of [30, 40, 50]) {
        await guardar(token, testValido({ wpm }))
      }

      const primera = await historial(token, '?limite=2&pagina=1')
      assert.equal(primera.cuerpo.data.tests.length, 2)
      assert.equal(primera.cuerpo.data.paginacion.paginas, 2)

      const segunda = await historial(token, '?limite=2&pagina=2')
      assert.equal(segunda.cuerpo.data.tests.length, 1)
    })

    it('rechaza una página que no existe', async () => {
      const { token } = await sesionNueva()
      const { estado } = await historial(token, '?pagina=0')

      assert.equal(estado, 400)
    })

    it('rechaza un límite excesivo', async () => {
      const { token } = await sesionNueva()
      const { estado } = await historial(token, '?limite=500')

      assert.equal(estado, 400)
    })

    it('no mezcla los tests de dos usuarios', async () => {
      const ana = await sesionNueva()
      const luis = await sesionNueva()

      await guardar(ana.token, testValido({ wpm: 55 }))

      const deLuis = await historial(luis.token)

      assert.equal(deLuis.cuerpo.data.paginacion.total, 0)
    })
  })

  describe('GET /api/tests/:id/teclado', () => {
    const TECLAS = [
      { tecla: 'a', pulsaciones: 10, errores: 2, tiempoMs: 1500, muestrasTiempo: 9 },
      { tecla: 'e', pulsaciones: 8, errores: 0, tiempoMs: 900, muestrasTiempo: 8 },
      { tecla: 'a', pulsaciones: 2, errores: 1, tiempoMs: 100, muestrasTiempo: 2 },
    ]

    it('exige sesión', async () => {
      const { token } = await sesionNueva()
      const { cuerpo } = await guardar(token)

      const { estado } = await mapaDeCalor('', cuerpo.data.test.id)

      assert.equal(estado, 401)
    })

    it('guarda el mapa con el test y lo devuelve en el historial', async () => {
      const { token } = await sesionNueva()
      const { cuerpo } = await guardar(token, testValido({ teclas: TECLAS }))
      const testId = cuerpo.data.test.id

      assert.equal(cuerpo.data.test.tieneTeclas, true)

      const { estado, cuerpo: mapa } = await mapaDeCalor(token, testId)

      assert.equal(estado, 200)
      assert.equal(mapa.data.test.id, testId)
      assert.equal(mapa.data.test.tieneTeclas, true)
      // Las dos entradas de `a` se fusionan en una sola fila.
      assert.equal(mapa.data.teclas.length, 2)

      const a = mapa.data.teclas.find((tecla) => tecla.tecla === 'a')
      assert.equal(a.pulsaciones, 12)
      assert.equal(a.errores, 3)
      assert.equal(a.aciertos, 9)
      assert.equal(a.precision, 75)
      assert.equal(a.tiempoMedioMs, 145)
      assert.equal(mapa.data.resumen.pulsaciones, 20)
      assert.equal(mapa.data.resumen.errores, 3)
      assert.equal(mapa.data.resumen.precision, 85)
    })

    it('marca los tests antiguos sin teclas y devuelve una lista vacía', async () => {
      const { token } = await sesionNueva()
      const { cuerpo } = await guardar(token)
      const testId = cuerpo.data.test.id

      assert.equal(cuerpo.data.test.tieneTeclas, false)

      const historialDelUsuario = await historial(token)
      assert.equal(historialDelUsuario.cuerpo.data.tests[0].tieneTeclas, false)

      const { estado, cuerpo: mapa } = await mapaDeCalor(token, testId)

      assert.equal(estado, 200)
      assert.deepEqual(mapa.data.teclas, [])
      assert.equal(mapa.data.resumen.pulsaciones, 0)
    })

    it('no deja leer el mapa de otra cuenta', async () => {
      const dueño = await sesionNueva()
      const intruso = await sesionNueva()
      const { cuerpo } = await guardar(dueño.token, testValido({ teclas: TECLAS }))

      const { estado } = await mapaDeCalor(intruso.token, cuerpo.data.test.id)

      assert.equal(estado, 404)
    })

    it('valida el id y responde 404 si no existe', async () => {
      const { token } = await sesionNueva()

      const invalido = await mapaDeCalor(token, 'abc')
      const inexistente = await mapaDeCalor(token, 999999)

      assert.equal(invalido.estado, 400)
      assert.equal(inexistente.estado, 404)
    })
  })

  describe('GET /api/estadisticas', () => {
    it('exige sesión', async () => {
      const { estado } = await pedir(`${url}/api/estadisticas`)

      assert.equal(estado, 401)
    })

    it('sin tests, todo a cero', async () => {
      const { token } = await sesionNueva()
      const { estado, cuerpo } = await estadisticas(token)

      assert.equal(estado, 200)
      assert.equal(cuerpo.data.resumen.total, 0)
      assert.equal(cuerpo.data.resumen.mejorWpm, 0)
      assert.deepEqual(cuerpo.data.porModo, [])
      assert.deepEqual(cuerpo.data.serie, [])
    })

    it('resume total, mejor marca, medias y serie', async () => {
      const { token } = await sesionNueva()
      await guardar(token, testValido({ wpm: 40, precision: 90, consistencia: 70, modo: 'tiempo' }))
      await guardar(token, testValido({ wpm: 80, precision: 100, consistencia: 90, modo: 'palabras' }))

      const { estado, cuerpo } = await estadisticas(token)

      assert.equal(estado, 200)
      assert.equal(cuerpo.data.resumen.total, 2)
      assert.equal(cuerpo.data.resumen.mejorWpm, 80)
      assert.equal(cuerpo.data.resumen.wpmMedio, 60)
      assert.equal(cuerpo.data.resumen.precisionMedia, 95)
      assert.equal(cuerpo.data.resumen.consistenciaMedia, 80)
      // Los agregados son números, no cadenas del driver.
      assert.equal(typeof cuerpo.data.resumen.wpmMedio, 'number')
      assert.equal(typeof cuerpo.data.resumen.precisionMedia, 'number')

      // Dos modos distintos, dos filas.
      assert.equal(cuerpo.data.porModo.length, 2)

      // Serie en orden cronológico: el primero guardado (40) va primero.
      assert.equal(cuerpo.data.serie.length, 2)
      assert.equal(cuerpo.data.serie[0].wpm, 40)
      assert.equal(cuerpo.data.serie[1].wpm, 80)
    })
  })
})
