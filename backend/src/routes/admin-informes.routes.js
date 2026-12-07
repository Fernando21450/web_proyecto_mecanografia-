import { Router } from 'express'

import {
  actividad,
  auditoria,
  contenido,
  usuarios,
} from '../controllers/admin-informes.controller.js'
import { validarConsulta } from '../middlewares/validar.js'
import { adminInformesSchema } from '../schemas/admin-informes.schemas.js'


const router = Router()

router.get('/admin/informes/actividad', validarConsulta(adminInformesSchema), actividad)
router.get('/admin/informes/usuarios', validarConsulta(adminInformesSchema), usuarios)
router.get('/admin/informes/contenido', validarConsulta(adminInformesSchema), contenido)
router.get('/admin/informes/auditoria', validarConsulta(adminInformesSchema), auditoria)

export default router
