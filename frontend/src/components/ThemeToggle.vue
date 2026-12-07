<template>
  <button
    type="button"
    class="rounded-md p-2 transition-colors"
    :class="esOscuro ? 'text-tenue hover:bg-panel hover:text-texto' : 'text-texto'"
    :aria-label="etiqueta"
    :title="etiqueta"
    @click="tema.alternar"
  >
    <!-- Se muestra el icono de la acción contraria: si estamos en oscuro, ofrezco volver a claro. -->
    <svg
      v-if="esOscuro"
      class="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path
        d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
      />
    </svg>

    <svg
      v-else
      class="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'

import { useTemaStore } from '@/stores/tema'

const tema = useTemaStore()

// storeToRefs conserva la reactividad; si desestructuramos el store directamente
// con `const { esOscuro } = tema` obtendríamos un booleano congelado.
const { esOscuro } = storeToRefs(tema)

const etiqueta = computed(() =>
  esOscuro.value ? 'Activar modo claro' : 'Activar modo oscuro',
)
</script>
