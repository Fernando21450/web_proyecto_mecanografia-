import { z } from 'zod'

import { esFechaISOValida, validarRangoPersonalizado } from '../utils/informes.js'


const fechaSchema = z
  .string({ error: 'La fecha debe ser una cadena.' })
  .refine(esFechaISOValida, { message: 'La fecha debe tener el formato AAAA-MM-DD.' })

export const adminInformesSchema = z
  .object({
    periodo: z
      .enum(['7d', '30d', '90d', 'todo', 'personalizado'], {
        error: 'El periodo no es válido.',
      })
      .default('30d'),
    desde: fechaSchema.optional(),
    hasta: fechaSchema.optional(),
  })
  .superRefine((datos, contexto) => {
    if (datos.periodo !== 'personalizado') return

    const error = validarRangoPersonalizado(datos.desde, datos.hasta)
    if (!error) return

    contexto.addIssue({
      code: 'custom',
      path: [datos.desde === undefined ? 'desde' : 'hasta'],
      message: error,
    })
  })
