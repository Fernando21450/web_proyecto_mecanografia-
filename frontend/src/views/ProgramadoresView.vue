<template>
  <section>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-mono text-3xl font-bold">Programadores</h1>
        <p class="mt-3 max-w-prose text-tenue">
          Fragmentos reales de código para practicar los símbolos que más cuestan: llaves,
          corchetes, comillas, punto y coma y tabulación. Elige un lenguaje y teclea el texto
          tal cual.
        </p>
      </div>

      <p class="max-w-xs text-sm text-tenue">
        El avance de cada práctica se guarda en tu perfil y aparece en tu resumen.
      </p>
    </div>

    <div
      v-if="programadores.cargandoProgreso"
      class="mt-8 font-mono text-sm text-tenue"
    >
      Cargando tu progreso…
    </div>

    <div
      v-else-if="programadores.errorProgreso"
      class="mt-8 max-w-prose rounded-lg border border-borde p-4"
    >
      <p class="text-sm text-tenue">
        No se pudo cargar tu progreso de programadores.
      </p>
      <button
        type="button"
        class="mt-3 rounded-md border border-borde px-3 py-1.5 text-sm font-medium transition-colors hover:bg-panel"
        @click="programadores.cargarProgreso()"
      >
        Reintentar progreso
      </button>
    </div>

    <div
      v-else-if="programadores.progreso"
      class="mt-8 max-w-prose rounded-lg border border-borde p-5"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 class="font-mono text-lg font-bold">Tu progreso</h2>
          <p class="mt-1 text-sm text-tenue">
            {{ progreso.completados }} de {{ progreso.totalFragmentos }} fragmentos completados
          </p>
        </div>
        <p class="font-mono text-xl font-bold tabular-nums">{{ progreso.porcentaje }}%</p>
      </div>

      <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-borde">
        <div
          class="h-full bg-acento transition-[width]"
          :style="{ width: `${progreso.porcentaje}%` }"
        />
      </div>

      <dl class="mt-4 grid grid-cols-3 gap-4 text-sm">
        <div>
          <dt class="text-xs text-tenue">Prácticas</dt>
          <dd class="mt-1 font-mono text-lg font-bold tabular-nums">{{ progreso.intentos }}</dd>
        </div>
        <div>
          <dt class="text-xs text-tenue">Mejor WPM</dt>
          <dd class="mt-1 font-mono text-lg font-bold tabular-nums">{{ progreso.mejorWpm }}</dd>
        </div>
        <div>
          <dt class="text-xs text-tenue">Mejor precisión</dt>
          <dd class="mt-1 font-mono text-lg font-bold tabular-nums">
            {{ progreso.mejorPrecision }}%
          </dd>
        </div>
      </dl>

      <div v-if="progreso.recientes.length" class="mt-5 border-t border-borde pt-4">
        <p class="text-xs text-tenue">Últimos fragmentos practicados</p>
        <ul class="mt-2 space-y-1 text-sm">
          <li
            v-for="fragmento in progreso.recientes"
            :key="fragmento.id"
            class="flex flex-wrap items-baseline justify-between gap-2"
          >
            <span>{{ fragmento.titulo }}</span>
            <span class="font-mono text-xs text-tenue">
              {{ fragmento.intentos }} {{ fragmento.intentos === 1 ? 'intento' : 'intentos' }}
              · {{ fragmento.mejorWpm }} WPM
            </span>
          </li>
        </ul>
      </div>

      <RouterLink to="/estadisticas" class="mt-4 inline-block text-sm text-acento hover:underline">
        Ver resumen completo
      </RouterLink>
    </div>

    <p v-if="programadores.cargando" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="programadores.error" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ programadores.error }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="programadores.cargarCatalogo()"
      >
        Reintentar
      </button>
    </div>

    <template v-else>
      <div class="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filtrar por lenguaje">
        <button
          v-for="lenguaje in filtros"
          :key="lenguaje.id"
          type="button"
          class="rounded-full border px-3 py-1 text-sm transition-colors"
          :class="
            lenguajeActivo === lenguaje.id
              ? 'border-acento bg-acento text-panel'
              : 'border-borde text-tenue hover:border-acento/40 hover:text-texto'
          "
          :aria-pressed="lenguajeActivo === lenguaje.id"
          @click="lenguajeActivo = lenguaje.id"
        >
          {{ lenguaje.nombre }}
          <span class="font-mono text-xs opacity-70">{{ lenguaje.total }}</span>
        </button>
      </div>

      <p v-if="filtrados.length === 0" class="mt-8 text-tenue">
        No hay fragmentos para este lenguaje.
      </p>

      <div v-else class="mt-6 grid gap-4 lg:grid-cols-2">
        <article
          v-for="fragmento in filtrados"
          :key="fragmento.id"
          class="flex flex-col rounded-lg border border-borde p-5 transition-colors hover:border-acento/40"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded border border-borde px-2 py-0.5 font-mono text-xs text-tenue">
              {{ fragmento.lenguajeNombre }}
            </span>
            <span
              class="rounded border px-2 py-0.5 text-xs"
              :class="clasesNivel[fragmento.nivel]"
            >
              {{ fragmento.nivelTexto }}
            </span>
          </div>

          <h2 class="mt-3 font-mono text-lg font-bold">{{ fragmento.titulo }}</h2>
          <p class="mt-2 text-sm text-tenue">{{ fragmento.descripcion }}</p>

          <code class="mt-4 block truncate rounded border border-borde bg-panel px-3 py-2 font-mono text-xs text-tenue">
            {{ fragmento.vistaPrevia }}
          </code>

          <div class="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5 text-xs text-tenue">
            <span class="font-mono">
              {{ fragmento.lineas }} líneas · {{ fragmento.caracteres }} caracteres
            </span>
            <RouterLink
              :to="`/programadores/${fragmento.id}`"
              class="rounded-md border border-borde px-3 py-1.5 text-sm font-medium text-texto transition-colors hover:bg-panel"
            >
              Practicar
            </RouterLink>
          </div>
        </article>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

import { useProgramadoresStore } from '@/stores/programadores'
import { filtrarFragmentos, TODOS } from '@/utils/programadores'

const programadores = useProgramadoresStore()

const lenguajeActivo = ref(TODOS)

const progreso = computed(
  () =>
    programadores.progreso ?? {
      completados: 0,
      totalFragmentos: 0,
      porcentaje: 0,
      intentos: 0,
      mejorWpm: 0,
      mejorPrecision: 0,
      recientes: [],
    },
)

const filtros = computed(() => [
  { id: TODOS, nombre: 'Todos', total: programadores.fragmentos.length },
  ...programadores.lenguajes,
])

const filtrados = computed(() =>
  filtrarFragmentos(programadores.fragmentos, lenguajeActivo.value),
)

const clasesNivel = {
  1: 'border-correcto/30 text-correcto',
  2: 'border-acento/30 text-acento',
  3: 'border-incorrecto/30 text-incorrecto',
}

onMounted(() => {
  programadores.cargarCatalogo()
  programadores.cargarProgreso()
})
</script>
