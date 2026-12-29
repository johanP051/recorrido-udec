import { BUILDINGS, heightOf } from '../campus/buildings.ts'
import type { Point } from '../campus/geo.ts'
import { PLACES } from '../campus/places.ts'
import type { CampusView } from '../render/view.ts'

/** Los espacios dentro de un bloque no llevan rótulo en la maqueta: se amontonan. */
const HIDDEN = new Set(['biblioteca', 'auditorios', 'cafeteria', 'parqueadero'])

const STEM = 18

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
    const placed: { left: number; right: number; top: number; bottom: number }[] = []
    const shown = this.labels.flatMap(({ element, at, height }) => {
      const p = visible ? view.project(at, height) : null
      element.style.opacity = p ? '1' : '0'
      return p ? [{ element, p, w: element.offsetWidth, h: element.offsetHeight }] : []
    })
    // De abajo hacia arriba: el que tropieza con otro sube y alarga su línea.
    for (const { element, p, w, h } of shown.sort((a, b) => b.p.y - a.p.y)) {
      let bottom = p.y - STEM
      const [left, right] = [p.x - w / 2, p.x + w / 2]
      for (const o of placed) if (left < o.right && right > o.left && bottom > o.top && bottom - h < o.bottom) bottom = o.top - 3
      placed.push({ left, right, top: bottom - h, bottom })
      element.style.setProperty('--linea', `${(p.y - bottom).toFixed(1)}px`)
      element.style.transform = `translate(${left.toFixed(1)}px, ${(bottom - h).toFixed(1)}px)`
    }
  }
}

const mean = (n: number[]): number => n.reduce((a, b) => a + b, 0) / n.length
