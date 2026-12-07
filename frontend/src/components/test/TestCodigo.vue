<template>
  <div class="overflow-x-auto rounded-lg border border-borde bg-panel">
    <div class="flex items-center justify-between border-b border-borde px-4 py-2 text-xs text-tenue">
      <span class="font-mono">Código para teclear</span>
      <span class="font-mono">{{ lineas.length }} líneas</span>
    </div>

    <div
      class="py-3 font-mono text-sm leading-6 select-none"
      role="group"
      aria-label="Código para teclear"
    >
      <div
        v-for="linea in lineas"
        :key="linea.numero"
        class="flex min-h-6"
        :class="lineaActiva(linea) ? 'bg-acento/5' : ''"
      >
        <span
          class="w-10 shrink-0 select-none pr-3 text-right text-sutil"
          aria-hidden="true"
        >
          {{ linea.numero }}
        </span>

        <span class="whitespace-pre">
          <span
            v-for="caracter in linea.caracteres"
            :key="caracter.indice"
            :class="[
              estilos[caracter.estado],
              caracter.indice === test.indiceCursor && 'cursor-borde',
            ]"
            >{{ caracter.caracter }}</span
          >
          <span v-if="test.indiceCursor === linea.fin" class="cursor-borde">&nbsp;</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

import { useTestStore, CORRECTO, INCORRECTO, PENDIENTE } from '@/stores/test'
import { lineasDeCodigo } from '@/utils/programadores'

const test = useTestStore()

const lineas = computed(() => lineasDeCodigo(test.caracteres))

/**
 * Misma convención que TestTexto: se pinta el carácter esperado y el rojo
 * marca el error. El cursor se coloca sobre el carácter que toca o al final de
 * la línea cuando lo siguiente es un salto de línea.
 */
const estilos = {
  [PENDIENTE]: 'text-pendiente',
  [CORRECTO]: 'text-correcto',
  [INCORRECTO]: 'text-incorrecto',
}

function lineaActiva(linea) {
  const inicio = linea.caracteres[0]?.indice ?? linea.fin
  return test.indiceCursor >= inicio && test.indiceCursor <= linea.fin
}
</script>
