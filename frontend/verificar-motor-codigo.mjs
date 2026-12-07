import { createPinia, setActivePinia } from 'pinia'
import { createServer } from 'vite'

const servidor = await createServer({
  configFile: './vite.config.js',
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

const { useTestStore } = await servidor.ssrLoadModule('/src/stores/test.js')

setActivePinia(createPinia())
const test = useTestStore()

function evento(key, extras = {}) {
  return {
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    target: { tagName: 'BODY' },
    getModifierState: (nombre) => Boolean(extras.altGraph && nombre === 'AltGraph'),
    preventDefault() {},
    ...extras,
  }
}

function comprobar(descripcion, obtenido, esperado) {
  const ok = JSON.stringify(obtenido) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(
    `${ok ? 'OK   ' : 'FALLA'} ${descripcion} -> ${JSON.stringify(obtenido)}` +
      `${ok ? '' : ` (esperado: ${JSON.stringify(esperado)})`}`,
  )
}

let fallos = 0

console.log('--- salto de línea y tabulación ---')
test.cargarTextoFijo('ab\n  cd', { codigo: true })
test.registrarTecla(evento('a'))
test.registrarTecla(evento('b'))
test.registrarTecla(evento('Enter'))
comprobar('Intro escribe un salto', test.escrito, 'ab\n')
test.registrarTecla(evento('Tab'))
comprobar('Tab escribe dos espacios', test.escrito, 'ab\n  ')
test.registrarTecla(evento('c'))
test.registrarTecla(evento('d'))
comprobar('termina al acabar el código', test.estado, 'terminado')
comprobar('sin errores', test.resultado.errores, 0)
comprobar('precisión perfecta', test.resultado.precision, 100)
comprobar('cuenta los caracteres del salto', test.resultado.caracteres, 7)

console.log('\n--- AltGr en un teclado español ---')
test.cargarTextoFijo('@', { codigo: true })
test.registrarTecla(
  evento('@', { ctrlKey: true, altKey: true, altGraph: true }),
)
comprobar('AltGr escribe @', test.escrito, '@')
comprobar('la sesión termina', test.estado, 'terminado')

console.log('\n--- un atajo real no escribe ---')
test.cargarTextoFijo('@', { codigo: true })
test.registrarTecla(evento('@', { ctrlKey: true, altKey: true }))
comprobar('Ctrl+Alt sin AltGraph no escribe', test.escrito, '')
comprobar('la sesión sigue esperando', test.estado, 'esperando')

console.log('\n--- Intro fuera de código se ignora ---')
test.cargarTextoFijo('ab')
test.registrarTecla(evento('a'))
test.registrarTecla(evento('Enter'))
comprobar('Intro no añade nada', test.escrito, 'a')
comprobar('sigue en curso', test.estado, 'en-curso')

test.cargarTextoFijo('ab', { codigo: true })
test.registrarTecla(evento('a'))
test.registrarTecla(evento('Backspace'))
comprobar('Retroceso borra en código', test.escrito, '')
test.registrarTecla(evento('a'))
test.registrarTecla(evento('b'))
comprobar('vuelve a completar', test.estado, 'terminado')

await servidor.close()

console.log(fallos === 0 ? '\nTodo correcto.' : `\n${fallos} fallo(s).`)
process.exit(fallos === 0 ? 0 : 1)
