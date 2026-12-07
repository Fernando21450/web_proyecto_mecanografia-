import { obtenerEstadisticas } from '../services/tests.service.js'
import { exito } from '../utils/respuestas.js'

/**
 * Estadísticas agregadas del usuario autenticado.
 *
 * Reutiliza el servicio de tests porque agrega la misma tabla; lo que cambia
 * es la forma del resultado, no de dónde sale.
 */

/** GET /api/estadisticas */
export async function estadisticas(req, res, next) {
  try {
    const datos = await obtenerEstadisticas(req.user.id)
    return exito(res, datos)
  } catch (error) {
    return next(error)
  }
}
