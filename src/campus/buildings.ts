import { pt, toWorld, type Frame, type Point } from './geo.ts'

/** 'media bóveda': alta contra el edificio, al norte, y curva hacia abajo hasta el alero sur. */
export type Roof = 'curvo' | 'plano' | 'media bóveda'
const RISE: Record<Roof, number> = { curvo: 1.35, plano: 0, 'media bóveda': 2.2 }
export type Wall = 'ladrillo' | 'bloque'

/** Caja en los ejes del edificio. Un bloque real se arma con varias. */
export interface Volume {
  u: [number, number]
  v: [number, number]
  floors: number
  /** Altura del muro cuando no es la de sus pisos. */
  height?: number
  roof: Roof
  roofColor: number
  /** Lados cuyo último piso va pintado de mostaza. */
  accentTop?: Side[]
  /** Corredor de columnas en la planta baja del costado norte, con esta profundidad. */
  arcade?: number
  /** Lados con una sola ventana ancha por piso, y el alto de esa ventana. */
  slits?: Partial<Record<Side, number>>
  /** Lados sin ventanas. */
  blind?: Side[]
  /** Lados con ventanitas agrupadas en cruz sobre un paño naranja. */
  crosses?: Side[]
  /** Lados en bloque gris a la vista. */
  greySides?: Side[]
}
export type Side = 'norte' | 'sur' | 'este' | 'oeste'
const ALL: Side[] = ['norte', 'sur', 'este', 'oeste']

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
      { u: [-29.7, 0], v: [-4.8, 8.4], floors: 4, roof: 'curvo', roofColor: GREEN, accentTop: ['norte', 'sur'], greySides: ['este'], arcade: 2.6, blind: ['oeste'] },
      { u: [0, 31.4], v: [0, 14.4], floors: 4, roof: 'curvo', roofColor: GREEN, accentTop: ['norte', 'sur'], arcade: 2.6, slits: { este: 1.7 } },
      { u: [-4.7, 0], v: [8.4, 14.4], floors: 4, roof: 'plano', roofColor: GREY, greySides: ['oeste', 'sur'], slits: { oeste: 0.54 } },
      // Biblioteca: un solo nivel alto. Las alturas se estimaron contra la fachada en la vista aérea.
      { u: [6, 31.4], v: [14.4, 22.8], floors: 1, height: 4, roof: 'media bóveda', roofColor: PALE, greySides: ALL },
    ],
  },
  {
    id: 'bloque-a', osmId: 1356055258, frame: { origin: pt(-11, -28.5), angle: -5.02 * deg }, floorHeight: 3.1, wall: 'ladrillo',
    volumes: [
      // El remate junto a la torre es de bloque gris por las tres caras; más allá, solo por el norte.
      { u: [0, 2.4], v: [-13, 0], floors: 4, roof: 'plano', roofColor: GREY, greySides: ['oeste', 'norte', 'sur'], blind: ['norte', 'sur'], crosses: ['oeste'] },
      { u: [2.4, 6.75], v: [-13, 0], floors: 4, roof: 'plano', roofColor: GREY, greySides: ['norte'], crosses: ['norte'] },
      { u: [6.75, 29.5], v: [-15.1, 0], floors: 4, roof: 'plano', roofColor: GREY },
    ],
  },
  {
    id: 'administrativo', osmId: 1356055259, frame: { origin: pt(36, -56), angle: -5.3 * deg }, floorHeight: 3.1, wall: 'ladrillo',
    volumes: [
      { u: [0, 8.6], v: [-8.6, 0], floors: 3, roof: 'plano', roofColor: GREEN, accentTop: ALL },
      { u: [8.6, 19.5], v: [-8.6, 2.05], floors: 3, roof: 'plano', roofColor: GREEN, accentTop: ALL },
      { u: [19.5, 22.1], v: [-8.6, -1.45], floors: 3, roof: 'plano', roofColor: GREEN, accentTop: ALL },
    ],
  },
  {
    id: 'mantenimiento', osmId: 1356055260, frame: { origin: pt(6.8, -45.7), angle: -5.4 * deg }, floorHeight: 3.2, wall: 'bloque',
    volumes: [{ u: [0, 10.65], v: [-14.4, -0.3], floors: 1, roof: 'plano', roofColor: GREEN }],
  },
]

/**
 * Torre del Bloque A: cilindro de ladrillo con una rampa que lo rodea y la corona abierta. Centro según el plano;
 * alturas medidas sobre una foto. `arrival` es la fracción de vuelta en la que la rampa llega al Bloque A.
 */
export const TOWER = { center: pt(-15.9, -30.5), radius: 3.5, rampRadius: 5, height: 13.9, ring: 2, opening: 2.4, rise: 3.1, floors: 4, arrival: 0.8 }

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

export const heightOf = (building: Building, volume: Volume): number => volume.height ?? building.floorHeight * volume.floors
export const riseOf = ({ roof }: Volume): number => RISE[roof]

/** Lo que ocupa a ras de piso: con corredor, el muro queda más adentro. */
export const atGround = (volume: Volume): Volume => ({ ...volume, v: [volume.v[0] + (volume.arcade ?? 0), volume.v[1]] })

const PILLAR = 0.3
/** Centros de las columnas del corredor, cada 4,3 m más o menos. */
export function pillars({ u, v, arcade }: Volume): [number, number][] {
  if (!arcade) return []
  const count = Math.round((u[1] - u[0]) / 4.3)
  return Array.from({ length: count + 1 }, (_, i) => [u[0] + PILLAR + ((u[1] - u[0] - PILLAR * 2) * i) / count, v[0] + PILLAR])
}

/** Muros y columnas a ras de piso. */
export const buildingOutlines = (): Point[][] => BUILDINGS.flatMap((b) => b.volumes.flatMap((v) => [
  volumeOutline(b, atGround(v)),
  ...pillars(v).map(([x, z]) => volumeOutline(b, { ...v, u: [x - PILLAR, x + PILLAR], v: [z - PILLAR, z + PILLAR] })),
]))
