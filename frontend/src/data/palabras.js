/**
 * Listas de palabras para los tests.
 *
 * Viven en el repositorio y no en el backend a propósito: el motor de tecleo
 * necesita texto en esta fase y así el proyecto es ejecutable sin API.
 * Cuando el backend exista, se sustituirá el origen conservando estas listas
 * como respaldo si la petición falla.
 */

/** Palabras frecuentes de uso cotidiano. */
export const palabrasComunes = [
  'casa', 'tiempo', 'día', 'año', 'momento', 'manera', 'forma', 'parte', 'lugar', 'mundo',
  'vida', 'mano', 'ojo', 'cabeza', 'palabra', 'nombre', 'vez', 'pan', 'leche', 'sal',
  'sol', 'luna', 'cielo', 'tierra', 'mar', 'montaña', 'río', 'árbol', 'flor', 'perro', 'gato',
  'pájaro', 'caballo', 'ciudad', 'pueblo', 'calle', 'camino', 'puerta', 'ventana', 'mesa', 'silla',
  'libro', 'papel', 'lápiz', 'música', 'canción', 'película', 'juego', 'fiesta', 'comida',
  'mañana', 'tarde', 'noche', 'semana', 'mes', 'hora', 'trabajo', 'escuela', 'clase',
  'maestro', 'estudiante', 'médico', 'familia', 'amigo', 'vecino', 'país', 'idioma',
  'cultura', 'arte', 'color', 'número', 'problema', 'pregunta', 'respuesta', 'idea',
  'razón', 'verdad', 'mentira', 'silencio', 'ruido', 'voz', 'grito', 'risa', 'llanto', 'sueño',
  'puente', 'barco', 'tren', 'avión', 'bicicleta', 'escritorio', 'cocina',
  'baño', 'dormitorio', 'jardín', 'bosque', 'campo', 'fuego', 'agua', 'viento', 'nieve', 'hielo',
  'manos', 'ojos', 'palabras', 'puertas', 'ventanas', 'mesas', 'sillas', 'libros', 'papeles',
  'ciudades', 'pueblos', 'árboles', 'flores', 'gatos', 'perros', 'pájaros', 'caballos',
  'trabajos', 'escuelas', 'clases', 'maestros', 'estudiantes', 'médicos', 'familias', 'amigos',
  'vecinos', 'países', 'problemas', 'preguntas', 'respuestas', 'razones', 'verdades', 'mentiras',
  'silencios', 'voces', 'fuegos', 'vientos', 'nieves', 'hielos', 'puentes', 'barcos', 'trenes',
  'aviones', 'bicicletas', 'escritorios', 'cocinas', 'baños', 'dormitorios', 'jardines', 'bosques',
  'campos', 'aguas', 'niebla', 'trueno', 'lluvia', 'granizo', 'rayo', 'tormenta', 'brisa', 'calma',
]

/**
 * Palabras con tilde, ñ, diéresis o signos de apertura: es justo lo que
 * distingue teclear en español de teclear en inglés.
 */
export const palabrasConTildes = [
  'niño', 'niña', 'español', 'española', 'pequeño', 'pequeña', 'tamaño', 'sueño', 'señora', 'señor',
  'diseño', 'cañón', 'caña', 'baño', 'otoño', 'montaña', 'compañía', 'uña', 'santo', 'atención',
  'nación', 'ocasión', 'ilusión', 'corazón', 'succión', 'presión', 'decisión', 'reunión',
  'después', 'también', 'aquí', 'allí', 'está', 'están', 'estás', 'sería', 'estarías',
  'práctica', 'experiencia', 'ciencia', 'paciencia', 'ausencia', 'presencia', 'silencio',
  'médico', 'público', 'pública', 'único', 'última', 'técnica', 'artístico', 'básico',
  'código', 'límite', 'ángel', 'página', 'cámara', 'área', 'línea', 'símbolo', 'número',
  'húngaro', 'pingüino', 'pingüinos', 'ñoro', 'moño', 'cañones', 'sueños', 'empeño',
  '¿qué', '¿cómo', '¿dónde', '¿quién', '¿cuándo', '¿por qué', '¿cuál', '¿cuánto',
  '¡sí', '¡vamos', '¡claro', '¡bien', '¡vaya', '¡hola', '¡nada', '¡rápido', '¡fácil', '¡difícil',
]

/** Listas disponibles, indexadas por identificador para usarlas desde la interfaz. */
export const listas = {
  comun: palabrasComunes,
  tildes: palabrasConTildes,
  /**
   * Mezcla de las dos: ritmo variado con los caracteres españoles de por medio.
   * Se deduplica porque hay palabras en ambas listas (baño, sueño, montaña...)
   * y no queremos que salgan el doble de veces.
   */
  mixto: [...new Set([...palabrasComunes, ...palabrasConTildes])],
}
