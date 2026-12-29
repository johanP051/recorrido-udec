import { BufferAttribute, BufferGeometry } from 'three/webgpu'

export type Vec = readonly [number, number, number]
/** Tramo redondeado con un radio en cada punta: un músculo, un hueso o una cabeza. */
export interface Limb { a: Vec; b: Vec; ra: number; rb: number }
export const limb = (a: Vec, b: Vec, ra: number, rb = ra): Limb => ({ a, b, ra, rb })

function toLimb([x, y, z]: Vec, { a, b, ra, rb }: Limb): number {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const [px, py, pz] = [x - a[0], y - a[1], z - a[2]]
  const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1)))
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t)
}

/** Une los tramos con transiciones suaves de tamaño `blend`. */
function field(limbs: Limb[], blend: number): (p: Vec) => number {
  return (p) => limbs.reduce((d, part) => {
    const e = toLimb(p, part)
    const h = Math.max(blend - Math.abs(d - e), 0) / blend
    return Math.min(d, e) - h * h * blend * 0.25
  }, 10)
}

const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const

/** Piel del cuerpo (surface nets): un vértice por celda cruzada, en el promedio de sus cortes. */
export function skin(limbs: Limb[], cell: number, blend = 0.06): BufferGeometry {
  const f = field(limbs, blend)
  const low = [0, 1, 2].map((k) => Math.min(...limbs.flatMap(({ a, b, ra, rb }) => [a[k] - ra, b[k] - rb])) - cell * 2)
  const high = [0, 1, 2].map((k) => Math.max(...limbs.flatMap(({ a, b, ra, rb }) => [a[k] + ra, b[k] + rb])) + cell * 2)
  const [nx, ny, nz] = [0, 1, 2].map((k) => Math.ceil((high[k] - low[k]) / cell) + 1)
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const value = new Float32Array(nx * ny * nz)
  const place = (i: number, j: number, k: number): Vec => [low[0] + i * cell, low[1] + j * cell, low[2] + k * cell]
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) value[id(i, j, k)] = f(place(i, j, k))

  const vertex = new Int32Array(value.length).fill(-1)
  const points: number[] = []
  const normals: number[] = []
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const corner = (c: number) => value[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]
    const sum = [0, 0, 0]
    let cuts = 0
    for (const [p, q] of EDGES) {
      const [vp, vq] = [corner(p), corner(q)]
      if (vp < 0 === vq < 0) continue
      const t = vp / (vp - vq)
      for (const axis of [0, 1, 2]) sum[axis] += ((p >> axis) & 1) * (1 - t) + ((q >> axis) & 1) * t
      cuts++
    }
    if (!cuts) continue
    vertex[id(i, j, k)] = points.length / 3
    const at: Vec = [low[0] + (i + sum[0] / cuts) * cell, low[1] + (j + sum[1] / cuts) * cell, low[2] + (k + sum[2] / cuts) * cell]
    points.push(...at)
    const e = cell / 2
    const n = [f([at[0] + e, at[1], at[2]]) - f([at[0] - e, at[1], at[2]]), f([at[0], at[1] + e, at[2]]) - f([at[0], at[1] - e, at[2]]),
      f([at[0], at[1], at[2] + e]) - f([at[0], at[1], at[2] - e])]
    const size = Math.hypot(...n) || 1
    normals.push(n[0] / size, n[1] / size, n[2] / size)
  }

  const index: number[] = []
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => index.push(...(flip ? [a, c, b, c, a, d] : [a, b, c, c, d, a]))
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = value[id(i, j, k)] < 0
    const v = (di: number, dj: number, dk: number) => vertex[id(i - di, j - dj, k - dk)]
    if (inside !== value[id(i + 1, j, k)] < 0) quad(v(0, 1, 1), v(0, 0, 1), v(0, 0, 0), v(0, 1, 0), !inside)
    if (inside !== value[id(i, j + 1, k)] < 0) quad(v(1, 0, 1), v(1, 0, 0), v(0, 0, 0), v(0, 0, 1), !inside)
    if (inside !== value[id(i, j, k + 1)] < 0) quad(v(1, 1, 0), v(0, 1, 0), v(0, 0, 0), v(1, 0, 0), !inside)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array((points.length / 3) * 2), 2))
  geometry.setIndex(index)
  return geometry
}
