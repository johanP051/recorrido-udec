#!/usr/bin/env bash
# Compila las cuatro versiones de la maqueta, con el director del video en lugar de su interfaz.
# Trabaja sobre las copias de taller/maquetas; nunca toca el proyecto original.
set -euo pipefail
cd "$(dirname "$0")/.."
RAIZ="$PWD"; ORIGEN="${MAQUETA:-..}"; T=taller/maquetas; mkdir -p "$T"
[ -d "$T/node_modules" ] || cp -r "$ORIGEN/node_modules" "$T/node_modules"
i=1
for c in 87df9f8 78554c6 db9284d d68b2c3; do
  [ -d "$T/v$i" ] || git clone -q --no-hardlinks "$ORIGEN" "$T/v$i"
  git -C "$T/v$i" checkout -qf "$c"; i=$((i+1))
done
compila() {
  v=$1; d="$T/$v"
  cp cine/fuente/director.ts "$d/src/"; cp cine/fuente/director.html "$d/"
  sed -i 's/const scene = new Scene()/const scene = ((window as any).__scene = new Scene())/' "$d/src/render/view.ts"
  if [ "$v" = v4 ]; then cp cine/fuente/postcine.ts "$d/src/render/post.ts"; cp cine/fuente/capas.ts "$d/src/render/" 2>/dev/null || true; python3 cine/fuente/parche.py "$d"; fi
  (cd "$d" && node ../node_modules/vite/bin/vite.js build --config "$RAIZ/cine/fuente/vite.config.mjs" --outDir "$RAIZ/cine/publico/$v")
  rm -rf "$d/dist"
}
for v in ${1:-v1 v2 v3 v4}; do compila "$v" & done; wait
ls cine/publico
