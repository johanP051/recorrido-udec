from musica import A, B, MENOR
CORCHEA, BAJO_VOZ, MUSICA, EFECTOS = 0.2, 0.15, 0.80, 0.72
def tramos(e, l, T):
    i = lambda k: e[k]['ini']
    rev = l['a6']['fin'] + 0.25
    return [
        (rev, i('soy'), {1, 2, 3, 6}, A),
        (i('soy'), l['b3']['ini'], {1, 2}, A), (l['b3']['ini'], l['b7']['ini'], {1, 3}, MENOR), (l['b7']['ini'], i('buscar'), {1, 2, 3}, B),
        (i('buscar'), i('supuesto'), {1, 2}, A),
        (i('supuesto'), i('piezas'), {1, 2, 3}, MENOR),
        (i('piezas'), l['e7']['ini'], {2, 3}, A), (l['e7']['ini'], l['e12']['ini'], {1, 2, 3, 4, 7}, A), (l['e12']['ini'], i('comprobar'), {1, 2}, B),
        (i('comprobar'), i('rayar'), {2, 3, 5}, B),
        (i('rayar'), l['g5']['ini'], {1, 2, 5}, A), (l['g5']['ini'], i('foto'), {2, 3, 4, 5}, A),
        (i('foto'), l['h7']['ini'], {1, 3}, MENOR), (l['h7']['ini'], i('pruebas'), {1, 2, 3, 6}, A),
        (i('pruebas'), l['i4']['ini'], {2, 3, 4, 5, 7}, B), (l['i4']['ini'], l['i5']['ini'], {2, 3, 5}, B), (l['i8']['ini'], i('falta'), {1, 2, 3}, A),
        (i('falta'), i('turno'), {1}, MENOR),
        (i('turno'), l['k3']['ini'], {1, 2, 3, 4, 5, 6, 7}, A), (l['k3']['ini'], i('cierre'), {1, 2, 3, 5}, B),
        (i('cierre'), l['l2']['ini'], {1}, A), (l['l3']['fin'] + 0.6, T - 0.4, {1, 2, 6}, A),
    ]
def volumen(e, l, T):
    return [0, l['a6']['fin'], l['a6']['fin'] + 0.3, l['i5']['ini'], l['i5']['ini'] + 1, l['i8']['ini'] - .2, l['i8']['ini'] + 1, T - 2.2, T], [0, 0, 1, 1, 0.0, 0.0, 1, 1, 0]
