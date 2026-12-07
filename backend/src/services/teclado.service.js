import { consultar, ejecutar } from '../db/queries.js'
import { formatearTecla, fusionarTeclas, resumenDeTeclas } from '../utils/teclado.js'


export async function registrarTeclas(userId, teclas = []) {
  const fusionadas = fusionarTeclas(teclas)

  if (fusionadas.length === 0) return

  const marcadores = fusionadas.map(() => '(?, ?, ?, ?, ?, ?)').join(', ')
  const parametros = fusionadas.flatMap((tecla) => [
    userId,
    tecla.tecla,
    tecla.pulsaciones,
    tecla.errores,
    tecla.tiempoMs,
    tecla.muestrasTiempo,
  ])

  await ejecutar(
    `INSERT INTO estadisticas_teclas
       (user_id, tecla, pulsaciones, errores, tiempo_ms, muestras_tiempo)
     VALUES ${marcadores} AS nuevo
     ON DUPLICATE KEY UPDATE
       pulsaciones     = estadisticas_teclas.pulsaciones + nuevo.pulsaciones,
       errores         = estadisticas_teclas.errores + nuevo.errores,
       tiempo_ms       = estadisticas_teclas.tiempo_ms + nuevo.tiempo_ms,
       muestras_tiempo = estadisticas_teclas.muestras_tiempo + nuevo.muestras_tiempo`,
    parametros,
  )
}


export async function obtenerAnalisisTeclado(userId) {
  const filas = await consultar(
    `SELECT tecla, pulsaciones, errores, tiempo_ms, muestras_tiempo
     FROM estadisticas_teclas
     WHERE user_id = ?
     ORDER BY (errores / pulsaciones) DESC, errores DESC, pulsaciones DESC, tecla ASC`,
    [userId],
  )

  const teclas = filas.map(formatearTecla)

  return { resumen: resumenDeTeclas(teclas), teclas }
}
