import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import { COOKIE_REFRESH } from '../src/utils/cookies.js'
import { extraerCookie, levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Los endpoints de autenticación, contra la base de datos de verdad.
 *
 * Los usuarios que se crean llevan un dominio propio para poder borrarlos en
 * bloque al terminar. El `ON DELETE CASCADE` se lleva sus refresh_tokens.
 */
const DOMINIO = 'prueba-auth.test'

const { url } = await levantarServidor()

/** Datos de registro únicos en cada llamada. */
function datosNuevos(extra = {}) {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `usuario_${id}`,
    password: 'contrasena-segura-123',
    ...extra,
  }
}

/** Registra una cuenta y devuelve la respuesta completa. */
function registrar(cuerpo) {
  return pedir(`${url}/api/auth/registro`, { metodo: 'POST', cuerpo: cuerpo ?? datosNuevos() })
}

/** Inicia sesión y devuelve la respuesta completa. */
function login(cuerpo) {
  return pedir(`${url}/api/auth/login`, { metodo: 'POST', cuerpo })
}

describe('autenticación', () => {
  // El hook va dentro del describe a propósito: los `after` de una suite corren
  // antes que los de nivel superior, y el servidor (y el pool) los cierra el
  // hook de `levantarServidor`. Si limpiáramos después, el pool ya estaría
  // cerrado y el DELETE fallaría.
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  describe('POST /api/auth/registro', () => {
    it('crea la cuenta y deja la sesión iniciada', async () => {
      const datos = datosNuevos()
      const { estado, cuerpo, setCookies } = await registrar(datos)

      assert.equal(estado, 201)
      assert.equal(cuerpo.ok, true)
      assert.equal(cuerpo.data.usuario.email, datos.email)
      assert.equal(cuerpo.data.usuario.username, datos.username)
      assert.equal(typeof cuerpo.data.accessToken, 'string')
      assert.ok(cuerpo.data.accessToken.length > 0)

      // Nunca se filtra el hash de la contraseña.
      assert.equal('password_hash' in cuerpo.data.usuario, false)

      // Y la cookie del refresh viene puesta.
      assert.ok(extraerCookie(setCookies, COOKIE_REFRESH))
    })

    it('la cookie del refresh es httpOnly, SameSite=Strict y de camino acotado', async () => {
      const { setCookies } = await registrar()
      const cruda = setCookies.find((c) => c.startsWith(`${COOKIE_REFRESH}=`))

      assert.match(cruda, /HttpOnly/i)
      assert.match(cruda, /SameSite=Strict/i)
      assert.match(cruda, /Path=\/api\/auth/i)
    })

    it('normaliza el email a minúsculas', async () => {
      const datos = datosNuevos()
      const conMayusculas = { ...datos, email: datos.email.toUpperCase() }

      const { cuerpo } = await registrar(conMayusculas)

      assert.equal(cuerpo.data.usuario.email, datos.email.toLowerCase())
    })

    it('un email repetido da 409, aunque cambie de mayúsculas', async () => {
      const datos = datosNuevos()
      await registrar(datos)

      const { estado, cuerpo } = await registrar({ ...datosNuevos(), email: datos.email.toUpperCase() })

      assert.equal(estado, 409)
      assert.equal(cuerpo.error.codigo, 'CONFLICTO')
    })

    it('un nombre de usuario repetido da 409', async () => {
      const datos = datosNuevos()
      await registrar(datos)

      const { estado, cuerpo } = await registrar({ ...datosNuevos(), username: datos.username })

      assert.equal(estado, 409)
      assert.equal(cuerpo.error.codigo, 'CONFLICTO')
    })

    it('un email inválido da 400 con el campo señalado', async () => {
      const { estado, cuerpo } = await registrar({ ...datosNuevos(), email: 'no-es-un-email' })

      assert.equal(estado, 400)
      assert.equal(cuerpo.error.codigo, 'VALIDACION')
      assert.ok(Array.isArray(cuerpo.error.detalles))
      assert.equal(cuerpo.error.detalles[0].campo, 'email')
    })

    it('una contraseña corta da 400', async () => {
      const { estado, cuerpo } = await registrar({ ...datosNuevos(), password: 'corta' })

      assert.equal(estado, 400)
      assert.equal(cuerpo.error.codigo, 'VALIDACION')
    })

    it('un nombre de usuario con caracteres raros da 400', async () => {
      const { estado } = await registrar({ ...datosNuevos(), username: 'con espacios' })

      assert.equal(estado, 400)
    })

    it('no deja que el cliente se asigne un rol', async () => {
      const { estado, cuerpo } = await registrar({ ...datosNuevos(), rol: 'admin' })

      assert.equal(estado, 201)
      // Zod descarta el campo y la base aplica su valor por defecto.
      assert.equal(cuerpo.data.usuario.rol, 'usuario')
    })
  })

  describe('POST /api/auth/login', () => {
    it('con las credenciales correctas devuelve la sesión', async () => {
      const datos = datosNuevos()
      await registrar(datos)

      const { estado, cuerpo, setCookies } = await login({
        email: datos.email,
        password: datos.password,
      })

      assert.equal(estado, 200)
      assert.equal(cuerpo.data.usuario.email, datos.email)
      assert.equal(typeof cuerpo.data.accessToken, 'string')
      assert.ok(extraerCookie(setCookies, COOKIE_REFRESH))
    })

    it('acepta el email con otras mayúsculas', async () => {
      const datos = datosNuevos()
      await registrar(datos)

      const { estado } = await login({
        email: datos.email.toUpperCase(),
        password: datos.password,
      })

      assert.equal(estado, 200)
    })

    it('con la contraseña mal da 401', async () => {
      const datos = datosNuevos()
      await registrar(datos)

      const { estado, cuerpo } = await login({ email: datos.email, password: 'equivocada-123' })

      assert.equal(estado, 401)
      assert.equal(cuerpo.error.codigo, 'NO_AUTORIZADO')
    })

    it('un email que no existe da el mismo mensaje que una contraseña mal', async () => {
      const datos = datosNuevos()
      await registrar(datos)

      const inexistente = await login({ email: `nadie@${DOMINIO}`, password: 'lo-que-sea-123' })
      const malPassword = await login({ email: datos.email, password: 'equivocada-123' })

      assert.equal(inexistente.estado, 401)
      // Mismo texto: no se puede deducir qué emails están registrados.
      assert.equal(inexistente.cuerpo.error.mensaje, malPassword.cuerpo.error.mensaje)
    })

    it('sin contraseña da 400 por validación', async () => {
      const { estado, cuerpo } = await login({ email: `nadie@${DOMINIO}` })

      assert.equal(estado, 400)
      assert.equal(cuerpo.error.codigo, 'VALIDACION')
    })
  })

  describe('PUT /api/auth/password', () => {
    it('exige sesión', async () => {
      const { estado } = await pedir(`${url}/api/auth/password`, {
        metodo: 'PUT',
        cuerpo: {
          passwordActual: 'contrasena-segura-123',
          passwordNueva: 'otra-contrasena-456',
        },
      })

      assert.equal(estado, 401)
    })

    it('cambia la contraseña, cierra las demás sesiones y renueva esta', async () => {
      const datos = datosNuevos()
      const registro = await registrar(datos)
      const token = registro.cuerpo.data.accessToken
      const cookieVieja = extraerCookie(registro.setCookies, COOKIE_REFRESH)

      const cambio = await pedir(`${url}/api/auth/password`, {
        metodo: 'PUT',
        cabeceras: { Authorization: `Bearer ${token}` },
        cuerpo: {
          passwordActual: datos.password,
          passwordNueva: 'contrasena-nueva-456',
        },
      })

      assert.equal(cambio.estado, 200)
      assert.equal(cambio.cuerpo.data.usuario.email, datos.email)
      assert.equal(typeof cambio.cuerpo.data.accessToken, 'string')
      assert.ok(extraerCookie(cambio.setCookies, COOKIE_REFRESH))

      // La contraseña anterior ya no sirve y la nueva sí.
      const conLaVieja = await login({ email: datos.email, password: datos.password })
      const conLaNueva = await login({
        email: datos.email,
        password: 'contrasena-nueva-456',
      })
      assert.equal(conLaVieja.estado, 401)
      assert.equal(conLaNueva.estado, 200)

      // El refresh emitido antes del cambio queda revocado.
      const refrescoViejo = await pedir(`${url}/api/auth/refresh`, {
        metodo: 'POST',
        cookies: cookieVieja,
      })
      assert.equal(refrescoViejo.estado, 401)
    })

    it('rechaza la contraseña actual incorrecta', async () => {
      const datos = datosNuevos()
      const { cuerpo } = await registrar(datos)

      const { estado, cuerpo: error } = await pedir(`${url}/api/auth/password`, {
        metodo: 'PUT',
        cabeceras: { Authorization: `Bearer ${cuerpo.data.accessToken}` },
        cuerpo: {
          passwordActual: 'no-es-la-buena',
          passwordNueva: 'contrasena-nueva-456',
        },
      })

      assert.equal(estado, 400)
      assert.equal(error.error.codigo, 'VALIDACION')
    })

    it('valida que la nueva sea larga y distinta', async () => {
      const datos = datosNuevos()
      const { cuerpo } = await registrar(datos)
      const cabeceras = { Authorization: `Bearer ${cuerpo.data.accessToken}` }

      const corta = await pedir(`${url}/api/auth/password`, {
        metodo: 'PUT',
        cabeceras,
        cuerpo: { passwordActual: datos.password, passwordNueva: 'corta' },
      })
      const igual = await pedir(`${url}/api/auth/password`, {
        metodo: 'PUT',
        cabeceras,
        cuerpo: { passwordActual: datos.password, passwordNueva: datos.password },
      })

      assert.equal(corta.estado, 400)
      assert.equal(igual.estado, 400)
    })
  })

  describe('GET /api/auth/yo', () => {
    it('con el access token devuelve el usuario', async () => {
      const datos = datosNuevos()
      const { cuerpo: registro } = await registrar(datos)

      const { estado, cuerpo } = await pedir(`${url}/api/auth/yo`, {
        cabeceras: { Authorization: `Bearer ${registro.data.accessToken}` },
      })

      assert.equal(estado, 200)
      assert.equal(cuerpo.data.usuario.email, datos.email)
      assert.equal('password_hash' in cuerpo.data.usuario, false)
    })

    it('sin token da 401', async () => {
      const { estado } = await pedir(`${url}/api/auth/yo`)

      assert.equal(estado, 401)
    })
  })

  describe('POST /api/auth/refresh', () => {
    it('rota el token y devuelve una sesión nueva', async () => {
      const { setCookies } = await registrar()
      const cookieVieja = extraerCookie(setCookies, COOKIE_REFRESH)

      const { estado, cuerpo, setCookies: nuevas } = await pedir(`${url}/api/auth/refresh`, {
        metodo: 'POST',
        cookies: cookieVieja,
      })

      const cookieNueva = extraerCookie(nuevas, COOKIE_REFRESH)

      assert.equal(estado, 200)
      assert.equal(typeof cuerpo.data.accessToken, 'string')
      assert.ok(cookieNueva)
      assert.notEqual(cookieNueva, cookieVieja)
    })

    it('sin cookie da 401', async () => {
      const { estado } = await pedir(`${url}/api/auth/refresh`, { metodo: 'POST' })

      assert.equal(estado, 401)
    })

    it('un token ya rotado se detecta como reutilización y cierra todas las sesiones', async () => {
      const { setCookies } = await registrar()
      const cookieA = extraerCookie(setCookies, COOKIE_REFRESH)

      // Primer refresh: A se revoca y nace B.
      const primera = await pedir(`${url}/api/auth/refresh`, { metodo: 'POST', cookies: cookieA })
      const cookieB = extraerCookie(primera.setCookies, COOKIE_REFRESH)
      assert.equal(primera.estado, 200)

      // Alguien reutiliza A, que ya se había usado: robo.
      const reuso = await pedir(`${url}/api/auth/refresh`, { metodo: 'POST', cookies: cookieA })
      assert.equal(reuso.estado, 401)

      // Y B, que era legítimo, también queda revocado.
      const despues = await pedir(`${url}/api/auth/refresh`, { metodo: 'POST', cookies: cookieB })
      assert.equal(despues.estado, 401)
    })
  })

  describe('POST /api/auth/logout', () => {
    it('cierra la sesión y el refresh deja de valer', async () => {
      const { setCookies } = await registrar()
      const cookie = extraerCookie(setCookies, COOKIE_REFRESH)

      const salida = await pedir(`${url}/api/auth/logout`, { metodo: 'POST', cookies: cookie })
      assert.equal(salida.estado, 204)

      const intento = await pedir(`${url}/api/auth/refresh`, { metodo: 'POST', cookies: cookie })
      assert.equal(intento.estado, 401)
    })

    it('sin sesión tampoco falla', async () => {
      const { estado } = await pedir(`${url}/api/auth/logout`, { metodo: 'POST' })

      assert.equal(estado, 204)
    })
  })
})
