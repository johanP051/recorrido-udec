import { describe as group, expect, it } from 'vitest'
import { BUILDINGS, obstacles, volumeOutline } from '../src/campus/buildings.ts'
import { area, contains, distance, pt, type Point } from '../src/campus/geo.ts'
import { bearing, cardinal, describe, side } from '../src/campus/orientation.ts'
import { nearestPoint, PLACES } from '../src/campus/places.ts'
import { COURTS_OUTLINE, INNER, LOT, outline } from '../src/campus/terrain.ts'
import { resolve, Walker } from '../src/campus/walker.ts'

const builtArea = (floors: boolean) => BUILDINGS.map((b) => b.volumes
  .reduce((sum, v) => sum + area(volumeOutline(b, v)) * (floors ? v.floors : 1), 0))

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
    expect(Math.abs(total - 6011) / 6011).toBeLessThan(0.08)
  })
  it('el lote se acerca al oficial (12 577 m²) y contiene todo', () => {
    expect(Math.abs(area(LOT) - 12577) / 12577).toBeLessThan(0.05)
    for (const wall of obstacles()) for (const p of wall) expect(contains(LOT, p), JSON.stringify(p)).toBe(true)
  })
  it('las canchas no pisan el Bloque B', () => {
    const b = BUILDINGS[0].volumes.map((v) => volumeOutline(BUILDINGS[0], v))
    for (const p of COURTS_OUTLINE) for (const o of b) expect(contains(o, p)).toBe(false)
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
  it('avisa cuando choca de frente', () => expect(walk(pt(10, -20), 0, 6).blocked).toBe(true))
  it('se puede llegar a cada lugar y a cada sendero', () => {
    for (const place of PLACES) expect(distance(resolve(place.arrival), place.arrival), place.name).toBeLessThan(0.6)
    for (const patch of INNER) {
      if (!('line' in patch) || patch.surface !== 'concreto') continue
      for (const p of patch.line) expect(distance(resolve(p), p), JSON.stringify(p)).toBeLessThan(1)
    }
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
  it('dentro de un lugar la distancia es cero', () => {
    const plaza = PLACES[0]
    expect(nearestPoint(plaza, plaza.arrival)).toEqual(plaza.arrival)
  })
})
