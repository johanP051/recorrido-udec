import { CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardNodeMaterial, PlaneGeometry, type BufferAttribute } from 'three/webgpu'
import { LAB } from '../campus/structures.ts'
import type { Materials } from './materials.ts'
import { bar, block, framed } from './pieces.ts'

type Side = { from: [number, number]; to: [number, number] }
const sides = (u: [number, number], v: [number, number]): Side[] => [
  { from: [u[0], v[0]], to: [u[1], v[0]] }, { from: [u[1], v[0]], to: [u[1], v[1]] },
  { from: [u[1], v[1]], to: [u[0], v[1]] }, { from: [u[0], v[1]], to: [u[0], v[0]] },
]

/** Polisombra aguamarina, la misma que se ve en las fotos: tela floja entre parales. */
function screen({ from, to }: Side, cloth: MeshStandardNodeMaterial, dark: Materials['dark']): Group {
  const group = new Group()
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const spans = Math.round(length / 2.8)
  const geometry = new PlaneGeometry(length, 1.9, spans * 8, 4).translate(length / 2, 1.05, 0)
  const p = geometry.attributes.position as BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const t = ((p.getX(i) / length) * spans) % 1
    const slack = Math.sin(t * Math.PI)
    p.setZ(i, slack * 0.12 * Math.sin(p.getX(i) * 5.1 + p.getY(i) * 1.7))
    p.setY(i, p.getY(i) - slack * 0.13 * (p.getY(i) / 2))
  }
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, cloth)
  mesh.position.set(from[0], 0, from[1])
  mesh.rotation.y = -Math.atan2(to[1] - from[1], to[0] - from[0])
  group.add(mesh)
  for (let i = 0; i < spans; i++) {
    const [x, z] = [from[0] + ((to[0] - from[0]) * i) / spans, from[1] + ((to[1] - from[1]) * i) / spans]
    group.add(bar(dark, [x, 0, z], [x, 2.15, z + 0.001], 0.07))
  }
  return group
}

/**
 * Laboratorio en obra. El lugar y las medidas salen del contrato; el avance es ilustrativo:
 * placa, columnas con varilla a la vista y muros a medio subir.
 */
export function createWorksite(materials: Materials): Group {
  const { building: { frame, u, v }, site } = LAB
  const group = framed(frame)
  const cloth = new MeshStandardNodeMaterial({ color: 0x1f9c98, roughness: 0.85, side: DoubleSide })
  for (const side of sides(site.u, site.v)) group.add(screen(side, cloth, materials.dark))

  group.add(block(materials.concrete, [u[0] - 0.2, u[1] + 0.2], [0, 0.18], [v[0] - 0.2, v[1] + 0.2]))
  const rust = new MeshStandardNodeMaterial({ color: 0x6b3a26, roughness: 0.8 })
  for (let i = 0; i <= 4; i++) for (let k = 0; k <= 2; k++) {
    const x = u[0] + 0.15 + ((u[1] - u[0] - 0.3) * i) / 4
    const z = v[0] + 0.15 + ((v[1] - v[0] - 0.3) * k) / 2
    group.add(block(materials.concrete, [x - 0.15, x + 0.15], [0, 2.7], [z - 0.15, z + 0.15]))
    for (const [dx, dz] of [[-0.09, -0.09], [0.09, -0.09], [0.09, 0.09], [-0.09, 0.09]]) {
      group.add(bar(rust, [x + dx, 2.7, z + dz], [x + dx, 3.35, z + dz + 0.001], 0.018))
    }
  }
  const wall = (x: [number, number], z: [number, number], height: number) => group.add(block(materials.block, x, [0.18, height], z))
  wall([u[0] + 0.3, u[0] + 6.8], [v[1] - 0.22, v[1] - 0.08], 1.9)
  wall([u[0] + 7.2, u[1] - 0.3], [v[1] - 0.22, v[1] - 0.08], 1.1)
  wall([u[0] + 0.08, u[0] + 0.22], [v[0] + 0.3, v[1] - 0.3], 2.3)
  wall([u[0] + 0.3, u[1] - 0.3], [v[0] + 0.08, v[0] + 0.22], 2.3)
  wall([u[1] - 0.22, u[1] - 0.08], [v[0] + 0.3, v[0] + 4.3], 1.5)
  // Bloques apilados y un montón de arena.
  for (const [x, z] of [[-3.6, -23], [-3.6, -24.6]]) group.add(block(materials.block, [x, x + 1.1], [0, 0.95], [z, z + 1.1]))
  const sand = new Mesh(new CylinderGeometry(0.15, 1.7, 1, 18), new MeshStandardNodeMaterial({ color: 0x9b8258, roughness: 1 }))
  sand.position.set(-3.4, 0.5, -28.6)
  group.add(sand)
  return group
}
