import { consultar, consultarUno, ejecutar } from '../db/queries.js'
import { DEFINICIONES, evaluarLogros } from '../utils/logros.js'

async function obtenerMetricas(userId) {
  const fila = await consultarUno(
    `SELECT
       COUNT(*)                                AS totalTests,
       COALESCE(MAX(wpm), 0)                   AS mejorWpm,
       COALESCE(MAX(precision_), 0)            AS mejorPrecision,
       COALESCE(MAX(consistencia), 0)          AS mejorConsistencia,
       COALESCE(SUM(caracteres), 0)            AS caracteresTotales,
       COUNT(DISTINCT modo)                    AS modos,
       COALESCE(SUM(CASE WHEN precision_ = 100 AND caracteres >= 25 THEN 1 ELSE 0 END), 0)
         AS testsPerfectos,
       COALESCE(SUM(CASE WHEN errores = 0 AND caracteres >= 50 THEN 1 ELSE 0 END), 0)
         AS testsSinErrores
     FROM tests
     WHERE user_id = ?`,
    [userId],
  )

  // Los COUNT y los SUM pueden llegar como cadena según el tamaño; aquí son
  // números pequeños y las condiciones esperan números de verdad.
  return {
    totalTests: Number(fila.totalTests),
    mejorWpm: Number(fila.mejorWpm),
    mejorPrecision: Number(fila.mejorPrecision),
    mejorConsistencia: Number(fila.mejorConsistencia),
    caracteresTotales: Number(fila.caracteresTotales),
    modos: Number(fila.modos),
    testsPerfectos: Number(fila.testsPerfectos),
    testsSinErrores: Number(fila.testsSinErrores),
  }
}

async function obtenerRacha(userId, desfase) {
  const fila = await consultarUno(
    `WITH dias AS (
       SELECT DISTINCT FLOOR((UNIX_TIMESTAMP(created_at) - ? * 60) / 86400) AS dia
       FROM tests
       WHERE user_id = ?
     ),
     numerados AS (
       SELECT dia, ROW_NUMBER() OVER (ORDER BY dia) AS posicion
       FROM dias
     ),
     agrupados AS (
       SELECT dia, dia - posicion AS grupo
       FROM numerados
     ),
     rachas AS (
       SELECT grupo, COUNT(*) AS dias, MAX(dia) AS fin
       FROM agrupados
       GROUP BY grupo
     )
     SELECT
       COALESCE(MAX(dias), 0) AS mejor,
       COALESCE(
         MAX(CASE
           WHEN fin >= FLOOR((UNIX_TIMESTAMP() - ? * 60) / 86400) - 1 THEN dias
         END),
         0
       ) AS actual,
       COALESCE(SUM(dias), 0) AS diasConTests,
       MAX(fin) AS ultimoDia
     FROM rachas`,
    [desfase, userId, desfase],
  )

  const ultimoDia =
    fila.ultimoDia === null
      ? null
      : new Date(Number(fila.ultimoDia) * 86400000).toISOString().slice(0, 10)

  return {
    actual: Number(fila.actual),
    mejor: Number(fila.mejor),
    diasConTests: Number(fila.diasConTests),
    ultimoDia,
  }
}

async function obtenerResumen(userId) {
  const fila = await consultarUno(
    `SELECT
       (SELECT COUNT(*) FROM tests WHERE user_id = ?)                       AS totalTests,
       (SELECT COALESCE(MAX(wpm), 0) FROM tests WHERE user_id = ?)          AS mejorWpm,
       (SELECT COALESCE(ROUND(AVG(precision_), 2), 0)
          FROM tests WHERE user_id = ?)                                     AS precisionMedia,
       (SELECT COALESCE(SUM(caracteres), 0) FROM tests WHERE user_id = ?)   AS caracteresTotales,
       (SELECT COUNT(*)
          FROM lecciones_completadas lc
          INNER JOIN lecciones l ON l.id = lc.leccion_id
          WHERE lc.user_id = ? AND l.activa = 1
            AND lc.estrellas >= l.estrellas_min)                            AS leccionesSuperadas,
       (SELECT COALESCE(SUM(lc.estrellas), 0)
          FROM lecciones_completadas lc
          INNER JOIN lecciones l ON l.id = lc.leccion_id
          WHERE lc.user_id = ? AND l.activa = 1)                            AS estrellas,
       (SELECT COUNT(*) FROM lecciones WHERE activa = 1)                    AS totalLecciones`,
    [userId, userId, userId, userId, userId, userId],
  )

  return {
    totalTests: Number(fila.totalTests),
    mejorWpm: Number(fila.mejorWpm),
    precisionMedia: Number(fila.precisionMedia),
    caracteresTotales: Number(fila.caracteresTotales),
    leccionesSuperadas: Number(fila.leccionesSuperadas),
    estrellas: Number(fila.estrellas),
    totalLecciones: Number(fila.totalLecciones),
  }
}

async function otorgarLogros(userId, codigos) {
  if (codigos.length === 0) {
    return []
  }

  const yaObtenidos = await consultar(
    `SELECT l.codigo
     FROM logros_usuario lu
     INNER JOIN logros l ON l.id = lu.logro_id
     WHERE lu.user_id = ?`,
    [userId],
  )
  const obtenidos = new Set(yaObtenidos.map((fila) => fila.codigo))
  const nuevos = codigos.filter((codigo) => !obtenidos.has(codigo))

  if (nuevos.length === 0) {
    return []
  }

  // Los códigos salen de DEFINICIONES, no del cliente: los marcadores se
  // construyen sobre una lista cerrada y segura.
  const marcadores = nuevos.map(() => '?').join(', ')

  await ejecutar(
    `INSERT IGNORE INTO logros_usuario (user_id, logro_id)
     SELECT ?, id FROM logros WHERE codigo IN (${marcadores})`,
    [userId, ...nuevos],
  )

  return consultar(
    `SELECT codigo, nombre, descripcion
     FROM logros
     WHERE codigo IN (${marcadores})
     ORDER BY id`,
    nuevos,
  )
}

async function sincronizarMetricas(userId, desfase) {
  const [metricas, racha] = await Promise.all([
    obtenerMetricas(userId),
    obtenerRacha(userId, desfase),
  ])

  const codigos = evaluarLogros({
    ...metricas,
    rachaActual: racha.actual,
    rachaMejor: racha.mejor,
  })
  const logrosNuevos = await otorgarLogros(userId, codigos)

  return { racha, logrosNuevos, metricas }
}

export async function sincronizarLogros(userId, desfase = 0) {
  const { logrosNuevos } = await sincronizarMetricas(userId, desfase)
  return logrosNuevos
}

async function listarLogros(userId) {
  const filas = await consultar(
    `SELECT
       l.codigo,
       l.nombre,
       l.descripcion,
       lu.created_at AS obtenidoEl
     FROM logros l
     LEFT JOIN logros_usuario lu
       ON lu.logro_id = l.id AND lu.user_id = ?
     ORDER BY l.id`,
    [userId],
  )

  return filas.map((fila) => ({
    codigo: fila.codigo,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    obtenido: fila.obtenidoEl !== null,
    obtenidoEl: fila.obtenidoEl,
  }))
}

export async function obtenerPerfil(userId, desfase = 0) {
  const usuario = await consultarUno(
    'SELECT id, email, username, created_at FROM usuarios WHERE id = ?',
    [userId],
  )

  const { racha } = await sincronizarMetricas(userId, desfase)
  const [resumen, logros] = await Promise.all([
    obtenerResumen(userId),
    listarLogros(userId),
  ])

  return { usuario, racha, resumen, logros }
}

export function codigosDeLogros() {
  return DEFINICIONES.map(({ codigo }) => codigo)
}
