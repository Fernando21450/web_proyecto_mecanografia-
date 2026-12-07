import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { mensajeDeError } from '@/utils/errores'

/**
 * Estados del guardado del test recién terminado.
 *
 * - `null`: todavía no se ha intentado nada (recién montada la tarjeta).
 * - `sin-sesion`: hay un resultado, pero no con quién guardarlo.
 */
export const SIN_SESION = 'sin-sesion'
export const GUARDANDO = 'guardando'
export const GUARDADO = 'guardado'
export const ERROR_GUARDADO = 'error'

/**
 * Tests guardados y estadísticas del usuario.
 *
 * Agrupa las tres operaciones que giran alrededor de la misma tabla: guardar el
 * test que acaba de terminar, cargar el resumen y paginar el historial. Comparte
 * store porque las tres se sirven de las mismas peticiones autenticadas.
 */
export const useEstadisticasStore = defineStore('estadisticas', () => {
  // --- Guardado del test recién terminado ---
  const guardado = ref(null)

  /**
   * Logros desbloqueados por el test que se acaba de guardar.
   *
   * Se vacía al empezar cada guardado: si el usuario repite, no deben quedar
   * los avisos del intento anterior.
   */
  const logrosNuevos = ref([])

  // --- Resumen y desglose ---
  const resumen = ref(null)
  const porModo = ref([])
  const serie = ref([])

  // --- Historial paginado ---
  const historial = ref([])
  const paginacion = ref({ total: 0, pagina: 1, limite: 20, paginas: 1 })

  // --- Mapa de calor de un test del historial ---
  const mapaTestId = ref(null)
  const mapaTeclas = ref([])
  const mapaCargando = ref(false)
  const mapaError = ref('')
  let peticionMapa = 0

  // --- Estado de la interfaz ---
  const cargando = ref(false)
  const cargandoPagina = ref(false)
  const error = ref('')

  const hayTests = computed(() => (resumen.value?.total ?? 0) > 0)

  /** Cierra el mapa abierto y descarta cualquier respuesta en vuelo. */
  function cerrarMapa() {
    peticionMapa++
    mapaTestId.value = null
    mapaTeclas.value = []
    mapaCargando.value = false
    mapaError.value = ''
  }

  /**
   * Abre o cierra el mapa de calor de un test.
   *
   * Se pide al servidor solo al abrirlo: el historial puede tener muchas filas y
   * el detalle por tecla es más pesado que la fila. Volver a pulsar el mismo
   * botón lo cierra.
   *
   * @param {number} testId
   */
  async function alternarMapa(testId) {
    if (mapaTestId.value === testId) {
      cerrarMapa()
      return
    }

    await cargarMapa(testId)
  }

  /**
   * Vuelve a pedir el mapa que ya está abierto tras un error.
   *
   * @param {number} testId
   */
  async function reintentarMapa(testId) {
    if (mapaTestId.value !== testId) return
    await cargarMapa(testId)
  }

  /**
   * @param {number} testId
   */
  async function cargarMapa(testId) {
    const actual = ++peticionMapa
    mapaTestId.value = testId
    mapaTeclas.value = []
    mapaCargando.value = true
    mapaError.value = ''

    try {
      const { data } = await api.get(`/tests/${testId}/teclado`)
      if (actual !== peticionMapa) return

      mapaTeclas.value = data.data.teclas
    } catch (fallo) {
      if (actual !== peticionMapa) return
      mapaError.value = mensajeDeError(fallo)
    } finally {
      if (actual === peticionMapa) mapaCargando.value = false
    }
  }

  /**
   * Guarda un test terminado.
   *
   * El motor entrega `segundos`; la API espera `duracion`, y en modo palabras el
   * esquema de la tabla manda 0. El `user_id` no se envía nunca: sale del token.
   *
   * @param {object} resultado Resultado que calcula `stores/test.js`.
   */
  async function guardarResultado(resultado) {
    logrosNuevos.value = []

    if (!useAuthStore().autenticado) {
      guardado.value = SIN_SESION
      return
    }

    guardado.value = GUARDANDO

    try {
      const { data } = await api.post('/tests', {
        wpm: resultado.wpm,
        precision: resultado.precision,
        consistencia: resultado.consistencia,
        modo: resultado.modo,
        duracion: resultado.modo === 'tiempo' ? resultado.segundos : 0,
        caracteres: resultado.caracteres,
        errores: resultado.errores,
        // El backend calcula las rachas por días locales con este dato.
        desfase: new Date().getTimezoneOffset(),
        // Totales por tecla de esta sesión para la página de análisis.
        teclas: resultado.teclas ?? [],
      })

      logrosNuevos.value = data.data.logrosNuevos ?? []
      guardado.value = GUARDADO
    } catch {
      guardado.value = ERROR_GUARDADO
    }
  }

  /** Carga el resumen, el desglose por modo y la serie, y el historial. */
  async function cargar() {
    cargando.value = true
    error.value = ''
    cerrarMapa()

    try {
      // Las dos peticiones son independientes: en paralelo tarda la más lenta.
      const [stats, hist] = await Promise.all([
        api.get('/estadisticas'),
        api.get('/tests', { params: { pagina: 1 } }),
      ])

      resumen.value = stats.data.data.resumen
      porModo.value = stats.data.data.porModo
      serie.value = stats.data.data.serie

      historial.value = hist.data.data.tests
      paginacion.value = hist.data.data.paginacion
    } catch (fallo) {
      error.value = mensajeDeError(fallo)
    } finally {
      cargando.value = false
    }
  }

  /**
   * Cambia de página del historial sin recargar el resumen.
   *
   * @param {number} pagina
   */
  async function irAPagina(pagina) {
    cargandoPagina.value = true
    cerrarMapa()

    try {
      const { data } = await api.get('/tests', { params: { pagina } })
      historial.value = data.data.tests
      paginacion.value = data.data.paginacion
    } catch (fallo) {
      error.value = mensajeDeError(fallo)
    } finally {
      cargandoPagina.value = false
    }
  }

  return {
    // estado del guardado
    guardado,
    logrosNuevos,
    // datos
    resumen,
    porModo,
    serie,
    historial,
    paginacion,
    hayTests,
    mapaTestId,
    mapaTeclas,
    mapaCargando,
    mapaError,
    // estado de la interfaz
    cargando,
    cargandoPagina,
    error,
    // acciones
    guardarResultado,
    cargar,
    irAPagina,
    alternarMapa,
    reintentarMapa,
    cerrarMapa,
  }
})
