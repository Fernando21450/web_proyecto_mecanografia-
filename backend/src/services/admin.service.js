import {
  consultar,
  consultarEn,
  consultarUno,
  consultarUnoEn,
  ejecutarEn,
  enTransaccion,
} from '../db/queries.js'
import { aAuditoria, sqlAuditoria } from '../utils/auditoria.js'
import { hashearContrasena } from '../utils/contrasenas.js'
import { ApiError } from '../utils/errores.js'
import { obtenerAnalisisTeclado } from './teclado.service.js'


/** Columnas que se pueden enseñar de una cuenta. Nunca el hash. */
const COLUMNAS_USUARIO = 'id, email, username, rol, bloqueado_at, created_at'

export function evaluarRetiradaAdmin({ rol, bloqueado, cambios, otrosAdminsActivos }) {
  const eraAdminActivo = rol === 'admin' && bloqueado === false
  const dejaDeSerAdminActivo =
    eraAdminActivo && (cambios.rol === 'usuario' || cambios.bloqueado === true)

  if (dejaDeSerAdminActivo && otrosAdminsActivos === 0) {
    throw ApiError.conflicto('No puedes dejar la aplicación sin administradores activos.')
  }

  return dejaDeSerAdminActivo
}

function aUsuario(fila) {
  return {
    id: Number(fila.id),
    email: fila.email,
    username: fila.username,
    rol: fila.rol,
    bloqueado: fila.bloqueado_at !== null,
    bloqueado_at: fila.bloqueado_at,
    created_at: fila.created_at,
  }
}

function escaparLike(texto) {
  return texto.replace(/[\\%_]/g, '\\$&')
}

export async function listarUsuarios({ buscar, rol, estado, pagina, limite }) {
  const condiciones = []
  const parametros = []

  if (buscar !== '') {
    const patron = `%${escaparLike(buscar)}%`
    condiciones.push('(u.email LIKE ? OR u.username LIKE ?)')
    parametros.push(patron, patron)
  }

  if (rol !== 'todos') {
    condiciones.push('u.rol = ?')
    parametros.push(rol)
  }

  if (estado === 'activos') {
    condiciones.push('u.bloqueado_at IS NULL')
  } else if (estado === 'bloqueados') {
    condiciones.push('u.bloqueado_at IS NOT NULL')
  }

  const filtro = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : ''

  const filas = await consultar(
    `SELECT
       u.id,
       u.email,
       u.username,
       u.rol,
       u.bloqueado_at,
       u.created_at,
       (SELECT COUNT(*) FROM tests t WHERE t.user_id = u.id) AS totalTests,
       (SELECT COALESCE(MAX(t.wpm), 0) FROM tests t WHERE t.user_id = u.id) AS mejorWpm,
       (SELECT MAX(t.created_at) FROM tests t WHERE t.user_id = u.id) AS ultimoTestAt
     FROM usuarios u
     ${filtro}
     ORDER BY u.created_at DESC, u.id DESC
     LIMIT ? OFFSET ?`,
    [...parametros, limite, (pagina - 1) * limite],
  )

  const { total } = await consultarUno(
    `SELECT COUNT(*) AS total FROM usuarios u ${filtro}`,
    parametros,
  )
  const totalNumerico = Number(total)

  return {
    usuarios: filas.map((fila) => ({
      ...aUsuario(fila),
      totalTests: Number(fila.totalTests),
      mejorWpm: Number(fila.mejorWpm),
      ultimoTestAt: fila.ultimoTestAt,
    })),
    paginacion: {
      total: totalNumerico,
      pagina,
      limite,
      paginas: Math.max(1, Math.ceil(totalNumerico / limite)),
    },
  }
}

export async function obtenerUsuarioAdmin(userId) {
  const fila = await consultarUno(
    `SELECT ${COLUMNAS_USUARIO} FROM usuarios WHERE id = ?`,
    [userId],
  )

  if (!fila) return null

  const [metricas, lecciones, listaLecciones, logros, sesiones, ultimosTests, teclado] =
    await Promise.all([
      consultarUno(
        `SELECT
           COUNT(*) AS totalTests,
           COALESCE(MAX(wpm), 0) AS mejorWpm,
           COALESCE(ROUND(AVG(precision_), 2), 0) AS precisionMedia,
           COALESCE(SUM(caracteres), 0) AS caracteresTotales
         FROM tests
         WHERE user_id = ?`,
        [userId],
      ),
      consultarUno(
        `SELECT
           COUNT(*) AS leccionesCompletadas,
           COALESCE(SUM(lc.estrellas), 0) AS estrellas,
           COALESCE(SUM(
             CASE WHEN l.activa = 1 AND lc.estrellas >= l.estrellas_min THEN 1 ELSE 0 END
           ), 0) AS leccionesSuperadas,
           (SELECT COUNT(*) FROM lecciones WHERE activa = 1) AS totalLecciones
         FROM lecciones_completadas lc
         INNER JOIN lecciones l ON l.id = lc.leccion_id
         WHERE lc.user_id = ?`,
        [userId],
      ),
      consultar(
        `SELECT
           l.id,
           l.nivel,
           l.titulo,
           l.idioma,
           l.activa,
           l.estrellas_min AS estrellasMin,
           lc.estrellas,
           lc.created_at AS completadaEl,
           CASE WHEN lc.estrellas >= l.estrellas_min THEN 1 ELSE 0 END AS superada
         FROM lecciones_completadas lc
         INNER JOIN lecciones l ON l.id = lc.leccion_id
         WHERE lc.user_id = ?
         ORDER BY l.nivel, l.id`,
        [userId],
      ),
      consultarUno('SELECT COUNT(*) AS total FROM logros_usuario WHERE user_id = ?', [userId]),
      consultarUno(
        `SELECT COUNT(*) AS total
         FROM refresh_tokens
         WHERE user_id = ? AND revoked_at IS NULL AND expires_at > NOW()`,
        [userId],
      ),
      consultar(
        `SELECT
           id,
           wpm,
           precision_ AS \`precision\`,
           consistencia,
           modo,
           duracion,
           caracteres,
           errores,
           created_at
         FROM tests
         WHERE user_id = ?
         ORDER BY created_at DESC, id DESC
         LIMIT 10`,
        [userId],
      ),
      obtenerAnalisisTeclado(userId),
    ])

  return {
    usuario: aUsuario(fila),
    resumen: {
      totalTests: Number(metricas.totalTests),
      mejorWpm: Number(metricas.mejorWpm),
      precisionMedia: Number(metricas.precisionMedia),
      caracteresTotales: Number(metricas.caracteresTotales),
      leccionesCompletadas: Number(lecciones.leccionesCompletadas),
      leccionesSuperadas: Number(lecciones.leccionesSuperadas),
      estrellas: Number(lecciones.estrellas),
      totalLecciones: Number(lecciones.totalLecciones),
      totalLogros: Number(logros.total),
    },
    sesionesActivas: Number(sesiones.total),
    leccionesCompletadas: listaLecciones.map((leccion) => ({
      ...leccion,
      activa: Boolean(leccion.activa),
      superada: Boolean(leccion.superada),
      estrellas: Number(leccion.estrellas),
      estrellasMin: Number(leccion.estrellasMin),
    })),
    teclado,
    ultimosTests,
  }
}

export async function obtenerResumenPanel() {
  const [usuarios, activos, tests, lecciones, auditoria] = await Promise.all([
    consultarUno(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN rol = 'admin' THEN 1 ELSE 0 END), 0) AS administradores,
         COALESCE(SUM(CASE WHEN bloqueado_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS bloqueados,
         COALESCE(SUM(CASE WHEN created_at >= NOW() - INTERVAL 7 DAY THEN 1 ELSE 0 END), 0)
           AS nuevos7d
       FROM usuarios`,
    ),
    consultarUno(
      `SELECT COUNT(DISTINCT t.user_id) AS total
       FROM tests t
       INNER JOIN usuarios u ON u.id = t.user_id
       WHERE t.created_at >= NOW() - INTERVAL 7 DAY AND u.bloqueado_at IS NULL`,
    ),
    consultarUno(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN created_at >= CURDATE() THEN 1 ELSE 0 END), 0) AS hoy,
         COALESCE(ROUND(AVG(wpm), 1), 0) AS wpmMedio,
         COALESCE(ROUND(AVG(precision_), 1), 0) AS precisionMedia
       FROM tests`,
    ),
    consultarUno('SELECT COUNT(*) AS total FROM lecciones_completadas'),
    consultar(sqlAuditoria('ORDER BY a.created_at DESC, a.id DESC LIMIT 8')),
  ])

  return {
    usuarios: {
      total: Number(usuarios.total),
      administradores: Number(usuarios.administradores),
      bloqueados: Number(usuarios.bloqueados),
      nuevos7d: Number(usuarios.nuevos7d),
      activos7d: Number(activos.total),
    },
    tests: {
      total: Number(tests.total),
      hoy: Number(tests.hoy),
      wpmMedio: Number(tests.wpmMedio),
      precisionMedia: Number(tests.precisionMedia),
    },
    lecciones: {
      completadas: Number(lecciones.total),
    },
    auditoria: auditoria.map(aAuditoria),
  }
}

/**
 * Historial de acciones del panel, paginado.
 *
 * @param {{ pagina: number, limite: number }} consulta
 * @returns {Promise<{ auditoria: object[], paginacion: object }>}
 */
export async function listarAuditoria({ pagina, limite }) {
  const filas = await consultar(
    sqlAuditoria('ORDER BY a.created_at DESC, a.id DESC LIMIT ? OFFSET ?'),
    [limite, (pagina - 1) * limite],
  )

  const { total } = await consultarUno('SELECT COUNT(*) AS total FROM admin_auditoria')
  const totalNumerico = Number(total)

  return {
    auditoria: filas.map(aAuditoria),
    paginacion: {
      total: totalNumerico,
      pagina,
      limite,
      paginas: Math.max(1, Math.ceil(totalNumerico / limite)),
    },
  }
}

export async function crearUsuario(
  adminId,
  { email, username, password, rol = 'usuario' },
) {
  const yaExisteEmail = await consultarUno('SELECT id FROM usuarios WHERE email = ?', [email])
  if (yaExisteEmail) {
    throw ApiError.conflicto('Ese email ya está registrado.')
  }

  const yaExisteUsuario = await consultarUno(
    'SELECT id FROM usuarios WHERE username = ?',
    [username],
  )
  if (yaExisteUsuario) {
    throw ApiError.conflicto('Ese nombre de usuario ya está en uso.')
  }

  const passwordHash = await hashearContrasena(password)

  try {
    return await enTransaccion(async (conexion) => {
      const { insertId } = await ejecutarEn(
        conexion,
        'INSERT INTO usuarios (email, username, password_hash, rol) VALUES (?, ?, ?, ?)',
        [email, username, passwordHash, rol],
      )

      const creado = await consultarUnoEn(
        conexion,
        `SELECT ${COLUMNAS_USUARIO} FROM usuarios WHERE id = ?`,
        [insertId],
      )

      await registrarAuditoria(conexion, adminId, 'usuario.creado', Number(insertId), {
        rolCreado: creado.rol,
      })

      return aUsuario(creado)
    })
  } catch (error) {
    // Dos administradores pueden crear el mismo email a la vez: la clave única
    // decide y aquí se traduce a un 409 en vez de un 500.
    if (error?.code === 'ER_DUP_ENTRY') {
      throw ApiError.conflicto('Ese email o nombre de usuario ya está en uso.')
    }

    throw error
  }
}

export async function actualizarUsuario(adminId, userId, cambios) {
  if (adminId === userId) {
    throw ApiError.prohibido(
      'No puedes cambiar tu propio rol ni bloquear tu cuenta desde el panel.',
    )
  }

  return enTransaccion(async (conexion) => {
    const objetivo = await consultarUnoEn(
      conexion,
      `SELECT ${COLUMNAS_USUARIO} FROM usuarios WHERE id = ? FOR UPDATE`,
      [userId],
    )

    if (!objetivo) return null

    const eraAdminActivo = objetivo.rol === 'admin' && objetivo.bloqueado_at === null
    const dejaDeSerAdminActivo =
      eraAdminActivo && (cambios.rol === 'usuario' || cambios.bloqueado === true)

    if (dejaDeSerAdminActivo) {
      // Se bloquean las filas de los otros administradores para que dos
      // degradaciones simultáneas no puedan dejar el sistema a cero.
      const otros = await consultarEn(
        conexion,
        `SELECT id
         FROM usuarios
         WHERE rol = 'admin' AND bloqueado_at IS NULL AND id <> ?
         FOR UPDATE`,
        [userId],
      )

      evaluarRetiradaAdmin({
        rol: objetivo.rol,
        bloqueado: objetivo.bloqueado_at !== null,
        cambios,
        otrosAdminsActivos: otros.length,
      })
    }

    const asignaciones = []
    const parametros = []

    if (cambios.rol !== undefined) {
      asignaciones.push('rol = ?')
      parametros.push(cambios.rol)
    }

    if (cambios.bloqueado !== undefined) {
      asignaciones.push(cambios.bloqueado ? 'bloqueado_at = NOW()' : 'bloqueado_at = NULL')
    }

    await ejecutarEn(
      conexion,
      `UPDATE usuarios SET ${asignaciones.join(', ')} WHERE id = ?`,
      [...parametros, userId],
    )

    // Un bloqueo o un descenso de administrador invalida las sesiones: si no,
    // el refresh token podría seguir renovando la sesión hasta siete días.
    const revocarSesiones =
      cambios.bloqueado === true || (eraAdminActivo && cambios.rol === 'usuario')

    const { affectedRows: sesionesRevocadas } = revocarSesiones
      ? await ejecutarEn(
          conexion,
          'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
          [userId],
        )
      : { affectedRows: 0 }

    const actualizado = await consultarUnoEn(
      conexion,
      `SELECT ${COLUMNAS_USUARIO} FROM usuarios WHERE id = ?`,
      [userId],
    )

    await registrarAuditoria(conexion, adminId, 'usuario.actualizado', userId, {
      rolAnterior: objetivo.rol,
      rolNuevo: actualizado.rol,
      bloqueadoAntes: objetivo.bloqueado_at !== null,
      bloqueadoDespues: actualizado.bloqueado_at !== null,
      sesionesRevocadas: Number(sesionesRevocadas),
    })

    return aUsuario(actualizado)
  })
}

/**
 * Revoca todas las sesiones de una cuenta y deja constancia en la auditoría.
 *
 * @param {number} adminId
 * @param {number} userId
 * @returns {Promise<{ sesionesRevocadas: number }|null>}
 */
export async function revocarSesiones(adminId, userId) {
  return enTransaccion(async (conexion) => {
    const usuario = await consultarUnoEn(
      conexion,
      'SELECT id FROM usuarios WHERE id = ? FOR UPDATE',
      [userId],
    )

    if (!usuario) return null

    const { affectedRows } = await ejecutarEn(
      conexion,
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
      [userId],
    )

    const sesionesRevocadas = Number(affectedRows)

    await registrarAuditoria(conexion, adminId, 'usuario.sesiones_revocadas', userId, {
      sesionesRevocadas,
    })

    return { sesionesRevocadas }
  })
}

async function registrarAuditoria(conexion, adminId, accion, objetivoId, detalles) {
  await ejecutarEn(
    conexion,
    `INSERT INTO admin_auditoria (admin_id, accion, objetivo_user_id, detalles)
     VALUES (?, ?, ?, ?)`,
    [adminId, accion, objetivoId, detalles === null ? null : JSON.stringify(detalles)],
  )
}
