import {
  actualizarUsuario,
  crearUsuario,
  listarAuditoria,
  listarUsuarios,
  obtenerResumenPanel,
  obtenerUsuarioAdmin,
  revocarSesiones as revocarSesionesDeUsuario,
} from '../services/admin.service.js'
import { ApiError } from '../utils/errores.js'
import { exito } from '../utils/respuestas.js'

/**
 * Controladores del panel de administración.
 */

/** GET /api/admin/resumen */
export async function resumen(_req, res, next) {
  try {
    return exito(res, await obtenerResumenPanel())
  } catch (error) {
    return next(error)
  }
}

/** GET /api/admin/usuarios */
export async function listado(req, res, next) {
  try {
    return exito(res, await listarUsuarios(req.consulta))
  } catch (error) {
    return next(error)
  }
}

/** POST /api/admin/usuarios */
export async function crear(req, res, next) {
  try {
    const usuario = await crearUsuario(req.user.id, req.body)
    return exito(res, { usuario }, 201)
  } catch (error) {
    return next(error)
  }
}

/** GET /api/admin/usuarios/:id */
export async function detalle(req, res, next) {
  try {
    const datos = await obtenerUsuarioAdmin(req.parametros.id)

    if (!datos) {
      throw ApiError.noEncontrado('Ese usuario no existe.')
    }

    return exito(res, datos)
  } catch (error) {
    return next(error)
  }
}

/** PATCH /api/admin/usuarios/:id */
export async function actualizar(req, res, next) {
  try {
    const usuario = await actualizarUsuario(req.user.id, req.parametros.id, req.body)

    if (!usuario) {
      throw ApiError.noEncontrado('Ese usuario no existe.')
    }

    return exito(res, { usuario })
  } catch (error) {
    return next(error)
  }
}

/** POST /api/admin/usuarios/:id/revocar-sesiones */
export async function revocarSesiones(req, res, next) {
  try {
    const resultado = await revocarSesionesDeUsuario(req.user.id, req.parametros.id)

    if (!resultado) {
      throw ApiError.noEncontrado('Ese usuario no existe.')
    }

    return exito(res, resultado)
  } catch (error) {
    return next(error)
  }
}

/** GET /api/admin/auditoria */
export async function auditoria(req, res, next) {
  try {
    return exito(res, await listarAuditoria(req.consulta))
  } catch (error) {
    return next(error)
  }
}
