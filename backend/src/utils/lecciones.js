/** Precisión mínima para considerar la lección superada (1 estrella). */
export const PRECISION_MINIMA = 80

/** Precisión mínima para optar a 2 estrellas. */
export const PRECISION_DOS = 90

/** Precisión mínima para optar a 3 estrellas. */
export const PRECISION_TRES = 97

/** WPM extra sobre el objetivo para la tercera estrella. */
export const MARGEN_TRES = 15

/**
 * Objetivo de velocidad de una lección.
 *
 * Escala con el nivel: 17 WPM en la primera y 115 en la última. Es una meta
 * razonable para texto corto y deja margen para que la precisión sea la que
 * decida las estrellas.
 *
 * @param {number} nivel 1..50
 * @returns {number}
 */
export function objetivoWpm(nivel) {
  return 15 + nivel * 2
}

/**
 * Umbrales que se muestran en la ficha de la lección.
 *
 * @param {number} nivel
 * @returns {{ una: object, dos: object, tres: object }}
 */
export function objetivos(nivel) {
  const wpm = objetivoWpm(nivel)

  return {
    una: { precision: PRECISION_MINIMA },
    dos: { wpm, precision: PRECISION_DOS },
    tres: { wpm: wpm + MARGEN_TRES, precision: PRECISION_TRES },
  }
}

/**
 * Estrellas de un intento.
 *
 * 0 significa que no se supera la lección: se ha terminado el texto, pero con
 * demasiados errores. Las estrellas se acumulan con `GREATEST` en la base, así
 * que repetir nunca baja la marca.
 *
 * @param {number} nivel
 * @param {number} wpm
 * @param {number} precision
 * @returns {0|1|2|3}
 */
export function calcularEstrellas(nivel, wpm, precision) {
  const { dos, tres } = objetivos(nivel)

  if (precision >= tres.precision && wpm >= tres.wpm) return 3
  if (precision >= dos.precision && wpm >= dos.wpm) return 2
  if (precision >= PRECISION_MINIMA) return 1
  return 0
}
