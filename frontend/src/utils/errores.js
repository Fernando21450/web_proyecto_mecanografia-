/**
 * Traduce un error de axios a un texto para el usuario.
 *
 * La API siempre responde `{ ok, data, error }`, así que cuando hay respuesta
 * usamos su mensaje. Si no la hubo, el problema es de red.
 *
 * @param {unknown} error
 * @returns {string}
 */
export function mensajeDeError(error) {
  const mensaje = error?.response?.data?.error?.mensaje
  if (mensaje) {
    return mensaje
  }

  if (error?.request) {
    return 'No se pudo conectar con el servidor. Inténtalo de nuevo.'
  }

  return 'Ha ocurrido un error inesperado.'
}
