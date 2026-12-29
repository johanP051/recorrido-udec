# De dónde sale cada medida

| Dato | Fuente | Confianza |
| --- | --- | --- |
| Lote, plantas de edificios, calles y vecinos | [OpenStreetMap](https://www.openstreetmap.org/way/290627388), licencia ODbL | Buena; error probable de uno o dos metros |
| Qué hay en cada bloque | [Plan de Desarrollo Físico](https://www.ucundinamarca.edu.co/documents/secretaria-general/Plan-Desarrollo-Fisico.pdf), pág. 81 | Buena; puede haber cambiado desde 2020-2023 |
| Número de pisos | Contados en fotos propias y publicadas: A y B, cuatro niveles; Administrativo, tres | Buena; la biblioteca se toma como un solo nivel |
| Corredor de columnas, remate mostaza del B y esquina gris del A | Fotos propias y publicadas | Buena; profundidad de los corredores (2,6 m en el B, 3 m en el A) supuesta |
| Altura de piso (3,1 m; 3,6 m en el Administrativo) | Supuesto en A y B. El Administrativo sale de tomas de dron: 12,2 m en total. La cámara recuperada de una foto da 12,6 m para el Bloque A, contra 12,4 m de la maqueta | **Sin medir**, pero coherente |
| Ventanas del A (sur y oriente), del B y del Administrativo (sur) | Contadas y ubicadas sobre fotogramas de dron | Media: 0,5 a 1 m. Las demás fachadas se reparten por regla |
| Letrero del Bloque A y pendón del B | Texto, sitio y tamaño: videos. Tipografía parecida, no la original; el pendón va sin escudo y ha cambiado con los años | Buena en el sitio; aproximada en la forma |
| Escultura | Sitio, pedestal (4,6 m) y alto total (cerca de 10,7 m): dron. Figuras y ala: interpretación propia | Media: 2 a 3 m. La inscripción no se reproduce |
| Plaza, reja, carpa, casetas, setos, placitas, banderas | Dron y videos a pie | Media: 2 a 3 m |
| Carros, motos, máquinas de ejercicio, canecas y bancas | Existen en los videos; cantidad, color y sitio son ilustrativos | Ejemplo |
| Demás senderos y árboles | A ojo, desde la vista aérea. Las palmas del jardín salen del plano | Aproximada |
| Laboratorio en obra: sitio y tamaño | [Localización](https://www.ucundinamarca.edu.co/documents/contratacion/invitaciones/2025/039_ANEXO-LOCALIZACION.pdf) y [descripción](https://www.ucundinamarca.edu.co/documents/contratacion/invitaciones/2025/039_ANEXO-DESCRIPCION.pdf) de la invitación 039 de 2025: 128,67 m² en un piso, a 4,75 m del Bloque A | Buena: en las fotos el cerco aguamarina está en ese sitio. El avance dibujado es ilustrativo |
| Rampa en zigzag del Bloque B | Planta: el mismo plano, superpuesto a la maqueta. Forma, sentido y tres tramos: fotos propias | Buena (1 a 2 m); pendiente de 9 % calculada, sin medir |
| Canchas, gradas, reja y caseta blanca | Vista aérea rectificada y fotos propias del sitio | Media: 2 a 3 m |
| Cafetería | Puerta marcada por el usuario sobre la maqueta: planta baja, extremo occidental, bajo la rampa. Coincide con el n.º 11 del plano de la pág. 81 | Buena; interior sin modelar |
| Biblioteca | Puerta marcada por el usuario: fachada norte del Bloque B, bajo el corredor, donde el plano de la pág. 81 también pone "Biblioteca". El anexo sur de techo curvo también lo señaló el usuario | Buena; el anexo sobresale unos 5 m al oriente en los videos, cosa que OpenStreetMap no dibuja. Alturas (3,4 a 7 m) con error de 1 m |
| Cuerpo de bloque gris del B | Foto propia: une las dos mitades por el sur, con ventanas alargadas al occidente | Buena por descarte; confirmarlo en la visita |
| Torre | Centro y arranque de la rampa: plano de localización. Alturas, corona, baranda y murales: foto propia desde la rampa en zigzag | Buena; alturas ± 0,5 m. Los murales son una evocación, no una copia |
| Pasillo de entrada, placita y jardín | Plano de localización; coincide con la vista aérea (menos de 2 m) y con una foto. El usuario señaló que faltaba | Buena. El trazo del usuario se abre unos metros hacia el Bloque A en el extremo oriental |
| Cerros del fondo | Inventados | Decorado |

## Comprobaciones
- Lote: 12 366 m² en OpenStreetMap contra 12 577 m² oficiales (pág. 82).
- Área construida: 6 045 m² contra 6 011 m² oficiales (0,6 % más). `npm run check` lo vigila, sin contar el saliente de la biblioteca que OpenStreetMap no trae.

## Videos consultados
Publicados en YouTube; se miraron para medir y comparar, y aquí no hay ningún fotograma suyo.
- [Extensión Facatativá](https://www.youtube.com/watch?v=h41iywXexT0), junio de 2025: tomas de dron, la fuente principal.
- [Video espacios, extensión Facatativá](https://www.youtube.com/watch?v=sGic22M90Ls), mayo de 2024.
- [Trailer sede Facatativá](https://www.youtube.com/watch?v=4Y_mWm90_ng), noviembre de 2022.
- [Conoce la Extensión Facatativá](https://www.youtube.com/watch?v=ueYYHydD3F4), marzo de 2022.

La posición de la cámara se recuperó por mínimos cuadrados con esquinas de edificios de OpenStreetMap.

## Contradicciones por aclarar
- En los videos hay escalones y cambios de nivel junto a la esquina nororiental del B. La maqueta sigue siendo plana.
- La pág. 79 del plan dice 20 248 m² de terreno y 10 024 m² construidos; la 82 dice 12 577 y 6 011. Aquí se usa la 82.
- La flecha de norte del plano de la pág. 81 está al revés: comparado con el mapa, la portería queda al oriente.
- OpenStreetMap trae una construcción de unos 475 m² junto a las canchas, dibujada en febrero de 2025. No es el
  laboratorio (su contratación es de septiembre de 2025) y en las fotos ese sitio es pasto: se quitó de la maqueta.
- No está claro por dónde se entra a la rampa de la torre: en el plano arranca contra el muro occidental del Bloque A.
- La base de la torre tiene una ventanilla de atención. No es la cafetería; no se sabe qué funciona ahí.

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
4. La obra del laboratorio desde dos esquinas, con el Bloque A en el cuadro.
5. La rampa en zigzag: largo de un tramo y altura que sube.
6. Puertas de biblioteca, auditorios y cafetería, y el arranque de la rampa de la torre, con algo al lado que sirva de escala.

**Para la accesibilidad**
Escalones, rampas, franjas táctiles, huecos y obstáculos del recorrido portería → biblioteca, en orden y con distancias.
