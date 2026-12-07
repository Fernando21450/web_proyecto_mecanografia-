<template>
  <section>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-mono text-3xl font-bold">Perfil</h1>
        <p class="mt-3 max-w-prose text-tenue">
          Tu actividad, tus rachas y los logros que has ido consiguiendo.
        </p>
      </div>

      <RouterLink
        to="/test"
        class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
      >
        Hacer un test
      </RouterLink>
    </div>

    <p v-if="perfil.cargando" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="perfil.error" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ perfil.error }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="recargar"
      >
        Reintentar
      </button>
    </div>

    <template v-else-if="datos">
      <!-- Identidad -->
      <div class="mt-8 rounded-lg border border-borde p-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p class="font-mono text-xl font-bold">{{ datos.usuario.username }}</p>
            <p class="mt-1 text-sm text-tenue">{{ datos.usuario.email }}</p>
          </div>
          <p class="text-sm text-tenue">
            Miembro desde {{ formatearFecha(datos.usuario.created_at) }}
          </p>
        </div>
      </div>

      <p
        v-if="datos.resumen.totalTests === 0"
        class="mt-6 max-w-prose rounded-lg border border-borde p-5 text-tenue"
      >
        Todavía no has guardado ningún test. El primero pone en marcha la racha y los logros.
      </p>

      <!-- Contraseña -->
      <div class="mt-6 max-w-prose rounded-lg border border-borde p-6">
        <h2 class="font-mono text-lg font-bold">Contraseña</h2>
        <p class="mt-1 text-sm text-tenue">
          Cámbiala cuando quieras. Al guardarla se cierran las demás sesiones abiertas.
        </p>

        <form class="mt-4 space-y-4" novalidate @submit.prevent="cambiarPassword">
          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-tenue">Contraseña actual</span>
            <input
              v-model="password.actual"
              type="password"
              autocomplete="current-password"
              class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
            />
          </label>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium text-tenue">Contraseña nueva</span>
              <input
                v-model="password.nueva"
                type="password"
                autocomplete="new-password"
                class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
              />
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium text-tenue">Repite la contraseña nueva</span>
              <input
                v-model="password.repetir"
                type="password"
                autocomplete="new-password"
                class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
              />
            </label>
          </div>

          <p v-if="errorPassword" class="text-sm text-incorrecto" role="alert">
            {{ errorPassword }}
          </p>
          <p v-if="estadoPassword === 'guardado'" class="text-sm text-correcto" role="status">
            Contraseña actualizada. Las demás sesiones se han cerrado.
          </p>

          <button
            type="submit"
            class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-50"
            :disabled="estadoPassword === 'guardando'"
          >
            {{ estadoPassword === 'guardando' ? 'Guardando…' : 'Cambiar contraseña' }}
          </button>
        </form>
      </div>

      <!-- Rachas -->
      <h2 class="mt-10 font-mono text-lg font-bold">Rachas</h2>
      <dl class="mt-4 grid gap-4 sm:grid-cols-3">
        <div
          v-for="dato in rachas"
          :key="dato.etiqueta"
          class="rounded-lg border p-5"
          :class="dato.destacado ? 'border-acento/40' : 'border-borde'"
        >
          <dt class="text-xs text-tenue">{{ dato.etiqueta }}</dt>
          <dd class="mt-1 font-mono text-3xl font-bold tabular-nums">
            {{ dato.valor }}<span class="text-base font-normal text-tenue">{{ dato.unidad }}</span>
          </dd>
          <p class="mt-2 text-xs text-tenue">{{ dato.detalle }}</p>
        </div>
      </dl>

      <!-- Resumen -->
      <h2 class="mt-10 font-mono text-lg font-bold">Resumen</h2>
      <dl class="mt-4 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
        <div v-for="dato in resumen" :key="dato.etiqueta">
          <dt class="text-xs text-tenue">{{ dato.etiqueta }}</dt>
          <dd class="mt-1 font-mono text-3xl font-bold tabular-nums">
            {{ dato.valor }}<span class="text-base font-normal text-tenue">{{ dato.unidad }}</span>
          </dd>
        </div>
      </dl>

      <div class="mt-6 max-w-prose">
        <div class="flex items-baseline justify-between gap-4 text-sm">
          <p class="text-tenue">Lecciones superadas</p>
          <p class="font-mono text-xs text-tenue">
            {{ datos.resumen.leccionesSuperadas }} / {{ datos.resumen.totalLecciones }}
          </p>
        </div>
        <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-borde">
          <div
            class="h-full bg-acento transition-[width]"
            :style="{ width: `${porcentajeLecciones}%` }"
          />
        </div>
        <p class="mt-2 text-xs text-tenue">
          {{ datos.resumen.estrellas }}
          {{ datos.resumen.estrellas === 1 ? 'estrella conseguida' : 'estrellas conseguidas' }}
        </p>
      </div>

      <!-- Progreso en programadores -->
      <div v-if="programadores.cargandoProgreso" class="mt-8 font-mono text-sm text-tenue">
        Cargando progreso de programadores…
      </div>

      <div
        v-else-if="programadores.errorProgreso"
        class="mt-8 max-w-prose rounded-lg border border-borde p-5"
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
        class="mt-8 max-w-prose rounded-lg border border-borde p-5"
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

        <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-borde">
          <div
            class="h-full bg-acento transition-[width]"
            :style="{ width: `${programadores.progreso.porcentaje}%` }"
          />
        </div>

        <p class="mt-3 text-xs text-tenue">
          {{ programadores.progreso.intentos }}
          {{
            programadores.progreso.intentos === 1 ? 'práctica guardada' : 'prácticas guardadas'
          }}
          · Mejor marca: {{ programadores.progreso.mejorWpm }} WPM
        </p>

        <RouterLink
          to="/programadores"
          class="mt-3 inline-block text-sm text-acento hover:underline"
        >
          Practicar fragmentos
        </RouterLink>
      </div>

      <!-- Logros -->
      <div class="mt-10 flex flex-wrap items-baseline justify-between gap-4">
        <h2 class="font-mono text-lg font-bold">Logros</h2>
        <p class="font-mono text-xs text-tenue">
          {{ perfil.logrosObtenidos.length }} / {{ perfil.totalLogros }} conseguidos
        </p>
      </div>

      <div class="mt-4 h-1.5 max-w-prose overflow-hidden rounded-full bg-borde">
        <div
          class="h-full bg-acento transition-[width]"
          :style="{ width: `${perfil.porcentajeLogros}%` }"
        />
      </div>

      <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="logro in datos.logros"
          :key="logro.codigo"
          class="rounded-lg border p-5"
          :class="logro.obtenido ? 'border-acento/40 bg-panel' : 'border-borde'"
        >
          <div class="flex items-start gap-3">
            <span
              class="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              :class="logro.obtenido ? 'bg-acento/15 text-acento' : 'bg-panel text-sutil'"
            >
              <svg
                viewBox="0 0 24 24"
                class="h-5 w-5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
                <path d="M8 6H6.5a2.5 2.5 0 0 0 0 5H8" />
                <path d="M16 6h1.5a2.5 2.5 0 0 1 0 5H16" />
                <path d="M12 13v4" />
                <path d="M10 17h4" />
                <path d="M9 21h6" />
              </svg>
            </span>

            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3
                  class="font-mono text-sm font-bold"
                  :class="logro.obtenido ? 'text-texto' : 'text-tenue'"
                >
                  {{ logro.nombre }}
                </h3>
                <span
                  v-if="logro.obtenido"
                  class="rounded-full bg-acento/15 px-2 py-0.5 text-xs font-medium text-acento"
                >
                  Conseguido
                </span>
              </div>
              <p class="mt-1 text-sm text-tenue">{{ logro.descripcion }}</p>
              <p v-if="logro.obtenido" class="mt-2 font-mono text-xs text-acento">
                {{ formatearFecha(logro.obtenidoEl) }}
              </p>
              <p v-else class="mt-2 text-xs text-sutil">Pendiente</p>
            </div>
          </div>
        </article>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

import { useAuthStore } from '@/stores/auth'
import { usePerfilStore } from '@/stores/perfil'
import { useProgramadoresStore } from '@/stores/programadores'
import { mensajeDeError } from '@/utils/errores'

const perfil = usePerfilStore()
const auth = useAuthStore()
const programadores = useProgramadoresStore()

const datos = computed(() => perfil.datos)

const password = ref({ actual: '', nueva: '', repetir: '' })
const estadoPassword = ref(null)
const errorPassword = ref('')

const rachas = computed(() => {
  const r = datos.value?.racha
  if (!r) return []

  return [
    {
      etiqueta: 'Racha actual',
      valor: r.actual,
      unidad: r.actual === 1 ? ' día' : ' días',
      detalle:
        r.actual > 0
          ? 'Sigue practicando hoy o mañana para no perderla.'
          : 'Practica hoy para empezar una racha.',
      destacado: r.actual > 0,
    },
    {
      etiqueta: 'Mejor racha',
      valor: r.mejor,
      unidad: r.mejor === 1 ? ' día' : ' días',
      detalle: 'Tu mejor serie de días consecutivos.',
      destacado: false,
    },
    {
      etiqueta: 'Días practicados',
      valor: r.diasConTests,
      unidad: '',
      detalle: 'Días distintos con al menos un test.',
      destacado: false,
    },
  ]
})

const resumen = computed(() => {
  const r = datos.value?.resumen
  if (!r) return []

  return [
    { etiqueta: 'Tests guardados', valor: r.totalTests, unidad: '' },
    { etiqueta: 'Mejor velocidad', valor: r.mejorWpm, unidad: ' WPM' },
    { etiqueta: 'Precisión media', valor: r.precisionMedia, unidad: ' %' },
    { etiqueta: 'Caracteres', valor: r.caracteresTotales, unidad: '' },
  ]
})

const porcentajeLecciones = computed(() => {
  const r = datos.value?.resumen
  if (!r || r.totalLecciones === 0) return 0

  return Math.round((r.leccionesSuperadas / r.totalLecciones) * 100)
})

const formatoFecha = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/**
 * Formatea la parte de fecha de un timestamp de MySQL.
 *
 * La conexión devuelve `dateStrings`, así que llega como "2026-11-03 16:21:42".
 * Se usa solo la fecha y se interpreta a medianoche local: así no se adelanta
 * ni se retrasa un día al convertir desde UTC.
 *
 * @param {string|null} valor
 */
function formatearFecha(valor) {
  if (!valor) return ''

  const fecha = new Date(`${String(valor).slice(0, 10)}T00:00:00`)
  return Number.isNaN(fecha.getTime()) ? String(valor).slice(0, 10) : formatoFecha.format(fecha)
}

/** Cambia la contraseña y renueva la sesión de este navegador. */
async function cambiarPassword() {
  errorPassword.value = ''
  estadoPassword.value = null

  if (password.value.nueva.length < 8) {
    errorPassword.value = 'La contraseña nueva debe tener al menos 8 caracteres.'
    return
  }

  if (password.value.nueva !== password.value.repetir) {
    errorPassword.value = 'Las contraseñas nuevas no coinciden.'
    return
  }

  if (password.value.nueva === password.value.actual) {
    errorPassword.value = 'La contraseña nueva debe ser distinta de la actual.'
    return
  }

  estadoPassword.value = 'guardando'

  try {
    await auth.cambiarContrasena({
      passwordActual: password.value.actual,
      passwordNueva: password.value.nueva,
    })

    password.value = { actual: '', nueva: '', repetir: '' }
    estadoPassword.value = 'guardado'
  } catch (fallo) {
    estadoPassword.value = null
    errorPassword.value = mensajeDeError(fallo)
  }
}

function recargar() {
  perfil.cargar()
  programadores.cargarProgreso()
}

onMounted(recargar)
</script>
