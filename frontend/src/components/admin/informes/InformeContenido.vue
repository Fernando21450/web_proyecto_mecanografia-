<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="font-mono text-xl font-bold">Contenido</h2>
        <p class="mt-1 text-sm text-tenue">{{ datos.periodo.etiqueta }}</p>
      </div>
    </div>

    <TarjetasInforme class="mt-6" :tarjetas="tarjetas" />

    <p class="mt-3 text-xs text-tenue">
      «Completadas en el periodo» cuenta la primera vez que cada cuenta completó la lección. La
      tasa de superación usa el mínimo de estrellas actual de la lección.
    </p>

    <div class="mt-10 rounded-lg border border-borde p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="font-mono text-lg font-bold">Lecciones más completadas</h3>
          <p class="mt-1 text-sm text-tenue">
            Las diez lecciones con más completadas. Las retiradas se conservan y se marcan.
          </p>
        </div>

        <div class="flex flex-wrap items-end gap-2">
          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-tenue">Vista</span>
            <select
              v-model="vistaLecciones"
              class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
            >
              <option v-for="opcion in VISTAS_LECCIONES" :key="opcion.valor" :value="opcion.valor">
                {{ opcion.etiqueta }}
              </option>
            </select>
          </label>

          <button
            type="button"
            class="rounded-md border border-borde px-3 py-2 text-xs font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="datos.serie.length === 0"
            @click="exportarSerie"
          >
            Exportar detalle diario
          </button>
        </div>
      </div>

      <p v-if="!hayLeccionesGrafica" class="mt-6 text-sm text-tenue">
        {{ mensajeGrafica }}
      </p>

      <GraficaBarras
        v-else
        class="mt-4"
        horizontal
        :valores="valoresGrafica"
        :etiquetas="etiquetasGrafica"
        nombre="Lecciones más completadas"
      />
    </div>

    <div class="mt-10 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 class="font-mono text-lg font-bold">Lecciones</h3>
        <p class="mt-1 text-sm text-tenue">
          Incluye las retiradas para conservar el histórico. Las completadas son primeras
          completadas, no cada intento.
          <span v-if="sinCompletar > 0" class="mt-1 block">
            Lecciones activas sin completadas históricas:
            {{ formatearNumero(sinCompletar) }}.
          </span>
        </p>
      </div>

      <button
        type="button"
        class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="datos.lecciones.length === 0"
        @click="exportarLecciones"
      >
        Exportar CSV
      </button>
    </div>

    <p
      v-if="datos.lecciones.length === 0"
      class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
    >
      No hay lecciones.
    </p>

    <div v-else class="mt-3 overflow-x-auto rounded-lg border border-borde">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-borde text-xs text-tenue">
          <tr>
            <th class="px-4 py-3 font-medium">Nivel</th>
            <th class="px-4 py-3 font-medium">Lección</th>
            <th class="px-4 py-3 font-medium">Estado</th>
            <th class="px-4 py-3 text-right font-medium">Completadas en el periodo</th>
            <th class="px-4 py-3 text-right font-medium">Completadas históricas</th>
            <th class="px-4 py-3 text-right font-medium">Estrellas</th>
            <th class="px-4 py-3 text-right font-medium">Superación</th>
            <th class="px-4 py-3 font-medium">Actualizada</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-borde">
          <tr v-for="fila in datos.lecciones" :key="fila.id">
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
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearNumero(fila.completadasPeriodo) }}
            </td>
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearNumero(fila.completadasHistoricas) }}
            </td>
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearDecimal(fila.estrellasMedia, 2) }}
            </td>
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearDecimal(fila.tasaSuperacion, 1) }} %
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-xs text-tenue">
              {{ formatearFechaHora(fila.updated_at) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="mt-10 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 class="font-mono text-lg font-bold">Fragmentos</h3>
        <p class="mt-1 text-sm text-tenue">
          Inventario por lenguaje. No hay historial de uso de fragmentos, así que este informe no
          inventa un ranking de los más usados.
        </p>
      </div>

      <button
        type="button"
        class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="datos.fragmentos.length === 0"
        @click="exportarFragmentos"
      >
        Exportar CSV
      </button>
    </div>

    <p
      v-if="datos.fragmentos.length === 0"
      class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
    >
      No hay fragmentos.
    </p>

    <div v-else class="mt-3 overflow-x-auto rounded-lg border border-borde">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-borde text-xs text-tenue">
          <tr>
            <th class="px-4 py-3 font-medium">Lenguaje</th>
            <th class="px-4 py-3 text-right font-medium">Total</th>
            <th class="px-4 py-3 text-right font-medium">Publicados</th>
            <th class="px-4 py-3 text-right font-medium">Retirados</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-borde">
          <tr v-for="fila in datos.fragmentos" :key="fila.lenguaje">
            <td class="px-4 py-3">{{ fila.nombre }}</td>
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearNumero(fila.total) }}
            </td>
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearNumero(fila.activos) }}
            </td>
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearNumero(fila.retirados) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

import GraficaBarras from '@/components/estadisticas/GraficaBarras.vue'
import TarjetasInforme from '@/components/admin/informes/TarjetasInforme.vue'
import {
  clasesPublicacion,
  etiquetaPublicacion,
  formatearDecimal,
  formatearFechaHora,
  formatearNumero,
} from '@/utils/admin'
import {
  descargarCsv,
  leccionesSinCompletar,
  topLecciones,
} from '@/utils/informes'

const props = defineProps({
  datos: { type: Object, required: true },
})

const VISTAS_LECCIONES = [
  { valor: 'periodo', etiqueta: 'Periodo' },
  { valor: 'historico', etiqueta: 'Histórico' },
]

const vistaLecciones = ref('periodo')

const campoLecciones = computed(() =>
  vistaLecciones.value === 'periodo' ? 'completadasPeriodo' : 'completadasHistoricas',
)

const leccionesGrafica = computed(() =>
  topLecciones(props.datos.lecciones, campoLecciones.value).map((fila) => ({
    etiqueta: fila.activa ? fila.titulo : `Retirada · ${fila.titulo}`,
    valor: Number(fila[campoLecciones.value]) || 0,
  })),
)

const hayLeccionesGrafica = computed(() => leccionesGrafica.value.length > 0)
const valoresGrafica = computed(() => leccionesGrafica.value.map((fila) => fila.valor))
const etiquetasGrafica = computed(() => leccionesGrafica.value.map((fila) => fila.etiqueta))

const mensajeGrafica = computed(() => {
  if (props.datos.lecciones.length === 0) return 'No hay lecciones.'
  if (vistaLecciones.value === 'periodo') {
    return 'No hay completadas en este periodo. Cambia a Histórico para ver el acumulado.'
  }
  return 'Ninguna lección tiene completadas históricas.'
})

const sinCompletar = computed(() => leccionesSinCompletar(props.datos.lecciones))

const tarjetas = computed(() => {
  const resumen = props.datos.resumen
  return [
    { etiqueta: 'Lecciones publicadas', valor: resumen.leccionesActivas },
    { etiqueta: 'Lecciones retiradas', valor: resumen.leccionesRetiradas },
    { etiqueta: 'Fragmentos publicados', valor: resumen.fragmentosActivos },
    { etiqueta: 'Fragmentos retirados', valor: resumen.fragmentosRetirados },
    { etiqueta: 'Completadas en el periodo', valor: resumen.completadasPeriodo },
  ]
})

const COLUMNAS_SERIE = [
  { etiqueta: 'Fecha', valor: (fila) => fila.fecha },
  { etiqueta: 'Lecciones completadas', valor: (fila) => formatearNumero(fila.leccionesCompletadas) },
]

const COLUMNAS_LECCIONES = [
  { etiqueta: 'Nivel', valor: (fila) => fila.nivel },
  { etiqueta: 'Lección', valor: (fila) => fila.titulo },
  { etiqueta: 'Estado', valor: (fila) => etiquetaPublicacion(fila.activa, true) },
  { etiqueta: 'Completadas en el periodo', valor: (fila) => formatearNumero(fila.completadasPeriodo) },
  {
    etiqueta: 'Completadas históricas',
    valor: (fila) => formatearNumero(fila.completadasHistoricas),
  },
  { etiqueta: 'Estrellas medias', valor: (fila) => formatearDecimal(fila.estrellasMedia, 2) },
  {
    etiqueta: 'Tasa de superación',
    valor: (fila) => `${formatearDecimal(fila.tasaSuperacion, 1)} %`,
  },
  { etiqueta: 'Actualizada', valor: (fila) => formatearFechaHora(fila.updated_at) },
]

const COLUMNAS_FRAGMENTOS = [
  { etiqueta: 'Lenguaje', valor: (fila) => fila.nombre },
  { etiqueta: 'Total', valor: (fila) => formatearNumero(fila.total) },
  { etiqueta: 'Publicados', valor: (fila) => formatearNumero(fila.activos) },
  { etiqueta: 'Retirados', valor: (fila) => formatearNumero(fila.retirados) },
]

function exportarSerie() {
  descargarCsv('contenido-completadas', COLUMNAS_SERIE, props.datos.serie)
}

function exportarLecciones() {
  descargarCsv('contenido-lecciones', COLUMNAS_LECCIONES, props.datos.lecciones)
}

function exportarFragmentos() {
  descargarCsv('contenido-fragmentos', COLUMNAS_FRAGMENTOS, props.datos.fragmentos)
}
</script>
