import { BUILDINGS, volumeOutline } from './buildings.ts'
import { circle, closestOnEdge, contains, distance, pt, toWorld, type Point } from './geo.ts'
import { COURTS_OUTLINE, PLAZA, outline } from './terrain.ts'

export interface Place {
  id: string
  name: string
  detail: string
  /** Uno o más contornos: un bloque puede tener varios volúmenes. */
  outlines: Point[][]
  /** Dónde aparece quien elige "ir a". Se orienta solo hacia el lugar. */
  arrival: Point
}

const byId = (id: string) => BUILDINGS.find((b) => b.id === id)!
const outlinesOf = (id: string) => byId(id).volumes.map((v) => volumeOutline(byId(id), v))
const spotOnB = (u: number, v: number, radius = 1.5) => [circle(toWorld(byId('bloque-b').frame, u, v), radius, 8)]

export const PLACES: Place[] = [
  { id: 'porteria-peatonal', name: 'Portería peatonal', detail: 'Plazoleta redonda por donde se entra a pie desde la Avenida Calle 15.',
    outlines: [circle(PLAZA.center, PLAZA.radius)], arrival: pt(46, 2) },
  { id: 'bloque-b', name: 'Bloque B', detail: 'Reúne laboratorios, biblioteca, auditorios, archivo y cafetería.',
    outlines: outlinesOf('bloque-b'), arrival: pt(8, -8.4) },
  { id: 'bloque-a', name: 'Bloque A', detail: 'Aulas. En su esquina occidental está la torre redonda con la rampa.',
    outlines: outlinesOf('bloque-a'), arrival: pt(9, -20) },
  { id: 'biblioteca', name: 'Biblioteca', detail: 'Dentro del Bloque B, por el costado norte. La puerta exacta está por confirmar.',
    outlines: spotOnB(20, 0), arrival: toWorld(byId('bloque-b').frame, 20, -4) },
  { id: 'auditorios', name: 'Auditorios', detail: 'Dentro del Bloque B, por el costado norte. La puerta exacta está por confirmar.',
    outlines: spotOnB(4, 0), arrival: toWorld(byId('bloque-b').frame, 4, -4) },
  { id: 'cafeteria', name: 'Cafetería', detail: 'En el extremo occidental del Bloque B. La puerta exacta está por confirmar.',
    outlines: spotOnB(-29.7, 5), arrival: toWorld(byId('bloque-b').frame, -32.6, 5) },
  { id: 'administrativo', name: 'Bloque Administrativo', detail: 'Oficinas, junto al parqueadero norte. También está la Cámara Gesell.',
    outlines: outlinesOf('administrativo'), arrival: pt(47, -45) },
  { id: 'mantenimiento', name: 'Mantenimiento', detail: 'Construcción baja de bloque gris.',
    outlines: outlinesOf('mantenimiento'), arrival: pt(21, -50) },
  { id: 'canchas', name: 'Canchas múltiples', detail: 'Dos canchas pintadas, una junto a la otra, en la punta occidental del lote.',
    outlines: [COURTS_OUTLINE], arrival: pt(-34, -23) },
  { id: 'parqueadero', name: 'Parqueadero', detail: 'Patio de vehículos frente al Bloque Administrativo.',
    outlines: [outline(413717551)], arrival: pt(38, -38) },
  { id: 'porteria-vehicular', name: 'Portería vehicular', detail: 'Entrada de carros, al oriente.',
    outlines: [circle(pt(62, -27), 2.5, 10)], arrival: pt(54, -30) },
  { id: 'porteria-motos', name: 'Portería de motocicletas', detail: 'Entrada de motos, al suroriente.',
    outlines: [circle(pt(53.5, 28), 2, 10)], arrival: pt(46, 23) },
]

/** Punto del lugar más cercano a `p`. Si `p` está adentro, es el propio `p`. */
export function nearestPoint(place: Place, p: Point): Point {
  if (place.outlines.some((o) => contains(o, p))) return p
  return place.outlines.map((o) => closestOnEdge(o, p)).reduce((a, b) => (distance(a, p) <= distance(b, p) ? a : b))
}
