import { defineStore } from 'pinia'
import { ref } from 'vue'

import api from '@/services/api'
import { mensajeDeError } from '@/utils/errores'

/**
 * Ranking global.
 *
 * La tabla es pública; `yo` solo llega si hay sesión y el usuario tiene alguna
 * marca que entre en el filtro.
 */
export const useRankingStore = defineStore('ranking', () => {
  const filas = ref([])
  const yo = ref(null)
  const paginacion = ref({ total: 0, pagina: 1, limite: 20, paginas: 1 })
  const cargando = ref(false)
  const error = ref('')

  /**
   * @param {{ modo?: string, periodo?: string, pagina?: number }} filtros
   */
  async function cargar({ modo = 'todos', periodo = 'todo', pagina = 1 } = {}) {
    cargando.value = true
    error.value = ''

    try {
      const { data } = await api.get('/ranking', { params: { modo, periodo, pagina } })
      filas.value = data.data.ranking
      yo.value = data.data.yo
      paginacion.value = data.data.paginacion
    } catch (fallo) {
      error.value = mensajeDeError(fallo)
    } finally {
      cargando.value = false
    }
  }

  return { filas, yo, paginacion, cargando, error, cargar }
})
