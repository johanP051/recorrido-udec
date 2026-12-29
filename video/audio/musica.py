"""Música y efectos, sintetizados desde cero con numpy. Nada es muestra ni melodía ajena.
Aire de bambuco: 6/8 con cuerdas pulsadas (Karplus-Strong). Cada paso del método suma un instrumento."""
import numpy as np
from functools import lru_cache
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 48000
azar = np.random.default_rng(2026)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filtra(x, f, tipo='low', orden=2): return sosfilt(butter(orden, f, tipo, fs=SR, output='sos'), x)

@lru_cache(None)
def cuerda(midi, dur=2.4, brillo=0.5, cuerpo=1.0):
    """Cuerda pulsada: ruido corto que gira en un retardo con filtro suave."""
    f = hz(midi); r = np.random.default_rng(int(midi * 10 + brillo * 100))
    # El promedio suma medio retardo y el pasa-todo pone la fracción que falta: así queda afinada.
    total = SR / f - 0.5; n = int(total - 0.2); fr = total - n; ap = (1 - fr) / (1 + fr)
    ex = r.uniform(-1, 1, n); ex = lfilter([brillo], [1, -(1 - brillo)], ex); ex -= ex.mean()
    ex = ex - 0.7 * np.roll(ex, int(n * 0.19))  # punto de pulsación
    amort = 0.5 * 10 ** (-3 / (f * dur * 1.5))
    N = int(SR * dur); x = np.zeros(N); x[:n] = ex
    # y[i] = x[i] + ap*x[i-1] - ap*y[i-1] + g*(...): lazo resuelto con un filtro IIR disperso.
    a = np.zeros(n + 3); a[0] = 1; a[1] = ap; a[n] -= amort * ap; a[n + 1] -= amort * (1 + ap); a[n + 2] -= amort
    y = lfilter([1, ap], a, x)
    caja = filtra(filtra(y, 85, 'high'), 5200 if brillo > 0.45 else 2600)
    caja += cuerpo * 0.35 * filtra(y, [95, 230], 'band')
    y = caja * np.minimum(1, np.arange(N)[::-1] / (SR * 0.12))
    return y / (np.abs(y).max() + 1e-9)

@lru_cache(None)
def campana(midi, dur=2.2):
    t = np.arange(int(SR * dur)) / SR; f = hz(midi)
    y = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d) for k, a, d in ((1, 1, 2.6), (2.0, .25, 4), (3.01, .16, 7), (5.4, .06, 13)))
    return y * np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.1) / 1.4

@lru_cache(None)
def colchon(notas, dur):
    N = int(SR * dur); t = np.arange(N) / SR; y = np.zeros((N, 2))
    for i, m in enumerate(notas):
        for c in (0, 1):
            des = 1 + (0.0016 if c else -0.0016) * (1 if i % 2 else -1)
            f = hz(m) * des; fase = i * 1.7 + c
            y[:, c] += sum(np.sin(2 * np.pi * f * k * t + fase * k) / k ** 1.9 for k in (1, 2, 3, 4)) * (1 + 0.14 * np.sin(2 * np.pi * (0.13 + 0.05 * i) * t + fase))
    env = np.minimum(1, t / (dur * 0.28)) * np.minimum(1, (dur - t) / (dur * 0.3))
    return y * env[:, None] / len(notas)

@lru_cache(None)
def golpe(tipo, k=0):
    r = np.random.default_rng(k + 5); N = int(SR * 0.34); t = np.arange(N) / SR
    if tipo == 'tambora': return (np.sin(2 * np.pi * (62 * t + 9 * (1 - np.exp(-t * 34)) / 34 * 8)) * np.exp(-t * 11) + 0.12 * filtra(r.normal(size=N), 700) * np.exp(-t * 50)) * np.minimum(1, t / 0.003)
    if tipo == 'aro': return filtra(r.normal(size=N), [1100, 3400], 'band') * np.exp(-t * 75) * 1.2
    if tipo == 'semillas': return filtra(r.normal(size=N), 5200, 'high') * np.minimum(1, t / 0.018) * np.exp(-t * 34) * 0.8

def sala(x, largo=1.6, brillo=3800, semilla=3):
    r = np.random.default_rng(semilla); N = int(SR * largo); t = np.arange(N) / SR
    ir = np.stack([filtra(r.normal(size=N) * np.exp(-t * 6.9 / largo), brillo) for _ in (0, 1)], 1); ir[:int(SR * 0.012)] = 0
    ir /= np.sqrt((ir ** 2).sum(0))
    return np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)

def pon(pista, x, t, vol=1.0, pan=0.0):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
    n = min(len(x), len(pista) - i)
    if n > 0: pista[i:i + n] += x[:n] * vol

# Vueltas de cuatro compases en re mayor / si menor: (bajo, notas del acorde)
A = [(38, (62, 66, 69)), (35, (62, 66, 71)), (43, (62, 67, 71)), (45, (61, 64, 69))]
B = [(43, (62, 67, 71)), (45, (61, 64, 69)), (42, (61, 66, 69)), (35, (62, 66, 71))]
MENOR = [(35, (62, 66, 71)), (43, (62, 67, 71)), (40, (64, 67, 71)), (42, (61, 66, 70))]
MOTIVO = [(0, 78), (2, 76), (3, 74), (5, 69), (6, 71), (9, 74), (12, 76), (14, 74), (15, 71), (18, 69), (21, 73)]  # corcheas en 4 compases, propio
"""Un tramo: (desde, hasta, capas, progresión). Capas: 1 colchón, 2 arpegio, 3 bajo, 4 tiple, 5 semillas, 6 melodía, 7 tambora."""
def compone(T, tramos, corchea=0.2):
    seco, humedo = np.zeros((int(T * SR), 2)), np.zeros((int(T * SR), 2))
    compas = corchea * 6
    for desde, hasta, capas, prog in tramos:
        n = max(1, round((hasta - desde) / compas)); c = (hasta - desde) / n; e = c / 6   # el pulso se acomoda para caer justo en el corte
        for k in range(n):
            t = desde + k * c; bajo, ac = prog[k % 4]; r = lambda s=0.006: azar.normal() * s
            v = lambda s=0.12: 1 + azar.normal() * s
            if 1 in capas and k % 2 == 0:
                pon(humedo, colchon(tuple(x - 12 for x in ac) + (ac[1],), round(c * 2 + 1.1, 3)), t - 0.35, 0.16)
            if 2 in capas:
                patron = (ac[0], ac[1], ac[2], ac[1] + 0, ac[2], ac[0] + 12) if k % 2 else (ac[0], ac[2], ac[1], ac[2], ac[0] + 12, ac[2])
                for j, m in enumerate(patron): pon(seco, cuerda(m, 1.9, 0.38), t + j * e + r(), 0.17 * v() * (1.15 if j in (0, 3) else 0.85), -0.35); 
            if 3 in capas:
                for j, m in ((0, bajo), (3, bajo + 7), (5, bajo + 12)): pon(seco, cuerda(m, 1.6, 0.3), t + j * e + r(), 0.3 * v(.06), 0.05)
            if 4 in capas:   # rasgueo de tiple: silencio en el primer tiempo, como en el bambuco
                for j, fza in ((1, .8), (2, .55), (4, 1), (5, .6)):
                    for q, m in enumerate(sorted(ac)): pon(seco, cuerda(m + 12, 0.9, 0.7, 0.4), t + j * e + q * 0.011 + r(.003), 0.055 * fza * v(), 0.42)
            if 5 in capas:
                for j in range(6): pon(seco, golpe('semillas', j), t + j * e + r(.003), 0.035 * (1.3 if j in (0, 3) else .8) * v(), 0.55)
            if 7 in capas:
                pon(seco, golpe('tambora'), t + r(.003), 0.26); pon(seco, golpe('tambora'), t + 4 * e + r(.003), 0.17); pon(seco, golpe('aro'), t + 2 * e, 0.05, -.2)
        if 6 in capas:
            for vuelta in range(0, n, 8):
                for j, m in MOTIVO:
                    if vuelta * 6 + j < n * 6: pon(humedo, campana(m), desde + (vuelta * 6 + j) * e, 0.085, 0.15)
        pon(seco, cuerda(prog[0][0] + 0, 2.4, 0.3), desde, 0.12)
    x = seco + 0.22 * sala(seco) + humedo + 0.45 * sala(humedo, 2.6)
    return filtra(x.T, 40, 'high').T

# ---------- Efectos ----------
def ruido(n, k=1): return np.random.default_rng(k).normal(size=n)
def paso(suelo='ladrillo', k=0):
    """Los mismos pasos que suenan en la maqueta: ruido filtrado según el piso."""
    f, q, d, v = dict(pasto=(420, .5, .17, .16), asfalto=(950, .8, .08, .2), concreto=(1500, 1.1, .06, .2), ladrillo=(1900, 1.6, .055, .2))[suelo]
    f *= 0.92 + 0.16 * np.random.default_rng(k).random(); N = int(SR * 0.3); t = np.arange(N) / SR
    b = f / q / 2; x = filtra(ruido(N, k), [max(60, f - b), f + b], 'band', 1) * np.exp(-t * 7 / d)
    return x * v * 3 + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 45) * 0.18
def sonar(dur=4.5):
    t = np.arange(int(SR * dur)) / SR
    y = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((587.3, .5, 1.5), (880, .3, 2.1), (1174.7, .16, 3)))
    x = np.stack([y, np.roll(y, 300)], 1) * np.minimum(1, t / .006)[:, None] * 0.5
    return x * .6 + sala(x, 3.4, 5000) * .8
def soplo(dur=1.2, f0=300, f1=2400, k=2):
    N = int(SR * dur); t = np.linspace(0, 1, N); x = ruido(N, k); y = np.zeros(N); B = 24
    for i in range(B):   # barrido por bandas con ventanas que se cruzan
        c = (i + .5) / B; w = np.clip(1 - np.abs(t - c) * B / 1.5, 0, 1); f = f0 * (f1 / f0) ** c
        y += filtra(x, [f * .7, f * 1.4], 'band', 1) * w
    return y * np.sin(np.pi * t) ** 1.5 * .5
def caja(k=0, tono=1.0):
    t = np.arange(int(SR * .4)) / SR
    return np.sin(2 * np.pi * 118 * tono * t * (1 + .5 * np.exp(-t * 60))) * np.exp(-t * 17) * .7 + filtra(ruido(len(t), k), 1800) * np.exp(-t * 70) * .5
def tecla(k=0):
    t = np.arange(int(SR * .06)) / SR; return filtra(ruido(len(t), k), [1800, 5200], 'band', 1) * np.exp(-t * 130) * .8
def lapiz(dur, k=0):
    """Marcador sobre la pantalla: roce que sube y baja con cada trazo."""
    N = int(SR * dur); t = np.arange(N) / SR; r = np.random.default_rng(k)
    v = np.abs(np.sin(2 * np.pi * np.cumsum(2.1 + 1.5 * np.interp(t, np.linspace(0, dur, 9), r.random(9))) / SR)) ** .6
    return filtra(ruido(N, k), [1500, 4800], 'band', 1) * v * np.minimum(1, t / .02) * np.minimum(1, (dur - t) / .05) * .5
def nota(m, dur=2.2): return campana(m, dur)
def error():
    x = np.zeros(int(SR * .9)); 
    for m, d in ((50, 0), (56, .015)): y = cuerda(m, .8, .35); x[int(d * SR):int(d * SR) + len(y)] += y[:len(x) - int(d * SR)] * .6
    return x
def acierto():
    x = np.zeros(int(SR * 2.6))
    for i, m in enumerate((74, 78, 81)): y = campana(m); j = int(i * .085 * SR); x[j:j + len(y)] += y[:len(x) - j] * .5
    return x
