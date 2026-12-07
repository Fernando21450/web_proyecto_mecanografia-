import { pool } from './connection.js'


export async function consultar(sql, parametros = []) {
  const [filas] = await pool.execute(sql, parametros)
  return filas
}


export async function consultarUno(sql, parametros = []) {
  const filas = await consultar(sql, parametros)
  return filas[0] ?? null
}


export async function consultarEn(conexion, sql, parametros = []) {
  const [filas] = await conexion.execute(sql, parametros)
  return filas
}

export async function consultarUnoEn(conexion, sql, parametros = []) {
  const filas = await consultarEn(conexion, sql, parametros)
  return filas[0] ?? null
}


export async function ejecutarEn(conexion, sql, parametros = []) {
  const [resultado] = await conexion.execute(sql, parametros)
  return resultado
}


export async function ejecutar(sql, parametros = []) {
  const [resultado] = await pool.execute(sql, parametros)
  return resultado
}


export async function enTransaccion(trabajo) {
  const conexion = await pool.getConnection()
  try {
    await conexion.beginTransaction()
    const resultado = await trabajo(conexion)
    await conexion.commit()
    return resultado
  } catch (error) {
    await conexion.rollback()
    throw error
  } finally {
    conexion.release()
  }
}

/** Cierra el pool. Para el apagado ordenado y para las pruebas. */
export function cerrarPool() {
  return pool.end()
}
