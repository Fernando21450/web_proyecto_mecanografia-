import { defineStore } from 'pinia'
import { ref } from 'vue'

import api from '@/services/api'
import { mensajeDeError } from '@/utils/errores'

/**
 * Catálogo y fichas de la sección de programadores.
 *
 * El contenido es público y vive en MySQL, pero pasa por la API para no
 * duplicar los fragmentos en el bundle y para que el panel pueda publicarlos o
 * retirarlos sin recompilar el frontend. Las peticiones llevan un contador para
 * que una respuesta lenta de una ficha anterior no pise la que el usuario está
 * viendo.
 */
export const useProgramadoresStore = defineStore('programadores', () => {
  const lenguajes = ref([])
  const fragmentos = ref([])
  const cargando = ref(false)
  const error = ref('')

  const fragmento = ref(null)
  const cargandoFragmento = ref(false)
  const errorFragmento = ref('')

  const progreso = ref(null)
  const cargandoProgreso = ref(false)
  const errorProgreso = ref('')

  let peticionCatalogo = 0
  let peticionFragmento = 0
  let peticionProgreso = 0

  async function cargarCatalogo() {
    const actual = ++peticionCatalogo
    cargando.value = true
    error.value = ''

    try {
      const { data } = await api.get('/programadores')
      if (actual !== peticionCatalogo) return

      lenguajes.value = data.data.lenguajes
      fragmentos.value = data.data.fragmentos
    } catch (fallo) {
      if (actual !== peticionCatalogo) return
      error.value = mensajeDeError(fallo)
    } finally {
      if (actual === peticionCatalogo) cargando.value = false
    }
  }

  async function cargarFragmento(id) {
    const actual = ++peticionFragmento
    cargandoFragmento.value = true
    errorFragmento.value = ''
    fragmento.value = null

    try {
      const { data } = await api.get(`/programadores/${id}`)
      if (actual !== peticionFragmento) return

      fragmento.value = data.data.fragmento
    } catch (fallo) {
      if (actual !== peticionFragmento) return
      errorFragmento.value = mensajeDeError(fallo)
    } finally {
      if (actual === peticionFragmento) cargandoFragmento.value = false
    }
  }

  async function cargarProgreso() {
    const actual = ++peticionProgreso
    cargandoProgreso.value = true
    errorProgreso.value = ''

    try {
      const { data } = await api.get('/programadores/progreso')
      if (actual !== peticionProgreso) return

      progreso.value = data.data
    } catch (fallo) {
      if (actual !== peticionProgreso) return
      errorProgreso.value = mensajeDeError(fallo)
    } finally {
      if (actual === peticionProgreso) cargandoProgreso.value = false
    }
  }

  /**
   * Guarda una práctica terminada y deja el progreso actualizado.
   *
   * El backend devuelve el resumen completo porque el intento puede cambiar el
   * mejor WPM, el número de intentos y la lista de recientes. Así la vista no
   * necesita una segunda petición.
   *
   * @param {number} fragmentoId
   * @param {{ wpm: number, precision: number, consistencia: number, caracteres: number, errores: number }} resultado
   */
  async function registrarCompletado(fragmentoId, resultado) {
    const { data } = await api.post(`/programadores/${fragmentoId}/completado`, {
      wpm: resultado.wpm,
      precision: resultado.precision,
      consistencia: resultado.consistencia,
      caracteres: resultado.caracteres,
      errores: resultado.errores,
    })

    progreso.value = data.data.progreso
    return progreso.value
  }

  function limpiarFragmento() {
    peticionFragmento++
    fragmento.value = null
    cargandoFragmento.value = false
    errorFragmento.value = ''
  }

  return {
    lenguajes,
    fragmentos,
    cargando,
    error,
    fragmento,
    cargandoFragmento,
    errorFragmento,
    progreso,
    cargandoProgreso,
    errorProgreso,
    cargarCatalogo,
    cargarFragmento,
    cargarProgreso,
    registrarCompletado,
    limpiarFragmento,
  }
})
