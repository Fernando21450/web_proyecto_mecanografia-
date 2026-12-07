import { Router } from 'express'

import adminContenidoRoutes from './admin-contenido.routes.js'
import adminInformesRoutes from './admin-informes.routes.js'
import {
  actualizar,
  auditoria,
  crear,
  detalle,
  listado,
  resumen,
  revocarSesiones,
} from '../controllers/admin.controller.js'
import { requiereAdmin, requiereAutenticacion } from '../middlewares/auth.js'
import { validar, validarConsulta, validarParametros } from '../middlewares/validar.js'
import {
  adminActualizarUsuarioSchema,
  adminAuditoriaSchema,
  adminCrearUsuarioSchema,
  adminUsuarioParametrosSchema,
  adminUsuariosSchema,
} from '../schemas/admin.schemas.js'


const router = Router()

router.use('/admin', requiereAutenticacion, requiereAdmin)

router.use(adminContenidoRoutes)
router.use(adminInformesRoutes)

router.get('/admin/resumen', resumen)

router.get('/admin/usuarios', validarConsulta(adminUsuariosSchema), listado)

router.post('/admin/usuarios', validar(adminCrearUsuarioSchema), crear)

router.get(
  '/admin/usuarios/:id',
  validarParametros(adminUsuarioParametrosSchema),
  detalle,
)

router.patch(
  '/admin/usuarios/:id',
  validarParametros(adminUsuarioParametrosSchema),
  validar(adminActualizarUsuarioSchema),
  actualizar,
)

router.post(
  '/admin/usuarios/:id/revocar-sesiones',
  validarParametros(adminUsuarioParametrosSchema),
  revocarSesiones,
)

router.get('/admin/auditoria', validarConsulta(adminAuditoriaSchema), auditoria)

export default router
