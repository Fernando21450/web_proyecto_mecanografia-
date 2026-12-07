import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { ApiError } from '../src/utils/errores.js'
import { exito, fallo } from '../src/utils/respuestas.js'

/** Doble de `res` de Express que solo anota lo que se le pasa. */
function resFalso() {
  return {
    estado: null,
    cuerpo: null,
    status(estado) {
      this.estado = estado
      return this
    },
    json(cuerpo) {
      this.cuerpo = cuerpo
      return this
    },
  }
}

describe('ApiError', () => {
  it('cada fábrica tiene su estado y su código', () => {
    const casos = [
      [ApiError.validacion(), 400, 'VALIDACION'],
      [ApiError.noAutorizado(), 401, 'NO_AUTORIZADO'],
      [ApiError.prohibido(), 403, 'PROHIBIDO'],
      [ApiError.noEncontrado(), 404, 'NO_ENCONTRADO'],
      [ApiError.conflicto(), 409, 'CONFLICTO'],
      [ApiError.demasiadasPeticiones(), 429, 'DEMASIADAS_PETICIONES'],
      [ApiError.interno(), 500, 'INTERNO'],
    ]

    for (const [error, estado, codigo] of casos) {
      assert.ok(error instanceof ApiError)
      assert.ok(error instanceof Error, 'debe seguir siendo un Error')
      assert.equal(error.estado, estado)
      assert.equal(error.codigo, codigo)
    }
  })

  it('guarda el mensaje en `mensaje` y en `message`', () => {
    const error = ApiError.noEncontrado('No está el usuario 7.')

    assert.equal(error.mensaje, 'No está el usuario 7.')
    assert.equal(error.message, 'No está el usuario 7.')
  })

  it('el mensaje llega al JSON que ve el cliente', () => {
    // Regresión: `super(mensaje)` deja el texto en `message`, y además
    // `message` no es enumerable, así que JSON.stringify lo descartaba y el
    // frontend recibía solo el código, sin mensaje.
    const res = resFalso()
    fallo(res, ApiError.noEncontrado('No está el usuario 7.'))

    assert.equal(res.estado, 404)
    assert.deepEqual(res.cuerpo, {
      ok: false,
      data: null,
      error: { codigo: 'NO_ENCONTRADO', mensaje: 'No está el usuario 7.' },
    })
  })

  it('exito responde 200 con los tres campos', () => {
    const res = resFalso()
    exito(res, { status: 'ok' })

    assert.equal(res.estado, 200)
    assert.deepEqual(res.cuerpo, { ok: true, data: { status: 'ok' }, error: null })
  })

  it('exito permite 201 para lo que crea', () => {
    const res = resFalso()
    exito(res, { id: 1 }, 201)

    assert.equal(res.estado, 201)
  })

  it('fallo incluye detalles solo cuando hay', () => {
    const res = resFalso()
    fallo(res, ApiError.validacion('Revisa.', [{ campo: 'email', problema: 'inválido' }]))

    assert.deepEqual(res.cuerpo.error.detalles, [{ campo: 'email', problema: 'inválido' }])
  })

  it('`mensaje` es enumerable para que al extender no se pierda', () => {
    // El manejador de errores extiende el objeto al que le añade el detalle del
    // fallo en desarrollo. Un `mensaje` no enumerable se perdería en el spread.
    const extendido = { ...ApiError.noEncontrado('Original.') }

    assert.equal(extendido.mensaje, 'Original.')
    assert.equal(extendido.estado, 404)
  })

  it('los detalles solo se incluyen si se pasan', () => {
    assert.equal(ApiError.noEncontrado().detalles, null)

    const conDetalles = ApiError.validacion('Revisa los campos.', [{ campo: 'email' }])
    assert.deepEqual(conDetalles.detalles, [{ campo: 'email' }])
  })
})
