<template>
  <component
    :is="bloqueada ? 'div' : RouterLink"
    v-bind="bloqueada ? {} : { to: `/lecciones/${leccion.id}` }"
    class="block rounded-lg border border-borde p-4 transition-colors"
    :class="bloqueada ? 'cursor-not-allowed opacity-45' : 'hover:border-acento/50 hover:bg-panel'"
  >
    <div class="flex items-start justify-between gap-3">
      <span class="font-mono text-xs text-tenue">{{ numero }}</span>
      <Estrellas :estrellas="leccion.estrellas" />
    </div>

    <h2 class="mt-2 font-medium">{{ leccion.titulo }}</h2>
    <p class="mt-1 text-xs text-tenue">{{ estado }}</p>
  </component>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import Estrellas from './Estrellas.vue'

const props = defineProps({
  leccion: { type: Object, required: true },
  bloqueada: { type: Boolean, default: false },
})

/** Dos cifras siempre, para que la columna quede alineada. */
const numero = computed(() => String(props.leccion.nivel).padStart(2, '0'))

const estado = computed(() => {
  if (props.bloqueada) return 'Termina la lección anterior para desbloquearla.'
  if (props.leccion.estrellas >= props.leccion.estrellas_min) return 'Superada'
  if (props.leccion.completada) return 'Repite para superarla.'
  return 'Pendiente'
})
</script>
