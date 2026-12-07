<template>
  <div class="flex min-h-dvh flex-col bg-fondo text-texto">
    <AppHeader />

    <main class="contenedor w-full flex-1 py-10">
      <RouterView />
    </main>

    <footer class="border-t border-borde">
      <div class="contenedor flex h-12 items-center justify-between text-xs text-tenue">
        <span>Mecanografía</span>
      </div>
    </footer>
  </div>
</template>

<script setup>
import AppHeader from './AppHeader.vue'
</script>
