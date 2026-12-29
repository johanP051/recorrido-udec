# De dónde sale cada medida

| Dato | Fuente | Confianza |
| --- | --- | --- |
| Lote, plantas de edificios, calles y vecinos | [OpenStreetMap](https://www.openstreetmap.org/way/290627388), licencia ODbL | Buena; error probable de uno o dos metros |
| Qué hay en cada bloque | [Plan de Desarrollo Físico](https://www.ucundinamarca.edu.co/documents/secretaria-general/Plan-Desarrollo-Fisico.pdf), pág. 81 | Buena; puede haber cambiado desde 2020-2023 |
| Número de pisos | Contados en fotos y vista aérea publicadas | Media |
| Altura de piso (3,1 m) y de la torre | Supuesto | **Sin medir** |
| Ventanas, puertas, cubiertas | Interpretadas de fotos | Aproximada: ni cantidad ni posición exactas |
| Senderos, casetas, escultura, árboles, bancas | A ojo, desde la vista aérea | Aproximada |
| Cerros del fondo | Inventados | Decorado |

## Comprobaciones
- Lote: 12 366 m² en OpenStreetMap contra 12 577 m² oficiales (pág. 82).
- Área construida: plantas por pisos da cerca de los 6 011 m² oficiales. `npm run check` lo vigila.

## Contradicciones por aclarar
- La pág. 79 del plan dice 20 248 m² de terreno y 10 024 m² construidos; la 82 dice 12 577 y 6 011. Aquí se usa la 82.
- La flecha de norte del plano de la pág. 81 está al revés: comparado con el mapa, la portería queda al oriente.
- OpenStreetMap trae una construcción de unos 475 m² junto a las canchas que no aparece en el plano ni en la vista
  aérea de la tesis de 2026. En la maqueta es solo un contorno punteado en el piso.

## Modelo fotogramétrico previo
Existe un [trabajo de grado de 2026](https://repositorio.ucundinamarca.edu.co/handle/20.500.12558/7220) con un modelo hecho con
dron. Su licencia es CC BY-NC-ND: usar el modelo exige permiso escrito de sus autores. Aquí no hay ningún archivo suyo.

# Lista para la visita (unos 40 minutos, celular y cinta métrica)

**Medidas**
1. Altura de un piso en el Bloque A, el B y el Administrativo: por la escalera, contar escalones y medir uno.
2. Una ventana de cada bloque: ancho, alto y altura desde el piso.
3. Un ladrillo con su pega.
4. Ancho del sendero principal y diámetro de la plazoleta de entrada.
5. Diámetro de la torre (o su contorno con la cinta) y ancho de la rampa.

**Fotos** (horizontales, desde lejos, sin gente reconocible)
1. Cada fachada completa de los tres bloques, de frente, y cada esquina.
2. La torre por cuatro lados.
3. Las tres porterías y la escultura.
4. El costado sur del Bloque B y el terreno junto a las canchas: ¿hay una construcción nueva?
5. Puertas de biblioteca, auditorios y cafetería, con algo al lado que sirva de escala.

**Para la accesibilidad**
Escalones, rampas, franjas táctiles, huecos y obstáculos del recorrido portería → biblioteca, en orden y con distancias.
