<template>
  <section>
    <h1 class="font-mono text-3xl font-bold">Estadísticas</h1>
    <p class="mt-3 max-w-prose text-tenue">
      Tu progreso con los tests que has ido guardando: velocidad, precisión y consistencia.
    </p>

    <p v-if="estadisticas.cargando" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="estadisticas.error" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ estadisticas.error }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="recargar"
      >
        Reintentar
      </button>
    </div>

    <div
      v-else-if="!estadisticas.hayTests"
      class="mt-8 max-w-prose rounded-lg border border-borde p-6"
    >
      <p class="text-tenue">Todavía no has guardado ningún test.</p>
      <RouterLink
        to="/test"
        class="mt-4 inline-block rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
      >
        Hacer un test
      </RouterLink>
    </div>

    <template v-else>
      <!-- Resumen -->
      <dl class="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
        <div v-for="dato in tarjetas" :key="dato.etiqueta">
          <dt class="text-xs text-tenue">{{ dato.etiqueta }}</dt>
          <dd class="mt-1 font-mono text-3xl font-bold tabular-nums">
            {{ dato.valor }}<span class="text-base font-normal text-tenue">{{ dato.unidad }}</span>
          </dd>
        </div>
      </dl>

      <!-- Evolución -->
      <div class="mt-10 rounded-lg border border-borde p-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <h2 class="font-mono text-lg font-bold">Evolución</h2>

          <div class="flex gap-1 rounded-md border border-borde p-1" role="tablist">
            <button
              v-for="opcion in METRICAS"
              :key="opcion.valor"
              type="button"
              role="tab"
              :aria-selected="metrica === opcion.valor"
              class="rounded px-3 py-1 text-sm transition-colors"
              :class="
                metrica === opcion.valor
                  ? 'bg-acento text-panel'
                  : 'text-tenue hover:bg-panel hover:text-texto'
              "
              @click="metrica = opcion.valor"
            >
              {{ opcion.etiqueta }}
            </button>
          </div>
        </div>

        <GraficaLinea
          class="mt-6"
          :valores="valoresSerie"
          :etiquetas="etiquetasSerie"
          :unidad="unidadActual"
          :nombre="`Evolución de ${nombreMetrica}`"
        />
      </div>

      <!-- Desglose por modo -->
      <h2 class="mt-10 font-mono text-lg font-bold">Por modo</h2>
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <div
          v-for="fila in estadisticas.porModo"
          :key="fila.modo"
          class="rounded-lg border border-borde p-5"
        >
          <p class="font-mono text-sm font-bold capitalize">{{ fila.modo }}</p>
          <p class="mt-1 text-xs text-tenue">
            {{ fila.total }} {{ fila.total === 1 ? 'test' : 'tests' }}
          </p>

          <dl class="mt-4 grid grid-cols-3 gap-4">
            <div>
              <dt class="text-xs text-tenue">Mejor</dt>
              <dd class="font-mono text-xl font-bold tabular-nums">{{ fila.mejorWpm }}</dd>
            </div>
            <div>
              <dt class="text-xs text-tenue">Medio</dt>
              <dd class="font-mono text-xl font-bold tabular-nums">{{ fila.wpmMedio }}</dd>
            </div>
            <div>
              <dt class="text-xs text-tenue">Precisión</dt>
              <dd class="font-mono text-xl font-bold tabular-nums">{{ fila.precisionMedia }}%</dd>
            </div>
          </dl>
        </div>
      </div>
    </template>

    <template v-if="!estadisticas.cargando && !estadisticas.error">
      <!-- Progreso en programadores -->
      <div v-if="programadores.cargandoProgreso" class="mt-10 font-mono text-sm text-tenue">
        Cargando progreso de programadores…
      </div>

      <div
        v-else-if="programadores.errorProgreso"
        class="mt-10 max-w-prose rounded-lg border border-borde p-5"
      >
        <p class="text-sm text-tenue">No se pudo cargar tu progreso de programadores.</p>
        <button
          type="button"
          class="mt-3 rounded-md border border-borde px-3 py-1.5 text-sm font-medium transition-colors hover:bg-panel"
          @click="programadores.cargarProgreso()"
        >
          Reintentar
        </button>
      </div>

      <div
        v-else-if="programadores.progreso"
        class="mt-10 rounded-lg border border-borde p-6"
      >
        <div class="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 class="font-mono text-lg font-bold">Programadores</h2>
            <p class="mt-1 text-sm text-tenue">
              {{ programadores.progreso.completados }} de
              {{ programadores.progreso.totalFragmentos }} fragmentos completados
            </p>
          </div>
          <p class="font-mono text-xl font-bold tabular-nums">
            {{ programadores.progreso.porcentaje }}%
          </p>
        </div>

        <div class="mt-3 h-1.5 max-w-prose overflow-hidden rounded-full bg-borde">
          <div
            class="h-full bg-acento transition-[width]"
            :style="{ width: `${programadores.progreso.porcentaje}%` }"
          />
        </div>

        <dl class="mt-4 grid grid-cols-3 gap-4 text-sm">
          <div>
            <dt class="text-xs text-tenue">Prácticas</dt>
            <dd class="mt-1 font-mono text-xl font-bold tabular-nums">
              {{ programadores.progreso.intentos }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-tenue">Mejor WPM</dt>
            <dd class="mt-1 font-mono text-xl font-bold tabular-nums">
              {{ programadores.progreso.mejorWpm }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-tenue">Mejor precisión</dt>
            <dd class="mt-1 font-mono text-xl font-bold tabular-nums">
              {{ programadores.progreso.mejorPrecision }}%
            </dd>
          </div>
        </dl>

        <div
          v-if="programadores.progreso.lenguajes.length"
          class="mt-5 max-w-prose space-y-2 border-t border-borde pt-4"
        >
          <div
            v-for="lenguaje in programadores.progreso.lenguajes"
            :key="lenguaje.id"
            class="flex items-baseline justify-between gap-4 text-sm"
          >
            <span class="text-tenue">{{ lenguaje.nombre }}</span>
            <span class="font-mono text-xs tabular-nums">
              {{ lenguaje.completados }} / {{ lenguaje.total }}
            </span>
          </div>
        </div>

        <RouterLink
          to="/programadores"
          class="mt-4 inline-block text-sm text-acento hover:underline"
        >
          Practicar más fragmentos
        </RouterLink>
      </div>
    </template>

    <template
      v-if="!estadisticas.cargando && !estadisticas.error && estadisticas.hayTests"
    >
      <!-- Historial -->
      <h2 class="mt-10 font-mono text-lg font-bold">Historial</h2>
      <div class="mt-4 overflow-x-auto rounded-lg border border-borde">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 font-medium">Fecha</th>
              <th class="px-4 py-3 font-medium">Modo</th>
              <th class="px-4 py-3 text-right font-medium">WPM</th>
              <th class="px-4 py-3 text-right font-medium">Precisión</th>
              <th class="px-4 py-3 text-right font-medium">Consistencia</th>
              <th class="px-4 py-3 text-right font-medium">Errores</th>
              <th class="px-4 py-3 text-right font-medium">Mapa de calor</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="fila in estadisticas.historial" :key="fila.id">
              <tr class="border-b border-borde last:border-0">
                <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-tenue">
                  {{ fila.created_at }}
                </td>
                <td class="px-4 py-3 capitalize">{{ fila.modo }}</td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">{{ fila.wpm }}</td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">{{ fila.precision }}%</td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">{{ fila.consistencia }}%</td>
                <td class="px-4 py-3 text-right font-mono tabular-nums">{{ fila.errores }}</td>
                <td class="px-4 py-3 text-right">
                  <button
                    v-if="fila.tieneTeclas"
                    type="button"
                    class="rounded-md border border-borde px-3 py-1.5 text-xs font-medium transition-colors hover:bg-panel"
                    :aria-expanded="estadisticas.mapaTestId === fila.id"
                    @click="estadisticas.alternarMapa(fila.id)"
                  >
                    {{ estadisticas.mapaTestId === fila.id ? 'Ocultar mapa' : 'Ver mapa' }}
                  </button>
                  <span v-else class="text-xs text-sutil">Sin datos</span>
                </td>
              </tr>

              <tr v-if="estadisticas.mapaTestId === fila.id" class="border-b border-borde">
                <td colspan="7" class="bg-panel/40 px-4 py-5">
                  <p
                    v-if="estadisticas.mapaCargando"
                    class="font-mono text-sm text-tenue"
                  >
                    Cargando mapa de calor…
                  </p>

                  <div v-else-if="estadisticas.mapaError" class="max-w-prose">
                    <p class="text-sm text-incorrecto">{{ estadisticas.mapaError }}</p>
                    <button
                      type="button"
                      class="mt-3 rounded-md border border-borde px-3 py-1.5 text-sm font-medium transition-colors hover:bg-panel"
                      @click="estadisticas.reintentarMapa(fila.id)"
                    >
                      Reintentar
                    </button>
                  </div>

                  <MapaCalor
                    v-else
                    :teclas="estadisticas.mapaTeclas"
                    titulo="Mapa de calor de este test"
                  />
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- Paginación -->
      <div
        v-if="estadisticas.paginacion.paginas > 1"
        class="mt-4 flex items-center justify-between"
      >
        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="pagina === 1 || estadisticas.cargandoPagina"
          @click="cambiarPagina(pagina - 1)"
        >
          Anterior
        </button>

        <span class="font-mono text-xs text-tenue">
          Página {{ estadisticas.paginacion.pagina }} de {{ estadisticas.paginacion.paginas }}
        </span>

        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="pagina === estadisticas.paginacion.paginas || estadisticas.cargandoPagina"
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

import GraficaLinea from '@/components/estadisticas/GraficaLinea.vue'
import MapaCalor from '@/components/teclado/MapaCalor.vue'
import { useEstadisticasStore } from '@/stores/estadisticas'
import { useProgramadoresStore } from '@/stores/programadores'

const estadisticas = useEstadisticasStore()
const programadores = useProgramadoresStore()

/** Métricas que se pueden pintar en la gráfica. */
const METRICAS = [
  { valor: 'wpm', etiqueta: 'Velocidad', unidad: ' WPM', nombre: 'velocidad' },
  { valor: 'precision', etiqueta: 'Precisión', unidad: ' %', nombre: 'precisión' },
  { valor: 'consistencia', etiqueta: 'Consistencia', unidad: ' %', nombre: 'consistencia' },
]

const metrica = ref('wpm')
const pagina = ref(1)

const opcionActual = computed(() => METRICAS.find((opcion) => opcion.valor === metrica.value))
const valoresSerie = computed(() => estadisticas.serie.map((test) => test[metrica.value]))
const unidadActual = computed(() => opcionActual.value.unidad)
const nombreMetrica = computed(() => opcionActual.value.nombre)
const etiquetasSerie = computed(() =>
  estadisticas.serie.map((test) => `Test del ${String(test.created_at).slice(0, 10)}`),
)

const tarjetas = computed(() => {
  const r = estadisticas.resumen
  if (!r) return []

  return [
    { etiqueta: 'Tests', valor: r.total, unidad: '' },
    { etiqueta: 'Mejor velocidad', valor: r.mejorWpm, unidad: ' WPM' },
    { etiqueta: 'Velocidad media', valor: r.wpmMedio, unidad: ' WPM' },
    { etiqueta: 'Precisión media', valor: r.precisionMedia, unidad: ' %' },
    { etiqueta: 'Consistencia media', valor: r.consistenciaMedia, unidad: ' %' },
    { etiqueta: 'Caracteres', valor: r.caracteresTotales, unidad: '' },
  ]
})

/** Vuelve a la primera página al recargar, para no descuadrar el historial. */
function recargar() {
  pagina.value = 1
  estadisticas.cargar()
  programadores.cargarProgreso()
}

async function cambiarPagina(nueva) {
  pagina.value = nueva
  await estadisticas.irAPagina(nueva)
}

onMounted(recargar)
</script>
