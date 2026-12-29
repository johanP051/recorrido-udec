#!/usr/bin/env bash
# Regenera los dos videos y todo lo de entrega/ desde cero:   ./hacer.sh
# Con maquetas y voz ya preparadas, cada paso reutiliza lo que no cambió. Tarda sobre todo en grabar los cuadros.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p entrega taller/tomas
PY=taller/venv/bin/python
[ -x $PY ] || { echo "Falta taller/venv: ver LEEME.md, «Preparar el equipo»"; exit 1; }
echo '1/7 Maquetas: cuatro versiones en copias locales';   bash cine/preparar.sh > /dev/null
echo '2/7 Marcas del usuario, separadas de sus capturas';  $PY material/trazos.py > /dev/null
echo '3/7 Voz y tiempos de cada palabra';                  $PY audio/voz.py
echo '4/7 Efectos, música y mezcla'
for v in youtube reel; do node cine/graba.mjs $v efectos; done
(cd audio && for v in youtube reel; do ../$PY mezcla.py $v & done; wait)
echo '5/7 Imagen: dos navegadores a la vez, directo a ffmpeg'
if [ "${SIN_IMAGEN:-}" != 1 ]; then for v in reel youtube; do node cine/graba.mjs $v ${MODO:-video}; done; fi
echo '6/7 Unir, subtítulos y portadas'
for v in youtube reel; do
  ffmpeg -y -loglevel error -i taller/tomas/$v.mp4 -i audio/$v.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart -map_metadata -1 entrega/$v.mp4
  node cine/graba.mjs $v portada
done
python3 cierre/subtitulos.py
echo '7/7 Revisión';                                       python3 cierre/revisa.py
