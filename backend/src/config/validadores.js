import { z } from 'zod'

export function enteroPositivo(nombre, porDefecto) {
  return z.preprocess(
    (valor) =>
      valor === '' || valor === undefined || valor === null ? porDefecto : Number(valor),
    z.number({ error: `${nombre} debe ser un número entero` }).int().positive(),
  )
}


export function puerto(nombre, porDefecto) {
  return enteroPositivo(nombre, porDefecto)
}
