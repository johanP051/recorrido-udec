import { MeshStandardNodeMaterial, type Material } from 'three/webgpu'
import { color, mix, mx_cell_noise_float, mx_noise_float, normalMap, positionWorld, texture, uv, vec2, vec3 } from 'three/tsl'
import type { Wall } from '../campus/buildings.ts'
import { brick, greyBlock, metalRoof, paleBrick, type WallMaps } from './textures.ts'

/** Metros que cubre una repetición de la mampostería. */
export const TILE = 2
const MUSTARD = 0xc08a24

export interface Materials {
  brick: Material; paleBrick: Material; block: Material; plaster: Material; orange: Material; ceiling: Material
  concrete: Material; dark: Material; rust: Material; white: Material; glass: Material; roof: (tint: number) => Material
}
export const wallOf = (materials: Materials, wall: Wall): Material =>
  ({ ladrillo: materials.brick, 'ladrillo claro': materials.paleBrick, bloque: materials.block })[wall]

export function createMaterials(): Materials {
  const ribs = metalRoof()
  const plain = (hex: number, roughness = 0.9) => new MeshStandardNodeMaterial({ color: hex, roughness })
  const roofs = new Map<number, Material>()
  const roof = (tint: number) => {
    if (!roofs.has(tint)) roofs.set(tint, new MeshStandardNodeMaterial({ color: tint, map: ribs, roughness: 0.55, metalness: 0.15 }))
    return roofs.get(tint)!
  }
  const glass = new MeshStandardNodeMaterial({ roughness: 0.07, metalness: 0.2, envMapIntensity: 1.6 })
  // Algunas ventanas dejan ver persianas claras: rompe la cuadrícula negra.
  const blinds = mx_cell_noise_float(positionWorld.mul(0.85).floor()).smoothstep(0.6, 0.95)
  glass.colorNode = mix(color(0x11181c), color(0x48524f), blinds.mul(0.4))
  return {
    brick: masonry(brick()), paleBrick: masonry(paleBrick()), block: masonry(greyBlock(), vec3(0.6, 0.585, 0.53)),
    plaster: plain(MUSTARD), orange: plain(0xb9703f), ceiling: plain(0xb5a995), concrete: plain(0x7d786e), dark: plain(0x15181a, 0.6),
    rust: plain(0x4a2a20, 0.7), white: plain(0xd6d9d3, 0.6), glass, roof,
  }
}

/** Mampostería con manchas grandes de humedad y sol, para que la repetición no se note. */
function masonry({ map, normalMap: relief }: WallMaps, tint = vec3(1, 1, 1)): Material {
  const material = new MeshStandardNodeMaterial({ roughness: 0.92 })
  const p = positionWorld
  const stain = mx_noise_float(vec3(p.x.mul(0.35), p.y.mul(0.16), p.z.mul(0.35))).mul(0.16).add(0.98)
  const damp = mix(0.78, 1, p.y.mul(1.1).clamp(0, 1))
  material.colorNode = texture(map, uv()).rgb.mul(tint).mul(stain).mul(damp)
  material.normalNode = normalMap(texture(relief, uv()), vec2(0.7, 0.7))
  return material
}
