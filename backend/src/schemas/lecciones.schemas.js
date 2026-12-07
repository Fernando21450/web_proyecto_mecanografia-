import { z } from 'zod'

import { teclasSchema } from './teclas.schemas.js'


export const leccionParametrosSchema = z.object({
  id: z.coerce.number().int().positive('La lección no existe.'),
})

export const completarLeccionSchema = z.object({
  wpm: z.coerce.number().int().min(0).max(400),
  precision: z.coerce.number().min(0).max(100),
  // Las lecciones también alimentan el análisis de teclado, aunque no se guarden en `tests` ni cuenten para el ranking.
  teclas: teclasSchema,
})
