import { z } from 'zod'

export const perfilSchema = z.object({
  desfase: z.coerce.number().int().min(-840).max(840).default(0),
})
