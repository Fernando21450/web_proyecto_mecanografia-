<template>
  <section class="mx-auto max-w-sm">
    <h1 class="font-mono text-3xl font-bold">Iniciar sesión</h1>
    <p class="mt-3 text-sm text-tenue">
      Entra para guardar tus tests, seguir tu progreso y aparecer en el ranking.
    </p>

    <form class="mt-8 flex flex-col gap-4" novalidate @submit.prevent="enviar">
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
          autocomplete="current-password"
          class="rounded-md border border-borde bg-panel px-3 py-2 text-sm text-texto outline-none transition-colors focus:border-acento"
        />
      </label>

      <p v-if="error" class="text-sm text-incorrecto" role="alert">{{ error }}</p>

      <button
        type="submit"
        class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-50"
        :disabled="enviando"
      >
        {{ enviando ? 'Entrando…' : 'Entrar' }}
      </button>
    </form>

    <p class="mt-6 text-sm text-tenue">
      ¿No tienes cuenta?
      <RouterLink to="/registro" class="text-acento hover:underline">Regístrate</RouterLink>
    </p>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { mensajeDeError } from '@/utils/errores'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const error = ref('')
const enviando = ref(false)

async function enviar() {
  error.value = ''
  enviando.value = true

  try {
    await auth.iniciarSesion({ email: email.value, password: password.value })

    // Si llegamos aquí tras intentar entrar en una página protegida, volvemos
    // a ella; si no, al inicio.
    const destino = typeof route.query.destino === 'string' ? route.query.destino : '/'
    router.push(destino)
  } catch (fallo) {
    error.value = mensajeDeError(fallo)
  } finally {
    enviando.value = false
  }
}
</script>
