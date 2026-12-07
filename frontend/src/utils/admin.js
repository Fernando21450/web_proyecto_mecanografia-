/**
 * Piezas de presentación compartidas por el panel de administración.
 *
 * Son funciones puras para poder probarlas sin montar la aplicación. Las fechas
 * llegan de MySQL como cadenas UTC (`2026-11-06 18:30:00`), así que se
 * interpretan como UTC y se formatean con la zona del navegador.
 */

export const OPCIONES_ROL = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'usuario', etiqueta: 'Usuarios' },
  { valor: 'admin', etiqueta: 'Administradores' },
]

export const OPCIONES_ESTADO = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activos', etiqueta: 'Activos' },
  { valor: 'bloqueados', etiqueta: 'Bloqueados' },
]

const ETIQUETAS_ROL = {
  usuario: 'Usuario',
  admin: 'Administrador',
}

const FORMATO_FECHA = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const FORMATO_NUMERO = new Intl.NumberFormat('es-ES')

/** @param {string} rol */
export function etiquetaRol(rol) {
  return ETIQUETAS_ROL[rol] ?? 'Sin rol'
}

/** @param {string} rol */
export function clasesRol(rol) {
  return rol === 'admin'
    ? 'border-acento/40 bg-acento/10 text-acento'
    : 'border-borde text-tenue'
}

/**
 * Acepta la cuenta entera o el booleano `bloqueado`.
 *
 * @param {{ bloqueado?: boolean }|boolean} usuario
 */
export function etiquetaEstado(usuario) {
  const bloqueado = typeof usuario === 'boolean' ? usuario : Boolean(usuario?.bloqueado)
  return bloqueado ? 'Bloqueado' : 'Activo'
}

/** @param {{ bloqueado?: boolean }|boolean} usuario */
export function clasesEstado(usuario) {
  const bloqueado = typeof usuario === 'boolean' ? usuario : Boolean(usuario?.bloqueado)
  return bloqueado ? 'text-incorrecto' : 'text-correcto'
}

/**
 * @param {boolean} publicado
 * @param {boolean} [femenino] Para lecciones («publicada») o fragmentos.
 */
export function etiquetaPublicacion(publicado, femenino = false) {
  if (publicado) return femenino ? 'Publicada' : 'Publicado'
  return femenino ? 'Retirada' : 'Retirado'
}

/** @param {boolean} publicado */
export function clasesPublicacion(publicado) {
  return publicado ? 'text-correcto' : 'text-incorrecto'
}

/**
 * Primer nivel sin una lección publicada.
 *
 * Solo cuentan las publicadas: una lección retirada libera su nivel. Sirve para
 * proponer el nivel al crear contenido desde el listado o desde una URL directa.
 *
 * @param {Array<{ nivel: number, activa: boolean }>} [lecciones]
 * @returns {number}
 */
export function primerNivelLibre(lecciones = []) {
  const ocupados = new Set(
    lecciones.filter((leccion) => leccion.activa).map((leccion) => Number(leccion.nivel)),
  )

  let nivel = 1
  while (ocupados.has(nivel) && nivel < 255) nivel++
  return nivel
}

/**
 * Ruta del panel para el objetivo de una acción de auditoría.
 *
 * @param {{ tipo?: string, id?: number }|null} objetivo
 * @returns {string|null}
 */
export function rutaObjetivo(objetivo) {
  if (!objetivo?.tipo || objetivo.id === undefined || objetivo.id === null) return null

  if (objetivo.tipo === 'usuario') return `/admin/usuarios/${objetivo.id}`
  if (objetivo.tipo === 'leccion') return `/admin/contenido/lecciones/${objetivo.id}`
  if (objetivo.tipo === 'fragmento') return `/admin/contenido/fragmentos/${objetivo.id}`

  return null
}

/**
 * Convierte una fecha de la API en un `Date`.
 *
 * Las fechas sin hora se interpretan como día local; las que traen hora se
 * interpretan como UTC si no indican zona. Es lo que devuelve MySQL con
 * `dateStrings: true`.
 *
 * @param {unknown} valor
 * @returns {Date|null}
 */
function aFecha(valor) {
  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : valor
  }

  if (valor === null || valor === undefined) return null

  const texto = String(valor).trim()
  if (texto === '') return null

  const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(texto)
  if (soloFecha) {
    const [anio, mes, dia] = texto.split('-').map(Number)
    const fecha = new Date(anio, mes - 1, dia)
    return Number.isNaN(fecha.getTime()) ? null : fecha
  }

  const normalizado = texto.includes('T') ? texto : texto.replace(' ', 'T')
  const conZona = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalizado)
    ? normalizado
    : `${normalizado}Z`

  const fecha = new Date(conZona)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

/** @param {unknown} valor */
export function formatearFecha(valor) {
  const fecha = aFecha(valor)
  return fecha ? FORMATO_FECHA.format(fecha) : '—'
}

/** @param {unknown} valor */
export function formatearFechaHora(valor) {
  const fecha = aFecha(valor)
  return fecha ? FORMATO_FECHA_HORA.format(fecha) : '—'
}

/** @param {unknown} valor */
export function formatearNumero(valor) {
  return FORMATO_NUMERO.format(Number(valor) || 0)
}

/**
 * @param {unknown} valor
 * @param {number} [decimales]
 */
export function formatearDecimal(valor, decimales = 1) {
  return new Intl.NumberFormat('es-ES', {
    maximumFractionDigits: decimales,
  }).format(Number(valor) || 0)
}

/** @param {string} accion */
export function describirAccion(accion) {
  if (accion === 'usuario.creado') return 'Cuenta creada'
  if (accion === 'usuario.actualizado') return 'Cambios en la cuenta'
  if (accion === 'usuario.sesiones_revocadas') return 'Sesiones revocadas'
  if (accion === 'leccion.creada') return 'Lección creada'
  if (accion === 'leccion.actualizada') return 'Lección actualizada'
  if (accion === 'fragmento.creado') return 'Fragmento creado'
  if (accion === 'fragmento.actualizado') return 'Fragmento actualizado'
  return accion
}

/**
 * Resume los detalles de una acción de auditoría en una línea.
 *
 * @param {object|null} detalles
 */
export function detalleAccion(detalles) {
  if (!detalles) return ''

  const partes = []

  if (detalles.rolCreado) {
    partes.push(`Rol inicial: ${etiquetaRol(detalles.rolCreado)}`)
  }

  if (detalles.rolAnterior !== undefined && detalles.rolAnterior !== detalles.rolNuevo) {
    partes.push(`Rol: ${etiquetaRol(detalles.rolAnterior)} → ${etiquetaRol(detalles.rolNuevo)}`)
  }

  if (
    detalles.bloqueadoAntes !== undefined &&
    detalles.bloqueadoAntes !== detalles.bloqueadoDespues
  ) {
    const antes = detalles.bloqueadoAntes ? 'Bloqueado' : 'Activo'
    const despues = detalles.bloqueadoDespues ? 'Bloqueado' : 'Activo'
    partes.push(`Estado: ${antes} → ${despues}`)
  }

  if (Number(detalles.sesionesRevocadas) > 0) {
    const cantidad = Number(detalles.sesionesRevocadas)
    partes.push(
      `${cantidad} ${cantidad === 1 ? 'sesión' : 'sesiones'} revocada${cantidad === 1 ? '' : 's'}`,
    )
  }

  if (Array.isArray(detalles.campos)) {
    // Nivel, lenguaje y publicación ya se muestran abajo con su cambio; no
    // repetimos su etiqueta en la lista de campos.
    const campos = detalles.campos.filter((campo) => {
      if (campo === 'Nivel' && detalles.nivelAnterior !== undefined) return false
      if (campo === 'Lenguaje' && detalles.lenguajeAnterior !== undefined) return false
      if (
        campo === 'Publicación' &&
        (detalles.activaAntes !== undefined || detalles.activoAntes !== undefined)
      ) {
        return false
      }
      return true
    })

    if (campos.length > 0) partes.push(`Campos: ${campos.join(', ')}`)
  }

  if (detalles.nivel !== undefined) {
    partes.push(`Nivel: ${detalles.nivel}`)
  }

  if (detalles.estrellasMin !== undefined) {
    partes.push(`Estrellas mínimas: ${detalles.estrellasMin}`)
  }

  if (detalles.lenguaje !== undefined) {
    partes.push(`Lenguaje: ${detalles.lenguaje}`)
  }

  if (detalles.activa !== undefined) {
    partes.push(`Publicación: ${detalles.activa ? 'Publicada' : 'Retirada'}`)
  }

  if (detalles.activo !== undefined) {
    partes.push(`Publicación: ${detalles.activo ? 'Publicado' : 'Retirado'}`)
  }

  if (detalles.nivelAnterior !== undefined && detalles.nivelAnterior !== detalles.nivelNuevo) {
    partes.push(`Nivel: ${detalles.nivelAnterior} → ${detalles.nivelNuevo}`)
  }

  if (
    detalles.lenguajeAnterior !== undefined &&
    detalles.lenguajeAnterior !== detalles.lenguajeNuevo
  ) {
    partes.push(`Lenguaje: ${detalles.lenguajeAnterior} → ${detalles.lenguajeNuevo}`)
  }

  if (detalles.activaAntes !== undefined && detalles.activaAntes !== detalles.activaDespues) {
    const antes = detalles.activaAntes ? 'Publicada' : 'Retirada'
    const despues = detalles.activaDespues ? 'Publicada' : 'Retirada'
    partes.push(`Publicación: ${antes} → ${despues}`)
  }

  if (detalles.activoAntes !== undefined && detalles.activoAntes !== detalles.activoDespues) {
    const antes = detalles.activoAntes ? 'Publicado' : 'Retirado'
    const despues = detalles.activoDespues ? 'Publicado' : 'Retirado'
    partes.push(`Publicación: ${antes} → ${despues}`)
  }

  return partes.join(' · ')
}
