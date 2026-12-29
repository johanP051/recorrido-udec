import { circle, distance, fromPairs, pt, type Point } from './geo.ts'

/**
 * Portería peatonal, plaza, escultura y parqueadero central. Posiciones recuperadas de tres tomas de dron
 * publicadas por la universidad: error probable de dos o tres metros. Ver docs/fuentes.md.
 */

export const PLAZA = { center: pt(48.3, 1.2), radius: 7.4 }

/** Tramo del lindero que cierra la plaza hacia la avenida. `gate` son metros a lo largo: la hoja y el paso abierto. */
export const FRONT = { from: pt(61.8, -6.1), to: pt(49.9, 14.6), gate: [8.6, 13.8] as const, passage: 1.5 }
export const alongFront = (metres: number, inward = 0): Point => {
  const length = distance(FRONT.from, FRONT.to)
  const [ux, uz] = [(FRONT.to.x - FRONT.from.x) / length, (FRONT.to.z - FRONT.from.z) / length]
  return pt(FRONT.from.x + ux * metres - uz * inward, FRONT.from.z + uz * metres + ux * inward)
}
/** Piso de ladrillo entre la plaza y la reja. */
export const THRESHOLD: Point[] = [alongFront(7.2), alongFront(17.6), alongFront(16.4, 4.5), alongFront(8.4, 4.5)]

/** Carpa blanca con la mesa de registro, al lado del paso. */
export const TENT = { center: alongFront(17.2, 2.4), size: 3, height: 2.3, turn: 0.52 }

/** Conjunto alado sobre pedestal, al norte de la plaza y mirándola. Alturas medidas en dos tomas, ± 0,5 m. */
export const STATUE = { center: pt(47.2, -7.8), side: 2.1, base: 4.6, figure: 3.5, tip: 6.1 }

/** Cuatro astas frente al parqueadero, en su óvalo de pasto. */
export const FLAGS = { center: pt(46.4, -18.8), step: 0.75, height: 7, lawn: 2.3 }

/** Placitas de adoquín calado al oriente del Bloque B: la de bancas y la de máquinas para ejercicio. */
export const SEATING = { center: pt(34.4, 3.6), radius: 3.1 }
export const GYM = { center: pt(36.6, 11.2), radius: 4.1 }

const arc = (c: Point, radius: number, from: number, to: number): Point[] => {
  const steps = Math.max(2, Math.round((Math.abs(to - from) * radius) / 1.2))
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps
    return pt(c.x + Math.cos(a) * radius, c.z + Math.sin(a) * radius)
  })
}

/** Setos recortados, por su eje. */
export const HEDGES: Point[][] = [
  fromPairs([[28.4, -10.6], [28.4, -28.4]]),
  fromPairs([[28.4, -30.6], [45.6, -31.9], [49.4, -27.2]]),
  fromPairs([[29.4, -8.9], [35.4, -6.4], [40.4, -4.6]]),
  arc(PLAZA.center, 8.2, 1.05, 2.5),
  arc(PLAZA.center, 8.2, -2.6, -2.05),
  arc(PLAZA.center, 8.2, -1.2, -0.62),
  arc(SEATING.center, 3.9, 0.35, 3.9),
]
const HEDGE_WIDTH = 0.8
/** Cada tramo de seto, como rectángulo que detiene a quien camina. */
export const hedgeOutlines = (): Point[][] => HEDGES.flatMap((line) => line.slice(1).map((b, i) => {
  const a = line[i]
  const k = HEDGE_WIDTH / 2 / distance(a, b)
  const [nx, nz] = [-(b.z - a.z) * k, (b.x - a.x) * k]
  return [pt(a.x + nx, a.z + nz), pt(b.x + nx, b.z + nz), pt(b.x - nx, b.z - nz), pt(a.x - nx, a.z - nz)]
}))

export const PLAZA_PALMS: Point[] = fromPairs([
  [51.9, -8.4], [43.2, -6.4], [41.6, 6.9], [38.4, -6.6], [33.4, -8.6], [29.8, -31.9], [34, -32.3], [38.2, -32.6], [42.4, -32.9],
])

/** Carros de ejemplo, como estaban parqueados en los videos. El giro 0 los pone mirando al oriente. */
export interface Car { at: Point; turn: number; tint: number }
const [WHITE, SILVER, GRAPHITE, WINE, BLUE] = [0xe4e5e3, 0x9ea3a6, 0x33383c, 0x7c1f27, 0x2c4659]
export const CARS: Car[] = ([
  [32.2, -26, 0, SILVER], [32.2, -23.3, 0, WHITE], [32.4, -20.6, 0, WINE], [32.2, -15.2, 0, GRAPHITE], [32.3, -12.5, 0, WHITE],
  [41.4, -15.2, 0, WHITE], [41.3, -12.6, 0, GRAPHITE], [41.6, -21.4, 0, WHITE],
  [58.9, -21.4, 0, SILVER], [58.8, -18.7, 0, BLUE], [58.9, -16.1, 0, GRAPHITE], [58.4, -13.4, 0, WHITE],
  [30.6, -36.6, 1.5, WINE], [33.4, -36.9, 1.5, WHITE], [39.2, -37.2, 1.5, SILVER], [30.4, -52.4, 0.05, WHITE], [61, -42.6, 0, GRAPHITE],
] as const).map(([x, z, turn, tint]) => ({ at: pt(x, z), turn, tint }))
export const CAR_SIZE = { length: 4.1, width: 1.7 }

/** Motos junto a su portería. */
export const MOTORBIKES: Point[] = Array.from({ length: 13 }, (_, i) => pt(33.5 + i * 0.95, 24.4 - i * 0.05))

/** Lámparas de dos brazos: x, z y rumbo de los brazos. */
export const LAMPS: [number, number, number][] = [
  [37.2, -5.7, 0.37], [30, -8.4, 0.37], [17.6, -12.8, 0.37], [5.6, -17.4, 0.37], [30.6, -1.9, 0.37], [-7.2, -13.4, 0.37],
  [21, -19.2, 1.5], [26.2, -26.4, 1.5], [43.9, 8.6, 0.8], [55.2, -36, 0], [37.8, -0.5, 0.4],
]
/** Puntos ecológicos: tres canecas bajo un techito curvo. */
export const BINS: [number, number, number][] = [[9.4, -14.55, 0.37], [-4.3, -23.6, 1.55], [28.6, -7.1, 0.37], [38.6, 1.4, -1.2]]

export const statueOutline = (): Point[] => {
  const { center: { x, z }, side } = STATUE
  const h = side / 2 + 0.1
  return fromPairs([[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]])
}
export const carOutline = ({ at, turn }: Car): Point[] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const [l, w] = [CAR_SIZE.length / 2, CAR_SIZE.width / 2]
  return ([[-l, -w], [l, -w], [l, w], [-l, w]] as const).map(([a, b]) => pt(at.x + a * c - b * s, at.z + a * s + b * c))
}
/** Lo que detiene a quien camina en esta zona. La reja deja libre el paso junto a la carpa. */
export const entranceObstacles = (): Point[][] => [statueOutline(), ...hedgeOutlines(), ...CARS.map(carOutline), circle(FLAGS.center, 1.6, 8)]
