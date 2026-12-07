// Comprobación de src/utils/informes.js: fechas, validación de rango y CSV.
// Se ejecuta bajo demanda con `npm test`.
import {
  MAX_PUNTOS_GRAFICA,
  OPCIONES_PERIODO,
  diasEntreISO,
  escaparCelda,
  etiquetaCantidadPeriodos,
  etiquetaFechaSerie,
  generarCsv,
  leccionesSinCompletar,
  puedeGraficarseSerie,
  serieConDatos,
  sumarDiasISO,
  topLecciones,
  validarRangoPersonalizado,
} from './src/utils/informes.js'

let fallos = 0

function comprobar(descripcion, obtenido, esperado) {
  const ok = JSON.stringify(obtenido) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(
    `${ok ? 'OK   ' : 'FALLA'} ${descripcion} -> ${JSON.stringify(obtenido)}` +
      `${ok ? '' : ` (esperado: ${JSON.stringify(esperado)})`}`,
  )
}

console.log('--- periodos ---')
comprobar('cinco opciones de periodo', OPCIONES_PERIODO.length, 5)
comprobar('resta un día', sumarDiasISO('2026-11-09', -1), '2026-11-08')
comprobar('cruza el año', sumarDiasISO('2026-12-31', 1), '2027-01-01')
comprobar('días inclusivos', diasEntreISO('2026-11-01', '2026-11-09'), 9)

console.log('--- validación de rango ---')
comprobar('rango válido', validarRangoPersonalizado('2026-11-01', '2026-11-09'), '')
comprobar(
  'fecha imposible',
  validarRangoPersonalizado('2026-02-30', '2026-03-01'),
  'La fecha de inicio no es válida.',
)
comprobar(
  'rango invertido',
  validarRangoPersonalizado('2026-11-09', '2026-11-01'),
  'La fecha de inicio no puede ser posterior a la de fin.',
)
comprobar(
  'rango de más de 366 días',
  validarRangoPersonalizado('2025-01-01', '2026-01-02'),
  'El rango no puede superar los 366 días.',
)
comprobar(
  'rango de 366 días',
  validarRangoPersonalizado('2025-01-01', '2026-01-01'),
  '',
)

console.log('--- etiquetas de serie ---')
comprobar(
  'etiqueta diaria incluye el mes',
  etiquetaFechaSerie('2026-11-09', 'dia').includes('nov'),
  true,
)
comprobar(
  'etiqueta mensual incluye el año',
  etiquetaFechaSerie('2026-11-09', 'mes').includes('2026'),
  true,
)

console.log('--- cantidades de periodos ---')
comprobar('un día', etiquetaCantidadPeriodos(1, 'dia'), '1 día')
comprobar('treinta días', etiquetaCantidadPeriodos(30, 'dia'), '30 días')
comprobar('un mes', etiquetaCantidadPeriodos(1, 'mes'), '1 mes')
comprobar('doce meses', etiquetaCantidadPeriodos(12, 'mes'), '12 meses')

console.log('--- series y rankings ---')
const serie = [
  { fecha: '2026-11-01', wpmMedio: 0 },
  { fecha: '2026-11-02', wpmMedio: null },
  { fecha: '2026-11-03', wpmMedio: 48.5 },
  { fecha: '2026-11-04' },
]

comprobar(
  'serie con datos descarta nulos y ausentes',
  serieConDatos(serie, 'wpmMedio').map((fila) => fila.fecha),
  ['2026-11-01', '2026-11-03'],
)

const lecciones = [
  { titulo: 'A', activa: true, completadasPeriodo: 0, completadasHistoricas: 5 },
  { titulo: 'B', activa: true, completadasPeriodo: 12, completadasHistoricas: 20 },
  { titulo: 'C', activa: false, completadasPeriodo: 5, completadasHistoricas: 0 },
  { titulo: 'D', activa: true, completadasPeriodo: 5, completadasHistoricas: 0 },
  { titulo: 'E', activa: true, completadasPeriodo: 1, completadasHistoricas: 9 },
]

comprobar(
  'top por periodo excluye ceros y respeta el límite',
  topLecciones(lecciones, 'completadasPeriodo', 2).map((fila) => fila.titulo),
  ['B', 'C'],
)
comprobar(
  'top por histórico ordena de mayor a menor',
  topLecciones(lecciones, 'completadasHistoricas', 3).map((fila) => fila.titulo),
  ['B', 'E', 'A'],
)
comprobar(
  'lecciones activas sin completadas históricas',
  leccionesSinCompletar(lecciones),
  1,
)

comprobar('límite de puntos', MAX_PUNTOS_GRAFICA, 120)
comprobar('120 puntos se pueden dibujar', puedeGraficarseSerie(new Array(120)), true)
comprobar('121 puntos no se dibujan', puedeGraficarseSerie(new Array(121)), false)
comprobar('sin serie no se dibuja', puedeGraficarseSerie(null), false)

console.log('--- celdas CSV ---')
comprobar('texto simple', escaparCelda('hola'), 'hola')
comprobar('separador', escaparCelda('hola;mundo'), '"hola;mundo"')
comprobar('comillas', escaparCelda('di "hola"'), '"di ""hola"""')
comprobar('salto de línea', escaparCelda('linea\nnueva'), '"linea\nnueva"')
comprobar('fórmula', escaparCelda('=SUMA(A1:A2)'), "'=SUMA(A1:A2)")
comprobar('fórmula con signo', escaparCelda('+1'), "'+1")
comprobar('nulo', escaparCelda(null), '')

console.log('--- documento CSV ---')
const csv = generarCsv(
  [
    { etiqueta: 'Nombre', valor: (fila) => fila.nombre },
    { etiqueta: 'Nota', valor: (fila) => fila.nota },
  ],
  [{ nombre: 'Ana; Ruiz', nota: '=1+1' }],
)

comprobar('BOM UTF-8', csv.charCodeAt(0), 0xfeff)
comprobar('cabecera y fila', csv.slice(1), 'Nombre;Nota\r\n"Ana; Ruiz";\'=1+1')

console.log(fallos === 0 ? '\nTodo correcto.' : `\n${fallos} comprobaciones fallidas.`)
process.exitCode = fallos === 0 ? 0 : 1
