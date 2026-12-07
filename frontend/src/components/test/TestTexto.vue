<template>
  <p class="font-mono text-2xl leading-relaxed select-none" aria-label="Texto para teclear">
    <span
      v-for="caracter in test.caracteres"
      :key="caracter.indice"
      :class="[
        estilos[caracter.estado],
        caracter.indice === test.indiceCursor && 'cursor-borde',
      ]"
      >{{ caracter.caracter }}</span
    >

    <!-- Cursor al final del texto, cuando ya no queda carácter que alojar la barra. -->
    <span v-if="test.indiceCursor >= test.caracteres.length" class="cursor-borde" aria-hidden="true"
      >&nbsp;</span
    >
  </p>
</template>

<script setup>
import { useTestStore, PENDIENTE, CORRECTO, INCORRECTO } from '@/stores/test'

const test = useTestStore()

/*
 * Se muestra siempre el carácter esperado, también cuando está mal tecleado:
 * si pintamos la tecla pulsada, el texto de referencia se vuelve ilegible y en
 * una app de aprendizaje el texto es justo lo que hay que leer. El rojo ya
 * marca el error.
 *
 * Cada estado apunta a un nombre de clase completo y literal porque Tailwind
 * escanea los archivos como texto plano: no reconoce clases construidas por
 * concatenación.
 */
const estilos = {
  [PENDIENTE]: 'text-pendiente',
  [CORRECTO]: 'text-correcto',
  [INCORRECTO]: 'text-incorrecto',
}
</script>
