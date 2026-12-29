import { Layers, RenderPipeline, type Camera, type Node, type Scene, type WebGPURenderer } from 'three/webgpu'
import { abs, builtinAOContext, dot, exp, float, getViewPosition, length, max, mix, mrt, normalView, pass, renderOutput, screenSize, screenUV, smoothstep, step, uniform, vec2, vec3, vec4 } from 'three/tsl'
import { Color, Vector2 } from 'three/webgpu'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { DETAIL_LAYER } from './grass.ts'

/** El mismo posproceso de la maqueta, más un modo de contornos que se descubre en ondas desde un punto. */
export function createPost(renderer: WebGPURenderer, scene: Scene, camera: Camera, _occlusion: boolean): RenderPipeline {
  const u = {
    centro: uniform(new Vector2(46, 2)), onda: uniform(1e5), color: uniform(1e5), filo: uniform(0),
    linea: uniform(new Color(0xf3ecdf)), fondo: uniform(new Color(0x0b0907)), oro: uniform(new Color(0xe3a72f)), lineas: uniform(0), exposicion: uniform(1), gris: uniform(0), cielo: uniform(1),
  }
  ;(window as any).__cine = { ...(window as any).__cine, u }
  const pipeline = new RenderPipeline(renderer)
  const scenePass = pass(scene, camera)
  const pre = pass(scene, camera, { samples: 0 })
  const layers = new Layers()
  layers.enableAll()
  layers.disable(DETAIL_LAYER)
  pre.setLayers(layers)
  pre.transparent = false
  pre.setMRT(mrt({ output: normalView }))
  const depth = pre.getTextureNode('depth') as any
  const normals = pre.getTextureNode() as any
  const shade = ao(depth, normals, camera)
  shade.resolutionScale = 0.5
  shade.radius.value = 0.7
  scenePass.contextNode = builtinAOContext(shade.getTextureNode().sample(screenUV).r as Node<'float'>)
  const color = scenePass.getTextureNode('output').rgb
  const lit = color.add(bloom(vec4(color.min(vec3(8)), 1), 0.08, 0.5, 1.3).rgb).mul(u.exposicion)
  const light = dot(lit, vec3(0.2126, 0.7152, 0.0722))
  const graded = mix(vec3(light), lit, u.gris.oneMinus().mul(1.14)).mul(mix(vec3(0.94, 0.99, 1.06), vec3(1.03, 1, 0.96), smoothstep(0.03, 0.6, light)))
  const mapped = renderOutput(vec4(graded.max(vec3(0)), 1)) as unknown as any
  const vignette = smoothstep(0.98, 0.35, screenUV.sub(0.5).mul(vec2(1.05, 0.95)).length()).mul(0.16).add(0.84)
  const real = mapped.rgb.mul(vignette)

  const inverse = uniform((camera as any).projectionMatrixInverse)
  const world = uniform((camera as any).matrixWorld)
  const at = (o: any) => getViewPosition(screenUV.add(o) as any, depth.sample(screenUV.add(o)).r, inverse as any) as any
  const px = vec2(1.5).div(screenSize) as any
  const here = at(vec2(0))
  const z = here.z.negate()
  const [e, w, n, s] = [vec2(px.x, 0), vec2(px.x.negate(), 0), vec2(0, px.y), vec2(0, px.y.negate())]
  const nn = (o: any) => normals.sample(screenUV.add(o)).xyz as any
  const crease = length(nn(e).sub(nn(w))).add(length(nn(n).sub(nn(s))))
  // La segunda diferencia de la profundidad no se enciende en superficies planas vistas de canto.
  const bend = (a: any, b: any) => abs(float(1).div(at(a).z).add(float(1).div(at(b).z)).sub(float(2).div(here.z))).mul(z)
  const jump = max(bend(e, w), bend(n, s))
  const p = (world as any).mul(vec4(here, 1)).xyz
  const edge = max(smoothstep(0.22, 0.75, crease), smoothstep(0.004, 0.022, jump).mul(step(0.16, p.y))).mul(exp(z.mul(-0.0045)))
  const far = step(1500, z)
  const d = mix(length(p.xz.sub(u.centro)), float(5e4), far)
  const ring = exp(abs(d.sub(u.onda)).mul(-0.55)).mul(float(1).sub(far))
  const inside = smoothstep(u.onda.add(0.5), u.onda.sub(0.5), d)
  const faint = light.min(1).mul(0.1).mul(float(1).sub(far))
  const drawn = mix(u.fondo as any, u.linea as any, edge.mul(0.92).add(faint).min(1)).mul(inside).add((u.oro as any).mul(ring).mul(u.filo))
  const painted = mix(smoothstep(u.color.add(3), u.color.sub(3), d), u.cielo, far).mul(u.lineas.oneMinus())
  const front = exp(abs(d.sub(u.color)).mul(-0.8)).mul(u.filo).mul(float(1).sub(far)).mul(0.7)
  const out = mix(drawn, real, painted).add((u.oro as any).mul(front))
  pipeline.outputColorTransform = false
  pipeline.outputNode = vec4(out, 1)
  return pipeline
}
