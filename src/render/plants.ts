import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh, MeshLambertNodeMaterial,
  MeshStandardNodeMaterial, Object3D, PlaneGeometry, Vector3, type Material,
} from 'three/webgpu'
import { mix, mx_noise_float, normalViewGeometry, positionWorld, smoothstep, texture, vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildingOutlines, TOWER } from '../campus/buildings.ts'
import { HEDGES, PLAZA_PALMS } from '../campus/entrance.ts'
import { CONIFER, GARDEN, TOPIARY, PALMS as GARDEN_PALMS, PLANTER, WEDGE } from '../campus/gardens.ts'
import { closestOnEdge, contains, distance, fromPairs, pt, type Point } from '../campus/geo.ts'
import { obstacles } from '../campus/obstacles.ts'
import { createRng } from '../campus/rng.ts'
import { LOT, surfaceAt } from '../campus/terrain.ts'
import { frond, leaves } from './textures.ts'

const rng = createRng(2026)
const between = (a: number, b: number) => a + rng() * (b - a)
const dummy = new Object3D()

/** Copa hecha de ramilletes. Las normales salen del centro: así la luz la lee como un volumen y no como cartas. */
function crown(cards: number, radius: Vector3, size: number): BufferGeometry {
  const parts = Array.from({ length: cards }, () => {
    const a = rng() * Math.PI * 2
    const y = between(-0.85, 1)
    const r = Math.cbrt(between(0.35, 1))
    const flat = Math.sqrt(Math.max(0, 1 - y * y))
    const dir = new Vector3(Math.cos(a) * flat, y, Math.sin(a) * flat)
    const s = size * between(0.75, 1.25)
    const card = new PlaneGeometry(s, s).applyQuaternion(new Object3D().quaternion.setFromEuler(new Euler(between(0, 6), between(0, 6), between(0, 6))))
    card.translate(dir.x * r * radius.x, dir.y * r * radius.y, dir.z * r * radius.z)
    const normal = card.attributes.normal as BufferAttribute
    const up = dir.clone().add(new Vector3(0, 0.35, 0)).normalize()
    for (let i = 0; i < normal.count; i++) normal.setXYZ(i, up.x, up.y, up.z)
    return card
  })
  return mergeGeometries(parts)
}

function palmCrown(): BufferGeometry {
  return mergeGeometries(Array.from({ length: 26 }, (_, i) => {
    const length = between(2.4, 3.1)
    const g = new PlaneGeometry(1.25, length, 2, 8).translate(0, length / 2, 0)
    const p = g.attributes.position as BufferAttribute
    const lift = i < 9 ? between(0.95, 1.35) : between(0.1, 0.85)
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) / length
      const out = Math.cos(lift) * t * length
      p.setXYZ(k, p.getX(k), Math.sin(lift) * t * length - t * t * length * 0.66 - Math.abs(p.getX(k)) * 0.5, out)
    }
    g.rotateY((i / 26) * Math.PI * 2 * 2.6 + rng())
    const n = g.attributes.normal as BufferAttribute
    for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0)
    return g
  }))
}

interface Spot extends Point { scale: number; lift?: number }

function plant(group: Group, geometry: BufferGeometry, material: Material, spots: Spot[], tint?: [number, number]): void {
  const mesh = new InstancedMesh(geometry, material, spots.length)
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.lift ?? 0, s.z)
    dummy.rotation.y = s.x * 7.3 + s.z * 3.1
    dummy.scale.setScalar(s.scale)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    if (tint) mesh.setColorAt(i, new Color(tint[0]).lerp(new Color(tint[1]), rng()))
  })
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
}

const free = (p: Point, gap: number): boolean => contains(LOT, p) && surfaceAt(p) === 'pasto'
  && obstacles().every((o) => !contains(o, p) && distance(closestOnEdge(o, p), p) > gap)

const TREES = fromPairs([[42, 15.5], [44.5, 11.6], [30, 40],
  [18, 32], [9, 30.5], [1, 25.5], [-6, 22], [-13, 17], [-20, 16], [12, 34], [24, 37], [-46, 0], [-52, -61], [62, -58], [63, -10]])

/** Puntos por dentro del borde de un jardín. */
const alongEdge = (polygon: Point[], step: number, inset: number): Point[] => polygon.flatMap((a, i) => {
  const b = polygon[(i + 1) % polygon.length]
  const length = distance(a, b)
  const [ux, uz] = [(b.x - a.x) / length, (b.z - a.z) / length]
  return Array.from({ length: Math.floor(length / step) }, (_, k) => pt(a.x + ux * (k + 0.5) * step, a.z + uz * (k + 0.5) * step))
    .map((p) => [pt(p.x + uz * inset, p.z - ux * inset), pt(p.x - uz * inset, p.z + ux * inset)].find((q) => contains(polygon, q)) ?? p)
})

/** Conífera: ramilletes en cono, más cerrados hacia la punta. */
function cone(cards: number, height: number, radius: number): BufferGeometry {
  return mergeGeometries(Array.from({ length: cards }, () => {
    const t = 1 - Math.sqrt(rng())
    const a = rng() * Math.PI * 2
    const r = radius * (1 - t) ** 0.8 * between(0.2, 1)
    const s = between(0.6, 1) * (1.1 - t * 0.55)
    const card = new PlaneGeometry(s, s).applyQuaternion(new Object3D().quaternion.setFromEuler(new Euler(between(0, 6), between(0, 6), between(0, 6))))
    card.translate(Math.cos(a) * r, 0.7 + t * (height - 0.9), Math.sin(a) * r)
    const normal = card.attributes.normal as BufferAttribute
    const n = new Vector3(Math.cos(a), 0.45, Math.sin(a)).normalize()
    for (let i = 0; i < normal.count; i++) normal.setXYZ(i, n.x, n.y, n.z)
    return card
  }))
}

/** Puntos a lo largo del lindero, con salto en las entradas. */
function alongLot(from: number, to: number, step: number, inset: number): Point[] {
  const points: Point[] = []
  for (let i = from; i < to; i++) {
    const [a, b] = [LOT[i % LOT.length], LOT[(i + 1) % LOT.length]]
    const length = distance(a, b)
    const [nx, nz] = [-(b.z - a.z) / length, (b.x - a.x) / length]
    for (let d = step / 2; d < length; d += step) {
      const t = d / length
      const p = pt(a.x + (b.x - a.x) * t + nx * inset, a.z + (b.z - a.z) * t + nz * inset)
      if (contains(LOT, p) && surfaceAt(p) === 'pasto') points.push(p)
    }
  }
  return points
}

export function createPlants(): Group {
  const group = new Group()
  const leafMap = leaves()
  const foliage = new MeshLambertNodeMaterial({ map: leafMap, alphaTest: 0.45, side: DoubleSide })
  const palmMap = frond()
  const palmLeaf = new MeshLambertNodeMaterial({ map: palmMap, alphaTest: 0.4, side: DoubleSide, color: 0x86a05a })
  // Sin esto, la cara trasera de cada carta invierte la normal y la copa se ve negra.
  foliage.normalNode = palmLeaf.normalNode = normalViewGeometry
  // Luz que atraviesa las hojas: evita copas negras a contraluz.
  foliage.emissiveNode = texture(leafMap).rgb.mul(vec3(0.075, 0.1, 0.022))
  palmLeaf.emissiveNode = texture(palmMap).rgb.mul(vec3(0.05, 0.07, 0.016))
  const bark = new MeshStandardNodeMaterial({ color: 0x4a3b2e, roughness: 1 })
  const palmBark = new MeshStandardNodeMaterial({ roughness: 1 })
  // Anillos claros que deja cada hoja caída.
  const ring = positionWorld.y.mul(7.5).add(mx_noise_float(positionWorld.mul(3)).mul(0.5)).fract()
  palmBark.colorNode = mix(vec3(0.2, 0.18, 0.155), vec3(0.085, 0.072, 0.06), smoothstep(0.72, 0.9, ring))

  const trees: Spot[] = TREES.filter((p) => free(p, 1)).map((p) => ({ ...p, scale: between(0.8, 1.25) }))
  plant(group, new CylinderGeometry(0.1, 0.17, 2.8, 7).translate(0, 1.4, 0), bark, trees)
  plant(group, crown(150, new Vector3(2, 1.7, 2), 1.15).translate(0, 3.7, 0), foliage, trees, [0x55702f, 0x7f9440])

  plant(group, crown(170, new Vector3(0.95, 0.85, 0.95), 0.5).translate(0, 1.15, 0), foliage, TOPIARY.map((p) => ({ ...p, scale: between(0.9, 1.1) })), [0x3f5c26, 0x5a7a34])

  const palms: Spot[] = [...PLAZA_PALMS, ...GARDEN_PALMS].map((p) => ({ ...p, scale: between(0.85, 1.2) }))
  plant(group, new CylinderGeometry(0.13, 0.21, 4.3, 10).translate(0, 2.15, 0), palmBark, palms)
  // Capitel: el tramo liso y verdoso donde nacen las hojas.
  plant(group, new CylinderGeometry(0.09, 0.15, 1, 10).translate(0, 4.75, 0), new MeshStandardNodeMaterial({ color: 0x6b7440, roughness: 0.7 }), palms)
  plant(group, palmCrown().translate(0, 5.15, 0), palmLeaf, palms)

  // Costado norte: hilera alta y amarillenta. Sur y occidente: seto espeso.
  const north: Spot[] = alongLot(1, 3, 2.1, 1.6).map((p) => ({ ...p, scale: between(0.85, 1.25) }))
  plant(group, crown(120, new Vector3(1.4, 2.3, 1.4), 1).translate(0, 2.2, 0), foliage, north, [0x7d8a35, 0xa7a04a])
  const hedge: Spot[] = [...alongLot(13, 15, 0.75, 0.7), ...alongLot(11, 13, 0.75, 0.7), ...alongLot(7, 11, 0.75, 0.6)]
    .map((p) => ({ ...p, scale: between(0.8, 1.1) }))
  plant(group, crown(42, new Vector3(0.65, 0.95, 0.65), 0.6).translate(0, 0.85, 0), foliage, hedge, [0x3f5a26, 0x64803a])

  // Setos de los jardines: verdes, con matas rojizas entreveradas como en la foto.
  const low = [...alongEdge(GARDEN, 0.72, 0.5), ...alongEdge(WEDGE, 0.72, 0.5)]
  const bush = crown(42, new Vector3(0.6, 0.6, 0.6), 0.5).translate(0, 0.5, 0)
  const sized = (p: Point): Spot => ({ ...p, scale: between(0.8, 1.2) })
  plant(group, bush, foliage, low.filter((_, i) => i % 5 > 1).map(sized), [0x3f5a26, 0x6d8a3c])
  plant(group, bush, foliage, low.filter((_, i) => i % 5 <= 1).map(sized), [0x8a5030, 0xa87840])

  // Setos recortados: matas juntas y parejas, para que se lean como un muro verde.
  const trimmed = HEDGES.flatMap((line) => line.slice(1).flatMap((b, i) => {
    const a = line[i]
    const count = Math.max(1, Math.round(distance(a, b) / 0.42))
    return Array.from({ length: count }, (_, k): Spot => ({ ...pt(a.x + ((b.x - a.x) * (k + 0.5)) / count, a.z + ((b.z - a.z) * (k + 0.5)) / count), scale: between(0.95, 1.08) }))
  }))
  plant(group, crown(56, new Vector3(0.42, 0.56, 0.42), 0.42).translate(0, 0.56, 0), foliage, trimmed, [0x3a5424, 0x5f7a36])

  plant(group, cone(760, 8.6, 1.6), foliage, [{ ...CONIFER, scale: 1 }], [0x26361c, 0x26361c])
  plant(group, new CylinderGeometry(0.1, 0.2, 5, 7).translate(0, 2.5, 0), bark, [{ ...CONIFER, scale: 1 }])
  const bed = Array.from({ length: 16 }, (_, i) => pt(CONIFER.x + Math.cos(i * 0.39) * between(0.6, 1.4), CONIFER.z + Math.sin(i * 0.39) * between(0.6, 1.4)))
  const planter = Array.from({ length: 120 }, () => {
    const a = PLANTER.from + (PLANTER.to - PLANTER.from) * rng()
    const r = between(TOWER.radius + 0.4, PLANTER.radius - 0.25)
    return pt(TOWER.center.x + Math.cos(a) * r, TOWER.center.z + Math.sin(a) * r)
  })
  plant(group, bush, foliage, [...bed, ...planter].map((p) => ({ ...p, scale: between(0.4, 0.6) })), [0x2f4a22, 0x4d6a30])

  const shrubs: Spot[] = Array.from({ length: 900 }, () => pt(between(-45, 60), between(-60, 35)))
    .filter((p) => free(p, 0.7) && buildingOutlines().some((o) => distance(closestOnEdge(o, p), p) < 2.4)).slice(0, 90)
    .map((p) => ({ ...p, scale: between(0.45, 0.95) }))
  plant(group, crown(42, new Vector3(0.65, 0.7, 0.65), 0.55).translate(0, 0.55, 0), foliage, shrubs, [0x466428, 0x86974a])
  return group
}
