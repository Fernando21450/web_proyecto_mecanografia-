import { createHash, randomUUID } from 'node:crypto'

import jwt from 'jsonwebtoken'

import { env } from '../config/env.js'
import { ApiError } from '../utils/errores.js'

/**
 * Emisión y verificación de tokens.
 *
 * Hay dos tokens y no son intercambiables:
 *
 * - Access token (15 min): va en cada petición. Viaja en la cabecera
 *   Authorization. Corto a propósito para que su robo tenga poca vigencia.
 * - Refresh token (7 días): solo se usa contra /api/auth/refresh, y su hash se
 *   guarda en la tabla refresh_tokens para poder revocarlo. Sin esa tabla el
 *   "cerrar sesión" sería decorativo.
 *
 * El refresh lleva un `jti` (id único) para poder localizar su fila en la base.
 */

/**
 * @typedef {object} Usuario
 * @property {number} id
 * @property {string} email
 * @property {string} username
 */

/** Extrae el `sub` y el `jti` de un token ya verificado. */
function cuerpo(token) {
  return { id: Number(token.sub), jti: token.jti }
}

/**
 * Firma un access token para un usuario.
 *
 * @param {Usuario} usuario
 * @returns {string}
 */
export function firmarTokenAcceso(usuario) {
  return jwt.sign({ username: usuario.username }, env.JWT_SECRET, {
    subject: String(usuario.id),
    expiresIn: env.JWT_EXPIRES_IN,
  })
}

/**
 * Firma un refresh token y devuelve, además, lo que hay que guardar en la base.
 *
 * @param {Usuario} usuario
 * @returns {{ token: string, jti: string, hash: string, expiraEn: string }}
 *   `expiraEn` es una fecha ISO lista para guardar en un TIMESTAMP de MySQL.
 */
export function firmarTokenRefresh(usuario) {
  const jti = randomUUID()

  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: String(usuario.id),
    jwtid: jti,
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  })

  return { token, jti, hash: hashearToken(token), expiraEn: caducidadDe(token) }
}

/**
 * Verifica un access token.
 *
 * @param {string} token
 * @returns {Usuario} `{ id, username }`
 * @throws {ApiError} 401 si el token falta, está caducado o no es válido.
 */
export function verificarTokenAcceso(token) {
  try {
    const decodificado = jwt.verify(token, env.JWT_SECRET)
    return { id: Number(decodificado.sub), username: decodificado.username }
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw ApiError.noAutorizado('La sesión ha caducado. Vuelve a iniciar sesión.')
    }
    throw ApiError.noAutorizado('Token de autenticación no válido.')
  }
}

/**
 * Verifica un refresh token y devuelve su identificador, que es lo que se busca
 * en la tabla refresh_tokens.
 *
 * @param {string} token
 * @returns {{ id: number, jti: string }}
 * @throws {ApiError} 401 si no es válido.
 */
export function verificarTokenRefresh(token) {
  try {
    const decodificado = jwt.verify(token, env.JWT_SECRET)
    return cuerpo(decodificado)
  } catch {
    throw ApiError.noAutorizado('Token de renovación no válido.')
  }
}

/**
 * SHA-256 en hexadecimal del token.
 *
 * Guardamos el hash y no el token: si alguien lee la tabla no obtiene sesiones
 * usables, y un hash no se puede deshacer. El SHA-256 es suficiente aquí
 * porque el token es una cadena de alta entropía firmada por nosotros, no una
 * contraseña elegida por alguien.
 *
 * @param {string} token
 * @returns {string} 64 caracteres en hexadecimal.
 */
export function hashearToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

/**
 * Fecha de caducidad de un token, en ISO.
 *
 * @param {string} token
 * @returns {string}
 */
export function caducidadDe(token) {
  const { exp } = jwt.decode(token)
  return new Date(exp * 1000).toISOString().slice(0, 19).replace('T', ' ')
}
