import { circle, pt, toWorld, type Frame, type Point } from './geo.ts'

export type Roof = 'curvo' | 'plano'
export type Wall = 'ladrillo' | 'bloque'

/** Caja en los ejes del edificio. Un bloque real se arma con varias. */
export interface Volume {
  u: [number, number]
  v: [number, number]
  floors: number
  roof: Roof
  roofColor: number
  /** El último piso va pintado de mostaza, como en las fotos del Bloque A. */
  accentTop?: boolean
  /** Lados en bloque gris a la vista. */
  greySides?: Side[]
}
export type Side = 'norte' | 'sur' | 'este' | 'oeste'

export interface Building {
  id: string
  osmId: number
  frame: Frame
  floorHeight: number
  wall: Wall
  volumes: Volume[]
}

const deg = Math.PI / 180
const GREEN = 0x8fae9c
const GREY = 0x8d9091
const PALE = 0xb9c2bd

/**
 * Las plantas salen de OpenStreetMap, llevadas a rectángulos. Los pisos se contaron en fotos y la altura de
 * cada piso es un supuesto de 3,1 m: falta medirla. Ver docs/fuentes.md.
 */
export const BUILDINGS: Building[] = [
  {
    id: 'bloque-b', osmId: 1356055261, frame: { origin: pt(-7.3, -7.6), angle: 8.05 * deg }, floorHeight: 3.1, wall: 'ladrillo',
    volumes: [
      { u: [-29.7, 0], v: [-4.8, 8.4], floors: 3, roof: 'curvo', roofColor: GREEN },
      { u: [0, 31.4], v: [0, 14.4], floors: 3, roof: 'curvo', roofColor: GREEN },
      { u: [-4.7, 0], v: [8.4, 14.4], floors: 3, roof: 'plano', roofColor: GREY },
      { u: [6, 31.4], v: [14.4, 22.8], floors: 2, roof: 'plano', roofColor: PALE },
    ],
  },
  {
    id: 'bloque-a', osmId: 1356055258, frame: { origin: pt(-11, -28.5), angle: -5.02 * deg }, floorHeight: 3.1, wall: 'ladrillo',
    volumes: [
      { u: [0, 6.75], v: [-13, 0], floors: 4, roof: 'plano', roofColor: GREY, accentTop: true, greySides: ['oeste'] },
      { u: [6.75, 29.5], v: [-15.1, 0], floors: 4, roof: 'plano', roofColor: GREY, accentTop: true },
    ],
  },
  {
    id: 'administrativo', osmId: 1356055259, frame: { origin: pt(36, -56), angle: -5.3 * deg }, floorHeight: 3.1, wall: 'ladrillo',
    volumes: [
      { u: [0, 8.6], v: [-8.6, 0], floors: 3, roof: 'plano', roofColor: GREEN, accentTop: true },
      { u: [8.6, 19.5], v: [-8.6, 2.05], floors: 3, roof: 'plano', roofColor: GREEN, accentTop: true },
      { u: [19.5, 22.1], v: [-8.6, -1.45], floors: 3, roof: 'plano', roofColor: GREEN, accentTop: true },
    ],
  },
  {
    id: 'mantenimiento', osmId: 1356055260, frame: { origin: pt(6.8, -45.7), angle: -5.4 * deg }, floorHeight: 3.2, wall: 'bloque',
    volumes: [{ u: [0, 10.65], v: [-14.4, -0.3], floors: 1, roof: 'plano', roofColor: GREEN }],
  },
]

/** Torre del Bloque A: cilindro de ladrillo con una rampa que lo rodea y la corona abierta. */
export const TOWER = { center: pt(-15.1, -30), radius: 3.5, rampRadius: 4.8, height: 15.2, crown: 4.4, turns: 3 }

/** Casetas de portería y cubiertas pequeñas. Posición tomada a ojo de la vista aérea. */
export const BOOTHS = [
  { id: 'caseta-peatonal', center: pt(50.2, 8.6), size: [2.4, 2.4], height: 2.7 },
  { id: 'caseta-vehicular', center: pt(60.5, -23.5), size: [2.2, 3], height: 2.7 },
  { id: 'caseta-motos', center: pt(51.3, 25), size: [2.4, 2.4], height: 2.7 },
] as const

export const STATUE = { center: pt(31.5, -33.6), radius: 1.1 }

export function volumeOutline(building: Building, { u, v }: Volume): Point[] {
  const at = (x: number, z: number) => toWorld(building.frame, x, z)
  return [at(u[0], v[0]), at(u[1], v[0]), at(u[1], v[1]), at(u[0], v[1])]
}

export const heightOf = (building: Building, volume: Volume): number => building.floorHeight * volume.floors

/** Todo lo que detiene a quien camina. */
export function obstacles(): Point[][] {
  const walls = BUILDINGS.flatMap((b) => b.volumes.map((v) => volumeOutline(b, v)))
  const booths = BOOTHS.map(({ center: { x, z }, size: [w, d] }) => [
    pt(x - w / 2, z - d / 2), pt(x + w / 2, z - d / 2), pt(x + w / 2, z + d / 2), pt(x - w / 2, z + d / 2),
  ])
  return [...walls, ...booths, circle(TOWER.center, TOWER.rampRadius), circle(STATUE.center, STATUE.radius, 8)]
}
