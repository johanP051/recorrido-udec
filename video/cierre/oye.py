"""Comprueba la mezcla sin oírla: distancia voz-música y transcripción automática de la mezcla final contra el guion. Uso: oye.py <version> [nivel | desde hasta]"""
import json, re, subprocess, sys, difflib, unicodedata
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parent.parent; V = sys.argv[1]; d = json.loads((R / f'datos/tiempos-{V}.json').read_text())
p = {n: np.load(R / f'audio/pista-{V}-{n}.npy').mean(1) for n in ('voz', 'musica', 'efectos')}; sr = 48000 / 8
db = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12); dif = []
for l in d['lineas']: a, b = int(l['ini'] * sr), int(l['fin'] * sr); dif.append((db(p['voz'][a:b]) - db(p['musica'][a:b] + p['efectos'][a:b]), l['id']))
v = [x for x, _ in dif]; print(V, f'voz sobre fondo: mediana {np.median(v):.1f} dB; las tres más justas:', [(i, round(x, 1)) for x, i in sorted(dif)[:3]])
if 'nivel' in sys.argv: sys.exit()
A, B = (float(sys.argv[2]), float(sys.argv[3])) if len(sys.argv) > 3 else (0, d['duracion'])
from faster_whisper import WhisperModel
x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', R / f'audio/{V}.wav', '-ss', str(A), '-t', str(B - A), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout, '<i2').astype('f4') / 32768
m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=3, download_root=str(R / 'taller/modelos')); s, _ = m.transcribe(x, language='es', beam_size=1, word_timestamps=True)
W = [(w.word, w.start + A) for q in s for w in q.words]
lim = lambda z: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', z.lower())); g = [(lim(w), t) for l in d['lineas'] for w, t in l['pal'] if A <= t < B]; o = [(lim(w), t) for w, t in W]
sm = difflib.SequenceMatcher(None, [a for a, _ in g], [a for a, _ in o], autojunk=False); des = [o[b + k][1] - g[a + k][1] for a, b, n in sm.get_matching_blocks() for k in range(n)]
print(V, f'coinciden {sum(n for *_, n in sm.get_matching_blocks())} de {len(g)} palabras; desfase subtítulo-voz: mediana {np.median(des)*1000:.0f} ms, 95 % bajo {np.percentile(np.abs(des), 95)*1000:.0f} ms')
print('  distinto:', [(' '.join(a for a, _ in g[i:j]), ' '.join(a for a, _ in o[k:l])) for t, i, j, k, l in sm.get_opcodes() if t != 'equal'][:40])
