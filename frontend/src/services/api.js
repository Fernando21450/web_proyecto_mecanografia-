import axios from 'axios'

/**
 * Instancia de axios compartida por toda la aplicación.
 *
 * baseURL es relativo a propósito: en desarrollo lo resuelve el proxy de Vite
 * (ver vite.config.js) y el mismo build funciona bajo cualquier dominio en
 * producción, sin recompilar ni cambiar URLs.
 *
 * `withCredentials` deja viajar la cookie del refresh cuando el frontend y la
 * API no comparten origen. En desarrollo comparten origen por el proxy, así que
 * la cookie va igual.
 */
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * El access token vive aquí, en memoria: nunca en localStorage.
 *
 * Un script inyectado no puede leer una variable de módulo como sí leería
 * `localStorage`. El precio es que al recargar se pierde, y por eso el store
 * pide uno nuevo con la cookie del refresh la primera vez que se navega.
 */
let tokenAcceso = null

/** Callback que se dispara cuando la sesión deja de ser válida. */
let alPerderSesion = () => {}

export function guardarTokenAcceso(token) {
  tokenAcceso = token
}

export function limpiarTokenAcceso() {
  tokenAcceso = null
}

/** Registra qué hacer cuando el refresh falla (normalmente, vaciar el store). */
export function alPerderLaSesion(callback) {
  alPerderSesion = callback
}

api.interceptors.request.use((config) => {
  if (tokenAcceso) {
    config.headers.Authorization = `Bearer ${tokenAcceso}`
  }

  return config
})

/**
 * Rutas cuyo 401 no tiene sentido reintentar.
 *
 * Un 401 en el login son credenciales mal, no una sesión caducada; en el
 * registro, un problema de datos. Y reintentar la propia llamada de refresh
 * provocaría un bucle.
 */
function esRutaDeSesion(url = '') {
  return ['/auth/login', '/auth/registro', '/auth/refresh'].some((ruta) => url.includes(ruta))
}

let refrescoEnVuelo = null

/**
 * Renueva la sesión pidiendo un access token nuevo con la cookie del refresh.
 *
 * Single-flight: si cinco peticiones reciben 401 a la vez, solo se manda un
 * refresh y todas esperan al mismo resultado. Sin esto, la rotación del token
 * haría que las cinco se pisaran y la detección de reutilización cerraría la
 * sesión por error.
 *
 * @returns {Promise<{ usuario: object, accessToken: string }>}
 */
export function renovarSesion() {
  if (!refrescoEnVuelo) {
    refrescoEnVuelo = api
      .post('/auth/refresh')
      .then((respuesta) => respuesta.data.data)
      .finally(() => {
        refrescoEnVuelo = null
      })
  }

  return refrescoEnVuelo
}

api.interceptors.response.use(
  (respuesta) => respuesta,
  async (error) => {
    const original = error.config
    const esNoAutorizado = error.response?.status === 401

    // Reintentamos una sola vez: si el refresh no arregla el 401, se propaga.
    if (esNoAutorizado && original && !original._reintentado && !esRutaDeSesion(original.url)) {
      original._reintentado = true

      try {
        const datos = await renovarSesion()
        guardarTokenAcceso(datos.accessToken)
        return api(original)
      } catch {
        limpiarTokenAcceso()
        alPerderSesion()
      }
    }

    return Promise.reject(error)
  },
)

export default api
