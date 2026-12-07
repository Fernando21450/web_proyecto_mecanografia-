/**
 * Utilidades puras de la página de análisis de teclado.
 *
 * La API devuelve una entrada por carácter exacto (`a`, `A`, `á`, ` `...). Aquí
 * se agrupan para pintar el mapa físico: mayúsculas y minúsculas comparten
 * tecla, pero los acentos se quedan aparte porque en un teclado español se
 * componen con una tecla muerta y merecen su propia lectura.
 */

/** Filas de la distribución española que se pintan en el mapa. */
export const FILAS_TECLADO = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', "'", '¡'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '´', '+'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ñ'],
  ['<', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '-'],
]

/**
 * Signos que no viven en la fila base pero sí aparecen en los textos. Se
 * agrupan en una fila aparte para que el mapa no los esconda en una lista.
 */
export const FILA_SIGNOS = ['!', '"', '%', '(', ')', '?', '¿', ':', ';']

/** Todas las teclas que tienen un hueco en el mapa. */
const TECLAS_EN_MAPA = new Set([...FILAS_TECLADO.flat(), ...FILA_SIGNOS, ' '])

/**
 * Normaliza una tecla para el mapa.
 *
 * - El espacio es una tecla más y no se toca.
 * - `ñ` y `Ñ` comparten la tecla física `ñ`.
 * - El resto de letras con caja se agrupan por minúscula (`A` con `a`).
 * - Los acentos se quedan como están: `á` no es la tecla `a`, es una
 *   composición con la tecla muerta.
 *
 * @param {string} tecla
 * @returns {string}
 */
export function normalizarTeclaMapa(tecla) {
  if (tecla === ' ') return ' '
  if (tecla === 'ñ' || tecla === 'Ñ') return 'ñ'
  if (tecla.length === 1 && tecla.toLowerCase() !== tecla.toUpperCase()) {
    return tecla.toLowerCase()
  }

  return tecla
}

function acumuladorVacio(tecla) {
  return { tecla, pulsaciones: 0, errores: 0, tiempoMs: 0, muestrasTiempo: 0 }
}

function sumar(acumulador, entrada) {
  acumulador.pulsaciones += entrada.pulsaciones
  acumulador.errores += entrada.errores
  acumulador.tiempoMs += entrada.tiempoMs ?? 0
  acumulador.muestrasTiempo += entrada.muestrasTiempo ?? 0
}

function finalizar(acumulador) {
  const { pulsaciones, errores, tiempoMs, muestrasTiempo } = acumulador
  const aciertos = pulsaciones - errores

  return {
    tecla: acumulador.tecla,
    pulsaciones,
    aciertos,
    errores,
    precision: pulsaciones === 0 ? 0 : Math.round((100 * aciertos * 100) / pulsaciones) / 100,
    tiempoMedioMs: muestrasTiempo === 0 ? null : Math.round(tiempoMs / muestrasTiempo),
    muestrasTiempo,
    tasaError: pulsaciones === 0 ? 0 : errores / pulsaciones,
  }
}

/**
 * Agrupa las entradas de la API en teclas del mapa y teclas de fuera.
 *
 * @param {Array<{ tecla: string, pulsaciones: number, errores: number, tiempoMs?: number, muestrasTiempo?: number }>} teclas
 * @returns {{ mapa: object[], otras: object[] }}
 */
export function agruparTeclas(teclas = []) {
  const mapa = new Map()
  const otras = new Map()

  for (const entrada of teclas) {
    const tecla = normalizarTeclaMapa(entrada.tecla)
    const destino = TECLAS_EN_MAPA.has(tecla) ? mapa : otras
    const acumulador = destino.get(tecla) ?? acumuladorVacio(tecla)

    sumar(acumulador, entrada)
    destino.set(tecla, acumulador)
  }

  return {
    mapa: [...mapa.values()].map(finalizar),
    otras: [...otras.values()]
      .map(finalizar)
      .sort((a, b) => b.pulsaciones - a.pulsaciones || a.tecla.localeCompare(b.tecla, 'es')),
  }
}

/**
 * Nivel de calor de 0 a 4 para pintar una tecla.
 *
 * `maximo` es el peor valor de la métrica en el conjunto. Un valor positivo
 * siempre pinta al menos nivel 1: así se distingue una tecla medida de una que
 * nunca se ha pulsado.
 *
 * @param {number} valor
 * @param {number} maximo
 * @returns {number}
 */
export function nivelCalor(valor, maximo) {
  if (!Number.isFinite(valor) || !Number.isFinite(maximo) || maximo <= 0 || valor <= 0) {
    return 0
  }

  return Math.min(4, Math.max(1, Math.ceil((valor / maximo) * 4)))
}

/**
 * Teclas que más conviene practicar.
 *
 * Se exige un mínimo de pulsaciones para que una tecla pulsada una sola vez con
 * un error no encabece la lista. Las de cero errores no aparecen: no hay nada
 * que corregir.
 *
 * @param {object[]} teclas Entradas de la API, con la tecla exacta.
 * @param {{ minimoPulsaciones?: number, limite?: number }} [opciones]
 * @returns {object[]}
 */
export function calcularDebiles(teclas = [], { minimoPulsaciones = 5, limite = 5 } = {}) {
  return teclas
    .filter((tecla) => tecla.pulsaciones >= minimoPulsaciones && tecla.errores > 0)
    .map((tecla) => ({
      ...tecla,
      tasaError: tecla.errores / tecla.pulsaciones,
    }))
    .sort(
      (a, b) =>
        b.tasaError - a.tasaError ||
        b.errores - a.errores ||
        b.pulsaciones - a.pulsaciones ||
        a.tecla.localeCompare(b.tecla, 'es'),
    )
    .slice(0, limite)
}

/**
 * Nombre legible de una tecla.
 *
 * @param {string} tecla
 * @returns {string}
 */
export function etiquetaTecla(tecla) {
  if (tecla === ' ') return 'Espacio'
  return tecla
}
