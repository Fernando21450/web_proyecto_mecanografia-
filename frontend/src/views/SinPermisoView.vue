<template>
  <section class="max-w-prose">
    <p class="font-mono text-5xl font-bold text-sutil">403</p>
    <h1 class="mt-2 font-mono text-2xl font-bold">Sin permiso</h1>
    <p class="mt-3 text-tenue">
      Esta zona es solo para el equipo de administración. Si crees que deberías
      tener acceso, pide a una persona administradora que revise tu cuenta.
    </p>

    <div class="mt-6 flex flex-wrap gap-3">
      <RouterLink
        to="/"
        class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
      >
        Volver al inicio
      </RouterLink>
      <RouterLink
        to="/perfil"
        class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
      >
        Ir a mi perfil
      </RouterLink>
    </div>
  </section>
</template>
