"""entrega/youtube.srt a partir de los tiempos reales de la voz. Hasta dos renglones de 42 letras, cortados por frase."""
import json
from pathlib import Path
R = Path(__file__).resolve().parent.parent; d = json.loads((R / 'datos/tiempos-youtube.json').read_text())
MAX = 42
def dos(ws):
    s = ' '.join(ws)
    if len(s) <= MAX: return s
    mejor = min(range(1, len(ws)), key=lambda i: abs(len(' '.join(ws[:i])) - len(' '.join(ws[i:]))) + (0 if max(len(' '.join(ws[:i])), len(' '.join(ws[i:]))) <= MAX else 1000))
    return ' '.join(ws[:mejor]) + '\n' + ' '.join(ws[mejor:])
cab = lambda ws: max(len(x) for x in dos(ws).split('\n')) <= MAX
filas = []
for l in d['lineas']:
    ws = l['t'].split(); T = [p[1] for p in l['pal']] if len(l['pal']) == len(ws) else [l['ini'] + (l['fin'] - l['ini']) * i / len(ws) for i in range(len(ws))]
    act = []; r = []
    for i, w in enumerate(ws):
        if act and not cab([ws[k] for k in act] + [w]): r.append(act); act = []
        act.append(i)
        if w[-1] in '.?!:' and len(' '.join(ws[k] for k in act)) > 26 and i < len(ws) - 1 and len(' '.join(ws[i + 1:])) > 14: r.append(act); act = []
    if act: r.append(act)
    for j, a in enumerate(r):
        ini = T[a[0]] - .05 if j else l['ini'] - .05; fin = T[r[j + 1][0]] - .09 if j + 1 < len(r) else l['fin'] + .35
        t = dos([ws[k] for k in a]); filas.append([max(0, ini), fin, f'<i>{t}</i>' if l['v'] == 'r' else t])
for a, b in zip(filas, filas[1:]): a[1] = min(a[1], b[0] - .04)
h = lambda s: f'{int(s // 3600):02}:{int(s // 60 % 60):02}:{int(s % 60):02},{int(round(s % 1 * 1000)) % 1000:03}'
(R / 'entrega/youtube.srt').write_text('\n'.join(f'{i + 1}\n{h(a)} --> {h(b)}\n{t}\n' for i, (a, b, t) in enumerate(filas)))
v = [len(t.replace('\n', ' ').replace('<i>', '').replace('</i>', '')) / (b - a) for a, b, t in filas]
print(len(filas), 'subtítulos; lectura máxima', round(max(v), 1), 'letras/s; más corto', round(min(b - a for a, b, _ in filas), 2), 's')
