import { Router } from 'express'

import { estadisticas } from '../controllers/estadisticas.controller.js'
import { requiereAutenticacion } from '../middlewares/auth.js'

const router = Router()

router.get('/estadisticas', requiereAutenticacion, estadisticas)

export default router
