import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry,
  Group, Mesh, MeshLambertNodeMaterial, MeshStandardNodeMaterial, Shape, type Object3D,
} from 'three/webgpu'
import { mix, mx_noise_float, positionWorld, vec3 } from 'three/tsl'
import { BOOTHS, STATUE } from '../campus/buildings.ts'
import { distance, pt, type Point } from '../campus/geo.ts'
import { createRng } from '../campus/rng.ts'
import { LOT, NEIGHBOURS } from '../campus/terrain.ts'
import type { Materials } from './buildings.ts'
import { createCourts } from './courts.ts'
import { boxes, fuse } from './pieces.ts'
import { createStakes } from './stakes.ts'
import { createWorksite } from './worksite.ts'
import { createZigzag } from './zigzag.ts'

/** Reja metálica en el costado oriental, el que da a la avenida. Los demás lados llevan seto. */
function fence(materials: Materials): Object3D[] {
  const bars: { p: Point; turn: number }[] = []
  const rails: { p: Point; y: number; turn: number; length: number }[] = []
  for (let i = 5; i < 11; i++) {
    const [a, b] = [LOT[i], LOT[i + 1]]
    const length = distance(a, b)
    const turn = -Math.atan2(b.z - a.z, b.x - a.x)
    for (let d = 0; d < length; d += 0.16) bars.push({ p: pt(a.x + ((b.x - a.x) * d) / length, a.z + ((b.z - a.z) * d) / length), turn })
    for (const y of [0.25, 2.05]) rails.push({ p: pt((a.x + b.x) / 2, (a.z + b.z) / 2), y, turn, length })
  }
  return [boxes(new BoxGeometry(0.025, 2.2, 0.025).translate(0, 1.1, 0), materials.dark, bars),
    boxes(new BoxGeometry(1, 0.05, 0.05), materials.dark, rails)]
}

function booths(materials: Materials): Group {
  const group = new Group()
  for (const { center, size: [w, d], height } of BOOTHS) {
    const wall = new Mesh(new BoxGeometry(w, height, d), materials.brick)
    wall.position.set(center.x, height / 2, center.z)
    const band = new Mesh(new BoxGeometry(w + 0.04, 0.9, d + 0.04), materials.dark)
    band.position.set(center.x, 1.6, center.z)
    const roof = new Mesh(new BoxGeometry(w + 1, 0.14, d + 1), materials.roof(0x5f9a86))
    roof.position.set(center.x, height + 0.07, center.z)
    group.add(wall, band, roof)
  }
  return group
}

/** Silueta de la escultura alada del patio. Es una marca de lugar, no una réplica. */
function statue(materials: Materials): Group {
  const rust = new MeshStandardNodeMaterial({ color: 0x6b3a26, roughness: 0.75, metalness: 0.3 })
  const group = new Group()
  group.position.set(STATUE.center.x, 0, STATUE.center.z)
  const base = new Mesh(new BoxGeometry(1.3, 2.1, 1.3).translate(0, 1.05, 0), materials.concrete)
  const figure = new Mesh(new CylinderGeometry(0.13, 0.27, 1.8, 10).translate(0, 3, 0), rust)
  group.add(base, figure)
  for (let i = 0; i < 9; i++) {
    const length = 1.4 + i * 0.27
    const feather = new Mesh(new BoxGeometry(length, 0.16, 0.05).translate(-length / 2, 0, 0), rust)
    feather.position.set(-0.1, 3.7, -0.12)
    feather.rotation.z = -1.25 + i * 0.27
    group.add(feather)
  }
  return group
}

/** Barrio alrededor: volúmenes claros sin detalle, para que se entienda que no son de la sede. */
function neighbours(): Mesh[] {
  const pale = new MeshLambertNodeMaterial()
  pale.colorNode = mix(vec3(0.5, 0.46, 0.41), vec3(0.62, 0.59, 0.54), mx_noise_float(positionWorld.mul(0.03)).mul(0.5).add(0.5))
    .mul(positionWorld.y.div(2.7).fract().smoothstep(0.3, 0.36).mul(0.3).add(0.7))
  const rng = createRng(4)
  return NEIGHBOURS.map((outline) => {
    const shape = new Shape()
    outline.forEach((p, i) => (i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z)))
    const big = outline.length < 7 && distance(outline[0], outline[1]) + distance(outline[1], outline[2]) > 60
    const geometry = new ExtrudeGeometry(shape, { depth: 2.7 * (big ? 5 : 1 + Math.floor(rng() * 2.6)), bevelEnabled: false })
    return new Mesh(geometry.rotateX(-Math.PI / 2), pale)
  })
}

/** Cerros que cierran la Sabana. Perfil inventado: solo dan horizonte. */
function hills(): Mesh {
  const sides = 180
  const vertices: number[] = []
  const index: number[] = []
  for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * Math.PI * 2
    const height = 45 + 38 * Math.sin(a * 3 + 1) + 22 * Math.sin(a * 7.0) + 10 * Math.sin(a * 17 + 2) + 5 * Math.sin(a * 41)
    vertices.push(Math.sin(a) * 1500, -5, Math.cos(a) * 1500, Math.sin(a) * 1900, Math.max(20, height * 1.5), Math.cos(a) * 1900)
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const material = new MeshLambertNodeMaterial({ side: DoubleSide })
  material.colorNode = mix(vec3(0.07, 0.115, 0.05), vec3(0.16, 0.19, 0.075), mx_noise_float(positionWorld.mul(0.012)).mul(0.5).add(0.5))
  return new Mesh(geometry, material)
}

/** Sobre el borde del pasillo y de la placita. El giro dice hacia dónde miran. */
const BENCHES: [number, number, number][] = [[-8.9, -20.6, -1.45], [-4.2, -22.5, 1.55], [1, -17.1, 0.37], [12.8, -12.5, 0.37], [6.4, -12.2, 3.51], [16, -8.5, 3.51]]

function benches(materials: Materials): Group {
  const wood = new MeshStandardNodeMaterial({ color: 0x6f3f25, roughness: 0.7 })
  const group = new Group()
  for (const [x, z, turn] of BENCHES) {
    const bench = new Group()
    for (const dz of [-0.16, 0, 0.16]) bench.add(new Mesh(new BoxGeometry(1.6, 0.04, 0.13).translate(0, 0.45, dz), wood))
    for (const y of [0.65, 0.82]) bench.add(new Mesh(new BoxGeometry(1.6, 0.13, 0.04).translate(0, y, -0.27), wood))
    for (const dx of [-0.7, 0.7]) bench.add(new Mesh(new BoxGeometry(0.06, 0.45, 0.45).translate(dx, 0.22, 0), materials.dark))
    bench.position.set(x, 0, z)
    bench.rotation.y = -turn
    group.add(bench)
  }
  return group
}

export function createScenery(materials: Materials): Group {
  const group = new Group()
  const own = [...fence(materials), booths(materials), statue(materials), benches(materials),
    createCourts(materials), createZigzag(materials), createWorksite(materials), createStakes()]
  const drain = new Mesh(new CircleGeometry(0.7, 32).rotateX(-Math.PI / 2), materials.concrete)
  drain.position.set(47, 0.015, 2.6)
  const loose = new Group()
  loose.add(...own, drain)
  group.add(fuse(loose))
  group.traverse((o) => { o.castShadow = o.receiveShadow = true })
  group.add(...neighbours(), hills())
  return group
}
