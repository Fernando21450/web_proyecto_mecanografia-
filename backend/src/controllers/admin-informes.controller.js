import {
  obtenerInformeActividad,
  obtenerInformeAuditoria,
  obtenerInformeContenido,
  obtenerInformeUsuarios,
} from '../services/admin-informes.service.js'
import { exito } from '../utils/respuestas.js'

/**
 * Controladores de los informes del panel.
 *
 * Solo traducen HTTP. El rol ya lo comprobó el middleware y las consultas
 * viven en `admin-informes.service.js`.
 */

/** GET /api/admin/informes/actividad */
export async function actividad(req, res, next) {
  try {
    return exito(res, await obtenerInformeActividad(req.consulta))
  } catch (error) {
    return next(error)
  }
}

/** GET /api/admin/informes/usuarios */
export async function usuarios(req, res, next) {
  try {
    return exito(res, await obtenerInformeUsuarios(req.consulta))
  } catch (error) {
    return next(error)
  }
}

/** GET /api/admin/informes/contenido */
export async function contenido(req, res, next) {
  try {
    return exito(res, await obtenerInformeContenido(req.consulta))
  } catch (error) {
    return next(error)
  }
}

/** GET /api/admin/informes/auditoria */
export async function auditoria(req, res, next) {
  try {
    return exito(res, await obtenerInformeAuditoria(req.consulta))
  } catch (error) {
    return next(error)
  }
}
