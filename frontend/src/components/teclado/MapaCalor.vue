<template>
  <div>
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 class="font-mono text-lg font-bold">{{ titulo }}</h2>
        <p class="mt-1 text-xs text-tenue">
          {{
            metrica === 'errores'
              ? 'Proporción de errores sobre las pulsaciones de cada tecla.'
              : 'Tiempo medio entre pulsaciones de cada tecla.'
          }}
        </p>
      </div>

      <div class="flex gap-1 rounded-md border border-borde p-1">
        <button
          v-for="opcion in METRICAS"
          :key="opcion.valor"
          type="button"
          :aria-pressed="metrica === opcion.valor"
          class="rounded px-3 py-1 text-sm transition-colors"
          :class="
            metrica === opcion.valor
              ? 'bg-acento text-panel'
              : 'text-tenue hover:bg-panel hover:text-texto'
          "
          @click="metrica = opcion.valor"
        >
          {{ opcion.etiqueta }}
        </button>
      </div>
    </div>

    <div class="mt-6 overflow-x-auto pb-2">
      <div class="mx-auto w-max space-y-1.5">
        <div
          v-for="(fila, indice) in FILAS_TECLADO"
          :key="indice"
          class="flex justify-center gap-1.5"
        >
          <div
            v-for="tecla in fila"
            :key="tecla"
            class="flex h-11 w-11 items-center justify-center rounded border font-mono text-sm transition-colors"
            :class="claseDeTecla(tecla)"
            :title="tituloDeTecla(tecla)"
            :aria-label="tituloDeTecla(tecla)"
            role="img"
          >
            {{ tecla }}
          </div>
        </div>

        <div class="flex justify-center gap-1.5 pt-1">
          <div
            v-for="tecla in FILA_SIGNOS"
            :key="tecla"
            class="flex h-11 w-11 items-center justify-center rounded border font-mono text-sm transition-colors"
            :class="claseDeTecla(tecla)"
            :title="tituloDeTecla(tecla)"
            :aria-label="tituloDeTecla(tecla)"
            role="img"
          >
            {{ tecla }}
          </div>
        </div>

        <div class="flex justify-center pt-1">
          <div
            class="flex h-11 w-64 items-center justify-center rounded border font-mono text-xs transition-colors"
            :class="claseDeTecla(' ')"
            :title="tituloDeTecla(' ')"
            :aria-label="tituloDeTecla(' ')"
            role="img"
          >
            Espacio
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-tenue">
      <span>Menos</span>
      <span
        v-for="(clase, nivel) in clasesLeyenda"
        :key="nivel"
        class="h-3 w-3 rounded-sm border"
        :class="clase"
        aria-hidden="true"
      />
      <span>Más</span>
      <span class="ml-auto inline-flex items-center gap-1">
        <span class="h-3 w-3 rounded-sm border border-dashed border-borde bg-fondo" />
        Sin datos
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

import {
  agruparTeclas,
  etiquetaTecla,
  FILA_SIGNOS,
  FILAS_TECLADO,
  nivelCalor,
} from '@/utils/analisis'

/**
 * Mapa de calor reutilizable.
 *
 * Lo usan el análisis global de teclado y el detalle de un test del historial.
 * Las entradas llegan ya formateadas por la API (`tiempoMedioMs`), pero
 * `agruparTeclas` trabaja con el total `tiempoMs`: aquí se reconstruye para no
 * perder la métrica de tiempo.
 */
const props = defineProps({
  teclas: {
    type: Array,
    default: () => [],
  },
  titulo: {
    type: String,
    default: 'Mapa de calor',
  },
})

/** Métricas que se pueden pintar en el mapa. */
const METRICAS = [
  { valor: 'errores', etiqueta: 'Errores' },
  { valor: 'tiempo', etiqueta: 'Tiempo' },
]

/**
 * Clases de calor por nivel. Son literales completos para que Tailwind las
 * encuentre al escanear el archivo; no se pueden construir concatenando.
 */
const CLASES_ERROR = [
  'border-acento/20 bg-acento/5 text-texto',
  'border-incorrecto/20 bg-incorrecto/10 text-texto',
  'border-incorrecto/30 bg-incorrecto/20 text-texto',
  'border-incorrecto/40 bg-incorrecto/30 text-texto',
  'border-incorrecto/50 bg-incorrecto/45 text-panel',
]

const CLASES_TIEMPO = [
  'border-acento/20 bg-acento/5 text-texto',
  'border-acento/30 bg-acento/15 text-texto',
  'border-acento/40 bg-acento/25 text-texto',
  'border-acento/50 bg-acento/35 text-texto',
  'border-acento/60 bg-acento/50 text-panel',
]

const SIN_DATOS = 'border-dashed border-borde bg-fondo text-sutil'
const SIN_TIEMPO = 'border-acento/20 bg-acento/5 text-texto'

const metrica = ref('errores')

const entradas = computed(() =>
  props.teclas.map((tecla) => ({
    ...tecla,
    tiempoMs: (tecla.tiempoMedioMs ?? 0) * (tecla.muestrasTiempo ?? 0),
  })),
)

const agrupado = computed(() => agruparTeclas(entradas.value))

const mapaPorTecla = computed(
  () => new Map(agrupado.value.mapa.map((tecla) => [tecla.tecla, tecla])),
)

const maxError = computed(() =>
  Math.max(
    0,
    ...[...agrupado.value.mapa, ...agrupado.value.otras].map((tecla) => tecla.tasaError),
  ),
)

const maxTiempo = computed(() =>
  Math.max(
    0,
    ...[...agrupado.value.mapa, ...agrupado.value.otras].map(
      (tecla) => tecla.tiempoMedioMs ?? 0,
    ),
  ),
)

const clasesLeyenda = computed(() =>
  metrica.value === 'errores' ? CLASES_ERROR : CLASES_TIEMPO,
)

/**
 * Clase de una tecla del mapa según la métrica activa.
 *
 * @param {string} tecla
 * @returns {string}
 */
function claseDeTecla(tecla) {
  const entrada = mapaPorTecla.value.get(tecla)
  if (!entrada) return SIN_DATOS

  return claseDeEntrada(entrada)
}

/**
 * @param {object} entrada
 * @returns {string}
 */
function claseDeEntrada(entrada) {
  if (metrica.value === 'errores') {
    return CLASES_ERROR[nivelCalor(entrada.tasaError, maxError.value)]
  }

  if (entrada.tiempoMedioMs === null) return SIN_TIEMPO

  return CLASES_TIEMPO[nivelCalor(entrada.tiempoMedioMs, maxTiempo.value)]
}

function tituloDeTecla(tecla) {
  const entrada = mapaPorTecla.value.get(tecla)
  if (!entrada) return `${tecla === ' ' ? 'Espacio' : tecla}: sin datos`

  return tituloDeEntrada(entrada)
}

function tituloDeEntrada(entrada) {
  const tiempo =
    entrada.tiempoMedioMs === null
      ? 'sin tiempo medio'
      : `${entrada.tiempoMedioMs} ms de media`

  return `${etiquetaTecla(entrada.tecla)}: ${entrada.pulsaciones} pulsaciones, ${
    entrada.errores
  } errores, ${entrada.precision}% de precisión, ${tiempo}`
}
</script>
