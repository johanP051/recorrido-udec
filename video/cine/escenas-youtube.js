import { M, solo, usan, g, W, H, FPS, color, lim, mezcla, tramo, lineal, sale, cae, escenas as E, lineas as L, todas, ini, fin, duracion, maqueta, pinta, ruta, orbita, trazo, texto, placa, ancho, negro, carga, img } from './motor.js'
import { estado, suelo, linea3d, relleno3d, cota, rotulo, garabato, pose, marcas, aviso, atribucion, areaContada, datosPisos, MARCAS, FOTO, poseFoto, ponFoto, entre, fotoEnEspacio, camarita, puntosFoto, caminantes, DIST, eco, mapa, muros, cortina, PROPIOS, PUNTOS, via } from './comun.js'

const VERSIONES = { soy: ['v1', 'v2', 'v3', 'v4'], comprobar: ['v1', 'v2', 'v4'], rayar: ['v2', 'v3', 'v4'], pruebas: ['v3', 'v4'], turno: ['v2', 'v4'] }
export async function precarga(a = 0, b = 0) {
  const vs = usan(VERSIONES, a, b); solo(vs)
  await Promise.all([...vs.map(maqueta), carga('foto.jpg'), ...['cafeteria', 'pasillo', 'biblioteca'].map((n) => carga(`trazo-${n}.png`))])
}
const ABRE = fin('a6') + 0.25
const FX = []   // efectos de sonido: los escribe cada escena, para que suenen donde pasan
const fx = (s, t, v = 1, pan = 0, a = []) => FX.push({ s, t: +t.toFixed(3), v, pan, a })
export const efectos = () => FX.sort((a, b) => a.t - b.t)

/** Número de paso, como placa de señalización en una esquina, y siete marcas de avance. */
function paso(n, nombre, t, t0, t1) {
  const p = tramo(t, t0, t0 + 0.6) * (1 - tramo(t, t1 - 0.5, t1)); if (p <= 0) return
  const c = placa(`${n}  ${nombre}`, 64, 56, { px: 40, abre: p, filo: color.mostaza })
  g.save(); g.globalAlpha = p; g.fillStyle = color.tinta; g.fillRect(64, 56 + (c?.h ?? 80), 222, 27); g.restore()
  for (let i = 0; i < 7; i++) { g.save(); g.globalAlpha = p; g.fillStyle = i < n ? color.mostaza : '#ffffff55'; g.fillRect(74 + i * 30, 56 + (c?.h ?? 80) + 8, 22, 8); g.restore() }
}
const dato = (t, a, b) => { const p = tramo(t, a, a + 0.5) * (1 - tramo(t, b - 0.4, b)); if (p > 0) placa('6 011 m²', W - 64, 56, { px: 44, al: 'right', fondo: color.mostaza, tinta: color.tinta, abre: p }) }

// ===== 0. A oscuras =====
const OJO = [46, 1.65, 2]
{ // Pasos sobre ladrillo antes de la primera palabra.
  for (let k = 0; k < 4; k++) fx('paso', 0.45 + k * 0.52, 0.9, k % 2 ? 0.16 : -0.16, ['ladrillo', k])
  fx('sonar', ABRE, 1.0); fx('soplo', ABRE + 2.2, 0.5, 0, [3.2, 180, 1500])
}
function oscuro(t) {
  const avance = tramo(t, ABRE, ABRE + 2.6)
  const cam = ruta(t, [
    [ABRE, OJO, [20, 2.4, -6], 62], [ABRE + 2.4, [44.6, 1.75, 1.4], [18, 3, -7], 62], [ABRE + 5.4, [58, 17, 12], [0, 3, -12], 52],
    [E.soy.ini + 3.4, [62, 34, 30], [-9, 1, -11], 46]])
  if (t < ABRE) {
    const m = M('v4'); m.camara(cam)
    eco(W / 2, 560, t, ini('a2', 'Bloque'), 0); eco(0, 540, t, ini('a3', 'Portería'), -1); eco(W, 540, t, ini('a4', 'Parqueadero'), 1)
  } else {
    const o = sale(t, ABRE, ABRE + 3.3) * 135; const c = tramo(t, ABRE + 2.0, ABRE + 4.9) * 190 + tramo(t, ABRE + 3.5, ABRE + 5.2) ** 4 * 5000
    estado({ onda: o, color: c > 0.5 ? c : -9, filo: 1 - tramo(t, ABRE + 4.4, ABRE + 5.4), centro: [46, 2], aire: tramo(c, 260, 2600) })
    pinta('v4', t, cam)
  }
  for (const id of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']) {
    const l = L[id]; const sig = { a1: 'a2', a2: 'a3', a3: 'a4', a4: 'a5', a5: 'a6' }[id]; const hasta = sig ? L[sig].ini - 0.1 : l.fin + 0.5
    if (t >= l.ini - 0.05 && t < hasta) aviso(l.t, tramo(t, l.ini - 0.05, l.ini + 0.2) * (1 - tramo(t, hasta - 0.15, hasta)), { y: 600 + 300 * 1 })
  }
}

// ===== Presentación =====
{
  fx('error', ini('b4') - 0.05, 0.6); fx('error', ini('b5') - 0.05, 0.6); fx('error', ini('b6') - 0.05, 0.6)
  fx('tecla', ini('b2', 'busca'), .5); fx('tecla', ini('b2', 'escribe'), .5); fx('acierto', ini('b2', 'prueba.'), .3)
  for (let k = 0; k < 4; k++) fx('soplo', ini('b7') + 0.6 + k * 1.15, 0.35, 0, [0.7, 500, 2600, k + 2])
}
const CODIGO = [
  "id: 'bloque-b', floorHeight: 3.1, wall: 'ladrillo',", 'volumes: [', "  { u: [-29.7, 0], v: [-4.8, 8.4], floors: 4, roof: 'curvo' },", "  { u: [0, 31.4], v: [0, 14.4], floors: 4, roof: 'curvo' },",
  "  { u: [-4.7, 0], v: [8.4, 14.4], floors: 4, roof: 'plano' },", "  { u: [6, 31.4], v: [14.4, 22.8], floors: 1, height: 4 },", ']']
const AEREA = [62, 34, 30]
function soy(t) {
  const s = E.soy
  if (t < ini('b3') - 0.15) {
    const [q, e, p] = [ini('b2', 'busca'), ini('b2', 'escribe'), ini('b2', 'prueba.')]
    const cam = ruta(t, [[ABRE + 5.4, [58, 17, 12], [0, 3, -12], 52], [s.ini + 3.4, AEREA, [-9, 1, -11], 46], [ini('b2') - 0.2, [44, 15, 4], [-8, 4, -18], 50],
      [ini('b2') + 3.5, [25, 3.4, -6.4], [-12, 5, -23], 58], [q + 1.2, [9, 2.4, -12.7], [-15, 6.2, -28], 60], [ini('b3'), [-2.5, 2.2, -17.2], [-16, 7.4, -30.5], 62]])
    // «Busca»: contornos. «Escribe»: el código real. «Prueba»: vuelve el color.
    const on = tramo(t, q - 0.1, q + 0.7), off = tramo(t, p - 0.2, p + 0.8)
    estado({ centro: [cam.ojo[0], cam.ojo[2]], color: on > 0 && off < 1 ? mezcla(0, 90, off) + (1 - on) * 90 : 1e5, onda: 1e5, filo: on * (1 - off) })
    pinta('v4', t, cam)
    const a = tramo(t, s.ini + 0.5, s.ini + 1.2) * (1 - tramo(t, s.ini + 6.2, s.ini + 6.7))
    if (a > 0) { placa(['La maqueta que', 'cuenta sus errores'], 96, 690, { px: 92, peso: 800, abre: a, filo: color.mostaza }); placa('Proyecto independiente, no oficial', 96, 976, { px: 34, peso: 400, abre: a, fondo: color.cal, tinta: color.tinta }) }
    const cod = tramo(t, e - 0.1, e + 0.2) * (1 - tramo(t, p + 0.1, p + 0.6))
    if (cod > 0) {
      const total = CODIGO.join('\n').length; let quedan = total * lineal(t, e - 0.05, p - 0.1)
      g.save(); g.globalAlpha = cod; g.fillStyle = '#0b0907dd'; g.fillRect(96, 330, 1290, 440); g.fillStyle = color.mostaza; g.fillRect(96, 330, 1290, 7)
      g.font = '33px "DejaVu Sans Mono", monospace'; g.fillStyle = color.cal
      CODIGO.forEach((f, i) => { g.fillText(f.slice(0, Math.max(0, Math.floor(quedan))), 130, 396 + i * 54); quedan -= f.length + 1 }); g.restore()
    }
    const ver = tramo(t, p, p + 0.35) * (1 - tramo(t, ini('b3') - 0.5, ini('b3') - 0.15)); if (ver > 0) placa('19 de 19 pruebas en verde', 96, 640, { px: 56, abre: ver, filo: '#5f9a4b' })
    for (const [w, x, k] of [['Busca', q, e], ['Escribe', e, p], ['Prueba', p, ini('b3') - 0.2]]) if (t >= x - 0.05 && t < k) placa(w, 96, 130, { px: 110, peso: 800, abre: tramo(t, x - 0.05, x + 0.2), filo: color.mostaza })
    atribucion(tramo(t, s.ini, s.ini + 1)); return
  }
  if (t < ini('b4') - 0.1) { const a = mezcla(1.25, 1.05, lineal(t, ini('b3'), ini('b4'))); pinta('v1', t, orbita([-10, 2, -12], a, 0.5, 118, 42)); placa('Primera versión', 96, 900, { px: 52, abre: tramo(t, ini('b3'), ini('b3') + 0.5), filo: color.ladrillo }) }
  else if (t < ini('b5') - 0.1) { const k = lineal(t, ini('b4') - 0.1, ini('b5')); pinta('v2', t, { ojo: [mezcla(-37.6, -36.8, k), 1.9, mezcla(8.6, 7.6, k)], mira: [-32.4, 1.7, -1.6], fov: 56 }); garabato(960, 620, 760, 330, sale(t, ini('b4', 'nadie') - 0.1, ini('b4', 'nadie') + 0.7)) }
  else if (t < ini('b6') - 0.1) { const k = lineal(t, ini('b5') - 0.1, ini('b6')); pinta('v3', t, { ojo: [mezcla(30, 27, k), 9, -20], mira: [0, 0, -23], fov: 50 }); garabato(1010, 640, 480, 330, sale(t, ini('b5', 'equivocado.') - 0.5, ini('b5', 'equivocado.') + 0.3), { semilla: 3 }) }
  else if (t < ini('b7') - 0.1) { const k = lineal(t, ini('b6') - 0.1, ini('b7')); pinta('v1', t, { ojo: [mezcla(-36, -34.5, k), 5, -47], mira: [-15, 7.6, -30], fov: 48 }); garabato(960, 500, 330, 440, sale(t, ini('b6', 'alturas') - 0.2, ini('b6', 'alturas') + 0.6), { semilla: 5 }) }
  else {
    // La misma cámara recorre las cuatro versiones guardadas.
    const t0 = ini('b7') - 0.1; const cada = 1.15; const cam = orbita([-12, 3, -12], mezcla(1.0, 1.42, lineal(t, t0, s.fin)), 0.47, mezcla(104, 92, lineal(t, t0, s.fin)), 42)
    const i = Math.min(3, Math.floor((t - t0) / cada)); const f = lineal((t - t0) - i * cada, 0, 0.35)
    if (i === 3) estado()
    if (i > 0 && f < 1) { pinta(`v${i}`, t, cam); if (i === 3) estado(); const x = W * tramo(f, 0, 1); g.save(); g.beginPath(); g.rect(0, 0, x, H); g.clip(); pinta(`v${i + 1}`, t, cam); g.restore(); g.fillStyle = color.mostaza; g.fillRect(x - 5, 0, 10, H) }
    else pinta(`v${i + 1}`, t, cam)
    for (let k = 0; k < 4; k++) placa(String(k + 1), 96 + k * 100, 900, { px: 64, peso: 800, fondo: k <= i ? color.mostaza : color.tinta, tinta: k <= i ? color.tinta : color.cal })
    negro(tramo(t, s.fin - 0.45, s.fin))
  }
  atribucion()
}

// ===== 1. Buscar =====
{
  fx('nota', ini('c3'), .5, -.2, [62]); fx('nota', ini('c5'), .5, .2, [71]); fx('nota', ini('c6'), .5, .3, [74])
  for (let i = 0; i < 4; i++) fx('nota', ini('c4') + i * 0.22, .42, -.3 + i * .2, [66 + [0, 3, 5, 8][i]])
  for (let i = 0; i < 26; i++) fx('tecla', ini('c1') + 0.4 + i * 0.23, .16, (i % 5) / 3 - .6, [i])
  fx('caja', ini('c8', 'dato:') - 0.02, .7)
}
const ALTO_MAPA = [[-14, 235, -10], [-14, 0, -10.01], 45]
function buscar(t) {
  const m = M('v4'); const s = E.buscar
  const cam = ruta(t, [[s.ini, [-14, 520, -10], [-14, 0, -10.01], 45], [ini('c3') - 0.2, ...ALTO_MAPA], [ini('c6'), [-14, 300, -6], [-14, 0, -6.01], 45], [ini('c7') + 0.3, [-14, 300, -6], [-14, 0, -6.01], 45],
    [ini('c7') + 2.6, [-6, 92, -4], [-6, 0, -4.01], 45], [ini('c8') + 0.2, [-6, 90, -4], [-6, 0, -4.01], 45], [ini('c8') + 2.6, [-10, 150, 40], [-10, 0, -10], 45], [s.fin, [-16, 60, 62], [-12, 3, -12], 45]])
  m.camara(cam); g.fillStyle = color.negro; g.fillRect(0, 0, W, H)
  const cerca = tramo(t, ini('c7') + 0.8, ini('c7') + 2.4) * (1 - tramo(t, ini('c8') + 0.4, ini('c8') + 1.6))
  // Cada punto de OpenStreetMap, como una luz.
  const nacen = lineal(t, ini('c1') + 0.15, ini('c2') + 3.4) ** 1.5; const n = Math.floor(PUNTOS.length * nacen)
  const alfa = 1 - 0.75 * tramo(t, ini('c5'), ini('c6'))
  g.save(); for (let i = 0; i < n; i++) { const q = m.proyecta(PUNTOS[i][0], 0, PUNTOS[i][1]); const nuevo = 1 - lim((n - i) / 60); g.globalAlpha = alfa * (0.55 + 0.45 * nuevo); g.fillStyle = nuevo > 0 ? color.mostaza : color.cal; const r = 2.6 + nuevo * 5; g.fillRect(q.x - r, q.y - r, r * 2, r * 2) } g.restore()
  mapa(m, { lote: tramo(t, ini('c3') - 0.1, ini('c3') + 1.0), casas: lineal(t, ini('c4') - 0.05, ini('c4') + 1.0), calles: tramo(t, ini('c5') - 0.1, ini('c5') + 1.1), vecinos: tramo(t, ini('c6') - 0.1, ini('c6') + 1.0), lleno: tramo(t, ini('c4') + 0.8, ini('c4') + 1.6) })
  if (cerca > 0) {
    const b = via(PROPIOS[0]).slice(0, -1); g.save(); g.globalAlpha = cerca
    b.forEach(([x, z], i) => { const q = m.proyecta(x, 0, z); g.fillStyle = color.mostaza; g.fillRect(q.x - 9, q.y - 9, 18, 18); const der = x > -7; if (i % 2 === 0) placa(`${String(x).replace('.', ',')} · ${String(z).replace('.', ',')}`, q.x + (der ? 22 : -22), q.y - 24, { px: 28, peso: 400, al: der ? 'left' : 'right' }) })
    const [q0, q1] = [m.proyecta(-26, 0, 17), m.proyecta(-16, 0, 17)]; trazo([[q0.x, q0.y], [q1.x, q1.y]], { c: color.mostaza, w: 8 }); texto('10 metros', q0.x, q0.y + 50, { px: 38 }); g.restore()
  }
  const c2 = tramo(t, ini('c2') + 0.1, ini('c2') + 0.7) * (1 - tramo(t, ini('c7'), ini('c7') + 0.5)); placa('© colaboradores de OpenStreetMap', 64, 930, { px: 46, abre: c2, fondo: color.cal, tinta: color.tinta })
  const doc = tramo(t, ini('c8') + 0.3, ini('c8') + 1.0) * (1 - tramo(t, s.fin - 0.7, s.fin - 0.1))
  if (doc > 0) {
    // Un documento dibujado: sin copiar ninguna página real.
    const x = 1240, y = 200 + (1 - doc) * 900; g.save(); g.fillStyle = color.cal; g.fillRect(x, y, 540, 700); g.fillStyle = color.ladrillo; g.fillRect(x, y, 540, 16); texto('Documento público', x + 44, y + 92, { px: 42, tinta: color.tinta, peso: 800 })
    g.fillStyle = color.linea; for (let i = 0; i < 10; i++) if (i < 4 || i > 6) g.fillRect(x + 44, y + 138 + i * 50, [430, 452, 390, 410, 0, 0, 0, 440, 400, 300][i], 14)
    texto('Área construida', x + 44, y + 368, { px: 36, peso: 400, tinta: color.tinta }); const p = tramo(t, ini('c8', 'metros') - 0.1, ini('c8', 'metros') + 0.4)
    if (p > 0) { g.fillStyle = color.mostaza; g.fillRect(x + 34, y + 388, 420 * p, 92) } texto('6 011 m²', x + 44, y + 460, { px: 80, peso: 800, tinta: color.tinta, alfa: 0.25 + 0.75 * p }); g.restore()
  }
  paso(1, 'Busca antes de dibujar', t, ini('c1') - 0.1, s.fin); dato(t, ini('c8', 'dato:') - 0.05, s.fin + 9)
}

// ===== 2. Medido y supuesto =====
{ fx('cuerda', ini('d2', 'alta') + .1, .5, .2, [57]); for (let i = 0; i < 4; i++) fx('nota', ini('d3', 'pisos') + .25 + i * .22, .32, 0, [62 + [0, 4, 7, 12][i]]); fx('error', ini('d6', 'Inventados.') - .05, .5); fx('lapiz', ini('d6', 'Inventados.') - .1, .5, 0, [0.9, 4]) }
function supuesto(t) {
  const s = E.supuesto; const real = tramo(t, ini('d5') - 0.9, ini('d5') + 0.4)
  const cam = ruta(t, [[s.ini, [-16, 60, 62], [-12, 3, -12], 45], [ini('d3') - 0.4, [30, 24, 40], [2, 5, -10], 42], [ini('d4'), [44, 13, 14], [4, 6, -28], 40], [ini('d5') + 0.4, [48, 24, 24], [-2, 4, -18], 44],
    [ini('d6') - 0.4, [34, 20, 6], [-4, 6, -24], 46], [ini('d6') + 1.5, [30, 22, 0], [-60, 24, -44], 42], [s.fin, [28, 23, -2], [-60, 25, -46], 40]])
  const m = M('v4')
  if (real > 0) { estado({ color: real < 1 ? real * 230 + (real > 0.8 ? 5e3 : 0) : 1e5, centro: [cam.ojo[0], cam.ojo[2]], onda: 1e5, aire: tramo(real, 0.75, 1), filo: real < 1 ? 1 : 0 }); pinta('v4', t, cam) } else { m.camara(cam); g.fillStyle = color.negro; g.fillRect(0, 0, W, H) }
  if (real < 1) {
    mapa(m, { alfa: 1 - real, lleno: 1 }); const sube = tramo(t, ini('d2', 'alta') - 0.3, ini('d2', 'alta') + 0.5); const duda = 1 - tramo(t, ini('d3') - 0.2, ini('d3') + 0.6)
    const h = sube * (mezcla(12.4, 8 + 6 * Math.sin((t - ini('d2', 'alta')) * 3.4), duda)); muros(m, h, sube * (1 - real))
    const interroga = sube * duda; if (interroga > 0.02) { const q = m.proyecta(9, h + 4, -30); texto('?', q.x, q.y, { px: 190, peso: 800, tinta: color.mostaza, al: 'center', alfa: interroga }) }
    // Los pisos, uno por uno, sobre el Bloque A.
    const c = m.campus, A = c.BUILDINGS[1]; const cara = (y) => [0, 29.5].map((u) => { const r = c.toWorld(A.frame, u, 0); return { x: r.x, y, z: r.z } })
    for (let i = 0; i < 4; i++) { const p = tramo(t, ini('d3', 'pisos') + 0.25 + i * 0.22, ini('d3', 'pisos') + 0.55 + i * 0.22) * (1 - real); if (p > 0) { linea3d(m, cara((i + 1) * 3.1), { c: color.cal, w: 7, hasta: p }); const r = c.toWorld(A.frame, 27, 0); const q = m.proyecta(r.x, i * 3.1 + 1, r.z); texto(String(i + 1), q.x, q.y, { px: 44, peso: 800, alfa: p, al: 'center' }) } }
    const r = c.toWorld(A.frame, 29.5, 0); cota(m, [r.x + 1.6, 0, r.z], [r.x + 1.6, 3.1, r.z], ['3,10 m', 'supuesto'], { p: tramo(t, ini('d3', 'tres') - 0.1, ini('d3', 'tres') + 0.5) * (1 - real), punteado: [12, 9], px: 48 })
    const ley = tramo(t, ini('d4') - 0.1, ini('d4') + 0.4) * (1 - real); if (ley > 0) { g.save(); g.globalAlpha = ley; g.fillStyle = color.tinta; g.fillRect(64, 800, 620, 190); trazo([[100, 850], [220, 850]], { w: 8 }); texto('Medido', 250, 866, { px: 48 }); trazo([[100, 940], [220, 940]], { w: 8, c: color.mostaza, punteado: [18, 14] }); texto('Supuesto', 250, 956, { px: 48, tinta: color.mostaza }); g.restore() }
  }
  if (real >= 1) {
    const f = 1 - tramo(t, ini('d6') - 0.3, ini('d6') + 0.1)
    if (f > 0) { placa('fuentes.md', 64, 880, { px: 60, peso: 800, abre: tramo(t, ini('d5', 'archivo') - .1, ini('d5', 'archivo') + .5) * f, filo: color.mostaza })
      rotulo(m, [23.5, 0.1, -5.5], 'Plantas: del mapa', { p: lineal(t, ini('d5', 'plantas:') - .1, ini('d5', 'plantas:') + .6) * f, px: 46, sube: 120, fondo: color.cal, tinta: color.tinta }); rotulo(m, [17, 9, -31], 'Ventanas: aproximadas', { p: lineal(t, ini('d5', 'ventanas:') - .1, ini('d5', 'ventanas:') + .6) * f, px: 46, sube: 90, dx: 60, fondo: color.mostaza, tinta: color.tinta }) }
    const inv = tramo(t, ini('d6', 'Inventados.') - .1, ini('d6', 'Inventados.') + .8); garabato(960, 505, 900, 92, inv, { w: 11 }); placa('INVENTADOS', 960, 650, { px: 110, peso: 800, al: 'center', fondo: '#ed333b', tinta: '#fff', abre: tramo(t, ini('d6', 'Inventados.') + .1, ini('d6', 'Inventados.') + .5) })
    atribucion()
  }
  paso(2, 'Separa lo medido de lo supuesto', t, ini('d1') - 0.1, s.fin); dato(t, 0, s.fin + 9)
}

// ===== 3. Piezas =====
const LLEGA = (() => {
  const [u, d, tr, c] = ['Una.', 'Dos.', 'Tres.', 'Cuatro.'].map((w) => ini('e3', w)); const o = ini('e5') + 0.05
  return [u, d, tr, c, ...Array.from({ length: 7 }, (_, i) => o + i * 0.17), ini('e5', 'cilindro.') - 0.25]
})()
{
  LLEGA.forEach((x, i) => fx('caja', x + 0.0, i < 4 ? 1 : .6, -.4 + (i % 5) * .2, [i, 1 + (i % 4) * .13])); fx('soplo', ini('e4', 'gira') - .3, .5, 0, [1.4, 250, 1300])
  fx('soplo', ini('e7') - .1, .4); for (let i = 0; i < 6; i++) fx('caja', ini('e7') + .45 + i * .1, .4, 0, [i, 1.6]); for (let i = 0; i < 16; i++) fx('tecla', ini('e8') + i * .075, .4, -.7 + i * .09, [i])
  fx('soplo', ini('e9') - .1, .7, 0, [1.7, 200, 2600]); fx('sonar', ini('e10') - .05, .45); fx('soplo', ini('e11'), .5, 0, [2.2, 500, 3800])
}
function piezas(t) {
  const s = E.piezas; const gira = tramo(t, ini('e4', 'gira') - 0.3, ini('e4', 'gira') + 1.2); const muro = t > ini('e7') - 0.05
  const cam = ruta(t, [[s.ini, [-20, 44, 52], [-8, 2, -4], 42], [ini('e4') - 0.3, [22, 34, 44], [-7, 3, -2], 42], [ini('e4') + 2.2, [2, 58, 34], [-7, 2, -2], 42], [ini('e5'), [30, 40, 44], [-6, 3, -14], 42], [ini('e7'), [50, 30, 34], [-4, 4, -18], 42],
    [ini('e9'), [58, 24, 14], [-4, 5, -18], 42], [ini('e10') + .4, [58, 20, 0], [-4, 6, -20], 44], [ini('e11') + 1.6, [47, 12, 5], [0, 5, -18], 50], [ini('e12') + 1, [36, 5, -1], [-2, 5, -17], 54], [s.fin, [24, 3, -6.6], [-10, 5, -20], 56]])
  const lad = tramo(t, ini('e9') - .1, ini('e9') + 1.6), sol = tramo(t, ini('e10') - .1, ini('e10') + 1.6), arb = tramo(t, ini('e11') - .05, ini('e11') + 1.9)
  const m = estado({ cielo: sol > 0, aire: 1, barrio: sol > 0, cerros: sol > 0, hierba: arb > 0, escena: lad > 0, plantas: arb, edificios: muro, torre: muro, techos: lineal(t, ini('e7') - .05, ini('e7') + 1.0), ventanas: lineal(t, ini('e8') - .05, ini('e8') + 1.25),
    ladrillo: lad * 130 - 4 + (lad >= 1 ? 1e4 : 0), suelo: sol > 0 ? 1e4 : lad * 110 - 4, corte: 0, sol: mezcla(0.5, 1, sol), sombra: mezcla(0.55, 1, sol), giroSol: sol > 0 && sol < 1 ? (1 - sol) * 1.1 : 0, exposicion: mezcla(1.0, 1, sol),
    cajas: muro ? null : { p: LLEGA.map((x) => lineal(t, x - 0.34, x + 0.2)), giro: [gira, 1, 1, 1] } })
  pinta('v4', t, cam)
  if (lad < 1) mapa(m, { alfa: (1 - lad) * (muro ? 0.18 : 0.8), calles: 1, w: 0.8 })
  // Los ejes propios del Bloque B: rectos mientras se mide; después, girados.
  const ejes = tramo(t, ini('e4') + 0.8, ini('e4') + 1.6) * (1 - tramo(t, ini('e5') - 0.5, ini('e5')))
  if (ejes > 0) {
    const f = { origin: m.campus.BUILDINGS[0].frame.origin, angle: m.campus.BUILDINGS[0].frame.angle * gira }; const w = (u, v) => m.campus.toWorld(f, u, v); g.save(); g.globalAlpha = ejes
    linea3d(m, [w(-34, 0), w(38, 0)], { c: color.mostaza, w: 6 }); linea3d(m, [w(0, -12), w(0, 28)], { c: color.mostaza, w: 6 }); for (let u = -30; u <= 35; u += 5) linea3d(m, [w(u, -0.7), w(u, 0.7)], { c: color.mostaza, w: 4 }); g.restore()
    const q = m.proyecta(...(({ x, z }) => [x, 0, z])(w(37, 0))); placa(`${(8.05 * gira).toFixed(1).replace('.', ',')}°`, q.x + 16, q.y - 30, { px: 58, peso: 800, alfa: ejes, tinta: color.mostaza })
  }
  const cu = LLEGA.filter((x) => t >= x + 0.02).length
  if (cu > 0 && t < ini('e6') + 0.2) { const pop = 1 + 0.18 * (1 - lineal(t, LLEGA[cu - 1], LLEGA[cu - 1] + 0.25)); placa(cu === 12 ? ['11 cajas', '+ 1 cilindro'] : cu === 1 ? '1 caja' : `${cu} cajas`, 64, 1016 - (cu === 12 ? 1.62 + 1.24 : 1.62) * 92 * pop, { px: 92 * pop, peso: 800, tinta: color.mostaza, alfa: 1 - tramo(t, ini('e6') - .2, ini('e6') + .2) }) }
  for (const [id, w, sig] of [['e7', 'Techos', 'e8'], ['e8', 'Ventanas', 'e9'], ['e9', 'Ladrillo', 'e10'], ['e10', 'Sol', 'e11'], ['e11', 'Árboles', 'e12']]) if (t >= ini(id) - .05 && t < ini(sig) - 0.05) placa(w, 64, 880, { px: 100, peso: 800, abre: tramo(t, ini(id) - .05, ini(id) + .25), filo: color.mostaza })
  if (sol > 0) atribucion(sol)
  paso(3, 'Construye con piezas simples', t, ini('e1') - 0.1, s.fin); dato(t, 0, s.fin + 9)
}

// ===== 4. Comprobar =====
const mil = (n) => String(Math.round(n)).replace(/(\d)(\d{3})$/, '$1 $2')
{
  for (let i = 0; i < 26; i++) fx('nota', ini('f4') - 1.0 + i * 0.1, .16, -.5 + i * .04, [57 + [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 10)])
  fx('error', fin('f4') - 1.0, .4); fx('error', fin('f5') - .8, .4); fx('soplo', ini('f6', 'Al') - .2, .6, 0, [1.4, 400, 3000]); fx('acierto', ini('f7'), .7); fx('soplo', ini('f3', 'desármame') - .1, .6, 0, [1.8, 200, 1200])
}
function regla(t, v, p, alfa) {
  // Barra a escala: 0 a 7 000 m², con la marca oficial fija.
  const [x, y, w] = [220, 880, 1480]; const X = (n) => x + (n / 7000) * w; g.save(); g.globalAlpha = alfa
  g.fillStyle = '#0b0907cc'; g.fillRect(x - 40, y - 60, w + 80, 190); g.fillStyle = '#4b4237'; g.fillRect(x, y, w, 46); const bien = Math.abs(v - 6011) / 6011 < 0.01
  g.fillStyle = bien ? '#7fb069' : color.cal; g.fillRect(x, y, X(v) - x, 46); if (v > 6011 && !bien) { g.fillStyle = '#ed333b'; g.fillRect(X(6011), y, X(v) - X(6011), 46) } if (v < 6011 && p >= 1) { g.strokeStyle = '#ed333b'; g.lineWidth = 5; g.setLineDash([12, 9]); g.strokeRect(X(v), y + 2, X(6011) - X(v), 42); g.setLineDash([]) }
  g.fillStyle = color.mostaza; g.fillRect(X(6011) - 4, y - 26, 8, 98); texto('Oficial: 6 011 m²', X(6011) + 8, y + 108, { px: 38, tinta: color.mostaza, al: 'center' }); g.restore()
}
function comprobar(t) {
  const s = E.comprobar; const abre = tramo(t, ini('f3', 'desármame') - 0.2, ini('f3', 'desármame') + 1.6); const des = t > ini('f3', 'desármame') - 0.2
  const v = t < ini('f5') - 0.25 ? 'v1' : t < ini('f6') - 0.1 ? 'v2' : 'v2b'; const cuenta = v === 'v1' ? lineal(t, ini('f4') - 1.0, fin('f4') - 2.2) : 1
  const cam = ruta(t, [[s.ini, [24, 3, -6.6], [-10, 5, -20], 56], [ini('f2') + .5, [44, 16, 14], [-6, 6, -18], 48], [ini('f3', 'desármame'), [66, 38, 40], [-2, 7, -18], 46], [ini('f4'), [58, 42, 56], [2, 8, -16], 44], [ini('f6'), [20, 40, 72], [4, 8, -10], 42], [ini('f6', 'Al') + .6, [26, 30, 62], [6, 7, 0], 42], [ini('f7'), [40, 34, 58], [2, 6, -10], 44], [ini('f8') + .5, [52, 34, 44], [0, 5, -14], 44], [s.fin, [40, 14, 22], [-28, 3, -2], 48]])
  const quita = tramo(t, ini('f6', 'Al') - 0.2, ini('f6', 'Al') + 1.3); const vuelve = tramo(t, ini('f8') - 0.6, ini('f8') + 0.5)
  if (des && vuelve < 1) {
    const datos = v === 'v1' ? 'v1' : 'v2'; const cierra = 1 - tramo(t, ini('f8') - 1.2, ini('f8') - 0.2)
    const m = estado({ edificios: false, torre: false, plantas: 0, escena: false, hierba: false, cielo: false, barrio: false, cerros: false, suelo: -9, sol: .75, pisos: { v: datos, abre: abre * cierra, cuenta, quita } })
    pinta('v4', t, cam); mapa(m, { alfa: .5, calles: 0, vecinos: 0 })
    if (tramo(t, ini('f3', 'desármame') - 0.2, ini('f3', 'desármame') + 0.35) < 1) { estado({}); pinta('v4', t, cam, { alfa: 1 - tramo(t, ini('f3', 'desármame') - 0.2, ini('f3', 'desármame') + 0.35) }) }
    const l = datosPisos(datos); const total = l.reduce((a, d) => a + d.area, 0); const bib = l.find((d) => d.biblioteca && d.n === 1).area
    const suma = v === 'v1' ? areaContada('v1', cuenta) : total - (v === 'v2b' ? bib * quita : 0); regla(t, suma, cuenta, tramo(t, ini('f4') - 1.2, ini('f4') - .7) * (1 - vuelve))
    if (cuenta > 0) { placa(`${mil(suma)} m²`, 220, 690, { px: 96, peso: 800, alfa: 1 - vuelve }); texto(v === 'v1' ? 'Versión 1' : v === 'v2' ? 'Versión 2' : quita > .5 ? 'Versión 3' : 'Versión 2', 224, 664, { px: 40, alfa: 1 - vuelve }) }
    if (v === 'v2b' && quita < .7) { const q = l.find((d) => d.biblioteca && d.n === 1); const r = m.campus.toWorld(q.b.frame, 18, 20); rotulo(m, [r.x, 7 + quita * 20, r.z], 'Biblioteca: sobra un piso', { p: lineal(t, ini('f6') + .4, ini('f6') + 1.1) * (1 - tramo(quita, .3, .7)), px: 46, fondo: '#ed333b', tinta: '#fff', sube: 80 }) }
    const seis = tramo(t, ini('f7') - .05, ini('f7') + .4) * (1 - vuelve); if (seis > 0) placa('0,6 % de diferencia', 1700, 700, { px: 84, peso: 800, al: 'right', abre: seis, fondo: '#5f9a4b', tinta: '#fff' })
  } else { estado(); pinta('v4', t, cam); atribucion() }
  if (vuelve > 0 && vuelve < 1) { estado(); pinta('v4', t, cam, { alfa: vuelve }) }
  const of = tramo(t, ini('f2', '6011.') - .1, ini('f2', '6011.') + .4) * (1 - tramo(t, ini('f3', 'desármame') - .4, ini('f3', 'desármame'))); placa('6 011 m²', 960, 420, { px: 170, peso: 800, al: 'center', abre: of, fondo: color.mostaza, tinta: color.tinta })
  paso(4, 'Comprueba con un dato oficial', t, ini('f1') - 0.1, s.fin); dato(t, 0, ini('f2', '6011.') + .1)
}

// ===== 5. Rayar =====
const R1 = [ini('g3', 'captura') + 0.1, fin('g4') + 0.9], R2 = [ini('g6', 'Dos') - 0.1, fin('g6') + 0.5], R3 = [ini('g8', 'Otra') - 0.5, fin('g8') + 0.7]
{
  fx('soplo', ini('g1') - .1, .4, 0, [.9, 300, 1800]); for (const w of ['Techo,', 'mesas,', 'bancas']) fx('tecla', ini('g2', w), .5); fx('error', ini('g2', 'No') - .05, .8)
  for (const [a, b] of [R1, R2, R3]) fx('lapiz', a, .8, .1, [b - a, 9]); for (const x of [fin('g4') + 1.15, ini('g7') + .1, R3[1] + .1]) fx('soplo', x, .6, 0, [1, 400, 2600])
  fx('acierto', fin('g5') - .3, .5); fx('acierto', fin('g7'), .5)
}
function rayar(t) {
  const s = E.rayar; const lento = (n, a, b) => pose(n, { zoom: mezcla(1, 1.13, lineal(t, a, b)) }); const pc = pose('cafeteria', { zoom: mezcla(1, 1.55, tramo(t, R1[0] - .6, R1[1])), cx: .57, cy: .72 }), pp = lento('pasillo', R2[0], ini('g7') + 1.6), pb = lento('biblioteca', R3[0], ini('g9'))
  const cv = (p) => ({ ojo: p.ojo, mira: p.mira, fov: p.fov })
  if (t < ini('g6') - 0.4) {
    const llega = tramo(t, fin('g2') - 0.1, R1[0] + 0.1)
    const sale2 = tramo(t, ini('g5', 'terraza,') - 1.0, ini('g6') - 0.4)
    const lejos_ = ruta(t, [[s.ini, [-45, 5.2, 13], [-31, 3.4, -4], 50], [ini('g2') + .4, [-39.6, 2.2, 9.6], [-32, 1.9, -1.8], 54], [fin('g2'), [-38.4, 1.9, 8.2], [-32, 1.8, -1.8], 54]]); const fuera = { ojo: [-42.5, 2.0, 0.6], mira: [-31, 1.9, -4.4], fov: 58 }
    const cam = sale2 > 0 ? entre(pc, fuera, sale2) : entre(lejos_, pc, llega)
    const k = tramo(t, fin('g4') + 1.1, fin('g4') + 2.2); cortina(t, 'v2', 'v4', k, cam)
    const lista = 1 - tramo(t, ini('g3') - 0.4, ini('g3'))
    if (lista > 0) {
      const no = tramo(t, ini('g2', 'No') - 0.05, ini('g2', 'No') + 0.35);
      [['Techo', 'Techo,'], ['Mesas', 'mesas,'], ['Bancas rojas', 'bancas']].forEach(([w, x], i) => {
        const p = tramo(t, ini('g2', x) - 0.05, ini('g2', x) + 0.25) * lista; if (p <= 0) return
        const c = placa(w, 64, 640 + i * 118, { px: 66, peso: 800, abre: p }); if (c) trazo([[c.x - 14, c.y + c.h * 0.58], [c.x + c.w + 14, c.y + c.h * 0.42]], { c: '#ed333b', w: 12, hasta: no * lista }) })
      placa('NO EXISTE', 960, 380, { px: 170, peso: 800, al: 'center', fondo: '#ed333b', tinta: '#fff', abre: no * lista })
    }
    marcas('cafeteria', lineal(t, ...R1), pc.mapa, 1 - tramo(t, ini('g5', 'terraza,') - 1.0, ini('g5', 'terraza,') - 0.5))
    if (k > 0 && sale2 < 0.3) placa('Corregida', 64, 900, { px: 66, peso: 800, abre: tramo(k, .5, 1) * (1 - sale2 * 3), filo: '#5f9a4b' })
  } else if (t < ini('g8') - 0.35) {
    const alto = { ojo: [40, 15, -31], mira: [8, 0, -18], fov: 48 }
    const k = tramo(t, ini('g7') + 0.05, ini('g7') + 1.3); const va = tramo(t, ini('g7') + 1.6, ini('g8') - 0.2)
    const cam = va > 0 ? entre(pp, { ojo: [34, 3.2, -4.4], mira: [4, 1.6, -14.4], fov: 56 }, va) : entre(alto, pp, tramo(t, ini('g6') - 0.4, ini('g6', 'Dos') - 0.1))
    cortina(t, 'v3', 'v4', k, cam); marcas('pasillo', lineal(t, ...R2), pp.mapa, 1 - tramo(t, ini('g7') + 1.2, ini('g7') + 1.6))
  } else if (t < ini('g9') - 0.3) {
    const k = tramo(t, R3[1] + 0.05, R3[1] + 0.9); const antes = { ojo: [27, 2.6, -23], mira: [0, 3, -8], fov: 50 }
    const cam = entre(antes, pb, tramo(t, ini('g8') - 0.35, R3[0])); cortina(t, 'v3', 'v4', k, cam); marcas('biblioteca', lineal(t, ...R3), pb.mapa)
  } else {
    // Las tres correcciones, ya construidas, con las marcas que las pidieron.
    const n = ['cafeteria', 'pasillo', 'biblioteca'], cx = [0.57, 0.56, 0.575]; const p0 = ini('g9') - 0.3; estado()
    n.forEach((x, i) => {
      const p = pose(x); const dx = [0, 0, 0][i]; const c = pinta('v4', t, p, { alfa: 0 }) && M('v4').view.renderer.domElement; const e = tramo(t, p0 + i * 0.22, p0 + 0.7 + i * 0.22)
      const a = i * 640; const ox = Math.round(cx[i] * W - 320 + dx); const y = (1 - e) * H * (i % 2 ? -1 : 1)
      g.save(); g.beginPath(); g.rect(a, 0, 634, H); g.clip(); g.fillStyle = color.negro; g.fillRect(a, 0, 640, H); g.translate(0, y); g.drawImage(c, ox / W * c.width, 0, 640 / W * c.width, c.height, a, 0, 640, H); g.translate(a - ox, 0); marcas(x, 1, p.mapa); g.restore()
      placa(['«Cafetería»', '«Pasillo»', '«Entrada biblioteca»'][i], a + 317, 190, { px: 50, peso: 800, al: 'center', abre: tramo(t, p0 + .8 + i * .22, p0 + 1.2 + i * .22) })
    })
  }
  atribucion(); paso(5, 'Corrige rayando la imagen', t, ini('g1') - 0.1, s.fin)
}

// ===== 6. Foto =====
const TF = { s: H / FOTO.h, x: 260, y: 0 }
{
  fx('caja', ini('h2') - .1, .6); fx('tecla', ini('h2') - .12, .9); for (let i = 0; i < 7; i++) fx('nota', ini('h3') + .5 + i * .45, .35, -.4 + i * .12, [62 + [0, 2, 4, 7, 9, 12, 14][i]]); fx('sonar', ini('h3', 'solo') + .4, .6)
  fx('error', ini('h4', 'flotando') - .1, .6); fx('soplo', ini('h6') + .2, .6, 0, [1.9, 300, 1500]); fx('acierto', ini('h6', 'zigzag,') + .3, .5); fx('sonar', ini('h7', 'coincidimos.') - .5, .7); fx('soplo', ini('h7', 'coincidimos.') - .5, .5, 0, [3, 200, 2400])
  for (let i = 0; i < 3; i++) fx('nota', ini('h8') + .4 + i * .5, .4, .2, [66 + i * 5]); fx('nota', ini('h9', 'doce'), .6, -.2, [69]); fx('nota', ini('h9', 'tenía') + .5, .6, .2, [69]); fx('acierto', ini('h9', 'casi') - .1, .6)
}
let PF
function rayosFoto(m) {
  if (PF) return PF
  const { cuello, esquinas, cam } = puntosFoto(m)
  const cerca = (px, py) => esquinas.map((q) => { const r = m.proyecta(...q); return [r.detras ? 1e9 : Math.hypot((r.x - (W - 960) / 2 * 0) - px, r.y - py), q] }).sort((a, b) => a[0] - b[0])[0][1]
  m.camara(cam); return (PF = [...cuello, cerca(113, 484), cerca(105, 915)])
}
const LADO = [[-52, 10.5, -24], [-30, 6.6, -23.5], 54]
function foto(t) {
  const s = E.foto; const m0 = M('v4'); const P = rayosFoto(m0); const T = m0.campus.TOWER.center
  const dorado = (q) => ({ x: q[0], y: q[1], z: q[2] })
  if (t < ini('h2') - 0.15) {
    estado(); const a = mezcla(-2.15, -1.65, lineal(t, s.ini, ini('h2'))); pinta('v4', t, orbita([T.x, 7, T.z], a, 0.1, 27, 48))
    const p = tramo(t, ini('h1', 'medir') - .1, ini('h1', 'medir') + .9) * (1 - tramo(t, ini('h2') - .5, ini('h2') - .2)); if (p > 0) { const [x, z] = [T.x - 5.6 * Math.cos(a), T.z + 5.6 * Math.sin(a)]; cota(m0, [x, 0, z], [x, 13.9, z], '¿?', { p, px: 90, w: 7 }) }
    atribucion()
  } else if (t < ini('h3') - 0.15) {
    g.fillStyle = color.negro; g.fillRect(0, 0, W, H); const k = lineal(t, ini('h2') - 0.15, ini('h3')); const e = mezcla(1.72, 1.42, tramo(k, 0, 1)); const w = FOTO.util * e
    ponFoto(e, W - w - 60, mezcla(-420, -330, k)); const f = 1 - tramo(t, ini('h2') - .15, ini('h2') + .12); negro(f, '#fff')
    placa('Foto real', 64, 330, { px: 100, peso: 800, abre: tramo(t, ini('h2') + .1, ini('h2') + .6), filo: color.mostaza }); placa(['¿Desde dónde', 'se tomó?'], 64, 540, { px: 76, abre: tramo(t, ini('h2', 'desde') - .2, ini('h2', 'desde') + .3), fondo: color.mostaza, tinta: color.tinta })
  } else if (t < ini('h7') - 0.2) {
    const junta = tramo(t, ini('h3', 'Y') - .2, ini('h3', 'solo') + .7); const mal = tramo(t, ini('h4') - .2, ini('h4') + 1.4), borde = tramo(t, ini('h5', 'pista') - .4, ini('h5', 'pista') + .9), rampa = tramo(t, ini('h6') - .3, ini('h6') + .9)
    const cam3 = ruta(t, [[ini('h3') - .15, [-47.5, 6.4, -20], [-30, 6.6, -24.5], 50], [ini('h3', 'todas'), ...LADO], [ini('h4') + 1, [-55, 12, -34], [-31, 8.5, -20], 52], [ini('h5', 'pista') + 1, [-57, 11, -31], [-31, 8.5, -20], 52]])
    const camR = ruta(t, [[ini('h6') - .3, [-58, 15, 2], [-30, 4, -20], 48], [ini('h7'), [-54, 9, -4], [-28, 6, -22], 48]])
    const lineasSolo = t < ini('h5') + 0.6 ? 1 : 0
    if (borde > 0 && t < ini('h6') - 0.3) {
      // El borde derecho de la foto se redibuja: en esa franja hay personas y no se muestra.
      const z = tramo(t, ini('h5', 'borde') - .2, ini('h5', 'esa') + .3); const e = Math.exp(mezcla(Math.log(.76), Math.log(3.1), z)); const x0 = mezcla(640, 1080 - 947 * e, z), y0 = mezcla(54, 520 - 400 * e, z); const X = (x) => x0 + x * e, Y = (y) => y0 + y * e
      g.fillStyle = color.negro; g.fillRect(0, 0, W, H); ponFoto(e, x0, y0); g.fillStyle = '#b3ada1'; g.fillRect(X(690), Y(0), 270 * e, 1280 * e)
      g.save(); g.beginPath(); g.rect(X(690), Y(0), 270 * e, 1280 * e); g.clip(); g.strokeStyle = '#a59e91'; g.lineWidth = 2; for (let q = -40; q < 70; q++) { g.beginPath(); g.moveTo(X(690) + q * 24 * e, Y(1280)); g.lineTo(X(690) + q * 24 * e + 1280 * e, Y(0)); g.stroke() } g.fillStyle = '#14110e'; g.beginPath(); [[960, 344], [946, 417], [954, 419], [957, 440], [960, 452]].forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.fill(); g.restore()
      trazo([[X(0), Y(0)], [X(960), Y(0)], [X(960), Y(1280)], [X(0), Y(1280)]], { w: 5, cierra: true })
      placa('Franja redibujada: ahí hay personas', X(825) < 1400 ? 64 : 64, 984, { px: 32, peso: 400, abre: tramo(t, ini('h5', 'pista'), ini('h5', 'pista') + .4) })
      const c = tramo(t, ini('h5', 'esa') + .1, ini('h5', 'esa') + .9); garabato(X(954), Y(398), 110, 210, c, { w: 12 }); placa(['Alero del', 'Bloque B'], 1270, 420, { px: 100, peso: 800, abre: tramo(t, ini('h5', 'alero') - .1, ini('h5', 'alero') + .4), fondo: '#ed333b', tinta: '#fff' })
      negro(1 - tramo(t, ini('h5', 'pista') - .4, ini('h5', 'pista') + .1))
    } else {
      const enRampa = t >= ini('h6') - 0.3
      estado(enRampa ? {} : { lineas: 0, filo: 1, color: -9, onda: 1e5, aire: 0, cielo: false }); const m = pinta('v4', t, enRampa ? camR : cam3)
      const E0 = FOTO.ojo; if (!enRampa) fotoEnEspacio(m, { alfa: tramo(t, ini('h3') - .15, ini('h3') + .3) * (1 - mal) })
      if (!enRampa) {
        // Primero, puntos sobre la torre; luego cada uno tira una línea a través de la foto.
        P.forEach((q, i) => {
          const a = tramo(t, ini('h3') + .4 + i * .45, ini('h3') + .9 + i * .45); if (a <= 0) return; const r = m.proyecta(...q)
          g.save(); g.fillStyle = color.mostaza; g.globalAlpha = a; g.beginPath(); g.arc(r.x, r.y, 11, 0, 7); g.fill(); g.restore()
          const hasta = mezcla(0.62 * a, 1, junta); const L = mal > 0 ? 1 - mal * .7 : 1; const fin3 = mezcla(q, E0, hasta); g.save(); g.globalAlpha = L; linea3d(m, [dorado(q), dorado(fin3)], { c: color.mostaza, w: 4 }); g.restore()
        })
        const l = tramo(junta, .85, 1); if (l > 0) { const r = m.proyecta(...E0); const o = lineal(t, ini('h3', 'solo') + .4, ini('h3', 'solo') + 1.6); g.save(); g.globalAlpha = (1 - mal) * l; g.fillStyle = color.cal; g.beginPath(); g.arc(r.x, r.y, 16, 0, 7); g.fill(); g.strokeStyle = color.mostaza; g.lineWidth = 6 * (1 - o); g.beginPath(); g.arc(r.x, r.y, 16 + o * 160, 0, 7); g.stroke(); g.restore(); if (mal < 1) placa('Aquí estaba la cámara', r.x + 40, r.y - 100, { px: 48, abre: tramo(t, ini('h3', 'todas') - .1, ini('h3', 'todas') + .4), alfa: 1 - mal }) }
        if (mal > 0) {
          const y = 15 + 0.5 * Math.sin(t * 1.7); const X = [-37, y, -4]; camarita(m, X, [T.x, 7, T.z], { c: '#ed333b', d: 3.4, w: 6, alfa: mal }); linea3d(m, [{ x: X[0], y, z: X[2] }, { x: X[0], y: 0, z: X[2] }], { c: '#ed333b', w: 4, punteado: [12, 12], hasta: tramo(t, ini('h4', 'flotando') - .2, ini('h4', 'flotando') + .6) })
          const r = m.proyecta(...X); placa('Flotando en el aire', r.x + 60, r.y - 130, { px: 56, peso: 800, abre: tramo(t, ini('h4', 'flotando') - .1, ini('h4', 'flotando') + .4), fondo: '#ed333b', tinta: '#fff' }); placa('Esquema: la posición exacta de ese error no se guardó', 64, 984, { px: 32, peso: 400, abre: mal })
        }
      } else {
        const k = tramo(t, ini('h6') + .1, ini('h6', 'rampa') + .5); const X = mezcla([-37, 15, -4], E0, k); const mm = mezcla([T.x, 7, T.z], FOTO.mira, k); const ok = k >= 1
        P.forEach((q) => linea3d(m, [dorado(q), dorado(E0)], { c: color.mostaza, w: 3.5, alfa: .9, hasta: tramo(t, ini('h6', 'rampa') + .5, ini('h6', 'rampa') + 1.3) })); camarita(m, X, mm.length ? mm : FOTO.mira, { c: ok ? color.cal : '#ed333b', d: 3.2, w: 7 })
        const r = m.proyecta(...X); placa('Rampa en zigzag', r.x - 40, r.y + 60, { px: 60, peso: 800, abre: tramo(t, ini('h6', 'zigzag,') - .3, ini('h6', 'zigzag,') + .2), filo: color.mostaza, al: 'right' }); atribucion()
      }
    }
  } else if (t < ini('h9') - 0.3) {
    // La foto y la maqueta, desde la misma cámara: una se vuelve la otra.
    const e = TF.s; const cam = poseFoto(e, TF.x, 0); estado({ gris: 0 }); const m = pinta('v4', t, cam)
    const abre = tramo(t, ini('h7') - .2, ini('h7', 'coincidimos.') - .4); const sale3 = tramo(t, ini('h7', 'coincidimos.') - .3, ini('h7', 'coincidimos.') + 2.9)
    // Todo negro alrededor de la foto; al coincidir, la maqueta aparece a los lados.
    const f = 1 - tramo(t, ini('h7', 'coincidimos.') - .5, ini('h7', 'coincidimos.') + .7); if (f > 0) { g.save(); g.globalAlpha = f; g.fillStyle = color.negro; g.fillRect(TF.x + 690 * e, 0, W, H); g.fillRect(0, 0, TF.x, H); g.restore() }
    ponFoto(e, TF.x, 0, { corte: 1 - sale3 }); if (sale3 > 0 && sale3 < 1) { g.fillStyle = color.mostaza; g.fillRect(TF.x + 690 * e * (1 - sale3) - 4, 0, 8, H) }
    const l1 = tramo(t, ini('h7') + .2, ini('h7') + .7); if (sale3 < .8) placa('Foto', TF.x + 20, 930, { px: 60, peso: 800, abre: l1 * (1 - tramo(sale3, .5, .8)) }); placa('Maqueta, misma cámara', 1010, 930, { px: 60, peso: 800, abre: tramo(t, ini('h7', 'coincidimos.') + .2, ini('h7', 'coincidimos.') + .8) * (1 - tramo(t, ini('h8') - .4, ini('h8'))), fondo: color.mostaza, tinta: color.tinta })
    const c = tramo(t, ini('h8') + .2, ini('h8') + 1.4); if (c > 0) { const d = Math.hypot(T.x + 42.4, T.z + 17.5); const [nx, nz] = [(T.z + 17.5) / d, -(T.x + 42.4) / d]; cota(m, [T.x + nx * 7, 0, T.z + nz * 7], [T.x + nx * 7, 13.9, T.z + nz * 7], null, { p: c, w: 7 }); placa(['13,9 m', '± 0,5 m'], 1010, 380, { px: 104, peso: 800, abre: tramo(t, ini('h8') + .9, ini('h8') + 1.4), filo: color.mostaza }) }
    atribucion(1 - f)
  } else {
    // El Bloque A: una altura que salió de la foto contra la que ya tenía la maqueta.
    estado(); const c = m0.campus, A = c.BUILDINGS[1]; const cam = ruta(t, [[ini('h9') - .3, [42, 7, -4], [8, 8.6, -34], 50], [s.fin, [34, 8.5, -2], [8, 9.4, -34], 50]]); const m = pinta('v4', t, cam)
    const w = (u, v) => { const r = c.toWorld(A.frame, u, v); return [r.x, r.z] }; const f = tramo(t, ini('h9', 'doce') - .4, ini('h9', 'doce') + .6), h = tramo(t, ini('h9', 'tenía'), ini('h9', 'tenía') + 1)
    const [p1, p2] = [w(4, .3), w(22, .3)]; cota(m, [p1[0], 0, p1[1]], [p1[0], 12.6, p1[1]], null, { p: f, w: 9 }); cota(m, [p2[0], 0, p2[1]], [p2[0], 12.4, p2[1]], null, { p: h, w: 9, c: color.cal })
    const [a, b] = [m.proyecta(p1[0], 12.6, p1[1]), m.proyecta(p2[0], 12.4, p2[1])]; placa(['La foto', '12,6 m'], a.x + 60, a.y - 250, { px: 76, peso: 800, al: 'right', abre: tramo(f, .4, 1), fondo: color.mostaza, tinta: color.tinta }); placa(['La maqueta', '12,4 m'], b.x - 60, b.y - 250, { px: 76, peso: 800, abre: tramo(h, .4, 1), fondo: color.cal, tinta: color.tinta })
    placa('Bloque A', 64, 900, { px: 66, peso: 800, abre: tramo(t, ini('h9', 'edificio') - .1, ini('h9', 'edificio') + .4), filo: color.mostaza }); atribucion()
  }
  paso(6, 'Mide con una sola foto', t, ini('h1') - 0.1, s.fin)
}

// ===== 7. Pruebas =====
const PUERTAS = ['cafeteria', 'auditorios', 'biblioteca']; const puerta = (i) => ini('i8', 'puerta') - .9 + i * .95
const PREGUNTAS = ['¿Cada edificio ocupa lo que dice el mapa?', '¿El área se acerca a la oficial?', '¿Nadie atraviesa paredes?', '¿Se puede llegar a cada lugar?', '¿La rampa toca cada piso?', '¿La voz dice el nombre correcto?']
const SALEN = ini('i2', 'Salen') - .1
{
  for (let r = 0; r < 2; r++) PREGUNTAS.forEach((_, i) => fx('tecla', ini('i1', r ? 'algo' : 'Una') + .3 + i * (r ? .11 : .5), .5, 0, [i])); fx('acierto', fin('i1') - .1, .4); fx('soplo', SALEN, .6, 0, [1.4, 300, 2200]); for (let i = 0; i < 24; i++) fx('paso', SALEN + .3 + i * .27, .3, Math.sin(i * 2.1) * .7, ['pasto', i]); fx('acierto', ini('i3') - .1, .8)
  fx('error', ini('i4', 'No:') - .05, .7); fx('soplo', ini('i4', 'sobraba'), .5, 0, [1.4, 1800, 300]); for (let k = 0; k < 4; k++) fx('paso', fin('i5') - 1.8 + k * .52, .8, k % 2 ? .15 : -.15, ['concreto', k]); fx('error', fin('i6') + .15, .5)
  for (let i = 0; i < 3; i++) fx('nota', puerta(i), .55, -.4 + i * .4, [66 + i * 4]); fx('acierto', fin('i9') + .1, .5)
}
function helice(vueltas, tope, n = 220) { const c = M('v4').campus; const { x, z } = c.TOWER.center; const h0 = c.START_HEIGHT; return Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * vueltas; const a = c.rampAngle(u); return { x: x + Math.cos(a) * 5.1, y: h0 + (tope - h0) * (i / n), z: z + Math.sin(a) * 5.1 } }) }
function pruebas(t) {
  const s = E.pruebas
  if (t < ini('i2') - 0.2) {
    // Algo cambia (la maqueta se enciende de nuevo) y todas las preguntas se repiten.
    const cam = orbita([-6, 4, -14], mezcla(.7, .35, lineal(t, s.ini, ini('i2'))), .42, 92, 40); const cambio = lineal(t, ini('i1', 'algo') - .1, ini('i1', 'algo') + 1.1); estado(cambio > 0 && cambio < 1 ? { centro: [-6, -14], color: cambio * 170, filo: 1 } : {}); pinta('v4', t, cam)
    PREGUNTAS.forEach((q, i) => {
      const nace = ini('i1', 'Una') + .2 + i * .5; const p = tramo(t, nace, nace + .35); const c = placa(q, 980, 220 + i * 122, { px: 43, abre: p }); if (!c) return
      const otra = ini('i1', 'algo') + .3 + i * .11; const bien = (t > nace + .5 && t < ini('i1', 'algo') - .05) || t > otra + .3; g.save(); g.fillStyle = bien ? '#5f9a4b' : '#5d5347'; g.fillRect(c.x - 84, c.y, 72, c.h); if (bien) trazo([[c.x - 68, c.y + c.h * .52], [c.x - 54, c.y + c.h * .7], [c.x - 28, c.y + c.h * .3]], { c: '#fff', w: 9 }); g.restore() })
    atribucion()
  } else if (t < ini('i4') - 0.2) {
    const H48 = caminantes(); const cam = ruta(t, [[ini('i2') - .2, [30, 20, 14], [2, 0, -16], 46], [SALEN, [26, 60, 4], [14, 0, -9], 46], [SALEN + 3, [-10, 128, -9.5], [-10, 0, -10], 46], [ini('i4'), [-10, 122, -9.5], [-10, 0, -10], 46]])
    estado({ exposicion: mezcla(1, .5, tramo(t, SALEN - .5, SALEN + .7)) }); const m = pinta('v4', t, cam); const T0 = SALEN + .1; const n = lineal(t, T0, ini('i3') - .3) ** 0.9 * 300; const bien = tramo(t, ini('i3') - .15, ini('i3') + .2)
    if (n > 0) H48.forEach((h, i) => { const k = Math.max(1, Math.floor(n)); const p = h.slice(0, k + 1); const c = bien > 0 ? '#a9d48f' : i % 3 ? color.mostaza : color.cal; linea3d(m, p, { c, w: 4, y: .4, alfa: .85 }); const q = m.proyecta(p.at(-1)[0], .8, p.at(-1)[1]); if (!q.detras) { g.fillStyle = c; g.beginPath(); g.arc(q.x, q.y, 8, 0, 7); g.fill() } })
    placa('48 caminantes', 64, 880, { px: 90, peso: 800, abre: tramo(t, ini('i2', '48') - .1, ini('i2', '48') + .4) * (1 - bien), filo: color.mostaza }); placa('Nadie pasó', 64, 880, { px: 90, peso: 800, abre: bien, fondo: '#5f9a4b', tinta: '#fff' }); atribucion()
  } else if (t < ini('i5') - 0.2) {
    // Recreación: la vuelta que sobraba, dibujada sobre la torre ya corregida.
    const T = M('v4').campus.TOWER.center; const a = mezcla(-2.2, -1.7, lineal(t, ini('i4'), ini('i5'))); estado({ filo: 1, color: -9, onda: 1e5, aire: 0, cielo: false }); const m = pinta('v4', t, orbita([T.x, 6.6, T.z], a, .2, 27, 44)); const tor = M('v4').campus.TURNS
    const k = tramo(t, ini('i4', 'sobraba') - .1, ini('i4', 'sobraba') + 1.4); const v = mezcla(tor + 1, tor, k); const pasa = lineal(t, ini('i4', 'rampa'), ini('i4', 'No:') - .1); const c = k >= 1 ? '#7fb069' : '#ed333b'
    const pts = helice(v, 9.3); const mio = m.view.camera.position; const [ux, uz] = [mio.x - T.x, mio.z - T.z]; let act = [], del = null; const N = Math.ceil(pts.length * pasa)
    for (let i = 0; i < N; i++) { const d = (pts[i].x - T.x) * ux + (pts[i].z - T.z) * uz > 0; if (del !== null && d !== del) { linea3d(m, [...act, pts[i]], { c, w: del ? 11 : 6, alfa: del ? 1 : .3 }); act = [] } act.push(pts[i]); del = d } if (act.length > 1) linea3d(m, act, { c, w: del ? 11 : 6, alfa: del ? 1 : .3 })
    placa(k < 1 ? 'Sobra una vuelta' : 'Cada vuelta llega a un piso', 64, 850, { px: 76, peso: 800, abre: k < 1 ? tramo(t, ini('i4', 'No:'), ini('i4', 'No:') + .4) : 1, fondo: k < 1 ? '#ed333b' : '#5f9a4b', tinta: '#fff' }); placa('Recreación del error', 64, 984, { px: 32, peso: 400, abre: tramo(t, ini('i4'), ini('i4') + .4) })
  } else if (t < ini('i8') - 0.25) {
    // Primero solo se oye. Después se ve lo que pasaba en la versión 3.
    const ve = tramo(t, ini('i7') + .1, ini('i7') + 1.2); const no = tramo(t, ini('i7', 'pantalla,') + 1.5, ini('i7', 'la') + .2)
    if (ve > 0 && no < 1) {
      const c = M('v3').campus; const caf = c.PLACES.find((p) => p.id === 'cafeteria'), zz = c.PLACES.find((p) => p.id === 'zigzag'); const o = caf.arrival; const q = c.nearestPoint(caf, o)
      const cam = { ojo: [o.x - 2 + 1.4 * lineal(t, ini('i7'), ini('i8')), 2.1, o.z + 5.6], mira: [q.x + .4, 1.7, q.z], fov: 60 }; const m = pinta('v3', t, cam); const z = c.nearestPoint(zz, o)
      rotulo(m, [q.x, 1.9, q.z], 'Pediste esto', { p: lineal(t, ini('i7') + 1.1, ini('i7') + 1.7), px: 56, sube: 150, fondo: color.cal, tinta: color.tinta, dx: 160 }); rotulo(m, [z.x, 1.4, z.z], 'Anuncié esto', { p: lineal(t, ini('i7') + .9, ini('i7') + 1.5), px: 56, sube: 190, fondo: '#ed333b', tinta: '#fff', dx: -260 }); negro(Math.max(1 - ve, no)); atribucion(ve * (1 - no))
    } else { g.fillStyle = color.negro; g.fillRect(0, 0, W, H) }
    const oy = tramo(t, ini('i5') - .2, ini('i5') + .5); if (t < ini('i5') + .5) negro(oy)
    placa('Se oye', 960, 420, { px: 120, peso: 800, al: 'center', abre: tramo(t, ini('i5', 'oye.') - .5, ini('i5', 'oye.')) * (1 - tramo(t, ini('i5', 'oye.') + .9, ini('i5', 'oye.') + 1.2)) })
    placa('Ir a: Cafetería', 960, 440, { px: 84, peso: 800, al: 'center', abre: tramo(t, ini('i5', 'cafetería,') - .4, ini('i5', 'cafetería,')) * (1 - tramo(t, ini('i7') - .1, ini('i7') + .2)), fondo: color.mostaza, tinta: color.tinta })
    if (t > ini('i6') - .05) { if (t < ini('i7') + .1) eco(0, 540, t, ini('i6') + .1, -1); aviso(L.i6.t, tramo(t, ini('i6') - .05, ini('i6') + .15) * (1 - tramo(t, ini('i7') + .1, ini('i7') + .6)), { y: 760 }) }
  } else {
    const c = M('v4').campus; const cam = ruta(t, [[ini('i8') - .25, [-8, 80, 24], [-8, 0, -12], 44], [fin('i8'), [-10, 66, 14], [-10, 0, -12], 44]]); const k = t >= ini('i9') - .12 ? 1 : 0; if (k) Object.assign(cam, entre({ ojo: [-45, 2.6, 5], mira: [-32.5, 1.8, -3.5], fov: 58 }, { ojo: [-41.5, 2.0, .8], mira: [-31, 1.9, -4.4], fov: 58 }, tramo(t, ini('i9') - .4, s.fin)))
    estado({ exposicion: mezcla(.6, 1, k) }); const m = pinta('v4', t, cam)
    // La prueba del repositorio se para en la llegada de cada puerta y pregunta en qué lugar está.
    PUERTAS.forEach((id, i) => {
      const p = c.PLACES.find((q) => q.id === id); const x = puerta(i); const e = lineal(t, x, x + .3) * (1 - k); if (e <= 0) return
      const q = m.proyecta(p.arrival.x, .5, p.arrival.z); const o = lineal(t, x, x + .9); g.save(); g.globalAlpha = 1 - o; g.strokeStyle = '#a9d48f'; g.lineWidth = 8; g.beginPath(); g.arc(q.x, q.y, 12 + o * 110, 0, 7); g.stroke(); g.restore()
      rotulo(m, [p.arrival.x, .5, p.arrival.z], c.currentPlace(p.arrival).name, { p: e, px: 64, sube: [120, 150, 210][i], dx: [-150, 60, 330][i], fondo: '#5f9a4b', tinta: '#fff' })
    })
    aviso(L.i9.t, tramo(t, ini('i9') - .05, ini('i9') + .2) * (1 - tramo(t, s.fin - .4, s.fin)), { y: 940 }); atribucion()
  }
  paso(7, 'Deja pruebas que vigilen', t, ini('i1') - 0.1, s.fin)
}

// ===== Lo que falta =====
{ fx('soplo', ini('j2', 'dentro') - .4, .5, 0, [1.8, 1500, 250]) }
function falta(t) {
  const s = E.falta; const corta = tramo(t, ini('j2', 'dentro') - .5, ini('j2', 'dentro') + 1.5); const cam = ruta(t, [[s.ini, [58, 22, 34], [0, 5, -14], 44], [ini('j2', 'dentro') - .4, [46, 26, 34], [0, 5, -14], 42], [ini('j2', 'Y'), [30, 36, 24], [-2, 3, -12], 42], [s.fin, [20, 40, 18], [-3, 3, -12], 42]])
  estado({ alto: corta > 0 ? mezcla(17, 5.2, corta) : 1e4, corte: corta > 0 && corta < 1 ? 1 : 0, gris: .15 }); pinta('v4', t, cam); const f = 1 - tramo(t, ini('j2', 'Y') - .3, ini('j2', 'Y'))
  placa('Alturas: estimadas', 64, 780, { px: 72, peso: 800, abre: tramo(t, ini('j2', 'alturas') - .1, ini('j2', 'alturas') + .4) * f, filo: color.mostaza }); placa('Por dentro: nada', 64, 900, { px: 72, peso: 800, abre: tramo(t, ini('j2', 'dentro') - .1, ini('j2', 'dentro') + .4) * f, filo: color.mostaza })
  negro(tramo(t, ini('j2', 'Y') + .2, ini('j2', 'Y') + 1.6) * .93); placa(['Falta la prueba', 'de una persona ciega'], 960, 400, { px: 96, peso: 800, al: 'center', alfa: tramo(t, ini('j2', 'ciega.') - .5, ini('j2', 'ciega.') + .1) * (1 - tramo(t, s.fin - .5, s.fin)), filo: color.mostaza }); negro(tramo(t, s.fin - .4, s.fin)); atribucion(1 - tramo(t, ini('j2', 'Y') + .2, ini('j2', 'Y') + 1))
}

// ===== Tu turno =====
const SIETE = ['Busca.', 'Separa.', 'Arma', 'Comprueba.', 'Raya.', 'Mide.', 'Y']
const PEDIDO = ['k4', 'k5', 'k6', 'k7']
{ SIETE.forEach((w, i) => fx('caja', ini('k2', w) - .02, .7, -.3 + i * .1, [i, 1 + i * .08])); for (const k of PEDIDO) for (let x = ini(k); x < fin(k) - .1; x += .13) fx('tecla', +x.toFixed(2), .16, Math.sin(x * 9) * .3, [Math.floor(x * 10) % 7]); fx('acierto', ini('k8') - .1, .5) }
function turno(t) {
  const s = E.turno; const pe = ini('k3') - .2
  if (t < pe) {
    // Un lote cualquiera, en blanco: puntos que se vuelven planta y luego cajas.
    const m = M('v4'); const mont = t >= ini('k2') - .1
    if (!mont) {
      const cam = orbita([0, 2, 0], mezcla(.4, .75, lineal(t, s.ini, ini('k2'))), .5, 52, 42); m.camara(cam); g.fillStyle = color.negro; g.fillRect(0, 0, W, H)
      for (let i = -12; i <= 12; i++) { linea3d(m, [[i * 3, -36], [i * 3, 36]], { c: '#2c261f', w: 2 }); linea3d(m, [[-36, i * 3], [36, i * 3]], { c: '#2c261f', w: 2 }) }
      const dib = (planta, h, a, b) => { const p = sale(t, a, a + .45), sube = tramo(t, a + .3, a + .8), al = 1 - tramo(t, b - .3, b); if (p <= 0 || al <= 0) return; g.save(); g.globalAlpha = al; relleno3d(m, planta, { alfa: .14 * p }); linea3d(m, planta, { cierra: true, hasta: p, w: 6 }); if (sube > 0) { linea3d(m, planta.map(([x, z]) => ({ x, y: h * sube, z })), { cierra: true, c: color.mostaza, w: 5 }); planta.forEach(([x, z]) => linea3d(m, [{ x, y: 0, z }, { x, y: h * sube, z }], { c: color.mostaza, w: 4 })) } g.restore() }
      const [a, b, c, d] = [ini('k1', 'edificio') - .3, ini('k1', 'casa,') - .3, ini('k1', 'biblioteca') - .35, ini('k2') - .1]
      dib([[-16, -8], [16, -8], [16, 0], [-6, 0], [-6, 10], [-16, 10]], 6.5, a, b); dib([[-5, -6], [5, -6], [5, 6], [-5, 6]], 5.5, b, c); dib([[-10, -7], [10, -7], [10, 4], [4, 4], [4, 9], [-4, 9], [-4, 4], [-10, 4]], 8, c, d)
      placa('Ahora te toca a ti', 960, 130, { px: 110, peso: 800, al: 'center', abre: tramo(t, ini('k1') + .1, ini('k1') + .7), filo: color.mostaza })
    } else {
      const I = SIETE.map((w) => ini('k2', w) - .05); let i = I.findLastIndex((x) => t >= x); if (i < 0) i = 0; const k = lineal(t, I[i], I[i + 1] ?? pe); const T = m.campus.TOWER.center
      const G = (a) => orbita([-6, 3, -14], .75 + i * .08 + k * .05, .5, 84, 42)
      if (i === 0) { m.camara({ ojo: [-14, 170 - 14 * k, -10], mira: [-14, 0, -10.01], fov: 45 }); g.fillStyle = color.negro; g.fillRect(0, 0, W, H); mapa(m, { lleno: 1 }) }
      else if (i === 1) { m.camara(G()); g.fillStyle = color.negro; g.fillRect(0, 0, W, H); mapa(m, { lleno: 1 }); muros(m, 12.4 * tramo(k, 0, .6), 1) }
      else if (i === 2) { estado({ edificios: false, torre: false, plantas: 0, escena: false, hierba: false, cielo: false, barrio: false, cerros: false, suelo: -9, sol: .6, cajas: { p: LLEGA.map((_, j) => lineal(t, I[2] + j * .05, I[2] + .5 + j * .05)) } }); pinta('v4', t, G()) }
      else if (i === 3) { estado({ edificios: false, torre: false, plantas: 0, escena: false, hierba: false, cielo: false, barrio: false, cerros: false, suelo: -9, sol: .75, pisos: { v: 'v4', abre: tramo(k, 0, .35), cuenta: lineal(k, 0, .55) } }); pinta('v4', t, G()) }
      else if (i === 4) { const p = pose('cafeteria'); pinta('v2', t, p); marcas('cafeteria', tramo(k, 0, .8), p.mapa) }
      else if (i === 5) { estado(); pinta('v4', t, poseFoto(TF.s, TF.x, 0)); ponFoto(TF.s, TF.x, 0, { corte: 1 - tramo(k, .1, .9) }) }
      else { estado({ exposicion: .55 }); pinta('v4', t, { ojo: [-10, 122, -9.5], mira: [-10, 0, -10], fov: 46 }); caminantes().forEach((h) => linea3d(m, h.slice(0, 2 + Math.floor(k * 240)), { c: '#a9d48f', w: 4, y: .4 })) }
      placa(`${i + 1}  ${['Busca', 'Separa lo medido', 'Arma con cajas', 'Comprueba', 'Raya', 'Mide', 'Deja pruebas'][i]}`, 64, 860, { px: 110, peso: 800, abre: tramo(t, I[i], I[i] + .22), filo: color.mostaza }); if (i > 3) atribucion()
    }
    return
  }
  // El pedido, escrito al ritmo de la voz, mientras la maqueta se arma detrás con cada frase.
  const f = (id) => tramo(t, ini(id), fin(id)); const cam = orbita([4, 3, -10], mezcla(1.0, 1.65, lineal(t, pe, s.fin)), .42, 96, 40); const m = M('v4'); const arm = t >= ini('k7') - .1
  if (arm) { estado({ edificios: false, torre: false, plantas: 0, escena: false, hierba: false, cielo: false, barrio: false, cerros: false, suelo: -9, sol: .45, cajas: { p: LLEGA.map((_, j) => lineal(t, ini('k7') + j * .12, ini('k7') + .6 + j * .12)) } }); pinta('v4', t, cam) } else {
    // «Para recorrerla»: una caminata en puro contorno, antes de que exista nada más.
    const an = 1 - tramo(t, ini('k5') - .3, ini('k5') + .3)
    if (an > 0) { estado({ filo: 1, color: -9, onda: 1e5, aire: 0, cielo: false }); const k = lineal(t, pe, ini('k5') + .3); pinta('v4', t, { ojo: [mezcla(40, 16, k), 1.7, mezcla(-1.2, -9.4, k)], mira: [mezcla(24, -4, k), 1.6, mezcla(10, -2, k)], fov: 60 }); negro(1 - an) } else { g.fillStyle = color.negro; g.fillRect(0, 0, W, H) } m.camara(cam)
  }
  if (t > ini('k5')) mapa(m, { alfa: arm ? .4 : .75, casas: f('k5'), lote: f('k5'), calles: f('k5'), vecinos: 0 }); if (!arm) muros(m, 12.4 * f('k6'), .8)
  const cie = tramo(t, s.fin - .5, s.fin); negro(.35 * tramo(t, pe, pe + .5)); g.save(); g.globalAlpha = tramo(t, pe, pe + .4); g.fillStyle = color.tinta; g.fillRect(64, 210, 1130, 800); g.fillStyle = color.mostaza; g.fillRect(64, 210, 1130, 9); g.restore()
  texto('Para empezar, pídeselo así a Claude Code:', 64, 160, { px: 52, alfa: tramo(t, pe, pe + .4) })
  let y = 296; let ult = null
  for (const id of PEDIDO) { const pal = L[id].pal; const ws = L[id].t.split(' '); let x = 110; ws.forEach((w, i) => { const quando = pal.length === ws.length ? pal[i][1] : ini(id) + (fin(id) - ini(id)) * i / ws.length; const an = ancho(w + ' ', 46, 400); if (x + an > 1160) { x = 110; y += 62 } if (t >= quando - .05) { texto(w, x, y, { px: 46, peso: 400 }); ult = [x + an, y] } x += an }); y += 88 }
  if (ult && Math.floor(t * 2.2) % 2 === 0 || !ult) { g.fillStyle = color.mostaza; const [x, z] = ult ?? [110, 296]; g.fillRect(x, z - 38, 24, 46) }
  placa('Está en la descripción', 1230, 900, { px: 54, peso: 800, abre: tramo(t, ini('k8') - .1, ini('k8') + .4), fondo: color.mostaza, tinta: color.tinta }); atribucion(); negro(cie)
}

// ===== Cierre =====
{ for (let k = 0; k < 3; k++) fx('paso', ini('l2') - 1.4 + k * .5, .7, k % 2 ? .15 : -.15, ['concreto', k]); fx('sonar', fin('l3') + .35, 1) }
function cierre(t) {
  g.fillStyle = color.negro; g.fillRect(0, 0, W, H); const a = fin('l3') + .35
  aviso(L.l2.t, tramo(t, ini('l2') - .05, ini('l2') + .2) * (1 - tramo(t, ini('l3') - .3, ini('l3') - .1)), { y: 600 }); aviso(L.l3.t, tramo(t, ini('l3') - .05, ini('l3') + .2) * (1 - tramo(t, a, a + .4)), { y: 600 })
  if (t > a) {
    const o = sale(t, a, a + 4) * 150; estado({ lineas: 1, onda: o, color: 0, filo: 1, centro: [46, 2] }); pinta('v4', t, ruta(t, [[a, OJO, [20, 2.4, -6], 62], [duracion, [50, 4, 3.6], [18, 3.4, -7], 58]]))
    const p = tramo(t, a + 1.0, a + 1.7); placa('La maqueta que cuenta sus errores', 960, 250, { px: 84, peso: 800, al: 'center', abre: p, filo: color.mostaza }); placa(['Plantas: © colaboradores de OpenStreetMap (ODbL)', 'Proyecto independiente, no oficial', 'Voz sintética · Música compuesta para este video'], 960, 760, { px: 38, peso: 400, al: 'center', abre: tramo(t, a + 1.4, a + 2.0) }); negro(tramo(t, duracion - .9, duracion - .1))
  }
}

const PARTES = [['oscuro', oscuro], ['soy', soy], ['buscar', buscar], ['supuesto', supuesto], ['piezas', piezas], ['comprobar', comprobar], ['rayar', rayar], ['foto', foto], ['pruebas', pruebas], ['falta', falta], ['turno', turno], ['cierre', cierre]]
export function cuadro(t) {
  let f = PARTES[0][1]
  for (const [n, h] of PARTES) if (t >= E[n].ini) f = h
  f(t)
}

/** Miniatura: la mitad izquierda de la torre es la maqueta; la derecha, la foto. */
export function portada() {
  const s = 1.6, x0 = W - 690 * s, y0 = 70 - 315 * s, corte = x0 + 347 * s; estado(); pinta('v4', 20, poseFoto(s, x0, y0))
  g.save(); g.beginPath(); g.rect(corte, 0, W, H); g.clip(); ponFoto(s, x0, y0); g.restore(); g.fillStyle = color.mostaza; g.fillRect(corte - 8, 0, 16, H)
  placa('¿FOTO', 60, 100, { px: 250, peso: 800 }); placa('O 3D?', 60, 505, { px: 250, peso: 800, fondo: '#ed333b', tinta: '#fff' }); placa('7 pasos con Claude Code', 60, 910, { px: 82, peso: 800, fondo: color.mostaza, tinta: color.tinta })
}
