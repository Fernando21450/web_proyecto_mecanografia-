import {
  actualizarFragmento,
  actualizarLeccion,
  crearFragmento,
  crearLeccion,
  listarContenidoAdmin,
  obtenerFragmentoAdmin,
  obtenerLeccionAdmin,
} from '../services/admin-contenido.service.js'
import { ApiError } from '../utils/errores.js'
import { exito } from '../utils/respuestas.js'



/** GET /api/admin/contenido */
export async function listado(_req, res, next) {
  try {
    return exito(res, await listarContenidoAdmin())
  } catch (error) {
    return next(error)
  }
}

/** GET /api/admin/contenido/lecciones/:id */
export async function detalleLeccion(req, res, next) {
  try {
    const leccion = await obtenerLeccionAdmin(req.parametros.id)

    if (!leccion) {
      throw ApiError.noEncontrado('Esa lección no existe.')
    }

    return exito(res, { leccion })
  } catch (error) {
    return next(error)
  }
}

/** POST /api/admin/contenido/lecciones */
export async function crearLeccionHandler(req, res, next) {
  try {
    const leccion = await crearLeccion(req.user.id, req.body)
    return exito(res, { leccion }, 201)
  } catch (error) {
    return next(error)
  }
}

/** PATCH /api/admin/contenido/lecciones/:id */
export async function actualizarLeccionHandler(req, res, next) {
  try {
    const leccion = await actualizarLeccion(req.user.id, req.parametros.id, req.body)

    if (!leccion) {
      throw ApiError.noEncontrado('Esa lección no existe.')
    }

    return exito(res, { leccion })
  } catch (error) {
    return next(error)
  }
}

/** GET /api/admin/contenido/fragmentos/:id */
export async function detalleFragmento(req, res, next) {
  try {
    const fragmento = await obtenerFragmentoAdmin(req.parametros.id)

    if (!fragmento) {
      throw ApiError.noEncontrado('Ese fragmento no existe.')
    }

    return exito(res, { fragmento })
  } catch (error) {
    return next(error)
  }
}

/** POST /api/admin/contenido/fragmentos */
export async function crearFragmentoHandler(req, res, next) {
  try {
    const fragmento = await crearFragmento(req.user.id, req.body)
    return exito(res, { fragmento }, 201)
  } catch (error) {
    return next(error)
  }
}

/** PATCH /api/admin/contenido/fragmentos/:id */
export async function actualizarFragmentoHandler(req, res, next) {
  try {
    const fragmento = await actualizarFragmento(req.user.id, req.parametros.id, req.body)

    if (!fragmento) {
      throw ApiError.noEncontrado('Ese fragmento no existe.')
    }

    return exito(res, { fragmento })
  } catch (error) {
    return next(error)
  }
}
