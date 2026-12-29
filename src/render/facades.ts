import { BoxGeometry, Group, Mesh, type BufferAttribute } from 'three/webgpu'
import { BUILDINGS, type Building, type Volume } from '../campus/buildings.ts'
import { TILE, type Materials } from './materials.ts'
import { block, framed } from './pieces.ts'
import { gable, vaultAt } from './roofs.ts'

type Span = [number, number]
const byId = (id: string) => BUILDINGS.find((b) => b.id === id)!

/** Vidriera con marcos cada `gap` metros, sobre un plano de `v` o de `u` constante. */
function curtain(materials: Materials, plane: 'u' | 'v', at: number, along: Span, y: Span, gap = 1.1): Group {
  const group = new Group()
  const put = (material: Materials['dark'], a: Span, h: Span, depth: Span) => group.add(plane === 'v'
    ? block(material, a, h, [at + depth[0], at + depth[1]]) : block(material, [at + depth[0], at + depth[1]], h, a))
  put(materials.glass, along, y, [0, 0.05])
  const count = Math.max(1, Math.round((along[1] - along[0]) / gap))
  for (let i = 0; i <= count; i++) {
    const x = along[0] + ((along[1] - along[0]) * i) / count
    put(materials.dark, [x - 0.03, x + 0.03], y, [0, 0.1])
  }
  for (const h of [y[0], y[0] + 0.95, y[1]]) put(materials.dark, along, [h - 0.03, h + 0.03], [0, 0.1])
  return group
}

/** Bloque gris con las hiladas a escala. */
function masonry(material: Materials['block'], u: Span, y: Span, v: Span): Mesh {
  const [w, h, d] = [u[1] - u[0], y[1] - y[0], v[1] - v[0]]
  const geometry = new BoxGeometry(w, h, d)
  const map = geometry.attributes.uv as BufferAttribute
  for (let i = 0; i < map.count; i++) map.setXY(i, (map.getX(i) * (i < 8 ? d : w)) / TILE, (map.getY(i) * h) / TILE)
  const mesh = new Mesh(geometry, material)
  mesh.position.set((u[0] + u[1]) / 2, (y[0] + y[1]) / 2, (v[0] + v[1]) / 2)
  return mesh
}

/** Último piso del Bloque A en su esquina oriental: vidriera corrida, paño gris y losa verde que vuela. */
function cornerOfA(materials: Materials): Group {
  const group = framed(byId('bloque-a').frame)
  group.add(masonry(materials.block, [22.7, 25.3], [9.7, 12.4], [-0.1, 0.05]), curtain(materials, 'v', 0, [22, 22.7], [9.7, 12.4], 0.7),
    curtain(materials, 'v', 0, [25.3, 27.5], [10, 12.4]), curtain(materials, 'v', 0, [27.5, 29.6], [9.2, 12.4]), curtain(materials, 'u', 29.5, [-15.1, 0.1], [9.2, 12.4]))
  return group
}

/** Franja vertical de ventanas y mostaza en la cara oriental del B, y el remate vidriado de su muro gris. */
function endsOfB(materials: Materials): Group {
  const { frame, floorHeight, volumes: [west, east] } = byId('bloque-b')
  const group = framed(frame)
  const u = east.u[1]
  group.add(block(materials.plaster, [u, u + 0.03], [0.3, 12.4], [5.9, 8]))
  for (let floor = 0; floor < 4; floor++) group.add(curtain(materials, 'u', u + 0.02, [5.95, 7.95], [floor * floorHeight + 0.95, floor * floorHeight + 2.65], 1))
  const curve = Array.from({ length: 9 }, (_, i): Span => {
    const v = west.v[0] + (-west.v[0] * i) / 8
    const s = (v - (west.v[0] + west.v[1]) / 2) / ((west.v[1] - west.v[0]) / 2)
    return [v, 12.35 + 1.35 * (1 - s * s)]
  })
  group.add(gable([[west.v[0] + 0.1, 10.6], ...curve, [0, 10.6]], 0.05, 1, materials.glass))
  for (const v of [-4.7, -3.5, -2.3, -1.1]) group.add(block(materials.white, [0.04, 0.12], [10.6, 12.7], [v - 0.05, v + 0.05]))
  group.add(block(materials.white, [0.04, 0.14], [10.52, 10.64], [west.v[0], 0]))
  return group
}

/** Biblioteca: vidriera entre columnas blancas al sur; al oriente, muro gris con una cinta de vidrio bajo la curva. */
function library(materials: Materials): Group {
  const { frame, volumes } = byId('bloque-b')
  const [main, wing] = volumes.filter((v) => v.roof === 'media bóveda') as [Volume, Volume]
  const base = main.height!
  const group = framed(frame)
  const under = (from: number, to: number): Span[] => Array.from({ length: 13 }, (_, i): Span => {
    const v = from + ((to - from) * i) / 12
    return [v, base + vaultAt(wing, v) + 0.05]
  })
  const [u0, u1, south] = [main.u[0], wing.u[1], main.v[1]]
  group.add(gable([[main.v[0], 0], ...under(main.v[0], south), [south, 0]], u0, -1, materials.block))
  group.add(gable([[wing.v[0], 0], ...under(wing.v[0], south), [south, 0]], u1 - 0.02, 1, materials.glass))
  const [solid, sill] = [17.2, 4.6]
  group.add(masonry(materials.block, [u1 - 0.1, u1 + 0.06], [0, sill], [wing.v[0], solid]), masonry(materials.block, [wing.u[0], u1], [0, sill], [wing.v[0], wing.v[0] + 0.15]))
  group.add(curtain(materials, 'v', wing.v[0] + 0.05, wing.u, [sill, base + vaultAt(wing, wing.v[0])]))
  for (let v = wing.v[0]; v <= south + 0.01; v += (south - wing.v[0]) / 8) {
    const low = v < solid ? sill : 0
    group.add(block(v < solid ? materials.dark : materials.white, [u1 - 0.02, u1 + 0.05], [low, base + vaultAt(wing, v)], [v - 0.05, v + 0.05]))
  }
  group.add(curtain(materials, 'v', south - 0.1, [u0, u1], [0.12, base], 1.05), block(materials.white, [u0 - 0.1, u1 + 0.1], [base - 0.18, base + 0.02], [south - 0.12, south + 0.12]))
  for (let i = 0; i <= 7; i++) {
    const u = u0 + ((u1 - u0) * i) / 7
    group.add(block(materials.white, [u - 0.14, u + 0.14], [0, base], [south - 0.12, south + 0.16]))
  }
  return group
}

/** Dos pilastras de bloque gris que enmarcan la puerta del Administrativo. */
function entryOfOffices(materials: Materials): Group {
  const { frame } = byId('administrativo')
  const group = framed(frame)
  for (const u of [12.6, 16]) group.add(masonry(materials.block, [u - 0.45, u + 0.45], [0, 10.6], [2.05, 2.4]))
  group.add(curtain(materials, 'v', 2.05, [13.3, 15.3], [0.05, 2.5], 1), block(materials.concrete, [12, 16.6], [0, 0.12], [2.05, 4]))
  return group
}

/** Un muro propio reemplaza al genérico en la biblioteca. */
export const hasOwnWalls = (_: Building, volume: Volume): boolean => volume.roof === 'media bóveda'

/** Detalles que no salen de la regla general de muros y ventanas, tomados de videos. */
export function createFacades(materials: Materials): Group {
  const group = new Group()
  group.add(cornerOfA(materials), endsOfB(materials), library(materials), entryOfOffices(materials))
  return group
}
