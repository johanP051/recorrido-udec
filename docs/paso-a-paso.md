# Paso a paso

Los prompts van copiados como los escribí, con sus errores de tecleo. Donde quité algo, aparece entre corchetes. Las sesiones fueron el 28 y el 29 de diciembre de 2026.

## 0. Antes de la maqueta: entender qué es un arnés

Empecé con una conversación en Gemini sobre cómo armar un harness para que una IA hiciera videojuegos. La guardé en un archivo y se la pasé a Claude Code:

> lee esta conversacion: /tmp/Gemini_BLENDER---Harness-para-IA-en-Videojuegos_20261228-2329.md

No respondió con código. Resumió, revisó mi equipo, marcó dónde no coincidía con Gemini y propuso ensayar con un juego pequeño antes del campus. Acepté:

> me parece perfecto crear el juego, te paso las imagenes que le pasé a gemini en /tmp/images_reqiew_claude

> muy bien trabajo claude, el arquero le falta como mas inteligencia de atajar, seria bueno que tuviera inteligencia de FC 27

Ese juego de penaltis no está en este repositorio. Sirvió para probar la forma de trabajar: un `CLAUDE.md` con reglas, la lógica separada del dibujo, pruebas automáticas y capturas. Todo eso pasó a la maqueta.

## 1. Averiguar qué existe antes de modelar

> está perfecto, quisiera ahora pasar a lo de la universidad, pero no tengo todos los videos, imagenes ni medidas exactas, que podemos hacer?? hay en internet planos de esta?? o que podemos hacer??

Claude buscó en la web y encontró tres cosas útiles: el [Plan de Desarrollo Físico](https://www.ucundinamarca.edu.co/documents/secretaria-general/Plan-Desarrollo-Fisico.pdf) de la universidad (distribución de espacios y áreas, sin cotas), los contornos de los edificios en OpenStreetMap y un trabajo de grado de 2026 con un recorrido 3D de la misma sede, cuya licencia no permite obras derivadas. También me avisó que dos tablas del plan se contradicen.

Su propuesta fue no repetir lo que ya existía y hacer una maqueta liviana, pensada desde el inicio para personas ciegas.

![Contornos de OpenStreetMap con sus coordenadas](img/openstreetmap.jpg)

## 2. La primera maqueta

> sí, crea la carpeta y empieza la maqueta exterior, [aquí pedía además ayuda para encontrar los modelos de la tesis; quité los nombres de las personas]

Los modelos no aparecieron en ningún sitio público y el proyecto siguió sin ellos. La primera versión quedó en el commit `87df9f8`: bloques, torre, canchas, porterías, barrio y orientación hablada con la tecla `E`. El área construida daba 5 545 m², un 8 % menos que la oficial. Las alturas eran supuestas, 3,1 m por piso, y así quedó escrito en [fuentes.md](fuentes.md).

## 3. Corregir con fotos

> en efecto, se está creando como un laboratorio cerca a las canchas, tambien cabe decir que hay unas gradas para sentarse a ver las canchas, falta la cafeteria y las escaleras en zig zag para subir por el bloque B, te pasaré unas imagenes para que comprendas, he adjuntado mas fotos en: [carpeta capturas/ del proyecto]

Con diez fotos aparecieron errores que ningún mapa mostraba: el Bloque B tiene cuatro niveles y no tres, el remate mostaza es del B y no del A, las canchas estaban corridas y la rampa de la torre giraba al revés (`78554c6`). Claude ubicó además el laboratorio en obra con el plano de una invitación pública de 2025.

## 4. Corregir rayando capturas

Este fue el cambio que más me sirvió. En vez de describir con palabras, tomé capturas de la propia maqueta, dibujé encima y las guardé en `capturas/` con nombres que decían qué eran.

> analiza: techo curvo_techo biblioteca.png y ubic_cafeteria.png

| Techo curvo | Cafetería |
| --- | --- |
| ![Marca del techo](img/marca-techo.jpg) | ![Marca de la cafetería](img/marca-cafeteria.jpg) |

Claude había supuesto una terraza de cafetería con mesas. No existía. También encontró que mi selfie estaba en espejo y por eso no lograba ubicar una pared. El área quedó en 6 045 m² contra 6 011 oficiales (`db9284d`).

> revisa mas a detalle esta imagen: revisar escaleras caracol y pasillo de entrada.png, mira que hay como un pasillo o camino de entradatrazo_pasillo.png, entrada_biblioteca.png

| Pasillo | Puerta de la biblioteca |
| --- | --- |
| ![Trazo del pasillo](img/marca-pasillo.jpg) | ![Entrada de la biblioteca](img/marca-biblioteca.jpg) |

## 5. Medir con una sola foto

Del mismo prompt salió la parte que más me sorprendió. Claude calculó desde dónde se había tomado una foto de la torre, ajustando por mínimos cuadrados las esquinas reconocibles contra las de OpenStreetMap, y leyó las alturas desde esa cámara. Como control, la foto dio 12,6 m para el Bloque A y la maqueta tenía 12,4. De paso corrigió un fallo que solo se oye: al llegar a un lugar, la voz anunciaba al vecino (`d68b2c3`).

![Recuperación de la cámara a partir de una foto](img/foto.jpg)

## 6. Detalle a partir de videos

> sigamos mejorando el modelado 3d, quiero que mires las imagenes que arroja: [búsqueda de imágenes de Google sobre la universidad en Facatativá], puedes hacer el diseño aun mas realista fijandote en detalles como nombre de la universidad en los bloques, la escultura de la entrada, la porteria, el pasillo, de entrada, si puedes revisa los videos que existen ...

Google pidió comprobar que no era un robot y Claude no lo intentó saltar. Usó videos publicados en YouTube, mirados cuadro a cuadro, y recuperó la posición del dron igual que con la foto. Los que más sirvieron están listados en [fuentes.md](fuentes.md); aquí no hay ningún fotograma suyo. Salieron el letrero, la escultura, la reja, las banderas y el Administrativo pasó de 9,3 a 12,2 m (`0e42c70`).

## 7. El video

> perfecto, mañana continuamos, mañana me haces un video bien profesional listo para subir a youtube o a instagram como reel explicando el paso a paso de como lograste esto, debe ser educativo y enseñar bien paso a paso, creo que hay skills en github para edicion de video con claude code

> perfecto, hagamos ambos formatos de video, usa una voz sintetica por el momento, quiero que me sorpendas en todo este proceso, hazlo por el momento solo con la maqueta de la universidad, dame el prompt y guardalo en algun lugar para que mi panel de herdr lo lea (video-make-ai)

Sigue en [Cómo se hizo el video](video.md).

## Lo que aprendí a pedir

Los prompts cortos funcionaron porque el contexto estaba en los archivos, no en el mensaje. Me sirvió decir qué no sabía (“no tengo medidas, ¿qué podemos hacer?”), corregir sobre la imagen y responder las preguntas concretas que Claude dejaba al final de cada entrega. Ojo con una cosa: lo que la IA supone se ve igual de convincente que lo medido. La terraza se veía muy bien.
