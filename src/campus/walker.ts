import { obstacles } from './obstacles.ts'
import { closestOnEdge, contains, distance, pt, type Point, type Polygon } from './geo.ts'
import { LOT } from './terrain.ts'

export const EYE_HEIGHT = 1.65
const BODY = 0.4
const WALK = 2.1
const RUN = 5.5
/** Cada obstáculo con su recuadro, para no revisar los que están lejos. */
const WALLS = obstacles().map((shape) => {
  const [xs, zs] = [shape.map((p) => p.x), shape.map((p) => p.z)]
  return { shape, west: Math.min(...xs) - BODY, east: Math.max(...xs) + BODY, north: Math.min(...zs) - BODY, south: Math.max(...zs) + BODY }
})

export interface Steps { forward: number; right: number; run: boolean }

/** Quien recorre la sede. No sabe de cámaras ni de teclado. */
export class Walker {
  position: Point = pt(46, 2)
  /** 0 mira al norte; crece hacia el oriente. */
  heading = -Math.PI / 2 - 0.16
  /** Metros caminados, para el ritmo de los pasos. */
  walked = 0
  /** Verdadero mientras empuja contra algo. */
  blocked = false

  update(steps: Steps, dt: number): void {
    const size = Math.hypot(steps.forward, steps.right)
    this.blocked = false
    if (size < 0.01) return
    const reach = ((steps.run ? RUN : WALK) * dt) / Math.max(1, size)
    const [s, c] = [Math.sin(this.heading), Math.cos(this.heading)]
    const wanted = pt(
      this.position.x + (steps.forward * s + steps.right * c) * reach,
      this.position.z + (-steps.forward * c + steps.right * s) * reach,
    )
    const next = resolve(wanted)
    const moved = distance(this.position, next)
    this.blocked = moved < reach * size * 0.35
    this.walked += moved
    this.position = next
  }

  goTo(arrival: Point, lookAt: Point): void {
    this.position = resolve(arrival)
    this.heading = Math.atan2(lookAt.x - this.position.x, -(lookAt.z - this.position.z))
  }
}

/** Saca el punto de paredes y lindero. Dos pasadas bastan para las esquinas entre dos muros. */
export function resolve(p: Point): Point {
  let q = p
  for (let pass = 0; pass < 2; pass++) {
    for (const { shape, west, east, north, south } of WALLS) {
      if (q.x > west && q.x < east && q.z > north && q.z < south) q = pushOut(shape, q, contains(shape, q))
    }
    if (!contains(LOT, q)) q = pushOut(LOT, q, true)
    else q = pushOut(LOT, q, false)
  }
  return q
}

function pushOut(edge: Polygon, p: Point, wrongSide: boolean): Point {
  const near = closestOnEdge(edge, p)
  const d = distance(near, p)
  if (!wrongSide && d >= BODY) return p
  if (d < 1e-6) return p
  const scale = ((wrongSide ? -1 : 1) * BODY) / d
  return pt(near.x + (p.x - near.x) * scale, near.z + (p.z - near.z) * scale)
}
