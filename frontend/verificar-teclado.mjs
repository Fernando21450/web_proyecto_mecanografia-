// Comprobación de src/utils/teclado.js: composición de teclas muertas.
// Se ejecuta bajo demanda con `npm test`.
import { aplicarDiacritico, diacriticoDe } from './src/utils/teclado.js'

let fallos = 0

function comprobar(descripcion, obtenido, esperado) {
  const ok = obtenido === esperado
  if (!ok) fallos++
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${descripcion} -> ${JSON.stringify(obtenido)}${ok ? '' : ` (esperado: ${JSON.stringify(esperado)})`}`)
}

console.log('--- diacriticoDe (tecla muerta) ---')
comprobar('tecla muerta aguda (Quote)', diacriticoDe({ key: 'Dead', code: 'Quote', shiftKey: false }), 'agudo')
comprobar('tecla muerta diéresis (Shift+Quote)', diacriticoDe({ key: 'Dead', code: 'Quote', shiftKey: true }), 'diaeresis')
comprobar('tecla muerta grave (Backquote)', diacriticoDe({ key: 'Dead', code: 'Backquote', shiftKey: false }), 'grave')
comprobar('tecla muerta tilde (Shift+Backquote)', diacriticoDe({ key: 'Dead', code: 'Backquote', shiftKey: true }), 'tilde')
comprobar('una letra normal no es tecla muerta', diacriticoDe({ key: 'a', code: 'KeyA', shiftKey: false }), null)
comprobar('la tilde suelta también se reconoce', diacriticoDe({ key: '´', shiftKey: false }), 'agudo')
comprobar('la diéresis suelta también se reconoce', diacriticoDe({ key: '¨', shiftKey: false }), 'diaeresis')
comprobar('el acento grave suelto no se secuestra', diacriticoDe({ key: '`', shiftKey: false }), null)

console.log('\n--- aplicarDiacritico ---')
comprobar('a con agudo', aplicarDiacritico('agudo', 'a'), 'á')
comprobar('A con agudo', aplicarDiacritico('agudo', 'A'), 'Á')
comprobar('u con diéresis', aplicarDiacritico('diaeresis', 'u'), 'ü')
comprobar('n con tilde', aplicarDiacritico('tilde', 'n'), 'ñ')
comprobar('sin diacrítico no cambia nada', aplicarDiacritico(null, 'a'), 'a')
comprobar('una consonante no se acentúa', aplicarDiacritico('agudo', 'b'), 'b')
comprobar('si el navegador ya compuso, se respeta', aplicarDiacritico('agudo', 'á'), 'á')

console.log(fallos === 0 ? '\nTodo correcto.' : `\n${fallos} fallo(s).`)
process.exit(fallos === 0 ? 0 : 1)
