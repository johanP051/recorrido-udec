/** Punto en planta, en metros: X al este, Z al sur. */
export interface Point { x: number; z: number }
export type Polygon = readonly Point[]

export const pt = (x: number, z: number): Point => ({ x, z })
export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z)
export const fromPairs = (pairs: readonly (readonly number[])[]): Point[] => pairs.map(([x, z]) => pt(x, z))

export function area(polygon: Polygon): number {
  let sum = 0
  forEachEdge(polygon, (a, b) => { sum += a.x * b.z - b.x * a.z })
  return Math.abs(sum) / 2
}

export function contains(polygon: Polygon, p: Point): boolean {
  let inside = false
  forEachEdge(polygon, (a, b) => {
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside
  })
  return inside
}

export function closestOnSegment(a: Point, b: Point, p: Point): Point {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const length2 = dx * dx + dz * dz
  const t = length2 === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / length2))
  return pt(a.x + dx * t, a.z + dz * t)
}

export function closestOnEdge(polygon: Polygon, p: Point): Point {
  let best = polygon[0]
  forEachEdge(polygon, (a, b) => {
    const q = closestOnSegment(a, b, p)
    if (distance(q, p) < distance(best, p)) best = q
  })
  return best
}

export function distanceToLine(line: readonly Point[], p: Point): number {
  let best = Infinity
  for (let i = 1; i < line.length; i++) best = Math.min(best, distance(closestOnSegment(line[i - 1], line[i], p), p))
  return best
}

export function circle(center: Point, radius: number, sides = 24): Point[] {
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2
    return pt(center.x + Math.cos(a) * radius, center.z + Math.sin(a) * radius)
  })
}

/** Ejes propios de un edificio: `u` a lo largo de la fachada y `v` hacia adentro, girados `angle` radianes. */
export interface Frame { origin: Point; angle: number }

export function toWorld({ origin, angle }: Frame, u: number, v: number): Point {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return pt(origin.x + u * c - v * s, origin.z + u * s + v * c)
}

/** Acepta polígonos con o sin el primer punto repetido al final. */
function forEachEdge(polygon: Polygon, visit: (a: Point, b: Point) => void): void {
  for (let i = 0; i < polygon.length; i++) visit(polygon[i], polygon[(i + 1) % polygon.length])
}
