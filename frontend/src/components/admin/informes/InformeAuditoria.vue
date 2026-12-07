<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="font-mono text-xl font-bold">Auditoría</h2>
        <p class="mt-1 text-sm text-tenue">{{ datos.periodo.etiqueta }}</p>
      </div>
    </div>

    <TarjetasInforme class="mt-6" :tarjetas="tarjetas" />

    <p class="mt-3 text-xs text-tenue">
      Los totales y las agrupaciones cubren todo el periodo. La tabla de detalle muestra las
      últimas 100 acciones, de la más reciente a la más antigua.
    </p>

    <div class="mt-10 grid gap-6 lg:grid-cols-2">
      <div class="rounded-lg border border-borde">
        <div class="flex items-center justify-between gap-3 border-b border-borde px-5 py-4">
          <div>
            <h3 class="font-mono text-lg font-bold">Por acción</h3>
            <p class="mt-1 text-xs text-tenue">Volumen de cada tipo de acción.</p>
          </div>

          <button
            type="button"
            class="rounded-md border border-borde px-3 py-1.5 text-xs font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="datos.resumen.porAccion.length === 0"
            @click="exportarPorAccion"
          >
            CSV
          </button>
        </div>

        <p
          v-if="datos.resumen.porAccion.length === 0"
          class="px-5 py-6 text-sm text-tenue"
        >
          No hay acciones en este periodo.
        </p>

        <table v-else class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-5 py-3 font-medium">Acción</th>
              <th class="px-5 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-borde">
            <tr v-for="fila in datos.resumen.porAccion" :key="fila.accion">
              <td class="px-5 py-3">{{ describirAccion(fila.accion) }}</td>
              <td class="px-5 py-3 text-right font-mono tabular-nums">
                {{ formatearNumero(fila.total) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="rounded-lg border border-borde">
        <div class="border-b border-borde px-5 py-4">
          <h3 class="font-mono text-lg font-bold">Por administrador</h3>
          <p class="mt-1 text-xs text-tenue">Acciones registradas por cada cuenta del panel.</p>
        </div>

        <p v-if="datos.resumen.porAdmin.length === 0" class="px-5 py-6 text-sm text-tenue">
          No hay acciones en este periodo.
        </p>

        <table v-else class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-5 py-3 font-medium">Administrador</th>
              <th class="px-5 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-borde">
            <tr v-for="fila in datos.resumen.porAdmin" :key="fila.admin?.id ?? 'sistema'">
              <td class="px-5 py-3">
                <RouterLink
                  v-if="fila.admin"
                  :to="`/admin/usuarios/${fila.admin.id}`"
                  class="font-mono font-medium text-texto hover:text-acento"
                >
                  {{ fila.admin.username }}
                </RouterLink>
                <span v-else class="text-tenue">Sistema</span>
              </td>
              <td class="px-5 py-3 text-right font-mono tabular-nums">
                {{ formatearNumero(fila.total) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="mt-10 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 class="font-mono text-lg font-bold">Últimas acciones</h3>
        <p class="mt-1 text-sm text-tenue">
          {{ formatearNumero(datos.acciones.length) }}
          {{ datos.acciones.length === 1 ? 'acción mostrada' : 'acciones mostradas' }}
        </p>
      </div>

      <button
        type="button"
        class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="datos.acciones.length === 0"
        @click="exportarAcciones"
      >
        Exportar CSV
      </button>
    </div>

    <p
      v-if="datos.acciones.length === 0"
      class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
    >
      No hay acciones que mostrar en este periodo.
    </p>

    <div v-else class="mt-3 overflow-hidden rounded-lg border border-borde">
      <div class="max-h-[32rem] overflow-auto">
        <table class="w-full text-left text-sm">
          <thead class="sticky top-0 border-b border-borde bg-panel text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 font-medium">Fecha</th>
              <th class="px-4 py-3 font-medium">Administrador</th>
              <th class="px-4 py-3 font-medium">Acción</th>
              <th class="px-4 py-3 font-medium">Objetivo</th>
              <th class="px-4 py-3 font-medium">Detalle</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-borde">
            <tr v-for="accion in datos.acciones" :key="accion.id">
              <td class="whitespace-nowrap px-4 py-3 text-xs text-tenue">
                {{ formatearFechaHora(accion.created_at) }}
              </td>
              <td class="px-4 py-3">
                <RouterLink
                  v-if="accion.admin"
                  :to="`/admin/usuarios/${accion.admin.id}`"
                  class="font-mono text-xs font-medium text-texto hover:text-acento"
                >
                  {{ accion.admin.username }}
                </RouterLink>
                <span v-else class="text-xs text-tenue">Sistema</span>
              </td>
              <td class="whitespace-nowrap px-4 py-3">{{ describirAccion(accion.accion) }}</td>
              <td class="px-4 py-3">
                <RouterLink
                  v-if="rutaObjetivo(accion.objetivo)"
                  :to="rutaObjetivo(accion.objetivo)"
                  class="text-xs font-medium text-texto hover:text-acento"
                >
                  {{ etiquetaObjetivo(accion.objetivo) }}
                </RouterLink>
                <span v-else class="text-xs text-tenue">{{ etiquetaObjetivo(accion.objetivo) }}</span>
              </td>
              <td class="px-4 py-3 text-xs text-tenue">{{ detalleAccion(accion.detalles) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

import TarjetasInforme from '@/components/admin/informes/TarjetasInforme.vue'
import {
  describirAccion,
  detalleAccion,
  formatearFechaHora,
  formatearNumero,
  rutaObjetivo,
} from '@/utils/admin'
import { descargarCsv } from '@/utils/informes'

const props = defineProps({
  datos: { type: Object, required: true },
})

const tarjetas = computed(() => [
  { etiqueta: 'Acciones', valor: props.datos.resumen.total },
  { etiqueta: 'Tipos de acción', valor: props.datos.resumen.porAccion.length },
  { etiqueta: 'Administradores', valor: props.datos.resumen.porAdmin.length },
  { etiqueta: 'Últimas mostradas', valor: props.datos.acciones.length },
])

function etiquetaObjetivo(objetivo) {
  if (!objetivo) return '—'
  return objetivo.etiqueta ?? objetivo.username ?? '—'
}

const COLUMNAS_POR_ACCION = [
  { etiqueta: 'Acción', valor: (fila) => describirAccion(fila.accion) },
  { etiqueta: 'Total', valor: (fila) => formatearNumero(fila.total) },
]

const COLUMNAS_ACCIONES = [
  { etiqueta: 'Fecha', valor: (fila) => formatearFechaHora(fila.created_at) },
  { etiqueta: 'Administrador', valor: (fila) => fila.admin?.username ?? 'Sistema' },
  { etiqueta: 'Acción', valor: (fila) => describirAccion(fila.accion) },
  { etiqueta: 'Objetivo', valor: (fila) => etiquetaObjetivo(fila.objetivo) },
  { etiqueta: 'Detalle', valor: (fila) => detalleAccion(fila.detalles) },
]

function exportarPorAccion() {
  descargarCsv('auditoria-por-accion', COLUMNAS_POR_ACCION, props.datos.resumen.porAccion)
}

function exportarAcciones() {
  descargarCsv('auditoria-acciones', COLUMNAS_ACCIONES, props.datos.acciones)
}
</script>
