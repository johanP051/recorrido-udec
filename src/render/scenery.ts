import {
  BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshLambertNodeMaterial, Shape, type Object3D,
} from 'three/webgpu'
import { mix, mx_noise_float, positionWorld, vec3 } from 'three/tsl'
import { distance, pt, type Point } from '../campus/geo.ts'
import { createRng } from '../campus/rng.ts'
import { LOT, NEIGHBOURS } from '../campus/terrain.ts'
import { createCourts } from './courts.ts'
import { createFurniture } from './furniture.ts'
import { createGate } from './gate.ts'
import type { Materials } from './materials.ts'
import { boxes, fuse } from './pieces.ts'
import { createSculpture } from './sculpture.ts'
import { createSigns } from './signs.ts'
import { createStakes } from './stakes.ts'
import { createVehicles } from './vehicles.ts'
import { createWorksite } from './worksite.ts'
import { createZigzag } from './zigzag.ts'

/** Reja metálica en el costado oriental, el que da a la avenida. Los demás lados llevan seto. */
function fence(materials: Materials): Object3D[] {
  const bars: { p: Point; turn: number }[] = []
  const rails: { p: Point; y: number; turn: number; length: number }[] = []
  for (let i = 5; i < 11; i++) {
    if (i === 9) continue // la plaza lleva su propia reja, en gate.ts
    const [a, b] = [LOT[i], LOT[i + 1]]
    const length = distance(a, b)
    const turn = -Math.atan2(b.z - a.z, b.x - a.x)
    for (let d = 0; d < length; d += 0.16) bars.push({ p: pt(a.x + ((b.x - a.x) * d) / length, a.z + ((b.z - a.z) * d) / length), turn })
    for (const y of [0.25, 2.05]) rails.push({ p: pt((a.x + b.x) / 2, (a.z + b.z) / 2), y, turn, length })
  }
  return [boxes(new BoxGeometry(0.025, 2.2, 0.025).translate(0, 1.1, 0), materials.dark, bars),
    boxes(new BoxGeometry(1, 0.05, 0.05), materials.dark, rails)]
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

export async function createScenery(materials: Materials): Promise<Group> {
  const loose = new Group()
  loose.add(...fence(materials), createGate(materials), createSculpture(materials), createFurniture(materials), createVehicles(materials),
    createCourts(materials), createZigzag(materials), createWorksite(materials), createStakes(), await createSigns(materials))
  const group = fuse(loose)
  group.traverse((o) => { o.castShadow = o.receiveShadow = true })
  group.add(...neighbours(), hills())
  return group
}
