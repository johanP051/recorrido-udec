import { CylinderGeometry, Group, Mesh, MeshStandardNodeMaterial } from 'three/webgpu'
import { CAFETERIA } from '../campus/structures.ts'
import type { Materials } from './buildings.ts'
import { bar, block, framed } from './pieces.ts'

/** Ventanilla de atención en el muro, cubierta liviana sobre parales y mesas. La forma del mostrador es supuesta. */
export function createCafeteria(materials: Materials): Group {
  const { frame, u, v } = CAFETERIA
  const group = framed(frame)
  const table = new MeshStandardNodeMaterial({ color: 0xc8c4b8, roughness: 0.6 })
  const seat = new MeshStandardNodeMaterial({ color: 0x9c3a26, roughness: 0.6 })
  const face = v[0]
  for (const from of [u[0] + 0.7, u[0] + 4.1]) {
    group.add(block(materials.dark, [from, from + 3], [1.05, 2.45], [face, face + 0.06]))
    group.add(block(materials.concrete, [from - 0.1, from + 3.1], [0.97, 1.05], [face, face + 0.45]))
  }
  group.add(block(materials.dark, [u[1] - 2.4, u[1] - 1.2], [0, 2.3], [face, face + 0.06]))
  const roof = bar(materials.roof(0x8d9091), [(u[0] + u[1]) / 2, 2.95, face], [(u[0] + u[1]) / 2, 2.68, v[1] + 0.2], 0.07, u[1] - u[0])
  group.add(roof)
  for (let i = 0; i <= 3; i++) {
    const x = u[0] + 0.2 + ((u[1] - u[0] - 0.4) * i) / 3
    group.add(bar(materials.dark, [x, 0, v[1]], [x, 2.68, v[1] + 0.001], 0.08))
  }
  for (const x of [u[0] + 1.8, u[0] + 4.8, u[0] + 7.6]) {
    const z = v[1] - 1.15
    const top = new Mesh(new CylinderGeometry(0.45, 0.45, 0.04, 20), table)
    top.position.set(x, 0.74, z)
    group.add(top, bar(materials.dark, [x, 0, z], [x, 0.74, z + 0.001], 0.07))
    for (const [dx, dz] of [[-0.75, 0], [0.75, 0], [0, 0.75]]) {
      group.add(block(seat, [x + dx - 0.2, x + dx + 0.2], [0.42, 0.46], [z + dz - 0.2, z + dz + 0.2]),
        bar(materials.dark, [x + dx, 0, z + dz], [x + dx, 0.42, z + dz + 0.001], 0.06))
    }
  }
  return group
}
