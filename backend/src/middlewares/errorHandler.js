import { ZodError } from 'zod'

import { env } from '../config/env.js'
import { ApiError } from '../utils/errores.js'
import { fallo } from '../utils/respuestas.js'


export function errorHandler(error, req, res, _next) {
  const errorApi = traducir(error, req)

  
  if (errorApi.estado >= 500) {
    console.error(
      `[error] ${req.method} ${req.originalUrl} -> ${errorApi.estado} ${errorApi.codigo}`,
      error,
    )
  }

  if (env.NODE_ENV !== 'production' && errorApi.estado >= 500) {
    return fallo(res, {
      ...errorApi,
      mensaje: `${errorApi.mensaje} (${error.message})`,
    })
  }

  return fallo(res, errorApi)
}


function traducir(error, req) {
  // Lo nuestro: ya viene con estado y código.
  if (error instanceof ApiError) {
    return error
  }

  // Validación de Zod: cada issue es un campo y su motivo.
  if (error instanceof ZodError) {
    return ApiError.validacion(
      'Revisa los campos marcados.',
      error.issues.map((issue) => ({
        campo: issue.path.join('.') || '(cuerpo)',
        problema: issue.message,
      })),
    )
  }

  // MySQL.
  if (error?.code === 'ER_DUP_ENTRY') {
    return ApiError.conflicto('Ya existe un registro con esos datos.')
  }

  if (error?.code === 'ECONNREFUSED' || error?.code === 'PROTOCOL_CONNECTION_LOST') {
    return new ApiError(
      503,
      'BASE_DE_DATOS_NO_DISPONIBLE',
      'No se pudo contactar con la base de datos.',
    )
  }

  // JSON mal formado: lo lanza express.json() antes de que llegue al controlador.
  if (error instanceof SyntaxError && 'body' in error) {
    return ApiError.validacion('El cuerpo de la petición no es JSON válido.')
  }

  // Cualquier otra cosa es un fallo nuestro que no habíamos previsto.
  return ApiError.interno(`Error no controlado en ${req.method} ${req.originalUrl}`)
}
