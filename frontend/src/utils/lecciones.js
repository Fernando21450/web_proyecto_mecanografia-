/**
 * Reglas visuales de la lista de lecciones.
 *
 * La primera lección siempre está abierta. A partir de ahí, una lección se
 * desbloquea cuando la anterior llega a su mínimo de estrellas. Sin sesión no
 * hay progreso que consultar, así que no se bloquea nada: un invitado puede
 * probar cualquier lección.
 *
 * @param {object[]} lecciones En orden de nivel.
 * @param {boolean} autenticado
 * @returns {object[]} Las lecciones con `bloqueada` añadido.
 */
export function calcularBloqueos(lecciones, autenticado = false) {
  return lecciones.map((leccion, indice) => {
    const anterior = lecciones[indice - 1]
    const bloqueada =
      autenticado && indice > 0 && anterior.estrellas < anterior.estrellas_min

    return { ...leccion, bloqueada }
  })
}

/**
 * Resumen de progreso para la cabecera de la lista.
 *
 * `superadas` cuenta las que ya alcanzan su mínimo, no las que simplemente
 * tienen un intento guardado con 0 estrellas.
 *
 * @param {object[]} lecciones
 * @returns {{ superadas: number, estrellas: number, total: number, estrellasPosibles: number }}
 */
export function resumenProgreso(lecciones) {
  const superadas = lecciones.filter(
    (leccion) => leccion.estrellas >= leccion.estrellas_min,
  ).length
  const estrellas = lecciones.reduce((total, leccion) => total + leccion.estrellas, 0)

  return {
    superadas,
    estrellas,
    total: lecciones.length,
    estrellasPosibles: lecciones.length * 3,
  }
}
