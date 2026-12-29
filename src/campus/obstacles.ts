import { BOOTHS, buildingOutlines, TOWER } from './buildings.ts'
import { circle, pt, type Point } from './geo.ts'
import { entranceObstacles } from './entrance.ts'
import { GARDEN, planterOutline, WEDGE } from './gardens.ts'
import { straightOutline } from './helix.ts'
import { BLEACHERS, corners, COURT_FENCES, LAB, SHED, ZIGZAG } from './structures.ts'

/** Todo lo que detiene a quien camina. */
export function obstacles(): Point[][] {
  const booths = BOOTHS.map(({ center: { x, z }, size: [w, d] }) => [
    pt(x - w / 2, z - d / 2), pt(x + w / 2, z - d / 2), pt(x + w / 2, z + d / 2), pt(x - w / 2, z + d / 2),
  ])
  const structures = [BLEACHERS, SHED, LAB.site, ZIGZAG.box, ...COURT_FENCES].map(corners)
  return [...buildingOutlines(), ...booths, ...structures, GARDEN, WEDGE,
    circle(TOWER.center, TOWER.rampRadius), planterOutline(), straightOutline(), ...entranceObstacles()]
}
