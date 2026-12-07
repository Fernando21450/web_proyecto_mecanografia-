<template>
  <section>
    <h1 class="font-mono text-3xl font-bold">Administración</h1>
    <p class="mt-3 max-w-prose text-tenue">
      Estado general de la comunidad, cuentas, contenido y últimas acciones del panel.
    </p>

    <AdminNav />

    <p v-if="admin.cargandoResumen" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="admin.errorResumen" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ admin.errorResumen }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="admin.cargarResumen()"
      >
        Reintentar
      </button>
    </div>

    <template v-else-if="admin.resumen">
      <div class="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div
          v-for="tarjeta in tarjetas"
          :key="tarjeta.etiqueta"
          class="rounded-lg border border-borde p-5"
        >
          <p class="text-xs text-tenue">{{ tarjeta.etiqueta }}</p>
          <p class="mt-2 font-mono text-2xl font-bold tabular-nums">
            {{
              tarjeta.decimales
                ? formatearDecimal(tarjeta.valor, tarjeta.decimales)
                : formatearNumero(tarjeta.valor)
            }}<span class="text-sm font-normal text-tenue">{{ tarjeta.unidad }}</span>
          </p>
        </div>
      </div>

      <div class="mt-10 rounded-lg border border-borde">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-borde px-5 py-4">
          <div>
            <h2 class="font-mono text-lg font-bold">Últimas acciones</h2>
            <p class="mt-1 text-xs text-tenue">
              Cuentas, moderación y contenido. Todo cambio queda registrado aquí.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-4">
            <RouterLink
              to="/admin/usuarios/nuevo"
              class="text-sm text-acento transition-opacity hover:opacity-80"
            >
              Crear cuenta
            </RouterLink>
            <RouterLink
              to="/admin/usuarios"
              class="text-sm text-acento transition-opacity hover:opacity-80"
            >
              Gestionar usuarios
            </RouterLink>
            <RouterLink
              to="/admin/contenido"
              class="text-sm text-acento transition-opacity hover:opacity-80"
            >
              Gestionar contenido
            </RouterLink>
            <RouterLink
              to="/admin/informes"
              class="text-sm text-acento transition-opacity hover:opacity-80"
            >
              Ver informes
            </RouterLink>
          </div>
        </div>

        <p v-if="admin.resumen.auditoria.length === 0" class="px-5 py-6 text-sm text-tenue">
          Todavía no hay acciones registradas.
        </p>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-borde text-xs text-tenue">
              <tr>
                <th class="px-5 py-3 font-medium">Acción</th>
                <th class="px-5 py-3 font-medium">Administrador</th>
                <th class="px-5 py-3 font-medium">Objetivo</th>
                <th class="px-5 py-3 font-medium">Detalle</th>
                <th class="px-5 py-3 font-medium">Fecha</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="accion in admin.resumen.auditoria"
                :key="accion.id"
                class="border-b border-borde last:border-0"
              >
                <td class="px-5 py-3">{{ describirAccion(accion.accion) }}</td>
                <td class="px-5 py-3 font-mono text-xs">
                  {{ accion.admin?.username ?? '—' }}
                </td>
                <td class="px-5 py-3">
                  <RouterLink
                    v-if="rutaObjetivo(accion.objetivo)"
                    :to="rutaObjetivo(accion.objetivo)"
                    class="font-mono text-xs text-acento hover:underline"
                  >
                    {{ accion.objetivo.username ?? accion.objetivo.etiqueta ?? 'Ver ficha' }}
                  </RouterLink>
                  <span v-else class="text-tenue">—</span>
                </td>
                <td class="px-5 py-3 text-xs text-tenue">
                  {{ detalleAccion(accion.detalles) || '—' }}
                </td>
                <td class="whitespace-nowrap px-5 py-3 font-mono text-xs text-tenue">
                  {{ formatearFechaHora(accion.created_at) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted } from 'vue'

import AdminNav from '@/components/admin/AdminNav.vue'
import { useAdminStore } from '@/stores/admin'
import {
  describirAccion,
  detalleAccion,
  formatearDecimal,
  formatearFechaHora,
  formatearNumero,
  rutaObjetivo,
} from '@/utils/admin'

const admin = useAdminStore()

const tarjetas = computed(() => {
  const datos = admin.resumen
  if (!datos) return []

  return [
    { etiqueta: 'Usuarios', valor: datos.usuarios.total, unidad: '' },
    { etiqueta: 'Nuevos (7 días)', valor: datos.usuarios.nuevos7d, unidad: '' },
    { etiqueta: 'Activos (7 días)', valor: datos.usuarios.activos7d, unidad: '' },
    { etiqueta: 'Bloqueados', valor: datos.usuarios.bloqueados, unidad: '' },
    { etiqueta: 'Administradores', valor: datos.usuarios.administradores, unidad: '' },
    { etiqueta: 'Tests guardados', valor: datos.tests.total, unidad: '' },
    { etiqueta: 'Tests hoy', valor: datos.tests.hoy, unidad: '' },
    { etiqueta: 'WPM medio', valor: datos.tests.wpmMedio, unidad: ' WPM', decimales: 1 },
    {
      etiqueta: 'Precisión media',
      valor: datos.tests.precisionMedia,
      unidad: ' %',
      decimales: 1,
    },
    { etiqueta: 'Lecciones completadas', valor: datos.lecciones.completadas, unidad: '' },
  ]
})

onMounted(() => {
  admin.cargarResumen()
})
</script>
