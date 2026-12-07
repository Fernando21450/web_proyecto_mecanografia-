import { Router } from 'express'

import adminRoutes from './admin.routes.js'
import authRoutes from './auth.routes.js'
import estadisticasRoutes from './estadisticas.routes.js'
import healthRoutes from './health.routes.js'
import leccionesRoutes from './lecciones.routes.js'
import perfilRoutes from './perfil.routes.js'
import programadoresRoutes from './programadores.routes.js'
import rankingRoutes from './ranking.routes.js'
import tecladoRoutes from './teclado.routes.js'
import testsRoutes from './tests.routes.js'

const router = Router()

router.use(healthRoutes)
router.use(authRoutes)
router.use(testsRoutes)
router.use(estadisticasRoutes)
router.use(rankingRoutes)
router.use(leccionesRoutes)
router.use(perfilRoutes)
router.use(programadoresRoutes)
router.use(tecladoRoutes)
router.use(adminRoutes)

export default router
