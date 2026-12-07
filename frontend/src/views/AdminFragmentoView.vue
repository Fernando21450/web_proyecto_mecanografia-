<template>
  <section>
    <RouterLink to="/admin/contenido" class="text-sm text-tenue transition-colors hover:text-texto">
      Volver a contenido
    </RouterLink>

    <AdminNav />

    <div class="mt-8 max-w-4xl">
      <h1 class="font-mono text-3xl font-bold">
        {{ esEdicion ? 'Editar fragmento' : 'Crear fragmento' }}
      </h1>
      <p class="mt-3 max-w-prose text-tenue">
        Los fragmentos retirados dejan de aparecer en el catálogo público y no se pueden practicar.
        El código se conserva para poder volver a publicarlo.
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

      <p v-if="esEdicion && admin.cargandoFragmento" class="mt-8 font-mono text-sm text-tenue">
        Cargando…
      </p>

      <div v-else-if="esEdicion && admin.errorFragmento" class="mt-8">
        <p class="text-incorrecto">{{ admin.errorFragmento }}</p>
        <button
          type="button"
          class="mt-4 rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
          @click="cargar"
        >
          Reintentar
        </button>
      </div>

      <template v-else-if="!esEdicion || admin.fragmento">
        <div
          v-if="esEdicion && admin.fragmento"
          class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-tenue"
        >
          <p>Id <span class="font-mono text-texto">{{ admin.fragmento.id }}</span></p>
          <p>Creado el {{ formatearFechaHora(admin.fragmento.created_at) }}</p>
          <p>Última edición: {{ formatearFechaHora(admin.fragmento.updated_at) }}</p>
          <p>
            <span class="font-mono text-texto">{{ formatearNumero(admin.fragmento.lineas) }}</span>
            líneas ·
            <span class="font-mono text-texto">{{ formatearNumero(admin.fragmento.caracteres) }}</span>
            caracteres
          </p>
        </div>

        <form class="mt-6 flex flex-col gap-5" novalidate @submit.prevent="enviar">
          <div class="grid gap-5 sm:grid-cols-2">
            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium text-tenue">Lenguaje</span>
              <select
                v-model="form.lenguaje"
                class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
              >
                <option v-for="lenguaje in lenguajes" :key="lenguaje.id" :value="lenguaje.id">
                  {{ lenguaje.nombre }}
                </option>
              </select>
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="text-xs font-medium text-tenue">Nivel</span>
              <select
                v-model.number="form.nivel"
                class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
              >
                <option v-for="nivel in NIVELES" :key="nivel.valor" :value="nivel.valor">
                  {{ nivel.etiqueta }}
                </option>
              </select>
            </label>
          </div>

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

          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-tenue">Descripción</span>
            <textarea
              v-model="form.descripcion"
              rows="3"
              maxlength="255"
              class="resize-y rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
            ></textarea>
            <span class="text-xs text-sutil">{{ form.descripcion.length }} / 255 caracteres.</span>
          </label>

          <label class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-tenue">Código</span>
            <textarea
              v-model="form.codigo"
              rows="16"
              maxlength="20000"
              spellcheck="false"
              class="resize-y rounded-md border border-borde bg-panel px-3 py-2 font-mono text-sm leading-relaxed text-texto outline-none transition-colors focus:border-acento"
            ></textarea>
            <span class="text-xs text-sutil">
              Usa espacios, no tabuladores. Sin espacios al final de una línea ni guillemets.
              {{ formatearNumero(contarLineas(form.codigo)) }} líneas ·
              {{ formatearNumero(contarCaracteres(form.codigo)) }} caracteres.
            </span>
          </label>

          <label class="flex items-start gap-3 rounded-md border border-borde p-4">
            <input
              v-model="form.activo"
              type="checkbox"
              class="mt-0.5 h-4 w-4 accent-acento"
            />
            <span>
              <span class="block text-sm font-medium">Publicado</span>
              <span class="mt-1 block text-xs text-tenue">
                Si lo desmarcas, el fragmento se retira del catálogo público. Puedes volver a
                publicarlo más adelante.
              </span>
            </span>
          </label>

          <div class="flex flex-wrap gap-3">
            <button
              type="submit"
              class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-50"
              :disabled="admin.guardando || (esEdicion && !hayCambios)"
            >
              {{
                admin.guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear fragmento'
              }}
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
import { computed, onMounted, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AdminNav from '@/components/admin/AdminNav.vue'
import { useAdminContenidoStore } from '@/stores/adminContenido'
import { formatearFechaHora, formatearNumero } from '@/utils/admin'
import { contarCaracteres, contarLineas } from '@/utils/programadores'

const route = useRoute()
const router = useRouter()
const admin = useAdminContenidoStore()

const NIVELES = [
  { valor: 1, etiqueta: 'Principiante' },
  { valor: 2, etiqueta: 'Intermedio' },
  { valor: 3, etiqueta: 'Avanzado' },
]

// Copia de los lenguajes de la API para que el formulario funcione si se entra
// por URL directa antes de que termine de cargar el catálogo del panel.
const LENGUAJES_POR_DEFECTO = [
  { id: 'javascript', nombre: 'JavaScript' },
  { id: 'python', nombre: 'Python' },
  { id: 'html', nombre: 'HTML' },
  { id: 'css', nombre: 'CSS' },
  { id: 'sql', nombre: 'SQL' },
  { id: 'bash', nombre: 'Bash' },
  { id: 'json', nombre: 'JSON' },
  { id: 'java', nombre: 'Java' },
]

const form = reactive({
  lenguaje: 'javascript',
  titulo: '',
  descripcion: '',
  nivel: 1,
  codigo: '',
  activo: true,
})

const id = computed(() => (route.params.id === undefined ? null : Number(route.params.id)))
const esEdicion = computed(() => route.params.id !== undefined)
const lenguajes = computed(() =>
  admin.contenido?.lenguajes?.length ? admin.contenido.lenguajes : LENGUAJES_POR_DEFECTO,
)

const hayCambios = computed(() => {
  if (!esEdicion.value || !admin.fragmento) return true

  return (
    form.lenguaje !== admin.fragmento.lenguaje ||
    form.titulo.trim() !== admin.fragmento.titulo ||
    form.descripcion.trim() !== admin.fragmento.descripcion ||
    Number(form.nivel) !== admin.fragmento.nivel ||
    form.codigo.replace(/\r\n?/g, '\n').trim() !== admin.fragmento.codigo ||
    form.activo !== admin.fragmento.activo
  )
})

function reiniciarFormulario() {
  form.lenguaje = 'javascript'
  form.titulo = ''
  form.descripcion = ''
  form.nivel = 1
  form.codigo = ''
  form.activo = true
}

function rellenar(fragmento) {
  form.lenguaje = fragmento.lenguaje
  form.titulo = fragmento.titulo
  form.descripcion = fragmento.descripcion
  form.nivel = fragmento.nivel
  form.codigo = fragmento.codigo
  form.activo = fragmento.activo
}

async function cargar() {
  if (!esEdicion.value) {
    reiniciarFormulario()
    return
  }

  await admin.cargarFragmento(id.value)
  if (admin.fragmento) rellenar(admin.fragmento)
}

function cambiosParaGuardar() {
  const datos = {
    lenguaje: form.lenguaje,
    titulo: form.titulo.trim(),
    descripcion: form.descripcion.trim(),
    nivel: Number(form.nivel),
    codigo: form.codigo.replace(/\r\n?/g, '\n').trim(),
    activo: form.activo,
  }

  if (!esEdicion.value || !admin.fragmento) return datos

  const cambios = {}
  if (datos.lenguaje !== admin.fragmento.lenguaje) cambios.lenguaje = datos.lenguaje
  if (datos.titulo !== admin.fragmento.titulo) cambios.titulo = datos.titulo
  if (datos.descripcion !== admin.fragmento.descripcion) {
    cambios.descripcion = datos.descripcion
  }
  if (datos.nivel !== admin.fragmento.nivel) cambios.nivel = datos.nivel
  if (datos.codigo !== admin.fragmento.codigo) cambios.codigo = datos.codigo
  if (datos.activo !== admin.fragmento.activo) cambios.activo = datos.activo

  return cambios
}

async function enviar() {
  if (esEdicion.value) {
    const cambios = cambiosParaGuardar()
    if (Object.keys(cambios).length === 0) return

    const guardado = await admin.actualizarFragmento(id.value, cambios)
    if (guardado && admin.fragmento) rellenar(admin.fragmento)
    return
  }

  const creado = await admin.crearFragmento(cambiosParaGuardar())
  if (!creado) return

  router.push({
    name: 'admin-contenido-fragmento',
    params: { id: creado.id },
    query: { creado: '1' },
  })
}

function cancelar() {
  router.push({ name: 'admin-contenido' })
}

onMounted(() => {
  if (!admin.contenido) admin.cargarContenido()
  if (!route.query.creado) admin.limpiarAccion()
  cargar()
})

watch(id, () => {
  if (!route.query.creado) admin.limpiarAccion()
  cargar()
})
</script>
