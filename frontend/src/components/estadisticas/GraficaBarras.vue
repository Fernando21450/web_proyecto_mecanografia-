<template>
  <figure class="w-full">
    <p v-if="!hayRepresentacion" class="py-4 text-sm text-tenue">
      No hay datos que representar.
    </p>

    <svg
      v-else
      :viewBox="horizontal ? `0 0 ${ANCHO} ${altoHorizontal}` : `0 0 ${ANCHO} ${ALTO_VERTICAL}`"
      class="w-full"
      role="img"
      :aria-label="nombre"
    >
      <g v-if="horizontal">
        <g v-for="(barra, indice) in barrasHorizontales" :key="indice">
          <text
            :x="MARGEN_HORIZONTAL.izquierda - 10"
            :y="barra.centroY + 4"
            text-anchor="end"
            class="fill-tenue font-mono"
            font-size="12"
          >
            {{ recortar(barra.etiqueta) }}
          </text>

          <rect
            v-if="barra.ancho > 0"
            :x="barra.x"
            :y="barra.y"
            :width="barra.ancho"
            :height="altoBarraHorizontal"
            rx="2"
            class="fill-acento/80 transition-opacity hover:opacity-80"
          >
            <title>{{ textoBarra(barra) }}</title>
          </rect>

          <text
            :x="barra.xValor"
            :y="barra.centroY + 4"
            class="fill-texto font-mono"
            font-size="12"
          >
            {{ textoValor(barra.valor) }}
          </text>
        </g>
      </g>

      <g v-else>
        <line
          v-for="(linea, indice) in lineasGuia"
          :key="indice"
          :x1="MARGEN_VERTICAL.izquierda"
          :x2="ANCHO - MARGEN_VERTICAL.derecha"
          :y1="linea.y"
          :y2="linea.y"
          class="stroke-borde"
          stroke-width="1"
          stroke-dasharray="3 4"
        />

        <rect
          v-for="(barra, indice) in barrasVerticales"
          :key="indice"
          :x="barra.x"
          :y="barra.y"
          :width="anchoBarra"
          :height="barra.alto"
          rx="2"
          class="fill-acento/80 transition-opacity hover:opacity-80"
        >
          <title>{{ textoBarra(barra) }}</title>
        </rect>

        <text
          :x="MARGEN_VERTICAL.izquierda - 8"
          :y="MARGEN_VERTICAL.arriba + 4"
          text-anchor="end"
          class="fill-sutil font-mono"
          font-size="11"
        >
          {{ textoValor(maximo) }}
        </text>
        <text
          :x="MARGEN_VERTICAL.izquierda - 8"
          :y="ALTO_VERTICAL - MARGEN_VERTICAL.abajo + 4"
          text-anchor="end"
          class="fill-sutil font-mono"
          font-size="11"
        >
          0
        </text>

        <text
          v-for="indice in indicesEtiquetas"
          :key="indice"
          :x="barrasVerticales[indice].centroX"
          :y="ALTO_VERTICAL - MARGEN_VERTICAL.abajo + 18"
          text-anchor="middle"
          class="fill-sutil font-mono"
          font-size="10"
        >
          {{ barrasVerticales[indice].etiqueta }}
        </text>
      </g>
    </svg>
  </figure>
</template>

<script setup>
import { computed } from 'vue'

/**
 * Gráfica de barras en SVG puro, sin librerías.
 *
 * La variante vertical sirve para una serie temporal y la horizontal para
 * rankings. Los valores `null` no se dibujan: así una media sin datos no se
 * confunde con un cero real. El tooltip es el `<title>` nativo del SVG.
 */
const props = defineProps({
  valores: { type: Array, required: true },
  etiquetas: { type: Array, default: () => [] },
  unidad: { type: String, default: '' },
  decimales: { type: Number, default: 0 },
  nombre: { type: String, default: 'Gráfica de barras' },
  horizontal: { type: Boolean, default: false },
})

const ANCHO = 720
const ALTO_VERTICAL = 280
const MARGEN_VERTICAL = { arriba: 20, derecha: 16, abajo: 42, izquierda: 68 }
const MARGEN_HORIZONTAL = { arriba: 12, derecha: 76, abajo: 12, izquierda: 168 }
const ALTO_FILA_HORIZONTAL = 34

const filas = computed(() =>
  props.valores
    .map((valor, indice) => {
      const numero = Number(valor)
      return {
        etiqueta: props.etiquetas[indice] ?? String(indice + 1),
        valor:
          valor === null || valor === undefined || !Number.isFinite(numero)
            ? null
            : Math.max(0, numero),
      }
    })
    .filter((fila) => fila.valor !== null),
)

const maximo = computed(() => Math.max(0, ...filas.value.map((fila) => fila.valor)))
const hayRepresentacion = computed(() => filas.value.length > 0 && maximo.value > 0)

const anchoUtilVertical = ANCHO - MARGEN_VERTICAL.izquierda - MARGEN_VERTICAL.derecha
const altoUtilVertical = ALTO_VERTICAL - MARGEN_VERTICAL.arriba - MARGEN_VERTICAL.abajo

const ranura = computed(() => anchoUtilVertical / Math.max(filas.value.length, 1))
const anchoBarra = computed(() => Math.max(2, Math.min(26, ranura.value * 0.68)))

const barrasVerticales = computed(() =>
  filas.value.map((fila, indice) => {
    const alto = (fila.valor / maximo.value) * altoUtilVertical
    return {
      ...fila,
      x: MARGEN_VERTICAL.izquierda + indice * ranura.value + (ranura.value - anchoBarra.value) / 2,
      y: MARGEN_VERTICAL.arriba + altoUtilVertical - alto,
      alto,
      centroX: MARGEN_VERTICAL.izquierda + (indice + 0.5) * ranura.value,
    }
  }),
)

const lineasGuia = computed(() =>
  [0, 0.5, 1].map((fraccion) => ({
    y: MARGEN_VERTICAL.arriba + altoUtilVertical - fraccion * altoUtilVertical,
  })),
)

const indicesEtiquetas = computed(() => {
  const total = filas.value.length
  if (total <= 10) return filas.value.map((_, indice) => indice)

  const paso = Math.ceil(total / 8)
  const indices = []
  for (let indice = 0; indice < total; indice += paso) indices.push(indice)
  if (indices[indices.length - 1] !== total - 1) indices.push(total - 1)
  return indices
})

const altoHorizontal = computed(() =>
  Math.max(
    120,
    filas.value.length * ALTO_FILA_HORIZONTAL + MARGEN_HORIZONTAL.arriba + MARGEN_HORIZONTAL.abajo,
  ),
)
const anchoUtilHorizontal = ANCHO - MARGEN_HORIZONTAL.izquierda - MARGEN_HORIZONTAL.derecha
const alturaFilaHorizontal = computed(
  () =>
    (altoHorizontal.value - MARGEN_HORIZONTAL.arriba - MARGEN_HORIZONTAL.abajo) /
    Math.max(filas.value.length, 1),
)
const altoBarraHorizontal = computed(() =>
  Math.max(10, Math.min(20, alturaFilaHorizontal.value * 0.55)),
)

const barrasHorizontales = computed(() =>
  filas.value.map((fila, indice) => {
    const centroY =
      MARGEN_HORIZONTAL.arriba + (indice + 0.5) * alturaFilaHorizontal.value
    const ancho = (fila.valor / maximo.value) * anchoUtilHorizontal
    return {
      ...fila,
      x: MARGEN_HORIZONTAL.izquierda,
      y: centroY - altoBarraHorizontal.value / 2,
      ancho,
      centroY,
      xValor: MARGEN_HORIZONTAL.izquierda + ancho + 8,
    }
  }),
)

const formateador = computed(
  () =>
    new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: props.decimales,
      maximumFractionDigits: props.decimales,
    }),
)

function formatear(valor) {
  return formateador.value.format(Number(valor) || 0)
}

function textoValor(valor) {
  return `${formatear(valor)}${props.unidad}`
}

function textoBarra(fila) {
  return `${fila.etiqueta}: ${textoValor(fila.valor)}`
}

function recortar(texto) {
  const valor = String(texto ?? '')
  const limite = 24
  return valor.length > limite ? `${valor.slice(0, limite - 1)}…` : valor
}
</script>
