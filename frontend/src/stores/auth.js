import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import api, {
  alPerderLaSesion,
  guardarTokenAcceso,
  limpiarTokenAcceso,
  renovarSesion,
} from '@/services/api'

/**
 * Sesión del usuario.
 *
 * El access token no se guarda aquí como estado de Vue: vive en el módulo de
 * axios (`services/api.js`). Lo que este store mantiene es el usuario y si la
 * comprobación inicial ya se hizo.
 */
export const useAuthStore = defineStore('auth', () => {
  const usuario = ref(null)

  /**
   * `true` cuando ya se intentó restaurar la sesión al arrancar.
   *
   * Sin esta bandera, el guard del router pediría un refresh en cada navegación
   * y solo debe hacerse una vez, al cargar la aplicación.
   */
  const inicializado = ref(false)

  const autenticado = computed(() => usuario.value !== null)

  /**
   * El rol se lee de la base en cada petición protegida, pero el frontend
   * necesita saberlo para enseñar la entrada del panel y para el guard. Al
   * ascender o degradar a alguien, la siguiente carga de sesión lo refleja.
   */
  const esAdmin = computed(() => usuario.value?.rol === 'admin')

  /** Vuelca una sesión recién recibida del backend. */
  function aplicar(datos) {
    guardarTokenAcceso(datos.accessToken)
    usuario.value = datos.usuario
  }

  /** Olvida la sesión en el cliente. */
  function olvidar() {
    limpiarTokenAcceso()
    usuario.value = null
  }

  // Si el interceptor de axios descubre que la sesión caducó del todo, que el
  // estado lo refleje para que la cabecera deje de mostrar al usuario.
  alPerderLaSesion(olvidar)

  /**
   * Crea la cuenta y deja la sesión iniciada.
   * @param {{ email: string, username: string, password: string }} datos
   */
  async function registrar(datos) {
    const { data } = await api.post('/auth/registro', datos)
    aplicar(data.data)
    return data.data.usuario
  }

  /**
   * Inicia sesión.
   * @param {{ email: string, password: string }} datos
   */
  async function iniciarSesion(datos) {
    const { data } = await api.post('/auth/login', datos)
    aplicar(data.data)
    return data.data.usuario
  }

  /**
   * Cambia la contraseña y renueva la sesión local.
   *
   * El backend cierra las demás sesiones y devuelve un access token nuevo para
   * esta, así que hay que volcar la respuesta igual que en un login.
   *
   * @param {{ passwordActual: string, passwordNueva: string }} datos
   */
  async function cambiarContrasena(datos) {
    const { data } = await api.put('/auth/password', datos)
    aplicar(data.data)
    return data.data.usuario
  }

  /** Cierra la sesión en el servidor y en el cliente. */
  async function cerrarSesion() {
    try {
      await api.post('/auth/logout')
    } finally {
      // Aunque el servidor falle, en el cliente la sesión se olvida igual: no
      // tiene sentido dejar al usuario "dentro" de una sesión que ya no quiere.
      olvidar()
    }
  }

  /**
   * Restaura la sesión al arrancar o al recargar.
   *
   * El access token estaba en memoria y se ha perdido, pero la cookie del
   * refresh sigue ahí. Se pide un token nuevo; si no hay sesión, se sigue como
   * invitado sin lanzar error.
   */
  async function inicializar() {
    if (inicializado.value) {
      return
    }

    try {
      aplicar(await renovarSesion())
    } catch {
      olvidar()
    } finally {
      inicializado.value = true
    }
  }

  return {
    usuario,
    inicializado,
    autenticado,
    esAdmin,
    registrar,
    iniciarSesion,
    cambiarContrasena,
    cerrarSesion,
    inicializar,
  }
})
