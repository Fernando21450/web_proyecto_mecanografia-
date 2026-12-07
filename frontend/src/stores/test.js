import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { listas as listasDePalabras } from '@/data/palabras'
import { calcularConsistencia, calcularPrecision, calcularWPM } from '@/utils/metrics'
import { aplicarDiacritico, diacriticoDe } from '@/utils/teclado'
import { generarTextoPalabras } from '@/utils/texto'

/** Modos de test. */
export const MODO_TIEMPO = 'tiempo'
export const MODO_PALABRAS = 'palabras'

/** Estados de la sesión. */
export const ESPERANDO = 'esperando'
export const EN_CURSO = 'en-curso'
export const TERMINADO = 'terminado'

/** Estados de cada carácter del texto, para pintarlo. */
export const PENDIENTE = 'pendiente'
export const CORRECTO = 'correcto'
export const INCORRECTO = 'incorrecto'

/**
 * Palabras de margen por segundo en modo tiempo. A 150 WPM se teclean unos
 * 750 caracteres por minuto, así que 4 palabras/segundo dan margen de sobra y
 * es casi imposible quedarse sin texto antes de que acabe el tiempo.
 */
const PALABRAS_POR_SEGUNDO = 4

const SEGUNDOS_POR_MINUTO = 60
const CARACTERES_POR_PALABRA = 5

/**
 * Intervalo máximo que cuenta como tiempo de reacción de una tecla.
 *
 * Si alguien deja el teclado dos segundos, ese hueco no dice nada de su
 * velocidad con esa letra; contarlo dispararía la media. El intervalo se usa
 * para el análisis, no para el WPM.
 */
const INTERVALO_MAXIMO_MS = 2000

export const useTestStore = defineStore('test', () => {
  // --- Configuración (la elige el usuario) ---
  const modo = ref(MODO_PALABRAS)
  const duracionSegundos = ref(30)
  const cantidadPalabras = ref(25)
  const lista = ref('mixto')

  // --- Sesión en curso ---
  const estado = ref(ESPERANDO)
  const texto = ref('')
  /** Caracteres tecleados, alineados por índice con `texto`. */
  const escrito = ref('')
  const tiempoRestante = ref(duracionSegundos.value)
  const wpmEnPantalla = ref(0)
  const wpmsPorSegundo = ref([])
  const resultado = ref(null)

  // Esto no necesita ser reactivo: lo consume solo la lógica interna.
  let temporizador = null
  let inicioMs = 0
  let ultimoMuestreoMs = 0
  let caracteresEnUltimoMuestreo = 0
  /** Diacrítico de una tecla muerta a la espera de su vocal, o `null`. */
  let diacriticoPendiente = null
  /**
   * Totales por carácter esperado de la sesión actual.
   *
   * No es reactivo: solo se lee al terminar el test para enviarlo a la API. Se
   * guarda por carácter esperado, no por la tecla pulsada: si tocaba `a` y
   * salió `s`, el error es de la `a` que había que buscar.
   */
  const teclas = new Map()
  let ultimaTeclaMs = 0
  /**
   * `true` mientras se teclea un texto fijo: una lección o un fragmento de
   * código. No se toca la configuración del test libre: solo cambia cómo
   * empieza y cómo termina la sesión.
   */
  const esLeccion = ref(false)

  /**
   * `true` mientras se teclea código. Activa Intro como salto de línea y Tab
   * como dos espacios; en un test normal esas teclas se ignoran.
   */
  const esCodigo = ref(false)

  // --- Derivados ---

  /** Un objeto por carácter, con su estado, para pintar el texto. */
  const caracteres = computed(() =>
    Array.from(texto.value, (caracter, indice) => {
      const tecleado = escrito.value[indice]

      let estado
      if (tecleado === undefined) estado = PENDIENTE
      else if (tecleado === caracter) estado = CORRECTO
      else estado = INCORRECTO

      return { caracter, tecleado, estado, indice }
    }),
  )

  /** Caracteres escritos correctamente hasta ahora. */
  const correctos = computed(() => {
    let total = 0
    for (let indice = 0; indice < escrito.value.length; indice++) {
      if (escrito.value[indice] === texto.value[indice]) total++
    }
    return total
  })

  const errores = computed(() => escrito.value.length - correctos.value)

  /** Avance del test, de 0 a 1. */
  const progreso = computed(() => {
    if (estado.value === TERMINADO) return 1
    if (texto.value.length === 0) return 0

    // Una lección avanza por caracteres, aunque la configuración guardada sea
    // de tiempo: su texto es el que marca el final.
    if (modo.value === MODO_TIEMPO && !esLeccion.value) {
      if (duracionSegundos.value <= 0) return 0
      return 1 - tiempoRestante.value / duracionSegundos.value
    }

    return escrito.value.length / texto.value.length
  })

  /** Posición del cursor: justo donde toca escribir. */
  const indiceCursor = computed(() => escrito.value.length)

  // --- Acciones ---

  function detenerTemporizador() {
    if (temporizador !== null) {
      clearInterval(temporizador)
      temporizador = null
    }
  }

  /** Vacía las estadísticas de teclas de la sesión. */
  function limpiarTeclas() {
    teclas.clear()
    ultimaTeclaMs = 0
  }

  /**
   * Anota una pulsación en los totales de su carácter esperado.
   *
   * @param {string} esperado Carácter que tocaba escribir.
   * @param {string} tecleado Carácter que se escribió de verdad.
   */
  function anotarTecla(esperado, tecleado) {
    if (!esperado) return

    const ahora = Date.now()
    const acumulado = teclas.get(esperado) ?? {
      tecla: esperado,
      pulsaciones: 0,
      errores: 0,
      tiempoMs: 0,
      muestrasTiempo: 0,
    }

    acumulado.pulsaciones += 1
    if (tecleado !== esperado) acumulado.errores += 1

    // La primera pulsación no tiene intervalo anterior. Los huecos largos
    // tampoco cuentan como tiempo de reacción.
    if (ultimaTeclaMs > 0) {
      const intervalo = ahora - ultimaTeclaMs
      if (intervalo >= 0 && intervalo <= INTERVALO_MAXIMO_MS) {
        acumulado.tiempoMs += intervalo
        acumulado.muestrasTiempo += 1
      }
    }

    teclas.set(esperado, acumulado)
    ultimaTeclaMs = ahora
  }

  /**
   * Prepara una sesión nueva con la configuración actual y un texto nuevo.
   * No empieza el test: eso ocurre con la primera tecla.
   */
  function reiniciar() {
    detenerTemporizador()

    modo.value = modo.value === MODO_TIEMPO ? MODO_TIEMPO : MODO_PALABRAS
    lista.value = listasDePalabras[lista.value] ? lista.value : 'mixto'

    const totalPalabras =
      modo.value === MODO_TIEMPO
        ? duracionSegundos.value * PALABRAS_POR_SEGUNDO
        : cantidadPalabras.value

    texto.value = generarTextoPalabras(totalPalabras, listasDePalabras[lista.value])
    escrito.value = ''
    estado.value = ESPERANDO
    tiempoRestante.value = modo.value === MODO_TIEMPO ? duracionSegundos.value : 0
    wpmEnPantalla.value = 0
    wpmsPorSegundo.value = []
    resultado.value = null

    inicioMs = 0
    ultimoMuestreoMs = 0
    caracteresEnUltimoMuestreo = 0
    diacriticoPendiente = null
    limpiarTeclas()
    esLeccion.value = false
    esCodigo.value = false
  }

  /**
   * Prepara una sesión con un texto fijo: una lección o un fragmento de código.
   *
   * Se salta la generación aleatoria y el reloj: el texto acaba la sesión. No
   * toca `modo` ni el resto de la configuración; así quien venía de un test de
   * 60 segundos lo recupera al volver.
   *
   * @param {string} nuevoTexto
   * @param {{ codigo?: boolean }} [opciones]
   */
  function cargarTextoFijo(nuevoTexto, { codigo = false } = {}) {
    detenerTemporizador()

    esLeccion.value = true
    esCodigo.value = Boolean(codigo)
    texto.value = String(nuevoTexto ?? '')
    escrito.value = ''
    estado.value = ESPERANDO
    tiempoRestante.value = 0
    wpmEnPantalla.value = 0
    wpmsPorSegundo.value = []
    resultado.value = null

    inicioMs = 0
    ultimoMuestreoMs = 0
    caracteresEnUltimoMuestreo = 0
    diacriticoPendiente = null
    limpiarTeclas()
  }

  /**
   * Abandona la sesión sin cerrarla.
   *
   * `detener()` termina el test y calcularía un resultado. Al salir de una
   * lección no queremos que un intento a medias cuente como completado, así que
   * se deja la sesión en espera y se descarta el resultado.
   */
  function abandonar() {
    detenerTemporizador()
    estado.value = ESPERANDO
    escrito.value = ''
    resultado.value = null
    diacriticoPendiente = null
    limpiarTeclas()
    esLeccion.value = false
    esCodigo.value = false
  }

  /**
   * Cambia la configuración y prepara una sesión con ella.
   *
   * Comprobamos `!== undefined` en vez de la verdad del valor: con `if (valor)`
   * un 0 legítimo se ignoraría en silencio y el test no cambiaría de configuración.
   */
  function configurar(cambios = {}) {
    if (cambios.modo !== undefined) modo.value = cambios.modo
    if (cambios.duracionSegundos !== undefined) duracionSegundos.value = cambios.duracionSegundos
    if (cambios.cantidadPalabras !== undefined) cantidadPalabras.value = cambios.cantidadPalabras
    if (cambios.lista !== undefined) lista.value = cambios.lista

    reiniciar()
  }

  /** Arranca el cronómetro. La primera tecla del usuario lo dispara. */
  function comenzar() {
    if (estado.value !== ESPERANDO) return

    estado.value = EN_CURSO
    inicioMs = Date.now()
    ultimoMuestreoMs = inicioMs
    caracteresEnUltimoMuestreo = 0

    // Una lección no corre contra el reloj: termina al acabar su texto.
    if (modo.value === MODO_TIEMPO && !esLeccion.value) {
      temporizador = setInterval(() => {
        if (estado.value !== EN_CURSO) return
        tiempoRestante.value = Math.max(0, tiempoRestante.value - 1)
        actualizarMediciones()
        if (tiempoRestante.value === 0) terminar()
      }, 1000)
    }
  }

  /**
   * Actualiza el WPM de pantalla y añade una muestra a la serie por segundo.
   *
   * Se llama en cada tecla y en cada tic del reloj: así la serie recoge también
   * los segundos en los que el usuario no escribió nada (WPM 0), que es
   * justamente lo que hace bajar la consistencia.
   */
  function actualizarMediciones() {
    if (estado.value !== EN_CURSO) return

    const ahora = Date.now()
    const transcurridoSegundos = (ahora - ultimoMuestreoMs) / 1000

    if (transcurridoSegundos >= 1) {
      const nuevos = escrito.value.length - caracteresEnUltimoMuestreo
      const palabrasEnEseTramo = nuevos / CARACTERES_POR_PALABRA
      const minutos = transcurridoSegundos / SEGUNDOS_POR_MINUTO

      wpmsPorSegundo.value.push(Math.round(palabrasEnEseTramo / minutos))

      ultimoMuestreoMs = ahora
      caracteresEnUltimoMuestreo = escrito.value.length
    }

    // Un mínimo de un segundo evita que el primer carácter muestre un WPM
    // disparatado mientras el cronómetro aún no ha avanzado.
    const segundosTotales = Math.max((ahora - inicioMs) / 1000, 1)
    wpmEnPantalla.value = calcularWPM(correctos.value, segundosTotales)
  }

  /**
   * Gestiona una pulsación de teclado.
   *
   * Recibe el evento entero porque hay que anular comportamientos del
   * navegador:
   * la barra espaciadora hace scroll y
   * Retroceso naviga a la página anterior.
   *
   * En modo código, Intro inserta un salto de línea y Tab dos espacios.
   *
   * @param {KeyboardEvent} evento
   */
  function registrarTecla(evento) {
    // Una tecla muerta no escribe por sí sola: se guarda y se aplica a la
    // siguiente letra. Es la única forma de teclear á, é, í, ó, ú y ü con un
    // teclado español, donde el navegador entrega Dead + vocal.
    const diacritico = diacriticoDe(evento)
    if (diacritico !== null) {
      evento.preventDefault()
      diacriticoPendiente = diacritico
      return
    }

    // AltGr llega como Ctrl+Alt en Windows. No es un atajo del navegador: es la
    // única forma de teclear @, #, {, [, | y compañía en un teclado español.
    const altGraph = evento.getModifierState?.('AltGraph') === true
    if ((evento.ctrlKey || evento.metaKey) && !altGraph) return

    // Sin preventDefault, Retroceso nos saca de la aplicación.
    if (evento.key === 'Backspace') {
      evento.preventDefault()
      diacriticoPendiente = null
      if (estado.value === EN_CURSO) {
        escrito.value = escrito.value.slice(0, -1)
        actualizarMediciones()
      }
      return
    }

    let entrada

    if (esCodigo.value && evento.key === 'Enter') {
      entrada = '\n'
      diacriticoPendiente = null
    } else if (esCodigo.value && evento.key === 'Tab') {
      // Shift+Tab se deja para navegar hacia atrás con el teclado.
      if (evento.shiftKey) return
      entrada = '  '
      diacriticoPendiente = null
    } else if (evento.key?.length === 1) {
      // El diacrítico se consume siempre, acierte o no la composición.
      // Ojo: con Shift pulsado, `key` sigue siendo el carácter en mayúscula, así
      // que "Ñ" pasa este filtro. Por eso filtramos por longitud y no por
      // `code`: `event.key` es lo más fiable con ñ y signos de apertura.
      entrada = aplicarDiacritico(diacriticoPendiente, evento.key)
      diacriticoPendiente = null
    } else {
      // Descarta Intro fuera de código, flechas, Escape y las Mayúsculas sueltas.
      // Cualquier tecla que no escriba cancela la composición pendiente. Las
      // modificadoras no: Shift puede llegar entre la tecla muerta y la vocal
      // cuando se escribe una mayúscula acentuada (Á).
      if (!['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock'].includes(evento.key)) {
        diacriticoPendiente = null
      }
      return
    }

    evento.preventDefault()
    insertarEntrada(entrada)
  }

  /**
   * Añade uno o varios caracteres a la sesión.
   *
   * Tab inserta dos espacios de golpe, así que no basta con `escrito += ...`.
   * Cada carácter se anota contra el carácter esperado en su posición; si el
   * texto se acaba antes, se corta.
   *
   * @param {string} entrada
   */
  function insertarEntrada(entrada) {
    if (estado.value === ESPERANDO) comenzar()
    if (estado.value !== EN_CURSO) return

    // No dejamos escribir más allá del final del texto.
    if (escrito.value.length >= texto.value.length) {
      terminar()
      return
    }

    let agregados = 0

    for (const caracter of entrada) {
      if (escrito.value.length >= texto.value.length) break

      // Se anota antes de añadir el carácter: `escrito.length` sigue apuntando
      // a la posición que el usuario acaba de intentar.
      anotarTecla(texto.value[escrito.value.length], caracter)
      escrito.value += caracter
      agregados++
    }

    if (agregados === 0) return

    actualizarMediciones()

    // En modo palabras el test acaba al completar el texto; en modo tiempo lo
    // decide el reloj. Un texto fijo (lección o código) siempre acaba con él.
    if (
      (modo.value === MODO_PALABRAS || esLeccion.value) &&
      escrito.value.length >= texto.value.length
    ) {
      terminar()
    }
  }

  /** Cierra el test y calcula el resumen. */
  function terminar() {
    if (estado.value !== EN_CURSO) return

    estado.value = TERMINADO
    detenerTemporizador()

    const segundos =
      modo.value === MODO_TIEMPO && !esLeccion.value
        ? duracionSegundos.value
        : (Date.now() - inicioMs) / 1000

    // Evitamos un cero en el divisor si el test ha durado menos de un segundo.
    const segundosSeguros = Math.max(segundos, 1)

    resultado.value = {
      // Una lección se presenta como test de palabras aunque la configuración
      // guardada sea de tiempo: su final lo marca el texto, no el reloj.
      modo: esLeccion.value ? MODO_PALABRAS : modo.value,
      segundos: Math.round(segundos),
      wpm: calcularWPM(correctos.value, segundosSeguros),
      precision: calcularPrecision(correctos.value, escrito.value.length),
      consistencia: calcularConsistencia(wpmsPorSegundo.value),
      caracteres: escrito.value.length,
      errores: errores.value,
      // Copia de los totales para que el guardado no dependa del estado vivo.
      teclas: [...teclas.values()],
    }
  }

  /** Corta el test en curso, por ejemplo al navegar a otra página. */
  function detener() {
    if (estado.value === EN_CURSO) terminar()
    detenerTemporizador()
  }

  return {
    // configuración
    modo,
    duracionSegundos,
    cantidadPalabras,
    lista,
    // sesión
    estado,
    texto,
    escrito,
    tiempoRestante,
    wpmEnPantalla,
    wpmsPorSegundo,
    resultado,
    esCodigo,
    // derivados
    caracteres,
    correctos,
    errores,
    progreso,
    indiceCursor,
    // acciones
    reiniciar,
    cargarTextoFijo,
    abandonar,
    configurar,
    comenzar,
    registrarTecla,
    terminar,
    detener,
  }
})
