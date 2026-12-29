import { TOWER } from './buildings.ts'

const { center, rampRadius, rise, arrival, floors } = TOWER
/**
 * Rampa de la torre. Sale recta desde el costado occidental del Bloque A, por el norte de la torre, y luego gira por
 * el occidente, el sur y el oriente. En cada vuelta sube un piso y vuelve a tocar el Bloque A.
 */
export const TURNS = floors - 2 + arrival
export const START_HEIGHT = rise * (1 - arrival)
/** Tramo recto inicial, en metros. */
export const STRAIGHT = 4.8

/** `turn` va de 0, al norte, hasta `TURNS`. */
export const rampHeight = (turn: number): number => START_HEIGHT + turn * rise
/** Ángulo en planta: 0 es el oriente y crece hacia el sur. */
export const rampAngle = (turn: number): number => -Math.PI / 2 - turn * Math.PI * 2

/** Punto de la rampa a `s` metros del arranque de la curva; negativo, en el tramo recto. Ejes de la torre. */
export function rampPoint(s: number, radius: number): [number, number, number] {
  if (s < 0) return [-s, 0.06 + (START_HEIGHT - 0.06) * (1 + s / STRAIGHT), -radius]
  const turn = s / (Math.PI * 2 * rampRadius)
  const a = rampAngle(turn)
  return [Math.cos(a) * radius, rampHeight(turn), Math.sin(a) * radius]
}
export const RAMP_LENGTH = TURNS * Math.PI * 2 * rampRadius
/** Lo que ocupa el tramo recto a ras de piso. */
export const straightOutline = () => [[0, -rampRadius], [STRAIGHT, -rampRadius], [STRAIGHT, -TOWER.radius], [0, -TOWER.radius]]
  .map(([x, z]) => ({ x: center.x + x, z: center.z + z }))
