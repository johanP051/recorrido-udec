import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, Mesh, MeshLambertNodeMaterial, type Node } from 'three/webgpu'
import { cameraPosition, cos, instancedBufferAttribute, length, mix, mod, normalViewGeometry, positionGeometry, sin, smoothstep, time, varying, vec2, vec3 } from 'three/tsl'
import { createRng } from '../campus/rng.ts'
import { grassColor, type Ground } from './ground.ts'

/** La oclusión y las sombras ignoran la hierba: son demasiados triángulos para lo que aportan. */
export const DETAIL_LAYER = 1
const SIDE = 26

/** Un cuadro de hierba que acompaña a la cámara. Cada hoja conserva su sitio en el mundo. */
export function createGrass(count: number, hardness: Ground['hardness']): Mesh {
  const rng = createRng(11)
  const data = new Float32Array(count * 4).map((_, i) => [rng() * SIDE, rng() * SIDE, rng() * Math.PI * 2, 0.6 + rng() * 0.8][i % 4])
  const blade = instancedBufferAttribute(new InstancedBufferAttribute(data, 4), 'vec4') as unknown as Node<'vec4'>
  const eye = cameraPosition.xz as Node<'vec2'>
  const root = varying(mod(blade.xy.sub(eye), SIDE).sub(SIDE / 2).add(eye)) as Node<'vec2'>
  const away = length(root.sub(eye))
  const fade = smoothstep(SIDE / 2, SIDE / 2 - 4, away).mul(smoothstep(0.35, 0.1, hardness(root)))
  const t = positionGeometry.y
  const height = blade.w.mul(0.062).mul(fade)
  const wind = sin(time.mul(1.5).add(root.x.mul(1.1)).add(root.y.mul(0.8))).mul(0.22).add(0.3)
  const lean = t.mul(t).mul(height).mul(wind.add(sin(blade.z.mul(7)).mul(0.5)))
  const across = positionGeometry.x.mul(away.mul(0.2).add(0.9))

  const material = new MeshLambertNodeMaterial({ side: DoubleSide })
  material.positionNode = vec3(
    root.x.add(cos(blade.z).mul(across)).add(sin(blade.z).mul(lean)),
    t.mul(height).sub(0.004),
    root.y.sub(sin(blade.z).mul(across)).add(cos(blade.z).mul(lean)),
  )
  material.colorNode = varying(grassColor(vec2(root))).mul(mix(0.75, 2.3, t)).mul(varying(blade.w).mul(0.4).add(0.6))

  // Sin esto, la cara trasera de cada hoja sale negra.
  material.normalNode = normalViewGeometry

  const geometry = new BufferGeometry()
  const w = 0.0045
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-w, 0, 0, w, 0, 0, -w * 0.8, 0.5, 0, w * 0.8, 0.5, 0, 0, 1, 0]), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(Array(5).fill([0, 1, 0]).flat()), 3))
  geometry.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4])
  const mesh = new Mesh(geometry, material)
  ;(mesh as Mesh & { count: number }).count = count
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.layers.set(DETAIL_LAYER)
  return mesh
}
