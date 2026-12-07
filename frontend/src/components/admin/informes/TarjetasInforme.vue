<template>
  <div class="grid grid-cols-2 gap-4 lg:grid-cols-5">
    <div
      v-for="tarjeta in tarjetas"
      :key="tarjeta.etiqueta"
      class="rounded-lg border border-borde p-5"
    >
      <p class="text-xs text-tenue">{{ tarjeta.etiqueta }}</p>
      <p class="mt-2 font-mono text-2xl font-bold tabular-nums">
        {{
          tarjeta.decimales
            ? formatearDecimal(tarjeta.valor, tarjeta.decimales)
            : formatearNumero(tarjeta.valor)
        }}<span class="text-sm font-normal text-tenue">{{ tarjeta.unidad ?? '' }}</span>
      </p>
    </div>
  </div>
</template>

<script setup>
import { formatearDecimal, formatearNumero } from '@/utils/admin'

defineProps({
  /** @type {Array<{ etiqueta: string, valor: number, unidad?: string, decimales?: number }>} */
  tarjetas: { type: Array, required: true },
})
</script>
