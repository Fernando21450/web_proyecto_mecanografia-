import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Informes del panel contra la base real.
 *
 * Los datos de este archivo viven en febrero de 2001. Esa fecha no la usa
 * ninguna otra prueba ni el catálogo real, así que los totales del rango
 * personalizado son deterministas aunque el resto de archivos corra en
 * paralelo. Todo se limpia al terminar.
 */
const DOMINIO = 'prueba-informes.test'
const MARCADOR = '[prueba-9]'
const DIA_1 = '2001-02-03'
const DIA_2 = '2001-02-04'
const FECHA_1 = `${DIA_1} 10:00:00`
const FECHA_2 = `${DIA_2} 10:00:00`

const { url } = await levantarServidor()

const usuariosCreados = []
let admin
let usuarioActivo
let usuarioBloqueado
let leccionRetiradaId

function datosNuevos() {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `informes_${id}`,
    password: 'contrasena-segura-123',
  }
}

function pedirApi(ruta, { token, metodo = 'GET', cuerpo } = {}) {
  return pedir(`${url}${ruta}`, {
    metodo,
    cuerpo,
    cabeceras: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

async function crearSesion(extra = {}) {
  const datos = { ...datosNuevos(), ...extra }
  const { estado, cuerpo } = await pedir(`${url}/api/auth/registro`, {
    metodo: 'POST',
    cuerpo: datos,
  })

  assert.equal(estado, 201)
  usuariosCreados.push(cuerpo.data.usuario.id)

  return { datos, token: cuerpo.data.accessToken, usuario: cuerpo.data.usuario }
}

async function crearAdmin() {
  const sesion = await crearSesion()
  await ejecutar("UPDATE usuarios SET rol = 'admin' WHERE id = ?", [sesion.usuario.id])
  return { ...sesion, usuario: { ...sesion.usuario, rol: 'admin' } }
}

async function insertarTest(userId, { wpm, precision = 95, modo = 'tiempo', caracteres = 100, fecha }) {
  await ejecutar(
    `INSERT INTO tests
       (user_id, wpm, precision_, consistencia, modo, duracion, caracteres, errores, idioma, created_at)
     VALUES (?, ?, ?, 80, ?, 30, ?, 2, 'es', ?)`,
    [userId, wpm, precision, modo, caracteres, fecha],
  )
}

async function insertarCompletada(userId, leccionId, estrellas, fecha) {
  await ejecutar(
    `INSERT INTO lecciones_completadas (user_id, leccion_id, estrellas, created_at)
     VALUES (?, ?, ?, ?)`,
    [userId, leccionId, estrellas, fecha],
  )
}

async function crearLeccionRetirada() {
  const { insertId } = await ejecutar(
    `INSERT INTO lecciones (titulo, nivel, texto, idioma, estrellas_min, activa)
     VALUES (?, 254, 'texto de la lección temporal de informes', 'es', 1, 0)`,
    [`${MARCADOR} lección retirada`],
  )
  return Number(insertId)
}

async function insertarAuditoria(accion, fecha) {
  await ejecutar(
    `INSERT INTO admin_auditoria
       (admin_id, accion, objetivo_tipo, objetivo_contenido_id, objetivo_etiqueta, detalles, created_at)
     VALUES (?, ?, 'leccion', ?, ?, ?, ?)`,
    [
      admin.usuario.id,
      accion,
      leccionRetiradaId,
      `${MARCADOR} objetivo`,
      JSON.stringify({ prueba: true }),
      fecha,
    ],
  )
}

function rango(desde = DIA_1, hasta = DIA_2) {
  return `periodo=personalizado&desde=${desde}&hasta=${hasta}`
}

describe('informes del panel', () => {
  before(async () => {
    await ejecutar('DELETE FROM admin_auditoria WHERE accion = ?', ['prueba.informe'])
    await ejecutar('DELETE FROM admin_auditoria WHERE objetivo_etiqueta LIKE ?', [`${MARCADOR}%`])
    await ejecutar('DELETE FROM lecciones WHERE titulo LIKE ?', [`${MARCADOR}%`])
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])

    admin = await crearAdmin()
    usuarioActivo = await crearSesion()
    usuarioBloqueado = await crearSesion()

    await ejecutar('UPDATE usuarios SET created_at = ? WHERE id IN (?, ?)', [
      FECHA_1,
      usuarioActivo.usuario.id,
      usuarioBloqueado.usuario.id,
    ])
    await ejecutar('UPDATE usuarios SET bloqueado_at = ? WHERE id = ?', [
      FECHA_1,
      usuarioBloqueado.usuario.id,
    ])

    await insertarTest(usuarioActivo.usuario.id, { wpm: 60, modo: 'tiempo', fecha: FECHA_1 })
    await insertarTest(usuarioActivo.usuario.id, {
      wpm: 80,
      precision: 98,
      modo: 'palabras',
      caracteres: 120,
      fecha: FECHA_1,
    })
    await insertarTest(usuarioActivo.usuario.id, {
      wpm: 70,
      precision: 96,
      caracteres: 140,
      fecha: FECHA_2,
    })
    await insertarTest(usuarioBloqueado.usuario.id, {
      wpm: 99,
      precision: 99,
      caracteres: 110,
      fecha: FECHA_1,
    })

    leccionRetiradaId = await crearLeccionRetirada()
    await insertarCompletada(usuarioActivo.usuario.id, leccionRetiradaId, 2, FECHA_1)

    await insertarAuditoria('prueba.informe', FECHA_1)
    await insertarAuditoria('prueba.informe', FECHA_1)
    await insertarAuditoria('prueba.informe', FECHA_2)
  })

  after(async () => {
    if (usuariosCreados.length > 0) {
      const marcadores = usuariosCreados.map(() => '?').join(', ')
      await ejecutar(
        `DELETE FROM admin_auditoria
         WHERE admin_id IN (${marcadores}) OR objetivo_user_id IN (${marcadores})`,
        [...usuariosCreados, ...usuariosCreados],
      )
    }

    await ejecutar('DELETE FROM admin_auditoria WHERE accion = ?', ['prueba.informe'])
    await ejecutar('DELETE FROM admin_auditoria WHERE objetivo_etiqueta LIKE ?', [`${MARCADOR}%`])

    if (usuariosCreados.length > 0) {
      const marcadores = usuariosCreados.map(() => '?').join(', ')
      await ejecutar(
        `DELETE FROM lecciones_completadas WHERE user_id IN (${marcadores})`,
        usuariosCreados,
      )
    }

    await ejecutar('DELETE FROM lecciones WHERE titulo LIKE ?', [`${MARCADOR}%`])
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('exige sesión de administrador', async () => {
    const sinSesion = await pedirApi('/api/admin/informes/actividad')
    assert.equal(sinSesion.estado, 401)

    const normal = await crearSesion()
    const conCuentaNormal = await pedirApi('/api/admin/informes/actividad', {
      token: normal.token,
    })
    assert.equal(conCuentaNormal.estado, 403)
    assert.equal(conCuentaNormal.cuerpo.error.codigo, 'PROHIBIDO')
  })

  it('valida el periodo y el rango personalizado', async () => {
    const casos = [
      '/api/admin/informes/actividad?periodo=personalizado',
      '/api/admin/informes/actividad?periodo=personalizado&desde=2001-02-30&hasta=2001-03-01',
      '/api/admin/informes/actividad?periodo=personalizado&desde=2001-03-02&hasta=2001-03-01',
      '/api/admin/informes/actividad?periodo=personalizado&desde=2000-01-01&hasta=2001-12-31',
      '/api/admin/informes/actividad?periodo=otro',
    ]

    for (const ruta of casos) {
      const { estado, cuerpo } = await pedirApi(ruta, { token: admin.token })
      assert.equal(estado, 400, ruta)
      assert.equal(cuerpo.error.codigo, 'VALIDACION', ruta)
    }
  })

  it('calcula la actividad del periodo y rellena la serie diaria', async () => {
    const { estado, cuerpo } = await pedirApi(`/api/admin/informes/actividad?${rango()}`, {
      token: admin.token,
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.periodo.granularidad, 'dia')
    assert.equal(cuerpo.data.periodo.desde, DIA_1)
    assert.equal(cuerpo.data.periodo.hasta, DIA_2)

    const { resumen, porModo, serie } = cuerpo.data
    assert.equal(resumen.tests, 4)
    assert.equal(resumen.usuariosActivos, 1)
    assert.equal(resumen.usuariosNuevos, 2)
    assert.equal(resumen.leccionesCompletadas, 1)
    assert.ok(resumen.caracteres > 0)
    assert.ok(resumen.wpmMedio > 0)
    assert.ok(resumen.precisionMedia > 0)

    assert.equal(porModo.find((fila) => fila.modo === 'tiempo').tests, 3)
    assert.equal(porModo.find((fila) => fila.modo === 'palabras').tests, 1)

    assert.equal(serie.length, 2)
    const primero = serie.find((fila) => fila.fecha === DIA_1)
    const segundo = serie.find((fila) => fila.fecha === DIA_2)
    assert.equal(primero.tests, 3)
    assert.equal(primero.usuariosActivos, 1)
    assert.equal(primero.usuariosNuevos, 2)
    assert.equal(primero.leccionesCompletadas, 1)
    assert.equal(segundo.tests, 1)
    assert.equal(segundo.usuariosActivos, 1)
    assert.equal(segundo.usuariosNuevos, 0)
    assert.equal(segundo.leccionesCompletadas, 0)
  })

  it('resume cuentas y muestra el mejor WPM sin bloqueados', async () => {
    const { estado, cuerpo } = await pedirApi(`/api/admin/informes/usuarios?${rango()}`, {
      token: admin.token,
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.resumen.nuevos, 2)
    assert.equal(cuerpo.data.resumen.activos, 1)
    assert.ok(cuerpo.data.resumen.total >= 3)
    assert.ok(cuerpo.data.resumen.bloqueados >= 1)
    assert.ok(cuerpo.data.resumen.administradores >= 1)

    assert.equal(cuerpo.data.mejores.length, 1)
    assert.equal(cuerpo.data.mejores[0].id, usuarioActivo.usuario.id)
    assert.equal(cuerpo.data.mejores[0].mejorWpm, 80)
    assert.equal(cuerpo.data.mejores[0].tests, 3)

    assert.equal(cuerpo.data.serie.length, 2)
    assert.equal(cuerpo.data.serie.find((fila) => fila.fecha === DIA_1).altas, 2)
    assert.equal(cuerpo.data.serie.find((fila) => fila.fecha === DIA_2).altas, 0)
  })

  it('calcula completadas por lección e incluye contenido retirado', async () => {
    const { estado, cuerpo } = await pedirApi(`/api/admin/informes/contenido?${rango()}`, {
      token: admin.token,
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.resumen.completadasPeriodo, 1)
    assert.ok(cuerpo.data.resumen.leccionesActivas >= 1)
    assert.ok(cuerpo.data.resumen.leccionesRetiradas >= 1)

    const leccion = cuerpo.data.lecciones.find((fila) => fila.id === leccionRetiradaId)
    assert.ok(leccion)
    assert.equal(leccion.activa, false)
    assert.equal(leccion.completadasPeriodo, 1)
    assert.equal(leccion.completadasHistoricas, 1)
    assert.equal(leccion.estrellasMedia, 2)
    assert.equal(leccion.tasaSuperacion, 100)

    assert.equal(cuerpo.data.serie.length, 2)
    assert.equal(cuerpo.data.serie.find((fila) => fila.fecha === DIA_1).leccionesCompletadas, 1)
    assert.equal(cuerpo.data.serie.find((fila) => fila.fecha === DIA_2).leccionesCompletadas, 0)

    assert.ok(cuerpo.data.fragmentos.length >= 1)
    assert.ok(cuerpo.data.fragmentos.every((fila) => fila.total >= fila.activos + fila.retirados))
  })

  it('agrupa la auditoría por acción y por administrador', async () => {
    const { estado, cuerpo } = await pedirApi(`/api/admin/informes/auditoria?${rango()}`, {
      token: admin.token,
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.resumen.total, 3)
    assert.equal(
      cuerpo.data.resumen.porAccion.find((fila) => fila.accion === 'prueba.informe').total,
      3,
    )
    assert.equal(
      cuerpo.data.resumen.porAdmin.find((fila) => fila.admin?.id === admin.usuario.id).total,
      3,
    )
    assert.equal(cuerpo.data.acciones.length, 3)
    assert.ok(cuerpo.data.acciones.every((accion) => accion.accion === 'prueba.informe'))
    assert.ok(cuerpo.data.acciones.every((accion) => accion.objetivo?.tipo === 'leccion'))
  })

  it('devuelve series vacías y ceros cuando no hay datos', async () => {
    const vacio = rango('1999-01-01', '1999-01-02')

    const actividad = await pedirApi(`/api/admin/informes/actividad?${vacio}`, {
      token: admin.token,
    })
    assert.equal(actividad.estado, 200)
    assert.equal(actividad.cuerpo.data.resumen.tests, 0)
    assert.equal(actividad.cuerpo.data.resumen.usuariosActivos, 0)
    assert.equal(actividad.cuerpo.data.resumen.wpmMedio, 0)
    assert.equal(actividad.cuerpo.data.serie.length, 2)
    assert.ok(actividad.cuerpo.data.serie.every((fila) => fila.tests === 0))

    const usuarios = await pedirApi(`/api/admin/informes/usuarios?${vacio}`, {
      token: admin.token,
    })
    assert.equal(usuarios.estado, 200)
    assert.equal(usuarios.cuerpo.data.resumen.nuevos, 0)
    assert.equal(usuarios.cuerpo.data.resumen.activos, 0)
    assert.equal(usuarios.cuerpo.data.serie.length, 2)

    const contenido = await pedirApi(`/api/admin/informes/contenido?${vacio}`, {
      token: admin.token,
    })
    assert.equal(contenido.estado, 200)
    assert.equal(contenido.cuerpo.data.resumen.completadasPeriodo, 0)
    assert.ok(contenido.cuerpo.data.lecciones.every((fila) => fila.completadasPeriodo === 0))

    const auditoria = await pedirApi(`/api/admin/informes/auditoria?${vacio}`, {
      token: admin.token,
    })
    assert.equal(auditoria.estado, 200)
    assert.equal(auditoria.cuerpo.data.resumen.total, 0)
    assert.equal(auditoria.cuerpo.data.acciones.length, 0)
  })

  it('agrupa por meses cuando se pide todo el histórico', async () => {
    const { estado, cuerpo } = await pedirApi('/api/admin/informes/actividad?periodo=todo', {
      token: admin.token,
    })

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.periodo.granularidad, 'mes')
    assert.equal(cuerpo.data.periodo.desde, null)
    assert.ok(Array.isArray(cuerpo.data.serie))
    assert.ok(cuerpo.data.serie.every((fila) => fila.fecha.endsWith('-01')))
  })
})
