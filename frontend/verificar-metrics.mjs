// Comprobación de src/utils/metrics.js con casos de referencia.
// No forma parte de la app: se ejecuta bajo demanda con `node verificar-metrics.mjs`.
import {
  calcularWPM,
  calcularPrecision,
  calcularConsistencia,
} from './src/utils/metrics.js'

let fallos = 0

function comprobar(descripcion, obtenido, esperado) {
  const ok = obtenido === esperado
  if (!ok) fallos++
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${descripcion} -> ${obtenido}${ok ? '' : ` (esperado: ${esperado})`}`)
}

console.log('--- calcularWPM ---')
comprobar('300 caracteres en 60 s = 60 WPM', calcularWPM(300, 60), 60)
comprobar('150 caracteres en 30 s = 60 WPM', calcularWPM(150, 30), 60)
comprobar('0 caracteres = 0 WPM', calcularWPM(0, 60), 0)
comprobar('segundos 0 protege contra division por cero', calcularWPM(300, 0), 0)
comprobar('segundos negativos', calcularWPM(300, -10), 0)
comprobar('caracteres negativos', calcularWPM(-5, 60), 0)
comprobar('NaN', calcularWPM(Number.NaN, 60), 0)
comprobar('300 caracteres en 15 s = 240 WPM', calcularWPM(300, 15), 240)

console.log('\n--- calcularPrecision ---')
comprobar('95 de 100 = 95', calcularPrecision(95, 100), 95)
comprobar('100 de 100 = 100', calcularPrecision(100, 100), 100)
comprobar('0 de 100 = 0', calcularPrecision(0, 100), 0)
comprobar('2 decimales (333/1000)', calcularPrecision(333, 1000), 33.3)
comprobar('sin teclear devuelve 0, no 100', calcularPrecision(0, 0), 0)
comprobar('totales negativos', calcularPrecision(5, -1), 0)

console.log('\n--- calcularConsistencia (100 - coeficiente de variación) ---')
comprobar('ritmo constante = 100', calcularConsistencia([50, 50, 50, 50]), 100)
comprobar('un solo segundo = 0', calcularConsistencia([50]), 0)
comprobar('array vacio = 0', calcularConsistencia([]), 0)
comprobar('array nulo = 0', calcularConsistencia(null), 0)
comprobar('todos cero = 0', calcularConsistencia([0, 0, 0]), 0)
// media 66.67 | varianza poblacional 555.56 | desv. 23.57 | CV 35.36 % | 100 - 35.36
comprobar('50/50/100 -> 64.64 (100 menos el CV)', calcularConsistencia([50, 50, 100]), 64.64)
// CV > 100 (media minima y dispersion enorme): se acota a 0, nunca negativo.
comprobar('dispersion extrema se acota en 0', calcularConsistencia([1, 0, 200]), 0)

console.log(fallos === 0 ? '\nTodos los casos pasan.' : `\n${fallos} caso(s) fallan.`)
process.exit(fallos === 0 ? 0 : 1)
