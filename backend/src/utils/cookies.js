import jwt from 'jsonwebtoken'

import { env } from '../config/env.js'


export const COOKIE_REFRESH = 'mecanografica_refresh'

/** Opciones de la cookie salvo el `maxAge`, que depende del token concreto. */
function opciones() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    // En producción solo por HTTPS.
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
  }
}

/**
 * Deja el refresh token en una cookie.
 *
 * El `maxAge` se calcula desde el `exp` del propio token y no desde
 * `JWT_REFRESH_EXPIRES_IN`: así la cookie y el token caducan a la vez aunque
 * alguien cambie la variable de entorno.
 *
 * @param {import('express').Response} res
 * @param {string} token
 */
export function ponerCookieRefresh(res, token) {
  const { exp } = jwt.decode(token)
  const maxAge = Math.max(0, exp * 1000 - Date.now())

  res.cookie(COOKIE_REFRESH, token, { ...opciones(), maxAge })
}

/** Borra la cookie de refresh. */
export function borrarCookieRefresh(res) {
  res.clearCookie(COOKIE_REFRESH, opciones())
}
