<template>
  <header class="sticky top-0 z-10 border-b border-borde bg-fondo/85 backdrop-blur">
    <div class="contenedor flex h-14 items-center gap-8">
      <RouterLink
        to="/"
        class="font-mono text-base font-bold tracking-tight"
        :class="esInicio ? 'text-texto' : 'text-tenue hover:text-texto'"
      >
        Mecanografía
      </RouterLink>

      <nav aria-label="Principal">
        <ul class="flex items-center gap-1">
          <li v-for="enlace in enlacesPrincipales" :key="enlace.nombre">
            <RouterLink
              :to="enlace.ruta"
              class="block rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              :class="
                esActivo(enlace.nombre)
                  ? 'bg-panel text-texto'
                  : 'text-tenue hover:bg-panel hover:text-texto'
              "
            >
              {{ enlace.etiqueta }}
            </RouterLink>
          </li>
        </ul>
      </nav>

      <div class="ml-auto flex items-center gap-1">
        <template v-if="auth.autenticado">
          <RouterLink
            to="/perfil"
            class="block rounded-md px-3 py-1.5 text-sm transition-colors"
            :class="esActivo('perfil') ? 'text-texto' : 'text-tenue hover:text-texto'"
          >
            {{ auth.usuario.username }}
          </RouterLink>
          <button
            type="button"
            class="block rounded-md px-3 py-1.5 text-sm text-tenue transition-colors hover:text-texto"
            @click="salir"
          >
            Salir
          </button>
        </template>

        <ul v-else class="flex items-center gap-1">
          <li v-for="enlace in enlacesSesion" :key="enlace.nombre">
            <RouterLink
              :to="enlace.ruta"
              class="block rounded-md px-3 py-1.5 text-sm transition-colors"
              :class="
                esActivo(enlace.nombre) ? 'text-texto' : 'text-tenue hover:text-texto'
              "
            >
              {{ enlace.etiqueta }}
            </RouterLink>
          </li>
        </ul>

        <ThemeToggle />
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import ThemeToggle from '../ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const enlacesPrincipales = computed(() => {
  // El invitado solo ve lo que puede usar: un test y el ranking. Las lecciones,
  // los programadores y las páginas personales se ocultan para no ofrecer
  // puertas que el guard del router convertiría en un salto a login.
  const enlaces = [
    { nombre: 'test', ruta: '/test', etiqueta: 'Test' },
    ...(auth.autenticado
      ? [
          { nombre: 'lecciones', ruta: '/lecciones', etiqueta: 'Lecciones' },
          { nombre: 'programadores', ruta: '/programadores', etiqueta: 'Programadores' },
        ]
      : []),
    { nombre: 'ranking', ruta: '/ranking', etiqueta: 'Ranking' },
  ]

  if (auth.autenticado) {
    enlaces.push({ nombre: 'estadisticas', ruta: '/estadisticas', etiqueta: 'Estadísticas' })
    enlaces.push({ nombre: 'teclado', ruta: '/teclado', etiqueta: 'Teclado' })
    enlaces.push({ nombre: 'perfil', ruta: '/perfil', etiqueta: 'Perfil' })
  }

  // El panel solo se enseña a quien puede entrar; el guard del router es la
  // barrera real, esto es solo para no ofrecer una puerta que da 403.
  if (auth.esAdmin) {
    enlaces.push({ nombre: 'admin', ruta: '/admin', etiqueta: 'Admin' })
  }

  return enlaces
})

const enlacesSesion = [
  { nombre: 'login', ruta: '/login', etiqueta: 'Login' },
  { nombre: 'registro', ruta: '/registro', etiqueta: 'Registro' },
]

/**
 * Comparamos por nombre de ruta y no por la clase `router-link-active` de
 * Vue Router: esa coincidencia es por prefijo, así que "/" marcaría como activa
 * en todas las páginas. Con nombres no hay ambigüedad.
 */
const esInicio = computed(() => route.name === 'inicio')

// Las fichas cuelgan de su listado, así que también marcan esa pestaña como
// activa.
const esActivo = (nombre) =>
  route.name === nombre ||
  (nombre === 'lecciones' && route.name === 'leccion') ||
  (nombre === 'programadores' && route.name === 'programador') ||
  (nombre === 'admin' && ['admin-usuarios', 'admin-usuario'].includes(route.name))

async function salir() {
  await auth.cerrarSesion()
  router.push('/')
}
</script>
