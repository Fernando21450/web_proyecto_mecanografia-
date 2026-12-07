export function normalizarDetalles(detalles) {
  if (detalles === null || detalles === undefined) return null
  if (typeof detalles === 'object') return detalles

  try {
    return JSON.parse(detalles)
  } catch {
    return null
  }
}

export function aAuditoria(fila) {
  const objetivoUsuario =
    fila.objetivoId === null
      ? null
      : { tipo: 'usuario', id: Number(fila.objetivoId), username: fila.objetivoUsername }

  const objetivoContenido =
    fila.contenidoId === null
      ? null
      : {
          tipo: fila.contenidoTipo,
          id: Number(fila.contenidoId),
          etiqueta: fila.contenidoEtiqueta,
        }

  return {
    id: Number(fila.id),
    accion: fila.accion,
    admin:
      fila.adminId === null
        ? null
        : { id: Number(fila.adminId), username: fila.adminUsername },
    objetivo: objetivoUsuario ?? objetivoContenido,
    detalles: normalizarDetalles(fila.detalles),
    created_at: fila.created_at,
  }
}

export function sqlAuditoria(extra = '') {
  return `
    SELECT
      a.id,
      a.accion,
      a.detalles,
      a.created_at,
      a.admin_id AS adminId,
      adm.username AS adminUsername,
      a.objetivo_user_id AS objetivoId,
      obj.username AS objetivoUsername,
      a.objetivo_tipo AS contenidoTipo,
      a.objetivo_contenido_id AS contenidoId,
      a.objetivo_etiqueta AS contenidoEtiqueta
    FROM admin_auditoria a
    LEFT JOIN usuarios adm ON adm.id = a.admin_id
    LEFT JOIN usuarios obj ON obj.id = a.objetivo_user_id
    ${extra}
  `
}
