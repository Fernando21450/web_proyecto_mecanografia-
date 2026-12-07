// Comprobación de src/utils/analisis.js: mapa y cálculo del análisis de teclado.
// Se ejecuta bajo demanda con `npm test`.
import {
  agruparTeclas,
  calcularDebiles,
  etiquetaTecla,
  nivelCalor,
  normalizarTeclaMapa,
} from './src/utils/analisis.js'

let fallos = 0

function comprobar(descripcion, obtenido, esperado) {
  const ok = JSON.stringify(obtenido) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(
    `${ok ? 'OK   ' : 'FALLA'} ${descripcion} -> ${JSON.stringify(obtenido)}` +
      `${ok ? '' : ` (esperado: ${JSON.stringify(esperado)})`}`,
  )
}

console.log('--- normalizarTeclaMapa ---')
comprobar('mayúscula a minúscula', normalizarTeclaMapa('A'), 'a')
comprobar('Ñ comparte tecla con ñ', normalizarTeclaMapa('Ñ'), 'ñ')
comprobar('el acento no se pega a la letra base', normalizarTeclaMapa('á'), 'á')
comprobar('el espacio se conserva', normalizarTeclaMapa(' '), ' ')
comprobar('un signo se conserva', normalizarTeclaMapa('?'), '?')

console.log('\n--- agruparTeclas ---')
const agrupado = agruparTeclas([
  { tecla: 'a', pulsaciones: 3, errores: 1, tiempoMs: 300, muestrasTiempo: 2 },
  { tecla: 'A', pulsaciones: 2, errores: 0, tiempoMs: 200, muestrasTiempo: 2 },
  { tecla: 'á', pulsaciones: 4, errores: 2, tiempoMs: 400, muestrasTiempo: 3 },
  { tecla: ' ', pulsaciones: 5, errores: 0 },
])

comprobar('mayúsculas y minúsculas se suman en el mapa', agrupado.mapa.find((t) => t.tecla === 'a'), {
  tecla: 'a',
  pulsaciones: 5,
  aciertos: 4,
  errores: 1,
  precision: 80,
  tiempoMedioMs: 125,
  muestrasTiempo: 4,
  tasaError: 0.2,
})
comprobar('los acentos van a otras teclas', agrupado.otras.map((t) => t.tecla), ['á'])
comprobar('el espacio tiene hueco propio', agrupado.mapa.some((t) => t.tecla === ' '), true)
comprobar('una tecla sin tiempo medio queda en null', agrupado.mapa.find((t) => t.tecla === ' ').tiempoMedioMs, null)

console.log('\n--- nivelCalor ---')
comprobar('sin datos no hay calor', nivelCalor(0, 10), 0)
comprobar('el máximo pinta nivel 4', nivelCalor(10, 10), 4)
comprobar('la mitad pinta nivel 2', nivelCalor(5, 10), 2)
comprobar('un valor positivo mínimo no desaparece', nivelCalor(0.1, 10), 1)
comprobar('un máximo cero no divide entre cero', nivelCalor(3, 0), 0)

console.log('\n--- calcularDebiles ---')
const debiles = calcularDebiles([
  { tecla: 'a', pulsaciones: 10, errores: 2, precision: 80, tiempoMedioMs: 100, muestrasTiempo: 9 },
  { tecla: 'b', pulsaciones: 20, errores: 1, precision: 95, tiempoMedioMs: 90, muestrasTiempo: 19 },
  { tecla: 'c', pulsaciones: 2, errores: 2, precision: 0, tiempoMedioMs: 100, muestrasTiempo: 1 },
  { tecla: 'd', pulsaciones: 30, errores: 0, precision: 100, tiempoMedioMs: 80, muestrasTiempo: 29 },
])

comprobar('ordena por tasa de error y descarta muestras pequeñas', debiles.map((t) => t.tecla), ['a', 'b'])
comprobar('el espacio se llama Espacio', etiquetaTecla(' '), 'Espacio')

console.log(fallos === 0 ? '\nTodo correcto.' : `\n${fallos} fallo(s).`)
process.exit(fallos === 0 ? 0 : 1)
