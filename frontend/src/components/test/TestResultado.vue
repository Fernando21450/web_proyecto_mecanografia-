<template>
  <div v-if="test.resultado" class="max-w-prose">
    <h2 class="font-mono text-2xl font-bold">Test terminado</h2>

    <dl class="mt-6 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
      <div v-for="dato in datos" :key="dato.etiqueta">
        <dt class="text-xs text-tenue">{{ dato.etiqueta }}</dt>
        <dd class="mt-1 font-mono text-3xl font-bold tabular-nums">
          {{ dato.valor }}<span class="text-base font-normal text-tenue">{{ dato.unidad }}</span>
        </dd>
      </div>
    </dl>

    <p v-if="test.resultado.errores === 0" class="mt-6 text-correcto">
      Sin errores. Muy limpio.
    </p>
    <p v-else class="mt-6 text-tenue">
      Has fallado {{ test.resultado.errores }}
      {{ test.resultado.errores === 1 ? 'carácter' : 'caracteres' }}.
    </p>

    <!-- Estado del guardado: el test se manda al servidor nada más terminar. -->
    <p class="mt-4 text-sm" :class="claseGuardado">
      <template v-if="estadisticas.guardado === GUARDANDO">Guardando el resultado…</template>
      <template v-else-if="estadisticas.guardado === GUARDADO">
        Guardado en tu historial.
      </template>
      <template v-else-if="estadisticas.guardado === SIN_SESION">
        <RouterLink to="/login" class="underline hover:text-texto">Inicia sesión</RouterLink>
        para guardar tus tests.
      </template>
      <template v-else-if="estadisticas.guardado === ERROR_GUARDADO">
        No se pudo guardar el test.
      </template>
    </p>

    <!-- Logros desbloqueados por este test: el backend los evalúa al guardar. -->
    <div
      v-if="estadisticas.logrosNuevos.length"
      class="mt-6 rounded-lg border border-acento/40 bg-panel p-5"
    >
      <p class="font-mono text-sm font-bold text-acento">
        {{ estadisticas.logrosNuevos.length === 1 ? 'Nuevo logro' : 'Nuevos logros' }}
      </p>

      <ul class="mt-3 space-y-3">
        <li v-for="logro in estadisticas.logrosNuevos" :key="logro.codigo">
          <p class="text-sm font-medium">{{ logro.nombre }}</p>
          <p class="text-xs text-tenue">{{ logro.descripcion }}</p>
        </li>
      </ul>

      <RouterLink to="/perfil" class="mt-4 inline-block text-sm text-acento hover:underline">
        Ver todos mis logros
      </RouterLink>
    </div>

    <div class="mt-8 flex flex-wrap gap-3">
      <template v-if="auth.autenticado">
        <button
          type="button"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
          @click="test.reiniciar()"
        >
          Repetir con otro texto
        </button>
        <RouterLink
          to="/lecciones"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Practicar con lecciones
        </RouterLink>
        <RouterLink
          to="/teclado"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Ver análisis de teclado
        </RouterLink>
      </template>

      <template v-else>
        <RouterLink
          to="/registro"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
        >
          Crear cuenta para seguir
        </RouterLink>
        <RouterLink
          to="/ranking"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Ver ranking
        </RouterLink>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'

import {
  ERROR_GUARDADO,
  GUARDADO,
  GUARDANDO,
  SIN_SESION,
  useEstadisticasStore,
} from '@/stores/estadisticas'
import { useAuthStore } from '@/stores/auth'
import { useTestStore } from '@/stores/test'

const test = useTestStore()
const estadisticas = useEstadisticasStore()
const auth = useAuthStore()

const datos = computed(() => {
  const r = test.resultado
  if (!r) return []

  return [
    { etiqueta: 'Velocidad', valor: r.wpm, unidad: ' WPM' },
    { etiqueta: 'Precisión', valor: r.precision, unidad: ' %' },
    { etiqueta: 'Consistencia', valor: r.consistencia, unidad: ' %' },
    { etiqueta: 'Tiempo', valor: r.segundos, unidad: ' s' },
    { etiqueta: 'Caracteres', valor: r.caracteres, unidad: '' },
    { etiqueta: 'Errores', valor: r.errores, unidad: '' },
  ]
})

const claseGuardado = computed(() => {
  if (estadisticas.guardado === GUARDADO) return 'text-correcto'
  if (estadisticas.guardado === ERROR_GUARDADO) return 'text-incorrecto'
  return 'text-tenue'
})

// El componente solo se monta cuando el test está terminado, así que este es el
// único momento en que hay que guardar. Si el usuario repite, se desmonta y al
// terminar de nuevo se vuelve a montar.
onMounted(() => {
  if (test.resultado) {
    estadisticas.guardarResultado(test.resultado)
  }
})
</script>
