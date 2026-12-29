import { BUILDINGS } from './buildings.ts'
import { pt, toWorld, type Frame, type Point } from './geo.ts'

/** Rectángulo en los ejes de un edificio o de las canchas. */
export interface Box { frame: Frame; u: [number, number]; v: [number, number] }

export const corners = ({ frame, u, v }: Box): Point[] =>
  [toWorld(frame, u[0], v[0]), toWorld(frame, u[1], v[0]), toWorld(frame, u[1], v[1]), toWorld(frame, u[0], v[1])]
export const at = ({ frame, u, v }: Box, s: number, t: number): Point =>
  toWorld(frame, u[0] + (u[1] - u[0]) * s, v[0] + (v[1] - v[0]) * t)

const frameOf = (id: string): Frame => BUILDINGS.find((b) => b.id === id)!.frame
const B = frameOf('bloque-b')
const A = frameOf('bloque-a')

/**
 * Dos canchas múltiples, una junto a la otra. `u` va del occidente al oriente y `v` de aro a aro.
 * Medidas sacadas de rectificar la vista aérea: error probable de dos o tres metros.
 */
export const COURTS: Box = { frame: { origin: pt(-68.8, -47.7), angle: 31.3 * (Math.PI / 180) }, u: [0, 34], v: [0, 31] }
export const COURTS_OUTLINE = corners(COURTS)

/** Gradas de tres filas con cubierta, al costado occidental de las canchas y mirando hacia ellas. */
export const BLEACHERS: Box = { frame: COURTS.frame, u: [-4, -1.2], v: [7.7, 23.3] }

/** Rejas de los dos costados cortos. La del norte tiene un paso a la altura de la franja central. */
export const COURT_FENCES: Box[] = [[0, 14.5, -0.6], [18.5, 34, -0.6], [0, 34, 31.6]]
  .map(([from, to, v]): Box => ({ frame: COURTS.frame, u: [from, to], v: [v - 0.06, v + 0.06] }))

/** Caseta metálica de techo verde, entre las canchas y el seto norte. No se sabe qué guarda. */
export const SHED: Box = { frame: COURTS.frame, u: [10.8, 13.4], v: [-12.3, -6.7] }

/**
 * Rampa en zigzag del extremo occidental del Bloque B. Planta del plano de localización del laboratorio; forma y
 * sentido, de fotos. Dos carriles largos unidos por descansos; en cada piso, un puente corto entra al bloque.
 */
export const ZIGZAG = {
  box: { frame: B, u: [-36.1, -31.7], v: [-10, 11.3] } as Box,
  bridge: { frame: B, u: [-31.7, -29.7], v: [-0.7, 2.5] } as Box,
  lane: 1.5, floorHeight: 3.1, floors: 3,
}

/** Puerta de la cafetería: planta baja del Bloque B, bajo la rampa. La marcó el usuario sobre la maqueta. */
export const CAFETERIA: Box = { frame: B, u: [-29.7, -28.7], v: [-0.7, 2.5] }
/** Puerta de la biblioteca: fachada norte del Bloque B, bajo el corredor. También la marcó el usuario. */
export const LIBRARY_DOOR: Box = { frame: B, u: [13.7, 15.3], v: [2.6, 3.6] }
/** Andén entre la rampa y la fachada: por aquí se llega a la cafetería. */
export const PASSAGE: Box = { frame: B, u: [-31.7, -29.7], v: [-10, 11.3] }

/** Laboratorio de hidráulica y suelos: 128,67 m² en un piso, a 4,75 m del Bloque A. El cerco encierra la zona intervenida. */
export const LAB = {
  building: { frame: A, u: [0, 14.2], v: [-28.91, -19.85] } as Box,
  site: { frame: A, u: [-6, 16.4], v: [-32.3, -17.5] } as Box,
}
