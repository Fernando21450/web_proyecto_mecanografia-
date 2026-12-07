import { Router } from 'express'

import { ranking } from '../controllers/ranking.controller.js'
import { autenticacionOpcional } from '../middlewares/auth.js'
import { validarConsulta } from '../middlewares/validar.js'
import { rankingSchema } from '../schemas/ranking.schemas.js'

/**
 * Ranking global.
 *
 * Sin `requiereAutenticacion` a propósito: cualquiera puede ver la tabla. La
 * autenticación es opcional solo para poder resaltar la posición propia.
 */
const router = Router()

router.get('/ranking', autenticacionOpcional, validarConsulta(rankingSchema), ranking)

export default router
