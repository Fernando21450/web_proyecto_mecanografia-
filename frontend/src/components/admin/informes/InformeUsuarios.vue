<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="font-mono text-xl font-bold">Usuarios</h2>
        <p class="mt-1 text-sm text-tenue">{{ datos.periodo.etiqueta }}</p>
      </div>

      <button
        type="button"
        class="rounded-md border border-borde px-3 py-1.5 text-xs font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="datos.serie.length === 0"
        @click="exportarAltas"
      >
        Exportar altas
      </button>
    </div>

    <TarjetasInforme class="mt-6" :tarjetas="tarjetas" />

    <p class="mt-3 text-xs text-tenue">
      El total, los bloqueados y los administradores son el estado actual. Las altas y los
      usuarios activos corresponden al periodo elegido.
    </p>

    <div v-if="datos.mejores.length" class="mt-10 rounded-lg border border-borde p-6">
      <h3 class="font-mono text-lg font-bold">Mejor WPM por usuario</h3>
      <p class="mt-1 text-sm text-tenue">
        Solo cuentas activas. Se muestran las diez mejores marcas del periodo.
      </p>

      <GraficaBarras
        class="mt-4"
        horizontal
        :valores="mejoresWpm"
        :etiquetas="etiquetasMejores"
        unidad=" WPM"
        nombre="Mejor WPM por usuario"
      />
    </div>

    <div class="mt-10 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 class="font-mono text-lg font-bold">Mejores marcas del periodo</h3>
        <p class="mt-1 text-sm text-tenue">
          Solo cuentas activas. Cada persona aparece con su mejor test dentro del periodo.
        </p>
      </div>

      <button
        type="button"
        class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="datos.mejores.length === 0"
        @click="exportarMejores"
      >
        Exportar CSV
      </button>
    </div>

    <p
      v-if="datos.mejores.length === 0"
      class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
    >
      No hay marcas que mostrar en este periodo.
    </p>

    <div v-else class="mt-3 overflow-x-auto rounded-lg border border-borde">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-borde text-xs text-tenue">
          <tr>
            <th class="px-4 py-3 font-medium">Cuenta</th>
            <th class="px-4 py-3 text-right font-medium">Mejor WPM</th>
            <th class="px-4 py-3 text-right font-medium">Tests</th>
            <th class="px-4 py-3 font-medium">Último test</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-borde">
          <tr v-for="fila in datos.mejores" :key="fila.id">
            <td class="px-4 py-3">
              <RouterLink
                :to="`/admin/usuarios/${fila.id}`"
                class="font-mono font-medium text-texto hover:text-acento"
              >
                {{ fila.username }}
              </RouterLink>
            </td>
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearNumero(fila.mejorWpm) }}
            </td>
            <td class="px-4 py-3 text-right font-mono tabular-nums">
              {{ formatearNumero(fila.tests) }}
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-xs text-tenue">
              {{ formatearFechaHora(fila.ultimoTestAt) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

import GraficaBarras from '@/components/estadisticas/GraficaBarras.vue'
import TarjetasInforme from '@/components/admin/informes/TarjetasInforme.vue'
import { formatearFechaHora, formatearNumero } from '@/utils/admin'
import { descargarCsv } from '@/utils/informes'

const props = defineProps({
  datos: { type: Object, required: true },
})

const tarjetas = computed(() => {
  const resumen = props.datos.resumen
  return [
    { etiqueta: 'Cuentas', valor: resumen.total },
    { etiqueta: 'Altas del periodo', valor: resumen.nuevos },
    { etiqueta: 'Usuarios activos', valor: resumen.activos },
    { etiqueta: 'Bloqueados', valor: resumen.bloqueados },
    { etiqueta: 'Administradores', valor: resumen.administradores },
  ]
})

const etiquetasMejores = computed(() => props.datos.mejores.map((fila) => fila.username))
const mejoresWpm = computed(() => props.datos.mejores.map((fila) => fila.mejorWpm))

const COLUMNAS_ALTAS = [
  { etiqueta: 'Fecha', valor: (fila) => fila.fecha },
  { etiqueta: 'Altas', valor: (fila) => formatearNumero(fila.altas) },
]

const COLUMNAS_MEJORES = [
  { etiqueta: 'Cuenta', valor: (fila) => fila.username },
  { etiqueta: 'Mejor WPM', valor: (fila) => formatearNumero(fila.mejorWpm) },
  { etiqueta: 'Tests', valor: (fila) => formatearNumero(fila.tests) },
  { etiqueta: 'Último test', valor: (fila) => formatearFechaHora(fila.ultimoTestAt) },
]

function exportarAltas() {
  descargarCsv('usuarios-altas', COLUMNAS_ALTAS, props.datos.serie)
}

function exportarMejores() {
  descargarCsv('usuarios-mejores', COLUMNAS_MEJORES, props.datos.mejores)
}
</script>
