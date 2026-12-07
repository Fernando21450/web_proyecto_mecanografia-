<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="font-mono text-xl font-bold">Actividad</h2>
        <p class="mt-1 text-sm text-tenue">{{ datos.periodo.etiqueta }}</p>
      </div>
    </div>

    <TarjetasInforme class="mt-6" :tarjetas="tarjetas" />

    <div class="mt-10 rounded-lg border border-borde p-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="font-mono text-lg font-bold">{{ tituloGrafica }}</h3>
          <p v-if="notaMetrica" class="mt-1 text-xs text-tenue">{{ notaMetrica }}</p>
        </div>

        <label class="flex items-center gap-2 text-xs text-tenue">
          <span>Métrica</span>
          <select
            v-model="metrica"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          >
            <option v-for="opcion in OPCIONES_METRICA" :key="opcion.valor" :value="opcion.valor">
              {{ opcion.etiqueta }}
            </option>
          </select>
        </label>
      </div>

      <p v-if="!hayActividadPeriodo" class="mt-6 text-sm text-tenue">
        No hay actividad en este periodo.
      </p>

      <p
        v-else-if="!puedeGraficarseSerie(datos.serie)"
        class="mt-6 max-w-prose rounded-md border border-borde p-4 text-sm text-tenue"
      >
        El rango es demasiado largo para la gráfica; usa un periodo más corto. El detalle completo
        sigue en la tabla y el CSV.
      </p>

      <p v-else-if="!hayDatosMetrica" class="mt-6 text-sm text-tenue">
        {{ mensajeSinDatosMetrica }}
      </p>

      <GraficaBarras
        v-else
        class="mt-6"
        :valores="valoresGrafica"
        :etiquetas="etiquetasGrafica"
        :unidad="unidadGrafica"
        :decimales="decimalesGrafica"
        :nombre="`Actividad: ${etiquetaMetrica}`"
      />
    </div>

    <template v-if="hayActividadPeriodo">
      <div class="mt-10 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 class="font-mono text-lg font-bold">{{ tituloDetalle }}</h3>
          <p class="mt-1 text-sm text-tenue">
            {{ etiquetaCantidadPeriodos(datos.serie.length, datos.periodo.granularidad) }}
          </p>
        </div>

        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="datos.serie.length === 0"
          @click="exportarSerie"
        >
          Exportar CSV
        </button>
      </div>

      <p
        v-if="datos.serie.length === 0"
        class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
      >
        No hay datos que exportar.
      </p>

      <div v-else class="mt-3 overflow-hidden rounded-lg border border-borde">
        <div class="max-h-[28rem] overflow-auto">
          <table class="w-full text-left text-sm">
            <thead class="sticky top-0 border-b border-borde bg-panel text-xs text-tenue">
              <tr>
                <th class="px-4 py-3 font-medium">Fecha</th>
                <th class="px-4 py-3 text-right font-medium">Tests</th>
                <th class="px-4 py-3 text-right font-medium">Usuarios activos</th>
                <th class="px-4 py-3 text-right font-medium">Altas</th>
                <th class="px-4 py-3 text-right font-medium">Lecciones</th>
                <th class="px-4 py-3 text-right font-medium">WPM medio</th>
                <th class="px-4 py-3 text-right font-medium">Precisión media</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-borde">
              <tr v-for="fila in datos.serie" :key="fila.fecha">
                <td class="whitespace-nowrap px-4 py-3 text-xs text-tenue">
                  {{ formatearFecha(fila.fecha) }}
                </td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">
                  {{ formatearNumero(fila.tests) }}
                </td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">
                  {{ formatearNumero(fila.usuariosActivos) }}
                </td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">
                  {{ formatearNumero(fila.usuariosNuevos) }}
                </td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">
                  {{ formatearNumero(fila.leccionesCompletadas) }}
                </td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">
                  {{ fila.wpmMedio === null ? '—' : formatearDecimal(fila.wpmMedio, 1) }}
                </td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">
                  {{ fila.precisionMedia === null ? '—' : formatearDecimal(fila.precisionMedia, 1) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <div class="mt-10 rounded-lg border border-borde">
      <div class="border-b border-borde px-5 py-4">
        <h3 class="font-mono text-lg font-bold">Por modo</h3>
        <p class="mt-1 text-xs text-tenue">Tests, WPM medio y precisión media del periodo.</p>
      </div>

      <table class="w-full text-left text-sm">
        <thead class="border-b border-borde text-xs text-tenue">
          <tr>
            <th class="px-5 py-3 font-medium">Modo</th>
            <th class="px-5 py-3 text-right font-medium">Tests</th>
            <th class="px-5 py-3 text-right font-medium">WPM medio</th>
            <th class="px-5 py-3 text-right font-medium">Precisión media</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-borde">
          <tr v-for="fila in datos.porModo" :key="fila.modo">
            <td class="px-5 py-3">{{ fila.modo === 'tiempo' ? 'Tiempo' : 'Palabras' }}</td>
            <td class="px-5 py-3 text-right font-mono tabular-nums">
              {{ formatearNumero(fila.tests) }}
            </td>
            <td class="px-5 py-3 text-right font-mono tabular-nums">
              {{ formatearDecimal(fila.wpmMedio, 1) }}
            </td>
            <td class="px-5 py-3 text-right font-mono tabular-nums">
              {{ formatearDecimal(fila.precisionMedia, 1) }} %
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
import { formatearDecimal, formatearFecha, formatearNumero } from '@/utils/admin'
import {
  descargarCsv,
  etiquetaCantidadPeriodos,
  etiquetaFechaSerie,
  puedeGraficarseSerie,
  serieConDatos,
} from '@/utils/informes'

const props = defineProps({
  datos: { type: Object, required: true },
})

const OPCIONES_METRICA = [
  { valor: 'tests', etiqueta: 'Tests' },
  { valor: 'usuariosActivos', etiqueta: 'Usuarios activos' },
  { valor: 'usuariosNuevos', etiqueta: 'Altas' },
  { valor: 'leccionesCompletadas', etiqueta: 'Lecciones completadas' },
  { valor: 'wpmMedio', etiqueta: 'WPM medio', unidad: ' WPM', decimales: 1, soloConDatos: true },
  {
    valor: 'precisionMedia',
    etiqueta: 'Precisión media',
    unidad: ' %',
    decimales: 1,
    soloConDatos: true,
  },
]

const metrica = ref('tests')

const opcionMetrica = computed(
  () => OPCIONES_METRICA.find((opcion) => opcion.valor === metrica.value) ?? OPCIONES_METRICA[0],
)

const etiquetaMetrica = computed(() => opcionMetrica.value.etiqueta)
const unidadGrafica = computed(() => opcionMetrica.value.unidad ?? '')
const decimalesGrafica = computed(() => opcionMetrica.value.decimales ?? 0)
const metricaConDatos = computed(() => Boolean(opcionMetrica.value.soloConDatos))

const serieGrafica = computed(() =>
  metricaConDatos.value
    ? serieConDatos(props.datos.serie, metrica.value)
    : props.datos.serie,
)

const valoresGrafica = computed(() =>
  serieGrafica.value.map((fila) => Number(fila[metrica.value]) || 0),
)

const etiquetasGrafica = computed(() =>
  serieGrafica.value.map((fila) =>
    etiquetaFechaSerie(fila.fecha, props.datos.periodo.granularidad),
  ),
)

const tituloGrafica = computed(() =>
  props.datos.periodo.granularidad === 'mes' ? 'Actividad mensual' : 'Actividad diaria',
)

const tituloDetalle = computed(() =>
  props.datos.periodo.granularidad === 'mes' ? 'Detalle mensual' : 'Detalle diario',
)

const notaMetrica = computed(() => {
  if (!metricaConDatos.value) return ''
  return props.datos.periodo.granularidad === 'mes'
    ? 'Solo se muestran los meses con tests.'
    : 'Solo se muestran los días con tests.'
})

const hayActividadPeriodo = computed(() => {
  const resumen = props.datos.resumen
  return resumen.tests > 0 || resumen.usuariosNuevos > 0 || resumen.leccionesCompletadas > 0
})

const hayDatosMetrica = computed(() => {
  const resumen = props.datos.resumen
  if (metrica.value === 'usuariosActivos') return resumen.usuariosActivos > 0
  if (metrica.value === 'usuariosNuevos') return resumen.usuariosNuevos > 0
  if (metrica.value === 'leccionesCompletadas') return resumen.leccionesCompletadas > 0
  return resumen.tests > 0
})

const mensajeSinDatosMetrica = computed(() => {
  if (metrica.value === 'usuariosActivos') return 'No hay usuarios activos en este periodo.'
  if (metrica.value === 'usuariosNuevos') return 'No hay altas en este periodo.'
  if (metrica.value === 'leccionesCompletadas') {
    return 'No hay lecciones completadas en este periodo.'
  }
  return 'No hay tests en este periodo.'
})

const tarjetas = computed(() => {
  const resumen = props.datos.resumen
  return [
    { etiqueta: 'Tests', valor: resumen.tests },
    { etiqueta: 'Usuarios activos', valor: resumen.usuariosActivos },
    { etiqueta: 'Altas', valor: resumen.usuariosNuevos },
    { etiqueta: 'Lecciones completadas', valor: resumen.leccionesCompletadas },
    { etiqueta: 'WPM medio', valor: resumen.wpmMedio, unidad: ' WPM', decimales: 1 },
    {
      etiqueta: 'Precisión media',
      valor: resumen.precisionMedia,
      unidad: ' %',
      decimales: 1,
    },
    { etiqueta: 'Caracteres', valor: resumen.caracteres },
  ]
})

const COLUMNAS_SERIE = [
  { etiqueta: 'Fecha', valor: (fila) => fila.fecha },
  { etiqueta: 'Tests', valor: (fila) => formatearNumero(fila.tests) },
  { etiqueta: 'Usuarios activos', valor: (fila) => formatearNumero(fila.usuariosActivos) },
  { etiqueta: 'Altas', valor: (fila) => formatearNumero(fila.usuariosNuevos) },
  { etiqueta: 'Lecciones completadas', valor: (fila) => formatearNumero(fila.leccionesCompletadas) },
  {
    etiqueta: 'WPM medio',
    valor: (fila) => (fila.wpmMedio === null ? '' : formatearDecimal(fila.wpmMedio, 1)),
  },
  {
    etiqueta: 'Precisión media',
    valor: (fila) =>
      fila.precisionMedia === null ? '' : formatearDecimal(fila.precisionMedia, 1),
  },
]

function exportarSerie() {
  descargarCsv('actividad', COLUMNAS_SERIE, props.datos.serie)
}
</script>
