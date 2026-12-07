import { consultar, consultarUno } from '../db/queries.js'
import { LENGUAJES } from '../data/programadores.js'
import { aAuditoria, sqlAuditoria } from '../utils/auditoria.js'
import {
  condicionFecha,
  expresionFecha,
  fechasDeSerie,
  resolverPeriodo,
} from '../utils/informes.js'


const NOMBRES_LENGUAJE = new Map(LENGUAJES.map((lenguaje) => [lenguaje.id, lenguaje.nombre]))
const MODOS = ['tiempo', 'palabras']

/** Convierte un COUNT/SUM de MySQL a número sin dejar pasar `null`. */
function numero(valor) {
  const convertido = Number(valor)
  return Number.isFinite(convertido) ? convertido : 0
}

/** Convierte un AVG anulable: sin tests no hay media que enseñar. */
function numeroONulo(valor) {
  if (valor === null || valor === undefined) return null
  const convertido = Number(valor)
  return Number.isFinite(convertido) ? convertido : null
}

/** Agrupa filas de serie por su fecha para poder rellenar los huecos. */
function mapaPorFecha(filas) {
  return new Map(filas.map((fila) => [fila.fecha, fila]))
}

function completarSerie(rango, mapas) {
  const fechas = new Set()
  for (const mapa of mapas) {
    for (const fecha of mapa.keys()) fechas.add(fecha)
  }

  return fechasDeSerie(rango, [...fechas]).map((fecha) => {
    const tests = mapas[0].get(fecha)
    const usuarios = mapas[1].get(fecha)
    const completadas = mapas[2].get(fecha)

    return {
      fecha,
      tests: numero(tests?.tests),
      usuariosActivos: numero(tests?.usuariosActivos),
      usuariosNuevos: numero(usuarios?.usuariosNuevos),
      leccionesCompletadas: numero(completadas?.leccionesCompletadas),
      wpmMedio: numeroONulo(tests?.wpmMedio),
      precisionMedia: numeroONulo(tests?.precisionMedia),
    }
  })
}

export async function obtenerInformeActividad(consulta) {
  const rango = resolverPeriodo(consulta)
  const fechaTests = condicionFecha('t.created_at', rango)
  const fechaUsuarios = condicionFecha('u.created_at', rango)
  const fechaCompletadas = condicionFecha('c.created_at', rango)
  const fechaSerieTests = expresionFecha('t.created_at', rango.granularidad)
  const fechaSerieUsuarios = expresionFecha('u.created_at', rango.granularidad)
  const fechaSerieCompletadas = expresionFecha('c.created_at', rango.granularidad)

  const [
    resumenTests,
    usuariosNuevos,
    leccionesCompletadas,
    porModo,
    serieTests,
    serieUsuarios,
    serieCompletadas,
  ] = await Promise.all([
    consultarUno(
      `SELECT
         COUNT(*) AS tests,
         COUNT(DISTINCT CASE WHEN u.bloqueado_at IS NULL THEN t.user_id END) AS usuariosActivos,
         COALESCE(ROUND(AVG(t.wpm), 1), 0) AS wpmMedio,
         COALESCE(ROUND(AVG(t.precision_), 1), 0) AS precisionMedia,
         COALESCE(SUM(t.caracteres), 0) AS caracteres
       FROM tests t
       INNER JOIN usuarios u ON u.id = t.user_id
       WHERE 1 = 1 ${fechaTests.sql}`,
      fechaTests.parametros,
    ),
    consultarUno(
      `SELECT COUNT(*) AS total
       FROM usuarios u
       WHERE 1 = 1 ${fechaUsuarios.sql}`,
      fechaUsuarios.parametros,
    ),
    consultarUno(
      `SELECT COUNT(*) AS total
       FROM lecciones_completadas c
       WHERE 1 = 1 ${fechaCompletadas.sql}`,
      fechaCompletadas.parametros,
    ),
    consultar(
      `SELECT
         t.modo,
         COUNT(*) AS tests,
         COALESCE(ROUND(AVG(t.wpm), 1), 0) AS wpmMedio,
         COALESCE(ROUND(AVG(t.precision_), 1), 0) AS precisionMedia
       FROM tests t
       WHERE 1 = 1 ${fechaTests.sql}
       GROUP BY t.modo
       ORDER BY t.modo`,
      fechaTests.parametros,
    ),
    consultar(
      `SELECT
         ${fechaSerieTests} AS fecha,
         COUNT(*) AS tests,
         COUNT(DISTINCT CASE WHEN u.bloqueado_at IS NULL THEN t.user_id END) AS usuariosActivos,
         ROUND(AVG(t.wpm), 1) AS wpmMedio,
         ROUND(AVG(t.precision_), 1) AS precisionMedia
       FROM tests t
       INNER JOIN usuarios u ON u.id = t.user_id
       WHERE 1 = 1 ${fechaTests.sql}
       GROUP BY fecha
       ORDER BY fecha`,
      fechaTests.parametros,
    ),
    consultar(
      `SELECT
         ${fechaSerieUsuarios} AS fecha,
         COUNT(*) AS usuariosNuevos
       FROM usuarios u
       WHERE 1 = 1 ${fechaUsuarios.sql}
       GROUP BY fecha
       ORDER BY fecha`,
      fechaUsuarios.parametros,
    ),
    consultar(
      `SELECT
         ${fechaSerieCompletadas} AS fecha,
         COUNT(*) AS leccionesCompletadas
       FROM lecciones_completadas c
       WHERE 1 = 1 ${fechaCompletadas.sql}
       GROUP BY fecha
       ORDER BY fecha`,
      fechaCompletadas.parametros,
    ),
  ])

  const modos = MODOS.map((modo) => {
    const fila = porModo.find((dato) => dato.modo === modo)
    return {
      modo,
      tests: numero(fila?.tests),
      wpmMedio: numero(fila?.wpmMedio),
      precisionMedia: numero(fila?.precisionMedia),
    }
  })

  return {
    periodo: rango,
    resumen: {
      tests: numero(resumenTests.tests),
      usuariosActivos: numero(resumenTests.usuariosActivos),
      usuariosNuevos: numero(usuariosNuevos.total),
      wpmMedio: numero(resumenTests.wpmMedio),
      precisionMedia: numero(resumenTests.precisionMedia),
      caracteres: numero(resumenTests.caracteres),
      leccionesCompletadas: numero(leccionesCompletadas.total),
    },
    porModo: modos,
    serie: completarSerie(rango, [
      mapaPorFecha(serieTests),
      mapaPorFecha(serieUsuarios),
      mapaPorFecha(serieCompletadas),
    ]),
  }
}

export async function obtenerInformeUsuarios(consulta) {
  const rango = resolverPeriodo(consulta)
  const fechaAltas = condicionFecha('u.created_at', rango)
  const fechaTests = condicionFecha('t.created_at', rango)
  const fechaSerie = expresionFecha('u.created_at', rango.granularidad)

  const [cuentas, nuevos, activos, serieAltas, mejores] = await Promise.all([
    consultarUno(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN rol = 'admin' THEN 1 ELSE 0 END), 0) AS administradores,
         COALESCE(SUM(CASE WHEN bloqueado_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS bloqueados
       FROM usuarios`,
    ),
    consultarUno(
      `SELECT COUNT(*) AS total
       FROM usuarios u
       WHERE 1 = 1 ${fechaAltas.sql}`,
      fechaAltas.parametros,
    ),
    consultarUno(
      `SELECT COUNT(DISTINCT t.user_id) AS total
       FROM tests t
       INNER JOIN usuarios u ON u.id = t.user_id
       WHERE u.bloqueado_at IS NULL ${fechaTests.sql}`,
      fechaTests.parametros,
    ),
    consultar(
      `SELECT
         ${fechaSerie} AS fecha,
         COUNT(*) AS altas
       FROM usuarios u
       WHERE 1 = 1 ${fechaAltas.sql}
       GROUP BY fecha
       ORDER BY fecha`,
      fechaAltas.parametros,
    ),
    consultar(
      `SELECT
         u.id,
         u.username,
         MAX(t.wpm) AS mejorWpm,
         COUNT(*) AS tests,
         MAX(t.created_at) AS ultimoTestAt
       FROM tests t
       INNER JOIN usuarios u ON u.id = t.user_id
       WHERE u.bloqueado_at IS NULL AND t.wpm > 0 ${fechaTests.sql}
       GROUP BY u.id, u.username
       ORDER BY mejorWpm DESC, tests DESC, u.username ASC
       LIMIT 10`,
      fechaTests.parametros,
    ),
  ])

  return {
    periodo: rango,
    resumen: {
      total: numero(cuentas.total),
      administradores: numero(cuentas.administradores),
      bloqueados: numero(cuentas.bloqueados),
      nuevos: numero(nuevos.total),
      activos: numero(activos.total),
    },
    serie: fechasDeSerie(
      rango,
      serieAltas.map((fila) => fila.fecha),
    ).map((fecha) => {
      const fila = serieAltas.find((dato) => dato.fecha === fecha)
      return { fecha, altas: numero(fila?.altas) }
    }),
    mejores: mejores.map((fila) => ({
      id: Number(fila.id),
      username: fila.username,
      mejorWpm: numero(fila.mejorWpm),
      tests: numero(fila.tests),
      ultimoTestAt: fila.ultimoTestAt,
    })),
  }
}

export async function obtenerInformeContenido(consulta) {
  const rango = resolverPeriodo(consulta)
  const fechaCompletadas = condicionFecha('c.created_at', rango)
  const fechaSerie = expresionFecha('c.created_at', rango.granularidad)

  const [resumen, lecciones, serie, fragmentos] = await Promise.all([
    consultarUno(
      `SELECT
         (SELECT COUNT(*) FROM lecciones WHERE activa = 1) AS leccionesActivas,
         (SELECT COUNT(*) FROM lecciones WHERE activa = 0) AS leccionesRetiradas,
         (SELECT COUNT(*) FROM fragmentos WHERE activo = 1) AS fragmentosActivos,
         (SELECT COUNT(*) FROM fragmentos WHERE activo = 0) AS fragmentosRetirados,
         (SELECT COUNT(*) FROM lecciones_completadas c
          WHERE 1 = 1 ${fechaCompletadas.sql}) AS completadasPeriodo`,
      fechaCompletadas.parametros,
    ),
    consultar(
      `SELECT
         l.id,
         l.titulo,
         l.nivel,
         l.activa,
         l.estrellas_min,
         l.updated_at,
         (SELECT COUNT(*) FROM lecciones_completadas c
          WHERE c.leccion_id = l.id) AS completadasHistoricas,
         (SELECT COUNT(*) FROM lecciones_completadas c
          WHERE c.leccion_id = l.id ${fechaCompletadas.sql}) AS completadasPeriodo,
         (SELECT COALESCE(ROUND(AVG(c.estrellas), 2), 0)
          FROM lecciones_completadas c
          WHERE c.leccion_id = l.id) AS estrellasMedia,
         (SELECT COALESCE(
            ROUND(100 * SUM(CASE WHEN c.estrellas >= l.estrellas_min THEN 1 ELSE 0 END)
              / NULLIF(COUNT(*), 0), 1),
            0)
          FROM lecciones_completadas c
          WHERE c.leccion_id = l.id) AS tasaSuperacion
       FROM lecciones l
       ORDER BY completadasPeriodo DESC, l.nivel, l.id`,
      fechaCompletadas.parametros,
    ),
    consultar(
      `SELECT
         ${fechaSerie} AS fecha,
         COUNT(*) AS leccionesCompletadas
       FROM lecciones_completadas c
       WHERE 1 = 1 ${fechaCompletadas.sql}
       GROUP BY fecha
       ORDER BY fecha`,
      fechaCompletadas.parametros,
    ),
    consultar(
      `SELECT
         lenguaje,
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN activo = 1 THEN 1 ELSE 0 END), 0) AS activos,
         COALESCE(SUM(CASE WHEN activo = 0 THEN 1 ELSE 0 END), 0) AS retirados
       FROM fragmentos
       GROUP BY lenguaje
       ORDER BY lenguaje`,
    ),
  ])

  return {
    periodo: rango,
    resumen: {
      leccionesActivas: numero(resumen.leccionesActivas),
      leccionesRetiradas: numero(resumen.leccionesRetiradas),
      fragmentosActivos: numero(resumen.fragmentosActivos),
      fragmentosRetirados: numero(resumen.fragmentosRetirados),
      completadasPeriodo: numero(resumen.completadasPeriodo),
    },
    serie: fechasDeSerie(
      rango,
      serie.map((fila) => fila.fecha),
    ).map((fecha) => {
      const fila = serie.find((dato) => dato.fecha === fecha)
      return { fecha, leccionesCompletadas: numero(fila?.leccionesCompletadas) }
    }),
    lecciones: lecciones.map((fila) => ({
      id: Number(fila.id),
      titulo: fila.titulo,
      nivel: Number(fila.nivel),
      activa: Boolean(Number(fila.activa)),
      estrellas_min: Number(fila.estrellas_min),
      updated_at: fila.updated_at,
      completadasHistoricas: numero(fila.completadasHistoricas),
      completadasPeriodo: numero(fila.completadasPeriodo),
      estrellasMedia: numero(fila.estrellasMedia),
      tasaSuperacion: numero(fila.tasaSuperacion),
    })),
    fragmentos: fragmentos.map((fila) => ({
      lenguaje: fila.lenguaje,
      nombre: NOMBRES_LENGUAJE.get(fila.lenguaje) ?? fila.lenguaje,
      total: numero(fila.total),
      activos: numero(fila.activos),
      retirados: numero(fila.retirados),
    })),
  }
}

export async function obtenerInformeAuditoria(consulta) {
  const rango = resolverPeriodo(consulta)
  const fecha = condicionFecha('a.created_at', rango)

  const [total, porAccion, porAdmin, acciones] = await Promise.all([
    consultarUno(
      `SELECT COUNT(*) AS total
       FROM admin_auditoria a
       WHERE 1 = 1 ${fecha.sql}`,
      fecha.parametros,
    ),
    consultar(
      `SELECT a.accion, COUNT(*) AS total
       FROM admin_auditoria a
       WHERE 1 = 1 ${fecha.sql}
       GROUP BY a.accion
       ORDER BY total DESC, a.accion`,
      fecha.parametros,
    ),
    consultar(
      `SELECT
         a.admin_id AS adminId,
         u.username AS adminUsername,
         COUNT(*) AS total
       FROM admin_auditoria a
       LEFT JOIN usuarios u ON u.id = a.admin_id
       WHERE 1 = 1 ${fecha.sql}
       GROUP BY a.admin_id, u.username
       ORDER BY total DESC, u.username`,
      fecha.parametros,
    ),
    consultar(
      sqlAuditoria(`WHERE 1 = 1 ${fecha.sql} ORDER BY a.created_at DESC, a.id DESC LIMIT 100`),
      fecha.parametros,
    ),
  ])

  return {
    periodo: rango,
    resumen: {
      total: numero(total.total),
      porAccion: porAccion.map((fila) => ({
        accion: fila.accion,
        total: numero(fila.total),
      })),
      porAdmin: porAdmin.map((fila) => ({
        admin:
          fila.adminId === null
            ? null
            : { id: Number(fila.adminId), username: fila.adminUsername },
        total: numero(fila.total),
      })),
    },
    acciones: acciones.map(aAuditoria),
  }
}
