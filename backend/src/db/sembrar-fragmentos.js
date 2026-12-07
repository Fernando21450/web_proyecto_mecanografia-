import { FRAGMENTOS } from '../data/programadores.js'
import { consultarUno, enTransaccion, ejecutarEn } from './queries.js'

export async function sembrarFragmentos({ silencioso = false } = {}) {
  const { total } = await consultarUno('SELECT COUNT(*) AS total FROM fragmentos')

  if (Number(total) > 0) {
    if (!silencioso) {
      console.log(`  = fragmentos (${Number(total)} ya en la base)`)
    }
    return 0
  }

  await enTransaccion(async (conexion) => {
    for (const fragmento of FRAGMENTOS) {
      await ejecutarEn(
        conexion,
        `INSERT INTO fragmentos
           (id, lenguaje, titulo, descripcion, nivel, codigo, activo)
         VALUES (?, ?, ?, ?, ?, ?, 1) AS nuevo
         ON DUPLICATE KEY UPDATE id = nuevo.id`,
        [
          fragmento.id,
          fragmento.lenguaje,
          fragmento.titulo,
          fragmento.descripcion,
          fragmento.nivel,
          fragmento.codigo,
        ],
      )
    }
  })

  if (!silencioso) {
    console.log(`  + fragmentos (${FRAGMENTOS.length} iniciales)`)
  }

  return FRAGMENTOS.length
}
