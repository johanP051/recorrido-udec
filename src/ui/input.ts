import type { Steps } from '../campus/walker.ts'

const TURN = 1.5
const KEYS = { forward: ['ArrowUp', 'KeyW'], back: ['ArrowDown', 'KeyS'], left: ['ArrowLeft'], right: ['ArrowRight'], strafeLeft: ['KeyA'], strafeRight: ['KeyD'] }

export interface Look { turn: number; tilt: number; zoom: number }

/** Traduce teclado, mouse y toque a pasos y giros. No decide qué hacer con ellos. */
export class Input {
  private down = new Set<string>()
  private drag = { turn: 0, tilt: 0, zoom: 0 }
  private advancing = false

  constructor(surface: HTMLElement, advance: HTMLElement, onKey: (code: string) => void) {
    addEventListener('keydown', (e) => {
      if (isField(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code.startsWith('Arrow')) e.preventDefault()
      if (!e.repeat) onKey(e.code)
      this.down.add(e.code)
    })
    addEventListener('keyup', (e) => this.down.delete(e.code))
    addEventListener('blur', () => { this.down.clear(); this.advancing = false })
    surface.addEventListener('pointerdown', (e) => surface.setPointerCapture(e.pointerId))
    surface.addEventListener('pointermove', (e) => {
      if (!surface.hasPointerCapture(e.pointerId)) return
      this.drag.turn -= e.movementX * 0.0042
      this.drag.tilt += e.movementY * 0.0036
    })
    surface.addEventListener('wheel', (e) => { this.drag.zoom += e.deltaY * 0.001 }, { passive: true })
    advance.addEventListener('pointerdown', (e) => { this.advancing = true; advance.setPointerCapture(e.pointerId) })
    for (const end of ['pointerup', 'pointercancel']) advance.addEventListener(end, () => { this.advancing = false })
  }

  steps(): Steps {
    return {
      forward: this.axis(KEYS.back, KEYS.forward) || (this.advancing ? 1 : 0),
      right: this.axis(KEYS.strafeLeft, KEYS.strafeRight),
      run: this.down.has('ShiftLeft') || this.down.has('ShiftRight'),
    }
  }

  /** Giro acumulado desde la última consulta. */
  look(dt: number): Look {
    const { turn, tilt, zoom } = this.drag
    this.drag = { turn: 0, tilt: 0, zoom: 0 }
    return { turn: turn + this.axis(KEYS.left, KEYS.right) * TURN * dt, tilt, zoom }
  }

  private axis(minus: string[], plus: string[]): number {
    const held = (codes: string[]) => (codes.some((c) => this.down.has(c)) ? 1 : 0)
    return held(plus) - held(minus)
  }
}

const isField = (target: EventTarget | null): boolean => target instanceof HTMLSelectElement
  || (target instanceof HTMLInputElement && target.type !== 'checkbox')
