# Cómo se hizo el video

No se usó ningún editor de video. Los dos se generan con código: el guion es un archivo de texto, la imagen es la maqueta grabada cuadro a cuadro, la música se sintetiza y ffmpeg une todo. El código está en [video/](../video/).

## 1. Escribir el encargo

En la sesión de la maqueta pedí el prompt para otro agente. Claude probó antes la voz y la grabación para que el segundo no arrancara a ciegas, y guardó [PROMPT.md](../video/PROMPT.md). En el segundo panel bastó con una línea:

> Lee completo [ruta]/video-make-ai/PROMPT.md y haz el encargo de principio a fin.

Vale la pena leer el encargo completo. Dice para quién es, qué pasos enseñar, qué material usar, qué está prohibido (mi nombre, personas reconocibles, material ajeno, cifras inventadas), cómo trabajar y qué entregar. Pide hacer primero 15 segundos terminados y cambiar de idea si no sorprenden.

## 2. Guion y plan de tomas

El agente escribió un borrador, se puso a criticarlo como editor y lo cambió. La crítica está en [plan-de-tomas.md](../video/plan-de-tomas.md). La decisión principal fue que narrara la propia maqueta, contando sus errores. El texto final está en [guion.yaml](../video/guion.yaml): `t` es el subtítulo y `d` la escritura fonética (“Clod Coud”, “Oupen Strit Map”).

## 3. Voz

Piper, un motor local y gratuito, con el modelo `es_MX-claude-high`. `audio/voz.py` genera cada línea y saca el tiempo de cada palabra. Cada toma se ancla a una palabra y no a un segundo fijo: si cambia la voz, la imagen la sigue.

## 4. Imagen

`cine/preparar.sh` clona el repositorio cuatro veces, una por cada commit de la maqueta, y cambia la interfaz por un “director” que mueve la cámara. Así se compara el antes y el después desde el mismo punto. `cine/graba.mjs` controla el reloj del navegador, pinta cuadro por cuadro y los envía a ffmpeg sin guardarlos en disco.

![Los pisos se suman contra el área oficial](img/areas.jpg)

![Las marcas se escriben sobre la versión vieja](img/rayar.jpg)

![Los 48 caminantes de la prueba de colisiones](img/pruebas.jpg)

Para las marcas, `material/trazos.py` separa los trazos rojos y azules de mis capturas y les asigna un orden de dibujo.

## 5. Música, efectos y mezcla

`audio/musica.py` sintetiza todo desde cero, sin muestras de terceros. `audio/mezcla.py` junta voz, música y efectos y deja el volumen en −14 LUFS, con picos de −1,3 y −1,6 dBTP.

## 6. Subtítulos y portadas

El reel los lleva incrustados. YouTube usa un `.srt` de 128 entradas. Las miniaturas salen del mismo compositor.

## 7. Revisión

`cierre/revisa.py` comprueba duración, resolución, volumen y que los textos no tengan rutas ni datos personales. El agente además miró láminas de cuadros de todas las escenas. **No podía oír el audio** y lo dijo, con los segundos exactos que yo debía escuchar. Corrigió una frase que exageraba lo que cubría una prueba. Dos cosas que no se habían guardado, la cámara flotando y la vuelta de más de la rampa, aparecen rotuladas como recreaciones.

Los textos para publicar, con capítulos y etiquetas, están en [publicacion.md](../video/publicacion.md).

## Regenerarlo

    cd video
    ./hacer.sh

Necesitas Node, ffmpeg, Chrome, Python 3, el modelo de voz en `~/piper-voices/` y, en `video/taller/venv`, los paquetes `piper-tts`, `faster-whisper`, `scipy`, `pillow`, `pyyaml` y `numpy`. Antes corre `npm install` en la raíz.

**Lo que no vas a poder reproducir tal cual:** `video/` es una copia publicada del proyecto de video, con rutas adaptadas, y no la he vuelto a ejecutar completa desde aquí. Faltan mi foto recortada de la torre y mis capturas originales, así que las escenas que las usan necesitan material tuyo. Úsalo como ejemplo de cómo está armado.
