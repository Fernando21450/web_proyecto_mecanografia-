<template>
  <section>
    <h1 class="font-mono text-3xl font-bold">Informes</h1>
    <p class="mt-3 max-w-prose text-tenue">
      Actividad, cuentas, contenido y auditoría en un mismo sitio. Los datos se calculan al vuelo
      sobre el histórico existente y se pueden exportar a CSV.
    </p>

    <AdminNav />

    <form
      class="mt-8 flex flex-wrap items-end gap-3 rounded-lg border border-borde p-4"
      @submit.prevent="aplicarPeriodo"
    >
      <label class="flex flex-col gap-1.5">
        <span class="text-xs font-medium text-tenue">Periodo</span>
        <select
          v-model="filtros.tipo"
          class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
        >
          <option v-for="opcion in OPCIONES_PERIODO" :key="opcion.valor" :value="opcion.valor">
            {{ opcion.etiqueta }}
          </option>
        </select>
      </label>

      <template v-if="filtros.tipo === 'personalizado'">
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Desde</span>
          <input
            v-model="filtros.desde"
            type="date"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          />
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Hasta</span>
          <input
            v-model="filtros.hasta"
            type="date"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          />
        </label>
      </template>

      <button
        type="submit"
        class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-fondo transition-opacity hover:opacity-90"
      >
        Aplicar
      </button>

      <p v-if="errorRango" class="basis-full text-sm text-incorrecto">{{ errorRango }}</p>
    </form>

    <nav class="mt-6 flex gap-1 border-b border-borde" aria-label="Secciones de informes">
      <button
        v-for="pestana in PESTANAS"
        :key="pestana.valor"
        type="button"
        class="-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors"
        :class="
          seccion === pestana.valor
            ? 'border-acento text-texto'
            : 'border-transparent text-tenue hover:text-texto'
        "
        @click="cambiarSeccion(pestana.valor)"
      >
        {{ pestana.etiqueta }}
      </button>
    </nav>

    <p v-if="admin.cargando[seccion]" class="mt-8 font-mono text-sm text-tenue">Cargando…</p>

    <div v-else-if="admin.errores[seccion]" class="mt-8 max-w-prose">
      <p class="text-incorrecto">{{ admin.errores[seccion] }}</p>
      <button
        type="button"
        class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
        @click="admin.cargarSeccion(seccion)"
      >
        Reintentar
      </button>
    </div>

    <template v-else>
      <InformeActividad
        v-if="seccion === 'actividad' && admin.datos.actividad"
        class="mt-8"
        :datos="admin.datos.actividad"
      />
      <InformeUsuarios
        v-else-if="seccion === 'usuarios' && admin.datos.usuarios"
        class="mt-8"
        :datos="admin.datos.usuarios"
      />
      <InformeContenido
        v-else-if="seccion === 'contenido' && admin.datos.contenido"
        class="mt-8"
        :datos="admin.datos.contenido"
      />
      <InformeAuditoria
        v-else-if="seccion === 'auditoria' && admin.datos.auditoria"
        class="mt-8"
        :datos="admin.datos.auditoria"
      />
    </template>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'

import AdminNav from '@/components/admin/AdminNav.vue'
import InformeActividad from '@/components/admin/informes/InformeActividad.vue'
import InformeAuditoria from '@/components/admin/informes/InformeAuditoria.vue'
import InformeContenido from '@/components/admin/informes/InformeContenido.vue'
import InformeUsuarios from '@/components/admin/informes/InformeUsuarios.vue'
import { useAdminInformesStore } from '@/stores/adminInformes'
import {
  OPCIONES_PERIODO,
  hoyISO,
  sumarDiasISO,
  validarRangoPersonalizado,
} from '@/utils/informes'

const admin = useAdminInformesStore()

const PESTANAS = [
  { valor: 'actividad', etiqueta: 'Actividad' },
  { valor: 'usuarios', etiqueta: 'Usuarios' },
  { valor: 'contenido', etiqueta: 'Contenido' },
  { valor: 'auditoria', etiqueta: 'Auditoría' },
]

const seccion = ref('actividad')
const errorRango = ref('')

const hoy = hoyISO()
const filtros = reactive({
  tipo: '30d',
  desde: sumarDiasISO(hoy, -29),
  hasta: hoy,
})

onMounted(() => {
  admin.cambiarPeriodo({ ...filtros })
  admin.cargarSeccion(seccion.value)
})

function aplicarPeriodo() {
  if (filtros.tipo === 'personalizado') {
    const error = validarRangoPersonalizado(filtros.desde, filtros.hasta)
    if (error) {
      errorRango.value = error
      return
    }
  }

  errorRango.value = ''
  admin.cambiarPeriodo({ ...filtros })
  admin.cargarSeccion(seccion.value)
}

function cambiarSeccion(nueva) {
  if (nueva === seccion.value) return

  seccion.value = nueva
  admin.cargarSeccion(nueva)
}
</script>
