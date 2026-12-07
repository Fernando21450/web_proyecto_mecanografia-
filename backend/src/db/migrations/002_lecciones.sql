-- 50 lecciones progresivas.
--
-- El texto está pensado para un teclado español: no hay guillemets, em dashes
-- ni puntos suspensivos tipográficos, porque no se teclean con una tecla. Tampoco
-- hay punto y coma: el partidor de migraciones separa por ';' y rompería el
-- INSERT. Las tildes, la ñ, la diéresis y los signos de apertura sí son parte
-- del ejercicio.
--
-- Esta migración se aplica una sola vez y queda registrada por el ejecutor, así
-- que no necesita ON DUPLICATE KEY.

INSERT INTO lecciones (titulo, nivel, texto, idioma, estrellas_min) VALUES
('Fila central', 1, 'as as as da da da fa fa fa ga ga ga ha ha ha ja ja ja ka ka ka la la la', 'es', 1),
('La ñ', 2, 'ña ña ña ñe ñe ñe ñi ñi ñi ño ño ño ñu ñu ñu', 'es', 1),
('Primeras palabras', 3, 'sala sala sala ala ala ala sal sal sal las las las falda falda falda', 'es', 1),
('Más palabras', 4, 'gala gala gala hada hada hada jala jala jala lana lana lana maña maña maña', 'es', 1),
('Frases cortas', 5, 'la gala de la sala, la falda de la dama, la sal de la mesa', 'es', 1),
('La e y la i', 6, 'el eje se eleva, la idea se aleja, el hada se asea', 'es', 1),
('La niña y el gato', 7, 'el jefe lee el diario, la niña juega en la sala, el gato duerme', 'es', 1),
('Trabalenguas', 8, 'tres tristes tigres comen trigo en un trigal', 'es', 1),
('El perro de San Roque', 9, 'el perro de San Roque no tiene rabo porque Ramón Ramírez se lo ha cortado', 'es', 1),
('La piña y el plátano', 10, 'mañana temprano la niña pequeña come piña y plátano', 'es', 1),
('Palabras con ñ', 11, 'año, mañana, niño, sueño, muñeca, montaña, caña, piña', 'es', 1),
('Palabras con ó', 12, 'canción, corazón, jamón, ratón, botón, camión, avión', 'es', 1),
('Tildes', 13, 'árbol, cárcel, lápiz, sábado, música, página, médico', 'es', 1),
('El pájaro y la música', 14, 'el pájaro canta en el árbol, la música suena en la sala', 'es', 1),
('Signos de apertura', 15, '¿dónde está la llave? ¿quién ha abierto la puerta? ¿cómo estás?', 'es', 1),
('Exclamaciones', 16, '¡qué día tan bonito! ¡vamos a la playa! ¡qué alegría!', 'es', 1),
('Mayúsculas', 17, 'El niño come pan. La niña bebe agua. El perro duerme.', 'es', 1),
('Los días', 18, 'Hoy es lunes. Mañana será martes. El miércoles hay examen.', 'es', 1),
('Los ordinales', 19, 'Primero, segundo, tercero, cuarto, quinto, sexto, séptimo, octavo, noveno, décimo.', 'es', 1),
('Los números', 20, 'Uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez.', 'es', 1),
('Números y comas', 21, 'Tengo 3 libros, 7 lápices y 12 cuadernos.', 'es', 1),
('La hora', 22, 'La reunión empieza a las 9:30 y termina a las 11:45.', 'es', 1),
('La lista de la compra', 23, 'Compra pan, leche, huevos, arroz y fruta.', 'es', 1),
('Preguntas cortas', 24, '¿Tienes frío? Ponte el abrigo. ¿Tienes sueño? Ve a la cama.', 'es', 1),
('El tren', 25, '¡Atención! El tren llega a la estación a las 8:15.', 'es', 1),
('El murciélago', 26, 'El veloz murciélago hindú comía feliz cardillo y kiwi.', 'es', 1),
('La cigüeña', 27, 'La cigüeña tocaba el saxofón detrás del palenque de paja.', 'es', 1),
('El pingüino', 28, 'El pingüino y la cigüeña cantan una canción en la montaña.', 'es', 1),
('El niño del pueblo', 29, 'Había una vez un niño que vivía en un pueblo pequeño.', 'es', 1),
('El río', 30, 'Todos los días iba al río a pescar con su abuelo.', 'es', 1),
('La botella', 31, 'Un día encontró una botella con un mensaje dentro.', 'es', 1),
('El mensaje', 32, 'El mensaje decía: ven a la isla del faro.', 'es', 1),
('La abuela', 33, 'El niño corrió a casa y le contó todo a su abuela.', 'es', 1),
('El mapa', 34, 'La abuela sonrió y le dio un mapa antiguo.', 'es', 1),
('La barca', 35, 'Al amanecer, el niño subió a la barca y remó hacia la isla.', 'es', 1),
('El mar', 36, 'El mar estaba tranquilo y el sol brillaba en el horizonte.', 'es', 1),
('El faro', 37, 'Cuando llegó, encontró el faro abandonado y una puerta abierta.', 'es', 1),
('El cofre', 38, 'Dentro había libros, mapas y un cofre lleno de monedas de oro.', 'es', 1),
('La historia', 39, 'El niño comprendió que aquel lugar guardaba una historia.', 'es', 1),
('La promesa', 40, 'Regresó a casa con el cofre y prometió volver algún día.', 'es', 1),
('Los pescadores', 41, 'La abuela le explicó que el faro había guiado a los pescadores.', 'es', 1),
('Cada verano', 42, 'Desde entonces, el niño visita el faro cada verano.', 'es', 1),
('El cuaderno', 43, 'Allí escribe en un cuaderno todo lo que aprende del mar.', 'es', 1),
('Una amiga', 44, 'Un día, una niña del pueblo le preguntó si podía acompañarlo.', 'es', 1),
('El mar es para todos', 45, 'El niño sonrió y le dijo que sí, que el mar era para todos.', 'es', 1),
('La luz', 46, 'Juntos subieron al faro y encendieron la luz al caer la noche.', 'es', 1),
('El camino', 47, 'La luz giró sobre las olas y los barcos encontraron el camino.', 'es', 1),
('A salvo', 48, 'El pueblo entero vio el resplandor y supo que estaban a salvo.', 'es', 1),
('Como antes', 49, 'Aquella noche, el faro volvió a brillar como en los viejos tiempos.', 'es', 1),
('Compartir historias', 50, 'Y así, dos niños aprendieron que compartir una historia es la mejor forma de mantenerla viva.', 'es', 1);
