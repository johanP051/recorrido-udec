/** Compositor: pide cuadros a las cuatro maquetas (cada una en su iframe) y dibuja encima con Canvas 2D. Todo depende solo del tiempo. */
const q = new URLSearchParams(location.search)
export const version = q.get('version') ?? 'youtube'
export const [W, H] = version === 'reel' ? [1080, 1920] : [1920, 1080]
export const FPS = 30
const SS = q.get('ss') ?? '1.5'
export const color = { cal: '#f3ecdf', tinta: '#1f1a15', ladrillo: '#8f3a1c', mostaza: '#e3a72f', linea: '#cbbfa9', negro: '#0b0907', rojo: '#e2382f' }

export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mezcla = (a, b, t) => Array.isArray(a) ? a.map((n, i) => n + (b[i] - n) * t) : a + (b - a) * t
/** Avance 0→1 entre dos instantes, con entrada y salida suaves. */
export const tramo = (t, a, b) => { const x = lim((t - a) / Math.max(1e-6, b - a)); return x * x * x * (x * (x * 6 - 15) + 10) }
export const lineal = (t, a, b) => lim((t - a) / Math.max(1e-6, b - a))
export const sale = (t, a, b) => 1 - (1 - lineal(t, a, b)) ** 3
/** Caída con un rebote corto, para lo que pesa. */
export const cae = (t, a, d = 0.55) => { const x = lim((t - a) / d); return x < 0.62 ? (x / 0.62) ** 2 : 1 - 0.07 * Math.sin(((x - 0.62) / 0.38) * Math.PI) }

const datos = await (await fetch(`../datos/tiempos-${version}.json`)).json()
export const duracion = datos.duracion
export const lineas = Object.fromEntries(datos.lineas.map((l) => [l.id, l]))
export const todas = datos.lineas
export const escenas = Object.fromEntries(datos.escenas.map((e) => [e.escena, e]))
/** Instante de una línea del guion; con `palabra`, el de esa palabra. */
export const ini = (id, palabra) => {
  const l = lineas[id]
  if (!palabra) return l.ini
  const limpia = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
  const p = l.pal.find(([w]) => limpia(w) === limpia(palabra))
  if (!p) throw new Error(`«${palabra}» no está en ${id}`)
  return p[1]
}
export const fin = (id) => lineas[id].fin

const lienzo = document.getElementById('c')
lienzo.width = W; lienzo.height = H
export const g = lienzo.getContext('2d', { willReadFrequently: true })

// ---------- Maquetas ----------
const marcos = {}
export async function maqueta(v) {
  if (marcos[v]) return marcos[v]
  const f = document.createElement('iframe')
  f.width = W; f.height = H; f.style.width = `${W}px`; f.style.height = `${H}px`
  f.src = `publico/${v}/director.html?ss=${SS}`
  document.body.append(f)
  for (let i = 0; i < 1200 && !f.contentWindow?.M; i++) await new Promise((r) => setTimeout(r, 50))
  if (!f.contentWindow.M) throw new Error(`no cargó ${v}`)
  return (marcos[v] = f.contentWindow.M)
}
/** Descarga las maquetas que un tramo no usa: cada una ocupa memoria de video. */
export function solo(vs) {
  for (const v of Object.keys(marcos)) if (!vs.includes(v)) {
    const m = marcos[v]; delete marcos[v]; const gl = m.view.renderer.domElement.getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext()
    for (const f of document.querySelectorAll('iframe')) if (f.contentWindow?.M === m) f.remove()
  }
}
/** Versiones que usan las escenas entre dos instantes. */
export const usan = (tabla, a, b) => [...new Set(datos.escenas.filter((e) => e.ini <= b + .1 && e.fin >= a - .1).flatMap((e) => tabla[e.escena] ?? ['v4']))]
export const M = (v) => { if (!marcos[v]) throw new Error(`falta precargar ${v}`); return marcos[v] }

/** Recorrido de cámara por puntos clave: [segundo, ojo, mira, campo]. Curva suave que pasa por todos. */
export function ruta(t, claves) {
  const n = claves.length
  if (t <= claves[0][0]) return cam(claves[0])
  if (t >= claves[n - 1][0]) return cam(claves[n - 1])
  const i = claves.findIndex((k, j) => t < claves[j + 1][0])
  const [k0, k1, k2, k3] = [claves[Math.max(0, i - 1)], claves[i], claves[i + 1], claves[Math.min(n - 1, i + 2)]]
  const h = k2[0] - k1[0]; const x = (t - k1[0]) / h
  const plano = (k) => [...k[1], ...k[2], Math.log(k[3] ?? 45)]
  const [p0, p1, p2, p3] = [k0, k1, k2, k3].map(plano)
  const v = p1.map((_, j) => {
    // En los extremos la cámara parte y llega quieta.
    const m1 = i === 0 ? 0 : ((p2[j] - p0[j]) / (k2[0] - k0[0])) * h
    const m2 = i === n - 2 ? 0 : ((p3[j] - p1[j]) / (k3[0] - k1[0])) * h
    const x2 = x * x, x3 = x2 * x
    return (2 * x3 - 3 * x2 + 1) * p1[j] + (x3 - 2 * x2 + x) * m1 + (-2 * x3 + 3 * x2) * p2[j] + (x3 - x2) * m2
  })
  return { ojo: v.slice(0, 3), mira: v.slice(3, 6), fov: Math.exp(v[6]) }
}
const cam = (k) => ({ ojo: k[1], mira: k[2], fov: k[3] ?? 45 })
/** Cámara en órbita: ángulo como en la maqueta (0 = desde el sur, crece al oriente). */
export const orbita = (centro, angulo, alto, lejos, fov = 45) => ({
  ojo: [centro[0] + Math.sin(angulo) * Math.cos(alto) * lejos, centro[1] + Math.sin(alto) * lejos, centro[2] + Math.cos(angulo) * Math.cos(alto) * lejos], mira: centro, fov })

/** Dibuja la maqueta `v` completa sobre el cuadro. */
export function pinta(v, t, camara, { alfa = 1, x = 0, y = 0, w = W, h = H } = {}) {
  const m = M(v); m.camara(camara)
  const c = m.pinta(t)
  if (alfa <= 0) return m
  g.save(); g.globalAlpha = alfa; g.imageSmoothingQuality = 'high'; g.drawImage(c, x, y, w, h); g.restore()
  return m
}

// ---------- Dibujo ----------
export const letra = (px, peso = 700) => { g.font = `${peso} ${px}px Atk`; return px }
export function texto(s, x, y, { px = 48, peso = 700, tinta = color.cal, al = 'left', alfa = 1, base = 'alphabetic' } = {}) {
  g.save(); letra(px, peso); g.globalAlpha *= alfa; g.fillStyle = tinta; g.textAlign = al; g.textBaseline = base; g.fillText(s, x, y); g.restore()
}
export const ancho = (s, px, peso = 700) => { g.save(); letra(px, peso); const w = g.measureText(s).width; g.restore(); return w }
/** Placa de señalización: el mismo recuadro de tinta que usa la maqueta. */
export function placa(s, x, y, { px = 40, peso = 700, al = 'left', fondo = color.tinta, tinta = color.cal, alfa = 1, filo = null, pad = 0.42, abre = 1 } = {}) {
  if (alfa <= 0 || abre <= 0) return null
  const filas = Array.isArray(s) ? s : [s]
  const w = Math.max(...filas.map((f) => ancho(f, px, peso))) + px * pad * 2
  const h = filas.length * px * 1.24 + px * pad * 0.9
  const x1 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x
  const x0 = w < W - 32 ? lim(x1, 16, W - w - 16) : x1   // nunca se sale del cuadro
  g.save(); g.globalAlpha *= alfa
  g.beginPath(); g.rect(x0, y, w * abre, h); g.clip()
  g.fillStyle = fondo; g.fillRect(x0, y, w, h)
  if (filo) { g.fillStyle = filo; g.fillRect(x0, y, w, Math.max(5, px * 0.14)) }
  filas.forEach((f, i) => texto(f, x0 + px * pad, y + px * (pad * 0.45 + 0.98 + i * 1.24), { px, peso, tinta }))
  g.restore()
  return { x: x0, y, w, h }
}
export function trazo(puntos, { c = color.cal, w = 4, hasta = 1, punteado = null, alfa = 1, cierra = false } = {}) {
  const p = cierra ? [...puntos, puntos[0]] : puntos
  if (p.length < 2 || hasta <= 0 || alfa <= 0) return
  let total = 0; const L = [0]
  for (let i = 1; i < p.length; i++) L.push((total += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])))
  const meta = total * lim(hasta)
  g.save(); g.globalAlpha *= alfa; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'
  if (punteado) g.setLineDash(punteado)
  g.beginPath(); g.moveTo(...p[0])
  for (let i = 1; i < p.length; i++) {
    if (L[i] <= meta) { g.lineTo(...p[i]); continue }
    const k = (meta - L[i - 1]) / (L[i] - L[i - 1])
    g.lineTo(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k); break
  }
  g.stroke(); g.restore()
}
export const negro = (alfa, c = color.negro) => { if (alfa > 0) { g.save(); g.globalAlpha = lim(alfa); g.fillStyle = c; g.fillRect(0, 0, W, H); g.restore() } }
const imagenes = {}
export async function carga(nombre) { if (imagenes[nombre]) return imagenes[nombre]; const i = new Image(); i.src = `publico/img/${nombre}`; await i.decode(); return (imagenes[nombre] = i) }
export const img = (n) => imagenes[n]

await Promise.all([400, 700, 800].map((p) => document.fonts.load(`${p} 20px Atk`)))
