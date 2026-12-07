import { consultarUno } from '../db/queries.js'
import { verificarTokenAcceso } from '../services/tokens.js'
import { ApiError } from '../utils/errores.js'


export async function requiereAutenticacion(req, _res, next) {
  try {
    const token = extraerToken(req)

    const delToken = verificarTokenAcceso(token)

    const fila = await consultarUno(
      'SELECT id, email, username, rol, bloqueado_at, created_at FROM usuarios WHERE id = ?',
      [delToken.id],
    )

    if (!fila) {
      throw ApiError.noAutorizado('La cuenta asociada a este token ya no existe.')
    }

    if (fila.bloqueado_at !== null) {
      throw ApiError.noAutorizado('Esta cuenta está bloqueada. Contacta con administración.')
    }

    req.user = aPublico(fila)
    next()
  } catch (error) {
    next(error)
  }
}


export async function autenticacionOpcional(req, _res, next) {
  try {
    const token = extraerToken(req)
    if (token === null) {
      return next()
    }

    const delToken = verificarTokenAcceso(token)
    const fila = await consultarUno(
      'SELECT id, email, username, rol, bloqueado_at, created_at FROM usuarios WHERE id = ?',
      [delToken.id],
    )

    if (fila && fila.bloqueado_at === null) {
      req.user = aPublico(fila)
    }

    next()
  } catch {
    // Un token inválido en una ruta opcional no es un error: simplemente se
    // sigue como si no hubiera sesión. Un usuario bloqueado tampoco tiene sesión para estas rutas.
    next()
  }
}

/**
 * Exige que el usuario autenticado sea administrador.
 *
 * Va siempre después de `requiereAutenticacion`: sin usuario no hay rol que
 * comprobar y respondería 401, no 403.
 */
export function requiereAdmin(req, _res, next) {
  if (req.user?.rol !== 'admin') {
    return next(ApiError.prohibido('Solo el equipo de administración puede hacer esto.'))
  }

  next()
}


function aPublico(fila) {
  const { bloqueado_at: _bloqueadoAt, ...usuario } = fila
  return usuario
}


function extraerToken(req) {
  const cabecera = req.headers.authorization

  if (!cabecera) {
    throw ApiError.noAutorizado()
  }

  const [esquema, token] = cabecera.split(' ')

  if (esquema?.toLowerCase() !== 'bearer' || !token) {
    throw ApiError.noAutorizado('La cabecera Authorization debe ser "Bearer <token>".')
  }

  return token
}
