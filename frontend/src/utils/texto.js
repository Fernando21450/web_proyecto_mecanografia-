/**
 * Generacion del texto que se teclea.
 *
 * Sin dependencias a proposito: recibe la lista de palabras como parametro y no
 * importa nada, asi que se puede probar en Node con `node --test` o a mano.
 * Quien lo llama decide de donde saca las palabras.
 */

/**
 * Genera un texto de N palabras separadas por espacios.
 *
 * @param {number} cantidad Número de palabras a generar.
 * @param {string[]} palabras Lista de la que se toma el texto.
 * @param {() => number} [aleatorio] Fuente de azar, inyectable para poder fijar
 *   el resultado en las pruebas.
 * @returns {string} El texto generado, o cadena vacía si no hay nada que generar.
 */
export function generarTextoPalabras(cantidad, palabras, aleatorio = Math.random) {
  if (!Array.isArray(palabras) || palabras.length === 0) {
    return ''
  }

  const total = Math.floor(cantidad)
  if (!Number.isFinite(total) || total <= 0) {
    return ''
  }

  // Una palabra puede repetirse: con 247 palabras en la lista es prácticamente
  // imposible que se note, y garantiza que el texto nunca se quede corto.
  const generadas = []
  for (let indice = 0; indice < total; indice++) {
    generadas.push(palabras[Math.floor(aleatorio() * palabras.length)])
  }

  return generadas.join(' ')
}
