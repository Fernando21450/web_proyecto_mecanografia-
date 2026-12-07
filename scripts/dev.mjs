/**
 * Levanta backend y frontend a la vez con un solo `npm run dev` en la raíz.
 *
 * Hecho a mano en vez de con `concurrently` para no añadir una dependencia más:
 * son unas sesenta líneas y así el comportamiento de Ctrl+C y de la salida de
 * cada proceso queda bajo nuestro control.
 */
import { spawn } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const esWindows = process.platform === 'win32'

const procesos = [
  { nombre: 'backend', color: '\u001b[36m', argumentos: ['run', 'dev', '--workspace', 'backend'] },
  { nombre: 'frontend', color: '\u001b[35m', argumentos: ['run', 'dev', '--workspace', 'frontend'] },
]

const hijos = []
let apagando = false

for (const { nombre, color, argumentos } of procesos) {
  /** Un prefijo por línea, para distinguir de un vistazo qué proceso habla. */
  const etiquetar = (fragmento) =>
    String(fragmento)
      .split('\n')
      .filter((linea) => linea.trim() !== '')
      .map((linea) => `${color}[${nombre}]\u001b[0m ${linea}`)
      .join('\n')

  // `shell: true` en Windows no es opcional: npm es un .cmd, y Node se niega a
  // lanzarlo directamente desde la versión que corrigió el fallo de ejecución de
  // archivos .bat (CVE-2024-27980). Sin esto falla con `spawn EINVAL`.
  const hijo = spawn('npm', argumentos, {
    cwd: raiz,
    shell: esWindows,
    windowsHide: true,
    // En Linux y macOS, grupo de procesos propio para poder matar a los hijos de
    // npm con una sola señal.
    detached: !esWindows,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  hijo.stdout.on('data', (datos) => console.log(etiquetar(datos)))
  hijo.stderr.on('data', (datos) => console.error(etiquetar(datos)))

  hijo.on('error', (error) => {
    console.error(`\n[dev] No se pudo arrancar ${nombre}: ${error.message}`)
    apagar(1)
  })

  hijo.on('exit', (codigo) => {
    if (apagando) return

    // Si uno de los dos se cae, el otro sin él no sirve de nada.
    console.error(`\n[dev] ${nombre} terminó con código ${codigo}. Parando el resto.`)
    apagar(codigo ?? 1)
  })

  hijos.push({ hijo, nombre })
}

/** Mata un proceso y todos los que cuelgan de él. */
function matarArbol(hijo) {
  if (hijo.exitCode !== null || hijo.killed) return

  if (esWindows) {
    // /T mata el árbol: el hijo de este proceso es npm, y el de npm es el
    // servidor. Sin /T el servidor Express se queda huérfano ocupando el 3000.
    spawn('taskkill', ['/pid', String(hijo.pid), '/T', '/F'], { windowsHide: true })
    return
  }

  try {
    process.kill(-hijo.pid, 'SIGTERM')
  } catch {
    hijo.kill('SIGTERM')
  }
}

function apagar(codigo = 0) {
  if (apagando) return
  apagando = true

  for (const { hijo } of hijos) {
    matarArbol(hijo)
  }

  // Margen para que taskkill y las señales terminen antes de salir.
  setTimeout(() => process.exit(codigo), 500)
}

process.on('SIGINT', () => apagar(0))
process.on('SIGTERM', () => apagar(0))
