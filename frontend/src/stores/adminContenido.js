import { defineStore } from 'pinia'
import { ref } from 'vue'

import api from '@/services/api'
import { mensajeDeError } from '@/utils/errores'

/**
 * Estado de la gestión de contenido del panel.
 *
 * El listado y las fichas se guardan por separado para que editar una lección
 * no borre la tabla de fragmentos. Las peticiones llevan un contador: si se
 * navega rápido entre dos fichas, la respuesta lenta de la anterior no pisa a
 * la que se está viendo.
 */
export const useAdminContenidoStore = defineStore('adminContenido', () => {
  const contenido = ref(null)
  const cargandoContenido = ref(false)
  const errorContenido = ref('')

  const leccion = ref(null)
  const cargandoLeccion = ref(false)
  const errorLeccion = ref('')

  const fragmento = ref(null)
  const cargandoFragmento = ref(false)
  const errorFragmento = ref('')

  const guardando = ref(false)
  const errorAccion = ref('')
  const mensajeAccion = ref('')

  let peticionContenido = 0
  let peticionLeccion = 0
  let peticionFragmento = 0

  /** Carga todas las lecciones y fragmentos, incluidos los retirados. */
  async function cargarContenido() {
    const peticion = ++peticionContenido
    cargandoContenido.value = true
    errorContenido.value = ''

    try {
      const { data } = await api.get('/admin/contenido')
      if (peticion !== peticionContenido) return
      contenido.value = data.data
    } catch (fallo) {
      if (peticion === peticionContenido) {
        errorContenido.value = mensajeDeError(fallo)
      }
    } finally {
      if (peticion === peticionContenido) {
        cargandoContenido.value = false
      }
    }
  }

  /** @param {number} id */
  async function cargarLeccion(id) {
    const peticion = ++peticionLeccion
    cargandoLeccion.value = true
    errorLeccion.value = ''
    leccion.value = null

    try {
      const { data } = await api.get(`/admin/contenido/lecciones/${id}`)
      if (peticion !== peticionLeccion) return
      leccion.value = data.data.leccion
    } catch (fallo) {
      if (peticion === peticionLeccion) {
        errorLeccion.value = mensajeDeError(fallo)
      }
    } finally {
      if (peticion === peticionLeccion) {
        cargandoLeccion.value = false
      }
    }
  }

  /** @param {number} id */
  async function cargarFragmento(id) {
    const peticion = ++peticionFragmento
    cargandoFragmento.value = true
    errorFragmento.value = ''
    fragmento.value = null

    try {
      const { data } = await api.get(`/admin/contenido/fragmentos/${id}`)
      if (peticion !== peticionFragmento) return
      fragmento.value = data.data.fragmento
    } catch (fallo) {
      if (peticion === peticionFragmento) {
        errorFragmento.value = mensajeDeError(fallo)
      }
    } finally {
      if (peticion === peticionFragmento) {
        cargandoFragmento.value = false
      }
    }
  }

  /** Limpia el aviso de la última acción al entrar en una pantalla. */
  function limpiarAccion() {
    errorAccion.value = ''
    mensajeAccion.value = ''
  }

  /**
   * @param {{ titulo: string, nivel: number, texto: string, estrellas_min: number, activa: boolean }} datos
   * @returns {Promise<object|null>}
   */
  async function crearLeccion(datos) {
    guardando.value = true
    errorAccion.value = ''
    mensajeAccion.value = ''

    try {
      const { data } = await api.post('/admin/contenido/lecciones', datos)
      mensajeAccion.value = 'Lección creada.'
      return data.data.leccion
    } catch (fallo) {
      errorAccion.value = mensajeDeError(fallo)
      return null
    } finally {
      guardando.value = false
    }
  }

  /**
   * @param {number} id
   * @param {object} cambios
   * @returns {Promise<boolean>}
   */
  async function actualizarLeccion(id, cambios) {
    guardando.value = true
    errorAccion.value = ''
    mensajeAccion.value = ''

    try {
      const { data } = await api.patch(`/admin/contenido/lecciones/${id}`, cambios)
      const actualizada = data.data.leccion

      if (leccion.value?.id === id) {
        leccion.value = actualizada
      }

      if (contenido.value) {
        // El listado no lleva el texto completo; no lo añadimos al actualizar.
        const { texto: _texto, ...resumen } = actualizada
        contenido.value.lecciones = contenido.value.lecciones.map((fila) =>
          fila.id === actualizada.id ? { ...fila, ...resumen } : fila,
        )
      }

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
   * @param {{ lenguaje: string, titulo: string, descripcion: string, nivel: number, codigo: string, activo: boolean }} datos
   * @returns {Promise<object|null>}
   */
  async function crearFragmento(datos) {
    guardando.value = true
    errorAccion.value = ''
    mensajeAccion.value = ''

    try {
      const { data } = await api.post('/admin/contenido/fragmentos', datos)
      mensajeAccion.value = 'Fragmento creado.'
      return data.data.fragmento
    } catch (fallo) {
      errorAccion.value = mensajeDeError(fallo)
      return null
    } finally {
      guardando.value = false
    }
  }

  /**
   * @param {number} id
   * @param {object} cambios
   * @returns {Promise<boolean>}
   */
  async function actualizarFragmento(id, cambios) {
    guardando.value = true
    errorAccion.value = ''
    mensajeAccion.value = ''

    try {
      const { data } = await api.patch(`/admin/contenido/fragmentos/${id}`, cambios)
      const actualizado = data.data.fragmento

      if (fragmento.value?.id === id) {
        fragmento.value = actualizado
      }

      if (contenido.value) {
        // El catálogo no lleva el código completo; no lo añadimos al actualizar.
        const { codigo: _codigo, ...resumen } = actualizado
        contenido.value.fragmentos = contenido.value.fragmentos.map((fila) =>
          fila.id === actualizado.id ? { ...fila, ...resumen } : fila,
        )
      }

      mensajeAccion.value = 'Cambios guardados.'
      return true
    } catch (fallo) {
      errorAccion.value = mensajeDeError(fallo)
      return false
    } finally {
      guardando.value = false
    }
  }

  return {
    contenido,
    cargandoContenido,
    errorContenido,
    leccion,
    cargandoLeccion,
    errorLeccion,
    fragmento,
    cargandoFragmento,
    errorFragmento,
    guardando,
    errorAccion,
    mensajeAccion,
    cargarContenido,
    cargarLeccion,
    cargarFragmento,
    limpiarAccion,
    crearLeccion,
    actualizarLeccion,
    crearFragmento,
    actualizarFragmento,
  }
})
