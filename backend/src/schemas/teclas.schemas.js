import { z } from 'zod'

/** Un teclado físico no llega a 200 teclas, pero deja margen. */
const MAX_TECLAS = 200

/** Un test de 60 s a 400 WPM no llega a 2.000 pulsaciones; 10.000 sobra. */
const MAX_PULSACIONES = 10000

/** Una hora en milisegundos: ningún test razonable acumula más por tecla. */
const MAX_TIEMPO_MS = 3600000

const entradaTeclaSchema = z
  .object({
    tecla: z
      .string()
      .min(1, 'La tecla no puede estar vacía.')
      .max(4, 'La tecla no puede ocupar más de 4 caracteres.')
      // Se permite el espacio, que es una tecla más. Solo se rechazan los caracteres de control, que no se pueden teclear en el test.
      .regex(/^[^\u0000-\u001F\u007F]+$/u, 'La tecla contiene un carácter no válido.'),
    pulsaciones: z
      .number()
      .int('Las pulsaciones deben ser un número entero.')
      .min(1, 'Una tecla registrada debe tener al menos una pulsación.')
      .max(MAX_PULSACIONES),
    errores: z.number().int('Los errores deben ser un número entero.').min(0).max(MAX_PULSACIONES),
    tiempoMs: z.number().int('El tiempo debe ser un número entero.').min(0).max(MAX_TIEMPO_MS).default(0),
    muestrasTiempo: z
      .number()
      .int('Las muestras de tiempo deben ser un número entero.')
      .min(0)
      .max(MAX_PULSACIONES)
      .default(0),
  })
  .refine((datos) => datos.errores <= datos.pulsaciones, {
    message: 'Los errores no pueden superar las pulsaciones.',
    path: ['errores'],
  })
  .refine((datos) => datos.muestrasTiempo <= datos.pulsaciones, {
    message: 'Las muestras de tiempo no pueden superar las pulsaciones.',
    path: ['muestrasTiempo'],
  })

/**
 * Array opcional: los clientes antiguos que no manden `teclas` siguen guardando
 * sus tests y lecciones como siempre.
 */
export const teclasSchema = z
  .array(entradaTeclaSchema)
  .max(MAX_TECLAS, `No se pueden enviar más de ${MAX_TECLAS} teclas distintas.`)
  .default([])
