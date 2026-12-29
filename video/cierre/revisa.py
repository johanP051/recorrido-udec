"""Revisión final automática de lo que hay en entrega/. Sale con error si algo no cumple."""
import json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
R = Path(__file__).resolve().parent.parent; E = R / 'entrega'; mal = 0
def ok(c, s):
    global mal; mal += not c; print(('bien ' if c else 'MAL  ') + s)
def sonda(f): return json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', f], capture_output=True, text=True).stdout)
def audio(f):
    s = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; s = s[s.rindex('Summary:'):]
    return float(re.search(r'I:\s+(-?[\d.]+)', s)[1]), float(re.search(r'Peak:\s+(-?[\d.]+)', s)[1])
def quietos(f):
    s = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-an', '-vf', 'scale=320:-2,freezedetect=n=0.0004:d=2.5,blackdetect=d=1.5:pix_th=0.05', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return [f"quieto {a}s" for a in re.findall(r'freeze_start: ([\d.]+)', s)], re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', s)
with ThreadPoolExecutor(4) as p:
    A = {v: p.submit(audio, E / f'{v}.mp4') for v in ('youtube', 'reel')}; Q = {v: p.submit(quietos, E / f'{v}.mp4') for v in ('youtube', 'reel')}
    for v, (w, h), (a, b) in (('youtube', (1920, 1080), (300, 480)), ('reel', (1080, 1920), (60, 90))):
        d = sonda(E / f'{v}.mp4'); vi = next(s for s in d['streams'] if s['codec_type'] == 'video'); au = next(s for s in d['streams'] if s['codec_type'] == 'audio'); T = float(d['format']['duration'])
        ok((vi['width'], vi['height']) == (w, h) and vi['r_frame_rate'] == '30/1' and vi['pix_fmt'] == 'yuv420p', f"{v}: {vi['width']}x{vi['height']} a {vi['r_frame_rate']}, {vi['codec_name']} {vi['pix_fmt']}, {au['codec_name']} {au['sample_rate']} Hz")
        ok(a <= T <= b, f'{v}: dura {int(T // 60)}:{T % 60:04.1f}, {int(d["format"]["size"]) / 1e6:.0f} MB'); ok(abs(float(vi['duration']) - float(au['duration'])) < .1, f"{v}: imagen y sonido duran igual ({vi['duration']} / {au['duration']})")
        i, tp = A[v].result(); ok(-14.6 <= i <= -13.4 and tp <= -1, f'{v}: {i} LUFS, pico real {tp} dBTP')
        f, n = Q[v].result(); print(f'      {v}: imagen quieta: {f or "ninguna"}; en negro: {n or "ninguno"}')
for f, m in (('miniatura-youtube.png', (1280, 720)), ('portada-reel.png', (1080, 1920))):
    s = sonda(E / f)['streams'][0]; ok((s['width'], s['height']) == m and (E / f).stat().st_size < 2e6 * (1 if 'mini' in f else 4), f"{f}: {s['width']}x{s['height']}, {(E / f).stat().st_size / 1e6:.2f} MB")
# Subtítulos: orden, sin solapes, y cada uno dentro de la línea de voz que transcribe.
L = json.loads((R / 'datos/tiempos-youtube.json').read_text()); seg = lambda s: sum(float(x) * k for x, k in zip(s.replace(',', '.').split(':'), (3600, 60, 1)))
sub = [(seg(a), seg(b), re.sub('<.*?>', '', t).replace('\n', ' ')) for a, b, t in re.findall(r'(\S+) --> (\S+)\n(.*?)(?:\n\n|\n*\Z)', (E / 'youtube.srt').read_text(), re.S)]
ok(all(b > a for a, b, _ in sub) and all(x[1] <= y[0] for x, y in zip(sub, sub[1:])), f'srt: {len(sub)} subtítulos en orden y sin solaparse')
ok(' '.join(t for *_, t in sub) == ' '.join(l['t'] for l in L['lineas']), 'srt: el texto es el del guion, completo')
ok(all(any(l['ini'] - .1 <= a and b <= l['fin'] + .4 for l in L['lineas']) for a, b, _ in sub), 'srt: cada subtítulo cae dentro de su línea de voz')
priv = re.compile('|'.join(['/home/', '/media/', '@gmail', Path.home().name]), re.I); textos = [E / 'publicacion.md', E / 'youtube.srt', R / 'guion.yaml', R / 'licencias/LICENCIAS.md']
ok(not any(priv.search(x.read_text()) for x in textos if x.exists()), 'textos sin rutas ni datos personales'); ok(not any(re.search(r'/home/|/media/', json.dumps(sonda(f)['format'].get('tags', {}))) for f in E.glob('*.mp4')), 'metadatos de los videos sin rutas')
sys.exit(mal > 0)
