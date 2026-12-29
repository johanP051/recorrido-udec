"""Pone nombre a las capas de la copia v4 para poder mostrarlas por separado. Solo toca la copia."""
import sys
from pathlib import Path
d = Path(sys.argv[1]) / 'src/render'
def cambia(archivo, *pares):
    s = (d / archivo).read_text()
    for a, b in pares:
        if b in s: continue
        assert s.count(a) == 1, (archivo, a)
        s = s.replace(a, b)
    (d / archivo).write_text(s)
cambia('buildings.ts',
    ('    group.add(roofOf(volume, height, materials))', "    const techo = roofOf(volume, height, materials); techo.name = 'techo'; group.add(techo)"),
    ('  all.add(panes, frames)', "  panes.name = frames.name = 'ventana'\n  all.add(panes, frames)"))
cambia('view.ts',
    ('scene.add(ground.mesh, ...built, createPlants(), createScenery(materials), createGrass(quality.blades, ground.hardness))',
     "const capas = { suelo: ground.mesh, edificios: built[0], torre: built[1], plantas: createPlants(), escena: createScenery(materials), hierba: createGrass(quality.blades, ground.hardness) }\n    ;(window as any).__capas = capas\n    scene.add(...Object.values(capas))"))
cambia('scenery.ts', ('  group.add(...neighbours(), hills())', "  const barrio = neighbours(), cerros = hills()\n  barrio.forEach((m) => { m.name = 'vecino' }); cerros.name = 'cerros'\n  group.add(...barrio, cerros)"))
cambia('sky.ts', ('  scene.add(sky, createLights())', "  sky.name = 'cielo'\n  const luces = createLights(); luces.name = 'luces'\n  scene.add(sky, luces)"),
    ("smoothstep, vec3, vec4 } from 'three/tsl'", "smoothstep, uniform, vec3, vec4 } from 'three/tsl'\n/** 1 = bruma de día; 0 = la distancia se apaga hacia el negro. */\nexport const bruma = uniform(1)\n;(window as any).__bruma = bruma"),
    ('fog(mix(vec3(...HAZE), vec3(0.78, 0.84, 0.9), 0.4), amount.clamp(0, 0.9))', 'fog(mix(vec3(0.0033, 0.0027, 0.0021), mix(vec3(...HAZE), vec3(0.78, 0.84, 0.9), 0.4), bruma), mix(smoothstep(70, 190, range), amount.clamp(0, 0.9), bruma))'))
