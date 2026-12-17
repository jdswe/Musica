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
