import { Router } from 'express'

import { perfil } from '../controllers/perfil.controller.js'
import { requiereAutenticacion } from '../middlewares/auth.js'
import { validarConsulta } from '../middlewares/validar.js'
import { perfilSchema } from '../schemas/perfil.schemas.js'

const router = Router()

router.get('/perfil', requiereAutenticacion, validarConsulta(perfilSchema), perfil)

export default router
