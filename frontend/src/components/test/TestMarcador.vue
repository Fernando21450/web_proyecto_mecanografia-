<template>
  <div class="flex flex-wrap items-baseline gap-x-8 gap-y-2 font-mono text-sm">
    <div class="flex items-baseline gap-2">
      <span class="text-2xl font-bold tabular-nums">{{ test.wpmEnPantalla }}</span>
      <span class="text-tenue">WPM</span>
    </div>

    <div class="flex items-baseline gap-2">
      <template v-if="esTiempo">
        <span class="text-2xl font-bold tabular-nums">{{ test.tiempoRestante }}</span>
        <span class="text-tenue">segundos</span>
      </template>
      <template v-else>
        <span class="text-2xl font-bold tabular-nums"
          >{{ palabrasCompletadas }} / {{ test.cantidadPalabras }}</span
        >
        <span class="text-tenue">palabras</span>
      </template>
    </div>

    <div class="flex items-baseline gap-2">
      <span class="text-2xl font-bold tabular-nums">{{ precisionActual }}</span>
      <span class="text-tenue">precisión %</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

import { useTestStore, MODO_TIEMPO, ESPERANDO } from '@/stores/test'
import { calcularPrecision } from '@/utils/metrics'

const test = useTestStore()

const esTiempo = computed(() => test.modo === MODO_TIEMPO)

/** Palabras ya completadas: cada espacio tecleado cierra una. */
const palabrasCompletadas = computed(() =>
  test.escrito.length === 0 ? 0 : test.escrito.split(' ').length,
)

/** Al empezar aún no hay caracteres, así que la precisión es 0 y no un 100 % regalado. */
const precisionActual = computed(() =>
  test.estado === ESPERANDO ? 0 : calcularPrecision(test.correctos, test.escrito.length),
)
</script>
