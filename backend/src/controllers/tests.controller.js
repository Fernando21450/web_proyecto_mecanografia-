import {
  guardarTest,
  listarTests,
  obtenerMapaCalorTest,
} from '../services/tests.service.js'
import { ApiError } from '../utils/errores.js'
import { exito } from '../utils/respuestas.js'

/**
 * Controladores del historial de tests.
 *
 * `req.user` lo deja el middleware `requiereAutenticacion`, así que aquí ya hay
 * un usuario garantizado y el `user_id` nunca se lee del cliente.
 */

/** POST /api/tests */
export async function crear(req, res, next) {
  try {
    const { test, logrosNuevos } = await guardarTest(req.user.id, req.body)
    return exito(res, { test, logrosNuevos }, 201)
  } catch (error) {
    return next(error)
  }
}

/** GET /api/tests */
export async function historial(req, res, next) {
  try {
    // `req.consulta` lo deja el middleware `validarConsulta`, ya con números.
    const { tests, total, pagina, limite, paginas } = await listarTests(req.user.id, req.consulta)

    return exito(res, {
      tests,
      paginacion: { total, pagina, limite, paginas },
    })
  } catch (error) {
    return next(error)
  }
}

/** GET /api/tests/:id/teclado */
export async function mapaCalor(req, res, next) {
  try {
    const datos = await obtenerMapaCalorTest(req.user.id, req.parametros.id)

    if (!datos) {
      throw ApiError.noEncontrado('Ese test no existe.')
    }

    return exito(res, datos)
  } catch (error) {
    return next(error)
  }
}
