/** Nombre visible de cada nivel. */
export const NIVELES = {
  1: 'Principiante',
  2: 'Intermedio',
  3: 'Avanzado',
}

/**
 * @param {number} nivel
 * @returns {string}
 */
export function etiquetaNivel(nivel) {
  return NIVELES[nivel] ?? 'Sin nivel'
}

/**
 * Cuenta caracteres Unicode, no unidades UTF-16.
 *
 * @param {string} codigo
 * @returns {number}
 */
export function contarCaracteres(codigo) {
  return [...String(codigo ?? '')].length
}

/**
 * Cuenta líneas. Un texto vacío tiene 0, no 1.
 *
 * @param {string} codigo
 * @returns {number}
 */
export function contarLineas(codigo) {
  const texto = String(codigo ?? '')
  return texto === '' ? 0 : texto.split('\n').length
}

/**
 * Primera línea con contenido, recortada para que quepa en una tarjeta.
 *
 * @param {string} codigo
 * @returns {string}
 */
export function vistaPrevia(codigo) {
  const primera = String(codigo ?? '')
    .split('\n')
    .find((linea) => linea.trim() !== '') ?? ''

  const limpia = primera.trim()
  return limpia.length > 64 ? `${limpia.slice(0, 61)}...` : limpia
}

/**
 * Datos de un fragmento para el catálogo, sin el código completo.
 *
 * @param {{ id: number, lenguaje: string, titulo: string, descripcion: string, nivel: number, codigo: string }} fragmento
 */
export function resumenFragmento(fragmento) {
  return {
    id: fragmento.id,
    lenguaje: fragmento.lenguaje,
    titulo: fragmento.titulo,
    descripcion: fragmento.descripcion,
    nivel: fragmento.nivel,
    nivelTexto: etiquetaNivel(fragmento.nivel),
    caracteres: contarCaracteres(fragmento.codigo),
    lineas: contarLineas(fragmento.codigo),
    vistaPrevia: vistaPrevia(fragmento.codigo),
  }
}

/**
 * Revisa el catálogo estático y devuelve los problemas encontrados.
 *
 * Se usa en las pruebas: si alguien añade un fragmento con un tabulador o con
 * un id repetido, la suite falla antes de que llegue a la interfaz.
 *
 * @param {Array<Record<string, unknown>>} fragmentos
 * @param {Array<{ id: string }>} lenguajes
 * @returns {string[]}
 */
export function validarFragmentos(fragmentos, lenguajes) {
  const problemas = []
  const ids = new Set()
  const idsLenguaje = new Set(lenguajes.map((lenguaje) => lenguaje.id))

  for (const fragmento of fragmentos) {
    const etiqueta = `Fragmento ${fragmento.id ?? 'sin id'}`
    const codigo = String(fragmento.codigo ?? '')

    if (!Number.isInteger(fragmento.id) || fragmento.id <= 0) {
      problemas.push(`${etiqueta}: el id debe ser un entero positivo.`)
    } else if (ids.has(fragmento.id)) {
      problemas.push(`${etiqueta}: el id está repetido.`)
    } else {
      ids.add(fragmento.id)
    }

    if (!idsLenguaje.has(fragmento.lenguaje)) {
      problemas.push(`${etiqueta}: lenguaje desconocido (${fragmento.lenguaje}).`)
    }

    if (String(fragmento.titulo ?? '').trim() === '') {
      problemas.push(`${etiqueta}: falta el título.`)
    }

    if (String(fragmento.descripcion ?? '').trim() === '') {
      problemas.push(`${etiqueta}: falta la descripción.`)
    }

    if (![1, 2, 3].includes(fragmento.nivel)) {
      problemas.push(`${etiqueta}: el nivel debe ser 1, 2 o 3.`)
    }

    if (codigo.trim() === '') {
      problemas.push(`${etiqueta}: el código está vacío.`)
    }

    if (codigo.includes('\t')) {
      problemas.push(`${etiqueta}: contiene un tabulador; usa espacios.`)
    }

    if (codigo.includes('\r')) {
      problemas.push(`${etiqueta}: contiene un retorno de carro.`)
    }

    if (codigo.startsWith('\n') || codigo.endsWith('\n')) {
      problemas.push(`${etiqueta}: el código no debe empezar ni acabar con salto de línea.`)
    }

    if (codigo.split('\n').some((linea) => /[ \u00a0]+$/.test(linea))) {
      problemas.push(`${etiqueta}: hay espacios al final de una línea.`)
    }

    if (/[«»]/.test(codigo)) {
      problemas.push(`${etiqueta}: contiene guillemets, que no se teclean.`)
    }
  }

  return problemas
}
