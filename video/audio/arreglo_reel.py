from musica import A, B, MENOR
CORCHEA, BAJO_VOZ, MUSICA, EFECTOS = 0.18, 0.15, 0.80, 0.72
def tramos(e, l, T):
    i = lambda k: e[k]['ini']
    return [
        (0.0, i('quien'), {2, 3, 5}, A), (i('quien'), i('raya'), {1, 2, 3}, A),
        (i('raya'), i('foto'), {1, 2, 3, 5}, B), (i('foto'), l['r10']['ini'], {1, 3}, MENOR), (l['r10']['ini'], i('suma'), {1, 2, 3, 4, 6}, A),
        (i('suma'), i('ojos'), {2, 3, 4, 5}, B),
        (l['r16']['ini'] + 4.4, i('turno'), {1, 3}, A), (i('turno'), T, {1, 2, 3, 4, 5, 6, 7}, A),
    ]
def volumen(e, l, T):
    o = e['ojos']['ini']; v = l['r16']['ini'] + 4.4
    return [0, .15, o, o + .3, v, v + 1, T - .5, T], [.6, 1, 1, 0, 0, 1, 1, .6]
