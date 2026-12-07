import { Router } from 'express'

import {
  cambiarContrasena,
  login,
  logout,
  refrescar,
  registro,
  yo,
} from '../controllers/auth.controller.js'
import { requiereAutenticacion } from '../middlewares/auth.js'
import { limitadorSensible } from '../middlewares/limitadores.js'
import { validar } from '../middlewares/validar.js'
import {
  cambiarPasswordSchema,
  loginSchema,
  registroSchema,
} from '../schemas/auth.schemas.js'

const router = Router()

router.post('/auth/registro', limitadorSensible, validar(registroSchema), registro)
router.post('/auth/login', limitadorSensible, validar(loginSchema), login)
router.post('/auth/refresh', refrescar)
router.post('/auth/logout', logout)
router.get('/auth/yo', requiereAutenticacion, yo)
router.put(
  '/auth/password',
  requiereAutenticacion,
  limitadorSensible,
  validar(cambiarPasswordSchema),
  cambiarContrasena,
)

export default router
