import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { cerrarPool, consultar, enTransaccion, ejecutar } from './queries.js'
import { probarConexion } from './connection.js'
import { sembrarFragmentos } from './sembrar-fragmentos.js'
import { env } from '../config/env.js'

/**
 * Ejecutor de migraciones.
 *
 * Los archivos `NNN_nombre.sql` de esta carpeta se aplican en orden alfabético
 * y se registran en la tabla `migrations`, de modo que relanzar el script es
 * seguro: lo ya aplicado se salta.
 *
 *   npm run migrate
 */

const aqui = dirname(fileURLToPath(import.meta.url))
const CARPETA_MIGRACIONES = join(aqui, 'migrations')

/**
 * Crea la tabla de control. Va fuera de los archivos .sql a propósito: tiene que
 * existir antes de poder saber qué migraciones hay que aplicar.
 */
async function crearTablaMigraciones() {
  await ejecutar(`
    CREATE TABLE IF NOT EXISTS migrations (
      id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
      nombre     VARCHAR(255) NOT NULL,
      aplicado_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_migrations_nombre (nombre)
    ) ENGINE = InnoDB
      DEFAULT CHARSET = utf8mb4
      COLLATE = utf8mb4_unicode_ci
  `)
}

async function migracionesAplicadas() {
  const filas = await consultar('SELECT nombre FROM migrations')
  return new Set(filas.map((fila) => fila.nombre))
}

/**
 * Parte un archivo .sql en sentencias sueltas.
 *
 * Primero quita los comentarios de línea y después parte por ';'.
 *
 * El orden importa: si partiéramos primero, cada bloque empezaría por su
 * comentario y el filtro de "bloques que solo son comentarios" se los comería
 * enteros. Ya pasó, y el resultado fue registrar 001_init.sql como aplicada
 * sin haber creado ninguna tabla.
 *
 * No es un parser de SQL: sirve para los archivos que escribimos nosotros, donde
 * no hay ';' dentro de una cadena ni un '--' dentro de un literal.
 */
function dividirSentencias(sql) {
  const sinComentarios = sql
    .split('\n')
    .map((linea) => {
      const guiones = linea.indexOf('--')
      return guiones === -1 ? linea : linea.slice(0, guiones)
    })
    .join('\n')

  return sinComentarios
    .split(';')
    .map((sentencia) => sentencia.trim())
    .filter((sentencia) => sentencia !== '')
}

export async function migrar({ silencioso = false } = {}) {
  const log = silencioso ? () => {} : (...args) => console.log(...args)

  const conexion = await probarConexion()
  if (!conexion.ok) {
    throw new Error(
      `No se pudo conectar a MySQL en ${env.DB_HOST}:${env.DB_PORT} (${env.DB_NAME}): ${conexion.error}\n` +
        '¿Está levantado el contenedor? Usa `npm run db:up` desde la raíz del repositorio.',
    )
  }

  log(`MySQL ${conexion.version} en ${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}`)

  await crearTablaMigraciones()
  const aplicadas = await migracionesAplicadas()

  const archivos = (await readdir(CARPETA_MIGRACIONES))
    .filter((archivo) => archivo.endsWith('.sql'))
    .sort()

  if (archivos.length === 0) {
    log('No hay migraciones que aplicar.')
    return { aplicadas: 0, omitidas: 0 }
  }

  let aplicadasAhora = 0
  let omitidas = 0

  for (const archivo of archivos) {
    if (aplicadas.has(archivo)) {
      log(`  = ${archivo} (ya aplicada)`)
      omitidas++
      continue
    }

    const sql = await readFile(join(CARPETA_MIGRACIONES, archivo), 'utf8')
    const sentencias = dividirSentencias(sql)

    // Un archivo que no produce ninguna sentencia está mal escrito (o el
    // partidor falló). Nos negamos a registrarlo como aplicada: si lo hiciéramos,
    // la migración quedaría marcada para siempre sin haber creado nada, y solo
    // se descubriría al buscar una tabla que no existe.
    if (sentencias.length === 0) {
      throw new Error(
        `La migración ${archivo} no contiene ninguna sentencia. ` +
          'No se registra como aplicada; revisa el archivo.',
      )
    }

    // Cada migración va en su propia transacción: si una sentencia falla, la
    // migración entera se deshace y no queda el esquema a medias.
    log(`  + ${archivo} (${sentencias.length} sentencias)`)
    try {
      await enTransaccion(async (conexion) => {
        for (const sentencia of sentencias) {
          await conexion.query(sentencia)
        }
      })

      await ejecutar('INSERT INTO migrations (nombre) VALUES (?)', [archivo])
      aplicadasAhora++
    } catch (error) {
      throw new Error(
        `Fallo la migración ${archivo}: ${error.message}\n` +
          'Se ha deshecho; la base queda como estaba.',
      )
    }
  }

  const fragmentosSembrados = await sembrarFragmentos({ silencioso })

  log(`Listo. ${aplicadasAhora} aplicada(s), ${omitidas} ya estaba(n).`)
  return { aplicadas: aplicadasAhora, omitidas, fragmentosSembrados }
}

// Solo se ejecuta si se llama directamente (`npm run migrate`), no al importarse.
// Comparamos rutas resueltas en vez de URLs: en Windows import.meta.url trae
// barras y drive en mayúsculas y la comparación directa falla.
const invocadoDirectamente =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (invocadoDirectamente) {
  try {
    await migrar()
    await cerrarPool()
    process.exit(0)
  } catch (error) {
    console.error(`\n${error.message}`)
    await cerrarPool().catch(() => {})
    process.exit(1)
  }
}
