import { BOOTHS, buildingOutlines, STATUE, TOWER } from './buildings.ts'
import { circle, pt, type Point } from './geo.ts'
import { BLEACHERS, corners, COURT_FENCES, LAB, SHED, ZIGZAG } from './structures.ts'

/** Todo lo que detiene a quien camina. */
export function obstacles(): Point[][] {
  const booths = BOOTHS.map(({ center: { x, z }, size: [w, d] }) => [
    pt(x - w / 2, z - d / 2), pt(x + w / 2, z - d / 2), pt(x + w / 2, z + d / 2), pt(x - w / 2, z + d / 2),
  ])
  const structures = [BLEACHERS, SHED, LAB.site, ZIGZAG.box, ZIGZAG.bridge, ...COURT_FENCES].map(corners)
  return [...buildingOutlines(), ...booths, ...structures, circle(TOWER.center, TOWER.rampRadius), circle(STATUE.center, STATUE.radius, 8)]
}
