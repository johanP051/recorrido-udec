import {
  CanvasTexture, Mesh, MeshLambertNodeMaterial, NoColorSpace, PlaneGeometry, RepeatWrapping, SRGBColorSpace,
  TextureLoader, type Node, type Texture,
} from 'three/webgpu'
import { abs, float, fract, max, mix, mod, mx_noise_float, positionWorld, smoothstep, step, texture, vec2, vec3 } from 'three/tsl'
import type { Point } from '../campus/geo.ts'
import { INNER, LOT, OUTER, type Patch, type Surface } from '../campus/terrain.ts'

type Vec2 = Node<'vec2'>
type Vec3 = Node<'vec3'>

/** Cada superficie dura ocupa un canal o la mezcla de dos; donde no hay ninguna, es pasto. */
const CHANNEL: Partial<Record<Surface, string>> = { asfalto: '#f00', concreto: '#0f0', ladrillo: '#00f', cancha: '#0f0', pasto: '#000', 'adoquín': '#ff0', baldosa: '#0ff' }

interface Area { cx: number; cz: number; size: number; pixels: number }
const NEAR: Area = { cx: -20, cz: -6, size: 190, pixels: 2048 }
const FAR: Area = { cx: -20, cz: 20, size: 700, pixels: 2048 }

function rasterize(area: Area, layers: { patches: Patch[]; clip?: Point[] }[]): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = area.pixels
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, area.pixels, area.pixels)
  const k = area.pixels / area.size
  ctx.setTransform(k, 0, 0, k, (area.size / 2 - area.cx) * k, (area.size / 2 - area.cz) * k)
  ctx.lineJoin = ctx.lineCap = 'round'
  const trace = (points: Point[]) => {
    ctx.beginPath()
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)))
  }
  for (const { patches, clip } of layers) {
    ctx.save()
    if (clip) { trace(clip); ctx.closePath(); ctx.clip(); ctx.fillStyle = '#000'; ctx.fillRect(-500, -500, 1000, 1000) }
    for (const patch of patches) {
      ctx.fillStyle = ctx.strokeStyle = CHANNEL[patch.surface]!
      if ('polygon' in patch) { trace(patch.polygon); ctx.closePath(); ctx.fill() }
      else { trace(patch.line); ctx.lineWidth = patch.width; ctx.stroke() }
    }
    ctx.restore()
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = NoColorSpace
  map.flipY = false
  map.anisotropy = 8
  return map
}

const areaUv = (p: Vec2, { cx, cz, size }: Area): Vec2 => p.sub(vec2(cx, cz)).div(size).add(0.5)

export interface Ground { mesh: Mesh; hardness: (p: Vec2) => Node<'float'> }

export async function createGround(): Promise<Ground> {
  const loader = new TextureLoader()
  const grassMap = await loader.loadAsync('textures/pasto_diff.jpg')
  grassMap.wrapS = grassMap.wrapT = RepeatWrapping
  grassMap.colorSpace = SRGBColorSpace
  grassMap.anisotropy = 8

  const near = rasterize(NEAR, [{ patches: OUTER }, { patches: INNER, clip: LOT }])
  const far = rasterize(FAR, [{ patches: OUTER }])
  const p = positionWorld.xz as Vec2
  const nearUv = areaUv(p, NEAR)
  const edge = max(abs(nearUv.x.sub(0.5)), abs(nearUv.y.sub(0.5))) as Node<'float'>
  // Bordes apenas comidos por el pasto, no cortados con regla.
  const wobble = vec2(mx_noise_float(p.mul(2.3)), mx_noise_float(p.mul(2.3).add(40))).mul(0.028)
  const masks = mix(texture(near, areaUv(p.add(wobble), NEAR)), texture(far, areaUv(p, FAR)), step(0.498, edge)).rgb

  const material = new MeshLambertNodeMaterial()
  let color: Vec3 = grassColor(p).mul(texture(grassMap, p.div(1.7)).g.mul(2.6).add(0.5))
  color = mix(color, asphalt(p), smoothstep(0.35, 0.65, masks.r))
  color = mix(color, slabs(p), smoothstep(0.35, 0.65, masks.g))
  color = mix(color, pavers(p), smoothstep(0.35, 0.65, masks.b))
  const both = (a: Node<'float'>, b: Node<'float'>) => smoothstep(0.55, 0.75, a.mul(b))
  color = mix(color, openPavers(p), both(masks.r, masks.g))
  color = mix(color, tiles(p), both(masks.g, masks.b))
  material.colorNode = color
  const mesh = new Mesh(new PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2), material)
  mesh.receiveShadow = true
  const hardness = (q: Vec2) => {
    const m = texture(near, areaUv(q, NEAR)).level(float(0))
    return max(m.r, max(m.g, m.b))
  }
  return { mesh, hardness }
}

export function grassColor(p: Vec2): Vec3 {
  const broad = mx_noise_float(p.mul(0.045)).mul(0.5).add(0.5)
  const patch = mx_noise_float(p.mul(0.42)).mul(0.5).add(0.5)
  const green = mix(vec3(0.075, 0.15, 0.028), vec3(0.15, 0.225, 0.045), broad)
  return mix(green, vec3(0.24, 0.235, 0.085), patch.mul(patch).mul(0.55))
}

function asphalt(p: Vec2): Vec3 {
  const grain = mx_noise_float(p.mul(38)).mul(0.035)
  const stains = mx_noise_float(p.mul(0.5)).mul(0.05)
  return vec3(0.245, 0.24, 0.23).add(grain).add(stains)
}

/** Losas de concreto escobillado con juntas finas, como en el pasillo de entrada. */
function slabs(p: Vec2): Vec3 {
  const cell = abs(fract(p.div(2.4)).sub(0.5)).mul(2.4)
  const joint = smoothstep(1.17, 1.195, max(cell.x, cell.y))
  const base = vec3(0.41, 0.395, 0.37).add(mx_noise_float(p.mul(0.9)).mul(0.05)).add(mx_noise_float(p.mul(24)).mul(0.03))
  return mix(base, vec3(0.2, 0.19, 0.17), joint.mul(0.65))
}

/** Adoquín calado: rombos de concreto con pasto en los huecos. */
function openPavers(p: Vec2): Vec3 {
  const q = vec2(p.x.add(p.y), p.x.sub(p.y)).div(0.42)
  const cell = abs(fract(q).sub(0.5))
  const hole = smoothstep(0.34, 0.28, max(cell.x, cell.y))
  return mix(vec3(0.36, 0.345, 0.32).add(mx_noise_float(p.mul(14)).mul(0.04)), vec3(0.115, 0.15, 0.05), hole.mul(0.85))
}

/** Baldosa roja del corredor del Bloque A. */
function tiles(p: Vec2): Vec3 {
  const q = p.div(0.33)
  const cell = abs(fract(q).sub(0.5))
  const tone = mx_noise_float(q.floor().mul(3.1)).mul(0.03)
  return mix(vec3(0.3, 0.075, 0.05).add(tone), vec3(0.2, 0.12, 0.09), smoothstep(0.46, 0.49, max(cell.x, cell.y)))
}

function pavers(p: Vec2): Vec3 {
  const row = p.y.div(0.11).floor()
  const x = p.x.div(0.22).add(mod(row, 2).mul(0.5))
  const joint = max(smoothstep(0.4, 0.5, abs(fract(x).sub(0.5))), smoothstep(0.34, 0.5, abs(fract(p.y.div(0.11)).sub(0.5))))
  const tone = mx_noise_float(vec2(x.floor().mul(3.7), row.mul(5.1))).mul(0.055)
  return mix(vec3(0.36, 0.165, 0.1).add(tone), vec3(0.23, 0.18, 0.14), joint.mul(0.55))
}
