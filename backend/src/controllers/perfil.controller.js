import { obtenerPerfil } from '../services/perfil.service.js'
import { exito } from '../utils/respuestas.js'

/** GET /api/perfil */
export async function perfil(req, res, next) {
  try {
    // `req.consulta.desfase` lo deja `validarConsulta`; el `user_id` sale del
    // token gracias a `requiereAutenticacion`.
    const datos = await obtenerPerfil(req.user.id, req.consulta.desfase)
    return exito(res, datos)
  } catch (error) {
    return next(error)
  }
}
