import { BUILDINGS, volumeOutline } from './buildings.ts'
import { circle, closestOnEdge, contains, distance, pt, toWorld, type Point } from './geo.ts'
import { BLEACHERS, CAFETERIA, corners, COURTS, COURTS_OUTLINE, LAB, ZIGZAG } from './structures.ts'
import { PLAZA, outline } from './terrain.ts'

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
  { id: 'bloque-b', name: 'Bloque B', detail: 'Reúne laboratorios, biblioteca, auditorios, archivo y cafetería. Tiene cuatro niveles y un corredor de columnas en la planta baja.',
    outlines: outlinesOf('bloque-b'), arrival: pt(8, -8.4) },
  { id: 'bloque-a', name: 'Bloque A', detail: 'Aulas, en cuatro niveles. En su esquina occidental está la torre redonda con la rampa.',
    outlines: outlinesOf('bloque-a'), arrival: pt(9, -20) },
  { id: 'biblioteca', name: 'Biblioteca', detail: 'En el anexo bajo de techo curvo, al costado sur del Bloque B. La puerta exacta está por confirmar.',
    outlines: [volumeOutline(byId('bloque-b'), byId('bloque-b').volumes[3])], arrival: toWorld(byId('bloque-b').frame, 34, 18) },
  { id: 'auditorios', name: 'Auditorios', detail: 'Dentro del Bloque B, por el costado norte. La puerta exacta está por confirmar.',
    outlines: spotOnB(4, 0), arrival: toWorld(byId('bloque-b').frame, 4, -4) },
  { id: 'cafeteria', name: 'Cafetería', detail: 'En la planta baja del Bloque B. Se entra por el extremo occidental, por el andén que pasa bajo la rampa en zigzag.',
    outlines: [corners(CAFETERIA)], arrival: toWorld(CAFETERIA.frame, -30.7, 5.5) },
  { id: 'zigzag', name: 'Rampa en zigzag', detail: 'En el extremo occidental del Bloque B. Sube a los tres pisos altos, sin escalones. Aquí todavía no se puede subir.',
    outlines: [corners(ZIGZAG.box)], arrival: toWorld(ZIGZAG.box.frame, -30.6, -11.8) },
  { id: 'administrativo', name: 'Bloque Administrativo', detail: 'Oficinas, junto al parqueadero norte. También está la Cámara Gesell.',
    outlines: outlinesOf('administrativo'), arrival: pt(47, -45) },
  { id: 'mantenimiento', name: 'Mantenimiento', detail: 'Construcción baja de bloque gris.',
    outlines: outlinesOf('mantenimiento'), arrival: pt(21, -50) },
  { id: 'canchas', name: 'Canchas múltiples', detail: 'Dos canchas pintadas, una junto a la otra, en la punta occidental del lote.',
    outlines: [COURTS_OUTLINE], arrival: toWorld(COURTS.frame, 35, 2.5) },
  { id: 'gradas', name: 'Gradas', detail: 'Tres filas de bancas bajo cubierta, al otro lado de las canchas y de frente a ellas.',
    outlines: [corners(BLEACHERS)], arrival: toWorld(COURTS.frame, 3, 15.5) },
  { id: 'laboratorio', name: 'Laboratorio en construcción', detail: 'Obra cercada del laboratorio de hidráulica y suelos, de un piso, detrás del Bloque A.',
    outlines: [corners(LAB.site)], arrival: toWorld(LAB.site.frame, -9, -25) },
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
