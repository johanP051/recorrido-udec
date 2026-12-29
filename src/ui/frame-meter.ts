const WINDOW = 1.5
const MIN_RATIO = 0.7

/** Mide los FPS y baja la resolución interna si el equipo no sostiene 60. */
export class FrameMeter {
  fps = 60
  private frames = 0
  private elapsed = 0
  private settled = false

  constructor(private setRatio: (ratio: number) => void, private ratio: number) {}

  tick(dt: number): void {
    this.frames++
    this.elapsed += dt
    if (this.elapsed < WINDOW) return
    this.fps = this.frames / this.elapsed
    this.frames = 0
    this.elapsed = 0
    // La primera ventana incluye la compilación de shaders y no cuenta.
    if (this.settled && this.fps < 50 && this.ratio > MIN_RATIO) {
      this.ratio = Math.max(MIN_RATIO, this.ratio * 0.85)
      this.setRatio(this.ratio)
    }
    this.settled = true
  }
}
