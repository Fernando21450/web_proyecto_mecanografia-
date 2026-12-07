import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, describe, it } from 'node:test'

import { ejecutar } from '../src/db/queries.js'
import { levantarServidor, pedir } from './helpers/servidor.js'

/**
 * Ranking global.
 *
 * El ranking es de toda la base, así que estas pruebas no pueden suponer que
 * están solas: otros archivos crean usuarios y tests a la vez. Por eso se
 * comprueba la presencia y el orden relativo de usuarios propios (con WPM alto
 * para que entren en la primera página) en lugar de posiciones absolutas.
 */
const DOMINIO = 'prueba-ranking.test'

const { url } = await levantarServidor()

function datosNuevos() {
  const id = randomUUID().slice(0, 8)
  return {
    email: `usuario-${id}@${DOMINIO}`,
    username: `rank_${id}`,
    password: 'contrasena-segura-123',
  }
}

async function sesionNueva() {
  const datos = datosNuevos()
  const { cuerpo } = await pedir(`${url}/api/auth/registro`, { metodo: 'POST', cuerpo: datos })
  return { datos, token: cuerpo.data.accessToken, usuario: cuerpo.data.usuario }
}

function guardar(token, cuerpo) {
  return pedir(`${url}/api/tests`, {
    metodo: 'POST',
    cuerpo: {
      precision: 95,
      consistencia: 85,
      modo: 'tiempo',
      duracion: 30,
      caracteres: 150,
      errores: 2,
      ...cuerpo,
    },
    cabeceras: { Authorization: `Bearer ${token}` },
  })
}

async function crearConTest({ wpm, precision = 95, modo = 'tiempo' }) {
  const sesion = await sesionNueva()
  const { cuerpo } = await guardar(sesion.token, { wpm, precision, modo })
  return { ...sesion, testId: cuerpo.data.test.id }
}

function ranking(consulta = '', token = null) {
  const cabeceras = token ? { Authorization: `Bearer ${token}` } : {}
  return pedir(`${url}/api/ranking${consulta}`, { cabeceras })
}

/** Deja un test con fecha de hace `dias` días. */
function envejecer(id, dias) {
  return ejecutar(
    `UPDATE tests SET created_at = NOW() - INTERVAL ${Number(dias)} DAY WHERE id = ?`,
    [id],
  )
}

function buscar(cuerpo, usuarioId) {
  return cuerpo.data.ranking.find((fila) => fila.usuario.id === usuarioId)
}

describe('GET /api/ranking', () => {
  after(async () => {
    await ejecutar('DELETE FROM usuarios WHERE email LIKE ?', [`%@${DOMINIO}`])
  })

  it('es público y devuelve la forma esperada', async () => {
    const { estado, cuerpo } = await ranking()

    assert.equal(estado, 200)
    assert.ok(Array.isArray(cuerpo.data.ranking))
    assert.ok(cuerpo.data.paginacion)
    // Sin sesión no hay posición propia.
    assert.equal(cuerpo.data.yo, null)
  })

  it('cada usuario aparece una vez, con su mejor test', async () => {
    const { usuario, token } = await sesionNueva()
    await guardar(token, { wpm: 120 })
    await guardar(token, { wpm: 200 })

    const { cuerpo } = await ranking('?limite=100')
    const apariciones = cuerpo.data.ranking.filter(
      (fila) => fila.usuario.id === usuario.id,
    )

    assert.equal(apariciones.length, 1)
    assert.equal(apariciones[0].wpm, 200)
  })

  it('ordena de más a menos WPM', async () => {
    const lenta = await crearConTest({ wpm: 150 })
    const rapida = await crearConTest({ wpm: 380 })

    const { cuerpo } = await ranking('?limite=100')
    const filaLenta = buscar(cuerpo, lenta.usuario.id)
    const filaRapida = buscar(cuerpo, rapida.usuario.id)

    assert.ok(filaLenta && filaRapida)
    assert.ok(filaRapida.posicion < filaLenta.posicion)
  })

  it('a igual WPM, gana quien tiene más precisión', async () => {
    const precisa = await crearConTest({ wpm: 300, precision: 99.9 })
    const imprecisa = await crearConTest({ wpm: 300, precision: 80 })

    const { cuerpo } = await ranking('?limite=100')

    assert.ok(buscar(cuerpo, precisa.usuario.id).posicion < buscar(cuerpo, imprecisa.usuario.id).posicion)
  })

  it('filtra por modo', async () => {
    const deTiempo = await crearConTest({ wpm: 260, modo: 'tiempo' })
    const dePalabras = await crearConTest({ wpm: 260, modo: 'palabras' })

    const soloTiempo = await ranking('?modo=tiempo&limite=100')
    assert.ok(buscar(soloTiempo.cuerpo, deTiempo.usuario.id))
    assert.equal(buscar(soloTiempo.cuerpo, dePalabras.usuario.id), undefined)

    const soloPalabras = await ranking('?modo=palabras&limite=100')
    assert.ok(buscar(soloPalabras.cuerpo, dePalabras.usuario.id))
    assert.equal(buscar(soloPalabras.cuerpo, deTiempo.usuario.id), undefined)
  })

  it('filtra por periodo', async () => {
    const { usuario, testId } = await crearConTest({ wpm: 250 })
    await envejecer(testId, 10)

    const semana = await ranking('?periodo=semana&limite=100')
    assert.equal(buscar(semana.cuerpo, usuario.id), undefined)

    const mes = await ranking('?periodo=mes&limite=100')
    assert.ok(buscar(mes.cuerpo, usuario.id))

    const todo = await ranking('?periodo=todo&limite=100')
    assert.ok(buscar(todo.cuerpo, usuario.id))
  })

  it('con sesión devuelve la posición propia', async () => {
    const { usuario, token } = await crearConTest({ wpm: 340 })

    const { estado, cuerpo } = await ranking('?limite=100', token)

    assert.equal(estado, 200)
    assert.ok(cuerpo.data.yo)
    assert.equal(cuerpo.data.yo.usuario.id, usuario.id)
    assert.ok(cuerpo.data.yo.posicion >= 1)
  })

  it('pagina sin perder la posición global', async () => {
    await crearConTest({ wpm: 270 })
    await crearConTest({ wpm: 271 })
    await crearConTest({ wpm: 272 })

    const primera = await ranking('?limite=1&pagina=1')
    const segunda = await ranking('?limite=1&pagina=2')

    assert.equal(primera.cuerpo.data.ranking.length, 1)
    assert.equal(primera.cuerpo.data.ranking[0].posicion, 1)
    assert.equal(segunda.cuerpo.data.ranking[0].posicion, 2)
    assert.notEqual(
      primera.cuerpo.data.ranking[0].usuario.id,
      segunda.cuerpo.data.ranking[0].usuario.id,
    )

    const { total, paginas } = primera.cuerpo.data.paginacion
    assert.equal(paginas, total)
  })

  it('no expone el email de los usuarios', async () => {
    await crearConTest({ wpm: 280 })

    const { cuerpo } = await ranking('?limite=100')

    for (const fila of cuerpo.data.ranking) {
      assert.deepEqual(Object.keys(fila.usuario).sort(), ['id', 'username'])
    }
  })

  it('valida los parámetros', async () => {
    assert.equal((await ranking('?modo=otro')).estado, 400)
    assert.equal((await ranking('?periodo=ayer')).estado, 400)
    assert.equal((await ranking('?pagina=0')).estado, 400)
    assert.equal((await ranking('?limite=500')).estado, 400)
  })
})
