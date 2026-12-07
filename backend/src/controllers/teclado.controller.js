import { obtenerAnalisisTeclado } from '../services/teclado.service.js'
import { exito } from '../utils/respuestas.js'

/** GET /api/teclado */
export async function teclado(req, res, next) {
  try {
    // El análisis es personal: el `user_id` sale del token, nunca de la query.
    return exito(res, await obtenerAnalisisTeclado(req.user.id))
  } catch (error) {
    return next(error)
  }
}
