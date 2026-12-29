import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardNodeMaterial, TorusGeometry, type BufferGeometry } from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BINS, GYM, LAMPS, PLAZA, SEATING } from '../campus/entrance.ts'
import { HALLWAY } from '../campus/gardens.ts'
import { distance, pt } from '../campus/geo.ts'
import type { Materials } from './materials.ts'
import { bar, block, boxes } from './pieces.ts'

const box = (w: number, h: number, d: number, x: number, y: number, z: number): BufferGeometry => new BoxGeometry(w, h, d).translate(x, y, z)
const spotsOf = (list: [number, number, number][]) => list.map(([x, z, turn]) => ({ p: pt(x, z), turn: -turn }))

/** Sobre el borde del pasillo y de la placita. El giro dice hacia dónde miran. */
const BENCHES: [number, number, number][] = [
  [-8.9, -20.6, -1.45], [-4.2, -22.5, 1.55], [1, -17.1, 0.37], [6.6, -14.9, 0.37], [12.8, -12.5, 0.37], [18.4, -10.4, 0.37], [32, -5.3, 0.37],
  [0.8, -14.3, 3.51], [6.4, -12.2, 3.51], [11.4, -10.2, 3.51], [16, -8.5, 3.51], [28, -4, 3.51],
  [SEATING.center.x - 1.9, SEATING.center.z + 1.6, 3.9], [SEATING.center.x + 1.6, SEATING.center.z + 2, 2.4], [SEATING.center.x - 1.4, SEATING.center.z - 2.1, -0.6],
]

/** Banca de listones sobre dos costados de hierro con volutas. */
function benches(materials: Materials): Group {
  const slats = mergeGeometries([-0.19, -0.06, 0.07, 0.2].map((z) => box(1.5, 0.035, 0.1, 0, 0.45, z))
    .concat([0.58, 0.71, 0.84].map((y) => box(1.5, 0.1, 0.035, 0, y, -0.27 - (y - 0.58) * 0.25))))
  const curl = (r: number, y: number, z: number) => new TorusGeometry(r, 0.022, 5, 14, Math.PI * 1.6).rotateY(Math.PI / 2).translate(0, y, z)
  const side = [box(0.05, 0.42, 0.05, 0, 0.21, 0.2), box(0.05, 0.42, 0.05, 0, 0.21, -0.24), box(0.05, 0.05, 0.52, 0, 0.42, 0), box(0.05, 0.48, 0.045, 0, 0.66, -0.3), box(0.06, 0.04, 0.42, 0, 0.66, -0.02),
    curl(0.1, 0.56, 0.17), curl(0.08, 0.27, 0.12), curl(0.08, 0.27, -0.14)]
  const iron = mergeGeometries([-0.7, 0.7].flatMap((x) => side.map((g) => g.clone().translate(x, 0, 0))))
  const wood = new MeshStandardNodeMaterial({ color: 0x5a3626, roughness: 0.7 })
  const group = new Group()
  group.add(boxes(slats, wood, spotsOf(BENCHES)), boxes(iron, materials.dark, spotsOf(BENCHES)))
  return group
}

/** Poste negro con dos brazos y dos luminarias blancas. */
function lamps(materials: Materials): Group {
  const post = mergeGeometries([new CylinderGeometry(0.045, 0.075, 4.6, 8).translate(0, 2.3, 0), new CylinderGeometry(0.12, 0.14, 0.35, 8).translate(0, 0.17, 0),
    ...[-1, 1].map((s) => new BoxGeometry(0.85, 0.04, 0.04).rotateZ(s * 0.3).translate(s * 0.4, 4.6, 0))])
  const head = mergeGeometries([-1, 1].map((s) => new BoxGeometry(0.5, 0.07, 0.2).rotateZ(s * 0.1).translate(s * 0.95, 4.74, 0)))
  const white = new MeshStandardNodeMaterial({ color: 0xe4e6e2, roughness: 0.4 })
  const group = new Group()
  group.add(boxes(post, materials.dark, spotsOf(LAMPS)), boxes(head, white, spotsOf(LAMPS)))
  return group
}

/** Tres canecas de acero bajo un techito curvo. */
function bins(materials: Materials): Group {
  const steel = new MeshStandardNodeMaterial({ color: 0xa9adab, roughness: 0.4, metalness: 0.55 })
  const body = mergeGeometries([-0.37, 0, 0.37].map((x) => box(0.35, 0.78, 0.42, x, 0.5, 0))
    .concat(Array.from({ length: 5 }, (_, i) => new BoxGeometry(1.3, 0.02, 0.17).rotateX((i - 2) * -0.2).translate(0, 1.98 - (i - 2) ** 2 * 0.03, (i - 2) * 0.16))))
  const dark = mergeGeometries([box(0.05, 1.95, 0.05, -0.6, 0.97, 0), box(0.05, 1.95, 0.05, 0.6, 0.97, 0), ...[-0.37, 0, 0.37].map((x) => box(0.22, 0.02, 0.2, x, 0.9, 0))])
  const labels = [0x3f8a4e, 0xe2e4e0, 0x2a2d2e]
  const group = new Group()
  group.add(boxes(body, steel, spotsOf(BINS)), boxes(dark, materials.dark, spotsOf(BINS)))
  labels.forEach((color, i) => group.add(boxes(box(0.22, 0.4, 0.01, (i - 1) * 0.37, 0.55, 0.215), new MeshStandardNodeMaterial({ color, roughness: 0.6 }), spotsOf(BINS))))
  return group
}

/** Borde de ladrillo del pasillo de entrada. */
function kerbs(materials: Materials): Group {
  const group = new Group()
  // Se interrumpe en el cruce hacia el Bloque A y frente a la esquina del B.
  for (const [a, b] of [[HALLWAY[0], pt(27, -3.74)], [pt(19, -6.7), HALLWAY[2]], [HALLWAY[3], pt(20.8, -10.1)], [pt(26.2, -7.95), HALLWAY[5]]]) {
    group.add(boxes(new BoxGeometry(1, 0.07, 0.14).translate(0, 0.035, 0), materials.brick,
      [{ p: pt((a.x + b.x) / 2, (a.z + b.z) / 2), turn: -Math.atan2(b.z - a.z, b.x - a.x), length: distance(a, b) }]))
  }
  return group
}

/** Máquinas para ejercicio, esquemáticas: las tomas de dron no dejan ver el modelo. */
function gym(): Group {
  const paint = new MeshStandardNodeMaterial({ color: 0xc9ccc8, roughness: 0.45, metalness: 0.3 })
  const group = new Group()
  for (const [x, z, turn] of [[-1.9, -0.8, 0.3], [0.9, -1.7, 1.4], [0.4, 1.6, 2.6]]) {
    const machine = new Group()
    machine.position.set(GYM.center.x + x, 0, GYM.center.z + z)
    machine.rotation.y = turn
    machine.add(bar(paint, [0, 0, 0], [0, 1.6, 0], 0.09), bar(paint, [0, 1.55, 0], [0.7, 1.35, 0], 0.05), bar(paint, [0, 1.55, 0], [-0.7, 1.35, 0], 0.05),
      bar(paint, [0.7, 1.35, 0], [0.75, 0.35, 0], 0.04), bar(paint, [-0.7, 1.35, 0], [-0.75, 0.35, 0], 0.04), block(paint, [0.6, 0.9], [0.3, 0.34], [-0.17, 0.17]), block(paint, [-0.9, -0.6], [0.3, 0.34], [-0.17, 0.17]))
    group.add(machine)
  }
  return group
}

export function createFurniture(materials: Materials): Group {
  const drain = new Mesh(new CylinderGeometry(0.45, 0.45, 0.02, 24), materials.concrete)
  drain.position.set(PLAZA.center.x, 0.01, PLAZA.center.z)
  const group = new Group()
  group.add(benches(materials), lamps(materials), bins(materials), kerbs(materials), gym(), drain)
  return group
}
