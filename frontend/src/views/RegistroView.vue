<template>
  <section class="mx-auto max-w-sm">
    <h1 class="font-mono text-3xl font-bold">Crear cuenta</h1>
    <p class="mt-3 text-sm text-tenue">
      Una cuenta guarda tus tests, tus rachas y tu progreso en las lecciones.
    </p>

    <form class="mt-8 flex flex-col gap-4" novalidate @submit.prevent="enviar">
      <label class="flex flex-col gap-1.5">
        <span class="text-xs font-medium text-tenue">Nombre de usuario</span>
        <input
          v-model="username"
          type="text"
          autocomplete="username"
          class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
        />
        <span class="text-xs text-sutil">De 3 a 50 caracteres: letras, números y guion bajo.</span>
      </label>

      <label class="flex flex-col gap-1.5">
        <span class="text-xs font-medium text-tenue">Email</span>
        <input
          v-model="email"
          type="email"
          autocomplete="email"
          class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
        />
      </label>

      <label class="flex flex-col gap-1.5">
        <span class="text-xs font-medium text-tenue">Contraseña</span>
        <input
          v-model="password"
          type="password"
          autocomplete="new-password"
          class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
        />
        <span class="text-xs text-sutil">Al menos 8 caracteres.</span>
      </label>

      <p v-if="error" class="text-sm text-incorrecto" role="alert">{{ error }}</p>

      <button
        type="submit"
        class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-50"
        :disabled="enviando"
      >
        {{ enviando ? 'Creando…' : 'Crear cuenta' }}
      </button>
    </form>

    <p class="mt-6 text-sm text-tenue">
      ¿Ya tienes cuenta?
      <RouterLink to="/login" class="text-acento hover:underline">Inicia sesión</RouterLink>
    </p>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { mensajeDeError } from '@/utils/errores'

const auth = useAuthStore()
const router = useRouter()

const username = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const enviando = ref(false)

async function enviar() {
  error.value = ''
  enviando.value = true

  try {
    await auth.registrar({
      email: email.value,
      username: username.value,
      password: password.value,
    })

    router.push('/')
  } catch (fallo) {
    error.value = mensajeDeError(fallo)
  } finally {
    enviando.value = false
  }
}
</script>
