/** Piezas que comparten las dos versiones: estado de la maqueta, dibujos anclados al terreno y objetos propios en 3D. */
import { M, g, W, H, color, lim, mezcla, tramo, lineal, sale, cae, trazo, texto, placa, ancho, img, pinta, version } from './motor.js'

export const vertical = version === 'reel'
/** Deja la maqueta final en un estado conocido; cada cuadro parte de aquí. */
export function estado(o = {}) {
  const m = M('v4'); const { u } = m.cine; const c = m.c; const k = m.capas
  const e = { centro: [46, 2], onda: 1e5, color: 1e5, filo: 0, lineas: 0, exposicion: 1, gris: 0, aire: 1, alto: 1e4, corte: 0, ladrillo: 1e4, suelo: 1e4, centroCapas: [-12, -8],
    edificios: true, torre: true, plantas: 1, escena: true, hierba: true, cielo: true, barrio: true, cerros: true, techos: 1, ventanas: 1, sol: 1, sombra: 1, giroSol: 0, cajas: null, pisos: null, ...o }
  u.centro.value.set(...e.centro); u.onda.value = e.onda; u.color.value = e.color; u.filo.value = e.filo; u.lineas.value = e.lineas; u.exposicion.value = e.exposicion; u.gris.value = e.gris; u.cielo.value = e.aire
  c.alto.value = e.alto; c.filo.value = e.corte; c.ladrillo.value = e.ladrillo; c.suelo.value = e.suelo; c.centro.value.set(...e.centroCapas)
  k.edificios.visible = e.edificios; k.torre.visible = e.torre; k.escena.visible = true; k.hierba.visible = e.hierba
  k.plantas.visible = e.plantas > 0; k.plantas.scale.y = Math.max(0.001, e.plantas)
  if (!m.sueltos) {
    m.sueltos = { techos: [], ventanas: [], barrio: [], cerros: [], propios: [] }
    k.edificios.traverse((x) => { if (x.name === 'techo') { x.userData.y = x.position.y; m.sueltos.techos.push(x) } if (x.name === 'ventana') { x.userData.n = x.count; m.sueltos.ventanas.push(x) } })
    k.escena.children.forEach((x) => m.sueltos[x.name === 'vecino' ? 'barrio' : x.name === 'cerros' ? 'cerros' : 'propios'].push(x))
    m.cielo = m.scene.children.find((x) => x.name === 'cielo'); m.sol = m.scene.children.find((x) => x.name === 'luces').children[0]
    m.sol0 = m.sol.position.clone(); m.fondo0 = m.scene.background.clone(); m.niebla = m.scene.fogNode
  }
  const s = m.sueltos
  s.techos.forEach((x, i) => { const p = lim(e.techos * s.techos.length * 0.5 - i * 0.5 + (e.techos >= 1 ? 9 : 0)); x.visible = p > 0; x.position.y = x.userData.y + (1 - cae(p, 0, 1)) * 16 })
  s.ventanas.forEach((x) => { x.count = Math.round(x.userData.n * e.ventanas); x.visible = x.count > 0 })
  s.barrio.forEach((x) => { x.visible = e.barrio }); s.cerros.forEach((x) => { x.visible = e.cerros }); s.propios.forEach((x) => { x.visible = e.escena })
  m.cielo.visible = e.cielo; m.bruma.value = e.cielo ? 1 : 0; m.scene.background.set(e.cielo ? m.fondo0 : 0x0b0907)
  m.sol.intensity = 3.3 * e.sol; m.sol.shadow.intensity = e.sombra
  m.sol.position.copy(m.sol0)
  if (e.giroSol) { const a = e.giroSol; const [x, z] = [m.sol0.x + 18, m.sol0.z + 8]; m.sol.position.set(-18 + x * Math.cos(a) - z * Math.sin(a), m.sol0.y * (1 - 0.72 * Math.min(1, Math.abs(a) / 1.1)), -8 + x * Math.sin(a) + z * Math.cos(a)) }
  propios(m, e)
  const firma = JSON.stringify([e.plantas, e.escena, e.techos, e.ventanas, e.edificios, e.torre, e.giroSol, e.alto, e.cajas, e.pisos, e.barrio, e.extra])
  if (firma !== m.firma) { m.sol.shadow.needsUpdate = true; m.firma = firma }
  return m
}

// ---------- Objetos propios en la escena ----------
function propios(m, e) {
  const { THREE: T, campus: c } = m
  if (!m.taller) {
    m.taller = new T.Group(); m.scene.add(m.taller)
    const barro = new T.MeshStandardNodeMaterial({ color: 0xcfc4b0, roughness: 0.95 })
    m.cajas = c.BUILDINGS.flatMap((b, bi) => b.volumes.map((v) => {
      const alto = c.heightOf(b, v); const eje = new T.Group(); eje.position.set(b.frame.origin.x, 0, b.frame.origin.z)
      const caja = new T.Mesh(new T.BoxGeometry(v.u[1] - v.u[0], alto, v.v[1] - v.v[0]), barro)
      caja.position.set((v.u[0] + v.u[1]) / 2, alto / 2, (v.v[0] + v.v[1]) / 2); caja.userData.y = alto / 2
      caja.castShadow = caja.receiveShadow = true; eje.add(caja); eje.visible = false; m.taller.add(eje)
      return { eje, caja, angulo: b.frame.angle, edificio: bi }
    }))
    const cil = new T.Mesh(new T.CylinderGeometry(3.5, 3.5, 13.9, 48), barro); const eje = new T.Group(); eje.position.set(c.TOWER.center.x, 0, c.TOWER.center.z)
    cil.position.y = cil.userData.y = 6.95; cil.castShadow = cil.receiveShadow = true; eje.add(cil); eje.visible = false; m.taller.add(eje)
    m.cajas.push({ eje, caja: cil, angulo: 0, edificio: 4 })
    m.pisos = {}
  }
  // cajas: lista de [llegada 0→1 de cada pieza], y cuánto han girado hacia su ángulo real.
  m.cajas.forEach((x, i) => {
    const p = e.cajas?.p[i] ?? 0; x.eje.visible = p > 0
    x.eje.rotation.y = -x.angulo * (e.cajas?.giro?.[x.edificio] ?? 1)
    x.caja.position.y = x.caja.userData.y + (1 - cae(p, 0, 1)) * 34
  })
  for (const v of Object.keys(m.pisos)) m.pisos[v].grupo.visible = e.pisos?.v === v
  if (e.pisos) placas(m, e.pisos)
}
/** Las placas de piso salen de los datos de cada versión de la maqueta: una por volumen y por nivel. */
export function datosPisos(v) {
  const c = M(v).campus; const lista = []
  for (const b of c.BUILDINGS) for (const w of b.volumes) for (let n = 0; n < w.floors; n++) {
    const forma = n === 0 && c.atGround ? c.atGround(w) : w
    lista.push({ b, w: forma, n, area: c.area(c.volumeOutline(b, forma)), y: n * b.floorHeight, biblioteca: b.id === 'bloque-b' && w.u[0] === 6 })
  }
  return lista.sort((p, q) => p.n - q.n)
}
function placas(m, { v, abre = 0, cuenta = 1, quita = 0 }) {
  const { THREE: T } = m
  if (!m.pisos[v]) {
    const grupo = new T.Group(); m.taller.add(grupo)
    const lista = datosPisos(v).map((d) => {
      const mat = new T.MeshStandardNodeMaterial({ color: 0xcfc4b0, roughness: 0.9 }); const eje = new T.Group()
      eje.position.set(d.b.frame.origin.x, 0, d.b.frame.origin.z); eje.rotation.y = -d.b.frame.angle
      const x = new T.Mesh(new T.BoxGeometry(d.w.u[1] - d.w.u[0] - 0.12, 0.42, d.w.v[1] - d.w.v[0] - 0.12), mat)
      x.position.set((d.w.u[0] + d.w.u[1]) / 2, 0, (d.w.v[0] + d.w.v[1]) / 2); x.castShadow = x.receiveShadow = true; eje.add(x); grupo.add(eje)
      return { ...d, x, mat }
    })
    m.pisos[v] = { grupo, lista, total: lista.reduce((s, d) => s + d.area, 0) }
  }
  const { grupo, lista } = m.pisos[v]; grupo.visible = true
  lista.forEach((d, i) => {
    const contado = lim(cuenta * lista.length - i)
    d.x.position.y = 0.25 + d.y * (0.16 + abre * 1.75)
    const extra = d.biblioteca && d.n === 1 ? quita : 0
    d.x.position.y += extra * 26; d.x.visible = extra < 1
    d.mat.color.set(0x5d5347).lerp(new T.Color(d.biblioteca && d.n === 1 && quita > 0 ? 0xe2382f : 0xf3dfb4), contado)
    d.mat.emissive = d.mat.emissive ?? new T.Color(); d.mat.emissive.set(0xe3a72f).multiplyScalar(contado > 0 && contado < 1 ? 0.5 : 0)
  })
}
export const areaContada = (v, cuenta) => { const l = datosPisos(v); let s = 0; l.forEach((d, i) => { s += d.area * lim(cuenta * l.length - i) }); return s }

// ---------- Dibujo anclado al terreno ----------
/** Proyecta una polilínea del suelo cortándola contra el plano de la cámara. */
export function suelo(m, puntos, y = 0.05, cierra = false) {
  const c = m.view.camera; const V = m.THREE.Vector3
  const vista = (cierra ? [...puntos, puntos[0]] : puntos).map((p) => new V(p.x ?? p[0], p.y ?? y, p.z ?? p[1]).applyMatrix4(c.matrixWorldInverse))
  const sal = []; let act = []
  const aPantalla = (v) => { const q = v.clone().applyMatrix4(c.projectionMatrix); return [(q.x * 0.5 + 0.5) * W, (0.5 - q.y * 0.5) * H] }
  const L = -0.3
  for (let i = 0; i < vista.length; i++) {
    const b = vista[i], a = vista[i - 1]
    if (a && (a.z < L) !== (b.z < L)) { const k = (L - a.z) / (b.z - a.z); const x = a.clone().lerp(b, k); act.push(aPantalla(x)); if (a.z < L) { sal.push(act); act = [] } }
    if (b.z < L) act.push(aPantalla(b))
  }
  if (act.length > 1) sal.push(act)
  return sal
}
export const linea3d = (m, puntos, o = {}) => suelo(m, puntos, o.y ?? 0.05, o.cierra).forEach((p) => trazo(p, o))
export function relleno3d(m, puntos, { c = color.cal, alfa = 1, y = 0.05 } = {}) {
  const p = suelo(m, puntos, y, true).flat(); if (p.length < 3 || alfa <= 0) return
  g.save(); g.globalAlpha *= alfa; g.fillStyle = c; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.fill(); g.restore()
}
/** Cota: línea entre dos puntos del espacio, con topes y cifra. */
export function cota(m, a, b, letrero, { c = color.mostaza, p = 1, px = 46, lado = 1, punteado = null, w = 5 } = {}) {
  if (p <= 0) return
  const [A, B] = [m.proyecta(...a), m.proyecta(...b)]; if (A.detras || B.detras) return
  const [x1, y1, x2, y2] = [A.x, A.y, mezcla(A.x, B.x, p), mezcla(A.y, B.y, p)]
  const n = Math.hypot(x2 - x1, y2 - y1) || 1; const [nx, ny] = [-(y2 - y1) / n * 16, (x2 - x1) / n * 16]
  trazo([[x1, y1], [x2, y2]], { c, w, punteado }); trazo([[x1 - nx, y1 - ny], [x1 + nx, y1 + ny]], { c, w }); trazo([[x2 - nx, y2 - ny], [x2 + nx, y2 + ny]], { c, w })
  if (letrero) placa(letrero, (x1 + x2) / 2 + lado * 26, (y1 + y2) / 2 - px * 0.7, { px, al: lado > 0 ? 'left' : 'right', alfa: tramo(p, 0.5, 1) })
}
/** Un letrero con su tallo, clavado en un punto del espacio. */
export function rotulo(m, [x, y, z], s, { p = 1, px = 38, sube = 60, fondo = color.tinta, tinta = color.cal, dx = 0, filo = null } = {}) {
  if (p <= 0) return
  const q = m.proyecta(x, y, z); if (q.detras) return
  const h = sube * sale(p, 0, 0.6)
  trazo([[q.x, q.y], [q.x + dx, q.y - h]], { c: fondo === color.tinta ? color.cal : fondo, w: 3 })
  g.save(); g.fillStyle = fondo === color.tinta ? color.cal : fondo; g.fillRect(q.x - 5, q.y - 5, 10, 10); g.restore()
  const alto = px * (1.24 + 0.38) * (Array.isArray(s) ? 1 + (s.length - 1) * 0.76 : 1)
  placa(s, q.x + dx, q.y - h - alto, { px, al: 'center', fondo, tinta, abre: tramo(p, 0.25, 1), filo })
}
/** Círculo a mano alzada, como el de un marcador. */
export function garabato(x, y, rx, ry, p, { c = '#ed333b', w = 9, semilla = 1 } = {}) {
  const pts = Array.from({ length: 74 }, (_, i) => { const a = -2.2 + (i / 73) * 7.1; const k = 1 + 0.045 * Math.sin(a * 2.3 + semilla) + i * 0.0011; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] })
  trazo(pts, { c, w, hasta: p })
}

// ---------- Las marcas reales sobre la captura ----------
export const MARCAS = await (await fetch('../datos/trazos.json')).json()
/** Cámaras recuperadas con cine/ajusta.mjs: [x, y, z, rumbo, cabeceo, foco, desvíoX, desvíoY]. */
export const POSES = await (await fetch('../datos/poses.json')).json()
/** Cámara que reproduce la captura `n`, encajada a lo ancho (o a lo alto en vertical, centrada en `cx`). */
export function pose(n, { cx = 0.5, cy = n === 'biblioteca' ? 1 : 0.5, zoom = 1 } = {}) {
  const [x, y, z, r, k, foco, dx, dy] = POSES[n]; const { w, h } = MARCAS[n]
  const esc = Math.max(W / w, H / h) * zoom       // píxeles de video por píxel de captura
  const f = foco * h * esc                         // distancia focal en píxeles de video
  // Centro óptico en la captura → en el cuadro.
  const ox = (0.5 - dx / 2) * w, oy = (0.5 + dy / 2) * h
  const x0 = lim(cx * w * esc - W / 2, 0, w * esc - W), y0 = (h * esc - H) * cy
  const [px, py] = [ox * esc - x0, oy * esc - y0]
  return { ojo: [x, y, z], mira: [x + Math.sin(r) * Math.cos(k), y + Math.sin(k), z - Math.cos(r) * Math.cos(k)], fov: 2 * Math.atan(H / 2 / f) * 180 / Math.PI,
    lente: [1 - 2 * px / W, 2 * py / H - 1], mapa: { esc, x0, y0 } }
}
const lienzos = {}
export function marcas(n, p, mapa, alfa = 1) {
  if (p <= 0 || alfa <= 0) return
  const im = img(`trazo-${n}.png`); const d = MARCAS[n]
  if (!lienzos[n]) {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(im, 0, 0)
    lienzos[n] = { c, k, d: k.getImageData(0, 0, c.width, c.height) }
  }
  const L = lienzos[n]; const s = L.d.data; const o = L.k.createImageData(L.c.width, L.c.height); const q = o.data; const tope = p * 256
  for (let i = 0; i < s.length; i += 4) if (s[i + 3] && s[i] <= tope) { const az = s[i + 1] > 128; q[i] = az ? 40 : 237; q[i + 1] = az ? 120 : 51; q[i + 2] = az ? 225 : 59; q[i + 3] = s[i + 3] }
  L.k.putImageData(o, 0, 0)
  g.save(); g.globalAlpha = alfa; g.imageSmoothingQuality = 'high'
  const pone = (dx, dy) => g.drawImage(L.c, d.x * mapa.esc - mapa.x0 + dx, d.y * mapa.esc - mapa.y0 + dy, im.width * mapa.esc, im.height * mapa.esc)
  // Se engrosa un poco: el trazo original se pierde en la pantalla de un celular.
  g.shadowColor = '#fff'; g.shadowBlur = 9; pone(0, 0); pone(0, 0); g.shadowBlur = 0; g.shadowColor = 'transparent'
  for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1.4, 1.4], [1.4, -1.4], [0, 0]]) pone(a, b)
  g.restore()
  if (p < 1 && alfa === 1) {
    const pl = d.pluma.reduce((a, b) => (b[0] <= p ? b : a), d.pluma[0])
    const [x, y] = [pl[1] * mapa.esc - mapa.x0, pl[2] * mapa.esc - mapa.y0]
    g.save(); g.fillStyle = '#fff'; g.strokeStyle = color.tinta; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y + 38); g.lineTo(x + 20, y + 24); g.lineTo(x + 36, y + 22); g.closePath(); g.fill(); g.stroke(); g.restore()
  }
}
/** El aviso de la maqueta: lo mismo que oye quien usa la voz. */
export function aviso(s, p = 1, { px = vertical ? 50 : 46, y = vertical ? 1000 : 900, max = vertical ? 860 : 1500 } = {}) {
  if (p <= 0) return
  const filas = []; let f = ''
  for (const w of s.split(' ')) { if (ancho(`${f} ${w}`.trim(), px, 400) > max) { filas.push(f); f = w } else f = `${f} ${w}`.trim() }
  filas.push(f)
  placa(filas, W / 2 - (vertical ? 27 : 0), y - filas.length * px * 1.24, { px, peso: 400, al: 'center', alfa: p, fondo: '#2a231c' })
}
export const atribucion = (alfa = 1) => placa('Plantas: © colaboradores de OpenStreetMap', W - 24, H - 56, { px: 22, peso: 400, al: 'right', fondo: color.cal, tinta: color.tinta, alfa: alfa * 0.92, pad: 0.35 })

// ---------- La foto de la torre ----------
/** Cámara recuperada para la foto (960 × 1280). Aquí solo se usan sus primeras 690 columnas. */
export const FOTO = { ojo: [-42.4, 4.5, -17.5], rumbo: 1.21, cabeceo: 0.09, fov: 57.4, w: 960, h: 1280, util: 690 }
const haciaDonde = ([x, y, z], r, k) => [x + Math.sin(r) * Math.cos(k), y + Math.sin(k), z - Math.cos(r) * Math.cos(k)]
FOTO.mira = haciaDonde(FOTO.ojo, FOTO.rumbo, FOTO.cabeceo)
/** La misma cámara, con la foto dibujada a escala `s` desde (x0, y0) del cuadro. */
export function poseFoto(s, x0, y0) {
  const f = (FOTO.h / 2 / Math.tan(FOTO.fov * Math.PI / 360)) * s
  return { ojo: FOTO.ojo, mira: FOTO.mira, fov: 2 * Math.atan(H / 2 / f) * 180 / Math.PI, near: 7, lente: [1 - 2 * (x0 + 480 * s) / W, 2 * (y0 + 640 * s) / H - 1] }
}
export const ponFoto = (s, x0, y0, { alfa = 1, corte = 1 } = {}) => {
  if (alfa <= 0 || corte <= 0) return
  g.save(); g.globalAlpha = alfa; g.imageSmoothingQuality = 'high'; const w = FOTO.util * corte; g.drawImage(img('foto.jpg'), 0, 0, w, FOTO.h, x0, y0, w * s, FOTO.h * s); g.restore()
}
/** Mezcla dos cámaras, con su desvío de lente. */
export const entre = (a, b, k) => ({ ojo: mezcla(a.ojo, b.ojo, k), mira: mezcla(lejos(a), lejos(b), k), fov: Math.exp(mezcla(Math.log(a.fov), Math.log(b.fov), k)), lente: mezcla(a.lente ?? [0, 0], b.lente ?? [0, 0], k), near: mezcla(a.near ?? 0.15, b.near ?? 0.15, k) })
const lejos = ({ ojo, mira }) => { const d = mira.map((v, i) => v - ojo[i]); const n = Math.hypot(...d); return ojo.map((v, i) => v + d[i] / n * 25) }
export const DIST = 5.5
/** Dibuja una cámara de fotos esquemática: cuerpo y cono de vista. */
export function camarita(m, ojo, mira, { c = color.mostaza, d = 2.6, w = 5, alfa = 1 } = {}) {
  const { THREE: T } = m; const o = new T.Vector3(...ojo); const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(o, new T.Vector3(...mira), new T.Vector3(0, 1, 0)))
  const P = (x, y, z) => { const v = new T.Vector3(x, y, z).applyQuaternion(q).add(o); return { x: v.x, y: v.y, z: v.z } }
  const hh = d * Math.tan(FOTO.fov * Math.PI / 360), hw = hh * 0.75; const e = [P(-hw, hh, -d), P(hw, hh, -d), P(hw, -hh, -d), P(-hw, -hh, -d)]
  g.save(); g.globalAlpha *= alfa; e.forEach((x) => linea3d(m, [P(0, 0, 0), x], { c, w })); linea3d(m, e, { c, w, cierra: true })
  const s = m.proyecta(...ojo); if (!s.detras) { g.fillStyle = c; g.beginPath(); g.arc(s.x, s.y, w * 2.6, 0, 7); g.fill() } g.restore()
}
/** Puntos de la torre y del Bloque A que se reconocen en la foto, en metros. */
export function puntosFoto(m) {
  const c = m.campus; const { x, z } = c.TOWER.center; const [dx, dz] = [x - FOTO.ojo[0], z - FOTO.ojo[2]]; const n = Math.hypot(dx, dz); const r = 3.5
  const lado = (s, y) => [x + s * (dz / n) * r, y, z - s * (dx / n) * r]
  const A = c.BUILDINGS[1]; const esquinas = A.volumes.flatMap((v) => c.volumeOutline(A, v).flatMap((p) => [[p.x, 12.4, p.z], [p.x, 0.05, p.z]]))
  const cam = poseFoto(1, 0, 0); m.camara(cam)
  return { cuello: [lado(1, 13.9), lado(-1, 13.9), lado(1, 11.9), lado(-1, 11.9), lado(1, 9.5)], esquinas, cam }
}

// ---------- Los 48 caminantes de la prueba ----------
let huellas
/** La misma prueba del repositorio: 48 rumbos, 30 segundos corriendo cada uno, con el caminante real de la maqueta. */
export function caminantes() {
  if (huellas) return huellas
  const { Walker, pt } = M('v4').campus
  huellas = Array.from({ length: 48 }, (_, i) => {
    const w = new Walker(); w.position = pt(26, -10); w.heading = (i / 48) * Math.PI * 2; const p = [[26, -10]]
    for (let k = 1; k <= 1800; k++) { w.update({ forward: 1, right: 0, run: true }, 1 / 60); if (k % 6 === 0) p.push([w.position.x, w.position.z]) }
    return p
  })
  return huellas
}

/** La foto como tarjeta en el espacio, a `d` metros de su cámara: malla de triángulos con la perspectiva correcta. */
export function fotoEnEspacio(m, { d = DIST, alfa = 1, ojo = FOTO.ojo, mira = FOTO.mira } = {}) {
  if (alfa <= 0) return
  const { THREE: T } = m; const o = new T.Vector3(...ojo); const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(o, new T.Vector3(...mira), new T.Vector3(0, 1, 0))); const im = img('foto.jpg')
  const k = 2 * d * Math.tan(FOTO.fov * Math.PI / 360) / FOTO.h; const [nx, ny] = [14, 26]; const P = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [u, v] = [FOTO.util * i / nx, FOTO.h * j / ny]; const w = new T.Vector3((u - 480) * k, (640 - v) * k, -d).applyQuaternion(q).add(o); const r = m.proyecta(w.x, w.y, w.z); if (r.detras) return; P.push([u, v, r.x, r.y]) }
  const tri = (a, b, c) => {
    const [cx, cy] = [(a[2] + b[2] + c[2]) / 3, (a[3] + b[3] + c[3]) / 3]; const e = (z) => { const [x, y] = [z[2] - cx, z[3] - cy]; const n = Math.hypot(x, y) || 1; return [z[2] + x / n * .8, z[3] + y / n * .8] }
    const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); const f = (n) => { const X = ((b[n] - a[n]) * (c[1] - a[1]) - (c[n] - a[n]) * (b[1] - a[1])) / D, Y = ((c[n] - a[n]) * (b[0] - a[0]) - (b[n] - a[n]) * (c[0] - a[0])) / D; return [X, Y, a[n] - X * a[0] - Y * a[1]] }
    const [X, Y] = [f(2), f(3)]; g.save(); g.beginPath(); [a, b, c].forEach((z, i) => (i ? g.lineTo(...e(z)) : g.moveTo(...e(z)))); g.clip(); g.transform(X[0], Y[0], X[1], Y[1], X[2], Y[2]); g.drawImage(im, 0, 0); g.restore()
  }
  g.save(); g.globalAlpha *= alfa
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; tri(P[a], P[a + 1], P[a + nx + 1]); tri(P[a + 1], P[a + nx + 2], P[a + nx + 1]) }
  trazo([P[0], P[nx], P.at(-1), P[ny * (nx + 1)]].map((z) => [z[2], z[3]]), { cierra: true, w: 5 }); g.restore()
}

// ---------- Escenografía que usan las dos versiones ----------
export function eco(x, y, t, t0, dir) {
  // Ondas que llegan desde donde está el lugar nombrado.
  for (let k = 0; k < 4; k++) {
    const p = lineal(t, t0 + k * 0.42, t0 + 2.4 + k * 0.42); if (p <= 0 || p >= 1) continue
    g.save(); g.globalAlpha = (1 - p) ** 1.6 * 0.95; g.strokeStyle = color.mostaza; g.lineWidth = 5 - 3 * p; g.beginPath()
    if (dir === 0) g.ellipse(x, y, 30 + p * 430, 12 + p * 150, 0, 0, 7); else g.ellipse(x, y, 40 + p * 420, 60 + p * 480, 0, dir < 0 ? -1.2 : Math.PI - 1.2, dir < 0 ? 1.2 : Math.PI + 1.2)
    g.stroke(); g.restore()
  }
}
const osm = await (await fetch('../taller/maquetas/v4/src/campus/osm.json')).json()
export const VIAS = Object.entries(osm.ways).map(([id, w]) => ({ id, p: w.points, calle: !!w.kind.highway, casa: !!w.kind.building }))
export const PROPIOS = ['1356055261', '1356055258', '1356055259', '1356055260']
const LOTE_OSM = osm.ways['290627388']?.points
export const PUNTOS = VIAS.flatMap((v) => v.p.map((q) => [...q, Math.hypot(q[0] + 10, q[1] + 8)])).sort((a, b) => a[2] - b[2])
export const via = (id) => osm.ways[id].points
/** Las líneas del mapa, sobre el terreno. Cada grupo tiene su propio avance. */
export function mapa(m, { lote = 1, casas = 1, calles = 1, vecinos = 1, alfa = 1, w = 1, lleno = 0 }) {
  g.save(); g.globalAlpha = alfa
  if (calles > 0) for (const v of VIAS) if (v.calle) linea3d(m, v.p, { c: '#8a7f6e', w: 3 * w, hasta: calles })
  if (vecinos > 0) for (const v of VIAS) if (v.casa && !PROPIOS.includes(v.id) && v.id !== '1356055263') linea3d(m, v.p, { c: '#5f574b', w: 2.5 * w, hasta: vecinos })
  if (lote > 0 && LOTE_OSM) linea3d(m, LOTE_OSM, { c: color.mostaza, w: 6 * w, hasta: lote })
  PROPIOS.forEach((id, i) => { const p = lim(casas * 4 - i); if (lleno) relleno3d(m, via(id), { alfa: 0.16 * lleno * p }); linea3d(m, via(id), { c: color.cal, w: 6 * w, hasta: p }) })
  g.restore()
}
export function muros(m, alto, p, o = {}) {
  // Paredes supuestas: contorno punteado que sube desde la planta del mapa.
  const c = m.campus; for (const b of c.BUILDINGS) for (const v of b.volumes) {
    const q = c.volumeOutline(b, v); const h = Math.min(alto, c.heightOf(b, v)); if (h <= 0.05) continue
    g.save(); g.globalAlpha = p; linea3d(m, q.map((r) => ({ x: r.x, y: h, z: r.z })), { c: color.mostaza, w: 3.5, punteado: [14, 10], cierra: true, ...o })
    for (const r of q) linea3d(m, [{ x: r.x, y: 0, z: r.z }, { x: r.x, y: h, z: r.z }], { c: color.mostaza, w: 3, punteado: [14, 10], ...o }); g.restore()
  }
}
/** Cambia de una maqueta a otra con una cortina vertical, sin mover la cámara. */
export function cortina(t, a, b, k, cam) {
  if (k <= 0) return pinta(a, t, cam)
  if (b === 'v4') estado()
  if (k >= 1) return pinta(b, t, cam)
  pinta(a, t, cam); const x = W * k; g.save(); g.beginPath(); g.rect(0, 0, x, H); g.clip(); pinta(b, t, cam); g.restore(); g.fillStyle = color.mostaza; g.fillRect(x - 5, 0, 10, H)
}
