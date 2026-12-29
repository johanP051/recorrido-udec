import {
  Color, DirectionalLight, Group, HemisphereLight, PMREMGenerator, Scene, Vector3, type Node, type WebGPURenderer,
} from 'three/webgpu'
import { cameraPosition, exp, float, fog, mix, positionWorld, smoothstep, vec3, vec4 } from 'three/tsl'
import { SkyMesh } from 'three/addons/objects/SkyMesh.js'

const deg = Math.PI / 180
/** Media mañana en la Sabana: el sol entra por el suroriente e ilumina las fachadas hacia el sendero. */
const SUN = { azimuth: 118 * deg, elevation: 41 * deg }
export const SUN_DIRECTION = new Vector3(
  Math.sin(SUN.azimuth) * Math.cos(SUN.elevation), Math.sin(SUN.elevation), -Math.cos(SUN.azimuth) * Math.cos(SUN.elevation))

const SKY_LEVEL = 0.5
const HAZE = [0.62, 0.72, 0.82] as const

export function createSky(renderer: WebGPURenderer, scene: Scene): void {
  const sky = new SkyMesh()
  sky.scale.setScalar(4000)
  sky.rayleigh.value = 1.3
  sky.mieCoefficient.value = 0.0035
  sky.mieDirectionalG.value = 0.78
  sky.sunPosition.value.copy(SUN_DIRECTION)
  sky.cloudCoverage.value = 0.5
  sky.cloudDensity.value = 0.5
  sky.showSunDisc.value = 0
  // El cielo físico sale mucho más brillante que la escena: se baja para que no queme el horizonte.
  const radiance = vec4(sky.material.colorNode as Node<'vec4'>)
  sky.material.colorNode = vec4(radiance.rgb.mul(SKY_LEVEL), 1)
  // El reflejo ambiental se calcula una sola vez a partir del mismo cielo.
  const probe = new Scene()
  probe.add(sky)
  scene.environment = new PMREMGenerator(renderer).fromScene(probe, 0.02, 1, 10_000).texture
  scene.environmentIntensity = 0.34
  scene.background = new Color(...HAZE)
  scene.add(sky, createLights())

  const range = positionWorld.sub(cameraPosition).length()
  const amount = float(1).sub(exp(range.sub(60).max(0).mul(-0.0006))).mul(smoothstep(260, 20, positionWorld.y))
  scene.fogNode = fog(mix(vec3(...HAZE), vec3(0.78, 0.84, 0.9), 0.4), amount.clamp(0, 0.9))
}

function createLights(): Group {
  const sun = new DirectionalLight(0xffecd0, 3.3)
  sun.position.copy(SUN_DIRECTION).multiplyScalar(220).add(new Vector3(-18, 0, -8))
  sun.target.position.set(-18, 0, -8)
  sun.castShadow = true
  // Nada proyecta sombra en movimiento: basta con dibujarla una vez, y así alcanza para toda la sede.
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -98, right: 98, top: 78, bottom: -78, near: 60, far: 420 })
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.05
  sun.shadow.radius = 2
  const lights = new Group()
  lights.add(sun, sun.target, new HemisphereLight(0xbcd6f2, 0x66603f, 0.8))
  return lights
}
