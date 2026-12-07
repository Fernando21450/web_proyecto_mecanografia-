import { Router } from 'express'

import {
  completar,
  detalle,
  listado,
  progreso,
} from '../controllers/programadores.controller.js'
import { requiereAutenticacion } from '../middlewares/auth.js'
import { validar, validarParametros } from '../middlewares/validar.js'
import {
  completarProgramadorSchema,
  fragmentoParametrosSchema,
} from '../schemas/programadores.schemas.js'

const router = Router()

router.get('/programadores', listado)
// Antes de `/:id` a propósito: si no, "progreso" se leería como un id.
router.get('/programadores/progreso', requiereAutenticacion, progreso)
router.post(
  '/programadores/:id/completado',
  requiereAutenticacion,
  validarParametros(fragmentoParametrosSchema),
  validar(completarProgramadorSchema),
  completar,
)
router.get('/programadores/:id', validarParametros(fragmentoParametrosSchema), detalle)

export default router
