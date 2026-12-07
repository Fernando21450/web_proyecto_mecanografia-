/**
 * Comprobaciones del límite de un test para invitados.
 *
 * La utilidad usa localStorage del navegador. Aquí se sustituye por un almacén
 * en memoria y por uno que falla a propósito, para probar los dos caminos sin
 * depender de un navegador real.
 */
import assert from 'node:assert/strict'

let almacen = new Map()

globalThis.localStorage = {
  getItem(clave) {
    return almacen.has(clave) ? almacen.get(clave) : null
  },
  setItem(clave, valor) {
    almacen.set(clave, String(valor))
  },
}

const { marcarTestInvitadoUsado, testInvitadoUsado } = await import('./src/utils/invitado.js')

assert.equal(testInvitadoUsado(), false, 'un navegador limpio no ha gastado el test')
assert.equal(testInvitadoUsado(), false, 'leer dos veces no marca nada')

marcarTestInvitadoUsado()
assert.equal(testInvitadoUsado(), true, 'después de terminar, el test queda marcado')
console.log('OK    el invitado pasa de no haber probado a haber probado')

// Un localStorage bloqueado no debe romper la aplicación: simplemente no se
// recuerda el intento entre visitas.
globalThis.localStorage = {
  getItem() {
    throw new Error('bloqueado')
  },
  setItem() {
    throw new Error('bloqueado')
  },
}

assert.equal(testInvitadoUsado(), false, 'sin almacenamiento se puede seguir usando la app')
assert.doesNotThrow(marcarTestInvitadoUsado, 'marcar sin almacenamiento no lanza')
console.log('OK    un almacenamiento bloqueado no rompe el límite')

console.log('\nTodos los casos pasan.')
