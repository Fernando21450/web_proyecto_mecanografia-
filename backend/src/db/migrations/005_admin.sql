-- Panel de administración.
--
-- El rol vive en `usuarios` y se consulta en cada petición: un cambio de rol o
-- un bloqueo surte efecto de inmediato, sin esperar a que caduque el access
-- token. `bloqueado_at` guarda cuándo se bloqueó la cuenta; NULL significa
-- activa.
--
-- `admin_auditoria` es un histórico de las acciones del panel. La migración
-- 006 retira sus claves foráneas: la auditoría debe conservar los ids y no
-- bloquear filas de `usuarios` en cada inserción.

ALTER TABLE usuarios
  ADD COLUMN rol ENUM('usuario', 'admin') NOT NULL DEFAULT 'usuario' AFTER password_hash,
  ADD COLUMN bloqueado_at TIMESTAMP NULL DEFAULT NULL AFTER rol,
  ADD KEY idx_usuarios_rol (rol),
  ADD KEY idx_usuarios_bloqueado (bloqueado_at);

CREATE TABLE IF NOT EXISTS admin_auditoria (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id         INT UNSIGNED NULL,
  accion           VARCHAR(60) NOT NULL,
  objetivo_user_id INT UNSIGNED NULL,
  detalles         JSON NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_admin_auditoria_created (created_at),
  KEY idx_admin_auditoria_objetivo (objetivo_user_id),

  CONSTRAINT fk_admin_auditoria_admin
    FOREIGN KEY (admin_id) REFERENCES usuarios (id) ON DELETE SET NULL,
  CONSTRAINT fk_admin_auditoria_objetivo
    FOREIGN KEY (objetivo_user_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
