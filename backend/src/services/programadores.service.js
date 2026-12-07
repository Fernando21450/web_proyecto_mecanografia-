import { consultar, consultarUno, ejecutar } from '../db/queries.js'
import { LENGUAJES } from '../data/programadores.js'
import { ApiError } from '../utils/errores.js'
import { resumenFragmento } from '../utils/programadores.js'


const NOMBRES_LENGUAJE = new Map(LENGUAJES.map((lenguaje) => [lenguaje.id, lenguaje.nombre]))

const COLUMNAS_FRAGMENTO =
  'id, lenguaje, titulo, descripcion, nivel, codigo, activo, created_at, updated_at'

function resumen(fragmento) {
  return {
    ...resumenFragmento(fragmento),
    lenguajeNombre: NOMBRES_LENGUAJE.get(fragmento.lenguaje) ?? fragmento.lenguaje,
  }
}

async function fragmentosActivos() {
  return consultar(
    `SELECT ${COLUMNAS_FRAGMENTO}
     FROM fragmentos
     WHERE activo = 1
     ORDER BY id`,
  )
}
export async function listarProgramadores() {
  const filas = await fragmentosActivos()
  const fragmentos = filas.map(resumen)

  const lenguajes = LENGUAJES.map((lenguaje) => ({
    ...lenguaje,
    total: fragmentos.filter((fragmento) => fragmento.lenguaje === lenguaje.id).length,
  }))

  return { lenguajes, fragmentos }
}

export async function obtenerProgramador(id) {
  const filas = await fragmentosActivos()
  const indice = filas.findIndex((fragmento) => Number(fragmento.id) === id)

  if (indice === -1) return null

  const fragmento = filas[indice]

  return {
    ...resumen(fragmento),
    codigo: fragmento.codigo,
    anterior: indice > 0 ? resumen(filas[indice - 1]) : null,
    siguiente: indice < filas.length - 1 ? resumen(filas[indice + 1]) : null,
  }
}

export async function registrarPracticaProgramador(userId, fragmentoId, datos) {
  const fragmento = await consultarUno(
    'SELECT id FROM fragmentos WHERE id = ? AND activo = 1',
    [fragmentoId],
  )

  if (!fragmento) {
    throw ApiError.noEncontrado('Ese fragmento no existe o ya no está disponible.')
  }

  await ejecutar(
    `INSERT INTO programadores_progreso
       (user_id, fragmento_id, intentos,
        mejor_wpm, mejor_precision, mejor_consistencia,
        ultimo_wpm, ultima_precision, ultima_consistencia,
        ultimos_caracteres, ultimos_errores)
     VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?) AS nuevo
     ON DUPLICATE KEY UPDATE
       intentos            = programadores_progreso.intentos + 1,
       mejor_wpm           = GREATEST(programadores_progreso.mejor_wpm, nuevo.mejor_wpm),
       mejor_precision     = GREATEST(programadores_progreso.mejor_precision, nuevo.mejor_precision),
       mejor_consistencia  = GREATEST(programadores_progreso.mejor_consistencia, nuevo.mejor_consistencia),
       ultimo_wpm          = nuevo.ultimo_wpm,
       ultima_precision    = nuevo.ultima_precision,
       ultima_consistencia = nuevo.ultima_consistencia,
       ultimos_caracteres  = nuevo.ultimos_caracteres,
       ultimos_errores     = nuevo.ultimos_errores`,
    [
      userId,
      fragmentoId,
      datos.wpm,
      datos.precision,
      datos.consistencia,
      datos.wpm,
      datos.precision,
      datos.consistencia,
      datos.caracteres,
      datos.errores,
    ],
  )

  return obtenerProgresoProgramadores(userId)
}

export async function obtenerProgresoProgramadores(userId) {
  const fila = await consultarUno(
    `SELECT
       (SELECT COUNT(*) FROM fragmentos WHERE activo = 1) AS totalFragmentos,
       (SELECT COUNT(*)
          FROM programadores_progreso pp
          INNER JOIN fragmentos f ON f.id = pp.fragmento_id
          WHERE pp.user_id = ? AND f.activo = 1)              AS completados,
       (SELECT COALESCE(SUM(pp.intentos), 0)
          FROM programadores_progreso pp
          INNER JOIN fragmentos f ON f.id = pp.fragmento_id
          WHERE pp.user_id = ? AND f.activo = 1)              AS intentos,
       (SELECT COALESCE(MAX(pp.mejor_wpm), 0)
          FROM programadores_progreso pp
          INNER JOIN fragmentos f ON f.id = pp.fragmento_id
          WHERE pp.user_id = ? AND f.activo = 1)              AS mejorWpm,
       (SELECT COALESCE(MAX(pp.mejor_precision), 0)
          FROM programadores_progreso pp
          INNER JOIN fragmentos f ON f.id = pp.fragmento_id
          WHERE pp.user_id = ? AND f.activo = 1)              AS mejorPrecision,
       (SELECT MAX(pp.updated_at)
          FROM programadores_progreso pp
          INNER JOIN fragmentos f ON f.id = pp.fragmento_id
          WHERE pp.user_id = ? AND f.activo = 1)              AS ultimaPractica`,
    [userId, userId, userId, userId, userId, userId],
  )

  const porLenguaje = await consultar(
    `SELECT
       f.lenguaje,
       COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN pp.user_id IS NULL THEN 0 ELSE 1 END), 0) AS completados
     FROM fragmentos f
     LEFT JOIN programadores_progreso pp
       ON pp.fragmento_id = f.id AND pp.user_id = ?
     WHERE f.activo = 1
     GROUP BY f.lenguaje
     ORDER BY f.lenguaje`,
    [userId],
  )

  const recientes = await consultar(
    `SELECT
       f.id, f.titulo, f.lenguaje,
       pp.mejor_wpm AS mejorWpm,
       pp.mejor_precision AS mejorPrecision,
       pp.intentos,
       pp.updated_at AS actualizadoEl
     FROM programadores_progreso pp
     INNER JOIN fragmentos f ON f.id = pp.fragmento_id
     WHERE pp.user_id = ? AND f.activo = 1
     ORDER BY pp.updated_at DESC, f.id DESC
     LIMIT 5`,
    [userId],
  )

  const totalFragmentos = Number(fila.totalFragmentos)
  const completados = Number(fila.completados)
  const lenguajes = porLenguaje.map((lenguaje) => ({
    id: lenguaje.lenguaje,
    nombre: NOMBRES_LENGUAJE.get(lenguaje.lenguaje) ?? lenguaje.lenguaje,
    total: Number(lenguaje.total),
    completados: Number(lenguaje.completados),
  }))

  return {
    totalFragmentos,
    completados,
    porcentaje:
      totalFragmentos === 0 ? 0 : Math.round((completados / totalFragmentos) * 100),
    intentos: Number(fila.intentos),
    mejorWpm: Number(fila.mejorWpm),
    mejorPrecision: Number(fila.mejorPrecision),
    ultimaPractica: fila.ultimaPractica,
    lenguajes,
    recientes: recientes.map((fragmento) => ({
      ...fragmento,
      lenguajeNombre:
        NOMBRES_LENGUAJE.get(fragmento.lenguaje) ?? fragmento.lenguaje,
      mejorWpm: Number(fragmento.mejorWpm),
      mejorPrecision: Number(fragmento.mejorPrecision),
      intentos: Number(fragmento.intentos),
    })),
  }
}
