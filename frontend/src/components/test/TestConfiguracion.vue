<template>
  <div class="flex flex-wrap items-center gap-3">
    <!-- Modo por tiempo -->
    <div class="flex items-center gap-2">
      <span class="text-xs text-tenue">Por tiempo</span>
      <div class="flex gap-1">
        <button
          v-for="opcion in opcionesTiempo"
          :key="opcion"
          type="button"
          class="rounded-md border px-3 py-1 font-mono text-sm transition-colors"
          :class="
            test.modo === MODO_TIEMPO && test.duracionSegundos === opcion
              ? 'border-transparent bg-acento text-panel'
              : 'border-borde text-texto hover:bg-panel'
          "
          @click="test.configurar({ modo: MODO_TIEMPO, duracionSegundos: opcion })"
        >
          {{ opcion }}s
        </button>
      </div>
    </div>

    <!-- Modo por palabras -->
    <div class="flex items-center gap-2">
      <span class="text-xs text-tenue">Por palabras</span>
      <div class="flex gap-1">
        <button
          v-for="opcion in opcionesPalabras"
          :key="opcion"
          type="button"
          class="rounded-md border px-3 py-1 font-mono text-sm transition-colors"
          :class="
            test.modo === MODO_PALABRAS && test.cantidadPalabras === opcion
              ? 'border-transparent bg-acento text-panel'
              : 'border-borde text-texto hover:bg-panel'
          "
          @click="test.configurar({ modo: MODO_PALABRAS, cantidadPalabras: opcion })"
        >
          {{ opcion }}
        </button>
      </div>
    </div>

    <!-- Lista de palabras -->
    <label class="flex items-center gap-2 text-xs text-tenue">
      Texto
      <select
        :value="test.lista"
        class="rounded-md border border-borde bg-panel px-2 py-1 font-mono text-sm text-texto"
        @change="cambiarLista"
      >
        <option value="mixto">Mixto</option>
        <option value="comun">Común</option>
        <option value="tildes">Tildes y ñ</option>
      </select>
    </label>
  </div>
</template>

<script setup>
import { useTestStore, MODO_TIEMPO, MODO_PALABRAS } from '@/stores/test'

const test = useTestStore()

const opcionesTiempo = [15, 30, 60]
const opcionesPalabras = [10, 25, 50]

/**
 * Tras elegir una lista quitamos el foco: si se lo dejamos, la siguiente tecla
 * que escriba el usuario se iría al desplegable en vez de al test.
 */
function cambiarLista(evento) {
  test.configurar({ lista: evento.target.value })
  evento.target.blur()
}
</script>
