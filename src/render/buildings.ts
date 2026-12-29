import {
  BoxGeometry, BufferAttribute, BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial,
  Object3D, Quaternion, Shape, ShapeGeometry, Vector3, type Material,
} from 'three/webgpu'
import { color, mix, mx_noise_float, normalMap, positionWorld, texture, uv, vec2, vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BUILDINGS, heightOf, type Building, type Side, type Volume } from '../campus/buildings.ts'
import { brick, greyBlock, metalRoof, type WallMaps } from './textures.ts'

const TILE = 2
const MUSTARD = 0xb98524
const RISE = 1.35
const EAVE = 0.45

export interface Materials { brick: Material; block: Material; plaster: Material; concrete: Material; dark: Material; roof: (tint: number) => Material }

export function createMaterials(): Materials {
  const ribs = metalRoof()
  const plain = (hex: number, roughness = 0.9) => new MeshStandardNodeMaterial({ color: hex, roughness })
  const roofs = new Map<number, Material>()
  const roof = (tint: number) => {
    if (!roofs.has(tint)) roofs.set(tint, new MeshStandardNodeMaterial({ color: tint, map: ribs, roughness: 0.55, metalness: 0.15 }))
    return roofs.get(tint)!
  }
  return { brick: wall(brick()), block: wall(greyBlock()), plaster: plain(MUSTARD), concrete: plain(0x7d786e), dark: plain(0x15181a, 0.6), roof }
}

/** Mampostería con manchas grandes de humedad y sol, para que la repetición no se note. */
function wall({ map, normalMap: relief }: WallMaps): Material {
  const material = new MeshStandardNodeMaterial({ roughness: 0.92 })
  const p = positionWorld
  const stain = mx_noise_float(vec3(p.x.mul(0.35), p.y.mul(0.16), p.z.mul(0.35))).mul(0.16).add(0.98)
  const damp = mix(0.78, 1, p.y.mul(1.1).clamp(0, 1))
  material.colorNode = texture(map, uv()).rgb.mul(stain).mul(damp)
  material.normalNode = normalMap(texture(relief, uv()), vec2(0.7, 0.7))
  return material
}

interface Face { side: Side; from: [number, number]; to: [number, number]; out: [number, number] }

const facesOf = ({ u, v }: Volume): Face[] => [
  { side: 'norte', from: [u[1], v[0]], to: [u[0], v[0]], out: [0, -1] },
  { side: 'sur', from: [u[0], v[1]], to: [u[1], v[1]], out: [0, 1] },
  { side: 'este', from: [u[1], v[1]], to: [u[1], v[0]], out: [1, 0] },
  { side: 'oeste', from: [u[0], v[0]], to: [u[0], v[1]], out: [-1, 0] },
]

function panel({ from, to, out }: Face, y0: number, y1: number): BufferGeometry {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const g = new BufferGeometry()
  const corners = [[from, y0], [to, y0], [to, y1], [from, y1]] as const
  g.setAttribute('position', new BufferAttribute(new Float32Array(corners.flatMap(([[x, z], y]) => [x, y, z])), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(Array(4).fill([out[0], 0, out[1]]).flat()), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array([0, y0, length, y0, length, y1, 0, y1].map((n) => n / TILE)), 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  return g
}

/** Verdadero si ese punto de la fachada queda tapado por otro volumen del mismo edificio. */
const covered = (building: Building, own: Volume, u: number, v: number, y: number): boolean => building.volumes.some((o) =>
  o !== own && u > o.u[0] - 0.05 && u < o.u[1] + 0.05 && v > o.v[0] - 0.05 && v < o.v[1] + 0.05 && y < heightOf(building, o) + 0.3)

interface Opening { matrix: Matrix4 }

function openings(building: Building, volume: Volume, face: Face, frame: Matrix4): Opening[] {
  const length = Math.hypot(face.to[0] - face.from[0], face.to[1] - face.from[1])
  const count = Math.floor((length - 1) / 2.45)
  if (count < 1) return []
  const [dx, dz] = [(face.to[0] - face.from[0]) / length, (face.to[1] - face.from[1]) / length]
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(face.out[0], face.out[1]))
  const result: Opening[] = []
  for (let floor = 0; floor < volume.floors; floor++) {
    for (let i = 0; i < count; i++) {
      // Cada tercer paño queda ciego: en las fotos las ventanas van agrupadas.
      if (count > 5 && i % 5 === 4) continue
      const along = length / 2 + (i - (count - 1) / 2) * 2.45
      const [x, z] = [face.from[0] + dx * along, face.from[1] + dz * along]
      const y = floor * building.floorHeight + 1.75
      if (covered(building, volume, x + face.out[0] * 0.4, z + face.out[1] * 0.4, y)) continue
      const tall = floor === 0 && i % 5 === 1
      const at = new Vector3(x + face.out[0] * 0.01, tall ? 1.2 : y, z + face.out[1] * 0.01)
      result.push({ matrix: frame.clone().multiply(new Matrix4().compose(at, turn, new Vector3(1, tall ? 1.5 : 1, 1))) })
    }
  }
  return result
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z)

/** Ventana de 1,6 x 1,6 m: marco oscuro, parteluz y alféizar. */
const windowFrame = () => mergeGeometries([
  box(1.7, 0.07, 0.12, 0, 0.8, 0.03), box(1.7, 0.07, 0.12, 0, -0.8, 0.03), box(0.07, 1.6, 0.12, -0.82, 0, 0.03),
  box(0.07, 1.6, 0.12, 0.82, 0, 0.03), box(0.05, 1.6, 0.08, 0, 0, 0.03), box(1.6, 0.05, 0.08, 0, 0.32, 0.03),
])

function roofOf(volume: Volume, height: number, materials: Materials): Object3D {
  const { u, v } = volume
  const [length, depth] = [u[1] - u[0], v[1] - v[0]]
  const group = new Group()
  group.position.set((u[0] + u[1]) / 2, height, (v[0] + v[1]) / 2)
  if (volume.roof === 'plano') {
    const slab = new Mesh(new BoxGeometry(length + EAVE * 2, 0.28, depth + EAVE * 2), materials.roof(volume.roofColor))
    slab.position.y = 0.14
    group.add(slab)
    return group
  }
  const arc = (extra: number, lift: number) => Array.from({ length: 17 }, (_, i) => {
    const s = (i / 16) * 2 - 1
    return new Vector3(0, RISE * (1 - s * s) + lift, s * (depth / 2 + extra))
  })
  const top = arc(EAVE, 0.1)
  const vertices: number[] = []
  const uvs: number[] = []
  const index: number[] = []
  top.forEach((p, i) => {
    for (const end of [-1, 1]) {
      vertices.push(end * (length / 2 + EAVE), p.y, p.z)
      uvs.push((end * (length / 2 + EAVE)) / TILE, i / 4)
    }
    if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1)
  })
  const shell = new BufferGeometry()
  shell.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  shell.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  shell.setIndex(index)
  shell.computeVertexNormals()
  group.add(new Mesh(shell, materials.roof(volume.roofColor)))
  // Tímpanos: cierran con ladrillo el espacio entre el muro y la curva.
  const outline = new Shape()
  outline.moveTo(-depth / 2, 0)
  arc(0, 0).forEach((p) => outline.lineTo(p.z, p.y))
  const gable = new ShapeGeometry(outline)
  const scaled = gable.attributes.uv as BufferAttribute
  for (let i = 0; i < scaled.count; i++) scaled.setXY(i, scaled.getX(i) / TILE, (scaled.getY(i) + height) / TILE)
  for (const end of [-1, 1]) {
    const mesh = new Mesh(gable, materials.brick)
    mesh.position.x = (end * length) / 2
    mesh.rotation.y = (end * Math.PI) / 2
    group.add(mesh)
  }
  return group
}

function createBuilding(building: Building, materials: Materials, windows: Matrix4[]): Group {
  const group = new Group()
  group.position.set(building.frame.origin.x, 0, building.frame.origin.z)
  group.rotation.y = -building.frame.angle
  group.updateMatrix()
  for (const volume of building.volumes) {
    const height = heightOf(building, volume)
    const split = volume.accentTop ? height - building.floorHeight : height
    for (const face of facesOf(volume)) {
      const grey = building.wall === 'bloque' || volume.greySides?.includes(face.side)
      group.add(new Mesh(panel(face, 0, split), grey ? materials.block : materials.brick))
      if (volume.accentTop) group.add(new Mesh(panel(face, split, height), grey ? materials.block : materials.plaster))
      windows.push(...openings(building, volume, face, group.matrix).map((o) => o.matrix))
    }
    if (volume.accentTop) {
      const band = new Mesh(new BoxGeometry(volume.u[1] - volume.u[0] + 0.1, 0.16, volume.v[1] - volume.v[0] + 0.1), materials.concrete)
      band.position.set((volume.u[0] + volume.u[1]) / 2, split, (volume.v[0] + volume.v[1]) / 2)
      group.add(band)
    }
    group.add(roofOf(volume, height, materials))
  }
  return group
}

export function createBuildings(materials: Materials): Group {
  const all = new Group()
  const windows: Matrix4[] = []
  for (const building of BUILDINGS) all.add(createBuilding(building, materials, windows))

  const glass = new MeshStandardNodeMaterial({ roughness: 0.07, metalness: 0.2, envMapIntensity: 1.6 })
  // Algunas ventanas dejan ver persianas claras: rompe la cuadrícula negra.
  const blinds = mx_noise_float(positionWorld.mul(0.47)).smoothstep(0.12, 0.3)
  glass.colorNode = mix(color(0x141d22), color(0x59625f), blinds.mul(0.6))
  const panes = new InstancedMesh(new BoxGeometry(1.62, 1.6, 0.04), glass, windows.length)
  const frames = new InstancedMesh(windowFrame(), materials.dark, windows.length)
  windows.forEach((m, i) => { panes.setMatrixAt(i, m); frames.setMatrixAt(i, m) })
  all.add(panes, frames)
  return all
}

