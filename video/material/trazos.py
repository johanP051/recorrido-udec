"""Separa los trazos rojos y azules de las capturas marcadas y les da orden de dibujo.
Salida: PNG con el trazo (alfa) y, en el canal rojo, el momento 0-255 en que aparece cada punto."""
import json
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = Path(__file__).resolve().parent.parent
ROJO, AZUL = (237, 51, 59), (26, 95, 180)
# Orden en que se escriben las partes: primero líneas, luego letras de izquierda a derecha.
ORDEN = {
    'cafeteria': lambda c: (0 if c['color'] == 1 else 1, c['x0'] if c['color'] == 0 else -c['n']),
    'pasillo': lambda c: ((0, c['x0']) if c['alto'] > 400 else (2, c['x0']) if c['x0'] > 798 else (1, c['y0'])),
    'biblioteca': lambda c: ((0, 0) if c['x0'] < 840 else (1, c['x0']) if c['y0'] < 940 else (2, c['x0'])),
}
todo = {}
for nombre, orden in ORDEN.items():
    a = np.array(Image.open(R / f'material/marcas/{nombre}.png').convert('RGB')).astype(int)
    d = np.stack([np.abs(a - c).max(-1) for c in (ROJO, AZUL)]); cual = d.argmin(0); alfa = np.clip(1.35 - d.min(0) / 60, 0, 1)
    nucleo = d.min(0) < 14
    partes = []
    for color in (0, 1):
        et, n = nd.label(nd.binary_dilation(nucleo & (cual == color), iterations=3), np.ones((3, 3)))
        for k, caja in enumerate(nd.find_objects(et), 1):
            m = (et[caja] == k) & (nucleo[caja]) & (cual[caja] == color); cnt = int(m.sum())
            if cnt < 18: continue
            y0, x0 = caja[0].start, caja[1].start
            partes.append(dict(color=color, n=cnt, x0=x0, y0=y0, alto=m.shape[0], caja=caja, m=et[caja] == k))
    if nombre == 'cafeteria': partes = [p for p in partes if not (p['color'] == 1 and p['y0'] > 805)]   # la etiqueta azul repetida sobra
    partes.sort(key=orden)
    t = np.full(a.shape[:2], -1.0); total = 0; pluma = []
    for p in partes:
        m = p['m']; ys, xs = np.nonzero(m)
        i = np.argmin(ys) if p['alto'] > m.shape[1] * 1.2 else np.argmin(xs)
        g = np.full(m.shape, -1); g[ys[i], xs[i]] = 0; cola = deque([(ys[i], xs[i])])
        while cola:
            y, x = cola.popleft()
            for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                v, w = y + dy, x + dx
                if 0 <= v < m.shape[0] and 0 <= w < m.shape[1] and m[v, w] and g[v, w] < 0: g[v, w] = g[y, x] + 1; cola.append((v, w))
        zona = t[p['caja']]; zona[m] = total + g[m]; largo = g.max()
        for s in range(0, int(largo) + 1, 6):
            q = np.argwhere(g == s)
            if len(q): pluma.append([total + s, int(p['x0'] + q[:, 1].mean()), int(p['y0'] + q[:, 0].mean()), p['color']])
        total += largo + 45
    vale = t >= 0; ys, xs = np.nonzero(vale); x0, x1, y0, y1 = xs.min() - 2, xs.max() + 3, ys.min() - 2, ys.max() + 3
    im = np.zeros((*t.shape, 4), 'u1'); im[..., 0] = np.clip(t / total * 254, 0, 254); im[..., 1] = cual * 255; im[..., 3] = np.where(vale, alfa * 255, 0)
    Image.fromarray(im[y0:y1, x0:x1]).save(R / f'cine/publico/img/trazo-{nombre}.png')
    todo[nombre] = dict(x=int(x0), y=int(y0), w=a.shape[1], h=a.shape[0], pluma=[[round(q[0] / total, 4), *q[1:]] for q in pluma])
    print(nombre, len(partes), 'partes', im[y0:y1, x0:x1].shape)
(R / 'datos/trazos.json').write_text(json.dumps(todo))
