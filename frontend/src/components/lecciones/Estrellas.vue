<template>
  <span
    class="inline-flex items-center gap-0.5"
    role="img"
    :aria-label="`${estrellas} de 3 estrellas`"
  >
    <svg
      v-for="posicion in 3"
      :key="posicion"
      viewBox="0 0 20 20"
      class="h-4 w-4"
      :class="posicion <= estrellas ? 'text-acento' : 'text-borde'"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z" />
    </svg>
  </span>
</template>

<script setup>
defineProps({
  estrellas: { type: Number, default: 0 },
})
</script>
