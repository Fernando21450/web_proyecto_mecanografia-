import { defineStore } from 'pinia'
import { ref } from 'vue'

import api from '@/services/api'
import { mensajeDeError } from '@/utils/errores'

/**
 * Estado del panel de administración.
 *
 * El resumen, el listado y la ficha se guardan por separado para que recargar
 * una pantalla no borre las otras. Las peticiones llevan un contador: si se
 * lanzan dos búsquedas seguidas, la respuesta lenta de la primera no pisa a la
 * segunda.
 */
export const useAdminStore = defineStore('admin', () => {
  const resumen = ref(null)
  const cargandoResumen = ref(false)
  const errorResumen = ref('')

  const usuarios = ref([])
  const paginacion = ref({ total: 0, pagina: 1, limite: 25, paginas: 1 })
  const cargandoUsuarios = ref(false)
  const errorUsuarios = ref('')

  const usuario = ref(null)
  const resumenUsuario = ref(null)
  const sesionesActivas = ref(0)
  const ultimosTests = ref([])
  const leccionesCompletadas = ref([])
  const teclado = ref(null)
  const cargandoUsuario = ref(false)
  const errorUsuario = ref('')

  const guardando = ref(false)
  const errorAccion = ref('')
  const mensajeAccion = ref('')

  let peticionUsuarios = 0
  let peticionUsuario = 0

  /** Carga las tarjetas y las últimas acciones del panel. */
  async function cargarResumen() {
    cargandoResumen.value = true
    errorResumen.value = ''

    try {
      const { data } = await api.get('/admin/resumen')
      resumen.value = data.data
    } catch (fallo) {
      errorResumen.value = mensajeDeError(fallo)
    } finally {
      cargandoResumen.value = false
    }
  }

  /**
   * @param {{ buscar?: string, rol?: string, estado?: string, pagina?: number, limite?: number }} filtros
   */
  async function cargarUsuarios({
    buscar = '',
    rol = 'todos',
    estado = 'todos',
    pagina = 1,
    limite = 25,
  } = {}) {
    const peticion = ++peticionUsuarios
    cargandoUsuarios.value = true
    errorUsuarios.value = ''

    try {
      const { data } = await api.get('/admin/usuarios', {
        params: { buscar, rol, estado, pagina, limite },
      })

      if (peticion !== peticionUsuarios) return

      usuarios.value = data.data.usuarios
      paginacion.value = data.data.paginacion
    } catch (fallo) {
      if (peticion === peticionUsuarios) {
        errorUsuarios.value = mensajeDeError(fallo)
      }
    } finally {
      if (peticion === peticionUsuarios) {
        cargandoUsuarios.value = false
      }
    }
  }

  /** @param {number} id */
  async function cargarUsuario(id) {
    const peticion = ++peticionUsuario
    cargandoUsuario.value = true
    errorUsuario.value = ''
    usuario.value = null
    resumenUsuario.value = null
    sesionesActivas.value = 0
    ultimosTests.value = []
    leccionesCompletadas.value = []
    teclado.value = null

    try {
      const { data } = await api.get(`/admin/usuarios/${id}`)

      if (peticion !== peticionUsuario) return

      usuario.value = data.data.usuario
      resumenUsuario.value = data.data.resumen
      sesionesActivas.value = data.data.sesionesActivas
      ultimosTests.value = data.data.ultimosTests ?? []
      leccionesCompletadas.value = data.data.leccionesCompletadas ?? []
      teclado.value = data.data.teclado ?? null
    } catch (fallo) {
      if (peticion === peticionUsuario) {
        errorUsuario.value = mensajeDeError(fallo)
      }
    } finally {
      if (peticion === peticionUsuario) {
        cargandoUsuario.value = false
      }
    }
  }

  /** Limpia el aviso de la última acción al entrar en una ficha. */
  function limpiarAccion() {
    errorAccion.value = ''
    mensajeAccion.value = ''
  }

  /**
   * Crea una cuenta desde el panel.
   *
   * @param {{ email: string, username: string, password: string, rol: string }} datos
   * @returns {Promise<object|null>} La cuenta creada, o null si hubo error.
   */
  async function crearUsuario(datos) {
    guardando.value = true
    errorAccion.value = ''
    mensajeAccion.value = ''

    try {
      const { data } = await api.post('/admin/usuarios', datos)
      mensajeAccion.value = 'Cuenta creada.'
      return data.data.usuario
    } catch (fallo) {
      errorAccion.value = mensajeDeError(fallo)
      return null
    } finally {
      guardando.value = false
    }
  }

  /**
   * Cambia el rol o el bloqueo de una cuenta.
   *
   * @param {number} id
   * @param {{ rol?: string, bloqueado?: boolean }} cambios
   * @returns {Promise<boolean>} true si el servidor aceptó el cambio.
   */
  async function actualizarUsuario(id, cambios) {
    guardando.value = true
    errorAccion.value = ''
    mensajeAccion.value = ''

    const eraAdmin = usuario.value?.id === id && usuario.value.rol === 'admin'

    try {
      const { data } = await api.patch(`/admin/usuarios/${id}`, cambios)
      const actualizado = data.data.usuario

      if (usuario.value?.id === id) {
        usuario.value = { ...usuario.value, ...actualizado }

        if (cambios.bloqueado === true || (eraAdmin && cambios.rol === 'usuario')) {
          sesionesActivas.value = 0
        }
      }

      usuarios.value = usuarios.value.map((fila) =>
        fila.id === actualizado.id ? { ...fila, ...actualizado } : fila,
      )

      mensajeAccion.value = 'Cambios guardados.'
      return true
    } catch (fallo) {
      errorAccion.value = mensajeDeError(fallo)
      return false
    } finally {
      guardando.value = false
    }
  }

  /**
   * Revoca todas las sesiones de una cuenta.
   *
   * @param {number} id
   * @returns {Promise<boolean>}
   */
  async function revocarSesiones(id) {
    guardando.value = true
    errorAccion.value = ''
    mensajeAccion.value = ''

    try {
      const { data } = await api.post(`/admin/usuarios/${id}/revocar-sesiones`)
      const cantidad = data.data.sesionesRevocadas

      if (usuario.value?.id === id) {
        sesionesActivas.value = 0
      }

      mensajeAccion.value =
        cantidad === 1 ? 'Se ha revocado 1 sesión.' : `Se han revocado ${cantidad} sesiones.`
      return true
    } catch (fallo) {
      errorAccion.value = mensajeDeError(fallo)
      return false
    } finally {
      guardando.value = false
    }
  }

  return {
    resumen,
    cargandoResumen,
    errorResumen,
    usuarios,
    paginacion,
    cargandoUsuarios,
    errorUsuarios,
    usuario,
    resumenUsuario,
    sesionesActivas,
    ultimosTests,
    leccionesCompletadas,
    teclado,
    cargandoUsuario,
    errorUsuario,
    guardando,
    errorAccion,
    mensajeAccion,
    cargarResumen,
    cargarUsuarios,
    cargarUsuario,
    limpiarAccion,
    crearUsuario,
    actualizarUsuario,
    revocarSesiones,
  }
})
