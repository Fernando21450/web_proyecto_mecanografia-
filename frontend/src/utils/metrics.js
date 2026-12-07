/**
 * Cálculos de métricas del test de tecleo.
 *
 * Sin dependencias del navegador: se importan tanto desde la interfaz como
 * desde tests de Node.
 */

/** Caracteres que se consideran una "palabra" en la convención estándar de WPM. */
const CARACTERES_POR_PALABRA = 5

/**
 * Calcula las palabras por minuto (WPM).
 *
 * Convención estándar: una palabra equivale a 5 caracteres, de modo que
 *   WPM = (caracteres / 5) / (segundos / 60)
 *
 * @param {number} caracteresCorrectos Caracteres tecleados sin error.
 * @param {number} segundos Duración total en segundos.
 * @returns {number} WPM redondeado; 0 si los datos no permiten calcularlo.
 */
export function calcularWPM(caracteresCorrectos, segundos) {
  if (!Number.isFinite(caracteresCorrectos) || !Number.isFinite(segundos)) {
    return 0
  }

  // Sin tiempo transcurrido no hay ritmo que medir, y un WPM negativo no existe.
  if (caracteresCorrectos < 0 || segundos <= 0) {
    return 0
  }

  const palabras = caracteresCorrectos / CARACTERES_POR_PALABRA
  const minutos = segundos / 60

  return Math.round(palabras / minutos)
}

/**
 * Calcula la precisión del tecleo en porcentaje.
 *
 * @param {number} correctos Caracteres escritos correctamente.
 * @param {number} totales Caracteres tecleados en total (incluye los fallados).
 * @returns {number} Porcentaje con 2 decimales; 0 si no se tecleó nada.
 */
export function calcularPrecision(correctos, totales) {
  if (!Number.isFinite(correctos) || !Number.isFinite(totales)) {
    return 0
  }

  // Sin caracteres tecleados no hay precisión que medir. Devolvemos 0 en lugar
  // de 100 para no regalar un 100 % que el usuario no se ha ganado.
  if (totales <= 0) {
    return 0
  }

  const precision = (correctos / totales) * 100

  return Math.round(precision * 100) / 100
}

/**
 * Calcula la consistencia del ritmo a lo largo del test.
 *
 * Se apoya en el coeficiente de variación (desviación estándar entre la media,
 * en porcentaje) y devuelve su complemento:
 *   100 % = ritmo perfectamente uniforme, valores bajos = muy irregular.
 *
 * Devolvemos 100 − CV y no el CV a secas para que "más alto = mejor", que es lo
 * que espera quien lee "Consistencia %" en la ficha de resultados. Este valor
 * se guarda en la columna `tests.consistencia`, así que la semántica queda
 * fijada aquí.
 *
 * @param {number[]} wpmsPorSegundo WPM instantáneo de cada segundo del test.
 * @returns {number} Porcentaje con 2 decimales acotado a [0, 100]; 0 si no hay
 *   muestras suficientes.
 */
export function calcularConsistencia(wpmsPorSegundo) {
  // Con menos de 2 muestras no hay dispersión que calcular.
  if (!Array.isArray(wpmsPorSegundo) || wpmsPorSegundo.length < 2) {
    return 0
  }

  const media =
    wpmsPorSegundo.reduce((suma, wpm) => suma + wpm, 0) / wpmsPorSegundo.length

  if (media === 0) {
    return 0
  }

  // Desviación poblacional: la muestra es el test completo, no una parte de él.
  const varianza =
    wpmsPorSegundo.reduce((suma, wpm) => suma + (wpm - media) ** 2, 0) / wpmsPorSegundo.length

  const desviacion = Math.sqrt(varianza)
  const coeficiente = (desviacion / media) * 100

  // Acotado: un coeficiente mayor que 100 daría una consistencia negativa, que
  // no significa nada para quien la lee.
  const consistencia = Math.min(100, Math.max(0, 100 - coeficiente))

  return Math.round(consistencia * 100) / 100
}
