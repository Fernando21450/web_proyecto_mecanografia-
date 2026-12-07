import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'

import { env } from './config/env.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { limitadorGlobal } from './middlewares/limitadores.js'
import { notFound } from './middlewares/notFound.js'
import rutas from './routes/index.js'
import { exito } from './utils/respuestas.js'

export function crearApp() {
  const app = express()

  app.disable('x-powered-by')

  app.set('trust proxy', 1)

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'same-site' },
    }),
  )

  app.use(
    cors({
      origin: (origen, callback) => {
        if (origen === undefined) {
          return callback(null, true)
        }

        callback(null, origen === env.CORS_ORIGIN)
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      credentials: true,
    }),
  )

  app.use(limitadorGlobal)

  // Analiza la cookie del refresh antes de las rutas que la leen.
  app.use(cookieParser())

  app.use(express.json({ limit: '100kb' }))
  app.use(express.urlencoded({ extended: false, limit: '100kb' }))

  // Raíz: lista los endpoints disponibles, para no devolver un 404 críptico a
  // quien abra http://localhost:3000 y se pregunte si el servidor está vivo.
  app.get('/', (_req, res) => {
    exito(res, {
      nombre: 'Mecanografía API',
      version: '0.0.1',
      endpoints: {
        salud: 'GET /api/health',
        registro: 'POST /api/auth/registro',
        login: 'POST /api/auth/login',
        refresh: 'POST /api/auth/refresh',
        logout: 'POST /api/auth/logout',
        yo: 'GET /api/auth/yo',
        cambiarPassword: 'PUT /api/auth/password',
        guardarTest: 'POST /api/tests',
        historial: 'GET /api/tests',
        mapaCalorTest: 'GET /api/tests/:id/teclado',
        estadisticas: 'GET /api/estadisticas',
        ranking: 'GET /api/ranking',
        lecciones: 'GET /api/lecciones',
        leccion: 'GET /api/lecciones/:id',
        completarLeccion: 'POST /api/lecciones/:id/completar',
        perfil: 'GET /api/perfil',
        teclado: 'GET /api/teclado',
        programadores: 'GET /api/programadores',
        programador: 'GET /api/programadores/:id',
        progresoProgramadores: 'GET /api/programadores/progreso',
        completarProgramador: 'POST /api/programadores/:id/completado',
      },
    })
  })

  app.use('/api', rutas)

  // El orden importa: 404 primero para que lo que no exista llegue al
  // manejador, y el manejador el último para que capture los errores de todo.
  app.use(notFound)
  app.use(errorHandler)

  return app
}

