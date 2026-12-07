<template>
  <section>
    <RouterLink to="/admin/contenido" class="text-sm text-tenue transition-colors hover:text-texto">
      Volver a contenido
    </RouterLink>

    <AdminNav />

    <div class="mt-8 max-w-3xl">
      <h1 class="font-mono text-3xl font-bold">
        {{ esEdicion ? 'Editar lección' : 'Crear lección' }}
      </h1>
      <p class="mt-3 max-w-prose text-tenue">
        Las lecciones retiradas dejan de aparecer en la web y no se pueden completar, pero su
        progreso histórico se conserva.
      </p>

      <p
        v-if="admin.mensajeAccion"
        class="mt-6 rounded-md border border-correcto/40 bg-correcto/10 px-4 py-3 text-sm text-correcto"
      >
        {{ admin.mensajeAccion }}
      </p>

      <p
        v-if="admin.errorAccion"
        class="mt-6 rounded-md border border-incorrecto/40 bg-incorrecto/10 px-4 py-3 text-sm text-incorrecto"
      >
        {{ admin.errorAccion }}
      </p>

      <p v-if="!esEdicion && preparando" class="mt-8 font-mono text-sm text-tenue">
        Cargando…
      </p>

      <p v-else-if="esEdicion && admin.cargandoLeccion" class="mt-8 font-mono text-sm text-tenue">
        Cargando…
      </p>

      <div v-else-if="esEdicion && admin.errorLeccion" class="mt-8">
        <p class="text-incorrecto">{{ admin.errorLeccion }}</p>
        <button
          type="button"
          class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
          @click="cargar"
        >
          Reintentar
        </button>
      </div>

      <template v-else-if="!esEdicion || admin.leccion">
        <div
          v-if="esEdicion && admin.leccion"
          class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-tenue"
        >
          <p>
            Completada por
            <span class="font-mono text-texto">{{ formatearNumero(admin.leccion.completadas) }}</span>
            {{ admin.leccion.completadas === 1 ? 'persona' : 'personas' }}
          </p>
          <p>Creada el {{ formatearFechaHora(admin.leccion.created_at) }}</p>
          <p>Última edición: {{ formatearFechaHora(admin.leccion.updated_at) }}</p>
        </div>

        <form class="mt-6 flex flex-col gap-5" novalidate @submit.prevent="enviar">
          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-tenue">Título</span>
            <input
              v-model="form.titulo"
              type="text"
              maxlength="120"
              autocomplete="off"
              class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
            />
          </label>

          <div class="grid gap-5 sm:grid-cols-2">
            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium text-tenue">Nivel</span>
              <input
                v-model.number="form.nivel"
                type="number"
                min="1"
                max="255"
                class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
              />
              <span class="text-xs text-sutil">
                Solo puede haber una lección publicada por nivel.
              </span>
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium text-tenue">Estrellas mínimas</span>
              <select
                v-model.number="form.estrellas_min"
                class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
              >
                <option v-for="valor in ESTRELLAS" :key="valor" :value="valor">
                  {{ valor }} {{ valor === 1 ? 'estrella' : 'estrellas' }}
                </option>
              </select>
            </label>
          </div>

          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-tenue">Texto</span>
            <textarea
              v-model="form.texto"
              rows="5"
              maxlength="2000"
              class="resize-y rounded-md border border-borde bg-panel px-3 py-2 font-mono text-sm text-texto outline-none transition-colors focus:border-acento"
            ></textarea>
            <span class="text-xs text-sutil">
              Una sola línea, sin tabuladores ni guillemets. {{ form.texto.length }} / 2000
              caracteres.
            </span>
          </label>

          <label class="flex items-start gap-3 rounded-md border border-borde p-4">
            <input
              v-model="form.activa"
              type="checkbox"
              class="mt-0.5 h-4 w-4 accent-acento"
            />
            <span>
              <span class="block text-sm font-medium">Publicada</span>
              <span class="mt-1 block text-xs text-tenue">
                Si la desmarcas, la lección se retira de la web. Puedes volver a publicarla más
                adelante.
              </span>
            </span>
          </label>

          <div class="flex flex-wrap gap-3">
            <button
              type="submit"
              class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-50"
              :disabled="admin.guardando || (esEdicion && !hayCambios)"
            >
              {{ admin.guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear lección' }}
            </button>
            <button
              type="button"
              class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
              @click="cancelar"
            >
              Cancelar
            </button>
            <span v-if="esEdicion && !hayCambios" class="self-center text-xs text-tenue">
              No hay cambios pendientes.
            </span>
          </div>
        </form>
      </template>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AdminNav from '@/components/admin/AdminNav.vue'
import { useAdminContenidoStore } from '@/stores/adminContenido'
import { formatearFechaHora, formatearNumero, primerNivelLibre } from '@/utils/admin'

const route = useRoute()
const router = useRouter()
const admin = useAdminContenidoStore()

const ESTRELLAS = [0, 1, 2, 3]

const form = reactive({
  titulo: '',
  nivel: 1,
  texto: '',
  estrellas_min: 1,
  activa: true,
})

const id = computed(() => (route.params.id === undefined ? null : Number(route.params.id)))
const esEdicion = computed(() => route.params.id !== undefined)
const preparando = ref(false)

const hayCambios = computed(() => {
  if (!esEdicion.value || !admin.leccion) return true

  return (
    form.titulo.trim() !== admin.leccion.titulo ||
    Number(form.nivel) !== admin.leccion.nivel ||
    form.texto.replace(/\r\n?/g, '\n').trim() !== admin.leccion.texto ||
    Number(form.estrellas_min) !== admin.leccion.estrellas_min ||
    form.activa !== admin.leccion.activa
  )
})

function nivelInicial() {
  const valor = Number(route.query.nivel)
  if (Number.isInteger(valor) && valor >= 1 && valor <= 255) return valor

  return primerNivelLibre(admin.contenido?.lecciones ?? [])
}

function reiniciarFormulario() {
  form.titulo = ''
  form.nivel = nivelInicial()
  form.texto = ''
  form.estrellas_min = 1
  form.activa = true
}

function rellenar(leccion) {
  form.titulo = leccion.titulo
  form.nivel = leccion.nivel
  form.texto = leccion.texto
  form.estrellas_min = leccion.estrellas_min
  form.activa = leccion.activa
}

async function cargar() {
  if (!esEdicion.value) {
    // Si se entra por URL directa sin pasar por el listado, hace falta el
    // catálogo para proponer el primer nivel libre y no chocar con uno ocupado.
    if (!admin.contenido) {
      preparando.value = true
      await admin.cargarContenido()
      preparando.value = false
      // Se pudo navegar a una ficha mientras cargaba el listado.
      if (esEdicion.value) return
    }
    reiniciarFormulario()
    return
  }

  await admin.cargarLeccion(id.value)
  if (admin.leccion) rellenar(admin.leccion)
}

function cambiosParaGuardar() {
  const datos = {
    titulo: form.titulo.trim(),
    nivel: Number(form.nivel),
    texto: form.texto.replace(/\r\n?/g, '\n').trim(),
    estrellas_min: Number(form.estrellas_min),
    activa: form.activa,
  }

  if (!esEdicion.value || !admin.leccion) return datos

  const cambios = {}
  if (datos.titulo !== admin.leccion.titulo) cambios.titulo = datos.titulo
  if (datos.nivel !== admin.leccion.nivel) cambios.nivel = datos.nivel
  if (datos.texto !== admin.leccion.texto) cambios.texto = datos.texto
  if (datos.estrellas_min !== admin.leccion.estrellas_min) {
    cambios.estrellas_min = datos.estrellas_min
  }
  if (datos.activa !== admin.leccion.activa) cambios.activa = datos.activa

  return cambios
}

async function enviar() {
  if (esEdicion.value) {
    const cambios = cambiosParaGuardar()
    if (Object.keys(cambios).length === 0) return

    const guardada = await admin.actualizarLeccion(id.value, cambios)
    if (guardada && admin.leccion) rellenar(admin.leccion)
    return
  }

  const creada = await admin.crearLeccion(cambiosParaGuardar())
  if (!creada) return

  router.push({
    name: 'admin-contenido-leccion',
    params: { id: creada.id },
    query: { creada: '1' },
  })
}

function cancelar() {
  router.push({ name: 'admin-contenido' })
}

onMounted(() => {
  if (!route.query.creada) admin.limpiarAccion()
  cargar()
})

watch(id, () => {
  if (!route.query.creada) admin.limpiarAccion()
  cargar()
})
</script>
