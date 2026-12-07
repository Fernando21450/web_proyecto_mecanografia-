import { crearApp } from './src/app.js'
import { SECRETO_DE_EJEMPLO, env } from './src/config/env.js'
import { probarConexion } from './src/db/connection.js'
import { cerrarPool } from './src/db/queries.js'

// Aviso, no error: en desarrollo es cómodo arrancar sin más, pero saber que el
// secreto es el de ejemplo evita desplegar por accidente con él.
if (env.JWT_SECRET === SECRETO_DE_EJEMPLO) {
  console.warn(
    '[config] Estás usando el JWT_SECRET de ejemplo. Vale para desarrollo, ' +
      'pero genera uno propio antes de desplegar.',
  )
}

/**
 * Arranque del backend.
 *
 * Antes de aceptar peticiones comprobamos que MySQL responde. Al revés, el
 * servicio quedaría levantado devolviendo 503 en todo, que es peor que no
 * arrancar: parece que hay un problema de aplicación y el problema es la base.
 */
const conexion = await probarConexion()

if (!conexion.ok) {
  console.error(
    `\nNo se pudo conectar a MySQL en ${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}.\n` +
      `  ${conexion.error}\n\n` +
      'Comprueba que el contenedor está en marcha:  npm run db:up\n' +
      'Y que backend/.env apunta al host y puerto correctos.\n',
  )
  process.exit(1)
}

console.log(`Base de datos: MySQL ${conexion.version} en ${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}`)

const app = crearApp()

const servidor = app.listen(env.PORT, () => {
  console.log(`API escuchando en http://localhost:${env.PORT}`)
  console.log(`Entorno: ${env.NODE_ENV}`)
  console.log(`Health:  http://localhost:${env.PORT}/api/health`)
})

/**
 * Apagado ordenado.
 *
 * Sin esto, Ctrl+C corta el proceso con el pool abierto y MySQL se queda con
 * conexiones huérfanas hasta que pase el timeout. Primero dejamos de aceptar
 * conexiones nuevas, luego esperamos a que terminen las que ya estaban en curso.
 */
function apagar(senal) {
  console.log(`\n${senal} recibido, cerrando...`)

  servidor.close(async (error) => {
    if (error) {
      console.error('Error al cerrar el servidor:', error)
    }

    try {
      await cerrarPool()
      console.log('Pool de MySQL cerrado.')
    } catch (errorPool) {
      console.error('Error al cerrar el pool:', errorPool)
    }

    process.exit(error ? 1 : 0)
  })

  // Si alguna conexión se queda colgada, no esperamos indefinidamente.
  setTimeout(() => {
    console.error('Cierre forzado tras 10 s.')
    process.exit(1)
  }, 10_000).unref()
}

process.on('SIGINT', () => apagar('SIGINT'))
process.on('SIGTERM', () => apagar('SIGTERM'))
