-- Estadísticas por tecla.
--
-- Una fila por usuario y tecla, acumulada entre tests y lecciones. No se guarda
-- una fila por pulsación: con 60 WPM un test dejaría cientos de miles de filas
-- por persona y el análisis solo necesita los totales.
--
-- La columna `tecla` usa utf8mb4_bin a propósito. La collation general de la
-- base no distingue mayúsculas ni acentos, así que con ella `a`, `A` y `á`
-- compartirían clave primaria y acabarían sumadas en la misma fila. Para un
-- análisis de teclado eso sería perder justo la información que buscamos.

CREATE TABLE IF NOT EXISTS estadisticas_teclas (
  user_id         INT UNSIGNED    NOT NULL,
  tecla           VARCHAR(4)      CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  pulsaciones     INT UNSIGNED    NOT NULL DEFAULT 0,
  errores         INT UNSIGNED    NOT NULL DEFAULT 0,
  -- Suma de los intervalos entre pulsaciones. Se divide entre muestras_tiempo,
  -- no entre pulsaciones: la primera tecla no tiene intervalo anterior.
  tiempo_ms       BIGINT UNSIGNED NOT NULL DEFAULT 0,
  muestras_tiempo INT UNSIGNED    NOT NULL DEFAULT 0,
  actualizado_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (user_id, tecla),

  CONSTRAINT fk_estadisticas_teclas_usuario
    FOREIGN KEY (user_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_bin;
