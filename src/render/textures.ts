import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from 'three/webgpu'
import { createRng } from '../campus/rng.ts'

type Paint = (ctx: CanvasRenderingContext2D, size: number) => void

function draw(size: number, paint: Paint): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d', { willReadFrequently: true })!, size)
  return canvas
}

function tiled(canvas: HTMLCanvasElement, color = true): Texture {
  const map = new CanvasTexture(canvas)
  map.wrapS = map.wrapT = RepeatWrapping
  map.colorSpace = color ? SRGBColorSpace : NoColorSpace
  map.anisotropy = 8
  return map
}

export interface WallMaps { map: Texture; normalMap: Texture }

interface Masonry { columns: number; rows: number; joint: number; mortar: string; tone: (r: () => number) => string }

/** Muro de 2 x 2 m. Se pinta dos veces: color y altura; de la altura sale el relieve. */
function masonry({ columns, rows, joint, mortar, tone }: Masonry): WallMaps {
  const paint = (height: boolean): Paint => (ctx, size) => {
    const rng = createRng(7)
    ctx.fillStyle = height ? '#000' : mortar
    ctx.fillRect(0, 0, size, size)
    const [w, h] = [size / columns, size / rows]
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const color = tone(rng)
        const grey = Math.round(190 + rng() * 60)
        ctx.fillStyle = height ? `rgb(${grey},${grey},${grey})` : color
        const x = (col + (row % 2) / 2) * w
        for (const shift of [0, -size]) ctx.fillRect(x + shift + joint / 2, row * h + joint / 2, w - joint, h - joint)
      }
    }
  }
  return { map: tiled(draw(1024, paint(false))), normalMap: tiled(toNormals(draw(1024, paint(true))), false) }
}

function toNormals(source: HTMLCanvasElement): HTMLCanvasElement {
  const size = source.width
  const read = source.getContext('2d')!.getImageData(0, 0, size, size).data
  const at = (x: number, y: number) => read[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255
  return draw(size, (ctx) => {
    const out = ctx.createImageData(size, size)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (at(x - 1, y) - at(x + 1, y)) * 0.8
        const ny = (at(x, y + 1) - at(x, y - 1)) * 0.8
        const k = 127.5 / Math.hypot(nx, ny, 1)
        out.data.set([127.5 + nx * k, 127.5 + ny * k, 127.5 + k, 255], (y * size + x) * 4)
      }
    }
    ctx.putImageData(out, 0, 0)
  })
}

export const brick = (): WallMaps => masonry({
  columns: 8, rows: 26, joint: 6, mortar: '#8d7666',
  tone: (r) => `hsl(${10 + r() * 7} ${40 + r() * 12}% ${33 + r() * 10}%)`,
})

/** Ladrillo alargado y claro del Bloque B, con piezas tostadas entreveradas. */
export const paleBrick = (): WallMaps => masonry({
  columns: 6, rows: 28, joint: 5, mortar: '#a08a76',
  tone: (r) => (r() < 0.14 ? `hsl(${12 + r() * 6} 30% ${36 + r() * 8}%)` : `hsl(${14 + r() * 7} ${31 + r() * 9}% ${42 + r() * 10}%)`),
})

export const greyBlock = (): WallMaps => masonry({
  columns: 5, rows: 10, joint: 6, mortar: '#8b8983', tone: (r) => `hsl(40 5% ${56 + r() * 9}%)`,
})

/** Teja metálica: nervios cada 25 cm sobre 2 m. */
export const metalRoof = (): Texture => tiled(draw(512, (ctx, size) => {
  ctx.fillStyle = '#e4e6e4'
  ctx.fillRect(0, 0, size, size)
  const rng = createRng(3)
  for (let i = 0; i < 8; i++) {
    const x = (i / 8) * size
    ctx.fillStyle = 'rgba(40,50,48,.42)'
    ctx.fillRect(x, 0, 5, size)
    ctx.fillStyle = 'rgba(255,255,255,.55)'
    ctx.fillRect(x + 5, 0, 5, size)
  }
  for (let i = 0; i < 130; i++) {
    ctx.fillStyle = `rgba(70,75,65,${rng() * 0.07})`
    ctx.fillRect(rng() * size, rng() * size, 3 + rng() * 9, 40 + rng() * 200)
  }
}))

/** Ramillete de hojas con transparencia, para copas y setos. */
export const leaves = (): Texture => {
  const map = new CanvasTexture(draw(256, (ctx, size) => {
    const rng = createRng(21)
    for (let i = 0; i < 95; i++) {
      const a = rng() * Math.PI * 2
      const r = Math.sqrt(rng()) * size * 0.4
      ctx.save()
      ctx.translate(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r)
      ctx.rotate(rng() * Math.PI * 2)
      const light = 58 + rng() * 34
      ctx.fillStyle = `hsl(${78 + rng() * 22} 32% ${light}%)`
      ctx.beginPath()
      ctx.ellipse(0, 0, 13 + rng() * 8, 5 + rng() * 3, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }))
  map.colorSpace = SRGBColorSpace
  return map
}

/** Hoja de palma: el nervio va a lo largo de V y las hojuelas, finas y sueltas, cuelgan hacia la punta. */
export const frond = (): Texture => {
  const map = new CanvasTexture(draw(512, (ctx, size) => {
    const rng = createRng(5)
    ctx.lineCap = 'round'
    const leaflets = 64
    for (let i = 0; i < leaflets; i++) {
      const t = i / leaflets
      const y = size * (0.99 - t * 0.93)
      const reach = size * 0.47 * Math.sin(Math.PI * (0.2 + t * 0.76))
      for (const dir of [-1, 1]) {
        const slack = rng() * 26
        ctx.strokeStyle = `hsl(${84 + rng() * 16} 30% ${50 + rng() * 26}%)`
        ctx.lineWidth = 5.2
        ctx.beginPath()
        ctx.moveTo(size / 2, y)
        ctx.quadraticCurveTo(size / 2 + dir * reach * 0.55, y - 42, size / 2 + dir * reach * (0.86 + rng() * 0.14), y - 34 + slack)
        ctx.stroke()
      }
    }
    ctx.strokeStyle = '#a9a873'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(size / 2, size)
    ctx.lineTo(size / 2, 16)
    ctx.stroke()
  }))
  map.colorSpace = SRGBColorSpace
  return map
}
