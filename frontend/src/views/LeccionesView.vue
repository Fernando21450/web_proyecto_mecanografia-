<template>
  <section>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-mono text-3xl font-bold">Lecciones</h1>
        <p class="mt-3 max-w-prose text-tenue">
          Lecciones progresivas que van de la fila <span class="font-mono">asdf</span> a párrafos
          de español normal. Poco a poco entran la ñ, las tildes, la diéresis y los signos de
          apertura.
        </p>
      </div>

      <RouterLink
        v-if="continuar"
        :to="`/lecciones/${continuar.id}`"
        class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
      >
        {{ auth.autenticado ? 'Continuar' : 'Empezar' }}
      </RouterLink>
    </div>

    <!-- Progreso: solo tiene sentido con sesión, porque sin ella no se guarda. -->
    <div v-if="auth.autenticado && lecciones.lecciones.length" class="mt-8 max-w-prose">
      <div class="flex items-baseline justify-between gap-4 text-sm">
        <p class="text-tenue">
          <span class="font-mono text-texto">{{ resumen.superadas }}</span> de
          {{ resumen.total }} superadas
        </p>
        <p class="font-mono text-xs text-tenue">
          {{ resumen.estrellas }} / {{ resumen.estrellasPosibles }} estrellas
        </p>
      </div>
      <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-borde">
        <div class="h-full bg-acento transition-[width]" :style="{ width: `${porcentaje}%` }" />
      </div>
    </div>

    <p v-else-if="!auth.autenticado" class="mt-6 max-w-prose text-sm text-tenue">
      <RouterLink to="/login" class="underline hover:text-texto">Inicia sesión</RouterLink>
      o
      <RouterLink to="/registro" class="underline hover:text-texto">crea una cuenta</RouterLink>
      para guardar tus estrellas y desbloquear las lecciones.
    </p>

    <p v-if="lecciones.cargando" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="lecciones.error" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ lecciones.error }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="lecciones.cargar()"
      >
        Reintentar
      </button>
    </div>

    <ol v-else class="mt-8 grid gap-3 lg:grid-cols-2">
      <li v-for="leccion in conBloqueos" :key="leccion.id">
        <TarjetaLeccion :leccion="leccion" :bloqueada="leccion.bloqueada" />
      </li>
    </ol>
  </section>
</template>

<script setup>
import { computed, onMounted } from 'vue'

import TarjetaLeccion from '@/components/lecciones/TarjetaLeccion.vue'
import { useAuthStore } from '@/stores/auth'
import { useLeccionesStore } from '@/stores/lecciones'
import { calcularBloqueos, resumenProgreso } from '@/utils/lecciones'

const auth = useAuthStore()
const lecciones = useLeccionesStore()

const conBloqueos = computed(() => calcularBloqueos(lecciones.lecciones, auth.autenticado))
const resumen = computed(() => resumenProgreso(lecciones.lecciones))

const porcentaje = computed(() =>
  resumen.value.total === 0
    ? 0
    : Math.round((resumen.value.superadas / resumen.value.total) * 100),
)

/** La siguiente que toca: primera abierta que aún no está superada. */
const continuar = computed(
  () => conBloqueos.value.find((leccion) => !leccion.bloqueada && !leccion.superada) ?? null,
)

onMounted(() => lecciones.cargar())
</script>
