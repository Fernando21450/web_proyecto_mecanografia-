import { Router } from 'express'

import { teclado } from '../controllers/teclado.controller.js'
import { requiereAutenticacion } from '../middlewares/auth.js'

/** Análisis personal de teclado. */
const router = Router()

router.get('/teclado', requiereAutenticacion, teclado)

export default router
