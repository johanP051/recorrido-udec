import { BoxGeometry, BufferAttribute, BufferGeometry, Group, Mesh, Shape, ShapeGeometry, type Material } from 'three/webgpu'
import { riseOf, type Volume } from '../campus/buildings.ts'
import { TILE, type Materials } from './materials.ts'
import { block } from './pieces.ts'

const EAVE = 0.45

/** Altura de la media bóveda sobre su alero, según `v`. */
export const vaultAt = (volume: Volume, v: number): number => {
  const crest = volume.crest ?? volume.v[0]
  return riseOf(volume) * (1 - ((v - crest) / (volume.v[1] - crest)) ** 2)
}

/** Perfil de la curva en (v, y), con vuelo `extra`. */
function profile(volume: Volume, extra: number): [number, number][] {
  const [v0, v1] = volume.v
  const vault = volume.roof === 'media bóveda'
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16
    if (vault) { const v = v0 + (v1 + extra - v0) * t; return [v, vaultAt(volume, v)] }
    const s = t * 2 - 1
    return [(v0 + v1) / 2 + s * ((v1 - v0) / 2 + extra), riseOf(volume) * (1 - s * s)]
  })
}

function curved(volume: Volume, height: number, materials: Materials): Group {
  const group = new Group()
  const { u, v } = volume
  const vertices: number[] = []
  const uvs: number[] = []
  const index: number[] = []
  profile(volume, EAVE).forEach(([z, y], i) => {
    for (const x of [u[0] - EAVE, u[1] + EAVE]) { vertices.push(x, height + y + 0.1, z); uvs.push(x / TILE, i / 4) }
    if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1)
  })
  const shell = new BufferGeometry()
  shell.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  shell.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  shell.setIndex(index)
  shell.computeVertexNormals()
  group.add(new Mesh(shell, materials.roof(volume.roofColor)))
  if (volume.roof === 'media bóveda') return group
  // Tímpanos: cierran el espacio entre el muro y la curva.
  const line = profile(volume, 0).map(([z, y]): [number, number] => [z, height + y])
  for (const end of [0, 1] as const) group.add(gable([[v[0], height], ...line, [v[1], height]], u[end], end ? 1 : -1, materials.plaster))
  return group
}

/** Paño plano en el plano `u = x`, dado por su silueta en (v, y). `facing` 1 mira al oriente y -1 al occidente. */
export function gable(outline: [number, number][], x: number, facing: 1 | -1, material: Material): Mesh {
  const shape = new Shape()
  outline.forEach(([v, y], i) => (i ? shape.lineTo(-facing * v, y) : shape.moveTo(-facing * v, y)))
  const geometry = new ShapeGeometry(shape)
  const map = geometry.attributes.uv as BufferAttribute
  for (let i = 0; i < map.count; i++) map.setXY(i, map.getX(i) / TILE, map.getY(i) / TILE)
  const mesh = new Mesh(geometry.rotateY((facing * Math.PI) / 2), material)
  mesh.position.x = x
  return mesh
}

/** Teja ondulada hundida detrás de un antepecho del mismo material del muro. */
function sunken(volume: Volume, height: number, materials: Materials, wall: Material): Group {
  const { u, v } = volume
  const top = height + 0.6
  const middle = (v[0] + v[1]) / 2
  const group = new Group()
  group.add(block(wall, u, [height, top], [v[1] - 0.2, v[1]]), block(wall, u, [height, top], [v[0], v[0] + 0.2]),
    block(wall, [u[0], u[0] + 0.2], [height, top], v), block(materials.concrete, [u[0] - 0.05, u[1]], [top, top + 0.07], [v[1] - 0.25, v[1] + 0.05]),
    block(materials.concrete, [u[0] - 0.05, u[1]], [top, top + 0.07], [v[0] - 0.05, v[0] + 0.25]), block(materials.concrete, [u[0] - 0.05, u[0] + 0.25], [top, top + 0.07], v))
  for (const side of [-1, 1]) {
    const half = (v[1] - v[0]) / 2
    const sheet = new Mesh(new BoxGeometry(u[1] - u[0], 0.08, Math.hypot(half, 0.35)), materials.roof(volume.roofColor))
    sheet.position.set((u[0] + u[1]) / 2, height + 0.28, middle + (side * half) / 2)
    sheet.rotation.x = side * Math.atan2(0.35, half)
    group.add(sheet)
  }
  return group
}

export function roofOf(volume: Volume, height: number, materials: Materials, wall: Material): Group {
  if (volume.roof === 'con antepecho') return sunken(volume, height, materials, wall)
  if (volume.roof !== 'plano') return curved(volume, height, materials)
  const group = new Group()
  const { u, v } = volume
  group.add(block(materials.roof(volume.roofColor), [u[0] - EAVE, u[1] + EAVE], [height, height + 0.28], [v[0] - EAVE, v[1] + EAVE]))
  return group
}
