import { Router } from 'express'

import { crear, historial, mapaCalor } from '../controllers/tests.controller.js'
import { requiereAutenticacion } from '../middlewares/auth.js'
import { validar, validarConsulta, validarParametros } from '../middlewares/validar.js'
import {
  guardarTestSchema,
  historialSchema,
  testParametrosSchema,
} from '../schemas/tests.schemas.js'

const router = Router()

router.post('/tests', requiereAutenticacion, validar(guardarTestSchema), crear)
router.get('/tests', requiereAutenticacion, validarConsulta(historialSchema), historial)
router.get(
  '/tests/:id/teclado',
  requiereAutenticacion,
  validarParametros(testParametrosSchema),
  mapaCalor,
)

export default router
