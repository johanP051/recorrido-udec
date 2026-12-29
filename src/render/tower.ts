import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh,
  MeshStandardNodeMaterial, Object3D, TubeGeometry, CatmullRomCurve3, Vector3, RingGeometry,
} from 'three/webgpu'
import { TOWER } from '../campus/buildings.ts'
import type { Materials } from './buildings.ts'
import { bar } from './pieces.ts'

const { center, radius, rampRadius, height, crown, turns } = TOWER
const BODY = height - crown
const STEPS = 150
/** En las fotos la rampa arranca al norte, sube por el occidente y llega al Bloque A por el oriente. */
const START = -Math.PI / 2
const RAMP_TOP = 9.3

const helix = (t: number, r: number, lift = 0): Vector3 => {
  const a = START - t * turns * Math.PI * 2
  return new Vector3(Math.cos(a) * r, 0.1 + t ** 0.8 * (RAMP_TOP - 0.1) + lift, Math.sin(a) * r)
}

/** Losa helicoidal con canto visible. */
function ramp(): BufferGeometry {
  const vertices: number[] = []
  const index: number[] = []
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS
    for (const [r, lift] of [[radius, 0], [rampRadius, 0], [rampRadius, -0.24], [radius, -0.24]]) vertices.push(...helix(t, r, lift).toArray())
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

export function createTower(materials: Materials): Group {
  const group = new Group()
  group.position.set(center.x, 0, center.z)
  const ringBase = height - 2.4
  group.add(shell(radius, 0, BODY, materials.brick), shell(radius, ringBase, height, materials.brick))
  const inner = shell(radius - 0.3, ringBase, height, materials.brick)
  inner.scale.x = -1
  group.add(inner)

  for (const y of [BODY, ringBase, height]) {
    const lid = new Mesh(new RingGeometry(y === BODY ? 0 : radius - 0.3, radius, 56).rotateX(-Math.PI / 2), materials.concrete)
    lid.position.y = y + 0.005
    group.add(lid)
  }
  // Corona: cuatro pilares anchos y una cercha de acero en estrella.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI
    const [x, z] = [Math.cos(a) * (radius - 0.3), Math.sin(a) * (radius - 0.3)]
    group.add(bar(materials.dark, [-x, ringBase + 0.15, -z], [x, ringBase + 0.15, z], 0.09))
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6
    const post = new Mesh(new BoxGeometry(0.32, ringBase - BODY, 0.9), materials.brick)
    post.position.set(Math.cos(a) * (radius - 0.16), (BODY + ringBase) / 2, Math.sin(a) * (radius - 0.16))
    post.rotation.y = -a
    group.add(post)
  }
  // Ventanilla de la base, hacia el patio entre los dos bloques.
  for (const [a, width] of [[1.25, 1.9], [0.62, 1.1]]) {
    const opening = new Mesh(new BoxGeometry(0.16, 1.25, width), materials.dark)
    const sill = new Mesh(new BoxGeometry(0.5, 0.08, width + 0.2), materials.concrete)
    for (const [mesh, y] of [[opening, 1.75], [sill, 1.08]] as const) {
      mesh.position.set(Math.cos(a) * (radius - 0.02), y, Math.sin(a) * (radius - 0.02))
      mesh.rotation.y = -a
      group.add(mesh)
    }
  }
  const slab = new MeshStandardNodeMaterial({ color: 0x7d786e, roughness: 0.9, side: DoubleSide })
  group.add(new Mesh(ramp(), slab), ...railing(materials))
  return group
}

function railing(materials: Materials): Object3D[] {
  const rails = [0.55, 1.05].map((lift) => {
    const curve = new CatmullRomCurve3(Array.from({ length: 91 }, (_, i) => helix(i / 90, rampRadius - 0.06, lift)))
    return new Mesh(new TubeGeometry(curve, 270, 0.025, 5), materials.dark)
  })
  const count = Math.round(turns * 26)
  const posts = new InstancedMesh(new BoxGeometry(0.035, 1.05, 0.035).translate(0, 0.52, 0), materials.dark, count)
  const dummy = new Object3D()
  for (let i = 0; i < count; i++) {
    dummy.position.copy(helix(i / (count - 1), rampRadius - 0.06))
    dummy.updateMatrix()
    posts.setMatrixAt(i, dummy.matrix)
  }
  return [...rails, posts]
}
