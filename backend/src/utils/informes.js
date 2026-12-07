const DIA_MS = 24 * 60 * 60 * 1000
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/

/**
 * @param {string} valor
 * @returns {boolean}
 */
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

/** Fecha de hoy en el calendario local, que es el que usa MySQL. */
export function hoyISO(fecha = new Date()) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

/**
 * Suma o resta días a una fecha ISO.
 *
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
 * Diferencia inclusiva en días entre dos fechas ISO.
 *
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
 * Valida el rango personalizado. Devuelve el mensaje de error o `null`.
 *
 * @param {string|undefined} desde
 * @param {string|undefined} hasta
 * @returns {string|null}
 */
export function validarRangoPersonalizado(desde, hasta) {
  if (!esFechaISOValida(desde)) return 'La fecha de inicio no es válida.'
  if (!esFechaISOValida(hasta)) return 'La fecha de fin no es válida.'
  if (desde > hasta) return 'La fecha de inicio no puede ser posterior a la de fin.'
  if (diasEntreISO(desde, hasta) > 366) return 'El rango no puede superar los 366 días.'
  return null
}

/** Etiqueta legible de una fecha ISO, sin desplazarla de zona horaria. */
function fechaLocal(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

/**
 * @param {string} fecha
 * @returns {string}
 */
export function formatearFechaCorta(fecha) {
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(fechaLocal(fecha))
}

/**
 * Resuelve el periodo pedido por el panel.
 *
 * `todo` no tiene límite inferior, pero conserva `hasta` para que las series
 * mensuales lleguen al mes actual. El resto de periodos son rangos inclusivos.
 *
 * @param {{ periodo?: string, desde?: string, hasta?: string }} consulta
 * @param {string} [hoy]
 * @returns {{
 *   tipo: string,
 *   desde: string|null,
 *   hasta: string,
 *   etiqueta: string,
 *   granularidad: 'dia'|'mes',
 * }}
 */
export function resolverPeriodo(consulta, hoy = hoyISO()) {
  const tipo = consulta.periodo ?? '30d'

  if (tipo === 'todo') {
    return {
      tipo,
      desde: null,
      hasta: hoy,
      etiqueta: 'Todo el histórico',
      granularidad: 'mes',
    }
  }

  if (tipo === 'personalizado') {
    return {
      tipo,
      desde: consulta.desde,
      hasta: consulta.hasta,
      etiqueta: `${formatearFechaCorta(consulta.desde)} — ${formatearFechaCorta(consulta.hasta)}`,
      granularidad: 'dia',
    }
  }

  const dias = { '7d': 7, '30d': 30, '90d': 90 }[tipo] ?? 30
  const desde = sumarDiasISO(hoy, -(dias - 1))

  return {
    tipo,
    desde,
    hasta: hoy,
    etiqueta: `Últimos ${dias} días`,
    granularidad: 'dia',
  }
}

/**
 * Genera todos los días del rango, ambos incluidos.
 *
 * @param {string} desde
 * @param {string} hasta
 * @returns {string[]}
 */
export function generarDias(desde, hasta) {
  const dias = []
  let actual = desde

  while (actual <= hasta) {
    dias.push(actual)
    actual = sumarDiasISO(actual, 1)
  }

  return dias
}

/**
 * Genera el primer día de cada mes del rango, ambos incluidos.
 *
 * @param {string} desde
 * @param {string} hasta
 * @returns {string[]}
 */
export function generarMeses(desde, hasta) {
  let [anio, mes] = desde.slice(0, 7).split('-').map(Number)
  const [anioFin, mesFin] = hasta.slice(0, 7).split('-').map(Number)
  const meses = []

  while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
    meses.push(`${anio}-${String(mes).padStart(2, '0')}-01`)
    mes++
    if (mes > 12) {
      mes = 1
      anio++
    }
  }

  return meses
}

/**
 * Condición SQL para un campo de fecha. Lleva el `AND` delante para poder
 * encadenarla a un `WHERE 1 = 1` sin ramas.
 *
 * @param {string} campo
 * @param {{ desde: string|null, hasta: string }} rango
 * @returns {{ sql: string, parametros: string[] }}
 */
export function condicionFecha(campo, rango) {
  const condiciones = []
  const parametros = []

  if (rango.desde !== null) {
    condiciones.push(`${campo} >= ?`)
    parametros.push(rango.desde)
  }

  condiciones.push(`${campo} < DATE_ADD(?, INTERVAL 1 DAY)`)
  parametros.push(rango.hasta)

  return {
    sql: ` AND ${condiciones.join(' AND ')}`,
    parametros,
  }
}

/**
 * Expresión SQL que agrupa por día o por mes según el periodo.
 *
 * @param {string} campo
 * @param {'dia'|'mes'} granularidad
 * @returns {string}
 */
export function expresionFecha(campo, granularidad) {
  return granularidad === 'mes'
    ? `DATE_FORMAT(${campo}, '%Y-%m-01')`
    : `DATE(${campo})`
}

/**
 * Fechas que debe tener la serie, incluidas las que no tienen actividad.
 *
 * En modo mensual se empieza en el primer dato disponible y se llega hasta el
 * mes actual; así no se inventan meses anteriores a la primera actividad.
 *
 * @param {{ desde: string|null, hasta: string, granularidad: 'dia'|'mes' }} rango
 * @param {string[]} fechasConDatos
 * @returns {string[]}
 */
export function fechasDeSerie(rango, fechasConDatos) {
  if (rango.granularidad === 'dia') {
    return generarDias(rango.desde, rango.hasta)
  }

  if (fechasConDatos.length === 0) return []

  const primera = [...fechasConDatos].sort()[0]
  return generarMeses(primera, rango.hasta)
}
