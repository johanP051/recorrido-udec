/** Reel vertical. Los textos viven entre x 65–960 y y 270–1250: fuera de los botones y el pie de Instagram. */
import { M, solo, usan, g, W, H, color, lim, mezcla, tramo, lineal, sale, cae, escenas as E, lineas as L, todas, ini, fin, duracion, maqueta, pinta, ruta, orbita, trazo, texto, placa, ancho, negro, carga, img } from './motor.js'
import { estado, linea3d, cota, rotulo, garabato, pose, marcas, areaContada, FOTO, poseFoto, ponFoto, entre, fotoEnEspacio, puntosFoto, caminantes, eco, mapa, cortina } from './comun.js'
const VERSIONES = { gancho: ['v2', 'v4'], quien: ['v1', 'v2', 'v3', 'v4'], raya: ['v2', 'v4'], ojos: ['v3', 'v4'], turno: ['v2', 'v4'] }
export async function precarga(a = 0, b = 0) { const vs = usan(VERSIONES, a, b); solo(vs); await Promise.all([...vs.map(maqueta), carga('foto.jpg'), carga('trazo-cafeteria.png')]) }
const FX = []; const fx = (s, t, v = 1, pan = 0, a = []) => t >= 0 && FX.push({ s, t: +t.toFixed(3), v, pan, a })
export const efectos = () => FX.sort((a, b) => a.t - b.t)
const ROJO = '#ed333b', VERDE = '#5f9a4b', CX = 512
const osmNota = (a = 1) => placa('Plantas: © colaboradores de OpenStreetMap', 65, 274, { px: 25, peso: 400, fondo: color.cal, tinta: color.tinta, alfa: a * .94, pad: .35 })
const titulo = (s, p, o = {}) => placa(s, CX, 350, { px: 104, peso: 800, al: 'center', abre: p, ...o })
const num = (n, s, t, a, b) => { const p = tramo(t, a, a + .35) * (1 - tramo(t, b - .25, b)); if (p > 0) placa(`${n}  ${s}`, 65, 340, { px: s.length > 18 ? 74 : 84, peso: 800, abre: p, filo: color.mostaza }) }

/** Subtítulos quemados: grupos cortos, con la palabra que suena en mostaza. */
const GRUPOS = todas.flatMap((l) => {
  const ws = l.t.split(' '); const T = l.pal.length === ws.length ? l.pal.map((p) => p[1]) : ws.map((_, i) => l.ini + (l.fin - l.ini) * i / ws.length); const r = []; let act = []
  ws.forEach((w, i) => { act.push([w, T[i]]); const largo = act.map((x) => x[0]).join(' ').length; if (largo > 17 || /[.,:?]$/.test(w) && largo > 7 || i === ws.length - 1) { r.push({ v: l.v, p: act, fin: l.fin }); act = [] } })
  return r.map((q, i) => ({ ...q, ini: i ? q.p[0][1] - .04 : l.ini - .06, fin: r[i + 1] ? r[i + 1].p[0][1] - .04 : l.fin + .22 }))
})
function subtitulos(t) {
  const q = GRUPOS.findLast((x) => t >= x.ini && t < x.fin); if (!q || t < fin('r1') + .22) return   // el gancho ya trae esa frase en letra grande
  const px = 74; const filas = []; let f = []
  for (const w of q.p) { if (f.length && ancho([...f, w].map((x) => x[0]).join(' '), px, 800) > 800) { filas.push(f); f = [] } f.push(w) } filas.push(f)
  const an = Math.max(...filas.map((r) => ancho(r.map((x) => x[0]).join(' '), px, 800))) + 56; const al = filas.length * 90 + 26; const y0 = 1240 - al
  g.save(); g.fillStyle = q.v === 'r' ? color.mostaza : color.tinta; g.globalAlpha = .96; g.fillRect(CX - an / 2, y0, an, al); g.globalAlpha = 1
  filas.forEach((r, j) => { let x = CX - ancho(r.map((z) => z[0]).join(' '), px, 800) / 2; r.forEach(([w, tw], i) => { const sig = r[i + 1]?.[1] ?? filas[j + 1]?.[0][1] ?? q.fin; const on = t >= tw - .04 && t < sig - .04; texto(w, x, y0 + 84 + j * 90, { px, peso: 800, tinta: q.v === 'r' ? color.tinta : on ? color.mostaza : color.cal }); x += ancho(w + ' ', px, 800) }) }); g.restore()
}

// Encuadre del gancho; el último cuadro del reel vuelve exactamente a él.
const TERRAZA = { ojo: [-38.9, 1.8, 7.0], mira: [-32.4, 1.35, -1.8], fov: 74 }
const VA = [ini('r2', 'inventó') + .35, ini('r2', 'inventó') + 1.15]
{ fx('error', .02, .8); fx('caja', ini('r1', 'no') - .02, 1); fx('soplo', VA[0], .8, 0, [1, 2600, 300]) }
function gancho(t) {
  const k = lineal(t, 0, E.gancho.fin); const cam = entre(TERRAZA, { ojo: [-38.2, 1.7, 6.0], mira: [-32.1, 1.3, -1.9], fov: 72 }, k); cortina(t, 'v2', 'v4', tramo(t, ...VA), cam)
  const f = 1 - tramo(t, E.gancho.fin - .3, E.gancho.fin); const p = t < ini('r1', 'no') ? 0 : lineal(t, ini('r1', 'no') - .03, ini('r1', 'no') + .12)
  if (p >= 1) garabato(530, 900, 440, 250, tramo(t, ini('r1', 'no') + .05, ini('r1', 'no') + .7) * (1 - tramo(t, VA[0] - .1, VA[0] + .1)), { w: 14 })
  placa('ESTA TERRAZA', CX, 340, { px: 112, peso: 800, al: 'center', alfa: f }); g.save(); g.translate(CX, 590); g.scale(1 + (1 - p) * .5, 1 + (1 - p) * .5); g.translate(-CX, -590); placa('NO EXISTE', CX, 490, { px: 150, peso: 800, al: 'center', alfa: f * Math.max(p, t < .1 ? 0 : p), fondo: ROJO, tinta: '#fff' }); g.restore()
}
{ fx('soplo', E.quien.ini - .1, .6, 0, [1.6, 200, 2000]); fx('sonar', ini('r3', 'sin') - .2, .6); [0, .55, 1.1].forEach((d) => fx('error', ini('r4', 'errores.') - .2 + d, .55)); for (let i = 0; i < 14; i++) fx('tecla', ini('r3', 'conversando') + i * .11, .25, (i % 5) / 3 - .6, [i]) }
function quien(t) {
  const s = E.quien; const er = ini('r4', 'errores.') - .2
  if (t < er) {
    const cam = ruta(t, [[s.ini, [40, 9, 26], [2, 5, -12], 62], [ini('r3', 'conversando'), [44, 34, 34], [-4, 2, -14], 60], [er, [58, 26, -4], [-4, 4, -18], 58]]); const x = tramo(t, ini('r3', 'sin') - .3, ini('r3', 'sin') + 1.1), y = tramo(t, ini('r4') - .4, ini('r4') + .4)
    estado(x > 0 && y < 1 ? { filo: 1, centro: [cam.ojo[0], cam.ojo[2]], color: mezcla((1 - x) * 200 - 5, 3000, y ** 3), aire: Math.max(1 - x, y) } : {}); pinta('v4', t, cam)
    titulo(['Maqueta 3D', 'de una universidad'], tramo(t, ini('r3', 'maqueta') - .1, ini('r3', 'maqueta') + .4) * (1 - tramo(t, ini('r3', 'Me') - .3, ini('r3', 'Me'))), { px: 88, filo: color.mostaza }); placa('Proyecto independiente, no oficial', CX, 610, { px: 38, peso: 400, al: 'center', fondo: color.cal, tinta: color.tinta, abre: tramo(t, ini('r3', 'maqueta') + .2, ini('r3', 'maqueta') + .6) * (1 - tramo(t, ini('r3', 'Me') - .3, ini('r3', 'Me'))) })
    const c = tramo(t, ini('r3', 'conversando') - .1, ini('r3', 'conversando') + .3) * (1 - tramo(t, ini('r3', 'sin') - .3, ini('r3', 'sin'))); if (c > 0) { const M_ = 'Quiero una maqueta 3D de este edificio'; const n = Math.floor(M_.length * lineal(t, ini('r3', 'conversando'), ini('r3', 'sin') - .6)); const v = M_.slice(0, n); placa([`> ${v.slice(0, 18)}`, `   ${v.slice(18)}${n % 2 ? '' : '▌'}`], 95, 360, { px: 72, abre: 1, alfa: c }) }
  } else {
    const i = Math.min(2, Math.floor((t - er) / .62)); const k = (t - er) - i * .62
    if (i === 0) { pinta('v2', t, TERRAZA); garabato(530, 900, 440, 250, sale(k, .05, .4), { w: 14 }) } else if (i === 1) { pinta('v3', t, { ojo: [28, 9, -20], mira: [0, 1, -23], fov: 66 }); garabato(520, 960, 420, 460, sale(k, .05, .4), { w: 14, semilla: 3 }) } else { pinta('v1', t, { ojo: [-36, 5, -47], mira: [-15, 7.6, -30], fov: 62 }); garabato(540, 900, 360, 520, sale(k, .05, .4), { w: 14, semilla: 5 }) }
  }
}
const R = [ini('r5', 'imagen.') - .2, fin('r6') + .5]
{ fx('lapiz', R[0], .9, .1, [R[1] - R[0], 9]); fx('soplo', R[1] + .15, .7, 0, [1.1, 400, 2600]); fx('acierto', R[1] + 1.2, .6); fx('caja', E.raya.ini, .8); fx('caja', E.foto.ini, .8); fx('caja', E.suma.ini, .8); fx('caja', E.ojos.ini, .8) }
function raya(t) {
  const p = pose('cafeteria', { cx: .575, cy: 1, zoom: mezcla(1.12, 1.34, tramo(t, E.raya.ini - 1, R[1] + 1)) }); const m = tramo(t, ini('r7', 'Terraza,') - .1, E.raya.fin); const cam = m > 0 ? entre(p, { ojo: [-41.2, 1.9, 6.2], mira: [-32.6, 1.5, -2.2], fov: 74 }, m) : p
  cortina(t, 'v2', 'v4', tramo(t, R[1] + .15, R[1] + 1.2), cam); marcas('cafeteria', lineal(t, ...R), p.mapa, 1 - m * 4); num(1, 'Raya la imagen', t, E.raya.ini, E.raya.fin)
}
const S = 1.5, X0 = 22
{ fx('tecla', E.foto.ini + .05, .9); fx('sonar', ini('r9', 'dónde'), .7); fx('soplo', ini('r10') + .1, .7, 0, [2.6, 200, 2400]); fx('nota', ini('r11', 'altura'), .6, 0, [69]); fx('acierto', fin('r11') - .3, .5) }
let PF
function foto(t) {
  const m = M('v4'); const T = m.campus.TOWER.center
  if (!PF) { const { cuello, esquinas, cam } = puntosFoto(m); m.camara(cam); PF = cuello }
  const esp = ini('r9') - .25, vu = ini('r10') - .25
  if (t < esp) { g.fillStyle = color.negro; g.fillRect(0, 0, W, H); const e = mezcla(1.62, S, tramo(t, E.foto.ini, esp)); ponFoto(e, X0 - (e - S) * 345, -(e - S) * 640); negro(1 - tramo(t, E.foto.ini, E.foto.ini + .15), '#fff') }
  else if (t < vu) {
    const cam = ruta(t, [[esp, [-47.5, 6.0, -19.6], [-30, 7, -24.5], 74], [vu, [-52, 9.5, -22], [-31, 6.4, -23.5], 74]]); estado({ filo: 1, color: -9, onda: 1e5, aire: 0, cielo: false }); pinta('v4', t, cam); fotoEnEspacio(m, {})
    const k = tramo(t, ini('r9') - .1, ini('r9', 'dónde') + .5); PF.forEach((q) => { linea3d(m, [q, mezcla(q, FOTO.ojo, k)].map(([x, y, z]) => ({ x, y, z })), { c: color.mostaza, w: 6 }); const r = m.proyecta(...q); g.fillStyle = color.mostaza; g.beginPath(); g.arc(r.x, r.y, 13, 0, 7); g.fill() }); const r = m.proyecta(...FOTO.ojo), o = lineal(t, ini('r9', 'dónde') + .4, ini('r9', 'dónde') + 1.3); if (k >= 1) { g.fillStyle = color.cal; g.beginPath(); g.arc(r.x, r.y, 18, 0, 7); g.fill(); g.strokeStyle = color.mostaza; g.lineWidth = 8 * (1 - o); g.beginPath(); g.arc(r.x, r.y, 18 + 170 * o, 0, 7); g.stroke() }
  } else {
    const va = tramo(t, ini('r10', 'maqueta') - .6, fin('r10') + 1.2); estado(); pinta('v4', t, poseFoto(S, X0, 0)); ponFoto(S, X0, 0, { corte: 1 - va }); if (va < 1) { if (va === 0) { g.fillStyle = color.negro; g.fillRect(0, 0, X0, H); g.fillRect(X0 + 1035, 0, W, H) } else { g.fillStyle = color.mostaza; g.fillRect(X0 + 1035 * (1 - va) - 5, 0, 10, H) } }
    const c = tramo(t, ini('r11') + .1, ini('r11', 'altura') + .4); if (c > 0) { const d = Math.hypot(T.x + 42.4, T.z + 17.5); const [nx, nz] = [(T.z + 17.5) / d, -(T.x + 42.4) / d]; cota(m, [T.x + nx * 6.2, 0, T.z + nz * 6.2], [T.x + nx * 6.2, 13.9, T.z + nz * 6.2], null, { p: c, w: 10 }); placa(['13,9 m', '± 0,5 m'], 650, 345, { px: 76, peso: 800, abre: tramo(t, ini('r11', 'altura') - .1, ini('r11', 'altura') + .4) }) }
  }
  num(2, 'Mide con una foto', t, E.foto.ini, ini('r11') + .1)
}
{ fx('soplo', E.suma.ini + .3, .6, 0, [1.8, 200, 1400]); for (let i = 0; i < 24; i++) fx('nota', ini('r13', 'Mis') + i * .08, .2, -.5 + i * .04, [57 + [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 10)]); fx('acierto', fin('r13') + .1, .7); fx('caja', ini('r13', '6011') - .05, .8) }
const mil = (n) => String(Math.round(n)).replace(/(\d)(\d{3})$/, '$1 $2')
function suma(t) {
  const s = E.suma; const a = tramo(t, s.ini + .3, ini('r13') + .4), cu = lineal(t, ini('r13', 'Mis') - .1, ini('r13', '6045.') + .1); const cam = orbita([-2, 9.5, -16], mezcla(.55, 1.25, lineal(t, s.ini, s.fin)), .5, 96, 62)
  estado({ edificios: false, torre: false, plantas: 0, escena: false, hierba: false, cielo: false, barrio: false, cerros: false, suelo: -9, sol: .75, pisos: { v: 'v4', abre: a, cuenta: cu } }); const m = pinta('v4', t, cam); mapa(m, { alfa: .5, calles: 0, vecinos: 0 }); const f = 1 - tramo(t, s.ini + .15, s.ini + .7); if (f > 0) { estado(); pinta('v4', t, cam, { alfa: f }) }
  num(3, 'Busca un dato oficial', t, s.ini, ini('r13', '6011') - .1); placa('Oficial: 6 011 m²', CX, 330, { px: 92, peso: 800, al: 'center', abre: tramo(t, ini('r13', '6011') - .1, ini('r13', '6011') + .3), fondo: color.mostaza, tinta: color.tinta })
  if (cu > 0) placa(`Mis pisos: ${mil(areaContada('v4', cu))} m²`, CX, 500, { px: 84, peso: 800, al: 'center', fondo: cu >= 1 ? VERDE : color.tinta, tinta: '#fff' })
}
{ for (let k = 0; k < 2; k++) fx('paso', ini('r15') - .75 + k * .45, .9, k ? .15 : -.15, ['concreto', k]); fx('error', fin('r15') + .1, .5); fx('sonar', ini('r16', 'Ahora') - .1, .7); fx('acierto', fin('r17') - .1, .6) }
function ojos(t) {
  const c = M('v3').campus, caf = c.PLACES.find((p) => p.id === 'cafeteria'), zz = c.PLACES.find((p) => p.id === 'zigzag'); const o = caf.arrival, q = c.nearestPoint(caf, o), z = c.nearestPoint(zz, o); const cam = { ojo: [o.x - 1.4 + .8 * lineal(t, ini('r16'), E.ojos.fin), 2.0, o.z + 5.4 - 1.6 * tramo(t, ini('r16', 'Ahora'), E.ojos.fin)], mira: [q.x - .6, 2.2, q.z], fov: 76 }
  const ve = tramo(t, ini('r16') - .05, ini('r16') + .7), ah = ini('r16', 'Ahora') - .1
  if (t < ini('r16') - .05) { g.fillStyle = color.negro; g.fillRect(0, 0, W, H); const x = 1 - tramo(t, E.ojos.ini, E.ojos.ini + .1); negro(x, '#fff'); if (t > ini('r15') - .1) eco(0, 830, t, ini('r15') + .1, -1); placa('Ir a: Cafetería', CX, 560, { px: 92, peso: 800, al: 'center', abre: tramo(t, fin('r14') + .1, fin('r14') + .5), fondo: color.mostaza, tinta: color.tinta }) }
  else if (t < ah) { const m = pinta('v3', t, cam); rotulo(m, [q.x, 1.9, q.z], 'Pediste esto', { p: lineal(t, ini('r16', 'Pediste'), ini('r16', 'Pediste') + .5), px: 62, sube: 190, fondo: color.cal, tinta: color.tinta, dx: 160 }); rotulo(m, [z.x, 1.4, z.z], 'Anuncié esto', { p: lineal(t, ini('r16', 'anuncié') - .1, ini('r16', 'anuncié') + .4), px: 62, sube: 420, fondo: ROJO, tinta: '#fff', dx: -60 }); negro(1 - ve) }
  else { const k = sale(t, ah, ah + 2.2); estado({ centro: [cam.ojo[0], cam.ojo[2]], filo: k < 1 ? 1 : 0, color: k < 1 ? k * 90 + (k ** 6) * 3000 : 1e5, aire: tramo(k, .4, 1) }); pinta('v4', t, cam); placa('Ahora hay una prueba', CX, 345, { px: 76, peso: 800, al: 'center', abre: tramo(t, ini('r16', 'prueba') - .1, ini('r16', 'prueba') + .3), fondo: VERDE, tinta: '#fff' }) }
  num(4, 'Cierra los ojos', t, E.ojos.ini, ini('r16') - .05)
}
const VUELVE = ini('r19') - .15
{ fx('lapiz', ini('r19', 'raya') - .1, .9, 0, [1.3, 4]); for (let i = 0; i < 12; i++) fx('caja', ini('r18', 'pide') - .1 + i * .13, .55, -.4 + (i % 5) * .2, [i, 1 + (i % 4) * .13]); fx('soplo', VUELVE - .1, .5, 0, [.8, 300, 2000]) }
function turno(t) {
  const s = E.turno; const m = M('v4')
  if (t < VUELVE) {
    const pi = ini('r18', 'pide') - .1; const cam = ruta(t, [[s.ini, [-12, 330, -8], [-12, 0, -8.01], 40], [ini('r18', 'OpenStreetMap,'), [-12, 250, -8], [-12, 0, -8.01], 40], [VUELVE, [34, 62, 62], [-6, 6, -14], 50]]); const arm = t >= pi - .3
    if (arm) { estado({ edificios: false, torre: false, plantas: 0, escena: false, hierba: false, cielo: false, barrio: false, cerros: false, suelo: -9, sol: .6, cajas: { p: Array.from({ length: 12 }, (_, j) => lineal(t, pi - .3 + j * .13, pi + .2 + j * .13)) } }); pinta('v4', t, cam) } else { m.camara(cam); g.fillStyle = color.negro; g.fillRect(0, 0, W, H) }
    const e = tramo(t, ini('r18', 'busca') - .2, ini('r18', 'OpenStreetMap,') + .3); mapa(m, { lote: e, casas: e, calles: tramo(t, s.ini, ini('r18', 'busca')), vecinos: tramo(t, s.ini, ini('r18', 'busca')), w: 1.3 }); titulo('Ahora tú', tramo(t, s.ini, s.ini + .4) * (1 - tramo(t, pi - .5, pi - .2)), { px: 150, filo: color.mostaza }); titulo('Cajas a escala', tramo(t, pi - .1, pi + .3), { filo: color.mostaza })
  } else {
    // Vuelve a la terraza inventada: se tacha, y el último cuadro empata con el primero.
    pinta('v2', t, TERRAZA); const b = 1 - tramo(t, duracion - .45, duracion - .1); g.save(); g.globalAlpha = b; garabato(530, 900, 440, 250, tramo(t, ini('r19', 'raya') - .1, ini('r19', 'raya') + 1.1), { w: 16, semilla: 1 }); g.restore()
    const p = tramo(t, duracion - .4, duracion - .05); placa('ESTA TERRAZA', CX, 340, { px: 112, peso: 800, al: 'center', alfa: p })
  }
}
const PARTES = [['gancho', gancho], ['quien', quien], ['raya', raya], ['foto', foto], ['suma', suma], ['ojos', ojos], ['turno', turno]]
export function cuadro(t) { let n = 'gancho'; for (const [k] of PARTES) if (t >= E[k].ini) n = k; PARTES.find(([k]) => k === n)[1](t); osmNota(); subtitulos(t) }

/** Portada: todo cabe en el recorte central de la cuadrícula del perfil. */
export function portada() {
  pinta('v2', 20, TERRAZA); garabato(530, 930, 440, 260, 1, { w: 20 }); placa('ESTA TERRAZA', CX, 340, { px: 122, peso: 800, al: 'center' }); placa('NO EXISTE', CX, 500, { px: 162, peso: 800, al: 'center', fondo: ROJO, tinta: '#fff' }); placa(['Así se corrige una', 'maqueta hecha con IA'], CX, 1250, { px: 76, peso: 800, al: 'center', filo: color.mostaza })
}
