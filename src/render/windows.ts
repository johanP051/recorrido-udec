import { BoxGeometry, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { heightOf, riseOf, type Bay, type Building, type Side, type Volume } from '../campus/buildings.ts'
import type { Materials } from './materials.ts'

export interface Face { side: Side; from: [number, number]; to: [number, number]; out: [number, number] }
export const facesOf = ({ u, v }: Volume): Face[] => [
  { side: 'norte', from: [u[1], v[0]], to: [u[0], v[0]], out: [0, -1] },
  { side: 'sur', from: [u[0], v[1]], to: [u[1], v[1]], out: [0, 1] },
  { side: 'este', from: [u[1], v[1]], to: [u[1], v[0]], out: [1, 0] },
  { side: 'oeste', from: [u[0], v[0]], to: [u[0], v[1]], out: [-1, 0] },
]

/** Verdadero si ese punto de la fachada queda tapado por otro volumen del mismo edificio. */
const covered = (building: Building, own: Volume, u: number, v: number, y: number): boolean => building.volumes.some((o) =>
  o.u !== own.u && u > o.u[0] - 0.05 && u < o.u[1] + 0.05 && v > o.v[0] - 0.05 && v < o.v[1] + 0.05 && y < heightOf(building, o) + riseOf(o) + 0.3)

/** Sin medidas, las ventanas se reparten. En los muros grises son angostas y van más juntas. */
function spread(volume: Volume, { side, from, to }: Face): Bay[] {
  const [pitch, width] = volume.greySides?.includes(side) && volume.floors > 1 ? [1.8, 0.96] : [3.7, 2.1]
  const axis = side === 'norte' || side === 'sur' ? 0 : 1
  const [low, high] = [Math.min(from[axis], to[axis]), Math.max(from[axis], to[axis])]
  const count = Math.max(0, Math.floor((high - low - 1) / pitch))
  return Array.from({ length: count }, (_, i) => ({ at: (low + high) / 2 + (i - (count - 1) / 2) * pitch, width }))
}

/** Dónde va cada ventana de una fachada, entre dos pisos. La pieza base mide 1,6 x 1,6 m. */
export function openings(building: Building, volume: Volume, face: Face, frame: Matrix4, from: number, to: number): Matrix4[] {
  const horizontal = face.out[0] === 0
  const [low, high] = horizontal ? volume.u : volume.v
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(face.out[0], face.out[1]))
  const result: Matrix4[] = []
  for (const { at, width, floors, height = 1.6 } of volume.windows?.[face.side] ?? spread(volume, face)) {
    if (at - width / 2 < low || at + width / 2 > high) continue
    const [x, z] = horizontal ? [at, face.from[1]] : [face.from[0], at]
    for (let floor = from; floor < to; floor++) {
      if (floors && !floors.includes(floor)) continue
      const y = floor * building.floorHeight + building.floorHeight - 1.35
      if (covered(building, volume, x + face.out[0] * 0.4, z + face.out[1] * 0.4, y)) continue
      const spot = new Vector3(x + face.out[0] * 0.01, y - Math.max(0, height - 1.6) / 2, z + face.out[1] * 0.01)
      result.push(frame.clone().multiply(new Matrix4().compose(spot, turn, new Vector3(width / 1.6, height / 1.6, 1))))
    }
  }
  return result
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z)

/** Marco negro con parteluz, rejilla de ventilación arriba y vidrio que abre por abajo. */
const frameParts = () => mergeGeometries([
  box(1.64, 0.06, 0.12, 0, 0.79, 0.03), box(1.64, 0.06, 0.12, 0, -0.79, 0.03), box(0.04, 1.6, 0.12, -0.8, 0, 0.03),
  box(0.04, 1.6, 0.12, 0.8, 0, 0.03), box(0.03, 1.6, 0.08, 0, 0, 0.03), box(1.6, 0.04, 0.08, 0, 0.42, 0.03), box(1.6, 0.04, 0.08, 0, -0.38, 0.03),
  ...[0.5, 0.58, 0.66, 0.74].map((y) => new BoxGeometry(1.58, 0.05, 0.07).rotateX(0.5).translate(0, y, 0.03)),
])

export function createWindows(spots: Matrix4[], materials: Materials): Group {
  const place = (mesh: InstancedMesh, list: Matrix4[]) => { list.forEach((m, i) => mesh.setMatrixAt(i, m)); return mesh }
  const group = new Group()
  // Una de cada tres tiene el vidrio de abajo entreabierto, como en casi todas las tomas.
  const ajar = spots.filter((_, i) => (i * 7) % 5 < 2)
  const sash = mergeGeometries([new BoxGeometry(0.74, 0.4, 0.02).translate(0, -0.2, 0).rotateX(-0.5).translate(0.4, -0.38, 0.06)])
  group.add(place(new InstancedMesh(new BoxGeometry(1.62, 1.6, 0.04), materials.glass, spots.length), spots),
    place(new InstancedMesh(frameParts(), materials.dark, spots.length), spots),
    place(new InstancedMesh(box(1.72, 0.09, 0.16, 0, -0.86, 0.05), materials.concrete, spots.length), spots),
    place(new InstancedMesh(sash, materials.glass, ajar.length), ajar))
  return group
}
