import { z } from 'zod'

import { emailSchema, passwordSchema, usernameSchema } from './auth.schemas.js'


export const adminUsuarioParametrosSchema = z.object({
  id: z.coerce.number().int().positive('Ese usuario no existe.'),
})

export const adminCrearUsuarioSchema = z.object({
  email: emailSchema,
  username: usernameSchema,
  password: passwordSchema,
  rol: z
    .enum(['usuario', 'admin'], {
      error: 'El rol debe ser usuario o admin.',
    })
    .default('usuario'),
})

export const adminUsuariosSchema = z.object({
  buscar: z.string().trim().max(100, 'La búsqueda es demasiado larga.').default(''),
  rol: z.enum(['todos', 'usuario', 'admin']).default('todos'),
  estado: z.enum(['todos', 'activos', 'bloqueados']).default('todos'),
  pagina: z.coerce.number().int().min(1, 'La página empieza en 1.').default(1),
  limite: z
    .coerce.number()
    .int()
    .min(1)
    .max(100, 'Como mucho 100 usuarios por página.')
    .default(25),
})

export const adminActualizarUsuarioSchema = z
  .object({
    rol: z.enum(['usuario', 'admin'], {
      error: 'El rol debe ser usuario o admin.',
    }).optional(),
    bloqueado: z.boolean({ error: 'El estado debe ser verdadero o falso.' }).optional(),
  })
  .refine((datos) => datos.rol !== undefined || datos.bloqueado !== undefined, {
    message: 'Indica al menos un cambio: rol o bloqueado.',
  })

export const adminAuditoriaSchema = z.object({
  pagina: z.coerce.number().int().min(1, 'La página empieza en 1.').default(1),
  limite: z
    .coerce.number()
    .int()
    .min(1)
    .max(100, 'Como mucho 100 acciones por página.')
    .default(25),
})
