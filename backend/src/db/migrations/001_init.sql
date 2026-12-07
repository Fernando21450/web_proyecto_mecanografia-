-- Esquema inicial de Mecanografía.
--
-- Este archivo lo aplica `npm run migrate`, que además registra el nombre en la
-- tabla `migrations` para no volver a ejecutarlo.

-- ---------------------------------------------------------------------------
-- usuarios
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id            INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  email         VARCHAR(255)    NOT NULL,
  username      VARCHAR(50)     NOT NULL,
  -- Nunca la contraseña en claro: aquí va el hash de bcrypt con coste 12.
  password_hash VARCHAR(255)    NOT NULL,
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),

  -- utf8mb4_unicode_ci no distingue mayúsculas, así que Ana@x.com y
  -- ana@x.com no pueden ser dos cuentas distintas.
  UNIQUE KEY uq_usuarios_email (email),
  UNIQUE KEY uq_usuarios_username (username)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- tests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tests (
  id           INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED   NOT NULL,
  wpm          SMALLINT UNSIGNED NOT NULL,
  -- `precision` es palabra reservada en MySQL, de ahí el guion bajo final.
  precision_   DECIMAL(5, 2)  NOT NULL,
  consistencia DECIMAL(5, 2)  NOT NULL,
  modo         ENUM('tiempo', 'palabras') NOT NULL,
  -- En modo tiempo, los segundos que duró el test. En modo palabras, 0.
  duracion     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  caracteres   INT UNSIGNED   NOT NULL DEFAULT 0,
  errores      INT UNSIGNED   NOT NULL DEFAULT 0,
  idioma       VARCHAR(10)    NOT NULL DEFAULT 'es',
  created_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),

  -- CASCADE: si se borra la cuenta, sus tests se van con ella. Un test sin
  -- dueño no sirve para nada y solo ocuparía espacio.
  CONSTRAINT fk_tests_usuario
    FOREIGN KEY (user_id) REFERENCES usuarios (id) ON DELETE CASCADE,

  -- Cubre las dos consultas más caras: el historial de un usuario y su mejor
  -- marca para el ranking.
  KEY idx_tests_user_created (user_id, created_at DESC),
  KEY idx_tests_user_wpm (user_id, wpm DESC),
  KEY idx_tests_created (created_at)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- lecciones
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lecciones (
  id       INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  titulo   VARCHAR(120)  NOT NULL,
  -- 1..50. Es el orden de dificultad y también el que sigue el usuario.
  nivel    TINYINT UNSIGNED NOT NULL,
  texto    TEXT          NOT NULL,
  idioma   VARCHAR(10)   NOT NULL DEFAULT 'es',
  -- Mínimo de estrellas (0..3) para dar por superada. Lo usa el frontend para
  -- decidir si deja pasar a la siguiente lección.
  estrellas_min SMALLINT UNSIGNED NOT NULL DEFAULT 1,

  PRIMARY KEY (id),
  UNIQUE KEY uq_lecciones_nivel (nivel)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- lecciones_completadas
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lecciones_completadas (
  id         INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED      NOT NULL,
  leccion_id INT UNSIGNED      NOT NULL,
  estrellas  TINYINT UNSIGNED  NOT NULL DEFAULT 0,
  created_at TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),

  -- Una fila por usuario y lección: al reintentar se actualiza la fila, no se
  -- apila un historial infinito de intentos.
  UNIQUE KEY uq_completada (user_id, leccion_id),

  CONSTRAINT fk_completada_usuario
    FOREIGN KEY (user_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_completada_leccion
    FOREIGN KEY (leccion_id) REFERENCES lecciones (id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- logros
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS logros (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo      VARCHAR(50)  NOT NULL,
  nombre      VARCHAR(80)  NOT NULL,
  descripcion VARCHAR(255) NOT NULL,

  PRIMARY KEY (id),
  UNIQUE KEY uq_logros_codigo (codigo)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- logros_usuario
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS logros_usuario (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  logro_id   INT UNSIGNED NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),

  -- Un logro se otorga una sola vez. Si se reinsertara en cada test, el
  -- contador de la página de perfil crecería sin parar.
  UNIQUE KEY uq_logro_usuario (user_id, logro_id),

  CONSTRAINT fk_logro_usuario_usuario
    FOREIGN KEY (user_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_logro_usuario_logro
    FOREIGN KEY (logro_id) REFERENCES logros (id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- refresh_tokens
-- ---------------------------------------------------------------------------
-- Sin esta tabla el "cerrar sesión" es decorativo: un JWT de 7 días que ya se
-- entregó no se puede revocar si no se guarda el lado servidor.
--
-- Guardamos el SHA-256 del token, no el token. Si alguien lee esta tabla no
-- obtiene sesiones usables, y da igual que se filtre una copia: un hash SHA-256
-- no se puede deshacer.
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  -- SHA-256 en hexadecimal. Nunca el token en claro.
  token_hash CHAR(64)     NOT NULL,
  user_id    INT UNSIGNED NOT NULL,
  expires_at TIMESTAMP    NOT NULL,
  revoked_at TIMESTAMP    NULL DEFAULT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),

  UNIQUE KEY uq_refresh_hash (token_hash),
  KEY idx_refresh_user (user_id),

  CONSTRAINT fk_refresh_usuario
    FOREIGN KEY (user_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
