import bcrypt from 'bcrypt'

export const COSTE_BCRYPT = 12

/**
 * @param {string} password
 * @returns {Promise<string>}
 */
export function hashearContrasena(password) {
  return bcrypt.hash(password, COSTE_BCRYPT)
}
