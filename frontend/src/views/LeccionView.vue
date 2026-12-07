<template>
  <section>
    <RouterLink to="/lecciones" class="text-sm text-tenue transition-colors hover:text-texto">
      Volver a las lecciones
    </RouterLink>

    <p v-if="cargando" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="error" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ error }}</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
          @click="cargar"
        >
          Reintentar
        </button>
        <RouterLink
          to="/lecciones"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        >
          Volver a las lecciones
        </RouterLink>
      </div>
    </div>

    <template v-else-if="leccion">
      <div class="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="font-mono text-xs text-tenue">Lección {{ leccion.nivel }}</p>
          <h1 class="mt-2 font-mono text-3xl font-bold">{{ leccion.titulo }}</h1>
        </div>
        <Estrellas :estrellas="leccion.estrellas" class="mt-1" />
      </div>

      <!-- Objetivos: la misma regla que aplica el backend, para que no haya sorpresas. -->
      <div class="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm text-tenue">
        <p>
          <span class="font-mono text-texto">{{ leccion.objetivos.una.precision }} %</span>
          de precisión para 1 estrella
        </p>
        <p>
          <span class="font-mono text-texto">{{ leccion.objetivos.dos.wpm }} WPM</span>
          y {{ leccion.objetivos.dos.precision }} % para 2
        </p>
        <p>
          <span class="font-mono text-texto">{{ leccion.objetivos.tres.wpm }} WPM</span>
          y {{ leccion.objetivos.tres.precision }} % para 3
        </p>
      </div>

      <div class="mt-8 space-y-8">
        <template v-if="test.estado !== TERMINADO">
          <div class="flex flex-wrap items-baseline gap-x-8 gap-y-2 font-mono text-sm">
            <div class="flex items-baseline gap-2">
              <span class="text-2xl font-bold tabular-nums">{{ test.wpmEnPantalla }}</span>
              <span class="text-tenue">WPM</span>
            </div>
            <div class="flex items-baseline gap-2">
              <span class="text-2xl font-bold tabular-nums">{{ precisionActual }}</span>
              <span class="text-tenue">precisión %</span>
            </div>
            <div class="flex items-baseline gap-2">
              <span class="text-2xl font-bold tabular-nums">{{ test.escrito.length }}</span>
              <span class="text-tenue">/ {{ test.texto.length }} caracteres</span>
            </div>
          </div>

          <div class="h-1.5 overflow-hidden rounded-full bg-borde">
            <div
              class="h-full bg-acento transition-[width]"
              :style="{ width: `${Math.round(test.progreso * 100)}%` }"
            />
          </div>

          <TestTexto />

          <p v-if="test.estado === ESPERANDO" class="font-mono text-sm text-tenue">
            Empieza a teclear
          </p>
          <p v-else class="text-xs text-sutil">
            <kbd class="rounded border border-borde px-1 py-0.5 font-mono">Retroceso</kbd> borra.
            Los signos de apertura y cierre se teclean tal cual.
          </p>
        </template>

        <div v-else-if="test.resultado">
          <h2 class="font-mono text-2xl font-bold">
            {{ progreso?.superada ? 'Lección superada' : 'Resultado' }}
          </h2>

          <div v-if="progreso" class="mt-3 flex flex-wrap items-center gap-3">
            <Estrellas :estrellas="progreso.mejoresEstrellas" />
            <span class="text-sm text-tenue">
              {{ progreso.estrellas }} de 3 en este intento. Tu mejor marca:
              {{ progreso.mejoresEstrellas }} de 3.
            </span>
          </div>

          <p v-if="progreso && !progreso.superada" class="mt-2 text-sm text-tenue">
            Necesitas al menos {{ leccion.objetivos.una.precision }} % de precisión para superar
            la lección.
          </p>

          <dl class="mt-6 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
            <div v-for="dato in datos" :key="dato.etiqueta">
              <dt class="text-xs text-tenue">{{ dato.etiqueta }}</dt>
              <dd class="mt-1 font-mono text-3xl font-bold tabular-nums">
                {{ dato.valor }}<span class="text-base font-normal text-tenue">{{ dato.unidad }}</span>
              </dd>
            </div>
          </dl>

          <p class="mt-4 text-sm" :class="claseEnvio" aria-live="polite">
            <template v-if="envio === 'guardando'">Guardando el progreso…</template>
            <template v-else-if="envio === 'guardado'">Progreso guardado.</template>
            <template v-else-if="envio === 'sin-sesion'">
              <RouterLink to="/login" class="underline hover:text-texto">Inicia sesión</RouterLink>
              para guardar tus estrellas.
            </template>
            <template v-else-if="envio === 'error'">{{ mensajeError }}</template>
          </p>

          <div class="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
              @click="repetir"
            >
              Repetir lección
            </button>
            <RouterLink
              v-if="leccion.siguiente && puedeAvanzar"
              :to="`/lecciones/${leccion.siguiente.id}`"
              class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
            >
              Siguiente lección
            </RouterLink>
            <RouterLink
              to="/lecciones"
              class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
            >
              Volver a las lecciones
            </RouterLink>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import Estrellas from '@/components/lecciones/Estrellas.vue'
import TestTexto from '@/components/test/TestTexto.vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { ESPERANDO, TERMINADO, useTestStore } from '@/stores/test'
import { mensajeDeError } from '@/utils/errores'
import { calcularPrecision } from '@/utils/metrics'

const route = useRoute()
const auth = useAuthStore()
const test = useTestStore()

const leccion = ref(null)
const cargando = ref(true)
const error = ref('')

/** 'inactivo' | 'guardando' | 'guardado' | 'sin-sesion' | 'error' */
const envio = ref('inactivo')
const mensajeError = ref('')
const progreso = ref(null)

let montado = true

/** Controles de formulario a los que el test no debe robar las teclas. */
const ETIQUETAS_DE_FORMULARIO = ['INPUT', 'SELECT', 'TEXTAREA']

const precisionActual = computed(() =>
  test.estado === ESPERANDO ? 0 : calcularPrecision(test.correctos, test.escrito.length),
)

const datos = computed(() => {
  const resultado = test.resultado
  if (!resultado) return []

  return [
    { etiqueta: 'Velocidad', valor: resultado.wpm, unidad: ' WPM' },
    { etiqueta: 'Precisión', valor: resultado.precision, unidad: ' %' },
    { etiqueta: 'Consistencia', valor: resultado.consistencia, unidad: ' %' },
    { etiqueta: 'Tiempo', valor: resultado.segundos, unidad: ' s' },
    { etiqueta: 'Caracteres', valor: resultado.caracteres, unidad: '' },
    { etiqueta: 'Errores', valor: resultado.errores, unidad: '' },
  ]
})

const claseEnvio = computed(() => {
  if (envio.value === 'guardado') return 'text-correcto'
  if (envio.value === 'error') return 'text-incorrecto'
  return 'text-tenue'
})

/** Un invitado puede seguir probando; con sesión hay que superar la lección. */
const puedeAvanzar = computed(() => {
  if (!auth.autenticado) return true
  return progreso.value?.superada === true
})

function alPulsarTecla(evento) {
  if (ETIQUETAS_DE_FORMULARIO.includes(evento.target?.tagName)) return
  if (test.estado === TERMINADO) return
  test.registrarTecla(evento)
}

function quitarListener() {
  window.removeEventListener('keydown', alPulsarTecla)
}

function reiniciarEstado() {
  envio.value = 'inactivo'
  mensajeError.value = ''
  progreso.value = null
}

async function cargar() {
  cargando.value = true
  error.value = ''
  quitarListener()
  test.abandonar()
  reiniciarEstado()

  try {
    const { data } = await api.get(`/lecciones/${route.params.id}`)

    if (!montado) return

    leccion.value = data.data.leccion
    test.cargarTextoFijo(leccion.value.texto)
    window.addEventListener('keydown', alPulsarTecla)
  } catch (fallo) {
    if (!montado) return
    leccion.value = null
    error.value = mensajeDeError(fallo)
  } finally {
    if (montado) cargando.value = false
  }
}

async function enviarProgreso() {
  if (!test.resultado || !leccion.value) return

  if (!auth.autenticado) {
    envio.value = 'sin-sesion'
    return
  }

  envio.value = 'guardando'
  mensajeError.value = ''

  try {
    const { data } = await api.post(`/lecciones/${leccion.value.id}/completar`, {
      wpm: test.resultado.wpm,
      precision: test.resultado.precision,
      teclas: test.resultado.teclas ?? [],
    })

    if (!montado) return

    progreso.value = data.data
    leccion.value.completada = true
    leccion.value.estrellas = data.data.mejoresEstrellas
    leccion.value.superada = data.data.superada
    envio.value = 'guardado'
  } catch (fallo) {
    if (!montado) return
    mensajeError.value = mensajeDeError(fallo)
    envio.value = 'error'
  }
}

function repetir() {
  if (!leccion.value) return
  reiniciarEstado()
  test.cargarTextoFijo(leccion.value.texto)
}

// El enlace "Siguiente lección" reutiliza este mismo componente: hay que
// recargar cuando cambia el id, no solo al montar.
watch(
  () => route.params.id,
  () => cargar(),
)

watch(
  () => test.estado,
  (nuevo) => {
    if (nuevo === TERMINADO) enviarProgreso()
  },
)

onMounted(() => {
  montado = true
  cargar()
})

onUnmounted(() => {
  montado = false
  quitarListener()
  test.abandonar()
})
</script>
