"""Une voz, música y efectos. Uso: python audio/mezcla.py <youtube|reel> → audio/<version>.wav
Los efectos salen de datos/efectos-<version>.json, que escribe el propio guion visual: suenan donde ocurren."""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly, butter, sosfilt
import musica as m
R = Path(__file__).resolve().parent.parent; V = sys.argv[1]; SR = m.SR
d = json.loads((R / f'datos/tiempos-{V}.json').read_text()); T = d['duracion']
esc = {e['escena']: e for e in d['escenas']}; lin = {l['id']: l for l in d['lineas']}
nulo = lambda: np.zeros((int(T * SR), 2))

def voz(l):
    with wave.open(str(R / 'audio/voz' / l['wav'])) as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    x = resample_poly(x, 320, 147)
    x = sosfilt(butter(2, 85, 'high', fs=SR, output='sos'), x)
    x = x + 0.22 * sosfilt(butter(1, [2600, 5200], 'band', fs=SR, output='sos'), x)      # presencia
    env = np.sqrt(sosfilt(butter(1, 12, fs=SR, output='sos'), x ** 2).clip(1e-9))          # compresión suave
    x = x * np.minimum(1, (0.11 / env)) ** 0.45
    activa = env > 0.02
    return x / np.sqrt((x[activa] ** 2).mean()) * 0.125

pv = nulo(); pr = nulo()
for l in d['lineas']: m.pon(pr if l['v'] == 'r' else pv, voz(l), l['ini'], 1.0, l['pan'])
# La voz del recorrido suena en un espacio, como quien oye la sede con los ojos cerrados.
voces = pv + 0.03 * m.sala(pv, 0.5, 5000, 8) + pr * 0.94 + 0.16 * m.sala(pr, 1.5, 4200, 9)

guion = __import__(f'arreglo_{V}')
mus = m.compone(T, guion.tramos(esc, lin, T), guion.CORCHEA)
fx = nulo(); humedo = nulo()
for e in json.loads((R / f'datos/efectos-{V}.json').read_text()):
    f = getattr(m, e['s']); m.pon(fx, f(*e.get('a', [])), e['t'], e.get('v', 1), e.get('pan', 0))
fx = fx + 0.14 * m.sala(fx, 1.2)

# La música se agacha cuando hay voz, con entrada rápida y salida lenta.
nivel = np.abs(voces).max(1); paso = 480; n = len(nivel) // paso
pico = nivel[:n * paso].reshape(n, paso).max(1); hay = np.convolve(pico > 0.02, np.ones(30), 'same') > 0
g = np.zeros(n); s = 1.0
for i in range(n):
    meta = guion.BAJO_VOZ if hay[i] else 1.0; s += (meta - s) * (0.09 if meta < s else 0.022); g[i] = s
g = np.interp(np.arange(len(nivel)), np.arange(n) * paso, g)[:, None]
auto = np.interp(np.arange(len(nivel)) / SR, *guion.volumen(esc, lin, T))[:, None]
gf = 0.38 + 0.62 * (g - guion.BAJO_VOZ).clip(0) / (1 - guion.BAJO_VOZ)   # los efectos también ceden, pero menos
fx = fx * gf
x = voces + mus * g * auto * guion.MUSICA + fx * guion.EFECTOS
for nombre, p in (('voz', voces), ('musica', mus * g * auto * guion.MUSICA), ('efectos', fx * guion.EFECTOS)): np.save(R / f'audio/pista-{V}-{nombre}.npy', p[::8].astype('f4'))
x = np.tanh(x * 1.0 / 0.97) * 0.97
crudo = R / f'audio/{V}-crudo.wav'
with wave.open(str(crudo), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR)
    q = (np.clip(x, -1, 1) * 8388607).astype('<i4'); w.writeframes(q.reshape(-1, 1).view('u1').reshape(-1, 4)[:, :3].tobytes())
# Dos pasadas: medir y luego ajustar a -14 LUFS con picos reales por debajo de -1 dBTP.
f = 'loudnorm=I=-14:TP=-1.6:LRA=11'
med = subprocess.run(['ffmpeg', '-hide_banner', '-i', crudo, '-af', f + ':print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(med[med.rindex('{'):])
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', crudo, '-af', f"{f}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",
                '-ar', str(SR), '-c:a', 'pcm_s24le', R / f'audio/{V}.wav'], check=True)
crudo.unlink(); print(V, 'entrada', j['input_i'], 'LUFS,', j['input_tp'], 'dBTP')
