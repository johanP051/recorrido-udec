import type { Surface } from '../campus/terrain.ts'

/** Tono y duración del paso: el pasto suena apagado y largo; lo duro, seco y corto. */
const STEP: Record<Surface, { frequency: number; q: number; length: number; gain: number }> = {
  pasto: { frequency: 420, q: 0.5, length: 0.17, gain: 0.16 },
  asfalto: { frequency: 950, q: 0.8, length: 0.08, gain: 0.2 },
  concreto: { frequency: 1500, q: 1.1, length: 0.06, gain: 0.2 },
  ladrillo: { frequency: 1900, q: 1.6, length: 0.055, gain: 0.2 },
  baldosa: { frequency: 2100, q: 1.8, length: 0.05, gain: 0.2 },
  'adoquín': { frequency: 1200, q: 0.9, length: 0.09, gain: 0.2 },
  cancha: { frequency: 700, q: 1.4, length: 0.09, gain: 0.22 },
}

/** Sonido sintetizado: pasos según el piso y un golpe sordo al chocar. */
export class Sound {
  private context: AudioContext | null = null
  private noise: AudioBuffer | null = null

  /** El navegador solo permite abrir audio después de un gesto. */
  unlock(): void {
    if (this.context) return
    this.context = new AudioContext()
    this.noise = this.context.createBuffer(1, this.context.sampleRate * 0.3, this.context.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }

  step(surface: Surface): void {
    const { frequency, q, length, gain } = STEP[surface]
    this.burst(frequency * (0.92 + Math.random() * 0.16), q, length, gain)
  }

  bump(): void { this.burst(130, 1.2, 0.16, 0.9) }

  private burst(frequency: number, q: number, length: number, volume: number): void {
    const { context, noise } = this
    if (!context || !noise) return
    const source = new AudioBufferSourceNode(context, { buffer: noise })
    const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency, Q: q })
    const gain = new GainNode(context, { gain: volume })
    gain.gain.exponentialRampToValueAtTime(0.0008, context.currentTime + length)
    source.connect(filter).connect(gain).connect(context.destination)
    source.start()
    source.stop(context.currentTime + length)
  }
}
