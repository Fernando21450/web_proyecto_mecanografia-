import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'

/**
 * Comprobación de `GraficaBarras.vue` sin navegador.
 *
 * Vite compila el componente y Vue lo renderiza a HTML en el servidor. Así se
 * comprueba que el SVG, las etiquetas, las barras y el estado vacío existen de
 * verdad, no solo que el archivo compila.
 */

const servidor = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { default: GraficaBarras } = await servidor.ssrLoadModule(
    '/src/components/estadisticas/GraficaBarras.vue',
  )

  const vertical = await renderToString(
    createSSRApp({
      render: () =>
        h(GraficaBarras, {
          valores: [0, 12, 8, null, 20],
          etiquetas: ['1 nov', '2 nov', '3 nov', '4 nov', '5 nov'],
          unidad: ' WPM',
          decimales: 1,
          nombre: 'Prueba vertical',
        }),
    }),
  )

  const horizontal = await renderToString(
    createSSRApp({
      render: () =>
        h(GraficaBarras, {
          valores: [55, 40, 20],
          etiquetas: ['ana', 'luis', 'marta'],
          unidad: ' WPM',
          horizontal: true,
          nombre: 'Prueba horizontal',
        }),
    }),
  )

  const vacia = await renderToString(
    createSSRApp({
      render: () => h(GraficaBarras, { valores: [0, 0], etiquetas: ['a', 'b'] }),
    }),
  )

  const comprobaciones = [
    ['vertical dibuja SVG', vertical.includes('<svg')],
    ['vertical pinta barras', (vertical.match(/<rect/g) ?? []).length === 4],
    ['vertical pinta etiquetas del eje X', vertical.includes('5 nov')],
    ['vertical escribe la unidad', vertical.includes('20,0 WPM')],
    ['horizontal dibuja SVG', horizontal.includes('<svg')],
    ['horizontal pinta tres barras', (horizontal.match(/<rect/g) ?? []).length === 3],
    ['horizontal escribe valores', horizontal.includes('55 WPM')],
    ['serie todo a cero muestra estado vacío', vacia.includes('No hay datos que representar.')],
  ]

  for (const [nombre, ok] of comprobaciones) {
    console.log(`${ok ? 'OK   ' : 'FALLA'} ${nombre}`)
  }

  if (comprobaciones.some(([, ok]) => !ok)) process.exitCode = 1
} finally {
  await servidor.close()
}
