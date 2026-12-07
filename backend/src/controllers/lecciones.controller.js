import { ApiError } from '../utils/errores.js'
import {
  completarLeccion,
  listarLecciones,
  obtenerLeccion,
} from '../services/lecciones.service.js'
import { exito } from '../utils/respuestas.js'

/**
 * Controladores de lecciones.
 */

/** GET /api/lecciones */
export async function listado(req, res, next) {
  try {
    const lecciones = await listarLecciones(req.user?.id ?? null)
    return exito(res, { lecciones })
  } catch (error) {
    return next(error)
  }
}

/** GET /api/lecciones/:id */
export async function detalle(req, res, next) {
  try {
    const leccion = await obtenerLeccion(req.parametros.id, req.user?.id ?? null)

    if (!leccion) {
      throw ApiError.noEncontrado('Esa lección no existe.')
    }

    return exito(res, { leccion })
  } catch (error) {
    return next(error)
  }
}

/** POST /api/lecciones/:id/completar */
export async function completar(req, res, next) {
  try {
    // `req.parametros` y `req.body` llegan ya validados por los middlewares.
    const progreso = await completarLeccion(req.user.id, req.parametros.id, req.body)

    if (!progreso) {
      throw ApiError.noEncontrado('Esa lección no existe.')
    }

    return exito(res, progreso)
  } catch (error) {
    return next(error)
  }
}
