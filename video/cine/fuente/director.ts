/** Reemplaza a `main.ts` en las copias de la maqueta: sin interfaz ni reloj propio. El compositor decide cámara y tiempo. */
import * as THREE from 'three/webgpu'
import * as buildings from './campus/buildings.ts'
import * as geo from './campus/geo.ts'
import * as orientation from './campus/orientation.ts'
import * as places from './campus/places.ts'
import * as terrain from './campus/terrain.ts'
import * as walker from './campus/walker.ts'
import osm from './campus/osm.json'
import { CampusView, QUALITY } from './render/view.ts'

const extra = Object.values(import.meta.glob('./render/capas.ts', { eager: true }))[0] as any
const opcionales = Object.assign({}, ...Object.values(import.meta.glob('./campus/{helix,structures}.ts', { eager: true }))) as any
const params = new URLSearchParams(location.search)
const w = window as any
const view: any = await CampusView.create(document.getElementById('lienzo') as HTMLCanvasElement, { ...QUALITY.alta, pixelRatio: 1 }, true)
view.renderer.setPixelRatio(Number(params.get('ss') ?? 1))
view.renderer.frameAutoUpdate = false
view.resize()
view.renderer.setAnimationLoop(null)
view.renderer._animation.stop()

interface Camara { ojo: [number, number, number]; mira: [number, number, number]; fov?: number; near?: number; giro?: number; lente?: [number, number] }
const capas = w.__capas
w.M = {
  capas, c: extra && capas ? extra.preparaCapas(capas) : null,
  THREE, view, scene: w.__scene, campus: { ...buildings, ...geo, ...orientation, ...places, ...terrain, ...walker, ...opcionales, osm }, bruma: w.__bruma, cine: w.__cine,
  camara({ ojo, mira, fov = 45, near = 0.15, giro = 0, lente }: Camara) {
    const c = view.camera
    c.fov = fov; c.near = near; c.aspect = innerWidth / innerHeight
    c.position.set(...ojo); c.up.set(0, 1, 0)
    // Mirando casi recto hacia abajo, el norte queda arriba; al inclinarse pasa poco a poco a la vertical normal.
    const caida = Math.hypot(mira[0] - ojo[0], mira[2] - ojo[2]) / Math.max(1e-6, Math.abs(ojo[1] - mira[1])); const q = Math.min(1, Math.max(0, (caida - 0.05) / 0.4))
    c.up.set(0, q * q * (3 - 2 * q), -(1 - q * q * (3 - 2 * q))).normalize()
    c.lookAt(...mira); c.rotateZ(giro); c.updateProjectionMatrix()
    if (lente) { c.projectionMatrix.elements[8] = lente[0]; c.projectionMatrix.elements[9] = lente[1]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert() }
    c.updateMatrixWorld(true)
  },
  pinta(t: number) {
    view.renderer._nodes.nodeFrame.time = t
    view.renderer.updateFrame(1 / 30)
    view.render()
    return view.renderer.domElement
  },
  proyecta(x: number, y: number, z: number) {
    const v = new THREE.Vector3(x, y, z).applyMatrix4(view.camera.matrixWorldInverse)
    const detras = v.z > -0.05
    v.applyMatrix4(view.camera.projectionMatrix)
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight, detras }
  },
}
