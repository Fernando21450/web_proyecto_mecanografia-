import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import api from '@/services/api'
import { mensajeDeError } from '@/utils/errores'

/**
 * Perfil del usuario: rachas, resumen y logros.
 *
 * El desfase horario se manda en cada carga porque solo el navegador sabe en
 * qué día local está el usuario. Sin él, un test de las 23:30 contaría como el
 * día siguiente porque el servidor MySQL vive en UTC.
 */
export const usePerfilStore = defineStore('perfil', () => {
  const datos = ref(null)
  const cargando = ref(false)
  const error = ref('')

  const logrosObtenidos = computed(() =>
    (datos.value?.logros ?? []).filter((logro) => logro.obtenido),
  )

  const totalLogros = computed(() => datos.value?.logros.length ?? 0)

  const porcentajeLogros = computed(() =>
    totalLogros.value === 0
      ? 0
      : Math.round((logrosObtenidos.value.length / totalLogros.value) * 100),
  )

  async function cargar() {
    cargando.value = true
    error.value = ''

    try {
      const { data } = await api.get('/perfil', {
        params: { desfase: new Date().getTimezoneOffset() },
      })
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
    logrosObtenidos,
    totalLogros,
    porcentajeLogros,
    cargar,
  }
})
