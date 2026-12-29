import { BUILDINGS, volumeOutline } from './buildings.ts'
import { circle, closestOnEdge, contains, distance, pt, toWorld, type Point } from './geo.ts'
import { PLAZA, STATUE, statueOutline } from './entrance.ts'
import { BLEACHERS, CAFETERIA, corners, COURTS, COURTS_OUTLINE, LAB, LIBRARY_DOOR, ZIGZAG } from './structures.ts'
import { outline } from './terrain.ts'

export interface Place {
  id: string
  name: string
  detail: string
  /** Uno o más contornos: un bloque puede tener varios volúmenes. */
  outlines: Point[][]
  /** Dónde aparece quien elige "ir a". Se orienta solo hacia el lugar. */
  arrival: Point
  /** Edificio que lo contiene, si es una puerta o un salón. */
  inside?: string
}

const byId = (id: string) => BUILDINGS.find((b) => b.id === id)!
const outlinesOf = (id: string) => byId(id).volumes.map((v) => volumeOutline(byId(id), v))
const spotOnB = (u: number, v: number, radius = 1.5) => [circle(toWorld(byId('bloque-b').frame, u, v), radius, 8)]

export const PLACES: Place[] = [
  { id: 'porteria-peatonal', name: 'Portería peatonal', detail: 'Plazoleta redonda de ladrillo, con reja y una carpa de registro. Por aquí se entra a pie desde la Avenida Calle 15.',
    outlines: [circle(PLAZA.center, PLAZA.radius)], arrival: pt(46.5, 1.6) },
  { id: 'escultura', name: 'Escultura', detail: 'Al norte de la plazoleta, sobre un pedestal alto. Una figura de pie levanta un brazo ante un ala de láminas oxidadas y con el otro sostiene a una figura caída.',
    outlines: [statueOutline()], arrival: pt(STATUE.center.x, STATUE.center.z + 4.2) },
  { id: 'bloque-b', name: 'Bloque B', detail: 'Reúne laboratorios, biblioteca, auditorios, archivo y cafetería. Tiene cuatro niveles y un corredor de columnas en la planta baja.',
    outlines: outlinesOf('bloque-b'), arrival: pt(17, -6.3) },
  { id: 'bloque-a', name: 'Bloque A', detail: 'Aulas, en cuatro niveles. En la fachada sur lleva el nombre de la universidad en letras de metal. En su esquina occidental está la torre redonda con la rampa.',
    outlines: outlinesOf('bloque-a'), arrival: pt(9, -28.2) },
  { id: 'biblioteca', inside: 'bloque-b', name: 'Biblioteca', detail: 'Se entra por la fachada norte del Bloque B, bajo el corredor de columnas. Llega hasta el anexo de techo curvo del costado sur.',
    outlines: [corners(LIBRARY_DOOR)], arrival: toWorld(LIBRARY_DOOR.frame, 14.5, -1.4) },
  { id: 'auditorios', inside: 'bloque-b', name: 'Auditorios', detail: 'Dentro del Bloque B, por el costado norte. La puerta exacta está por confirmar.',
    outlines: spotOnB(4, 0), arrival: toWorld(byId('bloque-b').frame, 4, -4) },
  { id: 'cafeteria', inside: 'bloque-b', name: 'Cafetería', detail: 'En la planta baja del Bloque B. Se entra por el extremo occidental, por el andén que pasa bajo la rampa en zigzag.',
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
  { id: 'porteria-vehicular', name: 'Portería vehicular', detail: 'Entrada de carros, al oriente, con caseta y talanquera.',
    outlines: [circle(pt(60.5, -30.8), 2.5, 10)], arrival: pt(54, -31.5) },
  { id: 'porteria-motos', name: 'Portería de motocicletas', detail: 'Entrada de motos, al suroriente.',
    outlines: [circle(pt(53.5, 28), 2, 10)], arrival: pt(46, 23) },
]

/** Punto del lugar más cercano a `p`. Si `p` está adentro, es el propio `p`. */
export function nearestPoint(place: Place, p: Point): Point {
  if (place.outlines.some((o) => contains(o, p))) return p
  return place.outlines.map((o) => closestOnEdge(o, p)).reduce((a, b) => (distance(a, p) <= distance(b, p) ? a : b))
}
