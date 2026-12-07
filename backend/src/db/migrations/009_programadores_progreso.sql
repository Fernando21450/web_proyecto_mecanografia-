-- Progreso de la práctica de programadores.
--
-- La práctica de código no entra en el historial de tests ni en el ranking,
-- pero sí conviene recordar qué fragmentos ha completado cada cuenta. Se guarda
-- una fila por usuario y fragmento, con el número de intentos y la mejor marca
-- de cada métrica.
--
-- `updated_at` marca la última práctica y permite ordenar "recientes" sin
-- duplicar filas por intento.

CREATE TABLE IF NOT EXISTS programadores_progreso (
  user_id             INT UNSIGNED    NOT NULL,
  fragmento_id        INT UNSIGNED    NOT NULL,
  intentos            INT UNSIGNED    NOT NULL DEFAULT 1,
  mejor_wpm           SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  mejor_precision     DECIMAL(5, 2)   NOT NULL DEFAULT 0,
  mejor_consistencia  DECIMAL(5, 2)   NOT NULL DEFAULT 0,
  ultimo_wpm          SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  ultima_precision    DECIMAL(5, 2)   NOT NULL DEFAULT 0,
  ultima_consistencia DECIMAL(5, 2)   NOT NULL DEFAULT 0,
  ultimos_caracteres  INT UNSIGNED    NOT NULL DEFAULT 0,
  ultimos_errores     INT UNSIGNED    NOT NULL DEFAULT 0,
  created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (user_id, fragmento_id),
  KEY idx_programadores_progreso_fragmento (fragmento_id),

  CONSTRAINT fk_programadores_progreso_usuario
    FOREIGN KEY (user_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_programadores_progreso_fragmento
    FOREIGN KEY (fragmento_id) REFERENCES fragmentos (id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
