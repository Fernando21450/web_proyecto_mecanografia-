/**
 * Forma única de las respuestas.
 *
 * El frontend solo tiene que mirar `ok`: si es true usa `data`, si es false
 * mira `error.codigo` para decidir qué mensaje enseñar. Así ningún endpoint
 * devuelve 404 con texto plano y otro 404 con un objeto.
 */

/**
 * Respuesta correcta.
 *
 * @param {import('express').Response} res
 * @param {unknown} [data] Carga útil.
 * @param {number} [estado] 200 por defecto; 201 al crear.
 */
export function exito(res, data = null, estado = 200) {
  return res.status(estado).json({ ok: true, data, error: null })
}

/**
 * Respuesta de error.
 *
 * @param {import('express').Response} res
 * @param {{ estado: number, codigo: string, mensaje: string, detalles?: unknown }} error
 */
export function fallo(res, error) {
  return res.status(error.estado).json({
    ok: false,
    data: null,
    error: {
      codigo: error.codigo,
      mensaje: error.mensaje,
      ...(error.detalles ? { detalles: error.detalles } : {}),
    },
  })
}
