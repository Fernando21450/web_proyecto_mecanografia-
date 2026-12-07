// Comprobación de src/utils/programadores.js: normalización y líneas del código.
// Se ejecuta bajo demanda con `npm test`.
import {
  contarCaracteres,
  contarLineas,
  etiquetaNivel,
  filtrarFragmentos,
  lineasDeCodigo,
  normalizarCodigo,
} from './src/utils/programadores.js'

let fallos = 0

function comprobar(descripcion, obtenido, esperado) {
  const ok = JSON.stringify(obtenido) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(
    `${ok ? 'OK   ' : 'FALLA'} ${descripcion} -> ${JSON.stringify(obtenido)}` +
      `${ok ? '' : ` (esperado: ${JSON.stringify(esperado)})`}`,
  )
}

console.log('--- normalizarCodigo ---')
comprobar('convierte CRLF en LF', normalizarCodigo('a\r\nb'), 'a\nb')
comprobar('convierte CR suelto en LF', normalizarCodigo('a\rb'), 'a\nb')
comprobar('cambia tabuladores por dos espacios', normalizarCodigo('a\tb'), 'a  b')
comprobar('quita espacios al final de línea', normalizarCodigo('a   \nb'), 'a\nb')
comprobar('deja intacta la indentación', normalizarCodigo('  a\n    b'), '  a\n    b')

console.log('\n--- etiquetaNivel ---')
comprobar('nivel 1', etiquetaNivel(1), 'Principiante')
comprobar('nivel 2', etiquetaNivel(2), 'Intermedio')
comprobar('nivel 3', etiquetaNivel(3), 'Avanzado')
comprobar('nivel raro', etiquetaNivel(7), 'Sin nivel')

console.log('\n--- filtrarFragmentos ---')
const fragmentos = [
  { id: 1, lenguaje: 'javascript' },
  { id: 2, lenguaje: 'python' },
  { id: 3, lenguaje: 'javascript' },
]
comprobar('todos devuelve todo', filtrarFragmentos(fragmentos, 'todos').length, 3)
comprobar('filtra por lenguaje', filtrarFragmentos(fragmentos, 'javascript').map((f) => f.id), [1, 3])
comprobar('un lenguaje sin fragmentos da lista vacía', filtrarFragmentos(fragmentos, 'css'), [])
comprobar('no comparte el array original', filtrarFragmentos(fragmentos, 'todos') === fragmentos, false)

console.log('\n--- contarCaracteres / contarLineas ---')
comprobar('cuenta acentos como un carácter', contarCaracteres('áñ'), 2)
comprobar('cuenta un emoji como un carácter', contarCaracteres('🙂'), 1)
comprobar('texto vacío tiene cero líneas', contarLineas(''), 0)
comprobar('una línea', contarLineas('a'), 1)
comprobar('tres líneas', contarLineas('a\nb\nc'), 3)

console.log('\n--- lineasDeCodigo ---')
const caracteres = [...'ab\n\ncd'].map((caracter, indice) => ({
  caracter,
  indice,
  estado: 'pendiente',
}))
const lineas = lineasDeCodigo(caracteres)
comprobar('hay tres líneas', lineas.map((linea) => linea.numero), [1, 2, 3])
comprobar('la primera acaba en el salto', lineas[0].fin, 2)
comprobar('la segunda está vacía', lineas[1].caracteres, [])
comprobar('la segunda acaba en el segundo salto', lineas[1].fin, 3)
comprobar(
  'la tercera contiene las letras',
  lineas[2].caracteres.map((caracter) => caracter.caracter),
  ['c', 'd'],
)
comprobar('la última acaba en la longitud total', lineas[2].fin, 6)

console.log(fallos === 0 ? '\nTodo correcto.' : `\n${fallos} fallo(s).`)
process.exit(fallos === 0 ? 0 : 1)
