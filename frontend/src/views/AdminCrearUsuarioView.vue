<template>
  <section>
    <RouterLink to="/admin/usuarios" class="text-sm text-tenue transition-colors hover:text-texto">
      Volver a usuarios
    </RouterLink>

    <AdminNav />

    <div class="mt-8 max-w-xl">
      <h1 class="font-mono text-3xl font-bold">Crear cuenta</h1>
      <p class="mt-3 max-w-prose text-tenue">
        Crea una cuenta para otra persona y elige si será un usuario normal o un administrador.
      </p>

      <form class="mt-8 flex flex-col gap-4" novalidate @submit.prevent="enviar">
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Nombre de usuario</span>
          <input
            v-model="username"
            type="text"
            autocomplete="off"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          />
          <span class="text-xs text-sutil">De 3 a 50 caracteres: letras, números y guion bajo.</span>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Email</span>
          <input
            v-model="email"
            type="email"
            autocomplete="off"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          />
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Contraseña inicial</span>
          <input
            v-model="password"
            type="password"
            autocomplete="new-password"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          />
          <span class="text-xs text-sutil">
            Al menos 8 caracteres. Compártela por un canal seguro: no se puede consultar después.
          </span>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-tenue">Rol</span>
          <select
            v-model="rol"
            class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
          >
            <option value="usuario">Usuario</option>
            <option value="admin">Administrador</option>
          </select>
          <span class="text-xs text-sutil">
            Un administrador puede moderar cuentas y crear otras cuentas desde este panel.
          </span>
        </label>

        <p class="text-xs text-tenue">
          La cuenta se crea activa. La persona podrá iniciar sesión con estas credenciales.
        </p>

        <p v-if="admin.errorAccion" class="text-sm text-incorrecto" role="alert">
          {{ admin.errorAccion }}
        </p>

        <div class="mt-2 flex flex-wrap gap-3">
          <button
            type="submit"
            class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-50"
            :disabled="admin.guardando"
          >
            {{ admin.guardando ? 'Creando…' : 'Crear cuenta' }}
          </button>
          <RouterLink
            to="/admin/usuarios"
            class="rounded-md border border-borde px-4 py-2 text-sm font-medium transition-colors hover:bg-panel"
          >
            Cancelar
          </RouterLink>
        </div>
      </form>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import AdminNav from '@/components/admin/AdminNav.vue'
import { useAdminStore } from '@/stores/admin'

const admin = useAdminStore()
const router = useRouter()

const username = ref('')
const email = ref('')
const password = ref('')
const rol = ref('usuario')

async function enviar() {
  const creado = await admin.crearUsuario({
    email: email.value,
    username: username.value,
    password: password.value,
    rol: rol.value,
  })

  if (creado) {
    router.push({ name: 'admin-usuario', params: { id: creado.id } })
  }
}

onMounted(() => admin.limpiarAccion())
</script>
