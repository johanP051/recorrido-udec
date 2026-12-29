/** node cine/ajusta.mjs <nombre> <version> <centro JSON> <amplitud> <segundos> [fijaY]  → cámara de una captura y comparación visual. */
import { writeFileSync, createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const { chromium } = createRequire(RAIZ + 'taller/maquetas/node_modules/x.js')('@playwright/test')
const [n, v, centro, amplio, seg, fija] = process.argv.slice(2)
const T = { html: 'text/html', js: 'text/javascript', png: 'image/png', jpg: 'image/jpeg' }
const srv = createServer((q, r) => { const p = RAIZ + decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1); if (p.includes('..') || !existsSync(p)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[p.split('.').pop()] ?? 'application/octet-stream' }); createReadStream(p).pipe(r) }).listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ channel: 'chrome', env: { ...process.env }, args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] })
  const page = await b.newPage({ viewport: { width: 1000, height: 800 } }); page.on('pageerror', (e) => console.error(e.message))
  await page.goto(`http://127.0.0.1:${srv.address().port}/cine/ajusta.html?n=${n}&v=${v}`); await page.waitForFunction(() => window.listo, null, { timeout: 20000 })
  const r = await page.evaluate((a) => window.busca(...a), [JSON.parse(centro), Number(amplio), Number(seg), fija === 'si'])
  console.log(n, JSON.stringify(r)); const u = await page.evaluate((p) => window.compara(p), r.p)
  writeFileSync(`${RAIZ}taller/pruebas/ajuste-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); await b.close(); srv.close()
})
