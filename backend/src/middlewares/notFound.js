import { ApiError } from '../utils/errores.js'


export function notFound(req, _res, next) {
  next(ApiError.noEncontrado(`No existe el endpoint ${req.method} ${req.originalUrl}.`))
}
