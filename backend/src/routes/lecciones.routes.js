import { Router } from 'express'

import { completar, detalle, listado } from '../controllers/lecciones.controller.js'
import { autenticacionOpcional, requiereAutenticacion } from '../middlewares/auth.js'
import { validar, validarParametros } from '../middlewares/validar.js'
import {
  completarLeccionSchema,
  leccionParametrosSchema,
} from '../schemas/lecciones.schemas.js'

const router = Router()

router.get('/lecciones', autenticacionOpcional, listado)
router.get(
  '/lecciones/:id',
  autenticacionOpcional,
  validarParametros(leccionParametrosSchema),
  detalle,
)
router.post(
  '/lecciones/:id/completar',
  requiereAutenticacion,
  validarParametros(leccionParametrosSchema),
  validar(completarLeccionSchema),
  completar,
)

export default router
