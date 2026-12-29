import { distance, type Point } from './geo.ts'
import { nearestPoint, PLACES, type Place } from './places.ts'
import { surfaceAt, type Surface } from './terrain.ts'

const TAU = Math.PI * 2
const CARDINALS = ['norte', 'nororiente', 'oriente', 'suroriente', 'sur', 'suroccidente', 'occidente', 'noroccidente']
const SIDES = ['al frente', 'adelante a la derecha', 'a la derecha', 'atrás a la derecha', 'atrás', 'atrás a la izquierda',
  'a la izquierda', 'adelante a la izquierda']
const SURFACES: Record<Surface, string> = {
  pasto: 'sobre pasto', baldosa: 'sobre baldosa', 'adoquín': 'sobre adoquín calado', asfalto: 'sobre asfalto', concreto: 'en un sendero de concreto', ladrillo: 'sobre piso de ladrillo',
  cancha: 'en las canchas',
}

const octant = (angle: number): number => ((Math.round((angle / TAU) * 8) % 8) + 8) % 8

/** Rumbo de `a` hacia `b`: 0 es el norte y crece hacia el oriente, como en una brújula. */
export const bearing = (a: Point, b: Point): number => Math.atan2(b.x - a.x, -(b.z - a.z))
export const cardinal = (heading: number): string => CARDINALS[octant(heading)]
export const side = (from: Point, heading: number, to: Point): string => SIDES[octant(bearing(from, to) - heading)]

export interface Nearby { place: Place; metres: number; side: string }

export function nearby(p: Point, heading: number, within = 40): Nearby[] {
  return PLACES.map((place) => {
    const q = nearestPoint(place, p)
    return { place, metres: distance(p, q), side: side(p, heading, q) }
  }).filter((n) => n.metres <= within).sort((a, b) => a.metres - b.metres)
}

/** El lugar en el que se está o al que se puede tocar con pocos pasos. Una puerta cercana le gana al edificio y a la rampa que la rodean. */
export function currentPlace(p: Point): Place | null {
  const near = nearby(p, 0, 6)
  const door = near.find((n) => n.place.inside && n.metres < 4.5)
  return (door ?? near[0])?.place ?? null
}

const metresText = (m: number): string => (m < 1.5 ? 'a un metro' : `a ${Math.round(m)} metros`)

/** Respuesta a "¿dónde estoy?", pensada para oírse: primero la posición, luego lo cercano. */
export function describe(p: Point, heading: number): string {
  const around = nearby(p, heading)
  const inside = around.find((n) => n.metres === 0)
  const where = inside && surfaceAt(p) !== 'cancha' ? `en ${inside.place.name}, ${SURFACES[surfaceAt(p)]}` : SURFACES[surfaceAt(p)]
  const others = around.filter((n) => n !== inside).slice(0, 4)
    .map((n) => `${n.place.name}, ${metresText(n.metres)}, ${n.side}`)
  const list = others.length ? ` Cerca: ${others.join('; ')}.` : ' No hay lugares registrados a menos de 40 metros.'
  return `Estás ${where}, mirando al ${cardinal(heading)}.${list}`
}
