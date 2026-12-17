# 🎵 Escuela de Música 3D

Aprende música desde cero: **piano 3D de 88 teclas**, **guitarra acústica**, **canto**, **oído** y **teoría**, todo con sonido real e interactivo en el navegador.

**Abrir en línea:** https://jdswe.github.io/Musica/

## Qué incluye
- **Piano 3D**: tócalo con el teclado del PC (portátil o externo), ratón, pantalla táctil o un teclado MIDI. Pedal de sustain, 88 teclas, detector de acordes y resaltado de escalas/acordes.
- **Rueda de tonalidades**: círculo de quintas que gira, con grados I–vii°, armaduras, relativas, progresiones famosas que suenan, explicación de mayor vs menor y **transportador de canciones** con sugerencia de cejilla.
- **Guitarra**: mástil interactivo, 33 acordes con diagrama, generador de acordes con cejilla, 16 rasgueos (pop, balada, cumbia, vals, 6/8, reggae, arpegios, travis…) con metrónomo, afinador y trucos.
- **Ritmo**: metrónomo preciso, figuras, compases y juego de pulso.
- **Oído**: 6 ejercicios con puntaje (mayor/menor, intervalos, acordes, grados, progresiones, notas).
- **Canto**: afinador con trazo de la voz, "repite la nota", medidor de rango vocal, calentamientos y técnica.
- **Teoría**: 15 lecciones con sonido + glosario. **Ruta** de aprendizaje con progreso guardado.

## Teclado del PC → piano
| Fila | Teclas | Notas |
|---|---|---|
| Inferior | Z X C V B N M , . - | Do Re Mi Fa Sol La Si Do Re Mi (octava base) |
| Media | S D · G H J · L Ñ | teclas negras de la octava base |
| Superior | Q W E R T Y U I O P | octava siguiente |
| Números | 2 3 · 5 6 7 · 9 0 | negras de la octava siguiente |

`←` `→` cambian de octava · `Espacio` = pedal.

## Ejecutar en local
```bash
python3 -m http.server 8080
```
Abre http://localhost:8080

## Detalles técnicos
- HTML + CSS + módulos ES, sin compilación. three.js 0.187 (MIT) incluido en `vendor/`.
- Todo el sonido se sintetiza con Web Audio (sin descargas): piano por síntesis aditiva, guitarra por Karplus-Strong con afinación corregida. Afinación estándar **La4 = 440 Hz** (ISO 16), verificada con un detector de tono: error ≤ 0,4 cents.
- Privacidad: sin servidor, sin rastreadores, sin cuentas. El micrófono se analiza en el navegador y nunca se graba ni se envía. El progreso se guarda en `localStorage`.
- Pruebas: `node --test tests/`
- Documentación del proyecto (AI CDL): [`docs/AI-CDL.md`](docs/AI-CDL.md)

## Licencia
Código y contenido: MIT. three.js: MIT (ver `vendor/three/LICENSE`).
