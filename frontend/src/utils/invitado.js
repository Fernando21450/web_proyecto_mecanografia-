/**
 * Control del test único para invitados.
 *
 * El servidor no puede identificar a un invitado: no hay cuenta ni sesión, así
 * que el límite vive en el navegador. No es una medida de seguridad, es una
 * regla de producto: probar el test una vez y pedir una cuenta para seguir.
 *
 * La lectura y la escritura van envueltas en try/catch porque localStorage
 * puede estar bloqueado (modo privado, políticas del navegador). Si falla, la
 * aplicación sigue funcionando; simplemente no recuerda el intento.
 */

const CLAVE = 'mecanografica.test.invitado'

/** @returns {boolean} */
export function testInvitadoUsado() {
  try {
    return localStorage.getItem(CLAVE) === '1'
  } catch {
    return false
  }
}

/** Marca que el invitado ya terminó su test. */
export function marcarTestInvitadoUsado() {
  try {
    localStorage.setItem(CLAVE, '1')
  } catch {
    // Sin almacenamiento no se puede persistir el límite entre visitas.
  }
}
