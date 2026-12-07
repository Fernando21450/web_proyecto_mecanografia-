import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

/**
 * Clave en localStorage. Debe coincidir con la que lee el script de index.html:
 * si se desincronizan, la primera recarga tras alternar el tema daría un destello.
 */
export const CLAVE_TEMA = 'tema'

const TEMA_CLARO = 'claro'
const TEMA_OSCURO = 'oscuro'

/**
 * Estado del tema claro/oscuro.
 *
 * El script de index.html ya aplicó la clase "dark" en el <html> antes de montar
 * Vue, así que este store no decide el tema inicial: solo lo refleja y lo cambia.
 */
export const useTemaStore = defineStore('tema', () => {
  const tema = ref(TEMA_CLARO)

  /** ¿Estamos en modo oscuro? */
  const esOscuro = computed(() => tema.value === TEMA_OSCURO)

  /**
   * Lee el tema que ya está aplicado en el DOM para que el store y lo que ve el
   * usuario no puedan contradecirse. Se llama una vez desde main.js, antes de montar.
   */
  function iniciar() {
    const estaOscuro = document.documentElement.classList.contains('dark')
    tema.value = estaOscuro ? TEMA_OSCURO : TEMA_CLARO
  }

  /** Cambia entre claro y oscuro, lo persiste y lo aplica al documento. */
  function alternar() {
    tema.value = esOscuro.value ? TEMA_CLARO : TEMA_OSCURO

    localStorage.setItem(CLAVE_TEMA, tema.value)
    document.documentElement.classList.toggle('dark', esOscuro.value)
  }

  return { tema, esOscuro, iniciar, alternar }
})
