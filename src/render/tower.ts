import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, Group, Mesh,
  MeshStandardNodeMaterial, RingGeometry, TubeGeometry, Vector3,
} from 'three/webgpu'
import { BUILDINGS, TOWER } from '../campus/buildings.ts'
import { rampHeight, rampPoint, RAMP_LENGTH, STRAIGHT } from '../campus/helix.ts'
import type { Materials } from './materials.ts'
import { MURALS, muralMaterial, type Mural } from './murals.ts'
import { bar, block, framed, fuse } from './pieces.ts'

const { center, radius, rampRadius, height, ring, opening, rise, floors } = TOWER
const RING_BASE = height - ring
const BODY = RING_BASE - opening
const RAIL = rampRadius - 0.06
const POST_GAP = 1.15
const deg = Math.PI / 180
/** Punto de la torre que mira a la rampa en zigzag, desde donde se tomó la foto. */
const FRONT = 154

/** Tira cerrada con sección rectangular que sigue la rampa. */
function deck(): BufferGeometry {
  const vertices: number[] = []
  const index: number[] = []
  const steps = 190
  for (let i = 0; i <= steps; i++) {
    const s = -STRAIGHT + ((RAMP_LENGTH + STRAIGHT) * i) / steps
    for (const [r, drop] of [[radius, 0], [rampRadius, 0], [rampRadius, 0.24], [radius, 0.24]]) {
      const [x, y, z] = rampPoint(s, r)
      vertices.push(x, y - drop, z)
    }
    if (!i) continue
    const [a, b] = [(i - 1) * 4, i * 4]
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4
      index.push(a + k, b + k, a + n, a + n, b + k, b + n)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometry.setIndex(index)
  const flat = geometry.toNonIndexed()
  flat.computeVertexNormals()
  return flat
}

function shell(r: number, y0: number, y1: number, material: Materials['brick']): Mesh {
  const geometry = new CylinderGeometry(r, r, y1 - y0, 56, 1, true)
  const uv = geometry.attributes.uv as BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 11, (y0 + uv.getY(i) * (y1 - y0)) / 2)
  const mesh = new Mesh(geometry, material)
  mesh.position.y = (y0 + y1) / 2
  return mesh
}

/** Lámina curva pegada al muro. Crece hacia la derecha de quien la mira desde afuera. */
function mural(it: Mural): Mesh {
  const steps = 24
  const [vertices, uvs, index]: number[][] = [[], [], []]
  for (let i = 0; i <= steps; i++) {
    const angle = FRONT - (it.span[0] + ((it.span[1] - it.span[0]) * i) / steps)
    const base = it.turn === undefined ? 0 : rampHeight((270 - angle) / 360 + it.turn)
    for (const k of [0, 1]) {
      vertices.push(Math.cos(angle * deg) * (radius + 0.03), base + it.heights[k], Math.sin(angle * deg) * (radius + 0.03))
      uvs.push(i / steps, k)
    }
    if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new Mesh(geometry, muralMaterial(it))
}

/** Corona: cuatro machones anchos, anillo de ladrillo, viga octogonal de concreto y armazón de acero con el centro en alto. */
function crown(materials: Materials): Group {
  const group = new Group()
  const inner = shell(radius - 0.3, RING_BASE, height, materials.brick)
  inner.scale.x = -1
  group.add(shell(radius, RING_BASE, height, materials.brick), inner)
  for (const [y, hole] of [[BODY, 0], [RING_BASE, radius - 0.3]]) {
    const lid = new Mesh(new RingGeometry(hole, radius, 56).rotateX(-Math.PI / 2), materials.concrete)
    lid.position.y = y + 0.005
    group.add(lid)
  }
  const under = new Mesh(new RingGeometry(radius - 0.3, radius, 56).rotateX(Math.PI / 2), materials.concrete)
  under.position.y = RING_BASE
  const coping = new Mesh(new CylinderGeometry(radius + 0.06, radius + 0.06, 0.1, 56, 1, true), materials.dark)
  coping.position.y = height
  const cap = new Mesh(new RingGeometry(radius - 0.36, radius + 0.06, 56).rotateX(-Math.PI / 2), materials.dark)
  cap.position.y = height + 0.05
  group.add(under, coping, cap)
  for (let i = 0; i < 4; i++) {
    const a = (168 + i * 90) * deg
    const pier = new Mesh(new BoxGeometry(0.34, opening, 0.95), materials.brick)
    pier.position.set(Math.cos(a) * (radius - 0.17), (BODY + RING_BASE) / 2, Math.sin(a) * (radius - 0.17))
    pier.rotation.y = -a
    group.add(pier)
  }
  const y = RING_BASE + 0.2
  const spot = (i: number, r: number, h: number): [number, number, number] => [Math.cos((i / 8) * Math.PI * 2) * r, h, Math.sin((i / 8) * Math.PI * 2) * r]
  for (let i = 0; i < 8; i++) {
    group.add(
      bar(materials.concrete, spot(i, radius - 0.35, y), spot(i + 1, radius - 0.35, y), 0.4, 0.25),
      bar(materials.dark, spot(i, radius - 0.35, y + 0.2), [0, y + 1, 0], 0.09),
      bar(materials.dark, spot(i, radius / 2, y + 0.62), spot(i + 1, radius / 2, y + 0.62), 0.06),
    )
  }
  return group
}

/** Baranda de hierro: pasamanos, travesaño bajo y una equis en cada paño. */
function railing(materials: Materials, from: number, to: number, r: number): Group {
  const group = new Group()
  const at = (s: number, lift: number): [number, number, number] => {
    const [x, y, z] = rampPoint(s, r)
    return [x, y + lift, z]
  }
  const count = Math.max(1, Math.round((to - from) / POST_GAP))
  const s = (i: number) => from + ((to - from) * i) / count
  for (let i = 0; i <= count; i++) {
    group.add(bar(materials.dark, at(s(i), -0.2), at(s(i), 1), 0.04))
    if (i === count) break
    group.add(bar(materials.dark, at(s(i), 0.12), at(s(i + 1), 0.95), 0.014), bar(materials.dark, at(s(i), 0.95), at(s(i + 1), 0.12), 0.014))
  }
  for (const [lift, thick] of [[1, 0.032], [0.12, 0.014]]) {
    const curve = new CatmullRomCurve3(Array.from({ length: count * 2 + 1 }, (_, i) => new Vector3(...at(s(i / 2), lift))))
    group.add(new Mesh(new TubeGeometry(curve, count * 4, thick, 5), materials.dark))
  }
  return group
}

/** Ventanilla de la base, hacia la placita. */
function hatch(materials: Materials): Group {
  const group = new Group()
  for (const [a, width] of [[1.25, 1.9], [0.62, 1.1]]) {
    for (const [size, y, material] of [[[0.16, 1.25, width], 1.75, materials.dark], [[0.5, 0.08, width + 0.2], 1.08, materials.concrete]] as const) {
      const mesh = new Mesh(new BoxGeometry(...size), material)
      mesh.position.set(Math.cos(a) * (radius - 0.02), y, Math.sin(a) * (radius - 0.02))
      mesh.rotation.y = -a
      group.add(mesh)
    }
  }
  return group
}

/** Puertas del Bloque A donde lo toca la rampa: una al arranque y una por piso. */
function doors(materials: Materials): Group {
  const group = framed(BUILDINGS.find((b) => b.id === 'bloque-a')!.frame)
  const door = (v: number, y: number) => group.add(block(materials.dark, [-0.05, 0.02], [y, y + 2.1], [v - 0.55, v + 0.55]))
  door(-6.8, 0.05)
  for (let floor = 1; floor < floors; floor++) door(-3.2, floor * rise)
  return group
}

export function createTower(materials: Materials): Group {
  const loose = new Group()
  loose.position.set(center.x, 0, center.z)
  const slab = new MeshStandardNodeMaterial({ color: 0x7d786e, roughness: 0.9, side: DoubleSide })
  loose.add(shell(radius, 0, BODY, materials.brick), crown(materials), hatch(materials), new Mesh(deck(), slab),
    railing(materials, -STRAIGHT, RAMP_LENGTH, RAIL), railing(materials, -STRAIGHT, -1.2, radius + 0.06), ...MURALS.map(mural))
  const group = fuse(loose)
  group.add(doors(materials))
  return group
}
