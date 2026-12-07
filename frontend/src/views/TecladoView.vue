<template>
  <section>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-mono text-3xl font-bold">Teclado</h1>
        <p class="mt-3 max-w-prose text-tenue">
          Cómo te va tecla a tecla en los tests y las lecciones que has terminado. El mapa
          agrupa mayúsculas y minúsculas; los acentos y las teclas que se componen con una
          tecla muerta tienen su propio apartado.
        </p>
      </div>

      <RouterLink
        to="/test"
        class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
      >
        Hacer un test
      </RouterLink>
    </div>

    <p v-if="teclado.cargando" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="teclado.error" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ teclado.error }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="recargar"
      >
        Reintentar
      </button>
    </div>

    <div
      v-else-if="!teclado.hayDatos"
      class="mt-8 max-w-prose rounded-lg border border-borde p-6"
    >
      <p class="text-tenue">
        Todavía no hay datos de teclado. Se guardan al terminar un test o una lección con
        la sesión iniciada.
      </p>
      <div class="mt-4 flex flex-wrap gap-3">
        <RouterLink
          to="/test"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
        >
          Hacer un test
        </RouterLink>
        <RouterLink
          to="/lecciones"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        >
          Practicar una lección
        </RouterLink>
      </div>
    </div>

    <template v-else-if="datos">
      <dl class="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
        <div v-for="dato in tarjetas" :key="dato.etiqueta">
          <dt class="text-xs text-tenue">{{ dato.etiqueta }}</dt>
          <dd class="mt-1 font-mono text-3xl font-bold tabular-nums">
            {{ dato.valor }}<span class="text-base font-normal text-tenue">{{ dato.unidad }}</span>
          </dd>
        </div>
      </dl>

      <!-- Mapa de calor -->
      <div class="mt-10 rounded-lg border border-borde p-6">
        <MapaCalor :teclas="datos.teclas" />
      </div>

      <!-- Acentos y símbolos fuera del mapa -->
      <div v-if="agrupado.otras.length" class="mt-10">
        <h2 class="font-mono text-lg font-bold">Acentos y otras teclas</h2>
        <p class="mt-1 max-w-prose text-xs text-tenue">
          Teclas que no tienen un hueco en la distribución base o que se componen con una
          tecla muerta. Se cuentan por separado para no esconder las tildes.
        </p>

        <div class="mt-4 flex flex-wrap gap-1.5">
          <div
            v-for="tecla in agrupado.otras"
            :key="tecla.tecla"
            class="flex h-14 w-14 flex-col items-center justify-center rounded border font-mono transition-colors"
            :class="claseDeEntrada(tecla)"
            :title="tituloDeEntrada(tecla)"
            :aria-label="tituloDeEntrada(tecla)"
            role="img"
          >
            <span class="text-sm">{{ tecla.tecla }}</span>
            <span class="text-[10px] opacity-70">{{ tecla.precision }} %</span>
          </div>
        </div>
      </div>

      <!-- Teclas a mejorar -->
      <h2 class="mt-10 font-mono text-lg font-bold">Teclas a mejorar</h2>
      <p v-if="debiles.length === 0" class="mt-3 max-w-prose text-sm text-tenue">
        Con los datos actuales no hay teclas con errores suficientes para destacar. Sigue
        practicando para afinar el análisis.
      </p>
      <div v-else class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="tecla in debiles" :key="tecla.tecla" class="rounded-lg border border-borde p-5">
          <div class="flex items-baseline justify-between gap-4">
            <p class="font-mono text-lg font-bold">{{ etiquetaTecla(tecla.tecla) }}</p>
            <p class="font-mono text-sm text-incorrecto">{{ tecla.precision }} %</p>
          </div>
          <p class="mt-1 text-sm text-tenue">
            {{ tecla.errores }} {{ tecla.errores === 1 ? 'error' : 'errores' }} de
            {{ tecla.pulsaciones }} pulsaciones
          </p>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-borde">
            <div
              class="h-full bg-incorrecto"
              :style="{ width: `${Math.round(tecla.tasaError * 100)}%` }"
            />
          </div>
        </div>
      </div>

      <!-- Tabla completa -->
      <div class="mt-10 flex flex-wrap items-baseline justify-between gap-4">
        <h2 class="font-mono text-lg font-bold">Todas las teclas</h2>
        <p class="text-xs text-tenue">De más a menos errores.</p>
      </div>

      <div class="mt-4 overflow-x-auto rounded-lg border border-borde">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 font-medium">Tecla</th>
              <th class="px-4 py-3 text-right font-medium">Pulsaciones</th>
              <th class="px-4 py-3 text-right font-medium">Errores</th>
              <th class="px-4 py-3 text-right font-medium">Precisión</th>
              <th class="px-4 py-3 text-right font-medium">Tiempo medio</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="tecla in datos.teclas"
              :key="tecla.tecla"
              class="border-b border-borde last:border-0"
            >
              <td class="px-4 py-3">
                <kbd
                  class="inline-flex min-w-8 justify-center rounded border border-borde bg-panel px-2 py-1 font-mono text-xs"
                >
                  {{ etiquetaTecla(tecla.tecla) }}
                </kbd>
              </td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">{{ tecla.pulsaciones }}</td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">{{ tecla.errores }}</td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">{{ tecla.precision }}%</td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">
                {{ tecla.tiempoMedioMs === null ? '—' : `${tecla.tiempoMedioMs} ms` }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted } from 'vue'

import MapaCalor from '@/components/teclado/MapaCalor.vue'
import { useTecladoStore } from '@/stores/teclado'
import {
  agruparTeclas,
  calcularDebiles,
  etiquetaTecla,
  nivelCalor,
} from '@/utils/analisis'

/**
 * Clases de calor para las teclas que se quedan fuera del mapa. Son literales
 * completos para que Tailwind las encuentre al escanear el archivo.
 */
const CLASES_ERROR = [
  'border-acento/20 bg-acento/5 text-texto',
  'border-incorrecto/20 bg-incorrecto/10 text-texto',
  'border-incorrecto/30 bg-incorrecto/20 text-texto',
  'border-incorrecto/40 bg-incorrecto/30 text-texto',
  'border-incorrecto/50 bg-incorrecto/45 text-panel',
]

const teclado = useTecladoStore()

const datos = computed(() => teclado.datos)

const resumen = computed(() => datos.value?.resumen ?? null)

const agrupado = computed(() => agruparTeclas(datos.value?.teclas ?? []))

const maxError = computed(() =>
  Math.max(
    0,
    ...[...agrupado.value.mapa, ...agrupado.value.otras].map((tecla) => tecla.tasaError),
  ),
)

const debiles = computed(() => calcularDebiles(datos.value?.teclas ?? []))

/**
 * Color de una tecla de fuera del mapa. El mapa tiene su propio selector de
 * métrica; esta lista se colorea siempre por errores, que es lo que muestra
 * su etiqueta de precisión.
 *
 * @param {object} entrada
 * @returns {string}
 */
function claseDeEntrada(entrada) {
  return CLASES_ERROR[nivelCalor(entrada.tasaError, maxError.value)]
}

/**
 * @param {object} entrada
 * @returns {string}
 */
function tituloDeEntrada(entrada) {
  const tiempo =
    entrada.tiempoMedioMs === null
      ? 'sin tiempo medio'
      : `${entrada.tiempoMedioMs} ms de media`

  return `${etiquetaTecla(entrada.tecla)}: ${entrada.pulsaciones} pulsaciones, ${
    entrada.errores
  } errores, ${entrada.precision}% de precisión, ${tiempo}`
}

const tarjetas = computed(() => {
  const r = resumen.value
  if (!r) return []

  return [
    { etiqueta: 'Pulsaciones', valor: r.pulsaciones, unidad: '' },
    { etiqueta: 'Precisión', valor: r.precision, unidad: ' %' },
    {
      etiqueta: 'Tiempo medio',
      valor: r.tiempoMedioMs === null ? '—' : r.tiempoMedioMs,
      unidad: r.tiempoMedioMs === null ? '' : ' ms',
    },
    { etiqueta: 'Teclas medidas', valor: r.teclasMedidas, unidad: '' },
  ]
})

function recargar() {
  teclado.cargar()
}

onMounted(recargar)
</script>
