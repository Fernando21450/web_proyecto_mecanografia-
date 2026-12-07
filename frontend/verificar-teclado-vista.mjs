import { createPinia } from 'pinia'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'

/**
 * Comprobación de `TecladoView.vue` sin navegador.
 *
 * La vista pinta un bloque aparte para acentos y símbolos. Al separar el mapa
 * de calor en un componente, ese bloque se quedó llamando helpers que ya no
 * existían y la página fallaba en cuanto había una tilde. Este render SSR con
 * datos reales evita que vuelva a pasar.
 */

const servidor = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

const EnlaceFalso = {
  props: { to: { type: [String, Object], default: '' } },
  setup(props, { slots }) {
    return () => h('a', { href: typeof props.to === 'string' ? props.to : '' }, slots.default?.())
  },
}

try {
  const { default: TecladoView } = await servidor.ssrLoadModule('/src/views/TecladoView.vue')
  const { useTecladoStore } = await servidor.ssrLoadModule('/src/stores/teclado.js')

  const pinia = createPinia()
  const teclado = useTecladoStore(pinia)
  teclado.datos = {
    resumen: {
      pulsaciones: 18,
      aciertos: 14,
      errores: 4,
      precision: 77.78,
      teclasMedidas: 3,
      tiempoMedioMs: 140,
    },
    teclas: [
      { tecla: 'a', pulsaciones: 10, errores: 2, precision: 80, tiempoMedioMs: 100, muestrasTiempo: 10 },
      { tecla: 'á', pulsaciones: 5, errores: 1, precision: 80, tiempoMedioMs: 180, muestrasTiempo: 5 },
      { tecla: 'ñ', pulsaciones: 3, errores: 1, precision: 66.67, tiempoMedioMs: 200, muestrasTiempo: 3 },
    ],
  }

  const app = createSSRApp({ render: () => h(TecladoView) })
  app.component('RouterLink', EnlaceFalso)
  app.use(pinia)

  const html = await renderToString(app)

  const comprobaciones = [
    ['la vista deja de estar cargando', !html.includes('Cargando…')],
    ['pinta el resumen', html.includes('Pulsaciones') && html.includes('77.78')],
    ['pinta el mapa de calor', html.includes('Mapa de calor')],
    ['pinta los acentos fuera del mapa', html.includes('Acentos y otras teclas') && html.includes('á')],
    ['pinta las teclas a mejorar', html.includes('Teclas a mejorar')],
  ]

  for (const [nombre, ok] of comprobaciones) {
    console.log(`${ok ? 'OK   ' : 'FALLA'} ${nombre}`)
  }

  if (comprobaciones.some(([, ok]) => !ok)) process.exitCode = 1
} finally {
  await servidor.close()
}
