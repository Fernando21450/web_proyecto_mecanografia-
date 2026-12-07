/**
 * Utilidades de la sección de programadores en el frontend.
 *
 * El motor de tecleo espera un texto plano. Aquí se normaliza el código y se
 * parte en líneas para poder pintar números de línea y colocar bien el cursor.
 */

export const TODOS = 'todos'

const ETIQUETAS_NIVEL = {
  1: 'Principiante',
  2: 'Intermedio',
  3: 'Avanzado',
}

/**
 * Deja el código en la forma exacta que se va a teclear.
 *
 * - Convierte CRLF y CR en LF.
 * - Cambia tabuladores por dos espacios: el texto del backend usa espacios y
 *   la tecla Tab insertará dos, así que el usuario nunca ve una diferencia
 *   invisible.
 * - Quita espacios al final de cada línea, que serían imposibles de detectar.
 *
 * @param {string} codigo
 * @returns {string}
 */
export function normalizarCodigo(codigo) {
  return String(codigo ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '  ')
    .split('\n')
    .map((linea) => linea.replace(/[ \u00a0]+$/g, ''))
    .join('\n')
}

/**
 * @param {number} nivel
 * @returns {string}
 */
export function etiquetaNivel(nivel) {
  return ETIQUETAS_NIVEL[nivel] ?? 'Sin nivel'
}

/**
 * Filtra el catálogo por lenguaje. `todos` devuelve una copia de la lista.
 *
 * @param {Array<{ lenguaje: string }>} fragmentos
 * @param {string} lenguaje
 * @returns {Array<{ lenguaje: string }>}
 */
export function filtrarFragmentos(fragmentos, lenguaje) {
  if (!lenguaje || lenguaje === TODOS) return [...fragmentos]
  return fragmentos.filter((fragmento) => fragmento.lenguaje === lenguaje)
}

/**
 * @param {string} codigo
 * @returns {number}
 */
export function contarCaracteres(codigo) {
  return [...String(codigo ?? '')].length
}

/**
 * @param {string} codigo
 * @returns {number}
 */
export function contarLineas(codigo) {
  const texto = String(codigo ?? '')
  return texto === '' ? 0 : texto.split('\n').length
}

/**
 * Agrupa los caracteres del motor por líneas.
 *
 * Cada fila lleva el índice del salto de línea (o la longitud total en la
 * última), que es lo que permite pintar el cursor al final de una línea vacía
 * o justo antes de un salto.
 *
 * @param {Array<{ caracter: string, indice: number, estado: string }>} caracteres
 * @returns {Array<{ numero: number, caracteres: Array<object>, fin: number }>}
 */
export function lineasDeCodigo(caracteres) {
  const lineas = []
  let actual = { numero: 1, caracteres: [] }

  for (const caracter of caracteres) {
    if (caracter.caracter === '\n') {
      actual.fin = caracter.indice
      lineas.push(actual)
      actual = { numero: actual.numero + 1, caracteres: [] }
    } else {
      actual.caracteres.push(caracter)
    }
  }

  actual.fin = caracteres.length
  lineas.push(actual)

  return lineas
}
