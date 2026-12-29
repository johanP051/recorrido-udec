/**
 * Fotografía la sede desde puntos fijos para revisarla a ojo. Necesita `npm run dev` encendido.
 * Uso: npm run capturar -- [ancho] [alto] [vista,vista…]   →   capturas/vistas/*.png
 */
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const VIEWS = {
  maqueta: { mode: 'maqueta' },
  norte: { mode: 'maqueta', orbit: { angle: 3.6, tilt: 0.62, range: 95 } },
  occidente: { mode: 'maqueta', orbit: { angle: 4.6, tilt: 0.55, range: 95 } },
  plaza: { at: [47.5, 4], to: [28, -4] },
  sendero: { at: [27, -4], to: [0, -14] },
  bloqueA: { at: [2, -11], to: [6, -30], pitch: 0.2 },
  torre: { at: [-25, -20], to: [-15, -30], pitch: 0.28 },
  administrativo: { at: [40, -38], to: [50, -58], pitch: 0.12 },
  canchas: { at: [-39, -29], to: [-66, -30] },
  gradas: { at: [-60, -30], to: [-75, -34], pitch: 0.04 },
  zigzag: { at: [-33, -30], to: [-42, -12], pitch: 0.16 },
  cafeteria: { at: [-39.2, -2.5], to: [-37.6, -11], pitch: 0.05 },
  biblioteca: { at: [7.5, -14.2], to: [6.7, -4], pitch: 0.06 },
  anexo: { at: [34, 24], to: [16, 10], pitch: 0.08 },
  pasillo: { at: [30, -4.2], to: [-5, -17.8], pitch: 0.02 },
  placita: { at: [-4.5, -16], to: [-16, -30], pitch: 0.24 },
  // Mismo punto, altura y lente de una foto tomada desde la rampa en zigzag. Conviene pedirla de 960 x 1280.
  foto: { eye: [-42.4, 4.5, -17.5], heading: 1.21, pitch: 0.09, fov: 57.4, near: 7 },
  jardin: { eye: [30, 11, -20], heading: -1.52, pitch: -0.32, fov: 50 },
  union: { at: [-17, 14.5], to: [-8, 5], pitch: 0.24 },
  sur: { mode: 'maqueta', orbit: { angle: 0.35, tilt: 0.5, range: 90 } },
  corredor: { at: [-36.5, -17], to: [-10, -13.5] },
  rampa: { at: [-63, -22], to: [-38, -14], pitch: 0.12 },
  prado: { at: [-24, -48], to: [-27, -14], pitch: 0.2 },
  laboratorio: { at: [-25, -40], to: [-6, -52] },
  patio: { at: [-4, -15], to: [-17, -32], pitch: 0.24 },
  bloqueB: { at: [38, -14], to: [16, 4], pitch: 0.1 },
}
const [w, h, only] = process.argv.slice(2)
const names = only ? only.split(',') : Object.keys(VIEWS)
mkdirSync('capturas/vistas', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: Number(w) || 1600, height: Number(h) || 900 } })
page.on('pageerror', (e) => console.error('ERROR', e.message))
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 500)))
await page.goto('http://localhost:5174/?fijo')
await page.waitForSelector('#modo:enabled', { timeout: 40_000 })
for (const name of names) {
  await page.evaluate(({ mode = 'caminar', at, to, pitch = 0, orbit, eye, heading, fov, near }) => {
    const { walker, view, setMode } = window.__CAMPUS__
    setMode(mode)
    if (at) walker.goTo({ x: at[0], z: at[1] }, { x: to[0], z: to[1] })
    view.pitch = pitch
    delete view.update
    view.camera.fov = fov ?? 58
    // `near` quita de en medio la propia rampa desde donde se tomó la foto.
    view.camera.near = near ?? 0.15
    view.camera.updateProjectionMatrix()
    if (eye) {
      const [x, y, z] = eye
      view.update = () => {
        view.camera.position.set(x, y, z)
        view.camera.lookAt(x + Math.sin(heading) * Math.cos(pitch), y + Math.sin(pitch), z - Math.cos(heading) * Math.cos(pitch))
      }
    }
    if (orbit) Object.assign(view.orbit, orbit)
  }, VIEWS[name])
  await page.waitForTimeout(1700)
  await page.screenshot({ path: `capturas/vistas/${name}.png` })
}
console.log('fps', await page.evaluate(() => Math.round(window.__CAMPUS__.fps())))
await browser.close()
