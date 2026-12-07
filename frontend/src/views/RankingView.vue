<template>
  <section>
    <h1 class="font-mono text-3xl font-bold">Ranking</h1>
    <p class="mt-3 max-w-prose text-tenue">
      Las mejores marcas de velocidad de la comunidad. Cada persona aparece una sola vez, con su
      mejor test dentro del filtro elegido.
    </p>

    <!-- Filtros -->
    <div class="mt-8 flex flex-wrap items-start gap-6">
      <div>
        <p class="text-xs text-tenue">Modo</p>
        <div class="mt-1 flex gap-1 rounded-md border border-borde p-1">
          <button
            v-for="opcion in MODOS"
            :key="opcion.valor"
            type="button"
            :aria-pressed="modo === opcion.valor"
            class="rounded px-3 py-1 text-sm transition-colors"
            :class="
              modo === opcion.valor
                ? 'bg-acento text-panel'
                : 'text-tenue hover:bg-panel hover:text-texto'
            "
            @click="cambiarModo(opcion.valor)"
          >
            {{ opcion.etiqueta }}
          </button>
        </div>
      </div>

      <div>
        <p class="text-xs text-tenue">Periodo</p>
        <div class="mt-1 flex gap-1 rounded-md border border-borde p-1">
          <button
            v-for="opcion in PERIODOS"
            :key="opcion.valor"
            type="button"
            :aria-pressed="periodo === opcion.valor"
            class="rounded px-3 py-1 text-sm transition-colors"
            :class="
              periodo === opcion.valor
                ? 'bg-acento text-panel'
                : 'text-tenue hover:bg-panel hover:text-texto'
            "
            @click="cambiarPeriodo(opcion.valor)"
          >
            {{ opcion.etiqueta }}
          </button>
        </div>
      </div>
    </div>

    <!-- Posición propia, aunque no caiga en la página que se está mirando. -->
    <div
      v-if="ranking.yo"
      class="mt-6 flex items-center gap-3 rounded-lg border border-acento/40 bg-panel px-5 py-4"
    >
      <span class="font-mono text-2xl font-bold">#{{ ranking.yo.posicion }}</span>
      <span class="text-sm text-tenue">
        Tu posición con
        <span class="font-mono text-texto">{{ ranking.yo.wpm }} WPM</span>
        ({{ ranking.yo.precision }}% de precisión).
      </span>
    </div>

    <p v-if="ranking.cargando" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="ranking.error" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ ranking.error }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="cargar"
      >
        Reintentar
      </button>
    </div>

    <p v-else-if="ranking.filas.length === 0" class="mt-8 max-w-prose text-tenue">
      {{ mensajeVacio }}
    </p>

    <template v-else>
      <div class="mt-6 overflow-x-auto rounded-lg border border-borde">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 text-right font-medium">#</th>
              <th class="px-4 py-3 font-medium">Usuario</th>
              <th class="px-4 py-3 text-right font-medium">WPM</th>
              <th class="px-4 py-3 text-right font-medium">Precisión</th>
              <th class="px-4 py-3 text-right font-medium">Consistencia</th>
              <th class="px-4 py-3 font-medium">Modo</th>
              <th class="px-4 py-3 font-medium">Fecha</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="fila in ranking.filas"
              :key="fila.usuario.id"
              class="border-b border-borde last:border-0"
              :class="esYo(fila) ? 'bg-panel' : ''"
            >
              <td class="px-4 py-3 text-right font-mono font-bold tabular-nums">
                {{ fila.posicion }}
              </td>
              <td class="px-4 py-3">
                <span :class="esYo(fila) ? 'font-medium text-acento' : ''">
                  {{ fila.usuario.username }}
                </span>
                <span v-if="esYo(fila)" class="ml-2 text-xs text-tenue">tú</span>
              </td>
              <td class="px-4 py-3 text-right font-mono text-lg font-bold tabular-nums">
                {{ fila.wpm }}
              </td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">{{ fila.precision }}%</td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">{{ fila.consistencia }}%</td>
              <td class="px-4 py-3 capitalize">{{ fila.modo }}</td>
              <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-tenue">
                {{ fecha(fila.created_at) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="ranking.paginacion.paginas > 1"
        class="mt-4 flex items-center justify-between"
      >
        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="pagina === 1 || ranking.cargando"
          @click="cambiarPagina(pagina - 1)"
        >
          Anterior
        </button>

        <span class="font-mono text-xs text-tenue">
          Página {{ pagina }} de {{ ranking.paginacion.paginas }}
        </span>

        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="pagina === ranking.paginacion.paginas || ranking.cargando"
          @click="cambiarPagina(pagina + 1)"
        >
          Siguiente
        </button>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

import { useAuthStore } from '@/stores/auth'
import { useRankingStore } from '@/stores/ranking'

const ranking = useRankingStore()
const auth = useAuthStore()

const MODOS = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'tiempo', etiqueta: 'Tiempo' },
  { valor: 'palabras', etiqueta: 'Palabras' },
]

const PERIODOS = [
  { valor: 'todo', etiqueta: 'Histórico' },
  { valor: 'semana', etiqueta: 'Semana' },
  { valor: 'mes', etiqueta: 'Mes' },
]

const modo = ref('todos')
const periodo = ref('todo')
const pagina = ref(1)

const mensajeVacio = computed(() =>
  modo.value !== 'todos' || periodo.value !== 'todo'
    ? 'No hay marcas con estos filtros.'
    : 'Todavía no hay marcas guardadas. Sé la primera persona en entrar.',
)

function esYo(fila) {
  return auth.usuario?.id === fila.usuario.id
}

function fecha(cadena) {
  return String(cadena).slice(0, 10)
}

function cargar() {
  return ranking.cargar({ modo: modo.value, periodo: periodo.value, pagina: pagina.value })
}

function cambiarModo(valor) {
  modo.value = valor
  pagina.value = 1
  cargar()
}

function cambiarPeriodo(valor) {
  periodo.value = valor
  pagina.value = 1
  cargar()
}

function cambiarPagina(nueva) {
  pagina.value = nueva
  cargar()
}

onMounted(cargar)
</script>
