import { defineStore } from 'pinia'
import { ref } from 'vue'

import api from '@/services/api'
import { mensajeDeError } from '@/utils/errores'

/**
 * Listado de lecciones.
 *
 * El backend devuelve el progreso si hay sesión, así que la misma carga sirve
 * para invitados y para usuarios registrados. No se cachea entre visitas: al
 * volver de completar una lección interesa ver las estrellas actualizadas.
 */
export const useLeccionesStore = defineStore('lecciones', () => {
  const lecciones = ref([])
  const cargando = ref(false)
  const error = ref('')

  async function cargar() {
    cargando.value = true
    error.value = ''

    try {
      const { data } = await api.get('/lecciones')
      lecciones.value = data.data.lecciones
    } catch (fallo) {
      error.value = mensajeDeError(fallo)
    } finally {
      cargando.value = false
    }
  }

  return { lecciones, cargando, error, cargar }
})
