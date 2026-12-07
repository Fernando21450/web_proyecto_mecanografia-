import {
  autenticar,
  cambiarContrasena as cambiarContrasenaServicio,
  cerrarSesion,
  registrar,
  renovar,
} from '../services/auth.service.js'
import {
  COOKIE_REFRESH,
  borrarCookieRefresh,
  ponerCookieRefresh,
} from '../utils/cookies.js'
import { exito } from '../utils/respuestas.js'

/**
 * Controladores de autenticación.
 */

/** POST /api/auth/registro */
export async function registro(req, res, next) {
  try {
    const { usuario, accessToken, refreshToken } = await registrar(req.body)

    ponerCookieRefresh(res, refreshToken)
    return exito(res, { usuario, accessToken }, 201)
  } catch (error) {
    return next(error)
  }
}

/** POST /api/auth/login */
export async function login(req, res, next) {
  try {
    const { usuario, accessToken, refreshToken } = await autenticar(req.body)

    ponerCookieRefresh(res, refreshToken)
    return exito(res, { usuario, accessToken })
  } catch (error) {
    return next(error)
  }
}

/** PUT /api/auth/password */
export async function cambiarContrasena(req, res, next) {
  try {
    const { usuario, accessToken, refreshToken } = await cambiarContrasenaServicio(
      req.user.id,
      req.body,
    )

    // La contraseña nueva invalida las demás sesiones; esta recibe un refresh
    // recién creado para no echar al usuario que acaba de cambiarla.
    ponerCookieRefresh(res, refreshToken)
    return exito(res, { usuario, accessToken })
  } catch (error) {
    return next(error)
  }
}

/** POST /api/auth/refresh */
export async function refrescar(req, res, next) {
  try {
    const { usuario, accessToken, refreshToken } = await renovar(req.cookies?.[COOKIE_REFRESH])

    ponerCookieRefresh(res, refreshToken)
    return exito(res, { usuario, accessToken })
  } catch (error) {
    // Si el refresh no vale, la cookie tampoco: la borramos para no arrastrarla
    // en cada recarga y forzar el estado «sin sesión» de forma limpia.
    borrarCookieRefresh(res)
    return next(error)
  }
}

/** POST /api/auth/logout */
export async function logout(req, res, next) {
  try {
    await cerrarSesion(req.cookies?.[COOKIE_REFRESH])

    borrarCookieRefresh(res)
    // 204: sin cuerpo. El cliente solo necesita saber que salió bien.
    return res.status(204).end()
  } catch (error) {
    return next(error)
  }
}

/** GET /api/auth/yo */
export function yo(req, res) {
  return exito(res, { usuario: req.user })
}
