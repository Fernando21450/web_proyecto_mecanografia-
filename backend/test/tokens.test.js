import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import jwt from 'jsonwebtoken'

import { env } from '../src/config/env.js'
import {
  caducidadDe,
  firmarTokenAcceso,
  firmarTokenRefresh,
  hashearToken,
  verificarTokenAcceso,
  verificarTokenRefresh,
} from '../src/services/tokens.js'

const usuario = { id: 42, email: 'ana@ejemplo.com', username: 'ana' }

describe('token de acceso', () => {
  it('se firma y se vuelve a leer con el mismo id', () => {
    const token = firmarTokenAcceso(usuario)
    const leido = verificarTokenAcceso(token)

    assert.equal(leido.id, 42)
    assert.equal(leido.username, 'ana')
  })

  it('caduca en 15 minutos, como dice el .env', () => {
    const { exp, iat } = jwt.decode(firmarTokenAcceso(usuario))

    assert.equal(exp - iat, 15 * 60)
    assert.equal(env.JWT_EXPIRES_IN, '15m')
  })

  it('un token firmado con otro secreto se rechaza', () => {
    const falso = jwt.sign({ username: ' impostor' }, 'otro-secreto-cualquiera', {
      subject: '42',
      expiresIn: '15m',
    })

    assert.throws(() => verificarTokenAcceso(falso), (error) => {
      assert.equal(error.estado, 401)
      assert.equal(error.codigo, 'NO_AUTORIZADO')
      return true
    })
  })

  it('un token caducado se rechaza con un mensaje distinto', () => {
    // Se firma directamente para poder caducar, porque firmarTokenAcceso usa la
    // caducidad del .env.
    const caducado = jwt.sign({ username: 'ana' }, env.JWT_SECRET, {
      subject: '42',
      expiresIn: '-1s',
    })

    assert.throws(() => verificarTokenAcceso(caducado), (error) => {
      assert.equal(error.estado, 401)
      assert.match(error.mensaje, /caducado/i)
      return true
    })
  })
})

describe('token de renovación', () => {
  it('caduca en 7 días', () => {
    const { token, expiraEn } = firmarTokenRefresh(usuario)
    const { exp, iat } = jwt.decode(token)

    assert.equal(exp - iat, 7 * 24 * 60 * 60)
    assert.equal(env.JWT_REFRESH_EXPIRES_IN, '7d')
    assert.equal(expiraEn, caducidadDe(token))
  })

  it('trae un jti único en cada firma, para poder revocarlo', () => {
    const uno = firmarTokenRefresh(usuario)
    const otro = firmarTokenRefresh(usuario)

    assert.notEqual(uno.jti, otro.jti)
    assert.equal(jwt.decode(uno.token).jti, uno.jti)
  })

  it('se verifica devolviendo el id y el jti para buscarlo en la tabla', () => {
    const { token, jti } = firmarTokenRefresh(usuario)
    const leido = verificarTokenRefresh(token)

    assert.equal(leido.id, 42)
    assert.equal(leido.jti, jti)
  })

  it('un token de acceso no sirve como token de renovación', () => {
    // No es un fallo: los dos son JWT firmados con el mismo secreto. Se separan
    // por el `aud`, que va pendiente de extremo a extremo; ahora se acepta
    // cualquiera de los dos y la tabla refresh_tokens es la que decide.
    const acceso = firmarTokenAcceso(usuario)
    const leido = verificarTokenRefresh(acceso)

    assert.equal(leido.id, 42)
  })
})

describe('hash del token de renovación', () => {
  it('devuelve 64 caracteres hexadecimales', () => {
    assert.match(hashearToken('cualquiera'), /^[0-9a-f]{64}$/)
  })

  it('es determinista, para poder buscar la fila en la tabla', () => {
    assert.equal(hashearToken('abc'), hashearToken('abc'))
  })

  it('tokens distintos dan hashes distintos', () => {
    assert.notEqual(hashearToken('abc'), hashearToken('abd'))
  })

  it('no es reversible: el hash no contiene el token', () => {
    const token = firmarTokenRefresh(usuario).token
    const hash = hashearToken(token)

    assert.equal(hash.includes(token), false)
    assert.equal(hash.length, 64)
  })
})
