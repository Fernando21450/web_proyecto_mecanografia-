import { z } from 'zod'

import { LENGUAJES } from '../data/programadores.js'

const IDS_LENGUAJE = LENGUAJES.map((lenguaje) => lenguaje.id)

const tituloSchema = z
  .string({ error: 'El título es obligatorio.' })
  .trim()
  .min(1, 'El título no puede estar vacío.')
  .max(120, 'El título no puede superar los 120 caracteres.')

const descripcionSchema = z
  .string({ error: 'La descripción es obligatoria.' })
  .trim()
  .min(1, 'La descripción no puede estar vacía.')
  .max(255, 'La descripción no puede superar los 255 caracteres.')

const nivelLeccionSchema = z.coerce
  .number()
  .int('El nivel debe ser un número entero.')
  .min(1, 'El nivel mínimo es 1.')
  .max(255, 'El nivel máximo es 255.')

const nivelFragmentoSchema = z.coerce
  .number()
  .int('El nivel debe ser un número entero.')
  .min(1, 'El nivel mínimo es 1.')
  .max(3, 'El nivel máximo es 3.')

const estrellasMinSchema = z.coerce
  .number()
  .int('Las estrellas mínimas deben ser un número entero.')
  .min(0, 'Las estrellas mínimas no pueden ser negativas.')
  .max(3, 'Las estrellas mínimas no pueden pasar de 3.')

/**
 * Texto de una lección.
 *
 * Las lecciones existentes van en una sola línea y el motor de tecleo no está
 * preparado para saltos internos. Se prohíben también los tabuladores y los
 * guillemets, que no se pueden teclear con un teclado español.
 */
const textoLeccionSchema = z
  .string({ error: 'El texto es obligatorio.' })
  .transform((valor) => valor.replace(/\r\n?/g, '\n').trim())
  .refine((valor) => valor.length > 0, { message: 'El texto no puede estar vacío.' })
  .refine((valor) => valor.length <= 2000, {
    message: 'El texto no puede superar los 2000 caracteres.',
  })
  .refine((valor) => !valor.includes('\n'), {
    message: 'El texto debe ir en una sola línea.',
  })
  .refine((valor) => !valor.includes('\t'), {
    message: 'El texto no puede contener tabuladores.',
  })
  .refine((valor) => !/[«»]/.test(valor), {
    message: 'El texto no puede contener guillemets.',
  })

const codigoFragmentoSchema = z
  .string({ error: 'El código es obligatorio.' })
  .transform((valor) => valor.replace(/\r\n?/g, '\n').trim())
  .refine((valor) => valor.length > 0, { message: 'El código no puede estar vacío.' })
  .refine((valor) => valor.length <= 20000, {
    message: 'El código no puede superar los 20000 caracteres.',
  })
  .refine((valor) => !valor.includes('\t'), {
    message: 'Usa espacios en lugar de tabuladores.',
  })
  .refine((valor) => !valor.split('\n').some((linea) => /[ \u00a0]+$/.test(linea)), {
    message: 'No puede haber espacios al final de una línea.',
  })
  .refine((valor) => !/[«»]/.test(valor), {
    message: 'El código no puede contener guillemets.',
  })

const lenguajeSchema = z.enum(IDS_LENGUAJE, {
  error: 'Elige un lenguaje válido.',
})

export const adminContenidoParametrosSchema = z.object({
  id: z.coerce.number().int().positive('Ese contenido no existe.'),
})

export const adminCrearLeccionSchema = z.object({
  titulo: tituloSchema,
  nivel: nivelLeccionSchema,
  texto: textoLeccionSchema,
  idioma: z.enum(['es'], { error: 'El idioma debe ser es.' }).default('es'),
  estrellas_min: estrellasMinSchema.default(1),
  activa: z.boolean({ error: 'La publicación debe ser verdadera o falsa.' }).default(true),
})

export const adminActualizarLeccionSchema = z
  .object({
    titulo: tituloSchema.optional(),
    nivel: nivelLeccionSchema.optional(),
    texto: textoLeccionSchema.optional(),
    idioma: z.enum(['es'], { error: 'El idioma debe ser es.' }).optional(),
    estrellas_min: estrellasMinSchema.optional(),
    activa: z.boolean({ error: 'La publicación debe ser verdadera o falsa.' }).optional(),
  })
  .refine((datos) => Object.values(datos).some((valor) => valor !== undefined), {
    message: 'Indica al menos un cambio.',
  })

export const adminCrearFragmentoSchema = z.object({
  lenguaje: lenguajeSchema,
  titulo: tituloSchema,
  descripcion: descripcionSchema,
  nivel: nivelFragmentoSchema,
  codigo: codigoFragmentoSchema,
  activo: z.boolean({ error: 'La publicación debe ser verdadera o falsa.' }).default(true),
})

export const adminActualizarFragmentoSchema = z
  .object({
    lenguaje: lenguajeSchema.optional(),
    titulo: tituloSchema.optional(),
    descripcion: descripcionSchema.optional(),
    nivel: nivelFragmentoSchema.optional(),
    codigo: codigoFragmentoSchema.optional(),
    activo: z.boolean({ error: 'La publicación debe ser verdadera o falsa.' }).optional(),
  })
  .refine((datos) => Object.values(datos).some((valor) => valor !== undefined), {
    message: 'Indica al menos un cambio.',
  })
