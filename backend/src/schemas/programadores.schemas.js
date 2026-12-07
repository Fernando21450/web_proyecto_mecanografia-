import { z } from 'zod'

export const fragmentoParametrosSchema = z.object({
  id: z.coerce.number().int().positive('Ese fragmento no existe.'),
})

export const completarProgramadorSchema = z.object({
  wpm: z.number().int().min(0, 'El WPM no puede ser negativo.').max(400, 'El WPM supera el máximo razonable.'),
  precision: z.number().min(0).max(100, 'La precisión va de 0 a 100.'),
  consistencia: z.number().min(0).max(100, 'La consistencia va de 0 a 100.'),
  caracteres: z.number().int().min(0).max(100000).default(0),
  errores: z.number().int().min(0).max(100000).default(0),
})
