import {
  BoxGeometry, BufferAttribute, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshStandardNodeMaterial, PlaneGeometry, Shape, SRGBColorSpace,
} from 'three/webgpu'
import { BOOTHS } from '../campus/buildings.ts'
import { alongFront, FLAGS, FRONT, TENT } from '../campus/entrance.ts'
import { distance } from '../campus/geo.ts'
import type { Materials } from './materials.ts'
import { bar, block, boxes } from './pieces.ts'

const TURN = -Math.atan2(FRONT.to.z - FRONT.from.z, FRONT.to.x - FRONT.from.x)

/** Reja de platinas en punta sobre un bordillo de ladrillo, con hoja de dos metros y medio y un paso abierto. */
function railing(materials: Materials): Group {
  const group = new Group()
  const total = distance(FRONT.from, FRONT.to)
  const [gateFrom, gateTo] = FRONT.gate
  const open = (m: number) => m > gateTo && m < gateTo + FRONT.passage
  const outline = new Shape()
  outline.moveTo(-0.032, 0)
  outline.lineTo(0.032, 0)
  outline.lineTo(0.032, 1.92)
  outline.lineTo(0, 2.05)
  outline.lineTo(-0.032, 1.92)
  const pickets = Array.from({ length: Math.floor(total / 0.145) }, (_, i) => i * 0.145).filter((m) => !open(m))
    .map((m) => ({ p: alongFront(m), y: m > gateFrom && m < gateTo ? 0.08 : 0.24, turn: TURN }))
  group.add(boxes(new ExtrudeGeometry(outline, { depth: 0.014, bevelEnabled: false }), materials.rust, pickets))
  const spans = [[0, gateFrom], [gateFrom, (gateFrom + gateTo) / 2], [(gateFrom + gateTo) / 2, gateTo], [gateTo + FRONT.passage, total]]
  const rails = spans.flatMap(([a, b]) => [0.5, 1.85].map((y) => ({ p: alongFront((a + b) / 2), y, turn: TURN, length: b - a - 0.06 })))
  group.add(boxes(new BoxGeometry(1, 0.06, 0.045), materials.rust, rails))
  const posts = [...Array.from({ length: 4 }, (_, i) => (i * gateFrom) / 3), (gateFrom + gateTo) / 2, gateTo,
    ...Array.from({ length: 4 }, (_, i) => gateTo + FRONT.passage + (i * (total - gateTo - FRONT.passage)) / 3)]
  group.add(boxes(new BoxGeometry(0.1, 2.3, 0.1).translate(0, 1.15, 0), materials.rust, posts.map((m) => ({ p: alongFront(m), turn: TURN }))))
  group.add(boxes(new BoxGeometry(1, 0.26, 0.22).translate(0, 0.13, 0), materials.brick, [spans[0], spans[3]].map(([a, b]) => ({ p: alongFront((a + b) / 2), turn: TURN, length: b - a }))))
  return group
}

/** Carpa plegable con la mesa de registro y su silla. */
function tent(): Group {
  const { center, size, height, turn } = TENT
  const cloth = new MeshStandardNodeMaterial({ color: 0xe9e8e2, roughness: 0.85, side: DoubleSide })
  const plastic = new MeshStandardNodeMaterial({ color: 0xa81d22, roughness: 0.5 })
  const top = new MeshStandardNodeMaterial({ color: 0x4d3526, roughness: 0.6 })
  const group = new Group()
  group.position.set(center.x, 0, center.z)
  group.rotation.y = -turn - Math.PI / 6
  const h = size / 2
  const roof = new Mesh(new ConeGeometry(h * Math.SQRT2 + 0.08, 1, 4, 1, true).rotateY(Math.PI / 4), cloth)
  roof.position.y = height + 0.5
  group.add(roof)
  for (const [x, z] of [[-h, -h], [h, -h], [h, h], [-h, h]]) group.add(bar(cloth, [x, 0, z], [x, height, z], 0.05))
  for (const [x, z] of [[[-h, h], [-h, -h + 0.02]], [[-h, h], [h - 0.02, h]], [[-h, -h + 0.02], [-h, h]], [[h - 0.02, h], [-h, h]]] as [[number, number], [number, number]][]) {
    group.add(block(cloth, x, [height - 0.24, height], z))
  }
  group.add(block(top, [-0.75, 0.75], [0.72, 0.76], [0.45, 1.05]))
  for (const x of [-0.7, 0.7]) for (const z of [0.5, 1]) group.add(bar(cloth, [x, 0, z], [x, 0.72, z], 0.035))
  group.add(block(plastic, [-0.24, 0.24], [0.42, 0.46], [-0.1, 0.34]), block(plastic, [-0.24, 0.24], [0.46, 0.9], [-0.14, -0.1]))
  for (const x of [-0.21, 0.21]) for (const z of [-0.08, 0.31]) group.add(bar(plastic, [x, 0, z], [x, 0.42, z], 0.035))
  return group
}

/** Casetas blancas de vigilancia, con vidrio en contorno y zócalo verde. */
function booths(materials: Materials): Group {
  const white = new MeshStandardNodeMaterial({ color: 0xd9dcd6, roughness: 0.6 })
  const green = new MeshStandardNodeMaterial({ color: 0x2f7a55, roughness: 0.7 })
  const group = new Group()
  for (const { center, size: [w, d], height } of BOOTHS) {
    const booth = new Group()
    booth.position.set(center.x, 0, center.z)
    const [x, z] = [w / 2, d / 2]
    booth.add(block(materials.concrete, [-x - 0.4, x + 0.4], [0, 0.1], [-z - 0.4, z + 0.4]), block(green, [-x, x], [0.1, 1], [-z, z]),
      block(materials.glass, [-x + 0.04, x - 0.04], [1, 2.05], [-z + 0.04, z - 0.04]), block(white, [-x, x], [2.05, height], [-z, z]),
      block(white, [-x - 0.25, x + 0.25], [height, height + 0.1], [-z - 0.25, z + 0.25]))
    for (const [px, pz] of [[-x, -z], [x, -z], [x, z], [-x, z]]) booth.add(bar(white, [px * 0.96, 1, pz * 0.96], [px * 0.96, 2.05, pz * 0.96], 0.1))
    group.add(booth)
  }
  return group
}

/** Talanquera de franjas amarillas y negras, cerrada sobre la entrada de carros. */
function barrier(materials: Materials): Group {
  const yellow = new MeshStandardNodeMaterial({ color: 0xd9a51c, roughness: 0.55 })
  const group = new Group()
  group.position.set(58.3, 0, -28.4)
  group.add(block(yellow, [-0.17, 0.17], [0, 1.05], [-0.17, 0.17]))
  for (let i = 0; i < 10; i++) group.add(block(i % 2 ? materials.dark : yellow, [-0.03, 0.03], [0.9, 1], [-0.55 * (i + 1), -0.55 * i]))
  return group
}

/** Franjas de cada bandera, de arriba abajo, con su proporción: Colombia, Cundinamarca, Facatativá y la blanca de la universidad. */
const COLOURS: [string, number][][] = [
  [['#f4c51d', 2], ['#1f3f8f', 1], ['#c2202c', 1]], [['#5aa7d8', 1], ['#f4c51d', 1], ['#c2202c', 1]],
  [['#c2202c', 1], ['#2d8a4a', 1]], [['#f1f1ec', 1]],
]
function flags(materials: Materials): Group {
  const group = new Group()
  const { center, step, height } = FLAGS
  group.position.set(center.x, 0, center.z)
  group.add(block(materials.concrete, [-0.35, 0.35], [0, 0.22], [-1.6, 1.6]))
  const steel = new MeshStandardNodeMaterial({ color: 0x9da3a4, roughness: 0.35, metalness: 0.7 })
  COLOURS.forEach((stripes, i) => {
    const z = (i - 1.5) * step
    const pole = new Mesh(new CylinderGeometry(0.03, 0.045, height, 8), steel)
    pole.position.set(0, height / 2, z)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!
    const parts = stripes.reduce((sum, [, n]) => sum + n, 0)
    let y = 0
    for (const [colour, n] of stripes) { ctx.fillStyle = colour; ctx.fillRect(0, y, 64, (64 * n) / parts + 1); y += (64 * n) / parts }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    // Colgando con poco viento: la punta libre cae y el paño hace pliegues.
    const cloth = new PlaneGeometry(1.9, 1.25, 16, 6).translate(0.95, 0, 0)
    const p = cloth.attributes.position as BufferAttribute
    for (let k = 0; k < p.count; k++) {
      const t = p.getX(k) / 1.9
      p.setXYZ(k, 0.03 + t * 1.05, p.getY(k) - t * t * 1.05, Math.sin(t * 9 + i) * 0.11 * t)
    }
    cloth.computeVertexNormals()
    const flag = new Mesh(cloth, new MeshStandardNodeMaterial({ map, roughness: 0.8, side: DoubleSide }))
    flag.position.set(0, height - 0.6, z)
    flag.rotation.y = -0.5
    group.add(pole, flag)
  })
  return group
}

/** Todo lo que recibe a quien llega: reja, carpa, casetas, talanquera y banderas. */
export function createGate(materials: Materials): Group {
  const group = new Group()
  group.add(railing(materials), tent(), booths(materials), barrier(materials), flags(materials))
  return group
}
