import { BoxGeometry, CanvasTexture, Group, Mesh, MeshLambertNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, SRGBColorSpace } from 'three/webgpu'
import { BLEACHERS, COURT_FENCES, COURTS, SHED } from '../campus/structures.ts'
import { createRng } from '../campus/rng.ts'
import type { Materials } from './buildings.ts'
import { bar, block, boxes, framed } from './pieces.ts'

const [LENGTH, WIDTH] = [COURTS.u[1], COURTS.v[1]]
const CENTERS = [LENGTH / 4, (LENGTH * 3) / 4]
const END = 14.2

/** Colores de las fotos: naranja y verde limón se turnan entre el centro y las zonas de cada cancha. */
function paint(): Mesh {
  const px = 32
  const canvas = document.createElement('canvas')
  canvas.width = LENGTH * px
  canvas.height = WIDTH * px
  const ctx = canvas.getContext('2d')!
  ctx.scale(px, px)
  ctx.fillStyle = '#44615a'
  ctx.fillRect(0, 0, LENGTH, WIDTH)
  const [orange, lime] = ['#bf8d4a', '#87964a']
  const arc = (y: number, r: number, from: number, to: number) => { ctx.beginPath(); ctx.arc(0, y, r, from, to); ctx.stroke() }
  CENTERS.forEach((cx, i) => {
    const [middle, zones, field] = i ? [lime, orange, '#35705a'] : [orange, lime, '#476f64']
    ctx.save()
    ctx.translate(cx, WIDTH / 2)
    ctx.fillStyle = field
    ctx.fillRect(-7, -14, 14, 28)
    ctx.fillStyle = middle
    ctx.fillRect(-4.5, -9, 9, 18)
    ctx.fillStyle = zones
    for (const z of [-14, 8.2]) ctx.fillRect(-2.45, z, 4.9, 5.8)
    ctx.beginPath(); ctx.arc(0, 0, 2.9, 0, 7); ctx.fill()
    ctx.fillStyle = field
    ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, 7); ctx.fill()
    ctx.strokeStyle = '#e6e8dc'
    ctx.lineWidth = 0.07
    ctx.strokeRect(-7, -14, 14, 28)
    ctx.strokeRect(-8, -15, 16, 30)
    ctx.strokeRect(-4.5, -9, 9, 18)
    for (const z of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(z ? -4.5 : -7, z); ctx.lineTo(z ? 4.5 : 7, z); ctx.stroke() }
    for (const r of [1.8, 2.9]) arc(0, r, 0, 7)
    for (const s of [-1, 1]) {
      const [from, to] = s > 0 ? [Math.PI, Math.PI * 2] : [0, Math.PI]
      ctx.strokeRect(-2.45, s > 0 ? 8.2 : -14, 4.9, 5.8)
      arc(s * 8.2, 1.8, from, to)
      arc(s * 12.4, 6.6, from, to)
      ctx.strokeStyle = '#c9ae3c'
      arc(s * 14, 6, from, to)
      ctx.strokeStyle = '#e6e8dc'
    }
    ctx.restore()
  })
  // Charcos secos y manchas.
  const rng = createRng(11)
  ctx.fillStyle = 'rgba(28,52,46,0.13)'
  for (let i = 0; i < 24; i++) {
    ctx.beginPath()
    ctx.ellipse(rng() * LENGTH, rng() * WIDTH, 0.2 + rng() * 0.9, 0.15 + rng() * 0.5, rng() * 3, 0, 7)
    ctx.fill()
  }
  // Cañuela entre las dos.
  ctx.fillStyle = '#3a4643'
  ctx.fillRect(LENGTH / 2 - 0.12, 0, 0.24, WIDTH)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  const mesh = new Mesh(new PlaneGeometry(LENGTH, WIDTH).rotateX(-Math.PI / 2), new MeshLambertNodeMaterial({ map }))
  mesh.position.set(LENGTH / 2, 0.025, WIDTH / 2)
  return mesh
}

/** Arco de microfútbol con el tablero de baloncesto encima. */
function goals(): Group {
  const white = new MeshStandardNodeMaterial({ color: 0xdcdcd4, roughness: 0.5 })
  const all = new Group()
  for (const u of CENTERS) for (const s of [-1, 1]) {
    const goal = new Group()
    for (const x of [-1.5, 1.5]) {
      goal.add(bar(white, [x, 0, 0], [x, 2.05, 0.001], 0.08), bar(white, [x, 0.05, 0], [x, 0.05, -1.1], 0.06),
        bar(white, [x, 2.05, 0], [x * 0.35, 3.1, -0.1], 0.06), bar(white, [x, 0.05, -1.1], [x * 0.35, 3.1, -0.1], 0.06))
    }
    goal.add(bar(white, [-1.5, 2.05, 0], [1.5, 2.05, 0], 0.08))
    const board = new Mesh(new BoxGeometry(1.8, 1.05, 0.05).translate(0, 3.35, 0.35), white)
    goal.add(board, bar(white, [-0.5, 3.1, -0.1], [-0.5, 3.1, 0.35], 0.06), bar(white, [0.5, 3.1, -0.1], [0.5, 3.1, 0.35], 0.06))
    goal.position.set(u, 0, WIDTH / 2 + s * END)
    goal.rotation.y = s > 0 ? Math.PI : 0
    all.add(goal)
  }
  return all
}

/** Tres filas de asiento sobre estructura metálica y una cubierta de un agua. */
function bleachers(): Group {
  const group = new Group()
  const plank = new MeshStandardNodeMaterial({ color: 0x5c7a70, roughness: 0.6 })
  const frame = new MeshStandardNodeMaterial({ color: 0x24402f, roughness: 0.6 })
  const white = new MeshStandardNodeMaterial({ color: 0xc9cbc6, roughness: 0.5 })
  const sheet = new MeshStandardNodeMaterial({ color: 0x9ba1a6, roughness: 0.5, metalness: 0.2 })
  const { u: [back, front], v } = BLEACHERS
  const row = (i: number) => ({ x: front - 0.35 - i * 0.8, y: 0.45 + i * 0.42 })
  for (let i = 0; i < 3; i++) {
    const { x, y } = row(i)
    group.add(block(plank, [x - 0.2, x + 0.2], [y - 0.06, y], v))
    if (i < 2) group.add(block(plank, [x - 0.65, x - 0.3], [y - 0.22, y - 0.17], v))
  }
  for (let k = 0; k <= 6; k++) {
    const z = v[0] + 0.2 + ((v[1] - v[0] - 0.4) * k) / 6
    group.add(bar(frame, [front - 0.2, 0.3, z], [back + 0.75, 1.15, z], 0.08))
    for (let i = 0; i < 3; i++) group.add(block(frame, [row(i).x - 0.04, row(i).x + 0.04], [0, row(i).y - 0.06], [z - 0.04, z + 0.04]))
    group.add(bar(white, [back + 0.15, 0, z], [back + 0.15, 2.95, z + 0.001], 0.07), bar(white, [back + 0.15, 2.35, z], [front - 0.5, 3.2, z], 0.05))
  }
  const roof = bar(sheet, [back - 0.3, 2.98, (v[0] + v[1]) / 2], [front + 0.2, 3.32, (v[0] + v[1]) / 2], 0.06, v[1] - v[0] + 0.6)
  group.add(roof)
  return group
}

/** Reja verde: parales, tubos, barrotes bajos y diagonales. */
function fences(): Group {
  const green = new MeshStandardNodeMaterial({ color: 0x1d4a34, roughness: 0.6 })
  const group = new Group()
  const pickets: { p: { x: number; z: number } }[] = []
  for (const { u: [from, to], v: [v0, v1] } of COURT_FENCES) {
    // La del sur protege los apartamentos vecinos: es más alta.
    const top = v0 > 0 ? 5 : 3.4
    const z = (v0 + v1) / 2
    const count = Math.round((to - from) / 2.9)
    const step = (to - from) / count
    for (let i = 0; i <= count; i++) group.add(block(green, [from + i * step - 0.04, from + i * step + 0.04], [0, top], [z - 0.04, z + 0.04]))
    for (let i = 0; i < count; i++) {
      const [a, b] = [from + i * step, from + (i + 1) * step]
      group.add(bar(green, [a, 1.25, z], [b, top - 0.05, z], 0.035), bar(green, [a, top - 0.05, z], [b, 1.25, z], 0.035))
    }
    for (const y of [0.15, 1.2, (top + 1.2) / 2, top - 0.05]) group.add(block(green, [from, to], [y - 0.025, y + 0.025], [z - 0.025, z + 0.025]))
    for (let u = from; u < to; u += 0.16) pickets.push({ p: { x: u, z } })
  }
  group.add(boxes(new BoxGeometry(0.025, 1.1, 0.025).translate(0, 0.65, 0), green, pickets))
  return group
}

function shed(materials: Materials): Group {
  const group = new Group()
  const metal = new MeshStandardNodeMaterial({ color: 0x9a9c9c, roughness: 0.6 })
  const { u, v } = SHED
  group.add(block(materials.concrete, [u[0] + 0.02, u[1] - 0.02], [0, 0.45], [v[0] + 0.02, v[1] - 0.02]), block(metal, u, [0.45, 2.45], v))
  const roof = block(materials.roof(0x5f9a86), [u[0] - 0.3, u[1] + 0.3], [2.5, 2.58], [v[0] - 0.25, v[1] + 0.25])
  roof.rotation.z = 0.08
  group.add(roof)
  return group
}

export function createCourts(materials: Materials): Group {
  const group = framed(COURTS.frame)
  group.add(paint(), goals(), bleachers(), fences(), shed(materials))
  return group
}
