import { obtenerRanking } from '../services/ranking.service.js'
import { exito } from '../utils/respuestas.js'

/**
 * Ranking global. Es público: se puede mirar sin cuenta.
 */

/** GET /api/ranking */
export async function ranking(req, res, next) {
  try {
    const datos = await obtenerRanking(req.consulta, req.user?.id ?? null)
    return exito(res, datos)
  } catch (error) {
    return next(error)
  }
}
