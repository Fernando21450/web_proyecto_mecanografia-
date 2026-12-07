import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { FRAGMENTOS, LENGUAJES } from '../src/data/programadores.js'
import {
  contarCaracteres,
  contarLineas,
  etiquetaNivel,
  resumenFragmento,
  validarFragmentos,
  vistaPrevia,
} from '../src/utils/programadores.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Sección de programadores.
 *
 * El contenido vive en MySQL y las rutas son públicas. Estas pruebas no crean
 * usuarios, pero el panel de contenido puede añadir fragmentos en paralelo:
 * las comprobaciones del catálogo base no fijan un total exacto. Las reglas
 * puras se siguen probando con el módulo de semilla.
 */

const { url } = await levantarServidor()

const { cuerpo: catalogo } = await pedir(`${url}/api/programadores`)
const FRAGMENTOS_API = catalogo.data.fragmentos
const FRAGMENTOS_BASE = FRAGMENTOS_API.filter((fragmento) =>
  FRAGMENTOS.some((base) => base.id === fragmento.id),
)
const PRIMERO = FRAGMENTOS_BASE[0]
const ULTIMO = FRAGMENTOS_BASE.at(-1)

describe('reglas de los fragmentos', () => {
  it('cuenta líneas y distingue un texto vacío', () => {
    assert.equal(contarLineas(''), 0)
    assert.equal(contarLineas('una'), 1)
    assert.equal(contarLineas('una\ndos\ntres'), 3)
  })

  it('cuenta caracteres Unicode completos', () => {
    assert.equal(contarCaracteres('áñ'), 2)
    assert.equal(contarCaracteres('🙂'), 1)
    assert.equal(contarCaracteres(''), 0)
  })

  it('traduce el nivel a una etiqueta legible', () => {
    assert.equal(etiquetaNivel(1), 'Principiante')
    assert.equal(etiquetaNivel(2), 'Intermedio')
    assert.equal(etiquetaNivel(3), 'Avanzado')
    assert.equal(etiquetaNivel(9), 'Sin nivel')
  })

  it('la vista previa usa la primera línea con contenido y se recorta', () => {
    assert.equal(vistaPrevia('\n  const x = 1\nconsole.log(x)'), 'const x = 1')
    const larga = 'x'.repeat(80)
    assert.equal(vistaPrevia(larga).length, 64)
    assert.ok(vistaPrevia(larga).endsWith('...'))
  })

  it('el resumen no arrastra el código completo', () => {
    const resumen = resumenFragmento(FRAGMENTOS[0])

    assert.equal(resumen.id, FRAGMENTOS[0].id)
    assert.equal(resumen.nivelTexto, 'Principiante')
    assert.equal('codigo' in resumen, false)
    assert.ok(resumen.caracteres > 0)
    assert.ok(resumen.lineas > 0)
  })

  it('el catálogo real no tiene tabuladores, ids repetidos ni guillemets', () => {
    assert.deepEqual(validarFragmentos(FRAGMENTOS, LENGUAJES), [])
  })

  it('el validador detecta ids repetidos y caracteres problemáticos', () => {
    const problemas = validarFragmentos(
      [
        {
          id: 1,
          lenguaje: 'javascript',
          titulo: 'Uno',
          descripcion: 'Válido.',
          nivel: 1,
          codigo: 'linea\tcon tabulador',
        },
        {
          id: 1,
          lenguaje: 'inventado',
          titulo: 'Dos',
          descripcion: 'Repetido.',
          nivel: 4,
          codigo: 'texto «con guillemets» ',
        },
      ],
      LENGUAJES,
    )

    assert.ok(problemas.some((problema) => problema.includes('id está repetido')))
    assert.ok(problemas.some((problema) => problema.includes('lenguaje desconocido')))
    assert.ok(problemas.some((problema) => problema.includes('tabulador')))
    assert.ok(problemas.some((problema) => problema.includes('nivel')))
    assert.ok(problemas.some((problema) => problema.includes('guillemets')))
    assert.ok(problemas.some((problema) => problema.includes('espacios al final')))
  })
})

describe('GET /api/programadores', () => {
  it('es público y devuelve el catálogo con totales por lenguaje', () => {
    assert.equal(catalogo.ok, true)
    assert.ok(catalogo.data.fragmentos.length >= FRAGMENTOS.length)
    assert.equal(catalogo.data.lenguajes.length, LENGUAJES.length)

    const suma = catalogo.data.lenguajes.reduce((total, lenguaje) => total + lenguaje.total, 0)
    assert.equal(suma, catalogo.data.fragmentos.length)
    assert.ok(catalogo.data.lenguajes.every((lenguaje) => lenguaje.total > 0))
  })

  it('no expone el código ni campos internos en el listado', () => {
    for (const fragmento of FRAGMENTOS_API) {
      assert.equal('codigo' in fragmento, false)
      assert.equal(fragmento.lenguajeNombre.length > 0, true)
      assert.equal(fragmento.nivelTexto.length > 0, true)
      assert.equal(fragmento.vistaPrevia.length > 0, true)
      assert.ok(fragmento.caracteres > 0)
      assert.ok(fragmento.lineas > 0)
    }
  })

  it('el orden es estable y los ids no se repiten', () => {
    const ids = FRAGMENTOS_API.map((fragmento) => fragmento.id)
    assert.deepEqual(ids, [...ids].sort((a, b) => a - b))
    assert.equal(new Set(ids).size, ids.length)
  })
})

describe('GET /api/programadores/:id', () => {
  it('devuelve el código y el siguiente fragmento', async () => {
    const { estado, cuerpo } = await pedir(`${url}/api/programadores/${PRIMERO.id}`)

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.fragmento.id, PRIMERO.id)
    assert.equal(cuerpo.data.fragmento.codigo, FRAGMENTOS[0].codigo)
    assert.equal(cuerpo.data.fragmento.anterior, null)
    assert.equal(cuerpo.data.fragmento.siguiente.id, FRAGMENTOS_API[1].id)
    assert.equal(cuerpo.data.fragmento.caracteres, contarCaracteres(FRAGMENTOS[0].codigo))
    assert.equal(cuerpo.data.fragmento.lineas, contarLineas(FRAGMENTOS[0].codigo))
  })

  it('el final del catálogo base enlaza con el anterior', async () => {
    const { estado, cuerpo } = await pedir(`${url}/api/programadores/${ULTIMO.id}`)

    assert.equal(estado, 200)
    assert.equal(cuerpo.data.fragmento.anterior.id, FRAGMENTOS_BASE.at(-2).id)
    // Si otra prueba creó un fragmento activo, puede haber un siguiente mayor.
    assert.ok(
      cuerpo.data.fragmento.siguiente === null ||
        cuerpo.data.fragmento.siguiente.id > ULTIMO.id,
    )
  })

  it('un id no numérico da 400 y uno inexistente da 404', async () => {
    const noNumerico = await pedir(`${url}/api/programadores/abc`)
    const inexistente = await pedir(`${url}/api/programadores/9999`)

    assert.equal(noNumerico.estado, 400)
    assert.equal(noNumerico.cuerpo.ok, false)
    assert.equal(inexistente.estado, 404)
    assert.equal(inexistente.cuerpo.error.codigo, 'NO_ENCONTRADO')
  })
})
