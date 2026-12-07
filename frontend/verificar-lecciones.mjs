// Comprobación de src/utils/lecciones.js con casos de referencia.
// Se ejecuta bajo demanda con `npm test`.
import { calcularBloqueos, resumenProgreso } from './src/utils/lecciones.js'

let fallos = 0

function comprobar(descripcion, obtenido, esperado) {
  const ok = JSON.stringify(obtenido) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${descripcion} -> ${JSON.stringify(obtenido)}${ok ? '' : ` (esperado: ${JSON.stringify(esperado)})`}`)
}

const lecciones = [
  { id: 1, nivel: 1, estrellas: 0, estrellas_min: 1, superada: false, completada: false },
  { id: 2, nivel: 2, estrellas: 0, estrellas_min: 1, superada: false, completada: false },
  { id: 3, nivel: 3, estrellas: 0, estrellas_min: 1, superada: false, completada: false },
]

const bloqueos = (lista, autenticado) =>
  calcularBloqueos(lista, autenticado).map((leccion) => leccion.bloqueada)

console.log('--- calcularBloqueos ---')
comprobar('sin sesión no se bloquea nada', bloqueos(lecciones, false), [false, false, false])
comprobar('con sesión y la primera pendiente', bloqueos(lecciones, true), [false, true, true])

comprobar(
  'con la primera superada se abre la segunda',
  bloqueos([{ ...lecciones[0], estrellas: 1 }, lecciones[1], lecciones[2]], true),
  [false, false, true],
)

comprobar(
  'con dos superadas se abre la tercera',
  bloqueos(
    [
      { ...lecciones[0], estrellas: 3 },
      { ...lecciones[1], estrellas: 2 },
      lecciones[2],
    ],
    true,
  ),
  [false, false, false],
)

console.log('\n--- resumenProgreso ---')
const resumen = resumenProgreso([
  { estrellas: 3, estrellas_min: 1 },
  { estrellas: 1, estrellas_min: 1 },
  { estrellas: 0, estrellas_min: 1 },
])

comprobar('cuenta las superadas, no los intentos', resumen.superadas, 2)
comprobar('suma todas las estrellas', resumen.estrellas, 4)
comprobar('total de lecciones', resumen.total, 3)
comprobar('máximo de estrellas', resumen.estrellasPosibles, 9)

console.log(fallos === 0 ? '\nTodo correcto.' : `\n${fallos} fallo(s).`)
process.exit(fallos === 0 ? 0 : 1)
