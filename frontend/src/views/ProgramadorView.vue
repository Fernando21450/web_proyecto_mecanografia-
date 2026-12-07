<template>
  <section>
    <RouterLink to="/programadores" class="text-sm text-tenue transition-colors hover:text-texto">
      Volver a programadores
    </RouterLink>

    <p v-if="programadores.cargandoFragmento" class="mt-8 font-mono text-sm text-tenue">
      Cargando…
    </p>

    <div v-else-if="programadores.errorFragmento" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ programadores.errorFragmento }}</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
          @click="cargar"
        >
          Reintentar
        </button>
        <RouterLink
          to="/programadores"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        >
          Volver al catálogo
        </RouterLink>
      </div>
    </div>

    <template v-else-if="fragmento">
      <div class="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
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

          <h1 class="mt-3 font-mono text-3xl font-bold">{{ fragmento.titulo }}</h1>
          <p class="mt-2 max-w-prose text-tenue">{{ fragmento.descripcion }}</p>
        </div>

        <div class="text-right font-mono text-xs text-tenue">
          <p>{{ fragmento.caracteres }} caracteres</p>
          <p>{{ fragmento.lineas }} líneas</p>
        </div>
      </div>

      <p class="mt-4 max-w-prose text-sm text-tenue">
        Esta práctica no entra en el historial ni en el ranking, pero sí se guarda en tu progreso
        de programadores.
      </p>

      <template v-if="test.estado !== TERMINADO">
        <div class="mt-8 flex flex-wrap items-baseline gap-x-8 gap-y-2 font-mono text-sm">
          <div class="flex items-baseline gap-2">
            <span class="text-2xl font-bold tabular-nums">{{ test.wpmEnPantalla }}</span>
            <span class="text-tenue">WPM</span>
          </div>

          <div class="flex items-baseline gap-2">
            <span class="text-2xl font-bold tabular-nums">{{ precisionActual }}</span>
            <span class="text-tenue">precisión %</span>
          </div>

          <div class="flex items-baseline gap-2">
            <span class="text-2xl font-bold tabular-nums">
              {{ test.escrito.length }} / {{ test.texto.length }}
            </span>
            <span class="text-tenue">caracteres</span>
          </div>
        </div>

        <div class="mt-2 h-1.5 max-w-prose overflow-hidden rounded-full bg-borde">
          <div
            class="h-full bg-acento transition-[width]"
            :style="{ width: `${Math.round(test.progreso * 100)}%` }"
          />
        </div>

        <div class="mt-6">
          <TestCodigo />
        </div>

        <p v-if="test.estado === ESPERANDO" class="mt-4 font-mono text-sm text-tenue">
          Empieza a teclear
        </p>
        <p v-else class="mt-4 text-xs text-sutil">
          <kbd class="rounded border border-borde px-1 py-0.5 font-mono">Intro</kbd> salto de
          línea. <kbd class="rounded border border-borde px-1 py-0.5 font-mono">Tab</kbd> inserta
          dos espacios. <kbd class="rounded border border-borde px-1 py-0.5 font-mono"
            >Retroceso</kbd
          >
          borra.
        </p>
      </template>

      <template v-else-if="resultado">
        <div class="mt-8 rounded-lg border border-borde p-6">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 class="font-mono text-xl font-bold">Fragmento completado</h2>
              <p class="mt-1 text-sm text-tenue">Buen trabajo. Puedes repetirlo o seguir con otro.</p>
            </div>
            <p class="text-sm" :class="claseProgreso">
              <template v-if="estadoProgreso === 'guardando'">Guardando el progreso…</template>
              <template v-else-if="estadoProgreso === 'guardado'">
                Progreso guardado en tu perfil.
              </template>
              <template v-else-if="estadoProgreso === 'error'">
                No se pudo guardar el progreso.
              </template>
            </p>
          </div>

          <p v-if="estadoProgreso === 'error'" class="mt-3 text-sm">
            <button
              type="button"
              class="rounded-md border border-borde px-3 py-1.5 text-sm font-medium transition-colors hover:bg-panel"
              @click="guardarPractica(true)"
            >
              Reintentar guardado
            </button>
          </p>

          <dl class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-md border border-borde p-4">
              <dt class="text-xs text-tenue">Velocidad</dt>
              <dd class="mt-1 font-mono text-2xl font-bold tabular-nums">
                {{ resultado.wpm }}
                <span class="text-sm font-normal text-tenue">WPM</span>
              </dd>
            </div>

            <div class="rounded-md border border-borde p-4">
              <dt class="text-xs text-tenue">Precisión</dt>
              <dd class="mt-1 font-mono text-2xl font-bold tabular-nums">
                {{ resultado.precision }}<span class="text-sm font-normal text-tenue"> %</span>
              </dd>
            </div>

            <div class="rounded-md border border-borde p-4">
              <dt class="text-xs text-tenue">Consistencia</dt>
              <dd class="mt-1 font-mono text-2xl font-bold tabular-nums">
                {{ resultado.consistencia }}<span class="text-sm font-normal text-tenue"> %</span>
              </dd>
            </div>

            <div class="rounded-md border border-borde p-4">
              <dt class="text-xs text-tenue">Tiempo</dt>
              <dd class="mt-1 font-mono text-2xl font-bold tabular-nums">
                {{ resultado.segundos }}<span class="text-sm font-normal text-tenue"> s</span>
              </dd>
            </div>
          </dl>

          <p class="mt-4 font-mono text-xs text-tenue">
            {{ resultado.caracteres }} caracteres · {{ resultado.errores }} errores
          </p>

          <div class="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
              @click="repetir"
            >
              Repetir
            </button>

            <RouterLink
              v-if="fragmento.siguiente"
              :to="`/programadores/${fragmento.siguiente.id}`"
              class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
            >
              Siguiente: {{ fragmento.siguiente.titulo }}
            </RouterLink>

            <RouterLink
              v-else
              to="/programadores"
              class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
            >
              Volver al catálogo
            </RouterLink>
          </div>
        </div>
      </template>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import TestCodigo from '@/components/test/TestCodigo.vue'
import { useProgramadoresStore } from '@/stores/programadores'
import { useTestStore, ESPERANDO, TERMINADO } from '@/stores/test'
import { calcularPrecision } from '@/utils/metrics'
import { normalizarCodigo } from '@/utils/programadores'

const route = useRoute()
const programadores = useProgramadoresStore()
const test = useTestStore()

const fragmento = computed(() => programadores.fragmento)
const resultado = computed(() => test.resultado)

/** '', 'guardando', 'guardado' o 'error'. */
const estadoProgreso = ref('')
let practicaGuardada = false

const claseProgreso = computed(() => {
  if (estadoProgreso.value === 'guardado') return 'text-correcto'
  if (estadoProgreso.value === 'error') return 'text-incorrecto'
  return 'text-tenue'
})

const precisionActual = computed(() =>
  test.estado === ESPERANDO ? 0 : calcularPrecision(test.correctos, test.escrito.length),
)

const clasesNivel = {
  1: 'border-correcto/30 text-correcto',
  2: 'border-acento/30 text-acento',
  3: 'border-incorrecto/30 text-incorrecto',
}

/** Controles de formulario a los que el test no debe robar las teclas. */
const ETIQUETAS_DE_FORMULARIO = ['INPUT', 'SELECT', 'TEXTAREA']

let activo = true
let peticion = 0

function alPulsarTecla(evento) {
  if (ETIQUETAS_DE_FORMULARIO.includes(evento.target?.tagName)) return
  if (test.estado === TERMINADO) return

  test.registrarTecla(evento)
}

function ponerListener() {
  window.addEventListener('keydown', alPulsarTecla)
}

function quitarListener() {
  window.removeEventListener('keydown', alPulsarTecla)
}

async function cargar() {
  const actual = ++peticion

  quitarListener()
  test.abandonar()
  practicaGuardada = false
  estadoProgreso.value = ''

  await programadores.cargarFragmento(Number(route.params.id))

  if (!activo || actual !== peticion || !programadores.fragmento) return

  test.cargarTextoFijo(normalizarCodigo(programadores.fragmento.codigo), { codigo: true })
  ponerListener()
}

function repetir() {
  if (!fragmento.value) return

  practicaGuardada = false
  estadoProgreso.value = ''
  test.cargarTextoFijo(normalizarCodigo(fragmento.value.codigo), { codigo: true })
}

/**
 * Guarda el resultado una sola vez por intento.
 *
 * Se llama al pasar a TERMINADO. Si la petición falla, se deja el botón de
 * reintento y no se vuelve a disparar sola para no repetir un POST en bucle.
 *
 * @param {boolean} [forzar] Permite reintentar después de un error.
 */
async function guardarPractica(forzar = false) {
  if (!forzar && practicaGuardada) return
  if (!fragmento.value || !resultado.value) return

  practicaGuardada = true
  estadoProgreso.value = 'guardando'

  try {
    await programadores.registrarCompletado(fragmento.value.id, resultado.value)
    estadoProgreso.value = 'guardado'
  } catch {
    practicaGuardada = false
    estadoProgreso.value = 'error'
  }
}

watch(
  () => test.estado,
  (estado) => {
    if (estado === TERMINADO) {
      guardarPractica()
    }
  },
)

onMounted(cargar)

watch(() => route.params.id, cargar)

onUnmounted(() => {
  activo = false
  peticion++
  quitarListener()
  test.abandonar()
  programadores.limpiarFragmento()
})
</script>
