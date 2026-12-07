import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, describe, it } from 'node:test'

import { consultarUno, ejecutar } from '../src/db/queries.js'
import { evaluarRetiradaAdmin } from '../src/services/admin.service.js'
import { COOKIE_REFRESH } from '../src/utils/cookies.js'
import { extraerCookie, levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Panel de administración contra la base real.
 *
 * Los usuarios llevan un dominio propio para limpiarlos en bloque. Como cada
 * archivo de pruebas corre en paralelo con los demás, las comprobaciones del
 * listado buscan por nombre o email en lugar de suponer que la base solo tiene
 * las cuentas de este archivo.
 */
const DOMINIO = 'prueba-admin.test'

const { url } = await levantarServidor()

/** IDs creados aquí, para borrar la auditoría antes que las cuentas. */
const creados = []

function datosNuevos() {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `admin_${id}`,
    password: 'contrasena-segura-123',
  }
}

/**
 * Registra una cuenta y devuelve su sesión. La cookie del refresh se guarda
 * para probar que un bloqueo o una revocación la dejan inservible.
 */
async function crearSesion(extra = {}) {
  const datos = { ...datosNuevos(), ...extra }
  const { cuerpo, setCookies } = await pedir(`${url}/api/auth/registro`, {
    metodo: 'POST',
    cuerpo: datos,
  })

  assert.equal(cuerpo.ok, true)
  creados.push(cuerpo.data.usuario.id)

  return {
    datos,
    token: cuerpo.data.accessToken,
    refreshCookie: extraerCookie(setCookies, COOKIE_REFRESH),
    usuario: cuerpo.data.usuario,
  }
}

/** Registra una cuenta y la asciende directamente en la base. */
async function crearAdmin(extra = {}) {
  const sesion = await crearSesion(extra)
  await ejecutar("UPDATE usuarios SET rol = 'admin' WHERE id = ?", [sesion.usuario.id])

  return { ...sesion, usuario: { ...sesion.usuario, rol: 'admin' } }
}

function pedirApi(ruta, { token, metodo = 'GET', cuerpo, cookies } = {}) {
  return pedir(`${url}${ruta}`, {
    metodo,
    cuerpo,
    cookies,
    cabeceras: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

function guardarTest(token, extra = {}) {
  return pedirApi('/api/tests', {
    token,
    metodo: 'POST',
    cuerpo: {
      wpm: 90,
      precision: 96,
      consistencia: 84,
      modo: 'tiempo',
      duracion: 30,
      caracteres: 140,
      errores: 3,
      ...extra,
    },
  })
}

function buscarEnRanking(cuerpo, usuarioId) {
  return cuerpo.data.ranking.find((fila) => fila.usuario.id === usuarioId)
}

describe('panel de administración', () => {
  after(async () => {
    // Las claves foráneas de la auditoría usan SET NULL, pero si borramos las
    // cuentas primero perderíamos la forma de identificar estas filas. Por eso
    // se limpia la auditoría antes.
    if (creados.length > 0) {
      const marcadores = creados.map(() => '?').join(', ')
      await ejecutar(
        `DELETE FROM admin_auditoria
         WHERE admin_id IN (${marcadores}) OR objetivo_user_id IN (${marcadores})`,
        [...creados, ...creados],
      )
    }

    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('sin sesión devuelve 401', async () => {
    const { estado, cuerpo } = await pedirApi('/api/admin/resumen')

    assert.equal(estado, 401)
    assert.equal(cuerpo.error.codigo, 'NO_AUTORIZADO')
  })

  it('una cuenta normal recibe 403', async () => {
    const { token } = await crearSesion()

    const { estado, cuerpo } = await pedirApi('/api/admin/resumen', { token })

    assert.equal(estado, 403)
    assert.equal(cuerpo.error.codigo, 'PROHIBIDO')
  })

  it('el resumen devuelve los totales del panel', async () => {
    const { token } = await crearAdmin()

    const { estado, cuerpo } = await pedirApi('/api/admin/resumen', { token })

    assert.equal(estado, 200)
    assert.ok(cuerpo.data.usuarios.total >= 1)
    assert.ok(cuerpo.data.usuarios.administradores >= 1)
    assert.equal(typeof cuerpo.data.usuarios.bloqueados, 'number')
    assert.equal(typeof cuerpo.data.tests.total, 'number')
    assert.equal(typeof cuerpo.data.lecciones.completadas, 'number')
    assert.ok(Array.isArray(cuerpo.data.auditoria))
  })

  it('lista y busca usuarios sin filtrar datos internos', async () => {
    const admin = await crearAdmin()
    const normal = await crearSesion()

    const { estado, cuerpo } = await pedirApi(
      `/api/admin/usuarios?buscar=${encodeURIComponent(normal.datos.username)}&limite=100`,
      { token: admin.token },
    )

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.usuarios.length, 1)

    const fila = cuerpo.data.usuarios[0]
    assert.equal(fila.id, normal.usuario.id)
    assert.equal(fila.email, normal.datos.email)
    assert.equal(fila.rol, 'usuario')
    assert.equal(fila.bloqueado, false)
    assert.equal(fila.totalTests, 0)
    assert.equal(fila.mejorWpm, 0)
    assert.equal('password_hash' in fila, false)
    assert.equal(cuerpo.data.paginacion.total >= 1, true)
  })

  it('crea cuentas de usuario y de administrador desde el panel', async () => {
    const admin = await crearAdmin()

    const datosUsuario = datosNuevos()
    const creadoUsuario = await pedirApi('/api/admin/usuarios', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: { ...datosUsuario, rol: 'usuario' },
    })

    assert.equal(creadoUsuario.estado, 201)
    assert.equal(creadoUsuario.cuerpo.data.usuario.rol, 'usuario')
    assert.equal(creadoUsuario.cuerpo.data.usuario.bloqueado, false)
    assert.equal('password_hash' in creadoUsuario.cuerpo.data.usuario, false)
    creados.push(creadoUsuario.cuerpo.data.usuario.id)

    const fila = await consultarUno('SELECT password_hash FROM usuarios WHERE id = ?', [
      creadoUsuario.cuerpo.data.usuario.id,
    ])
    assert.notEqual(fila.password_hash, datosUsuario.password)
    assert.match(fila.password_hash, /^\$2[aby]\$12\$/)

    const loginUsuario = await pedir(`${url}/api/auth/login`, {
      metodo: 'POST',
      cuerpo: { email: datosUsuario.email, password: datosUsuario.password },
    })
    assert.equal(loginUsuario.estado, 200)
    assert.equal(loginUsuario.cuerpo.data.usuario.rol, 'usuario')

    const datosAdmin = datosNuevos()
    const creadoAdmin = await pedirApi('/api/admin/usuarios', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: { ...datosAdmin, rol: 'admin' },
    })

    assert.equal(creadoAdmin.estado, 201)
    assert.equal(creadoAdmin.cuerpo.data.usuario.rol, 'admin')
    creados.push(creadoAdmin.cuerpo.data.usuario.id)

    const loginAdmin = await pedir(`${url}/api/auth/login`, {
      metodo: 'POST',
      cuerpo: { email: datosAdmin.email, password: datosAdmin.password },
    })
    assert.equal(loginAdmin.estado, 200)

    const resumen = await pedirApi('/api/admin/resumen', {
      token: loginAdmin.cuerpo.data.accessToken,
    })
    assert.equal(resumen.estado, 200)

    const { cuerpo: auditoria } = await pedirApi('/api/admin/auditoria?limite=100', {
      token: admin.token,
    })
    const entradas = auditoria.data.auditoria.filter(
      (accion) =>
        accion.accion === 'usuario.creado' &&
        [creadoUsuario.cuerpo.data.usuario.id, creadoAdmin.cuerpo.data.usuario.id].includes(
          accion.objetivo?.id,
        ),
    )

    assert.equal(entradas.length, 2)
    assert.ok(entradas.every((entrada) => entrada.admin.id === admin.usuario.id))
    assert.deepEqual(
      entradas.map((entrada) => entrada.detalles.rolCreado).sort(),
      ['admin', 'usuario'],
    )

    const emailDuplicado = await pedirApi('/api/admin/usuarios', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: { ...datosNuevos(), email: datosUsuario.email, rol: 'usuario' },
    })
    assert.equal(emailDuplicado.estado, 409)

    const usuarioDuplicado = await pedirApi('/api/admin/usuarios', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: { ...datosNuevos(), username: datosUsuario.username, rol: 'usuario' },
    })
    assert.equal(usuarioDuplicado.estado, 409)
  })

  it('filtra por rol y por estado', async () => {
    const admin = await crearAdmin()
    const normal = await crearSesion()
    const bloqueado = await crearSesion()

    await pedirApi(`/api/admin/usuarios/${bloqueado.usuario.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { bloqueado: true },
    })

    const porRol = await pedirApi('/api/admin/usuarios?rol=admin&limite=100', {
      token: admin.token,
    })
    assert.ok(porRol.cuerpo.data.usuarios.some((fila) => fila.id === admin.usuario.id))
    assert.equal(
      porRol.cuerpo.data.usuarios.some((fila) => fila.id === normal.usuario.id),
      false,
    )

    const porEstado = await pedirApi(
      `/api/admin/usuarios?estado=bloqueados&buscar=${encodeURIComponent(bloqueado.datos.username)}`,
      { token: admin.token },
    )
    assert.equal(porEstado.cuerpo.data.usuarios.length, 1)
    assert.equal(porEstado.cuerpo.data.usuarios[0].bloqueado, true)

    const activos = await pedirApi(
      `/api/admin/usuarios?estado=activos&buscar=${encodeURIComponent(bloqueado.datos.username)}`,
      { token: admin.token },
    )
    assert.equal(activos.cuerpo.data.usuarios.length, 0)
  })

  it('devuelve la ficha del usuario con su actividad', async () => {
    const admin = await crearAdmin()
    const normal = await crearSesion()
    await guardarTest(normal.token, { wpm: 77 })

    const { estado, cuerpo } = await pedirApi(
      `/api/admin/usuarios/${normal.usuario.id}`,
      { token: admin.token },
    )

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.usuario.id, normal.usuario.id)
    assert.equal(cuerpo.data.usuario.rol, 'usuario')
    assert.equal(cuerpo.data.usuario.bloqueado, false)
    assert.equal(cuerpo.data.resumen.totalTests, 1)
    assert.equal(cuerpo.data.resumen.mejorWpm, 77)
    assert.equal(cuerpo.data.ultimosTests.length, 1)
    assert.equal(cuerpo.data.ultimosTests[0].wpm, 77)
    assert.ok(cuerpo.data.sesionesActivas >= 1)
  })

  it('muestra las lecciones completadas y el mapa de teclas del usuario', async () => {
    const admin = await crearAdmin()
    const normal = await crearSesion()

    const { cuerpo: listado } = await pedirApi('/api/lecciones')
    const leccion = listado.data.lecciones[0]

    const completada = await pedirApi(`/api/lecciones/${leccion.id}/completar`, {
      token: normal.token,
      metodo: 'POST',
      cuerpo: {
        wpm: 120,
        precision: 100,
        teclas: [
          { tecla: 'a', pulsaciones: 10, errores: 2, tiempoMs: 1500, muestrasTiempo: 9 },
          { tecla: 'ñ', pulsaciones: 4, errores: 0, tiempoMs: 600, muestrasTiempo: 4 },
        ],
      },
    })
    assert.equal(completada.estado, 200)

    const { estado, cuerpo } = await pedirApi(
      `/api/admin/usuarios/${normal.usuario.id}`,
      { token: admin.token },
    )

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.resumen.leccionesCompletadas, 1)
    assert.equal(cuerpo.data.resumen.leccionesSuperadas, 1)
    assert.ok(cuerpo.data.resumen.totalLecciones >= 1)
    assert.equal(cuerpo.data.leccionesCompletadas.length, 1)

    const fila = cuerpo.data.leccionesCompletadas[0]
    assert.equal(fila.id, leccion.id)
    assert.equal(fila.titulo, leccion.titulo)
    assert.equal(fila.nivel, leccion.nivel)
    assert.equal(fila.activa, true)
    assert.equal(fila.superada, true)
    assert.equal(fila.estrellas, 3)
    assert.equal(typeof fila.completadaEl, 'string')

    assert.equal(cuerpo.data.teclado.resumen.pulsaciones, 14)
    assert.equal(cuerpo.data.teclado.resumen.errores, 2)
    assert.deepEqual(
      cuerpo.data.teclado.teclas.map((tecla) => tecla.tecla).sort(),
      ['a', 'ñ'],
    )
  })

  it('un usuario inexistente da 404 y un id inválido da 400', async () => {
    const { token } = await crearAdmin()

    const inexistente = await pedirApi('/api/admin/usuarios/999999999', { token })
    assert.equal(inexistente.estado, 404)
    assert.equal(inexistente.cuerpo.error.codigo, 'NO_ENCONTRADO')

    const invalido = await pedirApi('/api/admin/usuarios/abc', { token })
    assert.equal(invalido.estado, 400)
    assert.equal(invalido.cuerpo.error.codigo, 'VALIDACION')
  })

  it('cambia el rol y deja rastro en la auditoría', async () => {
    const admin = await crearAdmin()
    const normal = await crearSesion()

    const { estado, cuerpo } = await pedirApi(
      `/api/admin/usuarios/${normal.usuario.id}`,
      {
        token: admin.token,
        metodo: 'PATCH',
        cuerpo: { rol: 'admin' },
      },
    )

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.usuario.rol, 'admin')

    const fila = await consultarUno('SELECT rol FROM usuarios WHERE id = ?', [
      normal.usuario.id,
    ])
    assert.equal(fila.rol, 'admin')

    // Y el camino inverso: con otro admin activo (quien hace la petición), la
    // degradación es válida y el guard de «último admin» deja pasar.
    const vuelta = await pedirApi(`/api/admin/usuarios/${normal.usuario.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { rol: 'usuario' },
    })
    assert.equal(vuelta.estado, 200)
    assert.equal(vuelta.cuerpo.data.usuario.rol, 'usuario')

    const { cuerpo: auditoria } = await pedirApi('/api/admin/auditoria?limite=100', {
      token: admin.token,
    })
    const entrada = auditoria.data.auditoria.find(
      (accion) =>
        accion.accion === 'usuario.actualizado' &&
        accion.objetivo?.id === normal.usuario.id &&
        accion.detalles.rolNuevo === 'admin',
    )

    assert.ok(entrada)
    assert.equal(entrada.admin.id, admin.usuario.id)
    assert.equal(entrada.detalles.rolNuevo, 'admin')
  })

  it('bloquear saca del ranking, impide login y revoca el refresh', async () => {
    const admin = await crearAdmin()
    const normal = await crearSesion()
    await guardarTest(normal.token, { wpm: 390 })

    const antes = await pedirApi('/api/ranking?limite=100')
    assert.ok(buscarEnRanking(antes.cuerpo, normal.usuario.id))

    const bloqueo = await pedirApi(`/api/admin/usuarios/${normal.usuario.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { bloqueado: true },
    })
    assert.equal(bloqueo.estado, 200)
    assert.equal(bloqueo.cuerpo.data.usuario.bloqueado, true)

    const login = await pedir(`${url}/api/auth/login`, {
      metodo: 'POST',
      cuerpo: { email: normal.datos.email, password: normal.datos.password },
    })
    assert.equal(login.estado, 403)
    assert.equal(login.cuerpo.error.codigo, 'CUENTA_BLOQUEADA')

    const perfil = await pedirApi('/api/perfil?desfase=0', { token: normal.token })
    assert.equal(perfil.estado, 401)

    assert.ok(normal.refreshCookie)
    const refresco = await pedir(`${url}/api/auth/refresh`, {
      metodo: 'POST',
      cookies: normal.refreshCookie,
    })
    assert.equal(refresco.estado, 401)

    const despues = await pedirApi('/api/ranking?limite=100')
    assert.equal(buscarEnRanking(despues.cuerpo, normal.usuario.id), undefined)

    const desbloqueo = await pedirApi(`/api/admin/usuarios/${normal.usuario.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { bloqueado: false },
    })
    assert.equal(desbloqueo.estado, 200)
    assert.equal(desbloqueo.cuerpo.data.usuario.bloqueado, false)

    const loginDeNuevo = await pedir(`${url}/api/auth/login`, {
      metodo: 'POST',
      cuerpo: { email: normal.datos.email, password: normal.datos.password },
    })
    assert.equal(loginDeNuevo.estado, 200)
  })

  it('revocar sesiones invalida el refresh y se registra', async () => {
    const admin = await crearAdmin()
    const normal = await crearSesion()

    assert.ok(normal.refreshCookie)

    const { estado, cuerpo } = await pedirApi(
      `/api/admin/usuarios/${normal.usuario.id}/revocar-sesiones`,
      { token: admin.token, metodo: 'POST' },
    )

    assert.equal(estado, 200)
    assert.ok(cuerpo.data.sesionesRevocadas >= 1)

    const refresco = await pedir(`${url}/api/auth/refresh`, {
      metodo: 'POST',
      cookies: normal.refreshCookie,
    })
    assert.equal(refresco.estado, 401)

    const ficha = await pedirApi(`/api/admin/usuarios/${normal.usuario.id}`, {
      token: admin.token,
    })
    assert.equal(ficha.cuerpo.data.sesionesActivas, 0)

    const { cuerpo: auditoria } = await pedirApi('/api/admin/auditoria?limite=100', {
      token: admin.token,
    })
    assert.ok(
      auditoria.data.auditoria.some(
        (accion) =>
          accion.accion === 'usuario.sesiones_revocadas' &&
          accion.objetivo?.id === normal.usuario.id,
      ),
    )
  })

  it('un administrador no puede cambiarse el rol ni bloquearse', async () => {
    const admin = await crearAdmin()

    const rol = await pedirApi(`/api/admin/usuarios/${admin.usuario.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { rol: 'usuario' },
    })
    assert.equal(rol.estado, 403)
    assert.equal(rol.cuerpo.error.codigo, 'PROHIBIDO')

    const bloqueo = await pedirApi(`/api/admin/usuarios/${admin.usuario.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { bloqueado: true },
    })
    assert.equal(bloqueo.estado, 403)
  })

  it('protege al último administrador activo', () => {
    // La regla se prueba aparte del SQL para no depender de cuántas cuentas
    // reales sean administradoras en la base de desarrollo.
    assert.throws(
      () =>
        evaluarRetiradaAdmin({
          rol: 'admin',
          bloqueado: false,
          cambios: { rol: 'usuario' },
          otrosAdminsActivos: 0,
        }),
      (error) => error.estado === 409 && error.codigo === 'CONFLICTO',
    )

    assert.throws(
      () =>
        evaluarRetiradaAdmin({
          rol: 'admin',
          bloqueado: false,
          cambios: { bloqueado: true },
          otrosAdminsActivos: 0,
        }),
      (error) => error.estado === 409,
    )

    assert.doesNotThrow(() =>
      evaluarRetiradaAdmin({
        rol: 'admin',
        bloqueado: false,
        cambios: { rol: 'usuario' },
        otrosAdminsActivos: 1,
      }),
    )

    // Una cuenta que no era admin activo no consume la última plaza.
    assert.doesNotThrow(() =>
      evaluarRetiradaAdmin({
        rol: 'usuario',
        bloqueado: false,
        cambios: { bloqueado: true },
        otrosAdminsActivos: 0,
      }),
    )
  })

  it('valida los cuerpos y las consultas', async () => {
    const admin = await crearAdmin()
    const normal = await crearSesion()

    const vacio = await pedirApi(`/api/admin/usuarios/${normal.usuario.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: {},
    })
    assert.equal(vacio.estado, 400)

    const rolMalo = await pedirApi(`/api/admin/usuarios/${normal.usuario.id}`, {
      token: admin.token,
      metodo: 'PATCH',
      cuerpo: { rol: 'superadmin' },
    })
    assert.equal(rolMalo.estado, 400)

    const rolCreacionMalo = await pedirApi('/api/admin/usuarios', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: { ...datosNuevos(), rol: 'superadmin' },
    })
    assert.equal(rolCreacionMalo.estado, 400)

    const sinPassword = await pedirApi('/api/admin/usuarios', {
      token: admin.token,
      metodo: 'POST',
      cuerpo: { email: `sin-password-${randomUUID()}@${DOMINIO}`, username: 'sin_password' },
    })
    assert.equal(sinPassword.estado, 400)

    const limiteMalo = await pedirApi('/api/admin/usuarios?limite=1000', {
      token: admin.token,
    })
    assert.equal(limiteMalo.estado, 400)

    const paginaMala = await pedirApi('/api/admin/auditoria?pagina=0', {
      token: admin.token,
    })
    assert.equal(paginaMala.estado, 400)
  })
})
