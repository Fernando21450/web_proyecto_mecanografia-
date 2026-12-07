-- Totales por tecla de cada test guardado.
--
-- `estadisticas_teclas` acumula toda la vida del usuario, así que no sirve para
-- reconstruir el mapa de calor de un test concreto. Esta tabla guarda una copia
-- de los totales de la sesión enlazada al test: una fila por test y tecla, no
-- una por pulsación.
--
-- La columna `tecla` usa utf8mb4_bin por el mismo motivo que la tabla agregada:
-- `a`, `A` y `á` son teclas distintas para el análisis y no deben compartir
-- clave primaria.

CREATE TABLE IF NOT EXISTS tests_teclas (
  test_id         INT UNSIGNED    NOT NULL,
  tecla           VARCHAR(4)      CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  pulsaciones     INT UNSIGNED    NOT NULL DEFAULT 0,
  errores         INT UNSIGNED    NOT NULL DEFAULT 0,
  tiempo_ms       BIGINT UNSIGNED NOT NULL DEFAULT 0,
  muestras_tiempo INT UNSIGNED    NOT NULL DEFAULT 0,

  PRIMARY KEY (test_id, tecla),

  CONSTRAINT fk_tests_teclas_test
    FOREIGN KEY (test_id) REFERENCES tests (id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_bin;
