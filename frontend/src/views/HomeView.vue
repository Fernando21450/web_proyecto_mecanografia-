<template>
  <section>
    <h1 class="font-mono text-3xl font-bold">Mecanografía</h1>

    <template v-if="auth.autenticado">
      <p class="mt-3 max-w-prose text-tenue">
        Practica mecanografía en español de verdad: con ñ, tildes, ¿ y ¡. Tests sueltos, 50
        lecciones progresivas y fragmentos de código para dejar de mirar el teclado.
      </p>

      <div class="mt-8 flex flex-wrap gap-3">
        <RouterLink
          to="/test"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
        >
          Empezar un test
        </RouterLink>
        <RouterLink
          to="/lecciones"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Ver lecciones
        </RouterLink>
        <RouterLink
          to="/programadores"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Practicar código
        </RouterLink>
        <RouterLink
          to="/estadisticas"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Ver mi progreso
        </RouterLink>
      </div>
    </template>

    <template v-else>
      <p class="mt-3 max-w-prose text-tenue">
        Practica mecanografía en español de verdad: con ñ, tildes, ¿ y ¡. Como invitado puedes
        hacer un test y consultar el ranking. Crea una cuenta para guardar tus marcas, seguir tu
        progreso y practicar lecciones y código.
      </p>

      <div class="mt-8 flex flex-wrap gap-3">
        <RouterLink
          to="/test"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
        >
          Empezar un test
        </RouterLink>
        <RouterLink
          to="/ranking"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Ver ranking
        </RouterLink>
        <RouterLink
          to="/registro"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Crear cuenta
        </RouterLink>
      </div>
    </template>
  </section>
</template>

<script setup>
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>
