import osm from './osm.json'
import { arcadeStrip, BUILDINGS, volumeOutline } from './buildings.ts'
import { circle, contains, distanceToLine, fromPairs, type Point } from './geo.ts'
import { FLAGS, GYM, PLAZA, SEATING, THRESHOLD } from './entrance.ts'
import { HALLWAY, JOINT, TOWER_COURT } from './gardens.ts'
import { BLEACHERS, corners, COURTS_OUTLINE, LAB, PASSAGE, SHED, ZIGZAG } from './structures.ts'

export type Surface = 'pasto' | 'asfalto' | 'concreto' | 'ladrillo' | 'cancha' | 'baldosa' | 'adoquín'
export type Patch = { surface: Surface } & ({ polygon: Point[] } | { line: Point[]; width: number })

interface Way { kind: Record<string, string | undefined>; name?: string; points: number[][] }
const ways = osm.ways as unknown as Record<string, Way>
export const outline = (id: number): Point[] => fromPairs(ways[id].points.slice(0, -1))

/**
 * Lindero del lote. OpenStreetMap lo cruza por el Bloque Administrativo; aquí el costado norte se corre
 * hasta 5 m para que el edificio quede adentro, como en el plano oficial.
 */
export const LOT: Point[] = fromPairs([
  [-47, 6.1], [-108.9, -27.3], [-43.1, -64.5], [12.7, -64], [34, -67.6], [58.5, -69.6], [66.2, -66],
  [65.1, -25.2], [64.8, -11.4], [61.8, -6.1], [49.9, 14.6], [56.7, 30.7], [40, 56.3], [19.4, 44.4],
])

/** Dentro del lote, de abajo hacia arriba: el último que contiene un punto manda. */
export const INNER: Patch[] = [
  { surface: 'asfalto', polygon: outline(413717551) },
  { surface: 'asfalto', polygon: fromPairs([[29.3, -28], [45, -29.6], [49.9, -24.8], [50.4, -31], [56.2, -31], [56.2, -24.6], [62, -23.8], [61.6, -13.6], [57, -10.2], [49.4, -9.8], [44.6, -10], [32, -9.6], [29.3, -11]]) },
  { surface: 'asfalto', line: fromPairs([[43.6, -43.4], [52.9, -32.1], [56, -31.2], [70, -30.7]]), width: 5.5 },
  { surface: 'pasto', polygon: circle(FLAGS.center, FLAGS.lawn, 20) },
  { surface: 'asfalto', line: fromPairs([[62, 27], [54, 28.5], [44, 21], [32, 21]]), width: 2.6 },
  ...[27, 32, 37].map((z): Patch => ({ surface: 'asfalto', line: fromPairs([[29, z], [48, z - 1.5]]), width: 1.3 })),
  { surface: 'concreto', line: fromPairs([[46, 1.4], [34.3, -3]]), width: 3.6 },
  { surface: 'concreto', polygon: HALLWAY },
  { surface: 'concreto', line: fromPairs([[23.4, -7], [22.2, -27], [20.8, -47]]), width: 3.4 },
  { surface: 'concreto', polygon: TOWER_COURT },
  { surface: 'ladrillo', polygon: JOINT },
  { surface: 'concreto', line: fromPairs([[26, 1.4], [30.2, 4.2], [30.8, 14], [28, 24], [22, 26.5], [10, 25.5], [-1, 21], [-9, 17.5], [-14, 11], [-24, 8], [-31, 2.7], [-38, 3.2], [-46.5, 1.6], [-52, -4.5]]), width: 1.8 },
  { surface: 'ladrillo', line: fromPairs([[-6.4, -13.8], [-36.3, -18]]), width: 2.4 },
  { surface: 'concreto', line: fromPairs([[-36.3, -18], [-37.3, -24], [-40.5, -27.5]]), width: 1.6 },
  { surface: 'ladrillo', line: fromPairs([[-7.6, -11.4], [-6.8, -9.6], [24.6, -5.1], [25.4, 2]]), width: 2.6 },
  // Tapas de concreto en el pasto, al lado del andén de ladrillo.
  ...[-31, -26.5, -22, -17.5, -13].map((x): Patch => ({ surface: 'concreto', line: fromPairs([[x, -19 + (x + 31) * 0.14], [x + 0.5, -18.93 + (x + 31) * 0.14]]), width: 0.8 })),
  ...BUILDINGS.flatMap((b) => b.volumes.filter((v) => v.arcade).map((v): Patch => (
    { surface: b.id === 'bloque-a' ? 'baldosa' : 'ladrillo', polygon: volumeOutline(b, { ...v, v: arcadeStrip(v) }) }))),
  // Andén de losas al pie del Bloque A.
  { surface: 'concreto', line: fromPairs([[-10.4, -27.4], [20, -30.1]]), width: 2 },
  { surface: 'adoquín', polygon: circle(SEATING.center, SEATING.radius, 32) },
  { surface: 'adoquín', polygon: circle(GYM.center, GYM.radius, 32) },
  { surface: 'ladrillo', polygon: THRESHOLD },
  { surface: 'ladrillo', polygon: circle(PLAZA.center, PLAZA.radius, 40) },
  { surface: 'cancha', polygon: COURTS_OUTLINE },
  ...[BLEACHERS, PASSAGE, SHED, LAB.building, ZIGZAG.box].map((box): Patch => ({ surface: 'concreto', polygon: corners(box) })),
]

const ROAD_WIDTH: Record<string, number> = {
  primary: 8, secondary: 7, secondary_link: 5, tertiary: 6.5, residential: 6, service: 4, cycleway: 2.2, footway: 2, path: 1.4,
}

/** Calles y senderos del vecindario, fuera del lote. */
export const OUTER: Patch[] = Object.values(ways).flatMap((way): Patch[] => {
  const width = ROAD_WIDTH[way.kind.highway ?? '']
  if (!width) return []
  const surface = width < 3 ? 'concreto' : 'asfalto'
  return [{ surface, line: fromPairs(way.points), width }]
})

/** Incluye 1356055263: una figura de febrero de 2025 junto a las canchas que las fotos desmienten (allí hay pasto). */
const OWN = new Set(['1356055258', '1356055259', '1356055260', '1356055261', '1356055263'])
/** Volúmenes vecinos, solo como fondo. */
export const NEIGHBOURS: Point[][] = Object.entries(ways)
  .filter(([id, way]) => way.kind.building && !OWN.has(id) && way.points.length > 4)
  .map(([, way]) => fromPairs(way.points.slice(0, -1)))

export function surfaceAt(p: Point): Surface {
  for (let i = INNER.length - 1; i >= 0; i--) {
    const patch = INNER[i]
    const hit = 'polygon' in patch ? contains(patch.polygon, p) : distanceToLine(patch.line, p) < patch.width / 2
    if (hit) return patch.surface
  }
  return 'pasto'
}
