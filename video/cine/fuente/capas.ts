import { Color, DoubleSide, Vector2, type Material, type Mesh, type Object3D } from 'three/webgpu'
import { color, exp, length, mix, positionWorld, smoothstep, texture, uniform, uv, vec3, vec4 } from 'three/tsl'

/** Controles para armar la maqueta por partes: corte por altura, barro en vez de textura y suelo en blanco. */
export function preparaCapas(capas: Record<string, Object3D>): any {
  const c = {
    alto: uniform(1e4), centro: uniform(new Vector2(-12, -8)), caida: uniform(0), filo: uniform(0),
    ladrillo: uniform(1e4), suelo: uniform(1e4), barro: uniform(new Color(0xcfc4b0)), mesa: uniform(new Color(0x17130f)),
  }
  const p = positionWorld
  const d = length(p.xz.sub(c.centro))
  const tope = c.alto.sub(d.mul(c.caida))
  const hechos = new Set<Material>()
  const cada = (raiz: Object3D, f: (m: any, o: Object3D) => void) => raiz.traverse((o) => {
    const m = (o as Mesh).material as Material | undefined
    if (m && !hechos.has(m) && !['vecino', 'cerros'].includes(o.name)) { hechos.add(m); f(m, o) }
  })
  const original = (m: any) => m.colorNode ? vec4(m.colorNode) : (m.map ? texture(m.map, uv()).mul(vec4(color(m.color), 1)) : vec4(color(m.color), 1))
  for (const nombre of ['edificios', 'torre', 'escena']) cada(capas[nombre], (m, o) => {
    m.maskNode = p.y.lessThan(tope)
    const brillo = exp(tope.sub(p.y).mul(-5)).mul(c.filo)
    const oro = vec3(0.9, 0.42, 0.05).mul(brillo)
    m.emissiveNode = m.emissiveNode ? vec3(m.emissiveNode).add(oro) : oro
    const base = original(m)
    m.colorNode = mix(vec4(o.name === 'ventana' ? vec3(0.05, 0.047, 0.043) : vec3(c.barro), base.a), base, smoothstep(c.ladrillo.add(2), c.ladrillo.sub(2), d))
  })
  const suelo = (capas.suelo as Mesh).material as any
  suelo.colorNode = mix(vec3(c.mesa), suelo.colorNode, smoothstep(c.suelo.add(4), c.suelo.sub(4), d))
  return c
}
export const doble = DoubleSide
