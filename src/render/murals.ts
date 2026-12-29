import { CanvasTexture, MeshStandardNodeMaterial, SRGBColorSpace, type Material } from 'three/webgpu'

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void
export interface Mural {
  /** Grados a cada lado del punto que mira a la rampa en zigzag; negativo es hacia la izquierda. */
  span: [number, number]
  /** Alturas en metros. Con `turn`, se mide desde esa vuelta de la rampa y sube con ella. */
  heights: [number, number]
  turn?: number
  size: [number, number]
  draw: Draw
}

const disc = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) => {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.ellipse(x, y, r * 0.86, r, 0, 0, Math.PI * 2)
  ctx.fill()
}
const shape = (ctx: CanvasRenderingContext2D, fill: string, points: number[][]) => {
  ctx.fillStyle = fill
  ctx.beginPath()
  points.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.fill()
}

/** Evocan los murales por sitio, tamaño y color. No los copian: son obra de otras personas. */
export const MURALS: Mural[] = [
  { span: [-66, -43], heights: [1.55, 2.95], size: [128, 160], draw: (ctx, w, h) => {
    ctx.fillStyle = '#d3a51e'; ctx.fillRect(0, 0, w, h)
    disc(ctx, w * 0.5, h * 0.3, h * 0.17, '#2a1a16')
    shape(ctx, '#7d4a68', [[w * 0.28, h], [w * 0.34, h * 0.5], [w * 0.66, h * 0.5], [w * 0.74, h]])
  } },
  { span: [-40, -7], heights: [2.6, 3.4], size: [256, 110], draw: (ctx, w, h) => {
    ctx.fillStyle = '#c9c4b4'; ctx.fillRect(0, 0, w, h)
    shape(ctx, '#1d1c1b', [[w * 0.55, h * 0.75], [w * 0.62, h * 0.25], [w * 0.78, h * 0.4], [w * 0.9, h * 0.1], [w * 0.93, h * 0.75]])
  } },
  { span: [-23, -6], heights: [1.75, 2.35], size: [128, 64], draw: (ctx, w, h) => { ctx.fillStyle = '#d2cfc4'; ctx.fillRect(0, 0, w, h) } },
  { span: [2, 66], heights: [0, 2.84], turn: 0, size: [512, 320], draw: (ctx, w, h) => {
    ctx.fillStyle = '#b5563f'; ctx.fillRect(0, 0, w, h)
    disc(ctx, w * 0.46, h * 0.52, h * 0.32, '#17161a')
    disc(ctx, w * 0.47, h * 0.44, h * 0.17, '#b9b2a8')
    shape(ctx, '#2a3c7c', [[w * 0.36, h * 0.52], [w * 0.58, h * 0.52], [w * 0.54, h * 0.8], [w * 0.42, h * 0.8]])
  } },
  { span: [-90, 19], heights: [0, 2.84], turn: 1, size: [1024, 340], draw: (ctx, w, h) => {
    ctx.fillStyle = '#15141a'; ctx.fillRect(0, 0, w, h)
    const [x, y] = [w * 0.42, h * 0.52]
    ;['#2f7a3a', '#c9a62c', '#a8322f', '#c9b3a8', '#6b2f3c', '#31508f'].forEach((c, i) => disc(ctx, x, y, h * (0.45 - i * 0.055), c))
    disc(ctx, x + 6, y - 8, h * 0.11, '#c9a25a')
    shape(ctx, '#d2a02a', [[w * 0.68, h * 0.42], [w * 0.8, h * 0.12], [w * 0.81, h * 0.42]])
    shape(ctx, '#2f5da8', [[w * 0.68, h * 0.42], [w * 0.88, h * 0.4], [w * 0.87, h * 0.55], [w * 0.67, h * 0.56]])
    shape(ctx, '#a92b2c', [[w * 0.67, h * 0.56], [w * 0.87, h * 0.55], [w * 0.84, h * 0.8], [w * 0.7, h * 0.72]])
  } },
  { span: [20, 62], heights: [5.25, 6.95], size: [320, 200], draw: (ctx, w, h) => {
    ctx.fillStyle = '#4f86b8'; ctx.fillRect(0, 0, w, h)
    shape(ctx, '#25363a', [[0, h * 0.45], [w * 0.2, h * 0.25], [w * 0.5, h * 0.36], [w * 0.8, h * 0.2], [w, h * 0.4], [w, h], [0, h]])
    ctx.fillStyle = '#2f8a72'; ctx.fillRect(0, h * 0.42, w, h)
    disc(ctx, w * 0.42, h * 0.68, h * 0.2, '#2b2226')
  } },
  { span: [-34, 40], heights: [8.35, 9.5], size: [640, 170], draw: (ctx, w, h) => {
    shape(ctx, '#8e2f27', [[w * 0.02, h * 0.9], [w * 0.08, h * 0.3], [w * 0.3, h * 0.05], [w * 0.55, h * 0.12], [w * 0.8, 0], [w * 0.97, h * 0.4], [w * 0.9, h * 0.95]])
    for (const x of [0.2, 0.36, 0.5, 0.72]) {
      ctx.fillStyle = '#cfcbc4'
      ctx.beginPath(); ctx.roundRect(w * x - 26, h * 0.42, 52, h * 0.42, 14); ctx.fill()
      for (const dx of x === 0.2 ? [0] : [-16, 16]) { ctx.beginPath(); ctx.roundRect(w * x + dx - 7, h * 0.14, 14, h * 0.4, 7); ctx.fill() }
    }
  } },
]

export function muralMaterial({ size: [w, h], draw }: Mural): Material {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, w, h)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return new MeshStandardNodeMaterial({ map, roughness: 0.85, alphaTest: 0.5 })
}
