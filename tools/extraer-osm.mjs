// Descarga los contornos de la sede desde OpenStreetMap y los guarda en metros.
// Uso: npm run datos. Los datos son © colaboradores de OpenStreetMap, licencia ODbL.
import { writeFile } from 'node:fs/promises'

const ORIGIN = { lat: 4.8288348, lon: -74.3552276 }
const RADIUS = 330
const query = `[out:json][timeout:25];(way(around:${RADIUS},${ORIGIN.lat},${ORIGIN.lon})[~"^(building|highway|amenity|natural|leisure)$"~"."];);out body geom;`

const response = await fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  headers: { 'User-Agent': 'campus-map-extract/1.0' },
  body: new URLSearchParams({ data: query }),
  signal: AbortSignal.timeout(45_000),
})
if (!response.ok) throw new Error(`Overpass respondió ${response.status}`)
const { elements, osm3s } = await response.json()

// Proyección plana local: suficiente para 300 m. X al este, Z al sur (Three.js), metros.
const perLon = 111_320 * Math.cos((ORIGIN.lat * Math.PI) / 180)
const round = (n) => Math.round(n * 10) / 10
const toMetres = (p) => [round((p.lon - ORIGIN.lon) * perLon), round((ORIGIN.lat - p.lat) * 110_574)]

const ways = Object.fromEntries(elements.map((e) => {
  const { building, highway, amenity, natural, leisure, name } = e.tags
  return [e.id, { kind: { building, highway, amenity, natural, leisure }, name, points: e.geometry.map(toMetres) }]
}))
const data = { source: '© colaboradores de OpenStreetMap (ODbL)', date: osm3s.timestamp_osm_base, origin: ORIGIN, ways }
await writeFile(new URL('../src/campus/osm.json', import.meta.url), JSON.stringify(data))
console.log(`${elements.length} vías guardadas`)
