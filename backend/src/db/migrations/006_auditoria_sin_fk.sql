-- La auditoría guarda identificadores, pero no relaciones foráneas.
--
-- Con claves foráneas, cada INSERT en `admin_auditoria` necesita bloquear las
-- filas padre de `usuarios`. Una acción que ya tiene bloqueada la cuenta
-- objetivo puede acabar en interbloqueo con otra transacción que toque esas
-- mismas cuentas. La auditoría es un registro histórico: debe sobrevivir al
-- borrado de una cuenta y conservar su id, no perderlo con SET NULL.
--
-- Por eso se quitan las dos claves foráneas; los índices se mantienen.

ALTER TABLE admin_auditoria
  DROP FOREIGN KEY fk_admin_auditoria_admin,
  DROP FOREIGN KEY fk_admin_auditoria_objetivo;
