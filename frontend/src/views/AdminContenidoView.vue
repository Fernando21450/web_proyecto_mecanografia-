<template>
  <section>
    <h1 class="font-mono text-3xl font-bold">Contenido</h1>
    <p class="mt-3 max-w-prose text-tenue">
      Lecciones y fragmentos de código. Lo retirado deja de verse en la web, pero conserva su
      histórico y puede volver a publicarse.
    </p>

    <AdminNav />

    <p v-if="admin.cargandoContenido" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="admin.errorContenido" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ admin.errorContenido }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="admin.cargarContenido()"
      >
        Reintentar
      </button>
    </div>

    <template v-else-if="contenido">
      <p
        v-if="admin.mensajeAccion"
        class="mt-6 rounded-md border border-correcto/40 bg-correcto/10 px-4 py-3 text-sm text-correcto"
      >
        {{ admin.mensajeAccion }}
      </p>

      <div class="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-mono text-xl font-bold">Lecciones</h2>
          <p class="mt-1 text-sm text-tenue">
            {{ formatearNumero(contenido.lecciones.length) }} en total ·
            {{ formatearNumero(leccionesPublicadas) }}
            {{ leccionesPublicadas === 1 ? 'publicada' : 'publicadas' }} ·
            {{ formatearNumero(leccionesRetiradas) }}
            {{ leccionesRetiradas === 1 ? 'retirada' : 'retiradas' }}
          </p>
        </div>

        <RouterLink
          :to="{ name: 'admin-contenido-leccion', query: { nivel: siguienteNivel } }"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
        >
          Crear lección
        </RouterLink>
      </div>

      <p
        v-if="contenido.lecciones.length === 0"
        class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
      >
        Todavía no hay lecciones.
      </p>

      <div v-else class="mt-3 overflow-x-auto rounded-lg border border-borde">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 font-medium">Nivel</th>
              <th class="px-4 py-3 font-medium">Lección</th>
              <th class="px-4 py-3 font-medium">Estado</th>
              <th class="px-4 py-3 font-medium">Estrellas mín.</th>
              <th class="px-4 py-3 font-medium">Completada por</th>
              <th class="px-4 py-3 font-medium">Actualizada</th>
              <th class="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-borde">
            <tr v-for="fila in contenido.lecciones" :key="fila.id">
              <td class="px-4 py-3 font-mono tabular-nums">{{ fila.nivel }}</td>
              <td class="px-4 py-3">
                <RouterLink
                  :to="{ name: 'admin-contenido-leccion', params: { id: fila.id } }"
                  class="font-medium transition-colors hover:text-acento"
                >
                  {{ fila.titulo }}
                </RouterLink>
              </td>
              <td class="px-4 py-3">
                <span class="text-xs font-medium" :class="clasesPublicacion(fila.activa)">
                  {{ etiquetaPublicacion(fila.activa, true) }}
                </span>
              </td>
              <td class="px-4 py-3 font-mono tabular-nums">{{ fila.estrellas_min }}</td>
              <td class="px-4 py-3 font-mono tabular-nums">
                {{ formatearNumero(fila.completadas) }}
              </td>
              <td class="px-4 py-3 text-xs text-tenue">
                {{ formatearFechaHora(fila.updated_at) }}
              </td>
              <td class="px-4 py-3 text-right">
                <RouterLink
                  :to="{ name: 'admin-contenido-leccion', params: { id: fila.id } }"
                  class="text-xs text-tenue transition-colors hover:text-texto"
                >
                  Editar
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mt-12 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-mono text-xl font-bold">Fragmentos de código</h2>
          <p class="mt-1 text-sm text-tenue">
            {{ formatearNumero(contenido.fragmentos.length) }} en total ·
            {{ formatearNumero(fragmentosPublicados) }}
            {{ fragmentosPublicados === 1 ? 'publicado' : 'publicados' }} ·
            {{ formatearNumero(fragmentosRetirados) }}
            {{ fragmentosRetirados === 1 ? 'retirado' : 'retirados' }}
          </p>
        </div>

        <RouterLink
          :to="{ name: 'admin-contenido-fragmento' }"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
        >
          Crear fragmento
        </RouterLink>
      </div>

      <p
        v-if="contenido.fragmentos.length === 0"
        class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
      >
        Todavía no hay fragmentos.
      </p>

      <div v-else class="mt-3 overflow-x-auto rounded-lg border border-borde">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 font-medium">Id</th>
              <th class="px-4 py-3 font-medium">Lenguaje</th>
              <th class="px-4 py-3 font-medium">Nivel</th>
              <th class="px-4 py-3 font-medium">Título</th>
              <th class="px-4 py-3 font-medium">Estado</th>
              <th class="px-4 py-3 font-medium">Código</th>
              <th class="px-4 py-3 font-medium">Actualizado</th>
              <th class="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-borde">
            <tr v-for="fila in contenido.fragmentos" :key="fila.id">
              <td class="px-4 py-3 font-mono tabular-nums">{{ fila.id }}</td>
              <td class="px-4 py-3">{{ fila.lenguajeNombre }}</td>
              <td class="px-4 py-3 font-mono tabular-nums">{{ fila.nivel }}</td>
              <td class="px-4 py-3">
                <RouterLink
                  :to="{ name: 'admin-contenido-fragmento', params: { id: fila.id } }"
                  class="font-medium transition-colors hover:text-acento"
                >
                  {{ fila.titulo }}
                </RouterLink>
              </td>
              <td class="px-4 py-3">
                <span class="text-xs font-medium" :class="clasesPublicacion(fila.activo)">
                  {{ etiquetaPublicacion(fila.activo) }}
                </span>
              </td>
              <td class="px-4 py-3 text-xs text-tenue">
                {{ formatearNumero(fila.lineas) }} líneas ·
                {{ formatearNumero(fila.caracteres) }} caracteres
              </td>
              <td class="px-4 py-3 text-xs text-tenue">
                {{ formatearFechaHora(fila.updated_at) }}
              </td>
              <td class="px-4 py-3 text-right">
                <RouterLink
                  :to="{ name: 'admin-contenido-fragmento', params: { id: fila.id } }"
                  class="text-xs text-tenue transition-colors hover:text-texto"
                >
                  Editar
                </RouterLink>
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

import AdminNav from '@/components/admin/AdminNav.vue'
import { useAdminContenidoStore } from '@/stores/adminContenido'
import {
  clasesPublicacion,
  etiquetaPublicacion,
  formatearFechaHora,
  formatearNumero,
  primerNivelLibre,
} from '@/utils/admin'

const admin = useAdminContenidoStore()

const contenido = computed(() => admin.contenido)
const leccionesPublicadas = computed(
  () => contenido.value?.lecciones.filter((leccion) => leccion.activa).length ?? 0,
)
const leccionesRetiradas = computed(
  () => contenido.value?.lecciones.filter((leccion) => !leccion.activa).length ?? 0,
)
const fragmentosPublicados = computed(
  () => contenido.value?.fragmentos.filter((fragmento) => fragmento.activo).length ?? 0,
)
const fragmentosRetirados = computed(
  () => contenido.value?.fragmentos.filter((fragmento) => !fragmento.activo).length ?? 0,
)

/** Primer nivel libre, para proponerlo al crear la siguiente lección. */
const siguienteNivel = computed(() => primerNivelLibre(contenido.value?.lecciones ?? []))

onMounted(() => {
  admin.cargarContenido()
})
</script>
