import {
  consultar,
  consultarUno,
  consultarUnoEn,
  ejecutarEn,
  enTransaccion,
} from '../db/queries.js'
import { LENGUAJES } from '../data/programadores.js'
import { resumenFragmento } from '../utils/programadores.js'
import { ApiError } from '../utils/errores.js'

const NOMBRES_LENGUAJE = new Map(LENGUAJES.map((lenguaje) => [lenguaje.id, lenguaje.nombre]))

const COLUMNAS_LECCION =
  'id, nivel, titulo, texto, idioma, estrellas_min, activa, created_at, updated_at'

const CAMPOS_LECCION = [
  ['titulo', 'titulo', 'Título'],
  ['nivel', 'nivel', 'Nivel'],
  ['texto', 'texto', 'Texto'],
  ['idioma', 'idioma', 'Idioma'],
  ['estrellas_min', 'estrellas_min', 'Estrellas mínimas'],
  ['activa', 'activa', 'Publicación'],
]

const CAMPOS_FRAGMENTO = [
  ['lenguaje', 'lenguaje', 'Lenguaje'],
  ['titulo', 'titulo', 'Título'],
  ['descripcion', 'descripcion', 'Descripción'],
  ['nivel', 'nivel', 'Nivel'],
  ['codigo', 'codigo', 'Código'],
  ['activo', 'activo', 'Publicación'],
]

function aLeccion(fila, { conTexto = false } = {}) {
  const leccion = {
    id: Number(fila.id),
    nivel: Number(fila.nivel),
    titulo: fila.titulo,
    idioma: fila.idioma,
    estrellas_min: Number(fila.estrellas_min),
    activa: Boolean(Number(fila.activa)),
    completadas: Number(fila.completadas ?? 0),
    created_at: fila.created_at,
    updated_at: fila.updated_at,
  }

  if (conTexto) leccion.texto = fila.texto

  return leccion
}

function aFragmento(fila, { conCodigo = false } = {}) {
  return {
    ...resumenFragmento(fila),
    lenguajeNombre: NOMBRES_LENGUAJE.get(fila.lenguaje) ?? fila.lenguaje,
    activo: Boolean(Number(fila.activo)),
    created_at: fila.created_at,
    updated_at: fila.updated_at,
    ...(conCodigo ? { codigo: fila.codigo } : {}),
  }
}

async function comprobarNivelLibre(conexion, nivel, idExcluido = null) {
  const fila = await consultarUnoEn(
    conexion,
    `SELECT id
     FROM lecciones
     WHERE nivel = ? AND activa = 1 AND (? IS NULL OR id <> ?)
     FOR UPDATE`,
    [nivel, idExcluido, idExcluido],
  )

  if (fila) {
    throw ApiError.conflicto('Ya hay una lección publicada en ese nivel.')
  }
}

async function registrarAuditoriaContenido(
  conexion,
  adminId,
  accion,
  tipo,
  contenidoId,
  etiqueta,
  detalles,
) {
  await ejecutarEn(
    conexion,
    `INSERT INTO admin_auditoria
       (admin_id, accion, objetivo_tipo, objetivo_contenido_id, objetivo_etiqueta, detalles)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      adminId,
      accion,
      tipo,
      contenidoId,
      etiqueta,
      detalles === null ? null : JSON.stringify(detalles),
    ],
  )
}

export async function listarContenidoAdmin() {
  const [lecciones, fragmentos] = await Promise.all([
    consultar(
      `SELECT
         l.id,
         l.nivel,
         l.titulo,
         l.idioma,
         l.estrellas_min,
         l.activa,
         l.created_at,
         l.updated_at,
         (SELECT COUNT(*) FROM lecciones_completadas c WHERE c.leccion_id = l.id) AS completadas
       FROM lecciones l
       ORDER BY l.nivel, l.id`,
    ),
    consultar(
      `SELECT id, lenguaje, titulo, descripcion, nivel, codigo, activo, created_at, updated_at
       FROM fragmentos
       ORDER BY id`,
    ),
  ])

  return {
    lecciones: lecciones.map((fila) => aLeccion(fila)),
    fragmentos: fragmentos.map((fila) => aFragmento(fila)),
    lenguajes: LENGUAJES,
  }
}

export async function obtenerLeccionAdmin(id) {
  const fila = await consultarUno(
    `SELECT
       l.id,
       l.nivel,
       l.titulo,
       l.texto,
       l.idioma,
       l.estrellas_min,
       l.activa,
       l.created_at,
       l.updated_at,
       (SELECT COUNT(*) FROM lecciones_completadas c WHERE c.leccion_id = l.id) AS completadas
     FROM lecciones l
     WHERE l.id = ?`,
    [id],
  )

  return fila ? aLeccion(fila, { conTexto: true }) : null
}

export async function obtenerFragmentoAdmin(id) {
  const fila = await consultarUno(
    `SELECT id, lenguaje, titulo, descripcion, nivel, codigo, activo, created_at, updated_at
     FROM fragmentos
     WHERE id = ?`,
    [id],
  )

  return fila ? aFragmento(fila, { conCodigo: true }) : null
}

export async function crearLeccion(adminId, datos) {
  try {
    return await enTransaccion(async (conexion) => {
      if (datos.activa) {
        await comprobarNivelLibre(conexion, datos.nivel)
      }

      const { insertId } = await ejecutarEn(
        conexion,
        `INSERT INTO lecciones
           (titulo, nivel, texto, idioma, estrellas_min, activa)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          datos.titulo,
          datos.nivel,
          datos.texto,
          datos.idioma ?? 'es',
          datos.estrellas_min ?? 1,
          datos.activa ?? true,
        ],
      )

      const fila = await consultarUnoEn(
        conexion,
        `SELECT ${COLUMNAS_LECCION}, 0 AS completadas FROM lecciones WHERE id = ?`,
        [insertId],
      )

      await registrarAuditoriaContenido(
        conexion,
        adminId,
        'leccion.creada',
        'leccion',
        Number(insertId),
        datos.titulo,
        {
          nivel: datos.nivel,
          estrellasMin: datos.estrellas_min ?? 1,
          activa: datos.activa ?? true,
        },
      )

      return aLeccion(fila, { conTexto: true })
    })
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      throw ApiError.conflicto('Ya hay una lección publicada en ese nivel.')
    }
    throw error
  }
}

export async function actualizarLeccion(adminId, id, cambios) {
  try {
    return await enTransaccion(async (conexion) => {
      const actual = await consultarUnoEn(
        conexion,
        `SELECT ${COLUMNAS_LECCION} FROM lecciones WHERE id = ? FOR UPDATE`,
        [id],
      )

      if (!actual) return null

      const nivelFinal = cambios.nivel ?? Number(actual.nivel)
      const activaFinal = cambios.activa ?? Boolean(Number(actual.activa))

      if (activaFinal) {
        await comprobarNivelLibre(conexion, nivelFinal, id)
      }

      const asignaciones = []
      const parametros = []
      const campos = []

      for (const [campo, columna, etiqueta] of CAMPOS_LECCION) {
        if (cambios[campo] !== undefined) {
          asignaciones.push(`${columna} = ?`)
          parametros.push(cambios[campo])
          campos.push(etiqueta)
        }
      }

      await ejecutarEn(
        conexion,
        `UPDATE lecciones SET ${asignaciones.join(', ')} WHERE id = ?`,
        [...parametros, id],
      )

      const actualizada = await consultarUnoEn(
        conexion,
        `SELECT
           ${COLUMNAS_LECCION},
           (SELECT COUNT(*) FROM lecciones_completadas c WHERE c.leccion_id = lecciones.id)
             AS completadas
         FROM lecciones
         WHERE id = ?`,
        [id],
      )

      await registrarAuditoriaContenido(
        conexion,
        adminId,
        'leccion.actualizada',
        'leccion',
        id,
        actualizada.titulo,
        {
          campos,
          nivelAnterior: Number(actual.nivel),
          nivelNuevo: Number(actualizada.nivel),
          activaAntes: Boolean(Number(actual.activa)),
          activaDespues: Boolean(Number(actualizada.activa)),
        },
      )

      return aLeccion(actualizada, { conTexto: true })
    })
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      throw ApiError.conflicto('Ya hay una lección publicada en ese nivel.')
    }
    throw error
  }
}

export async function crearFragmento(adminId, datos) {
  return enTransaccion(async (conexion) => {
    const { insertId } = await ejecutarEn(
      conexion,
      `INSERT INTO fragmentos
         (lenguaje, titulo, descripcion, nivel, codigo, activo)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        datos.lenguaje,
        datos.titulo,
        datos.descripcion,
        datos.nivel,
        datos.codigo,
        datos.activo ?? true,
      ],
    )

    const fila = await consultarUnoEn(
      conexion,
      `SELECT id, lenguaje, titulo, descripcion, nivel, codigo, activo, created_at, updated_at
       FROM fragmentos
       WHERE id = ?`,
      [insertId],
    )

    await registrarAuditoriaContenido(
      conexion,
      adminId,
      'fragmento.creado',
      'fragmento',
      Number(insertId),
      datos.titulo,
      {
        lenguaje: datos.lenguaje,
        nivel: datos.nivel,
        activo: datos.activo ?? true,
      },
    )

    return aFragmento(fila, { conCodigo: true })
  })
}

export async function actualizarFragmento(adminId, id, cambios) {
  return enTransaccion(async (conexion) => {
    const actual = await consultarUnoEn(
      conexion,
      `SELECT id, lenguaje, titulo, descripcion, nivel, codigo, activo, created_at, updated_at
       FROM fragmentos
       WHERE id = ? FOR UPDATE`,
      [id],
    )

    if (!actual) return null

    const asignaciones = []
    const parametros = []
    const campos = []

    for (const [campo, columna, etiqueta] of CAMPOS_FRAGMENTO) {
      if (cambios[campo] !== undefined) {
        asignaciones.push(`${columna} = ?`)
        parametros.push(cambios[campo])
        campos.push(etiqueta)
      }
    }

    await ejecutarEn(
      conexion,
      `UPDATE fragmentos SET ${asignaciones.join(', ')} WHERE id = ?`,
      [...parametros, id],
    )

    const actualizado = await consultarUnoEn(
      conexion,
      `SELECT id, lenguaje, titulo, descripcion, nivel, codigo, activo, created_at, updated_at
       FROM fragmentos
       WHERE id = ?`,
      [id],
    )

    await registrarAuditoriaContenido(
      conexion,
      adminId,
      'fragmento.actualizado',
      'fragmento',
      id,
      actualizado.titulo,
      {
        campos,
        lenguajeAnterior: actual.lenguaje,
        lenguajeNuevo: actualizado.lenguaje,
        nivelAnterior: Number(actual.nivel),
        nivelNuevo: Number(actualizado.nivel),
        activoAntes: Boolean(Number(actual.activo)),
        activoDespues: Boolean(Number(actualizado.activo)),
      },
    )

    return aFragmento(actualizado, { conCodigo: true })
  })
}
