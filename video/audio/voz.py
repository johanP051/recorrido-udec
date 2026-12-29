"""Dicta el guion con Piper (local) y calcula en qué segundo cae cada línea y cada palabra.
Uso: python audio/voz.py   →   audio/voz/<id>-<huella>.wav y datos/tiempos-<version>.json
Las tomas de voz se guardan por huella del texto: solo se vuelve a dictar lo que cambia."""
from concurrent.futures import ProcessPoolExecutor
import os
os.environ.setdefault('OMP_NUM_THREADS', '4')
import hashlib, json, re, sys, unicodedata, wave
from pathlib import Path
import numpy as np, yaml

RAIZ = Path(__file__).resolve().parent.parent
MODELO = os.path.expanduser('~/piper-voices/es_MX-claude-high.onnx')
VOZ = {'n': dict(length_scale=1.0, noise_scale=0.6, noise_w_scale=0.75), 'r': dict(length_scale=1.1, noise_scale=0.45, noise_w_scale=0.6)}
ENTRADA = {'youtube': 2.6, 'reel': 0.12}   # segundos antes de la primera palabra
SR = 22050
_piper = _whisper = None

def dicta(texto, v):
    """Una toma. Se quita el fonema ʲ que espeak mete en «-ía»: esta voz lo dice como una «d» (cafeterida)."""
    global _piper
    from piper import PiperVoice, SynthesisConfig
    _piper = _piper or PiperVoice.load(MODELO)
    partes = []
    for frase in _piper.phonemize(texto):
        r = _piper.phoneme_ids_to_audio(_piper.phonemes_to_ids([c for c in frase if c != 'ʲ']), SynthesisConfig(**VOZ[v]))
        r = r[0] if isinstance(r, tuple) else r
        partes += [r / max(0.01, np.abs(r).max()) * 0.7, np.zeros(int(SR * 0.16))]
    x = np.concatenate(partes)
    fuerte = np.flatnonzero(np.convolve(np.abs(x), np.ones(220) / 220, 'same') > 0.003)
    x = x[max(0, fuerte[0] - 900): fuerte[-1] + 1800]
    x[:120] *= np.linspace(0, 1, 120); x[-900:] *= np.linspace(1, 0, 900)
    return x

def largo(p):
    with wave.open(str(p)) as w: return w.getnframes() / w.getframerate()

plano = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode())

def graba(tarea):
    """Dicta hasta cuatro tomas, las hace transcribir y se queda con la que mejor se entiende."""
    import difflib
    from faster_whisper import WhisperModel
    from scipy.signal import resample_poly
    global _whisper
    ruta, dicho, texto, v = tarea
    os.sched_setaffinity(0, range(16)[(os.getpid() % 3) * 5: (os.getpid() % 3) * 5 + 5] if os.cpu_count() >= 15 else os.sched_getaffinity(0))
    _whisper = _whisper or WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4, download_root=str(RAIZ / 'taller/modelos'))
    mejor = None
    for _ in range(4):
        x = dicta(dicho, v)
        seg, _i = _whisper.transcribe(resample_poly(x, 320, 441).astype(np.float32), language='es', word_timestamps=True, beam_size=3, condition_on_previous_text=False)
        oido = [[w.word.strip(), round(float(w.start), 3), round(float(w.end), 3)] for s in seg for w in s.words]
        junto = plano(''.join(w[0] for w in oido))
        nota = max(difflib.SequenceMatcher(None, plano(c), junto, autojunk=False).ratio() for c in (dicho, texto))
        if mejor is None or nota > mejor[0]: mejor = (nota, x, oido)
        if nota > 0.985 or any(c.isdigit() for c in junto) and nota > 0.86: break
    nota, x, oido = mejor
    with wave.open(ruta, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    Path(ruta).with_suffix('.json').write_text(json.dumps({'nota': round(nota, 3), 'oido': oido}, ensure_ascii=False))

def palabras(wav, texto):
    """Tiempo de cada palabra: lo que oyó el transcriptor, repartido sobre el texto real del guion."""
    cache = wav.with_suffix('.json')
    dato = json.loads(cache.read_text()); oido = dato['oido']; reales = texto.split(); T = largo(wav)
    # Alineación por caracteres acumulados, anclada en las palabras que coinciden.
    import difflib
    a, b = [plano(w) for w in reales], [plano(w[0]) for w in oido]
    ini = [None] * len(a)
    for m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(m.size): ini[m.a + k] = oido[m.b + k][1]
    if ini and ini[0] is None: ini[0] = 0.0
    peso = [max(2, len(p)) for p in a]
    i = 0
    while i < len(ini):
        if ini[i] is None:
            j = next((k for k in range(i, len(ini)) if ini[k] is not None), len(ini))
            t0, t1 = ini[i - 1], ini[j] if j < len(ini) else T
            total = sum(peso[i - 1:j]); acc = peso[i - 1]
            for k in range(i, j): ini[k] = t0 + (t1 - t0) * acc / total; acc += peso[k]
            i = j
        i += 1
    return [[w, round(t, 3)] for w, t in zip(reales, ini)], f"{dato['nota']:.2f} " + ' '.join(w[0] for w in oido)

def toma(l):
    dicho = l.get('d', l['t']).replace('«', '').replace('»', '')
    h = hashlib.sha1(json.dumps([dicho, l['v'], VOZ[l['v']], 3]).encode()).hexdigest()[:8]
    return dicho, RAIZ / f"audio/voz/{l['id']}-{h}.wav"

def main():
    guion = yaml.safe_load((RAIZ / 'guion.yaml').read_text())
    vivos = set()
    tomas = [(l, *toma(l)) for escenas in guion.values() for e in escenas for l in e['lineas']]
    faltan = [(str(w), d, l['t'], l['v']) for l, d, w in tomas if not w.with_suffix('.json').exists()]
    if faltan:
        with ProcessPoolExecutor(3) as grupo: list(grupo.map(graba, faltan))
    for version, escenas in guion.items():
        t = ENTRADA[version]; lineas = []; marcas = []
        for e in escenas:
            marcas.append({'escena': e['escena'], 'paso': e.get('paso'), 'ini': round(0 if not marcas else t, 3)})
            for l in e['lineas']:
                _, wav = toma(l); vivos |= {wav.name, wav.with_suffix('.json').name}
                d = largo(wav); pal, oido = palabras(wav, l['t'])
                lineas.append({'id': l['id'], 'v': l['v'], 'pan': l.get('pan', 0), 't': l['t'], 'ini': round(t, 3), 'fin': round(t + d, 3),
                               'wav': wav.name, 'pal': [[w, round(t + s, 3)] for w, s in pal], 'oido': oido})
                t += d + l['p']
            marcas[-1]['fin'] = round(t, 3)
        (RAIZ / f'datos/tiempos-{version}.json').write_text(json.dumps({'duracion': round(t, 3), 'escenas': marcas, 'lineas': lineas}, ensure_ascii=False, indent=1))
        print(version, f'{t:.1f} s', ' '.join(f"{m['escena']}@{m['ini']:.0f}" for m in marcas))
        if '-v' in sys.argv:
            for l in lineas: print(f"  {l['id']:4} {l['fin']-l['ini']:5.1f}s  {l['oido']}")
    for f in (RAIZ / 'audio/voz').iterdir():
        if f.name not in vivos: f.unlink()

if __name__ == '__main__': main()
