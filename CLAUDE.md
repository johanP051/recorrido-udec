# Recorrido UDEC Facatativá

Maqueta exterior de la sede, a escala, para recorrer en el navegador. Three.js (`WebGPURenderer` sobre WebGL2, TSL), TypeScript y Vite.
Se diseña desde el inicio para que también la use una persona ciega: todo lo que se ve de la sede debe poder oírse o leerse.

## Arquitectura
- `src/campus/`: datos y lógica. No importa `three` ni toca el DOM. Metros; X al oriente, Z al sur; rumbo 0 = norte, crece al oriente.
- `src/render/`: dibuja los datos. Nunca mueve al `Walker`.
- `src/ui/`: entradas, avisos, voz y sonido. Todo lo que se dice pasa por `Announcer`.
- `src/campus/osm.json` lo genera `npm run datos`. No se edita a mano.
- `structures.ts`: canchas, gradas, rampa, cafetería y laboratorio. `obstacles.ts`: todo lo que detiene al `Walker`.
- `entrance.ts`: plaza, reja, escultura, setos, carros y mobiliario de la entrada. Lo que no sigue la regla general de muros va en `render/facades.ts`.
- Las fotos del usuario van en `referencias/` (fuera de git: salen personas). `capturas/vistas/` la reescribe la herramienta.
- Los edificios se arman con rectángulos en ejes propios (`Frame`: `u` y `v`), en `buildings.ts`.

## Honestidad de los datos
- `docs/fuentes.md` dice qué está medido y qué es supuesto. Si cambias una medida, actualízalo.
- Nada inventado se presenta como real: puertas sin confirmar se anuncian como tales.
- No se copian fotos, escudos ni modelos de terceros sin permiso escrito. La atribución a OpenStreetMap es obligatoria y visible.

## Verificación después de cada cambio
1. `npm run check`: tipos, áreas contra las fuentes, colisiones y textos de orientación.
2. Si cambió algo visible: `npm run dev -- --port 5174` y `npm run capturar`; mira `capturas/vistas/`.
3. `npm run test:e2e` antes de cada commit.

Las pruebas no reemplazan probarlo con personas ciegas.

## Trampas conocidas
- Un aviso nuevo borra el anterior. Al teletransportar hay que fijar también el rumbo, o "Miras al sur" tapa la descripción.
- Hojas en `DoubleSide`: usa `normalViewGeometry`, o la cara trasera sale negra.
- Muchas mallas sueltas bajan los cuadros a la mitad: lo quieto pasa por `fuse()` en `pieces.ts`.
- La sombra se dibuja una sola vez (`autoUpdate = false`). Si algo que proyecta sombra se mueve, hay que cambiarlo.
- `fuse()` conserva solo posición, normal y uv: toda geometría quieta necesita uv.
- `?webgpu` activa WebGPU; en Chrome sobre Linux dio problemas en el proyecto anterior.

## Parámetros de la URL
`?calidad=baja` · `?fijo` no baja la resolución sola · `?webgpu`
