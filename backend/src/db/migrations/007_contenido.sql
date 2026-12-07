-- Gestión de contenido desde el panel de administración.
--
-- Las lecciones y los fragmentos no se borran: se retiran de la web con un
-- estado. Así el progreso histórico sigue teniendo sentido y una cuenta puede
-- recuperar contenido retirado sin perder su identificador.
--
-- En las lecciones el nivel se conserva, pero la clave única pasa a ser
-- `nivel_activo`: solo puede haber una lección publicada por nivel. Al retirar
-- una lección su `nivel_activo` queda en NULL y el nivel vuelve a estar libre.

ALTER TABLE lecciones
  ADD COLUMN activa TINYINT(1) NOT NULL DEFAULT 1 AFTER estrellas_min,
  ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER activa,
  ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

ALTER TABLE lecciones
  DROP INDEX uq_lecciones_nivel,
  ADD COLUMN nivel_activo TINYINT UNSIGNED
    GENERATED ALWAYS AS (CASE WHEN activa = 1 THEN nivel ELSE NULL END) STORED,
  ADD UNIQUE KEY uq_lecciones_nivel_activo (nivel_activo),
  ADD KEY idx_lecciones_nivel (nivel),
  ADD KEY idx_lecciones_activa (activa);

CREATE TABLE IF NOT EXISTS fragmentos (
  id           INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  lenguaje     VARCHAR(20)      NOT NULL,
  titulo       VARCHAR(120)     NOT NULL,
  descripcion  VARCHAR(255)     NOT NULL,
  nivel        TINYINT UNSIGNED NOT NULL,
  codigo       MEDIUMTEXT       NOT NULL,
  activo       TINYINT(1)       NOT NULL DEFAULT 1,
  created_at   TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_fragmentos_lenguaje (lenguaje),
  KEY idx_fragmentos_activo (activo)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- La auditoría conserva el tipo, el id y una etiqueta del contenido afectado.
-- No lleva claves foráneas por el mismo motivo que la auditoría de cuentas:
-- debe sobrevivir a cualquier cambio posterior del contenido.
ALTER TABLE admin_auditoria
  ADD COLUMN objetivo_tipo VARCHAR(20) NULL AFTER objetivo_user_id,
  ADD COLUMN objetivo_contenido_id INT UNSIGNED NULL AFTER objetivo_tipo,
  ADD COLUMN objetivo_etiqueta VARCHAR(160) NULL AFTER objetivo_contenido_id,
  ADD KEY idx_admin_auditoria_contenido (objetivo_tipo, objetivo_contenido_id);
