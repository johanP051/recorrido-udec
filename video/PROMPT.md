# Encargo: video educativo sobre la maqueta 3D de la universidad

Quiero un video profesional, listo para publicar, que enseñe paso a paso cómo construí con Claude Code una maqueta 3D caminable de la sede Facatativá de la Universidad de Cundinamarca. Son dos versiones del mismo material:

- **YouTube:** horizontal, 1920x1080, 30 fps, de 5 a 8 minutos.
- **Reel de Instagram:** vertical, 1080x1920, 30 fps, de 60 a 90 segundos. Compuesto para vertical, con su propio guion y ritmo. No es un recorte del horizontal.

**Para quién:** estudiantes y curiosos de habla hispana que saben usar un computador, pero nunca han hecho algo en 3D ni han trabajado con un agente de IA. Al terminar deben entender el método y poder empezar con un edificio que conozcan.

**Sorpréndeme.** Tienes libertad total en guion, ritmo, animación, música y estructura. No quiero una presentación con diapositivas y voz encima, ni la plantilla de siempre con textos que rebotan. Quiero al menos tres momentos que alguien le mostraría a un amigo.

## La historia

La maqueta empezó sin medidas ni planos en la mano y con varias cosas mal puestas. Mejoró porque cada error se pudo detectar y corregir. Eso es lo que más enseña: cuéntalo con los errores, no solo con el resultado.

Una idea fuerte, por si te sirve (cámbiala si tienes una mejor): la maqueta se diseñó pensando en que también la use una persona ciega, y describe en voz alta dónde estás. El video podría abrir en negro, solo con esa voz ubicándote en la sede, y revelar la imagen después. Y todo el video debería entenderse con los ojos cerrados.

Pasos que el espectador debe aprender, en el orden que mejor funcione:

1. **Buscar datos abiertos antes de modelar.** Contornos de OpenStreetMap y documentos públicos de la universidad.
2. **Separar lo medido de lo supuesto** y dejarlo escrito (`docs/fuentes.md`).
3. **Construir con piezas simples:** cada edificio son rectángulos en sus propios ejes; después vienen techos, ventanas, ladrillo, luz y vegetación.
4. **Comprobar contra un dato oficial:** la maqueta da 6 045 m² construidos y la universidad reporta 6 011 (0,6 % de diferencia).
5. **Corregir con marcas sobre la imagen:** rayé capturas de la maqueta con flechas ("cafetería", "pasillo", "entrada biblioteca") y eso bastó para arreglarlas.
6. **Medir con una sola foto:** se calculó desde dónde se tomó una foto de la torre, y con eso salieron sus alturas. Control: el Bloque A dio 12,6 m contra los 12,4 de la maqueta. La primera solución ponía la cámara flotando en el aire; se arregló al notar que el borde de la foto era el alero del Bloque B, o sea que se tomó desde la rampa en zigzag.
7. **Dejar pruebas que vigilen:** una descubrió que la rampa de la torre tenía una vuelta de más; otra, que al llegar a un lugar la voz anunciaba al vecino.

Cierra con algo que se pueda copiar: el método en pocas líneas y un ejemplo de cómo pedírselo a Claude Code.

Otros errores reales que puedes usar: una terraza de cafetería que la IA supuso y no existía; un pasillo pegado al bloque equivocado; una caída de unos 95 a 53 cuadros por segundo, resuelta al unir las piezas quietas en una sola malla.

## Material

Todo está en `la raíz de este repositorio`. Lee primero `CLAUDE.md`, `DESIGN.md`, `docs/fuentes.md` y `tools/capturar.mjs`.

- **La maqueta en vivo** es la imagen principal del video: grábala en movimiento, no uses capturas quietas si puedes evitarlo.
- **La evolución real:** hay cuatro commits (`fdcdb19`, `2d3ce18`, `df82792`, `9aa795c`). Puedes levantar cada uno y mostrar el cambio desde la misma cámara.
- **Mis marcas:** en `capturas/`, los archivos `techo curvo_techo biblioteca.png`, `ubic_cafeteria.png`, `trazo_pasillo.png` y `entrada_biblioteca.png`.
- **La foto de la torre:** `capturas/revisar escaleras caracol y pasillo de entrada.png` (960x1280). La vista `foto` de `tools/capturar.mjs` reproduce su punto, altura y lente: sirve para fundir la foto con la maqueta.
- **Identidad visual:** colores y tipografía de `DESIGN.md`.

No modifiques `recorrido-udec`. Si necesitas cambiar algo para una toma (edificios que crecen, vistas por capas), haz un `git clone` local dentro de tu carpeta y trabaja sobre la copia.

## Lo que ya está comprobado en este equipo

- `material/captura-cuadro-a-cuadro.mjs` graba la maqueta con reloj controlado: sin saltos, a unos 500 ms por cuadro en 1920x1080. Son cerca de 15 minutos de proceso por minuto de video 3D: planea las tomas antes de grabar.
- En la página, `window.__CAMPUS__` da `walker`, `view` y `setMode`. `view.orbit` tiene `angle`, `tilt` y `range`; para volar libre se reemplaza `view.update`.
- Voz: `piper` con `~/piper-voices/es_MX-claude-high.onnx`. Funciona, sale en mono a 22 050 Hz y con picos por encima de 0 dB, así que hay que tratarla.
- Hay ffmpeg (libx264, subtítulos, loudnorm), Blender 5.3, Node, Playwright con Chrome y Kdenlive.
- Quedan unos 18 GB en este disco y 5 GB de RAM libres. Manda los cuadros directo a ffmpeg en vez de guardarlos, y no corras más de dos capturas a la vez.

## Herramientas

Busca skills de video para Claude Code en GitHub y elige con criterio. La oficial de Remotion (`remotion-dev/skills`) parece un buen punto de partida, pero nadie la ha revisado todavía. Lee completo lo que vayas a instalar, instálalo solo dentro de este proyecto y revisa su licencia. Si algo mejor sale con HTML, Three.js o Blender, úsalo.

Pregúntame antes de usar servicios de pago, claves de API o cualquier cosa que suba archivos a internet. No publiques nada: lo subo yo.

## Límites

- **Personas:** en mis fotos sale gente reconocible. Usa solo la de la torre, y recortada: nada a la derecha de x = 690, porque ahí hay personas. No uses las demás fotos de `referencias/` ni las `Pasted image` de `capturas/`.
- **Material ajeno:** no muestres la vista aérea ni los modelos de la tesis de 2026 (licencia CC BY-NC-ND, sin permiso), ni páginas del plano oficial. Puedes decir que se consultaron y redibujar tú un esquema. No uses el escudo ni la marca de la universidad.
- **Créditos:** "© colaboradores de OpenStreetMap" debe verse en pantalla y en la descripción. Aclara que es un proyecto independiente, no oficial.
- **Verdad:** cada cifra del guion debe salir de este encargo, del repositorio o de algo que midas. No inventes tiempos, costos ni logros. La maqueta tiene alturas estimadas, no tiene interiores y no se ha probado con personas ciegas: no digas lo contrario.
- **Audio:** música compuesta por ti o con licencia que permita uso en YouTube e Instagram; guarda la licencia. Revisa también la de la voz.
- **Privacidad:** no pongas mi nombre, correo ni rutas de mi computador en pantalla o en los textos.

## Calidad

- Español latino natural, frases cortas, dichas para el oído. Prueba cómo pronuncia la voz "OpenStreetMap", "Three.js" y "Claude Code", y escríbelas fonéticamente si hace falta.
- Voz siempre clara sobre la música, alrededor de -14 LUFS integrados y con picos bajo -1 dBTP.
- Subtítulos sincronizados: incrustados en el reel, en archivo `.srt` para YouTube.
- Texto legible en un celular, y nada importante donde Instagram pone sus botones. Averigua las zonas seguras vigentes.
- Los primeros tres segundos del reel deben atrapar sin sonido.

## Cómo trabajar

1. Escribe el guion y el plan de tomas de ambas versiones. Critícalos como lo haría un editor exigente y mejóralos antes de grabar.
2. Produce primero unos 15 segundos terminados, con voz, música y texto. Míralos cuadro a cuadro; si no sorprenden, cambia de idea ahí, no al final.
3. Produce todo. No me pidas aprobación entre pasos: decide y sigue.
4. Revisa el resultado final: extrae cuadros de todas las escenas y míralos, mide el volumen, comprueba duración, resolución y sincronía de los subtítulos, y contrasta cada cifra con su fuente. Corrige lo que encuentres y vuelve a revisar.

Todo debe poder regenerarse con un comando.

## Entrega

En `video/entrega/`:

- `youtube.mp4` y `youtube.srt`
- `reel.mp4`
- `miniatura-youtube.png` (1280x720) y `portada-reel.png` (1080x1920)
- `publicacion.md`: título, descripción, capítulos con sus tiempos, texto del reel, etiquetas y créditos, listo para copiar y pegar. Incluye que la voz es sintética y si la plataforma pide declararlo.

Al terminar, dime dónde quedó cada archivo, qué decisiones creativas tomaste, qué comprobaste y qué no pudiste comprobar. Por ejemplo, si no puedes oír el audio, dilo y señala qué partes debo escuchar yo.
