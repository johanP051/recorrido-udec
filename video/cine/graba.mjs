/**
 * Graba una versión. Uso:
 *   node cine/graba.mjs <youtube|reel> video [desde s] [hasta s]      → taller/tomas/<version>.mp4 (sin audio)
 *   node cine/graba.mjs <youtube|reel> sigue                        → graba solo los tramos que falten
 *   node cine/graba.mjs <youtube|reel> rehace <desde s> <hasta s>     → repite solo los tramos de 10 s que tocan ese rango y vuelve a unir todo
 *   node cine/graba.mjs <youtube|reel> fotos <s,s,s…> [carpeta]       → PNG de esos instantes
 * Los píxeles pasan directo del navegador a ffmpeg. Dos navegadores a la vez como máximo.
 */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createReadStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const { chromium } = createRequire(join(RAIZ, 'taller/maquetas/node_modules/x.js'))('@playwright/test')
const [version, modo, a, b] = process.argv.slice(2)
const [W, H] = version === 'reel' ? [1080, 1920] : [1920, 1080]
const FPS = 30
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }
const salidas = {}
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname === '/cuadro') {
    const partes = []; for await (const p of req) partes.push(p)
    const caño = salidas[url.searchParams.get('s')]
    caño.espera.set(Number(url.searchParams.get('i')), Buffer.concat(partes))
    for (; caño.espera.has(caño.sigue); caño.sigue++) { const c = caño.espera.get(caño.sigue); caño.espera.delete(caño.sigue); if (!caño.a.write(c)) caño.lleno = once(caño.a, 'drain') }
    await caño.lleno
    return res.writeHead(200).end()
  }
  const ruta = normalize(decodeURIComponent(url.pathname)); const archivo = join(RAIZ, ruta)
  if (!/^\/(cine|datos|taller\/maquetas\/v4\/src)\//.test(ruta) || !existsSync(archivo)) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': TIPO[extname(archivo)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
  createReadStream(archivo).pipe(res)
}).listen(0, '127.0.0.1')
await once(server, 'listening')
const base = `http://127.0.0.1:${server.address().port}/cine/cine.html?version=${version}&ss=${process.env.SS ?? 1.5}`

async function abre(s, desde, hasta) {
  const browser = await chromium.launch({ channel: 'chrome', env: { ...process.env, DRI_PRIME: process.env.TARJETA ?? String(1 - s) }, // una tarjeta gráfica por navegador
    args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] })
  const page = await browser.newPage({ viewport: { width: W, height: H } })
  page.on('pageerror', (e) => { console.error('ERROR', e.message, e.stack?.split('\n')[1] ?? ''); process.exitCode = 1 })
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|favicon/.test(m.text()) && console.log(m.type(), m.text().slice(0, 400)))
  page.setDefaultTimeout(60_000)
  await page.goto(`${base}&s=${s}`)
  await page.waitForFunction(() => window.listo, null, { timeout: 20_000 })
  await page.evaluate(([x, y]) => window.prepara(x, y), [desde, hasta])
  return { browser, page }
}
if (modo === 'efectos') {
  const browser = await chromium.launch({ channel: 'chrome' }); const page = await browser.newPage()
  page.on('pageerror', (e) => { console.error('ERROR', e.message); process.exitCode = 1 })
  await page.goto(`${base}&s=0`); await page.waitForFunction(() => window.listo, null, { timeout: 20_000 })
  const lista = await page.evaluate(() => window.efectos()); await browser.close()
  writeFileSync(join(RAIZ, `datos/efectos-${version}.json`), JSON.stringify(lista, null, 0)); console.log(version, lista.length, 'efectos')
} else if (modo === 'portada') {
  const { browser, page } = await abre(0, 0, 0)
  const png = await page.evaluate(([w, h]) => { window.portada(); const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(document.getElementById('c'), 0, 0, w, h); return c.toDataURL('image/png') }, version === 'reel' ? [1080, 1920] : [1280, 720])
  mkdirSync(join(RAIZ, 'entrega'), { recursive: true }); writeFileSync(join(RAIZ, 'entrega', version === 'reel' ? 'portada-reel.png' : 'miniatura-youtube.png'), Buffer.from(png.split(',')[1], 'base64')); await browser.close()
} else if (modo === 'fotos') {
  const tiempos = a.split(',').map(Number); const dir = b ?? join(RAIZ, 'taller/pruebas'); mkdirSync(dir, { recursive: true })
  if (!b) for (const f of readdirSync(dir)) if (f.startsWith(`${version}-`)) rmSync(join(dir, f))
  const { browser, page } = await abre(0, Math.min(...tiempos), Math.max(...tiempos))
  for (const t of tiempos) {
    await page.evaluate((i) => window.dibuja(i), Math.round(t * FPS))
    const png = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'))
    writeFileSync(join(dir, `${version}-${t.toFixed(2).padStart(7, '0')}.png`), Buffer.from(png.split(',')[1], 'base64'))
  }
  await browser.close()
} else {
  mkdirSync(join(RAIZ, 'taller/tomas'), { recursive: true })
  const { duracion } = JSON.parse(await (await fetch(new URL(`/datos/tiempos-${version}.json`, base))).text())
  const total = Math.round(duracion * FPS); const T10 = FPS * 10
  const [i0, i1] = modo === 'rehace' ? [Math.floor(Number(a) * FPS / T10) * T10, Math.min(total, Math.ceil(Number(b) * FPS / T10) * T10)] : [Math.round(Number(a ?? 0) * FPS), Math.min(total, Math.round(Number(b ?? duracion) * FPS))]
  // Tramos de 10 s: dos navegadores los van tomando, y si algo falla solo se repite ese tramo.
  const tramos = []; for (let i = i0; i < i1; i += FPS * 10) tramos.push([i, Math.min(i1, i + FPS * 10)])
  const nombre = ([x]) => join(RAIZ, `taller/tomas/${version}-${String(x).padStart(6, '0')}.mp4`)
  const inicio = Date.now(); let hechos = 0
  const cola = tramos.filter((t) => modo !== 'sigue' || !existsSync(nombre(t))); const pendientes = cola.reduce((n, t) => n + t[1] - t[0], 0)
  async function toma(abierto, s, t) {
    await abierto.page.evaluate(([x, y]) => window.prepara(x, y), [t[0] / FPS, t[1] / FPS])
    const parcial = nombre(t).replace('.mp4', '.parcial.mp4')
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
      '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-g', '60', '-bf', '2',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', parcial], { stdio: ['pipe', 'inherit', 'inherit'] })
    const cierra = once(ff, 'close')
    const caño = salidas[s] = { a: ff.stdin, espera: new Map(), sigue: t[0], lleno: null }
    try { for (let i = t[0]; i < t[1]; i += 30) await abierto.page.evaluate(([x, y]) => window.envia(x, y), [i, Math.min(t[1], i + 30)]) } finally { ff.stdin.end(); await cierra }
    if (caño.sigue !== t[1]) throw new Error(`faltaron cuadros en ${t}`)
    renameSync(parcial, nombre(t))   // solo existe con su nombre si quedó completo
  }
  await Promise.all([0, 1].slice(0, Number(process.env.NAVEGADORES ?? 2)).map(async (s) => {
    let abierto = null, usados = 0, fallas = 0
    while (cola.length) {
      const t = s === 0 ? cola.shift() : cola.pop()
      try {
        if (usados >= 6) { await abierto.browser.close(); abierto = null; usados = 0 }   // devuelve la memoria acumulada
        abierto ??= await abre(s, t[0] / FPS, t[1] / FPS); await toma(abierto, s, t); usados++
      } catch (e) {
        if (++fallas > 4) throw e
        console.log(`se repite el tramo ${t[0] / FPS} s: ${e.message.split('\n')[0]}`); await abierto?.browser.close().catch(() => {}); abierto = null; usados = 0; cola.push(t); continue
      }
      hechos += t[1] - t[0]
      console.log(`${version}: ${hechos}/${pendientes} cuadros, ${Math.round((Date.now() - inicio) / hechos)} ms por cuadro`)
    }
    await abierto?.browser.close()
  }))
  const lista = join(RAIZ, `taller/tomas/${version}.txt`)
  const todos = []; if (modo === 'rehace') for (let i = 0; i < total; i += T10) todos.push([i]); else todos.push(...tramos)
  writeFileSync(lista, todos.map((t) => `file '${nombre(t)}'`).join('\n'))
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', join(RAIZ, `taller/tomas/${version}.mp4`)], { stdio: 'inherit' })
  await once(ff, 'close')
}
server.close(); process.exit()
