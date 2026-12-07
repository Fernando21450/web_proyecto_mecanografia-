import { z } from 'zod'

import { teclasSchema } from './teclas.schemas.js'

export const guardarTestSchema = z.object({
  wpm: z.number().int().min(0, 'El WPM no puede ser negativo.').max(400, 'El WPM supera el máximo razonable.'),
  precision: z.number().min(0).max(100, 'La precisión va de 0 a 100.'),
  consistencia: z.number().min(0).max(100, 'La consistencia va de 0 a 100.'),
  modo: z.enum(['tiempo', 'palabras']),
  // En modo palabras el frontend manda 0, como indican los comentarios del
  // esquema de la tabla.
  duracion: z.number().int().min(0).max(3600).default(0),
  caracteres: z.number().int().min(0).max(100000).default(0),
  errores: z.number().int().min(0).max(100000).default(0),
  /**
   * Minutos que hay que restar a UTC para obtener el día local del navegador.
   *
   * No se guarda en `tests`: solo se usa para evaluar las rachas al otorgar
   * logros. Es lo que devuelve `Date#getTimezoneOffset`, y el rango cubre de
   * UTC−14 a UTC+14. Sin este dato, un test a las 23:30 en Madrid contaría
   * como el día siguiente porque el servidor MySQL vive en UTC.
   */
  desfase: z.number().int().min(-840).max(840).default(0),
  /**
   * Totales por tecla de esta sesión. Son opcionales para no romper a un
   * cliente antiguo; si vienen, alimentan la página de análisis de teclado.
   */
  teclas: teclasSchema,
})

/**
 * Parámetros del historial paginado.
 *
 * `z.coerce.number()` porque los query params llegan como texto: sin la
 * conversión, `?pagina=2` sería la cadena "2" y `pagina - 1` daría "1" o NaN.
 */
export const historialSchema = z.object({
  pagina: z.coerce.number().int().min(1, 'La página empieza en 1.').default(1),
  limite: z.coerce.number().int().min(1).max(100, 'Como mucho 100 tests por página.').default(20),
})

/** Parámetros de la URL del mapa de calor de un test. */
export const testParametrosSchema = z.object({
  id: z.coerce.number().int().positive('Ese test no existe.'),
})
