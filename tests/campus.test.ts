import { describe as group, expect, it } from 'vitest'
import { atGround, BUILDINGS, TOWER, volumeOutline } from '../src/campus/buildings.ts'
import { area, contains, distance, distanceToLine, pt, toWorld, type Point } from '../src/campus/geo.ts'
import { rampPoint, RAMP_LENGTH } from '../src/campus/helix.ts'
import { obstacles } from '../src/campus/obstacles.ts'
import { bearing, cardinal, currentPlace, describe, side } from '../src/campus/orientation.ts'
import { nearestPoint, PLACES } from '../src/campus/places.ts'
import { CAFETERIA, corners, COURTS, COURTS_OUTLINE, LAB, ZIGZAG } from '../src/campus/structures.ts'
import { INNER, LOT, outline, surfaceAt } from '../src/campus/terrain.ts'
import { resolve, Walker } from '../src/campus/walker.ts'

const builtArea = (floors: boolean) => BUILDINGS.map((b) => b.volumes.filter((v) => floors || !v.beyondMap)
  .reduce((sum, v) => sum + area(volumeOutline(b, v)) * (floors ? v.floors - 1 : 0) + area(volumeOutline(b, floors ? atGround(v) : v)), 0))

group('la maqueta coincide con las fuentes', () => {
  it('cada edificio ocupa lo mismo que en OpenStreetMap', () => {
    const TOWER = 60 // la torre va aparte del Bloque A
    builtArea(false).forEach((own, i) => {
      const osm = area(outline(BUILDINGS[i].osmId))
      const expected = BUILDINGS[i].id === 'bloque-a' ? osm - TOWER : osm
      expect(Math.abs(own - expected) / expected, BUILDINGS[i].id).toBeLessThan(0.04)
    })
  })
  it('el área construida se acerca a la oficial (6 011 m²)', () => {
    const total = builtArea(true).reduce((a, b) => a + b)
    expect(Math.abs(total - 6011) / 6011, `${Math.round(total)} m²`).toBeLessThan(0.03)
  })
  it('el lote se acerca al oficial (12 577 m²) y contiene todo', () => {
    expect(Math.abs(area(LOT) - 12577) / 12577).toBeLessThan(0.05)
    for (const wall of obstacles()) for (const p of wall) expect(contains(LOT, p), JSON.stringify(p)).toBe(true)
  })
  it('las canchas están en el lote y no pisan el Bloque B ni su subida', () => {
    const solid = [...BUILDINGS[0].volumes.map((v) => volumeOutline(BUILDINGS[0], v)), corners(ZIGZAG.box)]
    for (const p of COURTS_OUTLINE) {
      expect(contains(LOT, p), JSON.stringify(p)).toBe(true)
      for (const o of solid) expect(contains(o, p)).toBe(false)
    }
    for (const o of solid) for (const p of o) expect(contains(COURTS_OUTLINE, p)).toBe(false)
  })
  it('el laboratorio mide lo que dice el contrato y no toca a sus vecinos', () => {
    expect(Math.abs(area(corners(LAB.building)) - 128.67)).toBeLessThan(0.5)
    expect(Math.abs(area(corners(LAB.site)) - (128.67 + 203.6)) / 332.27).toBeLessThan(0.02)
    const others = BUILDINGS.flatMap((b) => b.volumes.map((v) => volumeOutline(b, v)))
    for (const o of others) {
      for (const p of corners(LAB.site)) expect(contains(o, p)).toBe(false)
      for (const p of o) expect(contains(corners(LAB.site), p)).toBe(false)
    }
  })
})

group('caminar', () => {
  const walk = (from: Point, heading: number, seconds: number) => {
    const w = new Walker()
    w.position = from
    w.heading = heading
    for (let t = 0; t < seconds; t += 1 / 60) w.update({ forward: 1, right: 0, run: true }, 1 / 60)
    return w
  }
  it('nunca atraviesa paredes ni sale del lote', () => {
    for (let i = 0; i < 48; i++) {
      const w = walk(pt(26, -10), (i / 48) * Math.PI * 2, 30)
      expect(contains(LOT, w.position), `rumbo ${i}`).toBe(true)
      for (const o of obstacles()) expect(contains(o, w.position), `rumbo ${i}`).toBe(false)
    }
  })
  it('avisa cuando choca de frente', () => expect(walk(pt(9, -28), 0, 6).blocked).toBe(true))
  it('se puede llegar a cada lugar y a cada sendero', () => {
    for (const place of PLACES) expect(distance(resolve(place.arrival), place.arrival), place.name).toBeLessThan(0.6)
    for (const patch of INNER) {
      if (!('line' in patch) || patch.surface !== 'concreto') continue
      for (const p of patch.line) expect(distance(resolve(p), p), JSON.stringify(p)).toBeLessThan(1)
    }
  })
  it('se camina bajo el corredor de columnas del Bloque B', () => {
    const { frame, volumes: [west] } = BUILDINGS[0]
    const [from, to] = [toWorld(frame, -28, west.v[0] + 1.5), toWorld(frame, -3, west.v[0] + 1.5)]
    const w = walk(from, bearing(from, to), 4)
    expect(distance(from, w.position)).toBeGreaterThan(20)
  })
  it('se llega a la puerta de la cafetería por el andén bajo la rampa', () => {
    const door = PLACES.find((p) => p.id === 'cafeteria')!
    const w = walk(door.arrival, bearing(door.arrival, toWorld(CAFETERIA.frame, -30.7, 0.9)), 0.8)
    expect(distance(nearestPoint(door, w.position), w.position)).toBeLessThan(1.3)
  })
  it('desde el sendero se cruza la cancha hasta las gradas', () => {
    const w = walk(toWorld(COURTS.frame, 36, 15.5), bearing(toWorld(COURTS.frame, 36, 15.5), toWorld(COURTS.frame, 0, 15.5)), 12)
    const seats = PLACES.find((p) => p.id === 'gradas')!
    expect(distance(nearestPoint(seats, w.position), w.position)).toBeLessThan(0.6)
  })
  it('el pasillo va recto de la portería a la placita de la torre y ahí termina', () => {
    const [from, to] = [pt(33, -3.6), pt(-5, -17.8)]
    const w = walk(from, bearing(from, to), 9)
    expect(w.position.x).toBeLessThan(-4)
    expect(surfaceAt(pt(-5, -20))).toBe('concreto')
    expect(surfaceAt(pt(-20, -22))).toBe('pasto')
  })
  it('la rampa de la torre toca un piso del Bloque A en cada vuelta', () => {
    const { frame } = BUILDINGS[1]
    for (const floor of [1, 2, 3]) {
      const [x, y, z] = rampPoint(RAMP_LENGTH - (3 - floor) * Math.PI * 2 * TOWER.rampRadius, TOWER.rampRadius)
      expect(y).toBeCloseTo(floor * BUILDINGS[1].floorHeight, 2)
      const wall = [toWorld(frame, 0, 0), toWorld(frame, 0, -13)]
      expect(distanceToLine(wall, pt(TOWER.center.x + x, TOWER.center.z + z))).toBeLessThan(0.4)
    }
  })
  it('la puerta de la biblioteca queda libre entre dos columnas', () => {
    const door = PLACES.find((p) => p.id === 'biblioteca')!
    const w = walk(door.arrival, bearing(door.arrival, nearestPoint(door, door.arrival)), 2)
    expect(distance(nearestPoint(door, w.position), w.position)).toBeLessThan(0.6)
  })
  it('desde la portería se camina hasta la biblioteca sin tropiezos', () => {
    const w = new Walker()
    const route = [pt(28.5, -3.2), PLACES.find((p) => p.id === 'biblioteca')!.arrival]
    for (const goal of route) {
      for (let i = 0; i < 1500 && distance(w.position, goal) > 0.5; i++) {
        w.heading = bearing(w.position, goal)
        w.update({ forward: 1, right: 0, run: false }, 1 / 60)
      }
      expect(distance(w.position, goal)).toBeLessThan(0.5)
    }
  })
})

group('orientación hablada', () => {
  it('rumbos y lados', () => {
    expect(cardinal(bearing(pt(0, 0), pt(5, 0)))).toBe('oriente')
    expect(cardinal(-Math.PI / 2)).toBe('occidente')
    expect(side(pt(0, 0), -Math.PI / 2, pt(0, -5))).toBe('a la derecha')
    expect(side(pt(0, 0), Math.PI, pt(0, -5))).toBe('atrás')
  })
  it('en el sendero, el A queda a la derecha y el B a la izquierda al entrar', () => {
    const text = describe(pt(10, -12), -Math.PI / 2)
    expect(text).toMatch(/Bloque B, a \d+ metros, a la izquierda/)
    expect(text).toMatch(/Bloque A, a \d+ metros, a la derecha/)
  })
  it('frente a una puerta se anuncia la puerta y no lo que la rodea', () => {
    for (const place of PLACES.filter((p) => p.inside)) expect(currentPlace(place.arrival)?.id, place.name).toBe(place.id)
  })
  it('dentro de un lugar la distancia es cero', () => {
    const plaza = PLACES[0]
    expect(nearestPoint(plaza, plaza.arrival)).toEqual(plaza.arrival)
  })
})
