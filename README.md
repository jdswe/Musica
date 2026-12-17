# Music

Aprende música desde cero: **piano 3D de 88 teclas**, **guitarra acústica**, **canto**, **oído** y **teoría**, todo con sonido real e interactivo en el navegador.

**Abrir en línea:** https://jdswe.github.io/Musica/

## Qué incluye
- **Piano 3D**: tócalo con el teclado del PC (portátil o externo), ratón, pantalla táctil o un teclado MIDI. Pedal de sustain, 88 teclas, detector de acordes y resaltado de escalas/acordes.
- **Tonalidades**: astrolabio 3D del círculo de quintas que gira, con grados I–vii°, armaduras, relativas, progresiones famosas que suenan, explicación de mayor vs menor y **transportador de canciones** con sugerencia de cejilla.
- **Guitarra**: mástil interactivo, 33 acordes con diagrama, generador de acordes con cejilla, 16 rasgueos (pop, balada, cumbia, vals, 6/8, reggae, arpegios, travis…) con metrónomo, afinador y trucos.
- **Ritmo**: secuenciador visual (bombo, caja, platillo, clave y rasgueo ↓↑ de guitarra) con 8 ritmos: pop, balada, dembow, cumbia, reggae, bossa nova, vals y 6/8. La casilla que suena se ilumina y el contador dice "1 e y a". Además metrónomo, figuras y juego de pulso.
- **Oído**: 6 ejercicios con puntaje (mayor/menor, intervalos, acordes, grados, progresiones, notas).
- **Canto**: afinador con trazo de la voz, "repite la nota", perfil vocal orientativo (tipo y subtipo: ligero, lírico, spinto, dramático…), calentamientos y técnica.
- **Teoría**: curso de 23 lecciones en 3 niveles (fundamentos, lectura y armonía), cada una con partitura real, piano y mástil de guitarra que se iluminan a la vez que suena, y un test. Lectura de notas en clave de Sol y de Fa, diccionario de acordes con 12 raíces (partitura bien deletreada, piano y diagrama de guitarra) y glosario. **Ruta** de aprendizaje con progreso guardado.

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

## Diseño
- Tipografía única: **Bricolage Grotesque** (variable, OFL), incluida en `vendor/fonts/`.
- Apariencia **Sistema / Claro / Oscuro** (arriba a la derecha). Se guarda solo en este dispositivo.
- Superficies planas, sin degradados ni emojis: iconos SVG propios en `js/core/icons.js`. El único color vivo es el de las 12 notas, igual en todos los instrumentos.
- Fondo 3D: un lecho de cuerdas que vibra con el color de cada nota que suena. Queda quieto cuando no suena nada y respeta "reducir movimiento".

## Detalles técnicos
- HTML + CSS + módulos ES, sin compilación. three.js 0.187 (MIT) incluido en `vendor/`.
- Todo el sonido se sintetiza con Web Audio (sin descargas): piano con una onda periódica precalculada (2 osciladores por nota, máximo 28 voces y limitador final), guitarra por Karplus-Strong con afinación corregida y batería sintetizada. Afinación estándar **La4 = 440 Hz** (ISO 16), verificada con un detector de tono: error ≤ 0,2 cents.
- Partituras en SVG con la fuente musical **Bravura** (SMuFL): claves, armaduras, figuras, puntillos, ligaduras, dinámicas y cursor de reproducción.
- Privacidad: sin servidor, sin rastreadores, sin cuentas. El micrófono se analiza en el navegador y nunca se graba ni se envía. El progreso se guarda en `localStorage`.
- Pruebas: `node --test tests/`
- Documentación del proyecto (AI CDL): [`docs/AI-CDL.md`](docs/AI-CDL.md)

## Licencia
Código y contenido: MIT. three.js: MIT (ver `vendor/three/LICENSE`). Bricolage Grotesque: SIL OFL 1.1 (ver `vendor/fonts/BricolageGrotesque-OFL.txt`). Bravura (Steinberg Media Technologies, paquete npm `@vexflow-fonts/bravura` 1.0.2): SIL OFL 1.1 (ver `vendor/fonts/Bravura-OFL.txt`).
