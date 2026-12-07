import { z } from 'zod'

export const rankingSchema = z.object({
  modo: z.enum(['todos', 'tiempo', 'palabras']).default('todos'),
  periodo: z.enum(['todo', 'semana', 'mes']).default('todo'),
  pagina: z.coerce.number().int().min(1, 'La página empieza en 1.').default(1),
  limite: z.coerce.number().int().min(1).max(100, 'Como mucho 100 puestos por página.').default(20),
})
