import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import api from '@/services/api'
import { mensajeDeError } from '@/utils/errores'

/**
 * Análisis de teclado del usuario.
 *
 * La API devuelve los totales ya agregados por tecla. Aquí solo se guardan y se
 * exponen a la vista; la agrupación para el mapa se hace en `utils/analisis.js`
 * para poder probarla sin montar el componente.
 */
export const useTecladoStore = defineStore('teclado', () => {
  const datos = ref(null)
  const cargando = ref(false)
  const error = ref('')

  const hayDatos = computed(() => (datos.value?.resumen?.pulsaciones ?? 0) > 0)

  async function cargar() {
    cargando.value = true
    error.value = ''

    try {
      const { data } = await api.get('/teclado')
      datos.value = data.data
    } catch (fallo) {
      error.value = mensajeDeError(fallo)
    } finally {
      cargando.value = false
    }
  }

  return {
    datos,
    cargando,
    error,
    hayDatos,
    cargar,
  }
})
