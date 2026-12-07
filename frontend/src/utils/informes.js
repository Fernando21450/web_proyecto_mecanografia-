/**
 * Utilidades de los informes del panel.
 *
 * Son funciones puras para poder probarlas sin navegador. La descarga CSV toca
 * el DOM solo cuando se llama desde la interfaz.
 */

export const OPCIONES_PERIODO = [
  { valor: '7d', etiqueta: 'Últimos 7 días' },
  { valor: '30d', etiqueta: 'Últimos 30 días' },
  { valor: '90d', etiqueta: 'Últimos 90 días' },
  { valor: 'todo', etiqueta: 'Todo el histórico' },
  { valor: 'personalizado', etiqueta: 'Rango personalizado' },
]

const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/
const DIA_MS = 24 * 60 * 60 * 1000

/** @param {string} valor */
export function esFechaISOValida(valor) {
  if (typeof valor !== 'string' || !FORMATO_FECHA.test(valor)) return false

  const [anio, mes, dia] = valor.split('-').map(Number)
  if (anio < 1970 || anio > 9999) return false

  const fecha = new Date(Date.UTC(anio, mes - 1, dia))
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  )
}

/** Fecha de hoy en el calendario local. */
export function hoyISO(fecha = new Date()) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

/**
 * @param {string} fecha
 * @param {number} dias
 * @returns {string}
 */
export function sumarDiasISO(fecha, dias) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const resultado = new Date(Date.UTC(anio, mes - 1, dia))
  resultado.setUTCDate(resultado.getUTCDate() + dias)
  return resultado.toISOString().slice(0, 10)
}

/**
 * @param {string} desde
 * @param {string} hasta
 * @returns {number}
 */
export function diasEntreISO(desde, hasta) {
  const [a1, m1, d1] = desde.split('-').map(Number)
  const [a2, m2, d2] = hasta.split('-').map(Number)
  return Math.floor((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / DIA_MS) + 1
}

/**
 * Validación de cliente del rango personalizado. El servidor vuelve a
 * comprobarlo: esto solo evita una petición que ya sabemos que va a fallar.
 *
 * @param {string} desde
 * @param {string} hasta
 * @returns {string}
 */
export function validarRangoPersonalizado(desde, hasta) {
  if (!esFechaISOValida(desde)) return 'La fecha de inicio no es válida.'
  if (!esFechaISOValida(hasta)) return 'La fecha de fin no es válida.'
  if (desde > hasta) return 'La fecha de inicio no puede ser posterior a la de fin.'
  if (diasEntreISO(desde, hasta) > 366) return 'El rango no puede superar los 366 días.'
  return ''
}

function fechaLocal(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

const FORMATO_DIA = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
})

const FORMATO_MES = new Intl.DateTimeFormat('es-ES', {
  month: 'short',
  year: 'numeric',
})

/**
 * Etiqueta corta para los puntos de una serie.
 *
 * @param {string} fecha
 * @param {'dia'|'mes'} granularidad
 * @returns {string}
 */
export function etiquetaFechaSerie(fecha, granularidad) {
  if (!esFechaISOValida(fecha)) return fecha
  return granularidad === 'mes'
    ? FORMATO_MES.format(fechaLocal(fecha))
    : FORMATO_DIA.format(fechaLocal(fecha))
}

/**
 * Texto de una cantidad de tramos temporales.
 *
 * @param {number} cantidad
 * @param {'dia'|'mes'} granularidad
 * @returns {string}
 */
export function etiquetaCantidadPeriodos(cantidad, granularidad) {
  const numero = Number(cantidad) || 0
  const esMes = granularidad === 'mes'
  const unidad = esMes ? 'mes' : 'día'
  return `${numero} ${unidad}${numero === 1 ? '' : esMes ? 'es' : 's'}`
}

/**
 * Filas de una serie que tienen un valor real.
 *
 * Las medias de un tramo sin tests llegan como `null`. Se descartan para no
 * pintar un cero que signifique «nadie hizo tests» como si fuera un WPM real.
 *
 * @param {object[]} serie
 * @param {string} campo
 * @returns {object[]}
 */
export function serieConDatos(serie, campo) {
  return (serie ?? []).filter((fila) => {
    const valor = fila?.[campo]
    return valor !== null && valor !== undefined && Number.isFinite(Number(valor))
  })
}

/** Máximo de puntos que se dibujan en una serie temporal. */
export const MAX_PUNTOS_GRAFICA = 120

/**
 * @param {object[]} serie
 * @returns {boolean}
 */
export function puedeGraficarseSerie(serie) {
  return Array.isArray(serie) && serie.length <= MAX_PUNTOS_GRAFICA
}

/**
 * Ranking de lecciones con completadas, de mayor a menor.
 *
 * @param {object[]} lecciones
 * @param {'completadasPeriodo'|'completadasHistoricas'} campo
 * @param {number} [limite]
 * @returns {object[]}
 */
export function topLecciones(lecciones, campo, limite = 10) {
  return [...(lecciones ?? [])]
    .filter((leccion) => Number(leccion?.[campo]) > 0)
    .sort((a, b) => Number(b[campo]) - Number(a[campo]))
    .slice(0, limite)
}

/**
 * Lecciones activas que todavía no ha completado nadie.
 *
 * @param {object[]} lecciones
 * @returns {number}
 */
export function leccionesSinCompletar(lecciones) {
  return (lecciones ?? []).filter(
    (leccion) => Boolean(leccion?.activa) && Number(leccion?.completadasHistoricas) === 0,
  ).length
}

/**
 * Escapa una celda para CSV con separador `;`.
 *
 * Además de las comillas y los saltos de línea, neutraliza las celdas que Excel
 * interpretaría como fórmula. Un nombre de usuario o un título no deberían
 * poder ejecutar nada al abrir el archivo.
 *
 * @param {unknown} valor
 * @returns {string}
 */
export function escaparCelda(valor) {
  let texto = valor === null || valor === undefined ? '' : String(valor)

  if (/^[=+\-@\t\r]/.test(texto)) {
    texto = `'${texto}`
  }

  if (/[;"\r\n]/.test(texto)) {
    texto = `"${texto.replaceAll('"', '""')}"`
  }

  return texto
}

/**
 * Genera el contenido CSV, con BOM para que Excel respete los acentos.
 *
 * @param {Array<{ etiqueta: string, valor: (fila: object) => unknown }>} columnas
 * @param {object[]} filas
 * @returns {string}
 */
export function generarCsv(columnas, filas) {
  const cabecera = columnas.map((columna) => escaparCelda(columna.etiqueta)).join(';')
  const cuerpo = filas.map((fila) =>
    columnas.map((columna) => escaparCelda(columna.valor(fila))).join(';'),
  )

  return `\uFEFF${[cabecera, ...cuerpo].join('\r\n')}`
}

/**
 * Descarga una tabla como CSV desde el navegador.
 *
 * @param {string} nombre
 * @param {Array<{ etiqueta: string, valor: (fila: object) => unknown }>} columnas
 * @param {object[]} filas
 */
export function descargarCsv(nombre, columnas, filas) {
  const contenido = generarCsv(columnas, filas)
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')

  enlace.href = url
  enlace.download = `${nombre}.csv`
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  URL.revokeObjectURL(url)
}
