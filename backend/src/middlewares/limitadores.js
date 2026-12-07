import rateLimit, { ipKeyGenerator } from 'express-rate-limit'

import { env } from '../config/env.js'
import { ApiError } from '../utils/errores.js'


const CUERPO_LIMITE = {
  ok: false,
  data: null,
  error: {
    codigo: 'DEMASIADAS_PETICIONES',
    mensaje: 'Demasiadas peticiones. Inténtalo de nuevo en unos minutos.',
  },
}


export const limitadorGlobal = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_GLOBAL,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: CUERPO_LIMITE,
})


export const limitadorSensible = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_SENSIBLE,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) =>
    `${ipKeyGenerator(req.ip)}:${(req.body?.email ?? '').toLowerCase()}`,
  handler: (_req, _res, next) => {
    next(ApiError.demasiadasPeticiones())
  },
})
