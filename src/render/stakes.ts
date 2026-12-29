import { CylinderGeometry, Group, MeshStandardNodeMaterial, SphereGeometry } from 'three/webgpu'
import { TOWER } from '../campus/buildings.ts'
import { CONIFER, PLANTER } from '../campus/gardens.ts'
import { pt, type Point } from '../campus/geo.ts'
import { createRng } from '../campus/rng.ts'
import { boxes } from './pieces.ts'

/** Estacas bajas y flores de los dos arriates: el de la torre y el de la conífera. */
export function createStakes(): Group {
  const rng = createRng(11)
  const group = new Group()
  const around = (c: Point, a: number, r: number) => pt(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r)
  const span = PLANTER.to - PLANTER.from
  const count = Math.round((Math.abs(span) * PLANTER.radius) / 0.42)
  const stakes = Array.from({ length: count + 1 }, (_, i) => ({ p: around(TOWER.center, PLANTER.from + (span * i) / count, PLANTER.radius) }))
  for (let i = 0; i < 24; i++) stakes.push({ p: around(CONIFER, (i / 24) * Math.PI * 2, 1.7) })
  group.add(boxes(new CylinderGeometry(0.05, 0.06, 0.55, 6).translate(0, 0.27, 0), new MeshStandardNodeMaterial({ color: 0x2b2420, roughness: 1 }), stakes))
  const flower = new SphereGeometry(1, 7, 5)
  const lilac = Array.from({ length: 26 }, () => ({ p: around(TOWER.center, PLANTER.from + span * rng(), 5 + rng()), y: 0.55 + rng() * 0.3 }))
  const pink = Array.from({ length: 22 }, () => ({ p: around(CONIFER, rng() * 6.3, 0.9 + rng() * 0.8), y: 0.3 + rng() * 0.4 }))
  group.add(boxes(flower.clone().scale(0.075, 0.075, 0.075), new MeshStandardNodeMaterial({ color: 0x6a5fa0 }), lilac))
  group.add(boxes(flower.clone().scale(0.06, 0.06, 0.06), new MeshStandardNodeMaterial({ color: 0xc23f5c }), pink))
  return group
}
