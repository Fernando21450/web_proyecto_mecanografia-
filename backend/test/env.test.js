import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { env } from '../src/config/env.js'
import { puerto } from '../src/config/validadores.js'

const ejecutar = promisify(execFile)
const raizBackend = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * Arranca `config/env.js` en un proceso hijo con el entorno que le pasemos.
 *
 * Hace falta un proceso aparte porque env.js valida al importarse: una vez
 * cargado, no hay forma de volver a cargarlo con otras variables dentro del
 * mismo proceso.
 */
async function arrancarCon(entorno) {
  try {
    const { stdout } = await ejecutar(
      process.execPath,
      ['-e', "import('./src/config/env.js').then(() => console.log('ARRANCO BIEN'))"],
      {
        cwd: raizBackend,
        env: { ...process.env, ...entorno },
        windowsHide: true,
      },
    )

    return { arranco: true, salida: stdout }
  } catch (error) {
    return { arranco: false, salida: `${error.stdout ?? ''}${error.stderr ?? ''}` }
  }
}

describe('entorno ya cargado', () => {
  it('tiene las variables del brief con los valores esperados', () => {
    assert.equal(env.NODE_ENV, 'development')
    assert.equal(env.PORT, 3000)
    assert.equal(env.DB_HOST, '127.0.0.1')
    assert.equal(env.DB_PORT, 3306)
    assert.equal(env.DB_USER, 'root')
    assert.equal(env.DB_NAME, 'mecanografica')
    assert.equal(env.CORS_ORIGIN, 'http://localhost:5173')
  })

  it('la contraseña de la base puede estar vacía a propósito', () => {
    assert.equal(env.DB_PASSWORD, '')
  })

  it('el secreto JWT es largo de verdad, no un placeholder', () => {
    assert.ok(env.JWT_SECRET.length >= 32)
  })
})

describe('puerto', () => {
  it('convierte un número escrito como texto', () => {
    assert.equal(puerto('PORT', 3000).parse('8080'), 8080)
  })

  it('una cadena vacía usa el valor por defecto, no 0', () => {
    // z.coerce.number() convertiría '' en 0, y el puerto 0 significa "elige uno
    // libre": el backend arrancaría en un puerto aleatorio sin avisar.
    assert.equal(puerto('PORT', 3000).parse(''), 3000)
    assert.equal(puerto('PORT', 3000).parse(undefined), 3000)
    assert.equal(puerto('DB_PORT', 3306).parse(null), 3306)
  })

  it('rechaza lo que no es un entero', () => {
    assert.throws(() => puerto('PORT', 3000).parse('mil'))
    assert.throws(() => puerto('PORT', 3000).parse('-1'))
    assert.throws(() => puerto('PORT', 3000).parse('3.5'))
  })
})

describe('el proceso muere si falta algo', () => {
  it('sin JWT_SECRET no arranca, y lo dice', async () => {
    const { arranco, salida } = await arrancarCon({ JWT_SECRET: '' })

    assert.equal(arranco, false)
    assert.match(salida, /JWT_SECRET/)
  })

  it('con un JWT_SECRET corto no arranca', async () => {
    const { arranco, salida } = await arrancarCon({ JWT_SECRET: 'corto' })

    assert.equal(arranco, false)
    assert.match(salida, /32 caracteres/)
  })

  it('sin DB_HOST no arranca', async () => {
    const { arranco, salida } = await arrancarCon({ DB_HOST: '' })

    assert.equal(arranco, false)
    assert.match(salida, /DB_HOST/)
  })

  it('con un DB_PORT que no es número no arranca', async () => {
    const { arranco, salida } = await arrancarCon({ DB_PORT: 'el-de-al-lado' })

    assert.equal(arranco, false)
    assert.match(salida, /DB_PORT/)
  })

  it('con NODE_ENV inventado no arranca', async () => {
    const { arranco } = await arrancarCon({ NODE_ENV: 'produccion' })

    assert.equal(arranco, false)
  })
})
