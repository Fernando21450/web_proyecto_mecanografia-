import {
  consultar,
  consultarUno,
  ejecutarEn,
  enTransaccion,
} from '../db/queries.js'
import { formatearTecla, fusionarTeclas, resumenDeTeclas } from '../utils/teclado.js'
import { sincronizarLogros } from './perfil.service.js'
import { registrarTeclas } from './teclado.service.js'


const COLUMNAS = `id, wpm, precision_ AS \`precision\`, consistencia, modo, duracion,
  caracteres, errores, created_at,
  EXISTS(SELECT 1 FROM tests_teclas tt WHERE tt.test_id = tests.id) AS tieneTeclas`

/** MySQL devuelve EXISTS como 0/1; el cliente espera un booleano. */
function normalizarTest(fila) {
  if (!fila) return fila
  return { ...fila, tieneTeclas: Boolean(fila.tieneTeclas) }
}

export async function guardarTest(userId, datos) {
  const { insertId } = await enTransaccion(async (conexion) => {
    const resultado = await ejecutarEn(
      conexion,
      `INSERT INTO tests
         (user_id, wpm, precision_, consistencia, modo, duracion, caracteres, errores, idioma)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'es')`,
      [
        userId,
        datos.wpm,
        datos.precision,
        datos.consistencia,
        datos.modo,
        datos.duracion,
        datos.caracteres,
        datos.errores,
      ],
    )

    const teclas = fusionarTeclas(datos.teclas)
    if (teclas.length > 0) {
      const marcadores = teclas.map(() => '(?, ?, ?, ?, ?, ?)').join(', ')
      const parametros = teclas.flatMap((tecla) => [
        resultado.insertId,
        tecla.tecla,
        tecla.pulsaciones,
        tecla.errores,
        tecla.tiempoMs,
        tecla.muestrasTiempo,
      ])

      await ejecutarEn(
        conexion,
        `INSERT INTO tests_teclas
           (test_id, tecla, pulsaciones, errores, tiempo_ms, muestras_tiempo)
         VALUES ${marcadores}`,
        parametros,
      )
    }

    return resultado
  })

  const test = normalizarTest(
    await consultarUno(`SELECT ${COLUMNAS} FROM tests WHERE id = ?`, [insertId]),
  )

  try {
    await registrarTeclas(userId, datos.teclas)
  } catch (error) {
    // El test ya está guardado y las teclas agregadas son un extra. No
    // convertimos un fallo del análisis en un fallo de la petición.
    console.error('No se pudieron guardar las estadísticas de teclado:', error)
  }

  let logrosNuevos = []
  try {
    logrosNuevos = await sincronizarLogros(userId, datos.desfase ?? 0)
  } catch (error) {
    console.error('No se pudieron evaluar los logros:', error)
  }

  return { test, logrosNuevos }
}


export async function listarTests(userId, { pagina, limite }) {
  const desplazamiento = (pagina - 1) * limite

  const filas = await consultar(
    `SELECT ${COLUMNAS}
     FROM tests
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [userId, limite, desplazamiento],
  )

  const { total } = await consultarUno(
    'SELECT COUNT(*) AS total FROM tests WHERE user_id = ?',
    [userId],
  )

  // COUNT(*) es BIGINT y el driver lo entrega como cadena (para no perder
  // precisión); aquí el número de tests cabe de sobra en un Number.
  const totalNumerico = Number(total)

  return {
    tests: filas.map(normalizarTest),
    total: totalNumerico,
    pagina,
    limite,
    paginas: Math.max(1, Math.ceil(totalNumerico / limite)),
  }
}

export async function obtenerMapaCalorTest(userId, testId) {
  const test = await consultarUno(
    `SELECT ${COLUMNAS}
     FROM tests
     WHERE id = ? AND user_id = ?`,
    [testId, userId],
  )

  if (!test) return null

  const filas = await consultar(
    `SELECT tecla, pulsaciones, errores, tiempo_ms, muestras_tiempo
     FROM tests_teclas
     WHERE test_id = ?
     ORDER BY (errores / pulsaciones) DESC, errores DESC, pulsaciones DESC, tecla ASC`,
    [testId],
  )

  const teclas = filas.map(formatearTecla)

  return {
    test: normalizarTest(test),
    teclas,
    resumen: resumenDeTeclas(teclas),
  }
}


export async function obtenerEstadisticas(userId) {
  const bruto = await consultarUno(
    `SELECT
       COUNT(*)                              AS total,
       COALESCE(MAX(wpm), 0)                 AS mejorWpm,
       COALESCE(ROUND(AVG(wpm)), 0)          AS wpmMedio,
       COALESCE(ROUND(AVG(precision_), 2), 0) AS precisionMedia,
       COALESCE(ROUND(AVG(consistencia), 2), 0) AS consistenciaMedia,
       COALESCE(SUM(errores), 0)             AS erroresTotales,
       COALESCE(SUM(caracteres), 0)          AS caracteresTotales
     FROM tests
     WHERE user_id = ?`,
    [userId],
  )

  const porModo = await consultar(
    `SELECT
       modo,
       COUNT(*)                              AS total,
       COALESCE(MAX(wpm), 0)                 AS mejorWpm,
       COALESCE(ROUND(AVG(wpm)), 0)          AS wpmMedio,
       COALESCE(ROUND(AVG(precision_), 2), 0) AS precisionMedia
     FROM tests
     WHERE user_id = ?
     GROUP BY modo
     ORDER BY modo`,
    [userId],
  )

  const ultimos = await consultar(
    `SELECT id, wpm, precision_ AS \`precision\`, consistencia, modo, created_at
     FROM tests
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC
     LIMIT 50`,
    [userId],
  )

  const resumen = { ...bruto, total: Number(bruto.total) }

  return { resumen, porModo, serie: ultimos.reverse() }
}
