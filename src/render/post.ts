import { Layers, RenderPipeline, type Camera, type Node, type Scene, type WebGPURenderer } from 'three/webgpu'
import { builtinAOContext, dot, mix, mrt, normalView, pass, renderOutput, screenUV, smoothstep, vec2, vec3, vec4 } from 'three/tsl'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { DETAIL_LAYER } from './grass.ts'

/** Oclusión → escena → brillo leve → color → ACES → viñeta. */
export function createPost(renderer: WebGPURenderer, scene: Scene, camera: Camera, occlusion: boolean): RenderPipeline {
  const pipeline = new RenderPipeline(renderer)
  const scenePass = pass(scene, camera)
  if (occlusion) {
    const pre = pass(scene, camera, { samples: 0 })
    const layers = new Layers()
    layers.enableAll()
    layers.disable(DETAIL_LAYER)
    pre.setLayers(layers)
    pre.transparent = false
    pre.setMRT(mrt({ output: normalView }))
    const shade = ao(pre.getTextureNode('depth'), pre.getTextureNode(), camera)
    shade.resolutionScale = 0.5
    shade.radius.value = 0.7
    scenePass.contextNode = builtinAOContext(shade.getTextureNode().sample(screenUV).r as Node<'float'>)
  }
  const color = scenePass.getTextureNode('output').rgb
  const lit = color.add(bloom(vec4(color.min(vec3(8)), 1), 0.08, 0.5, 1.3).rgb)
  const light = dot(lit, vec3(0.2126, 0.7152, 0.0722))
  const graded = mix(vec3(light), lit, 1.14).mul(mix(vec3(0.94, 0.99, 1.06), vec3(1.03, 1, 0.96), smoothstep(0.03, 0.6, light)))
  const mapped = renderOutput(vec4(graded.max(vec3(0)), 1)) as unknown as Node<'vec4'>
  const vignette = smoothstep(0.98, 0.35, screenUV.sub(0.5).mul(vec2(1.05, 0.95)).length()).mul(0.16).add(0.84)
  pipeline.outputColorTransform = false
  pipeline.outputNode = vec4(mapped.rgb.mul(vignette), 1)
  return pipeline
}
