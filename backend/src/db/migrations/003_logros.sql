-- Catálogo de logros.
--
-- Las condiciones que los otorgan viven en `src/utils/logros.js`: aquí solo se
-- guardan los textos que enseña el perfil. Así la migración es una lista de
-- contenido y no una segunda copia de la lógica.
--
-- El partidor de migraciones separa por ';' y corta en '--', así que los textos
-- no llevan ninguno de los dos. Tampoco comillas simples, que cerrarían antes
-- de tiempo la cadena del INSERT.

INSERT INTO logros (codigo, nombre, descripcion) VALUES
  ('primer_test', 'Primer paso', 'Guarda tu primer test.'),
  ('tests_10', 'Constancia', 'Guarda 10 tests.'),
  ('tests_50', 'Veterano', 'Guarda 50 tests.'),
  ('tests_100', 'Centenario', 'Guarda 100 tests.'),
  ('wpm_40', 'Aprendiz', 'Alcanza 40 WPM en un test.'),
  ('wpm_60', 'Velocista', 'Alcanza 60 WPM en un test.'),
  ('wpm_80', 'Ráfaga', 'Alcanza 80 WPM en un test.'),
  ('wpm_100', 'Imparable', 'Alcanza 100 WPM en un test.'),
  ('precision_100', 'Puntería', 'Termina un test de 25 caracteres o más con 100 % de precisión.'),
  ('consistencia_90', 'Ritmo firme', 'Termina un test con 90 % de consistencia.'),
  ('sin_errores', 'Sin fallos', 'Termina un test de 50 caracteres o más sin errores.'),
  ('racha_3', 'Tres seguidos', 'Practica 3 días consecutivos.'),
  ('racha_7', 'Una semana', 'Practica 7 días consecutivos.'),
  ('racha_30', 'Un mes', 'Practica 30 días consecutivos.'),
  ('ambos_modos', 'Dos estilos', 'Guarda tests en modo tiempo y en modo palabras.'),
  ('caracteres_10000', 'Pluma incansable', 'Teclea 10.000 caracteres en total.')
AS nuevo
ON DUPLICATE KEY UPDATE
  nombre = nuevo.nombre,
  descripcion = nuevo.descripcion;
