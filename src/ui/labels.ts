import { BUILDINGS, heightOf } from '../campus/buildings.ts'
import type { Point } from '../campus/geo.ts'
import { PLACES } from '../campus/places.ts'
import type { CampusView } from '../render/view.ts'

/** Los espacios dentro de un bloque no llevan rótulo en la maqueta: se amontonan. */
const HIDDEN = new Set(['biblioteca', 'auditorios', 'cafeteria', 'parqueadero'])

interface Label { element: HTMLElement; at: Point; height: number }

/** Rótulos de la vista de maqueta. */
export class Labels {
  private labels: Label[]

  constructor(host: HTMLElement) {
    this.labels = PLACES.filter((p) => !HIDDEN.has(p.id)).map((place) => {
      const element = document.createElement('span')
      element.textContent = place.name
      host.append(element)
      const points = place.outlines.flat()
      const at = { x: mean(points.map((p) => p.x)), z: mean(points.map((p) => p.z)) }
      const building = BUILDINGS.find((b) => b.id === place.id)
      const height = building ? Math.max(...building.volumes.map((v) => heightOf(building, v))) + 1.5 : 1
      return { element, at, height }
    })
  }

  update(view: CampusView, visible: boolean): void {
    for (const { element, at, height } of this.labels) {
      const p = visible ? view.project(at, height) : null
      element.style.opacity = p ? '1' : '0'
      if (p) element.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, calc(-100% - 1.1rem))`
    }
  }
}

const mean = (n: number[]): number => n.reduce((a, b) => a + b, 0) / n.length
