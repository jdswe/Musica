# Validación (fase 8) · 2026-12-17

## Pruebas automáticas
`node --test tests/` → 9/9 correctas (midi→Hz, escalas, acordes diatónicos, armaduras, transporte, detección de tonalidad y de acorde, detector de tono, clasificación vocal).

## Afinación medida en el navegador (detector de tono sobre la salida de audio, 48 kHz)
| Instrumento | Notas | Error |
|---|---|---|
| Piano | La4, Do4, Do3, Mi5 | ≤ 0,4 cents |
| Guitarra (antes de corregir) | Mi2…La4 | −4 a −10 cents (cada cuerda distinta → acordes desafinados) |
| Guitarra (corregida) | Mi2, La2, Re3, Sol3, Si3, Mi4, La4, Mi5 | ≤ 0,2 cents |

Causa del defecto: el algoritmo Karplus-Strong redondeaba la longitud de la cuerda a un número entero de muestras. Corrección: compensar el resto fraccional con `playbackRate`.

## Recorridos manuales
- Las 8 vistas cargan sin errores de consola.
- Teclado del PC: Z+C+B → "Do mayor"; E+Y+I → "Lam/Mi"; tecla V real → Fa3 174,6 Hz.
- Rueda, mástil y rasgueos renderizan y suenan.

## Pendiente de verificar
- Micrófono (afinador, rango, repite la nota) con voz real: requiere permiso del usuario en su navegador.
- Safari/iOS y teclados MIDI físicos.

## Iteración 2 (2026-12-17)
- **Afinador con micrófono real (Brave, localhost):** con el umbral fijo de RMS 0,01 no se detectaba nada (la voz llegaba a 0,003–0,015). Con umbral adaptativo, AGC y claridad ≥ 0,8 se detectaron 24 de 60 lecturas, con Mi4 a 0–8 cents. Se filtró el zumbido eléctrico de 60 Hz con un pasa-altos de 68 Hz y una frecuencia mínima de 72 Hz. Este filtro está pendiente de volver a probarse con el micrófono del usuario.
- **Astrolabio 3D (rueda):** carga sin errores de consola. Tocar el segmento Sol lo selecciona como "Sol mayor"; tocar el anillo interior cambia a menor (Si menor); arrastrar el disco lo gira y lo encaja. Si no hay WebGL, se usa la rueda SVG.
- **Perfil vocal:** nueva prueba unitaria `perfil vocal orientativo` (barítono, tenor, soprano ligera y detección del quiebre). `node --test tests/`: 10/10.

## Iteración 3: rediseño "Music" (2026-12-17)
- **Avisos de consola corregidos:** `THREE.Clock` obsoleto (el fondo usa ahora el tiempo de `setAnimationLoop`), `PCFSoftShadowMap` eliminado (se usa `PCFShadowMap` en el piano y el astrolabio) y "A form field element should have an id or name attribute" (todo campo creado con `h()` recibe `name`). Al recorrer las 8 vistas y todas sus pestañas: 0 errores, 0 avisos y 0 campos sin nombre.
- **Errores corregidos:**
  - Cambiar Do/C ya no salta al inicio de la página (antes `scrollY` volvía a 0; ahora 900 → 900).
  - Una vista que terminaba de cargar después de navegar a otra quedaba viva sin desmontarse.
  - Los contextos WebGL se liberan con `forceContextLoss`.
  - El fondo ya no se mueve con el ratón.
  - En móvil la página ya no se desborda: ancho 375 = 375 y las 8 secciones caben en la barra inferior.
- **Emojis:** ninguno en la interfaz. Solo quedan símbolos de notación musical (♯ ♭ ♪).
- **Revisado con capturas:** inicio, tonalidades, piano, guitarra y canto, en tema oscuro, tema claro y móvil (375 × 812).

## Iteración 4: auditoría total (2026-12-17)
Matriz de hallazgos (observado → impacto → corrección → prueba):

| # | Observado | Impacto | Corrección | Prueba |
|---|---|---|---|---|
| A1 | Al deslizar el ratón por el piano o la guitarra, el segundo deslizamiento dejaba de sonar; a veces una nota salía muy fuerte o "desafinada" | Alto: el instrumento parece roto | Cada nota del piano creaba unos 20 osciladores de hasta 10 s sin límite y saturaba la mezcla. Ahora son 2 osciladores, máximo 28 voces (la más vieja se apaga), la misma tecla se vuelve a tocar en vez de sumarse y hay un limitador final. El mini piano y el mástil reconocen deslizamientos (`glide()`), no solo clics. | Dos barridos seguidos: 8 + 8 notas en el piano y 8 en el mástil. 60 notas en 11 ms. |
| A2 | `h()` ignoraba las variables CSS (`--c`, `--off`) | Medio: teclas iluminadas en negro, el mapa del teclado sin desplazamiento y los acordes de la rueda sin color | Las claves `--*` se aplican con `setProperty` | Teclas iluminadas con el color de la nota (captura) |
| A3 | Nombres de acorde en la rueda: contraste 2,1:1 en el tema claro | WCAG 1.4.3 | Texto en tinta normal; el color de la nota queda en el borde | Barrido de contraste en ambos temas: 0 fallos |
| A4 | Saltos de encabezado h1→h3 en el inicio y en teoría | WCAG 1.3.1 | Jerarquía h1 → h2 → h3 | Barrido: 0 saltos |
| A5 | Móvil: el diccionario de acordes (382 px) y la tabla de Oído (425 px) se salían del ancho | Desplazamiento lateral en el teléfono | `min-width: 0`, teclas que se encogen y tablas con su propio desplazamiento | 8 vistas × todas las pestañas a 375 px: ancho 375 |
| A6 | Do disminuido 7: la 7ª salía como Sol♯ (6ª) en vez de La♭ | Teoría incorrecta | `spellInterval(…, { dim7: true })` y nombre "7ª disminuida" | Prueba unitaria; Si°7 = Si Re Fa La♭ |
| A7 | Teoría solo en texto y solo con piano | Se aprende peor y "uno se pierde" en guitarra | Motor de partituras con Bravura, ejemplos con partitura + piano + mástil sincronizados, 23 lecciones, lectura de notas y diccionario de acordes | 23/23 lecciones abren con su test; cursor y luces sincronizados |
| A8 | No se veía cómo se toca un ritmo | El ritmo se aprende viéndolo | Secuenciador visual con 8 ritmos y rasgueo ↓↑ | Columna, contador y flecha encendidos durante la reproducción |
| A9 | Textos largos ("Fila Z-X-C-V-B-N-M = …") y vistas sin estructura común | Difícil de leer, espacio mal usado | Leyenda de teclas visual, accesos por módulo en el inicio, misma cabecera en todas las vistas y retícula de 12 columnas | Capturas a 1280 px y 375 px |

**Pruebas ejecutadas:**
- `node --test tests/`: 16/16, incluidas 6 nuevas de notación (`parsePitch`, `spellInterval`, `guitarPositions`).
- Clic automático en 244 botones y selectores de las 8 vistas: 0 errores y 0 avisos de consola.
- Afinación medida tras reescribir el piano:

  | Nota | Medido | Error |
  |---|---|---|
  | La3 | 220,01 Hz | +0,04 cents |
  | La4 | 440,04 Hz | +0,16 cents |
  | Do4 | 261,65 Hz | +0,17 cents |
  | La2 (guitarra) | 110,00 Hz | +0,01 cents |
  | Mi4 (guitarra) | 329,62 Hz | −0,03 cents |

**Pendiente:** probar el deslizamiento con pantalla táctil real y con Safari/iOS.

