import { z } from 'zod'

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('El email no tiene un formato válido.'))

export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'El nombre de usuario debe tener al menos 3 caracteres.')
  .max(50, 'El nombre de usuario no puede superar los 50 caracteres.')
  .regex(/^[A-Za-z0-9_]+$/, 'Solo se permiten letras, números y guion bajo.')

export const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(100, 'La contraseña no puede superar los 100 caracteres.')

export const registroSchema = z.object({
  email: emailSchema,
  username: usernameSchema,
  password: passwordSchema,
})

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

export const cambiarPasswordSchema = z
  .object({
    passwordActual: z.string().min(1, 'Escribe tu contraseña actual.'),
    passwordNueva: passwordSchema,
  })
  .refine((datos) => datos.passwordActual !== datos.passwordNueva, {
    message: 'La contraseña nueva debe ser distinta de la actual.',
    path: ['passwordNueva'],
  })
