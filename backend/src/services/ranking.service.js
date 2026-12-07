import { consultar, consultarUno } from '../db/queries.js'

function construirFiltro(modo, periodo) {
 
  const condiciones = ['t.wpm > 0', 'u.bloqueado_at IS NULL']
  const parametros = []

  if (modo !== 'todos') {
    condiciones.push('t.modo = ?')
    parametros.push(modo)
  }

  if (periodo === 'semana') {
    condiciones.push('t.created_at >= NOW() - INTERVAL 7 DAY')
  } else if (periodo === 'mes') {
    condiciones.push('t.created_at >= NOW() - INTERVAL 30 DAY')
  }

  return {
    filtro: `WHERE ${condiciones.join(' AND ')}`,
    parametros,
  }
}

function cteClasificacion(filtro) {
  return `
    WITH mejores AS (
      SELECT
        t.user_id,
        t.wpm,
        t.precision_,
        t.consistencia,
        t.modo,
        t.created_at,
        ROW_NUMBER() OVER (
          PARTITION BY t.user_id
          ORDER BY t.wpm DESC, t.precision_ DESC, t.created_at ASC, t.id ASC
        ) AS rn
      FROM tests t
      JOIN usuarios u ON u.id = t.user_id
      ${filtro}
    ),
    clasificacion AS (
      SELECT
        ROW_NUMBER() OVER (
          ORDER BY m.wpm DESC, m.precision_ DESC, m.created_at ASC, u.username ASC
        ) AS posicion,
        u.id AS usuarioId,
        u.username,
        m.wpm,
        m.precision_,
        m.consistencia,
        m.modo,
        m.created_at
      FROM mejores m
      JOIN usuarios u ON u.id = m.user_id
      WHERE m.rn = 1
    )
  `
}

const COLUMNAS = 'posicion, usuarioId, username, wpm, precision_ AS `precision`, consistencia, modo, created_at'

function mapear(fila) {
  return {
    posicion: Number(fila.posicion),
    usuario: { id: Number(fila.usuarioId), username: fila.username },
    wpm: fila.wpm,
    precision: fila.precision,
    consistencia: fila.consistencia,
    modo: fila.modo,
    created_at: fila.created_at,
  }
}


export async function obtenerRanking({ modo, periodo, pagina, limite }, usuarioId = null) {
  const { filtro, parametros } = construirFiltro(modo, periodo)
  const cte = cteClasificacion(filtro)

  const filas = await consultar(
    `${cte}
     SELECT ${COLUMNAS}
     FROM clasificacion
     ORDER BY posicion
     LIMIT ? OFFSET ?`,
    [...parametros, limite, (pagina - 1) * limite],
  )

  const { total } = await consultarUno(
    `SELECT COUNT(DISTINCT t.user_id) AS total
     FROM tests t
     JOIN usuarios u ON u.id = t.user_id
     ${filtro}`,
    parametros,
  )
  const totalNumerico = Number(total)

  let yo = null
  if (usuarioId !== null) {
    const fila = await consultarUno(
      `${cte}
       SELECT ${COLUMNAS}
       FROM clasificacion
       WHERE usuarioId = ?`,
      [...parametros, usuarioId],
    )
    if (fila) yo = mapear(fila)
  }

  return {
    ranking: filas.map(mapear),
    paginacion: {
      total: totalNumerico,
      pagina,
      limite,
      paginas: Math.max(1, Math.ceil(totalNumerico / limite)),
    },
    yo,
  }
}
