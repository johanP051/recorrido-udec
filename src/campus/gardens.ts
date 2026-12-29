import { TOWER } from './buildings.ts'
import { fromPairs, pt, type Point } from './geo.ts'

/** Senderos y siembra entre los bloques A y B, calcados del plano de localización de la invitación 039 de 2025. */

/** Pasillo de entrada: recto, de la portería a la placita de la torre. Ahí termina; más allá hay pasto. */
export const HALLWAY: Point[] = fromPairs([[33.9, -1.2], [20.3, -6.2], [-3.1, -15.25], [-3.5, -19.15], [21.6, -9.8], [34.8, -4.7]])
/** Placita al pie de la torre. Une el pasillo, el Bloque A y el corredor del B. */
export const TOWER_COURT: Point[] = fromPairs([[-3.1, -15.3], [-2.9, -12.4], [-6.6, -12.4], [-7, -14.3], [-9.3, -17.7], [-10.3, -25.5], [-11.7, -26.8], [-3.3, -26.3], [-3.5, -19.1]])
/** Piso de ladrillo en el quiebre del Bloque B. */
export const JOINT: Point[] = fromPairs([[-7.3, -7.6], [-6.6, -12.5], [-2.8, -12.5], [-2.2, -6.9]])

/** Jardines cerrados por seto: el grande, entre el pasillo y el A, y la cuña de pasto contra el B. */
export const GARDEN: Point[] = fromPairs([[21.2, -10.2], [19.6, -27.7], [-3, -26], [-3.1, -19.4]])
export const WEDGE: Point[] = fromPairs([[12.5, -9.4], [-2.4, -15.1], [-2.4, -10.6]])

export const PALMS: Point[] = fromPairs([
  [20.4, -11.1], [15.1, -13.1], [10.7, -14.7], [6.9, -16.2], [2.4, -17.8], [-2.2, -19.8], [-2.3, -21.5], [-2.2, -23.6], [-2.3, -25.4],
  [20, -16.1], [19.4, -19.8], [25.9, -12.7], [25.4, -17.4], [24.9, -21.5], [24.5, -25.5], [24.2, -30.9],
])
/** Arbustos podados en bola: tres frente a la placita y tres hacia el parqueadero. */
export const TOPIARY: Point[] = fromPairs([[-1.4, -20.9], [-1.3, -22.7], [-1.1, -24.6], [18.6, -12.8], [18, -26], [18.3, -19.4]])
/** Conífera alta frente a la torre, ubicada con la foto. */
export const CONIFER = pt(-29.6, -20.9)

/** Arriate con estacas al pie de la torre, por el lado del pasto. Ángulos en radianes, del norte al sur por el occidente. */
export const PLANTER = { from: Math.PI * 1.5, to: Math.PI * 0.62, radius: TOWER.rampRadius + 1.3 }
export const planterOutline = (): Point[] => Array.from({ length: 19 }, (_, i) => {
  const a = PLANTER.from + ((PLANTER.to - PLANTER.from) * i) / 18
  return pt(TOWER.center.x + Math.cos(a) * PLANTER.radius, TOWER.center.z + Math.sin(a) * PLANTER.radius)
})
