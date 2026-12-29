import { BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, MeshStandardNodeMaterial, Shape, TorusGeometry } from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { CARS, CAR_SIZE, MOTORBIKES } from '../campus/entrance.ts'
import type { Materials } from './materials.ts'
import { boxes } from './pieces.ts'

type Profile = readonly (readonly [number, number])[]
/** Perfil visto de lado, con el frente a la derecha, extruido a lo ancho. */
function extrude(profile: Profile, width: number, bevel: number) {
  const shape = new Shape()
  profile.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  return new ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -width / 2 + bevel)
}

const BODY: Profile = [[-1.98, 0.32], [1.98, 0.32], [2, 0.6], [1.85, 0.76], [0.95, 0.88], [-1.75, 0.95], [-1.98, 0.86]]
const CABIN: Profile = [[-1.62, 0.9], [0.98, 0.86], [0.32, 1.36], [-1.12, 1.4]]
const ROOF: Profile = [[-1.16, 1.36], [0.36, 1.33], [0.24, 1.42], [-1.02, 1.45]]

/** Carros genéricos: sin marca ni placa. Solo dan la escala y el aire del parqueadero. */
function cars(materials: Materials): Group {
  const spots = CARS.map(({ at, turn }) => ({ p: at, turn: -turn }))
  const paint = new MeshStandardNodeMaterial({ roughness: 0.28, metalness: 0.35 })
  const { width } = CAR_SIZE
  const painted: InstancedMesh = boxes(mergeGeometries([extrude(BODY, width, 0.07), extrude(ROOF, width - 0.36, 0.03)]), paint, spots)
  CARS.forEach(({ tint }, i) => painted.setColorAt(i, new Color(tint)))
  const wheel = (x: number, z: number) => new CylinderGeometry(0.31, 0.31, 0.2, 16).rotateX(Math.PI / 2).translate(x, 0.31, z)
  const [lamp, tail] = [0xf1efe6, 0x8f1218].map((color) => new MeshStandardNodeMaterial({ color, roughness: 0.3 }))
  const pair = (x: number) => mergeGeometries([-0.62, 0.62].map((z) => new BoxGeometry(0.06, 0.13, 0.3).translate(x, 0.72, z)))
  const group = new Group()
  group.add(painted, boxes(extrude(CABIN, width - 0.2, 0.05), materials.glass, spots), boxes(pair(1.99), lamp, spots), boxes(pair(-1.99), tail, spots),
    boxes(mergeGeometries([-1.25, 1.22].flatMap((x) => [-0.76, 0.76].map((z) => wheel(x, z)))), materials.dark, spots))
  return group
}

function motorbikes(materials: Materials): Group {
  const tyre = (x: number) => new TorusGeometry(0.27, 0.055, 6, 16).translate(x, 0.32, 0)
  const box = (w: number, h: number, d: number, x: number, y: number, tilt = 0) => new BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, 0)
  // El toro viene indexado igual que las cajas; los dos llevan posición, normal y uv.
  const frame = mergeGeometries([tyre(-0.62), tyre(0.62), box(0.75, 0.09, 0.24, -0.3, 0.8), box(0.45, 0.3, 0.26, 0, 0.45), box(0.07, 0.75, 0.07, 0.52, 0.68, 0.35), box(0.05, 0.05, 0.66, 0.4, 1.02)])
  const tank = mergeGeometries([box(0.45, 0.24, 0.26, 0.2, 0.82, -0.1), box(0.3, 0.14, 0.18, -0.66, 0.86, 0.25)])
  const spots = MOTORBIKES.map((p) => ({ p, turn: 1.45 }))
  const paint = new MeshStandardNodeMaterial({ roughness: 0.35, metalness: 0.3 })
  const tanks = boxes(tank, paint, spots)
  MOTORBIKES.forEach((_, i) => tanks.setColorAt(i, new Color([0x9c1f24, 0x24282b, 0x24499a, 0x2b2e30, 0xd0d2d0][i % 5])))
  const group = new Group()
  group.add(boxes(frame, materials.dark, spots), tanks)
  return group
}

export function createVehicles(materials: Materials): Group {
  const group = new Group()
  group.add(cars(materials), motorbikes(materials))
  return group
}
