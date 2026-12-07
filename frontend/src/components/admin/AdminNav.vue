<template>
  <nav class="mt-8 flex gap-1 border-b border-borde" aria-label="Administración">
    <RouterLink
      v-for="enlace in ENLACES"
      :key="enlace.nombre"
      :to="enlace.ruta"
      class="-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors"
      :class="
        esActivo(enlace.nombre)
          ? 'border-acento text-texto'
          : 'border-transparent text-tenue hover:text-texto'
      "
    >
      {{ enlace.etiqueta }}
    </RouterLink>
  </nav>
</template>

<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()

const ENLACES = [
  { nombre: 'admin', ruta: '/admin', etiqueta: 'Resumen' },
  { nombre: 'admin-informes', ruta: '/admin/informes', etiqueta: 'Informes' },
  { nombre: 'admin-usuarios', ruta: '/admin/usuarios', etiqueta: 'Usuarios' },
  { nombre: 'admin-contenido', ruta: '/admin/contenido', etiqueta: 'Contenido' },
]

function esActivo(nombre) {
  if (nombre === 'admin-usuarios') {
    return (
      route.name === 'admin-usuarios' ||
      route.name === 'admin-usuario' ||
      route.name === 'admin-usuario-nuevo'
    )
  }

  if (nombre === 'admin-contenido') {
    return route.name === 'admin-contenido' || String(route.name ?? '').startsWith('admin-contenido-')
  }

  return route.name === nombre
}
</script>
