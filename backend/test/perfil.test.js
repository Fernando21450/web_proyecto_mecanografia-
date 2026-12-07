import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import { DEFINICIONES, evaluarLogros } from '../src/utils/logros.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Perfil, rachas y logros, contra la base real.
 *
 * Cada usuario de prueba lleva su dominio para borrarlo en bloque al terminar.
 * Las rachas se montan insertando tests con fechas desplazadas: guardar un test
 * por la API siempre lo pondría en el día de hoy y no dejaría probar los cortes.
 */
const DOMINIO = 'prueba-perfil.test'

const { url } = await levantarServidor()

function datosNuevos() {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `perfil_${id}`,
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

function perfil(token, consulta = '') {
  return pedir(`${url}/api/perfil${consulta}`, { cabeceras: autorizacion(token) })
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

function codigos(logros) {
  return logros.map((logro) => logro.codigo)
}

function buscar(logros, codigo) {
  return logros.find((logro) => logro.codigo === codigo)
}

/**
 * Inserta un test sin pasar por la API, con la fecha en el día indicado.
 *
 * La hora fija (12:00) evita que un test quede justo en el cambio de día. El
 * `desfase` de las peticiones de estas pruebas es 0, así que el día del test y
 * el día que compara la racha salen del mismo `CURDATE()`.
 */
async function insertarTest(userId, diasAtras, extra = {}) {
  const datos = {
    wpm: 40,
    precision: 96,
    consistencia: 80,
    modo: 'tiempo',
    duracion: 30,
    caracteres: 120,
    errores: 2,
    ...extra,
  }

  await ejecutar(
    `INSERT INTO tests
       (user_id, wpm, precision_, consistencia, modo, duracion, caracteres, errores, idioma, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'es',
             DATE_SUB(CURDATE(), INTERVAL ? DAY) + INTERVAL 12 HOUR)`,
    [
      userId,
      datos.wpm,
      datos.precision,
      datos.consistencia,
      datos.modo,
      datos.duracion,
      datos.caracteres,
      datos.errores,
      diasAtras,
    ],
  )
}

describe('reglas de logros', () => {
  const base = {
    totalTests: 0,
    mejorWpm: 0,
    mejorPrecision: 0,
    mejorConsistencia: 0,
    caracteresTotales: 0,
    modos: 0,
    testsPerfectos: 0,
    testsSinErrores: 0,
    rachaActual: 0,
    rachaMejor: 0,
  }

  it('sin actividad no otorga nada', () => {
    assert.deepEqual(evaluarLogros(base), [])
  })

  it('otorga solo los umbrales alcanzados', () => {
    const ganados = evaluarLogros({
      ...base,
      totalTests: 10,
      mejorWpm: 60,
      mejorPrecision: 100,
      mejorConsistencia: 90,
      caracteresTotales: 10000,
      modos: 2,
      testsPerfectos: 1,
      testsSinErrores: 1,
      rachaMejor: 7,
    })

    for (const codigo of [
      'primer_test',
      'tests_10',
      'wpm_40',
      'wpm_60',
      'precision_100',
      'consistencia_90',
      'sin_errores',
      'racha_3',
      'racha_7',
      'ambos_modos',
      'caracteres_10000',
    ]) {
      assert.ok(ganados.includes(codigo), `Falta el logro ${codigo}`)
    }

    assert.ok(!ganados.includes('tests_50'))
    assert.ok(!ganados.includes('wpm_80'))
    assert.ok(!ganados.includes('racha_30'))
  })
})

describe('perfil y logros', () => {
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  describe('GET /api/perfil', () => {
    it('exige sesión', async () => {
      const { estado } = await perfil(null)

      assert.equal(estado, 401)
    })

    it('un usuario nuevo empieza sin racha y sin logros', async () => {
      const { token, usuario } = await sesionNueva()
      const { estado, cuerpo } = await perfil(token)

      assert.equal(estado, 200)
      assert.equal(cuerpo.data.usuario.id, usuario.id)
      assert.equal(cuerpo.data.usuario.username, usuario.username)
      assert.ok(cuerpo.data.usuario.email)
      assert.equal(cuerpo.data.usuario.password_hash, undefined)

      assert.deepEqual(cuerpo.data.racha, {
        actual: 0,
        mejor: 0,
        diasConTests: 0,
        ultimoDia: null,
      })

      assert.equal(cuerpo.data.resumen.totalTests, 0)
      assert.equal(cuerpo.data.resumen.leccionesSuperadas, 0)
      assert.ok(cuerpo.data.resumen.totalLecciones >= 50)

      assert.equal(cuerpo.data.logros.length, DEFINICIONES.length)
      assert.ok(cuerpo.data.logros.every((logro) => logro.obtenido === false))
    })

    it('el catálogo de la base coincide con las definiciones', async () => {
      const { token } = await sesionNueva()
      const { cuerpo } = await perfil(token)
      const enBase = new Set(codigos(cuerpo.data.logros))

      for (const { codigo } of DEFINICIONES) {
        assert.ok(enBase.has(codigo), `Falta el logro ${codigo} en 003_logros.sql`)
      }
    })

    it('valida el desfase horario', async () => {
      const { token } = await sesionNueva()

      assert.equal((await perfil(token, '?desfase=9999')).estado, 400)
      assert.equal((await perfil(token, '?desfase=abc')).estado, 400)
      assert.equal((await perfil(token, '?desfase=240')).estado, 200)
    })
  })

  describe('guardado de tests', () => {
    it('devuelve los logros recién ganados', async () => {
      const { token } = await sesionNueva()
      const { estado, cuerpo } = await guardar(token)

      assert.equal(estado, 201)

      const ganados = codigos(cuerpo.data.logrosNuevos)

      assert.ok(ganados.includes('primer_test'))
      assert.ok(ganados.includes('wpm_40'))
      assert.ok(ganados.includes('wpm_60'))

      for (const logro of cuerpo.data.logrosNuevos) {
        assert.ok(logro.nombre)
        assert.ok(logro.descripcion)
      }
    })

    it('no repite los logros ya obtenidos', async () => {
      const { token } = await sesionNueva()

      const primero = await guardar(token)
      assert.ok(codigos(primero.cuerpo.data.logrosNuevos).includes('primer_test'))

      const segundo = await guardar(token)
      assert.deepEqual(segundo.cuerpo.data.logrosNuevos, [])
    })

    it('otorga precisión, consistencia y ambos modos', async () => {
      const { token } = await sesionNueva()

      const primero = await guardar(
        token,
        testValido({
          wpm: 30,
          precision: 100,
          consistencia: 95,
          caracteres: 60,
          errores: 0,
          modo: 'tiempo',
        }),
      )
      const ganadosPrimero = codigos(primero.cuerpo.data.logrosNuevos)

      for (const codigo of ['primer_test', 'precision_100', 'consistencia_90', 'sin_errores']) {
        assert.ok(ganadosPrimero.includes(codigo), `Falta el logro ${codigo}`)
      }
      assert.ok(!ganadosPrimero.includes('wpm_40'))

      const segundo = await guardar(
        token,
        testValido({ modo: 'palabras', duracion: 0 }),
      )
      const ganadosSegundo = codigos(segundo.cuerpo.data.logrosNuevos)

      assert.ok(ganadosSegundo.includes('ambos_modos'))
      assert.ok(ganadosSegundo.includes('wpm_40'))
      assert.ok(ganadosSegundo.includes('wpm_60'))
      assert.ok(!ganadosSegundo.includes('primer_test'))
    })
  })

  describe('rachas', () => {
    it('cuenta hoy y ayer como racha actual', async () => {
      const { token, usuario } = await sesionNueva()
      await insertarTest(usuario.id, 0)
      await insertarTest(usuario.id, 1)

      const { cuerpo } = await perfil(token)

      assert.equal(cuerpo.data.racha.actual, 2)
      assert.equal(cuerpo.data.racha.mejor, 2)
      assert.equal(cuerpo.data.racha.diasConTests, 2)
      assert.match(cuerpo.data.racha.ultimoDia, /^\d{4}-\d{2}-\d{2}$/)
    })

    it('conserva la mejor racha aunque la actual se corte', async () => {
      const { token, usuario } = await sesionNueva()
      for (const dias of [0, 1, 4, 5, 6]) {
        await insertarTest(usuario.id, dias)
      }

      const { cuerpo } = await perfil(token)

      assert.equal(cuerpo.data.racha.actual, 2)
      assert.equal(cuerpo.data.racha.mejor, 3)
      assert.equal(cuerpo.data.racha.diasConTests, 5)
    })

    it('la racha sigue viva si el último test fue ayer', async () => {
      const { token, usuario } = await sesionNueva()
      await insertarTest(usuario.id, 1)

      const { cuerpo } = await perfil(token)

      assert.equal(cuerpo.data.racha.actual, 1)
      assert.equal(cuerpo.data.racha.mejor, 1)
    })

    it('sin test de hoy ni de ayer, la racha actual es cero', async () => {
      const { token, usuario } = await sesionNueva()
      for (const dias of [2, 3, 4]) {
        await insertarTest(usuario.id, dias)
      }

      const { cuerpo } = await perfil(token)

      assert.equal(cuerpo.data.racha.actual, 0)
      assert.equal(cuerpo.data.racha.mejor, 3)
      assert.equal(cuerpo.data.racha.diasConTests, 3)
    })
  })

  describe('sincronización y resumen', () => {
    it('sincroniza los logros al abrir el perfil', async () => {
      const { token, usuario } = await sesionNueva()

      // Sin pasar por la API: si se otorgan, es porque el perfil los evaluó.
      await insertarTest(usuario.id, 0, {
        wpm: 50,
        precision: 100,
        consistencia: 95,
        caracteres: 100,
        errores: 0,
      })

      const { cuerpo } = await perfil(token)

      for (const codigo of [
        'primer_test',
        'precision_100',
        'consistencia_90',
        'sin_errores',
        'wpm_40',
      ]) {
        const logro = buscar(cuerpo.data.logros, codigo)
        assert.equal(logro.obtenido, true, `No se otorgó ${codigo}`)
        assert.ok(logro.obtenidoEl)
      }
    })

    it('resume los tests y las lecciones superadas', async () => {
      const { token } = await sesionNueva()
      await guardar(
        token,
        testValido({ wpm: 70, precision: 98, consistencia: 85, caracteres: 200 }),
      )

      const { cuerpo: listado } = await pedir(`${url}/api/lecciones`)
      const leccion = listado.data.lecciones[0]

      const { estado } = await pedir(`${url}/api/lecciones/${leccion.id}/completar`, {
        metodo: 'POST',
        cuerpo: { wpm: 120, precision: 100 },
        cabeceras: autorizacion(token),
      })
      assert.equal(estado, 200)

      const { cuerpo } = await perfil(token)

      assert.equal(cuerpo.data.resumen.totalTests, 1)
      assert.equal(cuerpo.data.resumen.mejorWpm, 70)
      assert.equal(cuerpo.data.resumen.precisionMedia, 98)
      assert.equal(cuerpo.data.resumen.caracteresTotales, 200)
      assert.equal(cuerpo.data.resumen.leccionesSuperadas, 1)
      assert.equal(cuerpo.data.resumen.estrellas, 3)
      assert.ok(cuerpo.data.resumen.totalLecciones >= 50)
    })
  })
})
