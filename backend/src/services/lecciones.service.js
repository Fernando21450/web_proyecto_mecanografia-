import { consultar, consultarUno, ejecutar } from '../db/queries.js'
import { calcularEstrellas, objetivos } from '../utils/lecciones.js'
import { registrarTeclas } from './teclado.service.js'

export async function listarLecciones(userId = null) {
  const filas =
    userId === null
      ? await consultar(
          `SELECT id, nivel, titulo, idioma, estrellas_min
           FROM lecciones
           WHERE activa = 1
           ORDER BY nivel, id`,
        )
      : await consultar(
          `SELECT
             l.id,
             l.nivel,
             l.titulo,
             l.idioma,
             l.estrellas_min,
             CASE WHEN c.id IS NULL THEN 0 ELSE 1 END AS completada,
             CASE WHEN c.estrellas >= l.estrellas_min THEN 1 ELSE 0 END AS superada,
             COALESCE(c.estrellas, 0) AS estrellas
           FROM lecciones l
           LEFT JOIN lecciones_completadas c
             ON c.leccion_id = l.id AND c.user_id = ?
           WHERE l.activa = 1
           ORDER BY l.nivel, l.id`,
          [userId],
        )

  return filas.map((fila) => ({
    ...fila,
    completada: Boolean(fila.completada),
    superada: Boolean(fila.superada),
    estrellas: Number(fila.estrellas ?? 0),
  }))
}

export async function obtenerLeccion(id, userId = null) {
  const leccion = await consultarUno(
    `SELECT id, nivel, titulo, texto, idioma, estrellas_min
     FROM lecciones
     WHERE id = ? AND activa = 1`,
    [id],
  )

  if (!leccion) return null

  let completada = false
  let superada = false
  let estrellas = 0

  if (userId !== null) {
    const progreso = await consultarUno(
      `SELECT estrellas
       FROM lecciones_completadas
       WHERE user_id = ? AND leccion_id = ?`,
      [userId, id],
    )

    if (progreso) {
      completada = true
      estrellas = Number(progreso.estrellas)
      superada = estrellas >= leccion.estrellas_min
    }
  }

  const anterior = await consultarUno(
    `SELECT id, nivel, titulo
     FROM lecciones
     WHERE nivel < ? AND activa = 1
     ORDER BY nivel DESC, id DESC
     LIMIT 1`,
    [leccion.nivel],
  )

  const siguiente = await consultarUno(
    `SELECT id, nivel, titulo
     FROM lecciones
     WHERE nivel > ? AND activa = 1
     ORDER BY nivel ASC, id ASC
     LIMIT 1`,
    [leccion.nivel],
  )

  return {
    ...leccion,
    completada,
    superada,
    estrellas,
    objetivos: objetivos(leccion.nivel),
    anterior,
    siguiente,
  }
}

export async function completarLeccion(userId, leccionId, { wpm, precision, teclas = [] }) {
  const leccion = await consultarUno(
    'SELECT id, nivel, estrellas_min FROM lecciones WHERE id = ? AND activa = 1',
    [leccionId],
  )

  if (!leccion) return null

  const estrellas = calcularEstrellas(leccion.nivel, wpm, precision)

  await ejecutar(
    `INSERT INTO lecciones_completadas (user_id, leccion_id, estrellas)
     VALUES (?, ?, ?) AS nuevo
     ON DUPLICATE KEY UPDATE estrellas = GREATEST(lecciones_completadas.estrellas, nuevo.estrellas)`,
    [userId, leccionId, estrellas],
  )

  try {
    await registrarTeclas(userId, teclas)
  } catch (error) {
    // Las estrellas ya están guardadas. Un fallo del análisis de teclado no
    // debe hacer que el usuario pierda el progreso de la lección.
    console.error('No se pudieron guardar las estadísticas de teclado:', error)
  }

  const fila = await consultarUno(
    'SELECT estrellas FROM lecciones_completadas WHERE user_id = ? AND leccion_id = ?',
    [userId, leccionId],
  )
  const mejoresEstrellas = Number(fila.estrellas)

  return {
    estrellas,
    mejoresEstrellas,
    superada: mejoresEstrellas >= leccion.estrellas_min,
    objetivos: objetivos(leccion.nivel),
  }
}
