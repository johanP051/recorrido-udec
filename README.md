# Recorrido de la sede Facatativá

Una maqueta 3D a escala, caminable en el navegador, de la Universidad de Cundinamarca, sede Facatativá. La hice conversando con Claude Code, sin medidas en la mano, y este repositorio cuenta cómo: los prompts, el arnés, los errores y también el video que salió de todo eso.

Es un proyecto independiente, no oficial.

![La maqueta vista desde arriba](docs/img/maqueta.jpg)

## Los videos

[![Miniatura del video de YouTube](docs/img/miniatura.jpg)](https://github.com/johanP051/recorrido-udec/releases/download/v1.0/youtube.mp4)

- [Video largo, 7:44, horizontal](https://github.com/johanP051/recorrido-udec/releases/download/v1.0/youtube.mp4) con [subtítulos](https://github.com/johanP051/recorrido-udec/releases/download/v1.0/youtube.srt)
- [Reel, 1:16, vertical](https://github.com/johanP051/recorrido-udec/releases/download/v1.0/reel.mp4)

La voz es sintética. Los videos muestran la maqueta hasta el cuarto commit; la entrada, la escultura y los letreros llegaron después.

## Cómo está contado

| Guía | Qué encuentras |
| --- | --- |
| [Paso a paso](docs/paso-a-paso.md) | La historia completa, con cada prompt tal como lo escribí y lo que salió mal |
| [El arnés](docs/harness.md) | Modelo, `CLAUDE.md`, memoria, skills, plugins, MCP, pruebas y capturas |
| [Cómo se hizo el video](docs/video.md) | El encargo, la voz, la imagen, la música, la mezcla y la revisión |
| [De dónde sale cada medida](docs/fuentes.md) | Qué está medido y qué es supuesto |
| [Dirección visual](DESIGN.md) | Colores, tipografía y lo que no se usa |

Si solo tienes cinco minutos, el método es este: busca datos abiertos antes de dibujar, separa lo medido de lo supuesto, construye con cajas, compruébate contra un número oficial, corrige rayando capturas, mide con fotos y deja una prueba por cada error.

Para empezar con un edificio que conozcas, pega esto en Claude Code:

> Quiero una maqueta 3D de [nombre del edificio, ciudad], para recorrerla en el navegador. Antes de modelar, busca su contorno en OpenStreetMap y los documentos públicos que existan. Anota en un archivo qué está medido y qué es supuesto. Empieza con cajas a escala, muéstrame una captura y espera mis correcciones.

## Correrla

Necesitas Node y, para las pruebas de navegador, Google Chrome.

    git clone https://github.com/johanP051/recorrido-udec.git
    cd recorrido-udec
    npm install
    npm run dev -- --port 5174

Abre `http://localhost:5174`. Con las flechas caminas y giras, `E` te dice dónde estás y `M` alterna entre maqueta y recorrido.

    npm run check      # tipos, áreas, colisiones y textos de orientación
    npm run test:e2e   # recorrido en Chrome

## Lo que todavía no es

Las alturas son estimadas, no hay interiores, el terreno es plano y **no la ha probado ninguna persona ciega**. Se diseñó pensando en ellas, pero eso no la vuelve accesible hasta que la prueben. No la uses para orientarte en la sede real.

## Créditos y permisos

- Plantas, lote y vías: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- Textura de pasto: Poly Haven, CC0.
- Tipografía: Atkinson Hyperlegible Next (Braille Institute) y Cinzel, ambas SIL OFL.
- Detalle de lo usado en los videos: [video/licencias](video/licencias/LICENCIAS.md).

El repositorio no tiene una licencia de código. Puedes leerlo y aprender de él; si quieres reutilizarlo, escríbeme en un issue. No incluyo mis fotos del sitio porque sale gente reconocible.
