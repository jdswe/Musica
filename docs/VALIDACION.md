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
