import { ExtrudeGeometry, Group, Mesh, MeshStandardNodeMaterial, Shape, type Material } from 'three/webgpu'
import { mix, mx_noise_float, mx_worley_noise_float, positionWorld, smoothstep, vec3 } from 'three/tsl'
import { STATUE } from '../campus/entrance.ts'
import { createRng } from '../campus/rng.ts'
import type { Materials } from './materials.ts'
import { limb, skin } from './organic.ts'
import { block } from './pieces.ts'

/** Estatura con la que se escribieron los cuerpos, en metros. */
const HUMAN = 1.78

/** De pie, brazo derecho en alto y la mirada baja; con la otra mano sostiene a quien está en el suelo. Mira a +Z. */
const STANDING = [
  limb([-0.07, 1, 0], [-0.09, 1.33, -0.01], 0.115, 0.13), limb([0.07, 1, 0], [0.09, 1.33, -0.01], 0.115, 0.13),
  limb([-0.17, 1.43, 0], [0.17, 1.41, 0], 0.075), limb([0, 1.42, 0], [0.01, 1.55, 0.02], 0.055, 0.05),
  limb([-0.09, 0.95, 0], [-0.13, 0.52, 0.05], 0.092, 0.06), limb([-0.13, 0.52, 0.04], [-0.14, 0.1, -0.02], 0.062, 0.038), limb([-0.14, 0.05, -0.04], [-0.15, 0.035, 0.15], 0.042, 0.032),
  limb([0.09, 0.95, 0], [0.12, 0.52, 0.01], 0.092, 0.06), limb([0.12, 0.52, 0], [0.13, 0.1, -0.08], 0.062, 0.038), limb([0.13, 0.05, -0.1], [0.15, 0.035, 0.09], 0.042, 0.032),
  limb([-0.19, 1.43, 0], [-0.27, 1.72, 0.03], 0.062, 0.046), limb([-0.27, 1.72, 0.03], [-0.23, 1.98, 0.05], 0.046, 0.032),
  limb([0.2, 1.41, 0], [0.29, 1.14, 0.05], 0.062, 0.046), limb([0.29, 1.14, 0.05], [0.16, 0.93, 0.2], 0.046, 0.032),
]
const STANDING_SKIN = [
  limb([0.02, 1.66, 0.035], [0.02, 1.71, 0.05], 0.085, 0.095), limb([0.02, 1.6, 0.095], [0.02, 1.63, 0.105], 0.04, 0.045), limb([0.02, 1.665, 0.148], [0.02, 1.7, 0.138], 0.014, 0.01), limb([-0.03, 1.735, 0.125], [0.07, 1.735, 0.125], 0.02),
  limb([-0.075, 1.67, 0.03], [-0.075, 1.7, 0.03], 0.024), limb([0.115, 1.67, 0.03], [0.115, 1.7, 0.03], 0.024),
  limb([-0.23, 1.99, 0.05], [-0.22, 2.08, 0.06], 0.036, 0.03), limb([-0.24, 2.08, 0.06], [-0.27, 2.17, 0.06], 0.013), limb([-0.22, 2.08, 0.06], [-0.22, 2.19, 0.06], 0.013), limb([-0.2, 2.07, 0.06], [-0.17, 2.16, 0.07], 0.013),
  limb([0.15, 0.92, 0.21], [0.11, 0.84, 0.25], 0.036, 0.03),
]
/** Caído a sus pies: rodillas dobladas, cabeza contra el pedestal y un brazo tendido hacia la mano del otro. */
const FALLEN = [
  limb([-0.3, 0.24, 0.32], [-0.08, 0.34, 0.33], 0.135, 0.13), limb([-0.08, 0.34, 0.33], [0.16, 0.25, 0.35], 0.13, 0.12),
  limb([-0.33, 0.2, 0.36], [0, 0.1, 0.5], 0.1, 0.066), limb([0, 0.09, 0.5], [-0.38, 0.065, 0.52], 0.062, 0.038), limb([-0.38, 0.05, 0.52], [-0.5, 0.05, 0.5], 0.04, 0.03),
  limb([-0.33, 0.17, 0.24], [0.02, 0.09, 0.26], 0.095, 0.064), limb([0.12, 0.33, 0.34], [0.05, 0.58, 0.28], 0.06, 0.046), limb([0.05, 0.58, 0.28], [0.1, 0.8, 0.25], 0.046, 0.032),
  limb([0.22, 0.2, 0.42], [0.42, 0.09, 0.45], 0.058, 0.044), limb([0.42, 0.08, 0.45], [0.56, 0.045, 0.38], 0.042, 0.03), limb([0.18, 0.22, 0.35], [0.3, 0.17, 0.34], 0.055, 0.05),
]
const FALLEN_SKIN = [limb([0.35, 0.13, 0.33], [0.4, 0.11, 0.34], 0.09, 0.085), limb([0.57, 0.045, 0.37], [0.65, 0.035, 0.34], 0.032, 0.022), limb([0.1, 0.8, 0.25], [0.11, 0.86, 0.25], 0.034, 0.03)]

/** Lámina entre dos puntos, más ancha en la punta y cortada en diagonal. */
function plate(material: Material, from: [number, number], to: [number, number], width: number, z: number, cut: number): Mesh {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const outline = new Shape()
  outline.moveTo(0, -width * 0.32)
  outline.lineTo(length - cut * width, -width / 2)
  outline.lineTo(length, width / 2)
  outline.lineTo(0, width * 0.32)
  const mesh = new Mesh(new ExtrudeGeometry(outline, { depth: 0.05, bevelEnabled: false }), material)
  mesh.position.set(from[0], from[1], z)
  mesh.rotation.set(0, 0, Math.atan2(to[1] - from[1], to[0] - from[0]))
  return mesh
}

/** Ala de láminas: las bajas cuelgan junto al pedestal, las altas se abren como una mano. */
function wing(rust: Material): Group {
  const group = new Group()
  const rng = createRng(17)
  const { base, tip } = STATUE
  const count = 13
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    const to: [number, number] = [-2.25 + t * 1.2 + (rng() - 0.5) * 0.12, base * -0.72 + t * (base * 0.72 + 3.75)]
    group.add(plate(rust, [0.45 - t * 0.2, 0.1 + t * 3.5], to, 0.62 - t * 0.14, -0.62 - (i % 3) * 0.09, 0.35))
  }
  for (const [i, [x, y]] of ([[-1, 0.9], [-0.68, 0.98], [-0.36, 0.86], [-0.08, 0.93], [0.2, 0.84], [0.5, 0.91], [0.82, 1]] as const).entries()) {
    group.add(plate(rust, [-0.12 + i * 0.07, 2.3], [x, tip * y], 0.4, -0.66 - (i % 2) * 0.13, i % 2 ? 0.9 : -0.7))
  }
  return group
}

function pedestal(materials: Materials, rust: Material): Group {
  const { side, base } = STATUE
  const h = side / 2
  const metal = new MeshStandardNodeMaterial({ color: 0x8b908c, roughness: 0.5, metalness: 0.35 })
  const group = new Group()
  group.add(block(metal, [-h, h], [0, base - 0.16], [-h, h]), block(rust, [-h - 0.09, h + 0.09], [base - 0.16, base], [-h - 0.09, h + 0.09]))
  // Al frente: a un lado la inscripción, al otro un paño oscuro de borde curvo. El texto real no se reproduce.
  const dark = new Shape()
  dark.moveTo(h - 0.12, 0)
  dark.lineTo(-0.35, 0)
  dark.quadraticCurveTo(-0.02, base * 0.55, -0.42, base - 0.34)
  dark.lineTo(h - 0.12, base - 0.34)
  const panel = new Mesh(new ExtrudeGeometry(dark, { depth: 0.03, bevelEnabled: false }), materials.dark)
  panel.position.z = h
  group.add(panel)
  const rng = createRng(3)
  const ink = new MeshStandardNodeMaterial({ color: 0x4d5250, roughness: 0.6 })
  for (let line = 0; line < 30; line++) {
    const width = 0.16 + rng() * 0.2
    group.add(block(ink, [-0.74 - width / 2, -0.74 + width / 2], [3.95 - line * 0.1, 3.975 - line * 0.1], [h, h + 0.006]))
  }
  return group
}

/** La escultura de la entrada, interpretada a partir de videos. No es un calco de la obra ni reproduce su inscripción. */
export function createSculpture(materials: Materials): Group {
  const p = positionWorld
  const rust = new MeshStandardNodeMaterial({ roughness: 0.68, metalness: 0.35 })
  rust.colorNode = mix(vec3(0.09, 0.034, 0.024), vec3(0.2, 0.08, 0.045), mx_noise_float(vec3(p.x.mul(5), p.y.mul(0.9), p.z.mul(5))).mul(0.5).add(0.5))
  // Piel de plaquitas de metal soldadas, con brillo en los bordes.
  const scales = new MeshStandardNodeMaterial({ roughness: 0.42, metalness: 0.65 })
  scales.colorNode = mix(vec3(0.085, 0.072, 0.062), vec3(0.045, 0.037, 0.032), smoothstep(0.3, 0.8, mx_worley_noise_float(p.mul(22)))).add(mx_noise_float(p.mul(2.2)).mul(0.03))
  const bare = new MeshStandardNodeMaterial({ color: 0x9da09d, roughness: 0.45, metalness: 0.55 })

  const group = new Group()
  group.position.set(STATUE.center.x, 0, STATUE.center.z)
  const figures = new Group()
  figures.position.set(0.28, STATUE.base, -0.42)
  figures.scale.setScalar(STATUE.figure / HUMAN)
  figures.add(new Mesh(skin(STANDING, 0.026), scales), new Mesh(skin(STANDING_SKIN, 0.017, 0.03), bare), new Mesh(skin(FALLEN, 0.026), scales), new Mesh(skin(FALLEN_SKIN, 0.02, 0.03), bare))
  const feathers = wing(rust)
  feathers.position.y = STATUE.base
  feathers.position.z = -0.45
  group.add(pedestal(materials, rust), figures, feathers)
  return group
}
