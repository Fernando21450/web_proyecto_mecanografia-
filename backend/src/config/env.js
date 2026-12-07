import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import dotenv from 'dotenv'
import { z } from 'zod'

import { enteroPositivo, puerto } from './validadores.js'

const aqui = dirname(fileURLToPath(import.meta.url))
const raizBackend = resolve(aqui, '..', '..')
const rutaEnv = resolve(raizBackend, '.env')

if (existsSync(rutaEnv)) {
  // quiet: true silencia el "injected env (11) from .env" que imprime dotenv 18.
  dotenv.config({ path: rutaEnv, quiet: true })
}

const esquema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: puerto('PORT', 3000),

  DB_HOST: z.string().min(1, 'DB_HOST no puede estar vacio'),
  DB_PORT: puerto('DB_PORT', 3306),
  DB_USER: z.string().min(1, 'DB_USER no puede estar vacio'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1, 'DB_NAME no puede estar vacio'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  JWT_EXPIRES_IN: z.string().min(1, 'JWT_EXPIRES_IN no puede estar vacio'),
  JWT_REFRESH_EXPIRES_IN: z.string().min(1, 'JWT_REFRESH_EXPIRES_IN no puede estar vacio'),

  RATE_LIMIT_WINDOW_MS: enteroPositivo('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
  RATE_LIMIT_GLOBAL: enteroPositivo('RATE_LIMIT_GLOBAL', 300),
  RATE_LIMIT_SENSIBLE: enteroPositivo('RATE_LIMIT_SENSIBLE', 10),

  CORS_ORIGIN: z.string().default('http://localhost:5173'),
})

const resultado = esquema.safeParse(process.env)

if (!resultado.success) {
  const problemas = resultado.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n')

  const pistas = existsSync(rutaEnv)
    ? ''
    : `\n\nNo se encontro ${rutaEnv}. Copia .env.example a .env y rellenalo.`

  throw new Error(`Faltan variables de entorno o no son validas:\n${problemas}\n${pistas}`)
}

export const env = resultado.data

export const SECRETO_DE_EJEMPLO =
  '1_lwO5HK9VEK7QYfV5R614K3-BzmIb4eCjiZ-fJZjEJX66PWxitnBY3Xl1EFXrln'
