<template>
  <section>
    <h1 class="font-mono text-3xl font-bold">Test</h1>
    <p class="mt-3 max-w-prose text-tenue">
      Elige cómo quieres practicar y empieza a teclear. El test arranca con tu primera tecla.
    </p>

    <!-- Un invitado solo prueba una vez. Al terminar se marca en el navegador y
         aquí se le pide una cuenta para seguir practicando. -->
    <div
      v-if="bloqueado && test.estado !== TERMINADO"
      class="mt-8 max-w-prose rounded-lg border border-borde p-6"
    >
      <h2 class="font-mono text-xl font-bold">Ya has probado el test</h2>
      <p class="mt-2 text-tenue">
        Los invitados pueden hacer un test y consultar el ranking. Crea una cuenta para seguir
        practicando, guardar tu historial y desbloquear lecciones y programadores.
      </p>
      <div class="mt-5 flex flex-wrap gap-3">
        <RouterLink
          to="/registro"
          class="rounded-md bg-acento px-4 py-2 text-sm font-medium text-panel transition-opacity hover:opacity-90"
        >
          Crear cuenta
        </RouterLink>
        <RouterLink
          to="/login"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Iniciar sesión
        </RouterLink>
        <RouterLink
          to="/ranking"
          class="rounded-md border border-borde px-4 py-2 text-sm font-medium text-texto transition-colors hover:bg-panel"
        >
          Ver ranking
        </RouterLink>
      </div>
    </div>

    <div v-else class="mt-8 space-y-8">
      <!-- Se oculta mientras se teclea para no cambiar la configuración bajo las manos. -->
      <TestConfiguracion v-if="puedeConfigurar && test.estado !== EN_CURSO" />

      <TestResultado v-if="test.estado === TERMINADO" />

      <template v-else>
        <TestMarcador v-if="test.estado === EN_CURSO" />

        <TestTexto />

        <p v-if="test.estado === ESPERANDO" class="font-mono text-sm text-tenue">
          Empieza a teclear
        </p>
        <p v-else class="text-xs text-sutil">
          <kbd class="rounded border border-borde px-1 py-0.5 font-mono">Retroceso</kbd> borra.
          Los signos de apertura y cierre se teclean tal cual.
        </p>
      </template>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import TestConfiguracion from '@/components/test/TestConfiguracion.vue'
import TestMarcador from '@/components/test/TestMarcador.vue'
import TestResultado from '@/components/test/TestResultado.vue'
import TestTexto from '@/components/test/TestTexto.vue'
import { useAuthStore } from '@/stores/auth'
import { useTestStore, EN_CURSO, TERMINADO, ESPERANDO } from '@/stores/test'
import { marcarTestInvitadoUsado, testInvitadoUsado } from '@/utils/invitado'

const test = useTestStore()
const auth = useAuthStore()

/** El invitado ya gastó su único test en este navegador. */
const invitadoHaUsado = ref(testInvitadoUsado())
const bloqueado = computed(() => !auth.autenticado && invitadoHaUsado.value)
const puedeConfigurar = computed(() => !bloqueado.value)

/** Controles de formulario a los que el test no debe robar las teclas. */
const ETIQUETAS_DE_FORMULARIO = ['INPUT', 'SELECT', 'TEXTAREA']

/**
 * Envolvemos la acción en una función propia en lugar de pasar
 * `test.registrarTecla` a addEventListener: así quitar el listener usa
 * exactamente la misma referencia.
 *
 * El listener está en `window` porque el test no tiene campo de texto propio, y
 * eso arrastra las teclas de cualquier control que tenga el foco. Con el
 * selector de la lista abierto, escribir "t" arrancaría el test con esa letra.
 */
function alPulsarTecla(evento) {
  if (ETIQUETAS_DE_FORMULARIO.includes(evento.target?.tagName)) return
  test.registrarTecla(evento)
}

// El guardado del invitado se marca al terminar, no al entrar: abandonar a
// medias no debe gastar el intento. Se deja ver el resultado, pero ya no se
// ofrece la configuración para empezar otro.
watch(
  () => test.estado,
  (estado) => {
    if (estado === TERMINADO && !auth.autenticado) {
      marcarTestInvitadoUsado()
      invitadoHaUsado.value = true
    }
  },
)

onMounted(() => {
  // Una sesión nueva por cada visita a la vista.
  test.reiniciar()
  window.addEventListener('keydown', alPulsarTecla)
})

onUnmounted(() => {
  window.removeEventListener('keydown', alPulsarTecla)
  // Sin esto el intervalo seguiría corriendo y el test se "terminaría" solo
  // mientras el usuario está en otra página.
  test.detener()
})
</script>
