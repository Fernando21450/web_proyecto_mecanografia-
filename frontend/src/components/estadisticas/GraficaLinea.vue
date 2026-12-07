<template>
  <figure class="w-full">
    <svg
      :viewBox="`0 0 ${ANCHO} ${ALTO}`"
      class="w-full"
      role="img"
      :aria-label="nombre"
    >
      <!-- Rejilla horizontal de fondo -->
      <line
        v-for="(y, i) in lineasGuia"
        :key="i"
        :x1="MARGEN.izquierda"
        :x2="ANCHO - MARGEN.derecha"
        :y1="y"
        :y2="y"
        class="stroke-borde"
        stroke-width="1"
        stroke-dasharray="3 4"
      />

      <!-- Área bajo la línea -->
      <polygon v-if="puntos.length > 1" :points="area" class="fill-acento/10" />

      <!-- Línea -->
      <polyline
        v-if="puntos.length > 1"
        :points="cadenaPuntos"
        class="fill-none stroke-acento"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
      />

      <!-- Puntos. El <title> da un tooltip nativo al pasar por encima. -->
      <circle
        v-for="(punto, i) in puntos"
        :key="i"
        :cx="punto.x"
        :cy="punto.y"
        r="3"
        class="fill-acento"
      >
        <title>{{ etiquetaDe(i) }}</title>
      </circle>

      <!-- Etiquetas del eje vertical -->
      <text
        :x="MARGEN.izquierda - 8"
        :y="MARGEN.arriba + 4"
        text-anchor="end"
        class="fill-sutil font-mono"
        font-size="11"
      >
        {{ Math.round(rango.max) }}
      </text>
      <text
        :x="MARGEN.izquierda - 8"
        :y="ALTO - MARGEN.abajo + 4"
        text-anchor="end"
        class="fill-sutil font-mono"
        font-size="11"
      >
        {{ Math.round(rango.min) }}
      </text>
    </svg>

    <figcaption class="mt-1 pl-[44px] font-mono text-xs text-sutil">
      {{ puntos.length }} {{ puntos.length === 1 ? 'dato' : 'datos' }} ·
      del más antiguo al más reciente
    </figcaption>
  </figure>
</template>

<script setup>
import { computed } from 'vue'

/**
 * Gráfica de líneas en SVG puro.
 *
 * No usa ninguna librería: son unas pocas etiquetas y un cálculo de escala. Para
 * una serie de valores a lo largo del tiempo, dibujar la polilínea es más que
 * suficiente y no añade dependencias al proyecto.
 */

const ANCHO = 640
const ALTO = 220
const MARGEN = { arriba: 18, derecha: 16, abajo: 26, izquierda: 44 }

const props = defineProps({
  /** Valores a pintar, en orden cronológico. */
  valores: { type: Array, required: true },
  /** Texto de cada punto para el tooltip (opcional). */
  etiquetas: { type: Array, default: () => [] },
  /** Sufijo de la unidad, por ejemplo " WPM" o " %". */
  unidad: { type: String, default: '' },
  /** Descripción para lectores de pantalla. */
  nombre: { type: String, default: 'Evolución' },
})

/**
 * Rango vertical con un poco de aire arriba y abajo.
 *
 * Sin ese margen la línea tocaría los bordes del lienzo y el punto más alto
 * quedaría pegado al techo. Si todos los valores son iguales hay que inventar un
 * rango, porque si no la división por cero daría NaN.
 */
const rango = computed(() => {
  const valores = props.valores
  if (valores.length === 0) return { min: 0, max: 1 }

  const min = Math.min(...valores)
  const max = Math.max(...valores)

  if (min === max) {
    const aire = min === 0 ? 1 : Math.abs(min) * 0.1
    return { min: Math.max(0, min - aire), max: max + aire }
  }

  const aire = (max - min) * 0.15
  return { min: Math.max(0, min - aire), max: max + aire }
})

const lineasGuia = computed(() => {
  const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo
  return [0, 0.25, 0.5, 0.75, 1].map((fraccion) => MARGEN.arriba + fraccion * altoUtil)
})

const puntos = computed(() => {
  const { min, max } = rango.value
  const recorrido = max - min || 1
  const anchoUtil = ANCHO - MARGEN.izquierda - MARGEN.derecha
  const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo
  const total = props.valores.length

  return props.valores.map((valor, i) => {
    // Con un solo punto no hay recorrido horizontal: se centra.
    const x =
      total === 1
        ? MARGEN.izquierda + anchoUtil / 2
        : MARGEN.izquierda + (i * anchoUtil) / (total - 1)

    const y = MARGEN.arriba + altoUtil - ((valor - min) / recorrido) * altoUtil

    return { x, y, valor }
  })
})

const cadenaPuntos = computed(() =>
  puntos.value.map((punto) => `${punto.x.toFixed(1)},${punto.y.toFixed(1)}`).join(' '),
)

/** Cierra la polilínea contra la base para colorear el área de debajo. */
const area = computed(() => {
  if (puntos.value.length === 0) return ''

  const base = ALTO - MARGEN.abajo
  const primero = puntos.value[0]
  const ultimo = puntos.value[puntos.value.length - 1]
  const cuerpos = puntos.value.map((punto) => `${punto.x.toFixed(1)},${punto.y.toFixed(1)}`)

  return [`${primero.x.toFixed(1)},${base}`, ...cuerpos, `${ultimo.x.toFixed(1)},${base}`].join(' ')
})

function etiquetaDe(i) {
  const valor = `${props.valores[i]}${props.unidad}`
  return props.etiquetas[i] ? `${props.etiquetas[i]}: ${valor}` : valor
}
</script>
