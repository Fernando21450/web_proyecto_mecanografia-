import { probarConexion } from '../db/connection.js'
import { exito } from '../utils/respuestas.js'

/**
 * Comprobación de que el backend está vivo.
 *
 * Consulta también la base a propósito: un /health que solo responde "ok"
 * mientras MySQL está caído sirve para nada, porque un orquestador lo daría por
 * bueno y no reiniciaría el contenedor.
 */
export async function health(_req, res) {
  const conexion = await probarConexion()

  const cuerpo = {
    status: conexion.ok ? 'ok' : 'degradado',
    version: '0.0.1',
    entorno: process.env.NODE_ENV,
    baseDeDatos: conexion.ok ? 'ok' : 'error',
  }

  // 503 cuando la base no responde: así el health check de Docker u orquestador
  // lo distingue de un servicio sano sin tener que leer el cuerpo.
  if (!conexion.ok) {
    cuerpo.detalle = conexion.error
    return exito(res, cuerpo, 503)
  }

  cuerpo.versionMysql = conexion.version
  return exito(res, cuerpo)
}
