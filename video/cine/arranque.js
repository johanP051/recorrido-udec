import { version, duracion, FPS, W, H, g } from './motor.js'
const s = new URLSearchParams(location.search).get('s') ?? 0
const { cuadro, precarga, efectos, portada } = await import(`./escenas-${version}.js`)
/** Prepara solo lo que necesitan los segundos pedidos. */
window.prepara = async (a, b) => { await precarga(a, b); return true }
window.total = Math.round(duracion * FPS)
window.dibuja = (i) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); cuadro(i / FPS); return true }
const lienzo = document.getElementById('c')
/** Dibuja y manda una tanda de cuadros; hasta cuatro viajan a la vez y el servidor los ordena. */
window.envia = async (desde, hasta) => {
  const viajes = new Set()
  for (let i = desde; i < hasta; i++) {
    window.dibuja(i)
    const foto = await new Promise((r) => lienzo.toBlob(r, 'image/jpeg', 0.98))
    const v = fetch(`/cuadro?s=${s}&i=${i}`, { method: 'POST', body: foto }).then((r) => { if (!r.ok) throw new Error('no se guardó el cuadro'); viajes.delete(v) })
    viajes.add(v)
    if (viajes.size >= 4) await Promise.race(viajes)
  }
  await Promise.all(viajes)
}
window.efectos = efectos; window.portada = portada
window.listo = true
