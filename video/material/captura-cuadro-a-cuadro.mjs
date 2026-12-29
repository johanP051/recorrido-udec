/**
 * Prueba de captura con reloj controlado: cada cuadro avanza exactamente 1/30 s, sin saltos aunque el equipo vaya lento.
 * Los cuadros van directo a ffmpeg; no se guardan en disco (cada PNG pesa unos 2 MB).
 * Uso: node captura-cuadro-a-cuadro.mjs <url> <salida.mp4> [ancho] [alto] [segundos]
 */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const { chromium } = createRequire(new URL('../../package.json', import.meta.url))('@playwright/test')

const [url, out, w = 1920, h = 1080, seconds = 2] = process.argv.slice(2)
const FPS = 30
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } })
await page.clock.install({ time: 0 })
await page.goto(url)
// Con el reloj intervenido la página no carga sola: hay que irlo avanzando.
for (let i = 0; i < 1500 && await page.evaluate(() => document.querySelector('#modo').disabled); i++) {
  await page.clock.runFor(50)
  await new Promise((r) => setTimeout(r, 20))
}
await page.clock.pauseAt(120_000)
await page.addStyleTag({ content: '#panel, #aviso, #rotulos, #avanzar { display: none !important }' })
const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] })
const start = Date.now()
const total = FPS * Number(seconds)
for (let i = 0; i < total; i++) {
  // Aquí va el movimiento de cámara. `view.update` se puede reemplazar para volar libre (ver tools/capturar.mjs).
  await page.evaluate((t) => { window.__CAMPUS__.view.orbit.angle = 1 + t * 0.25 }, i / FPS)
  await page.clock.runFor(1000 / FPS)
  if (!ffmpeg.stdin.write(await page.screenshot({ type: 'png' }))) await new Promise((r) => ffmpeg.stdin.once('drain', r))
}
ffmpeg.stdin.end()
await new Promise((r) => ffmpeg.on('close', r))
console.log(`${total} cuadros, ${Math.round((Date.now() - start) / total)} ms por cuadro`)
await browser.close()
