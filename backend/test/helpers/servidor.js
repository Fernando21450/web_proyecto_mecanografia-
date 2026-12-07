import { once } from 'node:events'

import { after } from 'node:test'

import { crearApp } from '../../src/app.js'
import { cerrarPool } from '../../src/db/queries.js'

/**
 * Levanta la aplicación en un puerto efímero y devuelve su URL.
 *
 * Puerto 0 en vez de 3000 a propósito: si las pruebas usan el puerto real,
 * fallan siempre que tengas el servidor levantado en otra terminal, y dos
 * ejecuciones seguidas no pueden convivir.
 *
 * @returns {Promise<{ url: string }>}
 */
export async function levantarServidor() {
  const app = crearApp()
  const servidor = app.listen(0)
  await once(servidor, 'listening')

  const { port } = servidor.address()

  // Sin cerrar el pool, el proceso de la prueba se queda vivo para siempre:
  // el pool mantiene conexiones abiertas con MySQL.
  after(async () => {
    servidor.close()
    await once(servidor, 'close')
    await cerrarPool()
  })

  return { url: `http://127.0.0.1:${port}` }
}

/**
 * Petición a la API y devuelve estado, cuerpo y las cookies que responda.
 *
 * `opciones.cuerpo` es un objeto y se manda como `body` ya serializado. Se
 * llama así y no `body` a propósito: `body` en las opciones de `fetch` es
 * texto plano, y medio escribir un objeto ahí produce un fallo silencioso
 * ("no es JSON válido") en lugar de un error claro.
 *
 * `opciones.cookies` es la cabecera Cookie ya montada (por ejemplo, la cadena
 * que devolvió una respuesta anterior). `setCookies` recoge todos los
 * `Set-Cookie` de la respuesta, para poder devolver el refresh.
 *
 * @param {string} url
 * @param {{ metodo?: string, cuerpo?: unknown, cabeceras?: Record<string,string>, cookies?: string }} [opciones]
 * @returns {Promise<{ estado: number, cuerpo: any, setCookies: string[] }>}
 */
export async function pedir(url, { metodo = 'GET', cuerpo, cabeceras = {}, cookies } = {}) {
  const respuesta = await fetch(url, {
    method: metodo,
    headers: {
      ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(cookies ? { Cookie: cookies } : {}),
      ...cabeceras,
    },
    ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}),
  })

  const texto = await respuesta.text()

  return {
    estado: respuesta.status,
    cuerpo: texto === '' ? null : JSON.parse(texto),
    setCookies: respuesta.headers.getSetCookie(),
  }
}

/**
 * Saca el par `nombre=valor` de una cookie de las que devolvió la API, listo
 * para mandarlo en la cabecera `Cookie`.
 *
 * @param {string[]} setCookies
 * @param {string} nombre
 * @returns {string|null}
 */
export function extraerCookie(setCookies, nombre) {
  const galleta = setCookies.find((c) => c.startsWith(`${nombre}=`))
  return galleta ? galleta.split(';')[0] : null
}

/**
 * Petición con un cuerpo que no es JSON válido, para probar el error del
 * analizador de cuerpos.
 *
 * Va aparte porque `pedir` serializa con `JSON.stringify`, que siempre produce
 * algo válido.
 */
export async function pedirConCrudo(url, crudo, metodo = 'POST') {
  const respuesta = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: crudo,
  })

  return { estado: respuesta.status, cuerpo: await respuesta.json() }
}
