import mysql from 'mysql2/promise'

import { env } from '../config/env.js'

/**
 * Pool de conexiones a MySQL.
 */
export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,

  charset: 'utf8mb4_unicode_ci',

  /**
   * Devuelve las fechas como cadena en lugar de como objeto Date.
   *
   * Sin esto, mysql2 convierte DATETIME a Date usando la zona horaria del
   * proceso, así que el mismo registro da horas distintas según dónde corra el
   * backend. Para un historial de tests eso se nota: los gráficos de la página
   * de estadísticas se descuadran por horas.
   */
  dateStrings: true,

  /**
   * Devuelve las columnas DECIMAL como número, no como cadena.
   *
   * Afecta a `precision_`, `consistencia` y a los AVG de las estadísticas. Sin
   * esto el frontend recibiría "95.50" en lugar de 95.5, y las operaciones del
   * gráfico tendrían que convertir a mano en cada consulta.
   */
  decimalNumbers: true,

  // Números grandes fuera de precisión de JS (BIGINT) llegan como cadena en
  // lugar de perder precisión. Con `bigNumberStrings: false` eso ocurre solo
  // cuando de verdad no caben en un Number: así COUNT y SUM, que aquí son
  // pequeños, llegan como número, y un contador gigante seguiría llegando como
  // cadena sin corromperse.
  supportBigNumbers: true,
  bigNumberStrings: false,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

/**
 * Comprueba que la base responde.
 *
 * La usa server.js al arrancar para no accepting peticiones contra una base
 * que no está, y las migraciones antes de tocar el esquema.
 *
 * @returns {Promise<{ ok: boolean, version?: string, error?: string }>}
 */
export async function probarConexion() {
  try {
    const [filas] = await pool.query('SELECT VERSION() AS version')
    return { ok: true, version: filas[0].version }
  } catch (error) {
    return { ok: false, error: error.message }
  }
}
