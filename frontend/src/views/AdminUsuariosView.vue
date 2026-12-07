<template>
  <section>
    <h1 class="font-mono text-3xl font-bold">Usuarios</h1>
    <p class="mt-3 max-w-prose text-tenue">
      Busca cuentas, revisa su actividad y aplica medidas de moderación.
    </p>

    <AdminNav />

    <div class="mt-8 flex flex-wrap items-end justify-between gap-3">
      <form class="flex flex-wrap items-end gap-3" @submit.prevent="aplicarFiltros">
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Buscar</span>
          <input
            v-model="filtros.buscar"
            type="search"
            placeholder="Email o nombre de usuario"
            class="w-64 rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          />
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Rol</span>
          <select
            v-model="filtros.rol"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          >
            <option v-for="opcion in OPCIONES_ROL" :key="opcion.valor" :value="opcion.valor">
              {{ opcion.etiqueta }}
            </option>
          </select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Estado</span>
          <select
            v-model="filtros.estado"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          >
            <option v-for="opcion in OPCIONES_ESTADO" :key="opcion.valor" :value="opcion.valor">
              {{ opcion.etiqueta }}
            </option>
          </select>
        </label>

        <button
          type="submit"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
        >
          Buscar
        </button>

        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
          @click="limpiarFiltros"
        >
          Limpiar
        </button>
      </form>

      <RouterLink
        to="/admin/usuarios/nuevo"
        class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
      >
        Crear cuenta
      </RouterLink>
    </div>

    <p v-if="admin.cargandoUsuarios" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="admin.errorUsuarios" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ admin.errorUsuarios }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="cargar"
      >
        Reintentar
      </button>
    </div>

    <template v-else>
      <p class="mt-6 text-xs text-tenue">
        {{ formatearNumero(admin.paginacion.total) }}
        {{ admin.paginacion.total === 1 ? 'cuenta' : 'cuentas' }}
      </p>

      <p
        v-if="admin.usuarios.length === 0"
        class="mt-3 rounded-lg border border-borde p-6 text-sm text-tenue"
      >
        No hay cuentas que coincidan con los filtros.
      </p>

      <div v-else class="mt-3 overflow-x-auto rounded-lg border border-borde">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-borde text-xs text-tenue">
            <tr>
              <th class="px-4 py-3 font-medium">Cuenta</th>
              <th class="px-4 py-3 font-medium">Rol</th>
              <th class="px-4 py-3 font-medium">Estado</th>
              <th class="px-4 py-3 text-right font-medium">Tests</th>
              <th class="px-4 py-3 text-right font-medium">Mejor WPM</th>
              <th class="px-4 py-3 font-medium">Último test</th>
              <th class="px-4 py-3 font-medium">Registro</th>
              <th class="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="fila in admin.usuarios"
              :key="fila.id"
              class="border-b border-borde last:border-0 hover:bg-panel/60"
            >
              <td class="px-4 py-3">
                <RouterLink
                  :to="`/admin/usuarios/${fila.id}`"
                  class="font-mono font-medium text-texto hover:text-acento"
                >
                  {{ fila.username }}
                </RouterLink>
                <p class="mt-0.5 break-all text-xs text-tenue">{{ fila.email }}</p>
              </td>
              <td class="px-4 py-3">
                <span class="rounded border px-2 py-0.5 text-xs" :class="clasesRol(fila.rol)">
                  {{ etiquetaRol(fila.rol) }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span class="text-xs font-medium" :class="clasesEstado(fila)">
                  {{ etiquetaEstado(fila) }}
                </span>
              </td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">
                {{ formatearNumero(fila.totalTests) }}
              </td>
              <td class="px-4 py-3 text-right font-mono tabular-nums">
                {{ formatearNumero(fila.mejorWpm) }}
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-xs text-tenue">
                {{ fila.ultimoTestAt ? formatearFecha(fila.ultimoTestAt) : '—' }}
              </td>
              <td class="whitespace-nowrap px-4 py-3 text-xs text-tenue">
                {{ formatearFecha(fila.created_at) }}
              </td>
              <td class="px-4 py-3 text-right">
                <RouterLink
                  :to="`/admin/usuarios/${fila.id}`"
                  class="text-xs text-acento hover:underline"
                >
                  Ver
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div
        v-if="admin.paginacion.paginas > 1"
        class="mt-4 flex items-center justify-between"
      >
        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="admin.paginacion.pagina === 1 || admin.cargandoUsuarios"
          @click="cambiarPagina(admin.paginacion.pagina - 1)"
        >
          Anterior
        </button>

        <span class="font-mono text-xs text-tenue">
          Página {{ admin.paginacion.pagina }} de {{ admin.paginacion.paginas }}
        </span>

        <button
          type="button"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="
            admin.paginacion.pagina === admin.paginacion.paginas || admin.cargandoUsuarios
          "
          @click="cambiarPagina(admin.paginacion.pagina + 1)"
        >
          Siguiente
        </button>
      </div>
    </template>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'

import AdminNav from '@/components/admin/AdminNav.vue'
import { useAdminStore } from '@/stores/admin'
import {
  OPCIONES_ESTADO,
  OPCIONES_ROL,
  clasesEstado,
  clasesRol,
  etiquetaEstado,
  etiquetaRol,
  formatearFecha,
  formatearNumero,
} from '@/utils/admin'

const admin = useAdminStore()

const filtros = reactive({ buscar: '', rol: 'todos', estado: 'todos' })
const pagina = ref(1)

function cargar() {
  return admin.cargarUsuarios({ ...filtros, pagina: pagina.value, limite: 25 })
}

function aplicarFiltros() {
  pagina.value = 1
  cargar()
}

function limpiarFiltros() {
  filtros.buscar = ''
  filtros.rol = 'todos'
  filtros.estado = 'todos'
  pagina.value = 1
  cargar()
}

function cambiarPagina(nueva) {
  pagina.value = nueva
  cargar()
}

onMounted(cargar)
</script>
