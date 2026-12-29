import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGPURenderer, type RenderPipeline } from 'three/webgpu'
import type { Point } from '../campus/geo.ts'
import { EYE_HEIGHT, type Walker } from '../campus/walker.ts'
import { createBuildings } from './buildings.ts'
import { createGrass } from './grass.ts'
import { createGround } from './ground.ts'
import { createMaterials } from './materials.ts'
import { createPlants } from './plants.ts'
import { createPost } from './post.ts'
import { createScenery } from './scenery.ts'
import { createSky } from './sky.ts'
import { createTower } from './tower.ts'

export interface Quality { blades: number; pixelRatio: number; occlusion: boolean }
export const QUALITY: Record<'alta' | 'baja', Quality> = {
  alta: { blades: 110_000, pixelRatio: 1.5, occlusion: true },
  baja: { blades: 25_000, pixelRatio: 0.8, occlusion: false },
}
export type Mode = 'caminar' | 'maqueta'

const MODEL_CENTER = new Vector3(-12, 0, -8)

/** Dibuja la sede desde donde está el `Walker`, o entera desde arriba. Nunca lo mueve. */
export class CampusView {
  mode: Mode = 'maqueta'
  /** Giro y altura de la mirada, en radianes. */
  orbit = { angle: 1.05, tilt: 0.72, range: 128 }
  pitch = 0
  private blend = 1
  private walkEye = new Vector3()
  private walkTarget = new Vector3()

  private constructor(readonly renderer: WebGPURenderer, readonly camera: PerspectiveCamera, private post: RenderPipeline) {
    this.resize()
    addEventListener('resize', () => this.resize())
  }

  static async create(canvas: HTMLCanvasElement, quality: Quality, forceWebGL: boolean): Promise<CampusView> {
    const renderer = new WebGPURenderer({ canvas, antialias: true, forceWebGL, powerPreference: 'high-performance' })
    await renderer.init()
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.92
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    renderer.setPixelRatio(Math.min(devicePixelRatio, quality.pixelRatio))
    const scene = new Scene()
    const camera = new PerspectiveCamera(58, 1, 0.15, 5000)
    camera.layers.enableAll()
    createSky(renderer, scene)
    const ground = await createGround()
    const materials = createMaterials()
    const built = [createBuildings(materials), createTower(materials)]
    for (const group of built) group.traverse((o) => { o.castShadow = o.receiveShadow = true })
    scene.add(ground.mesh, ...built, createPlants(), await createScenery(materials), createGrass(quality.blades, ground.hardness))
    return new CampusView(renderer, camera, createPost(renderer, scene, camera, quality.occlusion))
  }

  update(walker: Walker, dt: number, instant = false): void {
    const goal = this.mode === 'maqueta' ? 1 : 0
    this.blend = instant ? goal : this.blend + Math.sign(goal - this.blend) * Math.min(Math.abs(goal - this.blend), dt / 1.1)
    const { position, heading, walked } = walker
    const bob = Math.sin(walked * 4.2) * 0.018
    this.walkEye.set(position.x, EYE_HEIGHT + bob, position.z)
    this.walkTarget.set(Math.sin(heading) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(heading) * Math.cos(this.pitch))
      .multiplyScalar(20).add(this.walkEye)
    const { angle, tilt, range } = this.orbit
    const reach = range * Math.max(1, 1.45 / this.camera.aspect)
    const eye = new Vector3(Math.sin(angle) * Math.cos(tilt), Math.sin(tilt), Math.cos(angle) * Math.cos(tilt)).multiplyScalar(reach).add(MODEL_CENTER)
    const t = this.blend * this.blend * (3 - 2 * this.blend)
    this.camera.position.lerpVectors(this.walkEye, eye, t)
    this.camera.lookAt(this.walkTarget.clone().lerp(MODEL_CENTER, t))
  }

  /** Posición en pantalla de un punto del campus, o `null` si queda detrás. */
  project(p: Point, height: number): { x: number; y: number } | null {
    const v = new Vector3(p.x, height, p.z).project(this.camera)
    return v.z > 1 ? null : { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }
  }

  render(): void { this.post.render() }

  setPixelRatio(ratio: number): void {
    this.renderer.setPixelRatio(ratio)
    this.resize()
  }

  private resize(): void {
    this.renderer.setSize(innerWidth, innerHeight)
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
  }
}
