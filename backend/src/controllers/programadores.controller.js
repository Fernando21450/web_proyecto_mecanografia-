import {
  listarProgramadores,
  obtenerProgramador,
  obtenerProgresoProgramadores,
  registrarPracticaProgramador,
} from '../services/programadores.service.js'
import { ApiError } from '../utils/errores.js'
import { exito } from '../utils/respuestas.js'

/**
 * Controladores de la sección de programadores.
 */

/** GET /api/programadores */
export async function listado(_req, res, next) {
  try {
    return exito(res, await listarProgramadores())
  } catch (error) {
    return next(error)
  }
}

/** GET /api/programadores/progreso */
export async function progreso(req, res, next) {
  try {
    return exito(res, await obtenerProgresoProgramadores(req.user.id))
  } catch (error) {
    return next(error)
  }
}

/** POST /api/programadores/:id/completado */
export async function completar(req, res, next) {
  try {
    const resultado = await registrarPracticaProgramador(
      req.user.id,
      req.parametros.id,
      req.body,
    )

    return exito(res, { progreso: resultado })
  } catch (error) {
    return next(error)
  }
}

/** GET /api/programadores/:id */
export async function detalle(req, res, next) {
  try {
    const fragmento = await obtenerProgramador(req.parametros.id)

    if (!fragmento) {
      throw ApiError.noEncontrado('Ese fragmento no existe.')
    }

    return exito(res, { fragmento })
  } catch (error) {
    return next(error)
  }
}
