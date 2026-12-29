import { pt, toWorld, type Frame, type Point } from './geo.ts'

/** 'media bóveda': alta contra el edificio, al norte, y curva hacia abajo hasta el alero sur. */
export type Roof = 'curvo' | 'plano' | 'media bóveda' | 'con antepecho'
const RISE: Record<Roof, number> = { curvo: 1.35, plano: 0, 'con antepecho': 0, 'media bóveda': 3.6 }
/** El Bloque B es de ladrillo claro y alargado; el A y el Administrativo, de ladrillo rojo. */
export type Wall = 'ladrillo' | 'ladrillo claro' | 'bloque'

/** Ventanas en columna: centro a lo largo de la fachada (`u` o `v`), ancho y, si no van en todos, en qué pisos. */
export interface Bay { at: number; width: number; floors?: number[]; height?: number }
const every = (from: number, to: number, count: number, width: number): Bay[] =>
  Array.from({ length: count }, (_, i) => ({ at: from + ((to - from) * i) / (count - 1), width }))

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
  /** Alto de esa franja mostaza cuando no es el del último piso. */
  accentHeight?: number
  /** Corredor de columnas en la planta baja, con esta profundidad. Va al norte, salvo que `arcadeSide` diga otra cosa. */
  arcade?: number
  arcadeSide?: 'norte' | 'sur'
  /** Ventanas medidas en fotos o videos. Los lados que falten las llevan repartidas. */
  windows?: Partial<Record<Side, Bay[]>>
  /** Medido en video; el contorno de OpenStreetMap no lo trae. */
  beyondMap?: boolean
  /** En la media bóveda, la `v` donde está lo más alto de la curva. */
  crest?: number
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
const GREEN = 0xb2dac2
const GREY = 0x8d9091

/** Fachada sur del Bloque A: seis columnas de ventanas; el último piso solo tiene tres, y la última es más ancha. */
const A_SOUTH: Bay[] = [...every(8.4, 27.6, 6, 2.2).map((bay) => ({ ...bay, floors: [0, 1, 2] })),
  { at: 8.6, width: 2, floors: [3] }, { at: 12.5, width: 2, floors: [3] }, { at: 18.2, width: 3.6, floors: [3], height: 1.35 }]

/**
 * Las plantas salen de OpenStreetMap, llevadas a rectángulos. Los pisos se contaron en fotos y la altura de
 * cada piso es un supuesto de 3,1 m: falta medirla. Ver docs/fuentes.md.
 */
export const BUILDINGS: Building[] = [
  {
    id: 'bloque-b', osmId: 1356055261, frame: { origin: pt(-7.3, -7.6), angle: 8.05 * deg }, floorHeight: 3.1, wall: 'ladrillo claro',
    volumes: [
      { u: [-29.7, 0], v: [-4.8, 8.4], floors: 4, roof: 'curvo', roofColor: GREEN, accentTop: ['norte', 'sur'], greySides: ['este'], arcade: 2.6, blind: ['oeste'],
        windows: { este: [{ at: -2.8, width: 0.95, height: 1.25, floors: [0, 1, 2] }], norte: every(-27.6, -2.1, 8, 2.3), sur: every(-27.4, -7, 6, 2.6) } },
      { u: [0, 31.4], v: [0, 14.4], floors: 4, roof: 'curvo', roofColor: GREEN, accentTop: ['norte', 'sur'], arcade: 2.6, blind: ['este'],
        windows: { norte: every(2.2, 29.2, 8, 2.3), sur: every(2.6, 27.6, 6, 2.9) } },
      { u: [-4.7, 0], v: [8.4, 14.4], floors: 4, roof: 'plano', roofColor: GREY, greySides: ['oeste', 'sur'], slits: { oeste: 0.54 } },
      // Biblioteca: un solo nivel alto que sobresale del bloque por el oriente. Medida en una toma de dron.
      { u: [6, 31.4], v: [14.4, 22.8], floors: 1, height: 3.4, roof: 'media bóveda', crest: 8, roofColor: GREEN, greySides: ALL },
      { u: [31.4, 36.5], v: [8, 22.8], beyondMap: true, floors: 1, height: 3.4, roof: 'media bóveda', crest: 8, roofColor: GREEN, greySides: ALL },
    ],
  },
  {
    id: 'bloque-a', osmId: 1356055258, frame: { origin: pt(-11, -28.5), angle: -5.02 * deg }, floorHeight: 3.1, wall: 'ladrillo',
    volumes: [
      // El remate junto a la torre es de bloque gris.
      { u: [0, 6.75], v: [-13, 0], floors: 4, roof: 'con antepecho', roofColor: GREY, greySides: ['oeste', 'norte', 'sur'], crosses: ['oeste', 'norte'],
        arcade: 3, arcadeSide: 'sur', windows: { sur: [1.5, 5.2].map((at) => ({ at, width: 1.1, height: 0.6, floors: [1, 2, 3] })) } },
      { u: [6.75, 22], v: [-15.1, 0], floors: 4, roof: 'con antepecho', roofColor: GREY, arcade: 3, arcadeSide: 'sur', windows: { sur: A_SOUTH } },
      { u: [22, 29.5], v: [-15.1, 0], floors: 4, roof: 'plano', roofColor: GREEN, arcade: 3, arcadeSide: 'sur',
        windows: { sur: A_SOUTH, este: [{ at: -4.6, width: 2.9, floors: [0, 1, 2] }, { at: -8.6, width: 1.4, floors: [1, 2], height: 2.2 }, { at: -12.4, width: 2.2, floors: [0, 1, 2] }] } },
    ],
  },
  {
    id: 'administrativo', osmId: 1356055259, frame: { origin: pt(36, -56), angle: -5.3 * deg }, floorHeight: 3.6, wall: 'ladrillo',
    volumes: ([[[0, 8.6], [-8.6, 0], every(2.3, 6.6, 2, 2.6)], [[8.6, 19.5], [-8.6, 2.05], [{ at: 10.9, width: 2.6 }, { at: 14.3, width: 2.2, floors: [1, 2] }, { at: 17.8, width: 2 }]],
      [[19.5, 22.1], [-8.6, -1.45], []]] as [[number, number], [number, number], Bay[]][]).map(([u, v, sur]) => (
      { u, v, floors: 3, height: 12.2, roof: 'plano', roofColor: GREEN, accentTop: ALL, accentHeight: 1.6, windows: { sur } })),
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

/** Casetas de vigilancia: la de los carros, medida en dos tomas de dron; la de las motos, a ojo. */
export const BOOTHS = [
  { id: 'caseta-vehicular', center: pt(57.6, -26.8), size: [1.8, 1.8], height: 2.5 },
  { id: 'caseta-motos', center: pt(51.3, 25), size: [2.2, 2.2], height: 2.6 },
] as const

export function volumeOutline(building: Building, { u, v }: Volume): Point[] {
  const at = (x: number, z: number) => toWorld(building.frame, x, z)
  return [at(u[0], v[0]), at(u[1], v[0]), at(u[1], v[1]), at(u[0], v[1])]
}

export const heightOf = (building: Building, volume: Volume): number => volume.height ?? building.floorHeight * volume.floors
export const riseOf = ({ roof }: Volume): number => RISE[roof]

/** Lo que ocupa a ras de piso: con corredor, el muro queda más adentro. */
export const atGround = (volume: Volume): Volume => {
  const { v, arcade = 0, arcadeSide } = volume
  return { ...volume, v: arcadeSide === 'sur' ? [v[0], v[1] - arcade] : [v[0] + arcade, v[1]] }
}
/** Franja `v` del corredor. */
export const arcadeStrip = ({ v, arcade = 0, arcadeSide }: Volume): [number, number] => (arcadeSide === 'sur' ? [v[1] - arcade, v[1]] : [v[0], v[0] + arcade])

const PILLAR = 0.3
/** Centros de las columnas del corredor, cada 4,3 m más o menos. */
export function pillars({ u, v, arcade, arcadeSide }: Volume): [number, number][] {
  if (!arcade) return []
  const line = arcadeSide === 'sur' ? v[1] - PILLAR : v[0] + PILLAR
  const count = Math.round((u[1] - u[0]) / 4.3)
  return Array.from({ length: count + 1 }, (_, i) => [u[0] + PILLAR + ((u[1] - u[0] - PILLAR * 2) * i) / count, line])
}

/** Muros y columnas a ras de piso. */
export const buildingOutlines = (): Point[][] => BUILDINGS.flatMap((b) => b.volumes.flatMap((v) => [
  volumeOutline(b, atGround(v)),
  ...pillars(v).map(([x, z]) => volumeOutline(b, { ...v, u: [x - PILLAR, x + PILLAR], v: [z - PILLAR, z + PILLAR] })),
]))
