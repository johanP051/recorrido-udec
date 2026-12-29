import '@fontsource/cinzel/latin-700.css'
import { CanvasTexture, Group, Mesh, MeshStandardNodeMaterial, PlaneGeometry, SRGBColorSpace } from 'three/webgpu'
import { BUILDINGS } from '../campus/buildings.ts'
import type { Materials } from './materials.ts'
import { block, framed } from './pieces.ts'

const frameOf = (id: string) => BUILDINGS.find((b) => b.id === id)!.frame

function canvas(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const element = document.createElement('canvas')
  Object.assign(element, { width, height })
  paint(element.getContext('2d')!)
  const map = new CanvasTexture(element)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 16
  return map
}

/** Letras de metal: varias láminas iguales, una tras otra, dan el canto. */
function letters(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): Group {
  const map = canvas(4096, Math.round((4096 * height) / width), paint)
  const group = new Group()
  for (let i = 0; i < 5; i++) {
    const material = new MeshStandardNodeMaterial({ map, alphaTest: 0.5, roughness: 0.6, metalness: 0.3, color: i === 4 ? 0xffffff : 0x8a8a8a })
    const face = new Mesh(new PlaneGeometry(width, height), material)
    face.position.z = 0.02 + i * 0.014
    group.add(face)
  }
  return group
}

/** Nombre sobre la fachada sur del Bloque A, entre el segundo y el tercer nivel. Sitio y tamaño medidos en video. */
function facadeName(): Group {
  const [from, to, height] = [8, 27.4, 1.25]
  const sign = letters(to - from, height, (ctx) => {
    const k = ctx.canvas.width / (to - from)
    ctx.fillStyle = '#4a2a22'
    ctx.textBaseline = 'alphabetic'
    const baseline = ctx.canvas.height * 0.8
    // Versalitas: la inicial más alta que el resto, y cada palabra ajustada a su tramo.
    const word = (text: string, start: number, end: number, big: number, small: number) => {
      const fonts = [`700 ${big * k}px Cinzel`, `700 ${small * k}px Cinzel`]
      const natural = [...text].reduce((sum, letter, i) => { ctx.font = fonts[i ? 1 : 0]; return sum + ctx.measureText(letter).width }, 0)
      const gap = ((end - start) * k - natural) / (text.length - 1)
      let x = start * k
      for (const [i, letter] of [...text].entries()) {
        ctx.font = fonts[i ? 1 : 0]
        ctx.fillText(letter, x, baseline)
        x += ctx.measureText(letter).width + gap
      }
    }
    word('UNIVERSIDAD', 0.2, 7.7, 1.2, 0.86)
    word('DE', 8.75, 9.95, 0.8, 0.62)
    word('CUNDINAMARCA', 11, 19.2, 1.35, 0.82)
  })
  sign.position.set((from + to) / 2, 6.42, 0.01)
  const group = framed(frameOf('bloque-a'))
  group.add(sign)
  return group
}

/** Pendón de la fachada oriental del Bloque B. Lleva el nombre; el escudo no se copia. */
function banner(materials: Materials): Group {
  const [width, height] = [2.4, 3.6]
  const map = canvas(800, 1200, (ctx) => {
    ctx.fillStyle = '#eef1ec'
    ctx.fillRect(0, 0, 800, 1200)
    ctx.fillStyle = '#1f9a72'
    ctx.fillRect(22, 22, 756, 1156)
    ctx.textAlign = 'center'
    ctx.strokeStyle = ctx.fillStyle = '#f4f7f2'
    ctx.lineWidth = 16
    ctx.beginPath()
    ctx.ellipse(400, 330, 150, 185, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.font = '700 190px Cinzel'
    ctx.fillText('U', 400, 398)
    ctx.font = '700 170px Cinzel'
    ctx.fillText('UDEC', 400, 740)
    ctx.font = '700 54px Cinzel'
    ctx.fillText('UNIVERSIDAD DE', 400, 820)
    ctx.fillText('CUNDINAMARCA', 400, 885)
    ctx.fillRect(110, 950, 580, 84)
    ctx.fillRect(110, 1052, 580, 84)
    ctx.fillStyle = '#14513d'
    ctx.font = '700 58px "Atkinson Hyperlegible Next"'
    ctx.fillText('Extensión', 400, 1011)
    ctx.fillText('Facatativá', 400, 1113)
  })
  const group = framed(frameOf('bloque-b'))
  const cloth = new Mesh(new PlaneGeometry(width, height), new MeshStandardNodeMaterial({ map, roughness: 0.7 }))
  cloth.position.set(31.5, 9.1, 3.15)
  cloth.rotation.y = Math.PI / 2
  group.add(cloth)
  for (const [y, v] of [[[7.05, 7.12], [1.75, 4.55]], [[11.08, 11.15], [1.75, 4.55]], [[7.05, 11.15], [1.75, 1.82]], [[7.05, 11.15], [4.48, 4.55]]] as const) {
    group.add(block(materials.rust, [31.4, 31.52], [...y], [...v]))
  }
  return group
}

/** Rótulos reales de la sede. Espera la tipografía: el lienzo no vuelve a pintarse cuando llega tarde. */
export async function createSigns(materials: Materials): Promise<Group> {
  await Promise.all([document.fonts.load('700 100px Cinzel'), document.fonts.load('700 40px "Atkinson Hyperlegible Next"')])
  const group = new Group()
  group.add(facadeName(), banner(materials))
  return group
}
