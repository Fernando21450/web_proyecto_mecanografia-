<template>
  <section>
    <RouterLink to="/admin/usuarios" class="text-sm text-tenue transition-colors hover:text-texto">
      Volver a usuarios
    </RouterLink>

    <AdminNav />

    <p v-if="admin.cargandoUsuario" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="admin.errorUsuario" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ admin.errorUsuario }}</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
          @click="cargar"
        >
          Reintentar
        </button>
        <RouterLink
          to="/admin/usuarios"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        >
          Volver al listado
        </RouterLink>
      </div>
    </div>

    <template v-else-if="admin.usuario">
      <div class="mt-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="rounded border px-2 py-0.5 text-xs"
              :class="clasesRol(admin.usuario.rol)"
            >
              {{ etiquetaRol(admin.usuario.rol) }}
            </span>
            <span
              class="rounded border border-borde px-2 py-0.5 text-xs font-medium"
              :class="clasesEstado(admin.usuario)"
            >
              {{ etiquetaEstado(admin.usuario) }}
            </span>
          </div>

          <h1 class="mt-3 font-mono text-3xl font-bold">{{ admin.usuario.username }}</h1>
          <p class="mt-1 break-all text-sm text-tenue">{{ admin.usuario.email }}</p>
          <p class="mt-2 text-xs text-tenue">
            Miembro desde {{ formatearFecha(admin.usuario.created_at) }}
            <template v-if="admin.usuario.bloqueado_at">
              · Bloqueada desde {{ formatearFechaHora(admin.usuario.bloqueado_at) }}
            </template>
          </p>
        </div>

        <p class="text-sm text-tenue">
          {{ formatearNumero(admin.sesionesActivas) }}
          {{ admin.sesionesActivas === 1 ? 'sesión activa' : 'sesiones activas' }}
        </p>
      </div>

      <div class="mt-8 rounded-lg border border-borde p-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 class="font-mono text-lg font-bold">Moderación</h2>
            <p class="mt-1 max-w-prose text-sm text-tenue">
              Los cambios de rol y los bloqueos se aplican de inmediato y quedan en la auditoría.
            </p>
          </div>

          <p v-if="esYo" class="max-w-xs text-sm text-tenue">
            No puedes cambiar tu propio rol ni bloquear tu cuenta desde el panel.
          </p>

          <div v-else class="flex flex-wrap gap-2">
            <button
              v-if="admin.usuario.rol === 'usuario'"
              type="button"
              class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-50"
              :disabled="admin.guardando"
              @click="cambiarRol('admin')"
            >
              Hacer administrador
            </button>
            <button
              v-else
              type="button"
              class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:opacity-50"
              :disabled="admin.guardando"
              @click="cambiarRol('usuario')"
            >
              Quitar administrador
            </button>

            <button
              type="button"
              class="rounded-md border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
              :class="
                admin.usuario.bloqueado
                  ? 'border-borde hover:bg-panel'
                  : 'border-incorrecto/40 text-incorrecto hover:bg-incorrecto/10'
              "
              :disabled="admin.guardando"
              @click="alternarBloqueo"
            >
              {{ admin.usuario.bloqueado ? 'Desbloquear' : 'Bloquear' }}
            </button>

            <button
              type="button"
              class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="admin.guardando || admin.sesionesActivas === 0"
              @click="revocarSesiones"
            >
              Revocar sesiones
            </button>
          </div>
        </div>

        <p v-if="admin.guardando" class="mt-4 font-mono text-xs text-tenue">Guardando…</p>
        <p v-if="admin.errorAccion" class="mt-4 text-sm text-incorrecto" role="alert">
          {{ admin.errorAccion }}
        </p>
        <p v-if="admin.mensajeAccion" class="mt-4 text-sm text-correcto" role="status">
          {{ admin.mensajeAccion }}
        </p>
      </div>

      <dl v-if="admin.resumenUsuario" class="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div
          v-for="dato in tarjetas"
          :key="dato.etiqueta"
          class="rounded-lg border border-borde p-5"
        >
          <dt class="text-xs text-tenue">{{ dato.etiqueta }}</dt>
          <dd class="mt-2 font-mono text-2xl font-bold tabular-nums">
            {{ dato.decimales ? formatearDecimal(dato.valor, dato.decimales) : formatearNumero(dato.valor) }}
            <span class="text-sm font-normal text-tenue">{{ dato.unidad }}</span>
          </dd>
        </div>
      </dl>

      <div class="mt-10 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-mono text-lg font-bold">Lecciones completadas</h2>
          <p class="mt-1 max-w-prose text-sm text-tenue">
            Lecciones que ha terminado, con su mejor marca de estrellas.
          </p>
        </div>

        <p v-if="admin.resumenUsuario" class="font-mono text-xs text-tenue">
          {{ admin.resumenUsuario.leccionesSuperadas }} de
          {{ admin.resumenUsuario.totalLecciones }} activas superadas
        </p>
      </div>

      <p
        v-if="admin.leccionesCompletadas.length === 0"
        class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
      >
        Esta cuenta todavía no ha completado ninguna lección.
      </p>

      <div v-else class="mt-3 overflow-x-auto rounded-lg border border-borde">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 font-medium">Nivel</th>
              <th class="px-4 py-3 font-medium">Lección</th>
              <th class="px-4 py-3 font-medium">Estrellas</th>
              <th class="px-4 py-3 font-medium">Estado</th>
              <th class="px-4 py-3 font-medium">Completada</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="leccion in admin.leccionesCompletadas"
              :key="leccion.id"
              class="border-b border-borde last:border-0"
            >
              <td class="px-4 py-3 font-mono tabular-nums">{{ leccion.nivel }}</td>
              <td class="px-4 py-3">
                <span class="font-medium">{{ leccion.titulo }}</span>
                <span
                  v-if="!leccion.activa"
                  class="ml-2 rounded border border-borde px-1.5 py-0.5 text-[10px] text-tenue"
                >
                  Retirada
                </span>
              </td>
              <td class="px-4 py-3">
                <Estrellas :estrellas="leccion.estrellas" />
              </td>
              <td class="px-4 py-3">
                <span :class="leccion.superada ? 'text-correcto' : 'text-tenue'">
                  {{ leccion.superada ? 'Superada' : 'No superada' }}
                </span>
              </td>
              <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-tenue">
                {{ formatearFechaHora(leccion.completadaEl) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 class="mt-10 font-mono text-lg font-bold">Mapa de teclas</h2>
      <p class="mt-1 max-w-prose text-sm text-tenue">
        Datos acumulados de todos sus tests y lecciones.
      </p>

      <p
        v-if="!admin.teclado?.teclas?.length"
        class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
      >
        Todavía no hay datos de teclado para esta cuenta.
      </p>

      <template v-else>
        <dl class="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div
            v-for="dato in tarjetasTeclado"
            :key="dato.etiqueta"
            class="rounded-lg border border-borde p-5"
          >
            <dt class="text-xs text-tenue">{{ dato.etiqueta }}</dt>
            <dd class="mt-2 font-mono text-2xl font-bold tabular-nums">
              {{ dato.valor }}<span class="text-sm font-normal text-tenue">{{ dato.unidad }}</span>
            </dd>
          </div>
        </dl>

        <div class="mt-6 rounded-lg border border-borde p-6">
          <MapaCalor :teclas="admin.teclado.teclas" titulo="Distribución de teclas" />
        </div>
      </template>

      <h2 class="mt-10 font-mono text-lg font-bold">Últimos tests</h2>

      <p
        v-if="admin.ultimosTests.length === 0"
        class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
      >
        Esta cuenta todavía no ha guardado ningún test.
      </p>

      <div v-else class="mt-3 overflow-x-auto rounded-lg border border-borde">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 font-medium">Fecha</th>
              <th class="px-4 py-3 font-medium">Modo</th>
              <th class="px-4 py-3 text-right font-medium">WPM</th>
              <th class="px-4 py-3 text-right font-medium">Precisión</th>
              <th class="px-4 py-3 text-right font-medium">Consistencia</th>
              <th class="px-4 py-3 text-right font-medium">Errores</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="test in admin.ultimosTests"
              :key="test.id"
              class="border-b border-borde last:border-0"
            >
              <td class="whitespace-nowrap px-4 py-3 font-mono text-xs text-tenue">
                {{ formatearFechaHora(test.created_at) }}
              </td>
              <td class="px-4 py-3 capitalize">{{ test.modo }}</td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">{{ test.wpm }}</td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">
                {{ formatearDecimal(test.precision) }}%
              </td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">
                {{ formatearDecimal(test.consistencia) }}%
              </td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">{{ test.errores }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import AdminNav from '@/components/admin/AdminNav.vue'
import Estrellas from '@/components/lecciones/Estrellas.vue'
import MapaCalor from '@/components/teclado/MapaCalor.vue'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import {
  clasesEstado,
  clasesRol,
  etiquetaEstado,
  etiquetaRol,
  formatearDecimal,
  formatearFecha,
  formatearFechaHora,
  formatearNumero,
} from '@/utils/admin'

const route = useRoute()
const admin = useAdminStore()
const auth = useAuthStore()

const id = computed(() => Number(route.params.id))
const esYo = computed(() => auth.usuario?.id === id.value)

const tarjetas = computed(() => {
  const resumen = admin.resumenUsuario
  if (!resumen) return []

  return [
    { etiqueta: 'Tests', valor: resumen.totalTests, unidad: '' },
    { etiqueta: 'Mejor WPM', valor: resumen.mejorWpm, unidad: '' },
    { etiqueta: 'Precisión media', valor: resumen.precisionMedia, unidad: ' %', decimales: 2 },
    {
      etiqueta: 'Lecciones superadas',
      valor: resumen.leccionesSuperadas,
      unidad: ` / ${resumen.totalLecciones}`,
    },
    { etiqueta: 'Estrellas', valor: resumen.estrellas, unidad: '' },
    { etiqueta: 'Logros', valor: resumen.totalLogros, unidad: '' },
    { etiqueta: 'Caracteres', valor: resumen.caracteresTotales, unidad: '' },
    { etiqueta: 'Lecciones completadas', valor: resumen.leccionesCompletadas, unidad: '' },
  ]
})

const tarjetasTeclado = computed(() => {
  const resumen = admin.teclado?.resumen
  if (!resumen) return []

  return [
    { etiqueta: 'Pulsaciones', valor: formatearNumero(resumen.pulsaciones), unidad: '' },
    { etiqueta: 'Precisión', valor: formatearDecimal(resumen.precision, 2), unidad: ' %' },
    {
      etiqueta: 'Tiempo medio',
      valor:
        resumen.tiempoMedioMs === null ? '—' : formatearNumero(resumen.tiempoMedioMs),
      unidad: resumen.tiempoMedioMs === null ? '' : ' ms',
    },
    { etiqueta: 'Teclas medidas', valor: formatearNumero(resumen.teclasMedidas), unidad: '' },
  ]
})

function cargar() {
  return admin.cargarUsuario(id.value)
}

async function cambiarRol(nuevo) {
  const pregunta =
    nuevo === 'admin'
      ? `¿Dar permisos de administrador a ${admin.usuario.username}?`
      : `¿Quitar los permisos de administrador a ${admin.usuario.username}? Se cerrarán sus sesiones.`

  if (!window.confirm(pregunta)) return

  await admin.actualizarUsuario(id.value, { rol: nuevo })
}

async function alternarBloqueo() {
  const bloquear = !admin.usuario.bloqueado
  const pregunta = bloquear
    ? `¿Bloquear a ${admin.usuario.username}? No podrá iniciar sesión y se cerrarán sus sesiones.`
    : `¿Desbloquear a ${admin.usuario.username}?`

  if (!window.confirm(pregunta)) return

  await admin.actualizarUsuario(id.value, { bloqueado: bloquear })
}

async function revocarSesiones() {
  const pregunta = `¿Revocar todas las sesiones de ${admin.usuario.username}? Tendrá que iniciar sesión de nuevo.`

  if (!window.confirm(pregunta)) return

  await admin.revocarSesiones(id.value)
}

onMounted(() => {
  admin.limpiarAccion()
  cargar()
})

// La ficha se reutiliza al cambiar de :id; sin esto seguiría enseñando la
// cuenta anterior hasta recargar la página.
watch(id, () => {
  admin.limpiarAccion()
  cargar()
})
</script>
