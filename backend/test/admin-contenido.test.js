import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Gestión de contenido desde el panel.
 *
 * Igual que el resto de pruebas de administración, usa una base real. Todo el
 * contenido temporal lleva el marcador `[prueba-8b]` y se limpia al terminar;
 * nunca se desactiva ni se edita el catálogo original, para no romper las
 * pruebas de lecciones y programadores que corren en paralelo.
 */
const DOMINIO = 'prueba-contenido.test'
const MARCADOR = '[prueba-8b]'
const NIVEL = 255

const { url } = await levantarServidor()

const usuariosCreados = []
let admin

function datosNuevos() {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `contenido_${id}`,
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

function titulo(sufijo) {
  return `${MARCADOR} ${sufijo} ${randomUUID().slice(0, 8)}`
}

function listadoPublico() {
  return pedir(`${url}/api/lecciones`)
}

function catalogoPublico() {
  return pedir(`${url}/api/programadores`)
}

describe('gestión de contenido del panel', () => {
  before(async () => {
    await ejecutar('DELETE FROM admin_auditoria WHERE objetivo_etiqueta LIKE ?', [`${MARCADOR}%`])
    await ejecutar('DELETE FROM lecciones WHERE titulo LIKE ?', [`${MARCADOR}%`])
    await ejecutar('DELETE FROM fragmentos WHERE titulo LIKE ?', [`${MARCADOR}%`])
    admin = await crearAdmin()
  })

  after(async () => {
    if (usuariosCreados.length > 0) {
      const marcadores = usuariosCreados.map(() => '?').join(', ')
      await ejecutar(
        `DELETE FROM admin_auditoria WHERE admin_id IN (${marcadores})`,
        usuariosCreados,
      )
    }

    await ejecutar('DELETE FROM admin_auditoria WHERE objetivo_etiqueta LIKE ?', [`${MARCADOR}%`])
    await ejecutar('DELETE FROM lecciones WHERE titulo LIKE ?', [`${MARCADOR}%`])
    await ejecutar('DELETE FROM fragmentos WHERE titulo LIKE ?', [`${MARCADOR}%`])
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('exige sesión de administrador', async () => {
    const sinSesion = await pedirApi('/api/admin/contenido')
    assert.equal(sinSesion.estado, 401)

    const normal = await crearSesion()
    const conCuentaNormal = await pedirApi('/api/admin/contenido', { token: normal.token })
    assert.equal(conCuentaNormal.estado, 403)
    assert.equal(conCuentaNormal.cuerpo.error.codigo, 'PROHIBIDO')
  })

  it('lista lecciones y fragmentos con los datos de gestión', async () => {
    const { estado, cuerpo } = await pedirApi('/api/admin/contenido', { token: admin.token })

    assert.equal(estado, 200)
    assert.ok(cuerpo.data.lecciones.length >= 50)
    assert.ok(cuerpo.data.fragmentos.length >= 18)
    assert.equal(cuerpo.data.lenguajes.length, 8)

    const leccion = cuerpo.data.lecciones.find((fila) => fila.nivel === 1)
    assert.ok(leccion)
    assert.equal(typeof leccion.activa, 'boolean')
    assert.equal('texto' in leccion, false)
    assert.equal(typeof leccion.completadas, 'number')

    const fragmento = cuerpo.data.fragmentos.find((fila) => fila.id === 1)
    assert.ok(fragmento)
    assert.equal(fragmento.lenguajeNombre, 'JavaScript')
    assert.equal(typeof fragmento.activo, 'boolean')
    assert.equal('codigo' in fragmento, false)
    assert.ok(fragmento.lineas > 0)
  })

  it('crea, edita, publica y retira una lección con auditoría', async () => {
    const nombre = titulo('lección A')

    const creada = await pedirApi('/api/admin/contenido/lecciones', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: {
        titulo: nombre,
        nivel: NIVEL,
        texto: 'texto inicial de la lección de prueba',
        estrellas_min: 1,
        activa: false,
      },
    })

    assert.equal(creada.estado, 201)
    const leccion = creada.cuerpo.data.leccion
    assert.equal(leccion.activa, false)
    assert.equal(leccion.texto, 'texto inicial de la lección de prueba')

    const publicoRetirada = await listadoPublico()
    assert.equal(
      publicoRetirada.cuerpo.data.lecciones.some((fila) => fila.id === leccion.id),
      false,
    )
    assert.equal((await pedir(`${url}/api/lecciones/${leccion.id}`)).estado, 404)

    const detalleAdmin = await pedirApi(`/api/admin/contenido/lecciones/${leccion.id}`, {
      token: admin.token,
    })
    assert.equal(detalleAdmin.estado, 200)
    assert.equal(detalleAdmin.cuerpo.data.leccion.texto, leccion.texto)

    const publicada = await pedirApi(`/api/admin/contenido/lecciones/${leccion.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: {
        titulo: `${nombre} editada`,
        texto: 'texto editado de la lección de prueba',
        estrellas_min: 2,
        activa: true,
      },
    })

    assert.equal(publicada.estado, 200)
    assert.equal(publicada.cuerpo.data.leccion.activa, true)
    assert.equal(publicada.cuerpo.data.leccion.titulo, `${nombre} editada`)
    assert.equal(publicada.cuerpo.data.leccion.texto, 'texto editado de la lección de prueba')
    assert.equal(publicada.cuerpo.data.leccion.estrellas_min, 2)

    const publico = await listadoPublico()
    assert.equal(
      publico.cuerpo.data.lecciones.some((fila) => fila.id === leccion.id),
      true,
    )

    const fichaPublica = await pedir(`${url}/api/lecciones/${leccion.id}`)
    assert.equal(fichaPublica.estado, 200)
    assert.equal(fichaPublica.cuerpo.data.leccion.texto, 'texto editado de la lección de prueba')
    assert.equal(fichaPublica.cuerpo.data.leccion.siguiente, null)

    const retirada = await pedirApi(`/api/admin/contenido/lecciones/${leccion.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { activa: false },
    })
    assert.equal(retirada.estado, 200)
    assert.equal(retirada.cuerpo.data.leccion.activa, false)
    assert.equal((await pedir(`${url}/api/lecciones/${leccion.id}`)).estado, 404)

    const { cuerpo: auditoria } = await pedirApi('/api/admin/auditoria?limite=100', {
      token: admin.token,
    })
    const acciones = auditoria.data.auditoria.filter(
      (accion) => accion.objetivo?.tipo === 'leccion' && accion.objetivo.id === leccion.id,
    )

    assert.ok(acciones.some((accion) => accion.accion === 'leccion.creada'))
    assert.ok(acciones.some((accion) => accion.accion === 'leccion.actualizada'))
    assert.ok(acciones.every((accion) => accion.objetivo.etiqueta.startsWith(MARCADOR)))
    assert.ok(
      acciones.some(
        (accion) =>
          accion.detalles?.activaAntes === true && accion.detalles?.activaDespues === false,
      ),
    )
  })

  it('controla que solo haya una lección publicada por nivel', async () => {
    const primera = await pedirApi('/api/admin/contenido/lecciones', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: {
        titulo: titulo('lección B'),
        nivel: NIVEL,
        texto: 'texto de la primera lección del nivel',
        activa: false,
      },
    })
    const segunda = await pedirApi('/api/admin/contenido/lecciones', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: {
        titulo: titulo('lección C'),
        nivel: NIVEL,
        texto: 'texto de la segunda lección del nivel',
        activa: false,
      },
    })

    assert.equal(primera.estado, 201)
    assert.equal(segunda.estado, 201)

    const idPrimera = primera.cuerpo.data.leccion.id
    const idSegunda = segunda.cuerpo.data.leccion.id

    const publicarPrimera = await pedirApi(`/api/admin/contenido/lecciones/${idPrimera}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { activa: true },
    })
    assert.equal(publicarPrimera.estado, 200)

    const publicarSegunda = await pedirApi(`/api/admin/contenido/lecciones/${idSegunda}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { activa: true },
    })
    assert.equal(publicarSegunda.estado, 409)

    const duplicadaActiva = await pedirApi('/api/admin/contenido/lecciones', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: {
        titulo: titulo('lección D'),
        nivel: NIVEL,
        texto: 'otra lección para el mismo nivel',
        activa: true,
      },
    })
    assert.equal(duplicadaActiva.estado, 409)

    await pedirApi(`/api/admin/contenido/lecciones/${idPrimera}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { activa: false },
    })

    const publicarSegundaLibre = await pedirApi(`/api/admin/contenido/lecciones/${idSegunda}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { activa: true },
    })
    assert.equal(publicarSegundaLibre.estado, 200)
    assert.equal(publicarSegundaLibre.cuerpo.data.leccion.activa, true)
  })

  it('crea, edita, publica y retira un fragmento con auditoría', async () => {
    const nombre = titulo('fragmento')

    const creado = await pedirApi('/api/admin/contenido/fragmentos', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: {
        lenguaje: 'javascript',
        titulo: nombre,
        descripcion: 'Fragmento temporal de la prueba.',
        nivel: 2,
        codigo: 'const x = 1\nconsole.log(x)',
        activo: false,
      },
    })

    assert.equal(creado.estado, 201)
    const fragmento = creado.cuerpo.data.fragmento
    assert.equal(fragmento.activo, false)
    assert.equal(fragmento.codigo, 'const x = 1\nconsole.log(x)')

    const catalogoRetirado = await catalogoPublico()
    assert.equal(
      catalogoRetirado.cuerpo.data.fragmentos.some((fila) => fila.id === fragmento.id),
      false,
    )
    assert.equal((await pedir(`${url}/api/programadores/${fragmento.id}`)).estado, 404)

    const publicado = await pedirApi(`/api/admin/contenido/fragmentos/${fragmento.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: {
        titulo: `${nombre} editado`,
        descripcion: 'Fragmento editado para la prueba.',
        codigo: 'let y = 2\nconsole.log(y)',
        activo: true,
      },
    })

    assert.equal(publicado.estado, 200)
    assert.equal(publicado.cuerpo.data.fragmento.activo, true)
    assert.equal(publicado.cuerpo.data.fragmento.codigo, 'let y = 2\nconsole.log(y)')

    const catalogo = await catalogoPublico()
    const enCatalogo = catalogo.cuerpo.data.fragmentos.find((fila) => fila.id === fragmento.id)
    assert.ok(enCatalogo)
    assert.equal(enCatalogo.titulo, `${nombre} editado`)
    assert.equal('codigo' in enCatalogo, false)

    const fichaPublica = await pedir(`${url}/api/programadores/${fragmento.id}`)
    assert.equal(fichaPublica.estado, 200)
    assert.equal(fichaPublica.cuerpo.data.fragmento.codigo, 'let y = 2\nconsole.log(y)')

    const retirado = await pedirApi(`/api/admin/contenido/fragmentos/${fragmento.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { activo: false },
    })
    assert.equal(retirado.estado, 200)
    assert.equal(retirado.cuerpo.data.fragmento.activo, false)
    assert.equal((await pedir(`${url}/api/programadores/${fragmento.id}`)).estado, 404)

    const { cuerpo: auditoria } = await pedirApi('/api/admin/auditoria?limite=100', {
      token: admin.token,
    })
    const acciones = auditoria.data.auditoria.filter(
      (accion) => accion.objetivo?.tipo === 'fragmento' && accion.objetivo.id === fragmento.id,
    )

    assert.ok(acciones.some((accion) => accion.accion === 'fragmento.creado'))
    assert.ok(acciones.some((accion) => accion.accion === 'fragmento.actualizado'))
    assert.ok(
      acciones.some(
        (accion) =>
          accion.detalles?.activoAntes === true && accion.detalles?.activoDespues === false,
      ),
    )
  })

  it('valida cuerpos, parámetros y contenido inexistente', async () => {
    const leccionInvalida = await pedirApi('/api/admin/contenido/lecciones', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: { titulo: '', nivel: 0, texto: '', estrellas_min: 9 },
    })
    assert.equal(leccionInvalida.estado, 400)
    assert.equal(leccionInvalida.cuerpo.error.codigo, 'VALIDACION')

    const fragmentoInvalido = await pedirApi('/api/admin/contenido/fragmentos', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: {
        lenguaje: 'inventado',
        titulo: titulo('inválido'),
        descripcion: 'Descripción.',
        nivel: 4,
        codigo: 'linea\tcon tabulador',
      },
    })
    assert.equal(fragmentoInvalido.estado, 400)

    const sinCambios = await pedirApi('/api/admin/contenido/lecciones/1', {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: {},
    })
    assert.equal(sinCambios.estado, 400)

    assert.equal((await pedirApi('/api/admin/contenido/lecciones/abc', { token: admin.token })).estado, 400)
    assert.equal(
      (await pedirApi('/api/admin/contenido/lecciones/999999', { token: admin.token })).estado,
      404,
    )
    assert.equal(
      (
        await pedirApi('/api/admin/contenido/fragmentos/999999', {
          token: admin.token,
          metodo: 'PATCH',
          cuerpo: { activo: false },
        })
      ).estado,
      404,
    )
  })
})
