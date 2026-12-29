import { BoxGeometry, Group, InstancedMesh, Mesh, Object3D, type BufferGeometry, type Material } from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Frame, Point } from '../campus/geo.ts'

const dummy = new Object3D()

/** Muchas copias de una pieza. `length` la estira a lo largo. */
export function boxes(geometry: BufferGeometry, material: Material, spots: { p: Point; y?: number; turn?: number; length?: number }[]): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, spots.length)
  spots.forEach(({ p, y = 0, turn = 0, length = 1 }, i) => {
    dummy.position.set(p.x, y, p.z)
    dummy.rotation.set(0, turn, 0)
    dummy.scale.set(length, 1, 1)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  })
  return mesh
}

/** Grupo puesto en los ejes de un edificio: adentro, x es `u` y z es `v`. */
export function framed({ origin, angle }: Frame): Group {
  const group = new Group()
  group.position.set(origin.x, 0, origin.z)
  group.rotation.y = -angle
  return group
}

/** Caja dada por sus límites en cada eje. */
export function block(material: Material, x: [number, number], y: [number, number], z: [number, number]): Mesh {
  const mesh = new Mesh(new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]), material)
  mesh.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2)
  return mesh
}

/** Caja delgada entre dos puntos cualesquiera: barandas, diagonales, tirantes. */
export function bar(material: Material, a: [number, number, number], b: [number, number, number], thick = 0.05, wide = thick): Mesh {
  const mesh = new Mesh(new BoxGeometry(wide, thick, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), material)
  mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  mesh.lookAt(...b)
  return mesh
}

/** Funde en una sola malla todo lo quieto que comparte material: miles de barras pasan a pocas órdenes de dibujo. */
export function fuse(source: Group): Group {
  source.updateMatrixWorld(true)
  const byMaterial = new Map<Material, BufferGeometry[]>()
  const result = new Group()
  const instanced: InstancedMesh[] = []
  source.traverse((o) => {
    if (o instanceof InstancedMesh) { instanced.push(o); return }
    if (!(o instanceof Mesh)) return
    const geometry = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()) as BufferGeometry
    for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geometry.deleteAttribute(name)
    const material = o.material as Material
    byMaterial.set(material, [...(byMaterial.get(material) ?? []), geometry.applyMatrix4(o.matrixWorld)])
  })
  for (const [material, parts] of byMaterial) result.add(new Mesh(mergeGeometries(parts), material))
  for (const mesh of instanced) {
    mesh.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
    result.add(mesh)
  }
  return result
}
