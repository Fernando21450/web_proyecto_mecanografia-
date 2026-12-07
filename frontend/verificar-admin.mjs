// Comprobación de src/utils/admin.js: etiquetas, fechas y resúmenes de auditoría.
// Se ejecuta bajo demanda con `npm test`.
import {
  OPCIONES_ESTADO,
  OPCIONES_ROL,
  clasesEstado,
  clasesPublicacion,
  clasesRol,
  describirAccion,
  detalleAccion,
  etiquetaEstado,
  etiquetaPublicacion,
  etiquetaRol,
  formatearDecimal,
  formatearFecha,
  formatearNumero,
  primerNivelLibre,
  rutaObjetivo,
} from './src/utils/admin.js'

let fallos = 0

function comprobar(descripcion, obtenido, esperado) {
  const ok = JSON.stringify(obtenido) === JSON.stringify(esperado)
  if (!ok) fallos++
  console.log(
    `${ok ? 'OK   ' : 'FALLA'} ${descripcion} -> ${JSON.stringify(obtenido)}` +
      `${ok ? '' : ` (esperado: ${JSON.stringify(esperado)})`}`,
  )
}

console.log('--- etiquetas ---')
comprobar('rol admin', etiquetaRol('admin'), 'Administrador')
comprobar('rol usuario', etiquetaRol('usuario'), 'Usuario')
comprobar('rol desconocido', etiquetaRol('otro'), 'Sin rol')
comprobar('estado activo', etiquetaEstado(false), 'Activo')
comprobar('estado bloqueado', etiquetaEstado({ bloqueado: true }), 'Bloqueado')
comprobar('clase admin', clasesRol('admin').includes('text-acento'), true)
comprobar('clase activa', clasesEstado(false).includes('text-correcto'), true)
comprobar('clase bloqueada', clasesEstado({ bloqueado: true }).includes('text-incorrecto'), true)
comprobar('lección publicada', etiquetaPublicacion(true, true), 'Publicada')
comprobar('lección retirada', etiquetaPublicacion(false, true), 'Retirada')
comprobar('fragmento publicado', etiquetaPublicacion(true), 'Publicado')
comprobar('clase retirada', clasesPublicacion(false).includes('text-incorrecto'), true)
comprobar('ruta de cuenta', rutaObjetivo({ tipo: 'usuario', id: 7 }), '/admin/usuarios/7')
comprobar(
  'ruta de lección',
  rutaObjetivo({ tipo: 'leccion', id: 7 }),
  '/admin/contenido/lecciones/7',
)
comprobar(
  'ruta de fragmento',
  rutaObjetivo({ tipo: 'fragmento', id: 7 }),
  '/admin/contenido/fragmentos/7',
)
comprobar('ruta sin objetivo', rutaObjetivo(null), null)
comprobar('ruta de tipo desconocido', rutaObjetivo({ tipo: 'otro', id: 7 }), null)
comprobar('primer nivel libre sin lecciones', primerNivelLibre([]), 1)
comprobar(
  'primer nivel libre salta publicadas y reutiliza retiradas',
  primerNivelLibre([
    { nivel: 1, activa: true },
    { nivel: 2, activa: false },
    { nivel: 3, activa: true },
  ]),
  2,
)
comprobar(
  'una retirada no ocupa su nivel',
  primerNivelLibre([
    { nivel: 1, activa: false },
    { nivel: 2, activa: true },
  ]),
  1,
)

console.log('\n--- opciones ---')
comprobar('hay tres roles', OPCIONES_ROL.length, 3)
comprobar('hay tres estados', OPCIONES_ESTADO.length, 3)

console.log('\n--- números y fechas ---')
comprobar('número con separador de miles', formatearNumero(12345), '12.345')
comprobar('decimal con coma', formatearDecimal(95.555, 2), '95,56')
comprobar('fecha vacía', formatearFecha(''), '—')
comprobar('fecha inválida', formatearFecha('no-es-fecha'), '—')
comprobar('fecha válida conserva el año', formatearFecha('2026-11-06').includes('2026'), true)

console.log('\n--- auditoría ---')
comprobar('acción de creación', describirAccion('usuario.creado'), 'Cuenta creada')
comprobar('acción de cambio', describirAccion('usuario.actualizado'), 'Cambios en la cuenta')
comprobar('acción de revocación', describirAccion('usuario.sesiones_revocadas'), 'Sesiones revocadas')
comprobar('acción de lección creada', describirAccion('leccion.creada'), 'Lección creada')
comprobar('acción de lección editada', describirAccion('leccion.actualizada'), 'Lección actualizada')
comprobar('acción de fragmento creado', describirAccion('fragmento.creado'), 'Fragmento creado')
comprobar(
  'acción de fragmento editado',
  describirAccion('fragmento.actualizado'),
  'Fragmento actualizado',
)
comprobar('acción desconocida', describirAccion('otra.cosa'), 'otra.cosa')
comprobar('sin detalles', detalleAccion(null), '')
comprobar(
  'cuenta creada como administrador',
  detalleAccion({ rolCreado: 'admin' }),
  'Rol inicial: Administrador',
)
comprobar(
  'cambio de rol',
  detalleAccion({ rolAnterior: 'usuario', rolNuevo: 'admin' }),
  'Rol: Usuario → Administrador',
)
comprobar(
  'bloqueo',
  detalleAccion({ bloqueadoAntes: false, bloqueadoDespues: true }),
  'Estado: Activo → Bloqueado',
)
comprobar(
  'varias sesiones',
  detalleAccion({ sesionesRevocadas: 2 }),
  '2 sesiones revocadas',
)
comprobar(
  'cero sesiones no ensucia el detalle',
  detalleAccion({ rolAnterior: 'usuario', rolNuevo: 'admin', sesionesRevocadas: 0 }),
  'Rol: Usuario → Administrador',
)
comprobar(
  'lección creada',
  detalleAccion({ nivel: 51, estrellasMin: 1, activa: true }),
  'Nivel: 51 · Estrellas mínimas: 1 · Publicación: Publicada',
)
comprobar(
  'retirada de lección',
  detalleAccion({ campos: ['Publicación'], activaAntes: true, activaDespues: false }),
  'Publicación: Publicada → Retirada',
)
comprobar(
  'cambio de nivel sin repetir el campo',
  detalleAccion({ campos: ['Nivel'], nivelAnterior: 2, nivelNuevo: 3 }),
  'Nivel: 2 → 3',
)
comprobar(
  'cambio de nivel y título',
  detalleAccion({ campos: ['Título', 'Nivel'], nivelAnterior: 2, nivelNuevo: 3 }),
  'Campos: Título · Nivel: 2 → 3',
)
comprobar(
  'fragmento creado',
  detalleAccion({ lenguaje: 'javascript', nivel: 2, activo: true }),
  'Nivel: 2 · Lenguaje: javascript · Publicación: Publicado',
)
comprobar(
  'cambio de lenguaje',
  detalleAccion({ campos: ['Lenguaje'], lenguajeAnterior: 'sql', lenguajeNuevo: 'python' }),
  'Lenguaje: sql → python',
)

console.log(fallos === 0 ? '\nTodo correcto.' : `\n${fallos} comprobación(es) fallida(s).`)
process.exitCode = fallos === 0 ? 0 : 1
