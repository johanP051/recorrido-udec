import {
  BoxGeometry, BufferAttribute, BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial,
  Object3D, Quaternion, Shape, ShapeGeometry, Vector3, type Material,
} from 'three/webgpu'
import { color, mix, mx_noise_float, normalMap, positionWorld, texture, uv, vec2, vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { atGround, BUILDINGS, heightOf, pillars, riseOf, type Building, type Side, type Volume } from '../campus/buildings.ts'
import { block } from './pieces.ts'
import { brick, greyBlock, metalRoof, type WallMaps } from './textures.ts'

const TILE = 2
const MUSTARD = 0xb98524
const EAVE = 0.45

export interface Materials { brick: Material; block: Material; plaster: Material; orange: Material; ceiling: Material; concrete: Material; dark: Material; roof: (tint: number) => Material }

export function createMaterials(): Materials {
  const ribs = metalRoof()
  const plain = (hex: number, roughness = 0.9) => new MeshStandardNodeMaterial({ color: hex, roughness })
  const roofs = new Map<number, Material>()
  const roof = (tint: number) => {
    if (!roofs.has(tint)) roofs.set(tint, new MeshStandardNodeMaterial({ color: tint, map: ribs, roughness: 0.55, metalness: 0.15 }))
    return roofs.get(tint)!
  }
  return { brick: wall(brick()), block: wall(greyBlock(), vec3(0.6, 0.585, 0.53)), plaster: plain(MUSTARD), orange: plain(0xb9703f), ceiling: plain(0xb5a995), concrete: plain(0x7d786e), dark: plain(0x15181a, 0.6), roof }
}

/** Mampostería con manchas grandes de humedad y sol, para que la repetición no se note. */
function wall({ map, normalMap: relief }: WallMaps, tint = vec3(1, 1, 1)): Material {
  const material = new MeshStandardNodeMaterial({ roughness: 0.92 })
  const p = positionWorld
  const stain = mx_noise_float(vec3(p.x.mul(0.35), p.y.mul(0.16), p.z.mul(0.35))).mul(0.16).add(0.98)
  const damp = mix(0.78, 1, p.y.mul(1.1).clamp(0, 1))
  material.colorNode = texture(map, uv()).rgb.mul(tint).mul(stain).mul(damp)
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
  o.u !== own.u && u > o.u[0] - 0.05 && u < o.u[1] + 0.05 && v > o.v[0] - 0.05 && v < o.v[1] + 0.05 && y < heightOf(building, o) + riseOf(o) + 0.3)

interface Opening { matrix: Matrix4 }

function openings(building: Building, volume: Volume, face: Face, frame: Matrix4, from: number, to: number): Opening[] {
  // En los muros grises las ventanas son angostas y van más juntas.
  const narrow = volume.greySides?.includes(face.side) && volume.floors > 1
  const [pitch, width] = narrow ? [1.8, 0.6] : [2.45, 1]
  const length = Math.hypot(face.to[0] - face.from[0], face.to[1] - face.from[1])
  const count = Math.floor((length - 1) / pitch)
  if (count < 1) return []
  const [dx, dz] = [(face.to[0] - face.from[0]) / length, (face.to[1] - face.from[1]) / length]
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(face.out[0], face.out[1]))
  const result: Opening[] = []
  for (let floor = from; floor < to; floor++) {
    for (let i = 0; i < count; i++) {
      // Cada tercer paño queda ciego: en las fotos las ventanas van agrupadas.
      if (count > 5 && i % 5 === 4) continue
      const along = length / 2 + (i - (count - 1) / 2) * pitch
      const [x, z] = [face.from[0] + dx * along, face.from[1] + dz * along]
      const y = floor * building.floorHeight + 1.75
      if (covered(building, volume, x + face.out[0] * 0.4, z + face.out[1] * 0.4, y)) continue
      const tall = floor === 0 && i % 5 === 1
      const at = new Vector3(x + face.out[0] * 0.01, tall ? 1.2 : y, z + face.out[1] * 0.01)
      result.push({ matrix: frame.clone().multiply(new Matrix4().compose(at, turn, new Vector3(width, tall ? 1.5 : 1, 1))) })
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
  const lateral = volume.roof === 'media bóveda'
  const rise = riseOf(volume)
  const arc = (extra: number, lift: number) => Array.from({ length: 17 }, (_, i) => {
    const s = lateral ? i / 16 : (i / 16) * 2 - 1
    const z = lateral ? s * (depth + extra) - depth / 2 : s * (depth / 2 + extra)
    return new Vector3(0, rise * (1 - s * s) + lift, z)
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
  outline.lineTo(depth / 2, 0)
  const gable = new ShapeGeometry(outline)
  const scaled = gable.attributes.uv as BufferAttribute
  for (let i = 0; i < scaled.count; i++) scaled.setXY(i, scaled.getX(i) / TILE, (scaled.getY(i) + height) / TILE)
  for (const end of [-1, 1]) {
    const mesh = new Mesh(gable, volume.accentTop ? materials.plaster : volume.greySides ? materials.block : materials.brick)
    mesh.position.x = (end * length) / 2
    // La silueta va en (z, y). El extremo oriental se refleja para que mire hacia afuera sin invertir la curva.
    mesh.rotation.y = (end * Math.PI) / 2
    mesh.scale.x = -end
    group.add(mesh)
  }
  return group
}

/** Cornisa que separa el piso mostaza del ladrillo. */
const ledge = ({ from, to }: Face, y: number, materials: Materials): Mesh => block(materials.concrete,
  [Math.min(from[0], to[0]) - 0.05, Math.max(from[0], to[0]) + 0.05], [y - 0.08, y + 0.08], [Math.min(from[1], to[1]) - 0.05, Math.max(from[1], to[1]) + 0.05])

/** Cielo raso claro y columnas de ladrillo del corredor. */
function arcade(volume: Volume, height: number, materials: Materials): Group {
  const group = new Group()
  const { u, v, arcade: depth = 0 } = volume
  group.add(block(materials.ceiling, u, [height - 0.05, height], [v[0] + 0.02, v[0] + depth]))
  for (const [x, z] of pillars(volume)) {
    const pillar = new Mesh(new BoxGeometry(0.6, height, 0.6), materials.brick)
    const map = pillar.geometry.attributes.uv as BufferAttribute
    for (let i = 0; i < map.count; i++) map.setXY(i, (map.getX(i) * 0.6) / TILE, (map.getY(i) * height) / TILE)
    pillar.position.set(x, height / 2, z)
    group.add(pillar)
  }
  return group
}

/** Una cruz naranja por piso con cuatro ventanitas en las esquinas. */
function crosses(face: Face, floors: number, floorHeight: number, materials: Materials): Group {
  const group = new Group()
  // En el costado de la torre van corridas hacia el norte: lo demás lo tapa la rampa.
  const shift = face.side === 'oeste' ? 0.36 : 0
  group.position.set((face.from[0] + face.to[0]) / 2 + face.out[0] * 0.02, 0, (face.from[1] + face.to[1]) / 2 - (face.to[1] - face.from[1]) * shift + face.out[1] * 0.02)
  group.rotation.y = Math.atan2(face.out[0], face.out[1])
  for (let floor = 0; floor < floors; floor++) {
    const y = floor * floorHeight + 1.75
    group.add(block(materials.orange, [-0.8, 0.8], [y - 0.55, y + 0.55], [-0.02, 0.02]))
    for (const x of [-0.58, 0.58]) for (const dy of [-0.36, 0.36]) {
      group.add(block(materials.dark, [x - 0.22, x + 0.22], [y + dy - 0.19, y + dy + 0.19], [0, 0.04]))
    }
  }
  return group
}

/** Una ventana ancha por piso, pegada al cielo raso. */
function slits(face: Face, tall: number, [first, last]: [number, number], floorHeight: number, materials: Materials): Group {
  const group = new Group()
  group.position.set((face.from[0] + face.to[0]) / 2 + face.out[0] * 0.02, 0, (face.from[1] + face.to[1]) / 2 + face.out[1] * 0.02)
  group.rotation.y = Math.atan2(face.out[0], face.out[1])
  for (let floor = first; floor < last; floor++) {
    const top = floor * floorHeight + 2.6
    group.add(block(materials.dark, [-1.5, 1.5], [top - tall, top], [-0.02, 0.04]), block(materials.concrete, [-1.6, 1.6], [top - tall - 0.09, top - tall], [-0.02, 0.1]))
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
    const low = volume.arcade ? building.floorHeight : 0
    const top = height - building.floorHeight
    const wall = (from: Volume, y0: number, y1: number, floors: [number, number]) => {
      for (const face of facesOf(from)) {
        const grey = building.wall === 'bloque' || volume.greySides?.includes(face.side)
        const accent = volume.accentTop?.includes(face.side) && y1 === height
        const base = grey ? materials.block : materials.brick
        group.add(new Mesh(panel(face, y0, accent ? top : y1), base))
        if (accent) group.add(new Mesh(panel(face, top, height), materials.plaster), ledge(face, top, materials))
        if (volume.crosses?.includes(face.side)) group.add(crosses(face, volume.floors, building.floorHeight, materials))
        else if (volume.slits?.[face.side]) group.add(slits(face, volume.slits[face.side]!, floors, building.floorHeight, materials))
        else if (!volume.blind?.includes(face.side)) windows.push(...openings(building, from, face, group.matrix, ...floors).map((o) => o.matrix))
      }
    }
    wall(volume, low, height, [low ? 1 : 0, volume.floors])
    if (low) {
      wall(atGround(volume), 0, low, [0, 1])
      group.add(arcade(volume, low, materials))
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

