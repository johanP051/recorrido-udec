/**
 * Fotografía la sede desde puntos fijos para revisarla a ojo. Necesita `npm run dev` encendido.
 * Uso: npm run capturar -- [ancho] [alto] [vista,vista…]   →   capturas/*.png
 */
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const VIEWS = {
  maqueta: { mode: 'maqueta' },
  plaza: { at: [47.5, 4], to: [28, -4] },
  sendero: { at: [27, -4], to: [0, -14] },
  bloqueA: { at: [2, -11], to: [6, -30], pitch: 0.2 },
  torre: { at: [-25, -20], to: [-15, -30], pitch: 0.28 },
  administrativo: { at: [40, -38], to: [50, -58], pitch: 0.12 },
  canchas: { at: [-37, -20], to: [-60, -28] },
  bloqueB: { at: [38, -14], to: [16, 4], pitch: 0.1 },
}
const [w, h, only] = process.argv.slice(2)
const names = only ? only.split(',') : Object.keys(VIEWS)
mkdirSync('capturas', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: Number(w) || 1600, height: Number(h) || 900 } })
page.on('pageerror', (e) => console.error('ERROR', e.message))
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 500)))
await page.goto('http://localhost:5174/?fijo')
await page.waitForSelector('#modo:enabled', { timeout: 40_000 })
for (const name of names) {
  await page.evaluate(({ mode = 'caminar', at, to, pitch = 0 }) => {
    const { walker, view, setMode } = window.__CAMPUS__
    setMode(mode)
    if (at) walker.goTo({ x: at[0], z: at[1] }, { x: to[0], z: to[1] })
    view.pitch = pitch
  }, VIEWS[name])
  await page.waitForTimeout(1700)
  await page.screenshot({ path: `capturas/${name}.png` })
}
console.log('fps', await page.evaluate(() => Math.round(window.__CAMPUS__.fps())))
await browser.close()
