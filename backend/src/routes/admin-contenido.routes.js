import { Router } from 'express'

import {
  actualizarFragmentoHandler,
  actualizarLeccionHandler,
  crearFragmentoHandler,
  crearLeccionHandler,
  detalleFragmento,
  detalleLeccion,
  listado,
} from '../controllers/admin-contenido.controller.js'
import { validar, validarParametros } from '../middlewares/validar.js'
import {
  adminActualizarFragmentoSchema,
  adminActualizarLeccionSchema,
  adminContenidoParametrosSchema,
  adminCrearFragmentoSchema,
  adminCrearLeccionSchema,
} from '../schemas/admin-contenido.schemas.js'


const router = Router()

router.get('/admin/contenido', listado)

router.get(
  '/admin/contenido/lecciones/:id',
  validarParametros(adminContenidoParametrosSchema),
  detalleLeccion,
)
router.post('/admin/contenido/lecciones', validar(adminCrearLeccionSchema), crearLeccionHandler)
router.patch(
  '/admin/contenido/lecciones/:id',
  validarParametros(adminContenidoParametrosSchema),
  validar(adminActualizarLeccionSchema),
  actualizarLeccionHandler,
)

router.get(
  '/admin/contenido/fragmentos/:id',
  validarParametros(adminContenidoParametrosSchema),
  detalleFragmento,
)
router.post(
  '/admin/contenido/fragmentos',
  validar(adminCrearFragmentoSchema),
  crearFragmentoHandler,
)
router.patch(
  '/admin/contenido/fragmentos/:id',
  validarParametros(adminContenidoParametrosSchema),
  validar(adminActualizarFragmentoSchema),
  actualizarFragmentoHandler,
)

export default router
