/**
 * Reglas puras del análisis de teclado.
 *
 * Se separan del servicio para poder probarlas sin base de datos: fusionar
 * entradas repetidas, redondear la precisión y calcular el resumen son cuentas,
 * no acceso a MySQL.
 */

/**
 * Redondea a dos decimales sin arrastrar los errores de coma flotante.
 *
 * @param {number} valor
 * @returns {number}
 */
export function redondear2(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100
}

/**
 * Precisión de una tecla o del total, de 0 a 100 con dos decimales.
 *
 * @param {number} pulsaciones
 * @param {number} errores
 * @returns {number}
 */
export function precisionDe(pulsaciones, errores) {
  if (pulsaciones <= 0) return 0
  return redondear2((100 * (pulsaciones - errores)) / pulsaciones)
}

/**
 * Agrupa por tecla las entradas de una misma petición.
 *
 * El cliente ya manda una entrada por tecla, pero un cliente propio o una
 * versión futura podría repetirlas. Se suman aquí para que la clave primaria de
 * `estadisticas_teclas` nunca reciba dos filas de la misma tecla en un solo
 * `INSERT ... ON DUPLICATE KEY UPDATE`.
 *
 * @param {Array<{ tecla: string, pulsaciones: number, errores: number, tiempoMs?: number, muestrasTiempo?: number }>} teclas
 * @returns {Array<{ tecla: string, pulsaciones: number, errores: number, tiempoMs: number, muestrasTiempo: number }>}
 */
export function fusionarTeclas(teclas = []) {
  const mapa = new Map()

  for (const entrada of teclas) {
    const actual = mapa.get(entrada.tecla) ?? {
      tecla: entrada.tecla,
      pulsaciones: 0,
      errores: 0,
      tiempoMs: 0,
      muestrasTiempo: 0,
    }

    actual.pulsaciones += entrada.pulsaciones
    actual.errores += entrada.errores
    actual.tiempoMs += entrada.tiempoMs ?? 0
    actual.muestrasTiempo += entrada.muestrasTiempo ?? 0

    mapa.set(entrada.tecla, actual)
  }

  return [...mapa.values()]
}

/**
 * Convierte una fila de la base o una entrada del cliente en la forma pública.
 *
 * `tiempoMedioMs` es `null` cuando no hubo ningún intervalo medible. No se
 * devuelve 0 porque 0 ms por tecla sería una velocidad imposible y se
 * confundiría con un dato real.
 *
 * @param {object} fila
 * @returns {object}
 */
export function formatearTecla(fila) {
  const pulsaciones = Number(fila.pulsaciones ?? 0)
  const errores = Number(fila.errores ?? 0)
  const tiempoMs = Number(fila.tiempoMs ?? fila.tiempo_ms ?? 0)
  const muestrasTiempo = Number(fila.muestrasTiempo ?? fila.muestras_tiempo ?? 0)

  return {
    tecla: fila.tecla,
    pulsaciones,
    aciertos: pulsaciones - errores,
    errores,
    precision: precisionDe(pulsaciones, errores),
    tiempoMedioMs: muestrasTiempo === 0 ? null : Math.round(tiempoMs / muestrasTiempo),
    muestrasTiempo,
  }
}

/**
 * Resumen global a partir de las teclas ya formateadas.
 *
 * El tiempo medio se pondera por muestras: una tecla con 100 intervalos no
 * puede pesar lo mismo que otra con uno solo.
 *
 * @param {object[]} teclas
 * @returns {{ pulsaciones: number, aciertos: number, errores: number, precision: number, teclasMedidas: number, tiempoMedioMs: number|null }}
 */
export function resumenDeTeclas(teclas = []) {
  let pulsaciones = 0
  let errores = 0
  let muestrasTiempo = 0
  let tiempoPonderado = 0

  for (const tecla of teclas) {
    pulsaciones += tecla.pulsaciones
    errores += tecla.errores
    muestrasTiempo += tecla.muestrasTiempo
    tiempoPonderado += (tecla.tiempoMedioMs ?? 0) * tecla.muestrasTiempo
  }

  const aciertos = pulsaciones - errores

  return {
    pulsaciones,
    aciertos,
    errores,
    precision: precisionDe(pulsaciones, errores),
    teclasMedidas: teclas.length,
    tiempoMedioMs: muestrasTiempo === 0 ? null : Math.round(tiempoPonderado / muestrasTiempo),
  }
}
