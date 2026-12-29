import '@fontsource/atkinson-hyperlegible-next/400.css'
import '@fontsource/atkinson-hyperlegible-next/700.css'
import '@fontsource/atkinson-hyperlegible-next/800.css'
import './style.css'
import { cardinal, currentPlace, describe, nearby } from './campus/orientation.ts'
import { nearestPoint, PLACES } from './campus/places.ts'
import { surfaceAt } from './campus/terrain.ts'
import { Walker } from './campus/walker.ts'
import { CampusView, QUALITY, type Mode } from './render/view.ts'
import { Announcer } from './ui/announcer.ts'
import { Sound } from './ui/audio.ts'
import { FrameMeter } from './ui/frame-meter.ts'
import { Input } from './ui/input.ts'
import { Labels } from './ui/labels.ts'

const STRIDE = 0.75
const params = new URLSearchParams(location.search)
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

async function start(): Promise<void> {
  const quality = QUALITY[params.get('calidad') === 'baja' ? 'baja' : 'alta']
  const view = await CampusView.create($<HTMLCanvasElement>('lienzo'), quality, !params.has('webgpu'))
  const walker = new Walker()
  const announcer = new Announcer($('aviso'))
  const sound = new Sound()
  const labels = new Labels($('rotulos'))
  const meter = new FrameMeter(params.has('fijo') ? () => {} : (r) => view.setPixelRatio(r), view.renderer.getPixelRatio())
  let [placeId, facing, stride, bumped] = ['', cardinal(walker.heading), 0, false]

  const setMode = (mode: Mode) => {
    view.mode = mode
    document.body.dataset.modo = mode
    $('modo').textContent = mode === 'maqueta' ? 'Recorrer a pie' : 'Ver la maqueta'
  }
  const where = () => announcer.say(describe(walker.position, walker.heading), 14)
  const toggle = () => {
    setMode(view.mode === 'maqueta' ? 'caminar' : 'maqueta')
    if (view.mode === 'caminar') { $('escena').focus(); where() } else announcer.say('Vista de la maqueta completa.')
  }

  const input = new Input($('escena'), $('avanzar'), (code) => {
    sound.unlock()
    if (code === 'KeyE') where()
    if (code === 'KeyM') toggle()
  })
  addEventListener('pointerdown', () => sound.unlock())
  $('modo').addEventListener('click', toggle)
  $('donde').addEventListener('click', where)
  $<HTMLInputElement>('voz').addEventListener('change', (e) => {
    announcer.setSpeaking((e.target as HTMLInputElement).checked)
    if (announcer.speaking) announcer.say('Voz activada.')
  })
  const picker = $<HTMLSelectElement>('ir')
  picker.append(...PLACES.map((p) => new Option(p.name, p.id)))
  picker.addEventListener('change', () => {
    const place = PLACES.find((p) => p.id === picker.value)
    picker.value = ''
    if (!place) return
    walker.goTo(place.arrival, nearestPoint(place, place.arrival))
    // Que ni el lugar vecino ni el rumbo tapen la descripción de lo que se eligió.
    placeId = currentPlace(walker.position)?.id ?? ''
    facing = cardinal(walker.heading)
    setMode('caminar')
    $('escena').focus()
    announcer.say(`${place.name}. ${place.detail}`, 9)
  })

  /** Avisos que nacen de moverse: piso, choques, llegada a un lugar y rumbo al terminar de girar. */
  const narrate = (turning: boolean) => {
    if (walker.walked - stride > STRIDE) {
      stride = walker.walked
      sound.step(surfaceAt(walker.position))
    }
    if (walker.blocked && !bumped) {
      sound.bump()
      const [near] = nearby(walker.position, walker.heading, 1.2)
      announcer.say(near ? `Topaste con ${near.place.name}.` : 'Hay un obstáculo al frente.')
    }
    bumped = walker.blocked
    const place = currentPlace(walker.position)
    if (place && place.id !== placeId && !walker.blocked) {
      const near = nearby(walker.position, walker.heading, 7).find((n) => n.place === place)!
      announcer.say(near.metres === 0 ? `${place.name}.` : `${place.name}, ${near.side}.`)
    }
    placeId = place?.id ?? ''
    if (!turning && cardinal(walker.heading) !== facing) {
      facing = cardinal(walker.heading)
      announcer.say(`Miras al ${facing}.`, 3)
    }
  }

  let last = performance.now()
  view.renderer.setAnimationLoop((now: number) => {
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    const look = input.look(dt)
    if (view.mode === 'caminar') {
      walker.heading += look.turn
      view.pitch = clamp(view.pitch + look.tilt, -1.2, 1.3)
      walker.update(input.steps(), dt)
      narrate(look.turn !== 0)
    } else {
      const { orbit } = view
      orbit.angle += look.turn
      orbit.tilt = clamp(orbit.tilt + look.tilt, 0.15, 1.5)
      orbit.range = clamp(orbit.range * (1 + look.zoom), 45, 230)
    }
    view.update(walker, dt)
    labels.update(view, view.mode === 'maqueta')
    view.render()
    meter.tick(dt)
  })
  setMode('maqueta')
  $<HTMLButtonElement>('modo').disabled = false
  window.__CAMPUS__ = { walker, view, setMode, fps: () => meter.fps }
}

declare global {
  interface Window { __CAMPUS__: { walker: Walker; view: CampusView; setMode: (mode: Mode) => void; fps: () => number } }
}

start().catch((error: unknown) => {
  console.error(error)
  $('modo').textContent = 'No se pudo abrir la maqueta'
  $('aviso').textContent = 'Tu navegador no pudo dibujar la escena en 3D. Prueba con Chrome o Firefox actualizados.'
})
