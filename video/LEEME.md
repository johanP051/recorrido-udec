# Los dos videos de la maqueta

`./hacer.sh` regenera todo lo que hay en `entrega/`. `SIN_IMAGEN=1 ./hacer.sh` rehace voz, música, subtítulos y portadas con la imagen ya grabada.

**Dónde se cambia cada cosa**
- Lo que se dice: `guion.yaml` (`t` es el subtítulo; `d`, cómo lo pronuncia la voz).
- Lo que se ve: `cine/escenas-youtube.js` y `cine/escenas-reel.js`. Cada toma se ancla a una palabra del guion, no a un segundo fijo: si cambia la voz, la imagen la sigue.
- La música: `audio/arreglo_youtube.py` y `audio/arreglo_reel.py`.
- Ver un instante sin grabar: `node cine/graba.mjs reel fotos 12.5,30` deja imágenes en `taller/pruebas/`.
- Repetir solo una escena: `node cine/graba.mjs youtube rehace 230 276` y luego `SIN_IMAGEN=1 ./hacer.sh`.

**Preparar el equipo (una vez)**
Node, ffmpeg, Google Chrome y Python 3; la maqueta en la raíz de este repositorio (`..`); el modelo de voz `es_MX-claude-high` en `~/piper-voices/`. Dentro de `taller/venv` van `piper-tts`, `faster-whisper`, `scipy`, `pillow` y `pyyaml`; en `taller/maquetas/node_modules`, las dependencias de la maqueta.
`cine/ajusta.mjs` encontró una sola vez las cámaras de las capturas marcadas; su resultado está en `datos/poses.json`.

**Skills de video que se miraron**
`remotion-dev/skills` es buena para composiciones en React, pero su repositorio no declara licencia y aquí hacía falta mezclar cuatro escenas WebGL vivas por cuadro. No se instaló ninguna: el compositor es propio y solo se tomaron sus mínimos de tamaño de letra como referencia.
