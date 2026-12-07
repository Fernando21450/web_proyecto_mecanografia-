import bcrypt from 'bcrypt'

import { consultarUno, ejecutar } from '../db/queries.js'
import { hashearContrasena } from '../utils/contrasenas.js'
import { ApiError } from '../utils/errores.js'
import {
  firmarTokenAcceso,
  firmarTokenRefresh,
  hashearToken,
  verificarTokenRefresh,
} from './tokens.js'


const CREDENCIALES_INVALIDAS = 'El email o la contraseña no son correctos.'

const HASH_SENUELO = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO1X1q6c9uZ3Z0m3u3y0h0h0q0q0q0q0q'

export async function registrar({ email, username, password }) {
  // Comprobación explícita para dar un mensaje útil. La clave única sigue
  // detrás, por si dos registros coinciden en el mismo instante.
  const yaExisteEmail = await consultarUno('SELECT id FROM usuarios WHERE email = ?', [email])
  if (yaExisteEmail) {
    throw ApiError.conflicto('Ese email ya está registrado.')
  }

  const yaExisteUsuario = await consultarUno(
    'SELECT id FROM usuarios WHERE username = ?',
    [username],
  )
  if (yaExisteUsuario) {
    throw ApiError.conflicto('Ese nombre de usuario ya está en uso.')
  }

  const passwordHash = await hashearContrasena(password)

  const { insertId } = await ejecutar(
    'INSERT INTO usuarios (email, username, password_hash) VALUES (?, ?, ?)',
    [email, username, passwordHash],
  )

  const usuario = await buscarPublico(insertId)
  const tokens = await crearSesion(usuario)

  return { usuario, ...tokens }
}


export async function autenticar({ email, password }) {
  const fila = await consultarUno(
    'SELECT id, email, username, password_hash, rol, bloqueado_at, created_at FROM usuarios WHERE email = ?',
    [email],
  )

  // Comparamos siempre, exista o no la cuenta: si solo comparásemos cuando
  // existe, el tiempo de respuesta delataría qué emails están registrados.
  const coincide = await bcrypt.compare(password, fila?.password_hash ?? HASH_SENUELO)

  if (!fila || !coincide) {
    throw ApiError.noAutorizado(CREDENCIALES_INVALIDAS)
  }

  // Solo después de comprobar la contraseña: así una cuenta bloqueada no se
  // distingue de una inexistente si quien llama no conoce las credenciales.
  if (fila.bloqueado_at !== null) {
    throw new ApiError(
      403,
      'CUENTA_BLOQUEADA',
      'Esta cuenta está bloqueada. Contacta con administración.',
    )
  }

  const usuario = {
    id: fila.id,
    email: fila.email,
    username: fila.username,
    rol: fila.rol,
    created_at: fila.created_at,
  }
  const tokens = await crearSesion(usuario)

  return { usuario, ...tokens }
}

export async function renovar(refreshToken) {
  if (!refreshToken) {
    throw ApiError.noAutorizado('No hay ninguna sesión que renovar.')
  }

  // Verifica firma y caducidad; lanza 401 si el token no vale.
  verificarTokenRefresh(refreshToken)

  const hash = hashearToken(refreshToken)

  const { affectedRows } = await ejecutar(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL',
    [hash],
  )

  if (affectedRows === 0) {
    // O el token no existe, o ya se había usado. Lo segundo es un robo.
    await tratarReutilizacion(hash)
  }

  const fila = await consultarUno(
    'SELECT user_id FROM refresh_tokens WHERE token_hash = ?',
    [hash],
  )

  const cuenta = await buscarCuenta(fila.user_id)
  if (!cuenta) {
    throw ApiError.noAutorizado('La cuenta de esta sesión ya no existe.')
  }

  if (cuenta.bloqueado_at !== null) {
    throw ApiError.noAutorizado('Esta cuenta está bloqueada. Contacta con administración.')
  }

  const usuario = aPublico(cuenta)
  const tokens = await crearSesion(usuario)
  return { usuario, ...tokens }
}


export async function cambiarContrasena(userId, { passwordActual, passwordNueva }) {
  const fila = await consultarUno(
    'SELECT id, email, username, password_hash, rol, created_at FROM usuarios WHERE id = ?',
    [userId],
  )

  if (!fila) {
    throw ApiError.noAutorizado('La cuenta de esta sesión ya no existe.')
  }

  const coincide = await bcrypt.compare(passwordActual, fila.password_hash)
  if (!coincide) {
    throw ApiError.validacion('La contraseña actual no es correcta.')
  }

  const hash = await hashearContrasena(passwordNueva)

  await ejecutar('UPDATE usuarios SET password_hash = ? WHERE id = ?', [hash, userId])
  await ejecutar(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
    [userId],
  )

  const usuario = aPublico(fila)
  const tokens = await crearSesion(usuario)
  return { usuario, ...tokens }
}

export async function cerrarSesion(refreshToken) {
  if (!refreshToken) {
    return
  }

  await ejecutar(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL',
    [hashearToken(refreshToken)],
  )
}

async function crearSesion(usuario) {
  const accessToken = firmarTokenAcceso(usuario)
  const { token: refreshToken, hash, expiraEn } = firmarTokenRefresh(usuario)

  await ejecutar(
    'INSERT INTO refresh_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
    [hash, usuario.id, expiraEn],
  )

  return { accessToken, refreshToken }
}


function buscarCuenta(id) {
  return consultarUno(
    'SELECT id, email, username, rol, bloqueado_at, created_at FROM usuarios WHERE id = ?',
    [id],
  )
}

function aPublico(fila) {
  const { bloqueado_at: _bloqueadoAt, password_hash: _passwordHash, ...usuario } = fila
  return usuario
}


async function buscarPublico(id) {
  const fila = await buscarCuenta(id)
  return fila ? aPublico(fila) : null
}

async function tratarReutilizacion(hash) {
  const fila = await consultarUno(
    'SELECT user_id, revoked_at FROM refresh_tokens WHERE token_hash = ?',
    [hash],
  )

  if (fila && fila.revoked_at !== null) {
    await ejecutar(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
      [fila.user_id],
    )

    throw ApiError.noAutorizado(
      'Por seguridad hemos cerrado todas tus sesiones. Inicia sesión de nuevo.',
    )
  }

  throw ApiError.noAutorizado('Token de renovación no válido.')
}
