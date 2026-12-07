/**
 * Composición de teclas muertas.
 *
 * En un teclado español la tilde se escribe con la tecla muerta `´` y después
 * la vocal. El navegador no entrega `á` en el `keydown` de la vocal: entrega
 * `Dead` para la tecla muerta y `a` para la vocal. Sin esta capa, las lecciones
 * con tildes serían imposibles de completar.
 *
 * La tabla cubre el acento agudo, la diéresis, la tilde y el acento grave, que
 * son los que aparecen en un teclado español o en una distribución
 * internacional habitual. Los que no aparecen en el texto simplemente cuentan
 * como error, igual que cualquier otra letra equivocada.
 */

/** Composición de cada diacrítico con su letra base. */
const COMPOSICIONES = {
  agudo: {
    a: 'á',
    e: 'é',
    i: 'í',
    o: 'ó',
    u: 'ú',
    A: 'Á',
    E: 'É',
    I: 'Í',
    O: 'Ó',
    U: 'Ú',
  },
  diaeresis: {
    u: 'ü',
    U: 'Ü',
  },
  tilde: {
    a: 'ã',
    n: 'ñ',
    o: 'õ',
    A: 'Ã',
    N: 'Ñ',
    O: 'Õ',
  },
  grave: {
    a: 'à',
    e: 'è',
    i: 'ì',
    o: 'ò',
    u: 'ù',
    A: 'À',
    E: 'È',
    I: 'Ì',
    O: 'Ò',
    U: 'Ù',
  },
}

/**
 * Teclas que algunos navegadores entregan como carácter suelto en vez de
 * `Dead`. Solo se incluyen las dos del teclado español: el acento agudo y la
 * diéresis. El resto (`~`, `^`, `` ` ``) se deja pasar como carácter normal
 * porque también son texto legítimo en otras secciones de la app.
 */
const DIACRITICOS_POR_CARACTER = new Map([
  ['´', 'agudo'],
  ['¨', 'diaeresis'],
])

/**
 * Diacrítico que representa una tecla muerta, o `null` si la tecla no lo es.
 *
 * @param {{ key: string, code?: string, shiftKey?: boolean }} evento
 * @returns {string|null}
 */
export function diacriticoDe(evento) {
  if (evento.key === 'Dead') {
    // En la distribución española la tecla `´` está en la posición física de
    // la comilla simple (Quote) y `¨` es esa misma tecla con Shift. En una
    // distribución internacional, Backquote es la grave y su Shift la tilde.
    if (evento.code === 'Backquote') {
      return evento.shiftKey ? 'tilde' : 'grave'
    }

    return evento.shiftKey ? 'diaeresis' : 'agudo'
  }

  return DIACRITICOS_POR_CARACTER.get(evento.key) ?? null
}

/**
 * Aplica el diacrítico pendiente a un carácter.
 *
 * Si el navegador ya entregó la letra compuesta (por ejemplo `á`), la tabla no
 * la reconoce y se devuelve tal cual. Si no hay composición posible, también.
 *
 * @param {string|null} pendiente
 * @param {string} caracter
 * @returns {string}
 */
export function aplicarDiacritico(pendiente, caracter) {
  if (pendiente === null) return caracter

  return COMPOSICIONES[pendiente]?.[caracter] ?? caracter
}
