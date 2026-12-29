import { BoxGeometry, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh } from 'three/webgpu'
import { arcadeStrip, atGround, BUILDINGS, heightOf, pillars, type Building, type Volume } from '../campus/buildings.ts'
import { createFacades, hasOwnWalls } from './facades.ts'
import { TILE, wallOf, type Materials } from './materials.ts'
import { block, fuse } from './pieces.ts'
import { roofOf } from './roofs.ts'
import { createWindows, facesOf, openings, type Face } from './windows.ts'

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

/** Cornisa que separa el piso mostaza del ladrillo. */
const ledge = ({ from, to }: Face, y: number, materials: Materials): Mesh => block(materials.concrete,
  [Math.min(from[0], to[0]) - 0.05, Math.max(from[0], to[0]) + 0.05], [y - 0.08, y + 0.08], [Math.min(from[1], to[1]) - 0.05, Math.max(from[1], to[1]) + 0.05])

/** Cielo raso claro y columnas de ladrillo del corredor. */
function arcade(volume: Volume, height: number, wall: Materials['brick'], materials: Materials): Group {
  const group = new Group()
  const [from, to] = arcadeStrip(volume)
  group.add(block(materials.ceiling, volume.u, [height - 0.05, height], [from + 0.02, to - 0.02]))
  for (const [x, z] of pillars(volume)) {
    const pillar = new Mesh(new BoxGeometry(0.6, height, 0.6), wall)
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
  const base = wallOf(materials, building.wall)
  for (const volume of building.volumes) {
    const height = heightOf(building, volume)
    const low = volume.arcade ? building.floorHeight : 0
    const top = height - (volume.accentHeight ?? building.floorHeight)
    const wall = (from: Volume, y0: number, y1: number, floors: [number, number]) => {
      for (const face of facesOf(from)) {
        const accent = volume.accentTop?.includes(face.side) && y1 === height
        group.add(new Mesh(panel(face, y0, accent ? top : y1), volume.greySides?.includes(face.side) ? materials.block : base))
        if (accent) group.add(new Mesh(panel(face, top, height), materials.plaster), ledge(face, top, materials))
        if (volume.crosses?.includes(face.side)) group.add(crosses(face, volume.floors, building.floorHeight, materials))
        else if (volume.slits?.[face.side]) group.add(slits(face, volume.slits[face.side]!, floors, building.floorHeight, materials))
        else if (!volume.blind?.includes(face.side)) windows.push(...openings(building, from, face, group.matrix, ...floors))
      }
    }
    group.add(roofOf(volume, height, materials, volume.greySides?.includes('oeste') ? materials.block : base))
    if (hasOwnWalls(building, volume)) continue
    wall(volume, low, height, [low ? 1 : 0, volume.floors])
    if (low) {
      wall(atGround(volume), 0, low, [0, 1])
      group.add(arcade(volume, low, base, materials))
    }
  }
  return group
}

export function createBuildings(materials: Materials): Group {
  const loose = new Group()
  const windows: Matrix4[] = []
  for (const building of BUILDINGS) loose.add(createBuilding(building, materials, windows))
  loose.add(createFacades(materials))
  const all = fuse(loose)
  all.add(createWindows(windows, materials))
  return all
}
