# El arnés

Un arnés es todo lo que rodea al modelo y le permite trabajar sin que uno repita las instrucciones: las reglas escritas, las herramientas y la forma de comprobar.

## Qué se usó

| Pieza | Detalle |
| --- | --- |
| Agente | Claude Code 2.1.358, en la terminal, sobre Linux |
| Modelo | Claude Opus 5.6, esfuerzo alto, para la maqueta y el video. Este README y las guías los escribió después Claude Sonnet 5.6 |
| Permisos | Modo automático |
| Paneles | herdr: una sesión para la maqueta y otra para el video |
| Subagentes | Ninguno en la maqueta; uno en el video, para leer las reglas de etiquetas de IA |

## `CLAUDE.md`

Es el archivo que Claude Code lee al empezar. El de este proyecto está [aquí](../CLAUDE.md) y es corto: la arquitectura, las reglas de honestidad de los datos, qué verificar después de cada cambio y las trampas ya conocidas. No lo escribí yo a mano; Claude lo creó con la primera versión y lo fue ampliando cuando algo fallaba.

Dos reglas valen para cualquier proyecto parecido: “nada inventado se presenta como real” y “si cambias una medida, actualiza `docs/fuentes.md`”.

La arquitectura ayuda tanto como las reglas. `src/campus/` tiene datos y lógica, sin Three.js ni DOM, así que se prueba sin abrir un navegador. `src/render/` solo dibuja y `src/ui/` recibe entradas y habla.

## Cómo comprueba Claude su propio trabajo

1. `npm run check`: tipos, áreas contra las fuentes, colisiones y textos de orientación (Vitest).
2. `npm run capturar`: un script con Playwright que fotografía la sede desde puntos fijos. Claude abre esas imágenes y las mira, también para comparar con una foto o una toma de dron desde la misma cámara. Sin esto programa a ciegas.
3. `npm run test:e2e`: la maqueta se usa en Chrome antes de cada commit.

## Skills

Una skill es un paquete de instrucciones que el agente carga cuando la tarea lo pide. Las que tengo son más, pero en las sesiones de la maqueta se cargaron tres:

| Skill | Para qué |
| --- | --- |
| `blender` | Referencia de la API de Python de Blender (licencia Apache 2.0). Se usó sobre todo en el juego de ensayo |
| `clean-architecture-and-code-hygiene` | Skill propia: capas y limpieza de código |
| `frontend-con-caracter` | Skill propia: pide escribir un `DESIGN.md` y evitar la interfaz genérica |

Para el video no se instaló ninguna. Se revisó la skill de Remotion y se descartó porque su repositorio no declaraba licencia y no servía para mezclar cuatro escenas WebGL a la vez.

## MCP y plugins

MCP es el protocolo que conecta al agente con herramientas externas. Aquí casi no hizo falta. Las sesiones usaron las herramientas de **memoria** de Claude Code, para recordar decisiones entre sesiones. Tenía instalados los plugins de Playwright y SonarQube, pero estas sesiones no los llamaron: las capturas y las pruebas van con la librería de Playwright dentro del repositorio, que cualquiera puede correr.

El resto fueron las herramientas de base: terminal, lectura y edición de archivos, búsqueda web.

## Memoria y contexto

Las sesiones largas llenan el contexto y Claude Code las resume para continuar. Lo que de verdad no se puede perder conviene tenerlo en archivos: `CLAUDE.md`, `fuentes.md`, las pruebas y los commits.

## Para montar el tuyo

1. Una carpeta con git propio.
2. Un `CLAUDE.md` con arquitectura, reglas y verificación.
3. Un archivo de fuentes: medido o supuesto.
4. Un comando de pruebas y otro de capturas.
5. Una carpeta fuera de git para tus fotos, sobre todo si sale gente.
