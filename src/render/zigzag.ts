import { Group, MeshStandardNodeMaterial } from 'three/webgpu'
import { ZIGZAG } from '../campus/structures.ts'
import type { Materials } from './buildings.ts'
import { bar, block, framed } from './pieces.ts'

type P3 = [number, number, number]
const { box: { frame, u: [west, east], v: [north, south] }, bridge, lane, floorHeight, floors } = ZIGZAG
const [inner, outer] = [east - lane / 2, west + lane / 2]
const THICK = 0.22

/** De un piso al siguiente: del puente hacia el sur, vuelta, carril exterior hacia el norte, vuelta y regreso al puente. */
function flight(base: number): { from: P3; to: P3 }[] {
  const [n, s] = [north + lane, south - lane]
  const lengths = [s - bridge.v[1], s - n, bridge.v[0] - n]
  const total = lengths.reduce((a, b) => a + b)
  const y1 = base + (floorHeight * lengths[0]) / total
  const y2 = y1 + (floorHeight * lengths[1]) / total
  return [
    { from: [inner, base, bridge.v[1]], to: [inner, y1, s] },
    { from: [outer, y1, s], to: [outer, y2, n] },
    { from: [inner, y2, n], to: [inner, base + floorHeight, bridge.v[0]] },
  ]
}

const lift = ([x, y, z]: P3, dy: number, dx = 0): P3 => [x + dx, y + dy, z]

/** Baranda de dos tubos con parales cada metro y medio. */
function rail(group: Group, dark: Materials['dark'], a: P3, b: P3): void {
  for (const h of [0.55, 1.05]) group.add(bar(dark, lift(a, h), lift(b, h), 0.045))
  const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5))
  for (let i = 0; i <= steps; i++) {
    const [x, y, z] = a.map((n, k) => n + ((b[k] - n) * i) / steps)
    group.add(bar(dark, [x, y, z], [x, y + 1.05, z + 0.001], 0.04))
  }
}

export function createZigzag(materials: Materials): Group {
  const group = framed(frame)
  const slab = new MeshStandardNodeMaterial({ color: 0x7d786e, roughness: 0.9 })
  const half = lane / 2
  for (let floor = 0; floor < floors; floor++) {
    const runs = flight(floor * floorHeight)
    for (const { from, to } of runs) {
      group.add(bar(slab, lift(from, -THICK / 2), lift(to, -THICK / 2), THICK, lane))
      for (const side of [-half + 0.05, half - 0.05]) rail(group, materials.dark, lift(from, 0, side), lift(to, 0, side))
    }
    // Descansos en las dos puntas.
    for (const [y, z0, z1, edge] of [[runs[1].to[1], north, north + lane, north + 0.05], [runs[0].to[1], south - lane, south, south - 0.05]]) {
      group.add(block(slab, [west, east], [y - THICK, y], [z0, z1]))
      rail(group, materials.dark, [west + 0.05, y, edge], [east - 0.05, y, edge])
      for (const x of [west + 0.05, east - 0.05]) rail(group, materials.dark, [x, y, z0], [x, y, z1])
    }
  }
  for (let floor = 1; floor <= floors; floor++) {
    const y = floor * floorHeight
    group.add(block(slab, [east - lane, bridge.u[1]], [y - THICK, y], bridge.v))
    for (const z of bridge.v) rail(group, materials.dark, [bridge.u[0], y, z], [bridge.u[1], y, z])
  }
  rail(group, materials.dark, [east - lane + 0.05, floors * floorHeight, bridge.v[0]], [east - lane + 0.05, floors * floorHeight, bridge.v[1]])
  // Vano oscuro de cada puerta sobre la fachada.
  for (let floor = 0; floor <= floors; floor++) {
    const y = floor * floorHeight
    group.add(block(materials.dark, [bridge.u[1] - 0.08, bridge.u[1] + 0.05], [y, y + 2.65], [bridge.v[0] + 0.2, bridge.v[1] - 0.2]))
  }
  // Columnas en el hueco central, hasta la altura del último carril exterior.
  const [, last] = flight((floors - 1) * floorHeight)
  for (const z of [north + lane - 0.2, north / 2, (bridge.v[0] + bridge.v[1]) / 2, south / 2, south - lane + 0.2]) {
    const t = Math.min(1, Math.max(0, (z - last.from[2]) / (last.to[2] - last.from[2])))
    const top = last.from[1] + t * (last.to[1] - last.from[1]) - THICK
    group.add(block(materials.concrete, [west + lane + 0.1, west + lane + 0.45], [0, top], [z - 0.17, z + 0.17]),
      block(materials.concrete, [east - lane - 0.45, east - lane - 0.1], [0, top], [z - 0.17, z + 0.17]))
  }
  return group
}
