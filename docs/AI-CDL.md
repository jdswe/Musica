# Escuela de Música 3D · Expediente AI CDL

Versión 1.0 · 2026-12-17 · Proyecto personal de aprendizaje (uso individual)

| Fase | Estado | Evidencia | Notas |
|---|---|---|---|
| 1. Requisitos y descubrimiento | Completada | §1 | Peticiones confirmadas tomadas literalmente del mensaje del usuario |
| 2. Análisis del producto | Completada (alcance personal) | §2 | Mercado, comercial y campañas: **no aplica** (ver §2.4) |
| 3. Diseño de experiencia | Completada | §3, `mockups/wireframes.svg` | Mockup de alta fidelidad = la propia interfaz construida (ver §3.4) |
| 4. Selección tecnológica | Completada | §4 | Matriz ponderada |
| 5. Diseño técnico y pruebas | Completada | §5 | Sin persistencia en servidor |
| 6. Backlog y planificación | Completada | §6 | 1 persona (IA) + revisión del usuario |
| 7. Revisión previa al código | Completada · listo para construir | §7 | Matriz de trazabilidad |
| 8. Construcción | MVP completado | `docs/VALIDACION.md` | Micrófono pendiente de prueba con voz real |
| 9. Entrega y operación | Publicado (autorizado por el usuario) | https://jdswe.github.io/Musica/ | Repo público jdswe/Musica |

---

## 1. Requisitos y descubrimiento

**Visión.** Un sitio web interactivo y en 3D, ambientado en música, que lleve a una persona desde cero hasta poder sentarse frente a un piano real o tomar su guitarra acústica sabiendo la teoría, los ritmos, las escalas y los nombres, y con un oído y una voz entrenados.

**Problema.** El usuario sabe un poco de teoría por la guitarra, pero no logra avanzar; no entiende por qué se dice que una canción es "menor", no sabe identificar tonos de oído, no tiene piano físico y no conoce el camino ordenado de aprendizaje.

**Perfil único.** Adulto hispanohablante (Colombia), principiante-intermedio en teoría, guitarra acústica propia, sin piano, aprende solo, en computador (teclado + ratón) y posiblemente celular.

**Proceso actual → deseado.** Hoy: material disperso, rueda de quintas física de referencia (imagen), sin práctica guiada. Deseado: un único lugar con ruta, práctica con sonido real, retroalimentación inmediata (micrófono, ejercicios) y progreso guardado.

### 1.1 Requisitos funcionales (confirmados = C, recomendación = R)

| ID | Requisito | Fuente | Prio | Criterio de aceptación | Verificación |
|---|---|---|---|---|---|
| RF-01 | Piano simulado funcional (88 teclas reales mapeadas, teclado del PC, ratón/táctil, pedal de sustain, octavas) | C | Alta | Al pulsar una tecla suena la nota correcta (A4 = 440 Hz) y la tecla 3D baja | Prueba unitaria midi→Hz + manual |
| RF-02 | Escena 3D ambientada en música | C | Alta | Piano 3D con materiales, luces y animación a ≥ 30 fps en portátil medio | Manual + contador fps |
| RF-03 | Selector de tonalidades tipo rueda (mejor que la referencia) con grados I–vii°, relativas, armadura | C | Alta | Al elegir tonalidad se muestran sus 7 acordes con grados correctos y suenan | Prueba unitaria de acordes diatónicos |
| RF-04 | Transportador de canciones y sugerencia de cejilla | C | Alta | "C G Am F" de Do a Re → "D A Bm G"; detectar tonalidad probable | Prueba unitaria |
| RF-05 | Explicar mayor vs menor de forma audible | C | Alta | Comparación A/B misma melodía en mayor y menor + ejercicio de oído | Manual |
| RF-06 | Curso de teoría desde cero, fácil | C | Alta | 15 lecciones con ejemplos que suenan | Revisión de contenido |
| RF-07 | Guitarra: mástil interactivo, acordes, escalas, ritmos/rasgueos, trucos | C | Alta | Diagramas correctos; rasgueos reproducibles a tempo variable | Prueba de datos + manual |
| RF-08 | Piano: escalas, acordes, nombres | C | Alta | Resaltar cualquier escala/acorde en el piano; reconocer el acorde que tocas | Prueba unitaria detección |
| RF-09 | Entrenamiento auditivo (intervalos, mayor/menor, acordes, grados, progresiones) | C | Alta | Puntaje y racha guardados | Manual |
| RF-10 | Canto: técnicas, afinador con micrófono, rango vocal, calentamientos | C | Alta | Detecta A4 cantado/silbado con error ≤ ±10 cents | Prueba con oscilador sintético |
| RF-11 | Ruta de aprendizaje con progreso | C | Alta | Checklist por niveles persistente en el navegador | Manual |
| RF-12 | Ritmo: figuras, compases, metrónomo, juego de pulso | C ("todos los ritmos") | Media | Metrónomo estable (programación anticipada de audio) | Manual |
| RF-13 | Entrada MIDI opcional (si consigue un teclado MIDI) | R | Baja | Si hay MIDI, las notas suenan | Manual |
| RF-14 | Nombres en latino (Do Re Mi) y anglosajón (C D E) | R | Alta | Conmutador global | Manual |

### 1.2 No funcionales

| ID | Requisito | Umbral propuesto (no atribuido al usuario) |
|---|---|---|
| RNF-01 Rendimiento | Primera carga | < 1,5 MB transferidos; interacción < 100 ms latencia de audio percibida |
| RNF-02 Privacidad | Micrófono | Procesado 100 % local, nunca grabado ni enviado; se pide solo al pulsar "Activar micrófono" |
| RNF-03 Accesibilidad | WCAG 2.2 AA | Contraste ≥ 4,5:1, foco visible, todo operable por teclado, `prefers-reduced-motion` |
| RNF-04 Compatibilidad | Navegadores | Chrome/Edge/Firefox actuales; Safari con limitaciones de audio |
| RNF-05 Offline | Dependencias | Sin CDN ni rastreadores: three.js alojado localmente |
| RNF-06 Mantenibilidad | Código | Módulos ES por dominio, teoría separada de la vista, pruebas de la lógica |
| RNF-07 Coste | Presupuesto | 0 COP (todo libre y local) |

**Restricciones.** Sin servidor, sin cuentas, sin datos personales. **Exclusiones.** No sustituye a un profesor ni a un foniatra; no incluye letras de canciones protegidas (solo títulos como referencia de intervalos).

**Glosario breve.** Tónica, grado, armadura, relativa, cejilla (capo), rasgueo, arpegio, intervalo, cents (centésimas de semitono).

**Viabilidad.** Técnica: Web Audio API + WebGL cubren síntesis, micrófono y 3D. Económica: coste cero. Legal: three.js MIT; contenido propio; sin datos personales → la Ley 1581 de 2012 (Colombia) no se activa porque no hay tratamiento ni almacenamiento de datos de terceros; el micrófono no se registra.

## 2. Análisis del producto

### 2.1 Actores y límites
- **Estudiante** (único actor). Sistema = página estática en su navegador. Terceros: ninguno en tiempo de ejecución. Límite de confianza: el micrófono y `localStorage` del propio navegador.

### 2.2 Casos de uso principales

| CU | Disparador | Flujo principal | Errores | Resultado |
|---|---|---|---|---|
| CU-1 Tocar piano | Tecla PC / clic / MIDI | AudioContext se activa en el primer gesto → nota suena → tecla 3D baja → se identifica el acorde | Sin WebGL → piano 2D de respaldo | Práctica libre |
| CU-2 Elegir tonalidad | Clic o arrastre en la rueda | La rueda gira, se resaltan I–vii°, se listan escala, armadura, progresiones | — | Comprende la tonalidad |
| CU-3 Transportar | Pegar acordes | Analizar → detectar tonalidad → elegir destino → resultado + cejilla | Acorde no reconocido → se marca y se conserva | Canción en su tono |
| CU-4 Ejercicio de oído | "Nueva pregunta" | Suena → responde → feedback + explicación → puntaje | — | Oído entrenado |
| CU-5 Cantar con afinador | "Activar micrófono" | Permiso → detección de tono → aguja y trazo | Permiso denegado → mensaje y alternativa | Afinación visible |
| CU-6 Ritmo de guitarra | Elegir patrón | Suena patrón sobre progresión con cursor visual | — | Domina el rasgueo |
| CU-7 Seguir la ruta | Marcar hito | Guarda progreso local | localStorage lleno/bloqueado → aviso | Motivación y orden |

### 2.3 Riesgos y amenazas

| Riesgo | Mitigación |
|---|---|
| Autoplay bloqueado | Crear/reanudar AudioContext solo tras gesto del usuario |
| Latencia de audio | `latencyHint: 'interactive'`, síntesis sin muestras pesadas |
| Lesión vocal por mala técnica | Avisos de seguridad, ejercicios suaves, recomendar profesional si hay dolor/ronquera > 2 semanas |
| XSS en transportador | El texto pegado se trata con `textContent`, nunca `innerHTML` |
| GPU débil | Calidad adaptativa (pixel ratio ≤ 2), pausa de render cuando la pestaña no está visible |

### 2.4 Estrategia de producto, mercado y sostenibilidad — **no aplica**
Proyecto personal sin comprador, sin ingresos ni lanzamiento público. No se modelan precios, embudo, campañas ni previsiones de ventas. Si en el futuro se quisiera publicar (código abierto o producto), habrá que reabrir esta fase. **Presupuesto:** three.js (MIT, 0 COP), Web Audio/WebGL (navegador, 0 COP), alojamiento local con `python3 -m http.server` (0 COP). Opcional futuro: GitHub Pages (gratis para repos públicos; verificar condiciones vigentes antes de decidir).

### 2.5 MVP y versiones
- **MVP (esta entrega):** RF-01 a RF-14.
- **Posterior:** lectura de partituras ampliada, grabación de la propia voz (solo local, con consentimiento), modo PWA instalable, más canciones-ejercicio.

## 3. Diseño de experiencia

### 3.1 Dirección visual
"Sala de conciertos nocturna": fondo azul noche casi negro, luces cálidas de escenario (ámbar) y el **arcoíris de 12 colores de la rueda** como sistema de color de notas: cada nota tiene el mismo color en la rueda, el piano, el mástil y el afinador. Esto crea una sola lengua visual entre instrumentos (mejora sobre la rueda de referencia, que solo usa color decorativo).

Convenciones: objetivos táctiles ≥ 44 px (Apple HIG) / 48 dp (Material); foco visible; navegación superior persistente con 8 secciones (las guías sugieren ≤ 7–8 destinos de primer nivel). Referencias tomadas de conocimiento previo de las guías; no se navegó a las guías en esta sesión.

### 3.2 Arquitectura de información
```
Inicio / Ruta ─┬─ Teoría (15 lecciones + glosario)
               ├─ Rueda (selector de tonalidad · progresiones · transportador · ¿mayor o menor?)
               ├─ Piano 3D (tocar · escalas · acordes · detector de acordes)
               ├─ Guitarra (mástil · acordes · escalas · rasgueos · trucos)
               ├─ Ritmo (figuras · metrónomo · juego de pulso)
               ├─ Oído (6 ejercicios con puntaje)
               └─ Canto (afinador · rango · calentamientos · técnica)
```

### 3.3 Estados por pantalla
Cada vista contempla: cargando (escena 3D), vacío (transportador sin texto), error (sin micrófono, sin WebGL, sin MIDI), éxito (ejercicio correcto), reducción de movimiento, móvil (navegación desplazable, piano con menos octavas visibles).

### 3.4 Mockups
- `docs/mockups/wireframes.svg`: wireframes de las 8 vistas con jerarquía y estados.
- Alta fidelidad: la propia interfaz implementada sirve de mockup navegable; capturas de verificación en §8.

## 4. Selección tecnológica

| Criterio (peso) | Vanilla JS + three.js | React + React-Three-Fiber | Babylon.js |
|---|---|---|---|
| Sin compilación, funciona offline (25) | 5 | 2 | 4 |
| Rendimiento/latencia (20) | 5 | 4 | 4 |
| Mantenibilidad por el usuario (20) | 4 | 4 | 3 |
| Tamaño de descarga (15) | 4 | 2 | 2 |
| Ecosistema 3D (20) | 5 | 5 | 5 |
| **Total ponderado (/5)** | **4,65** | 3,40 | 3,65 |

**Decisión (ADR-1):** HTML + CSS + módulos ES nativos, three.js 0.187.0 alojado en `vendor/`, Web Audio API para todo el sonido (síntesis aditiva para piano, Karplus-Strong para guitarra), autocorrelación normalizada para detectar tono. *Revisar si* el proyecto crece a > 15 módulos de vista o necesita servidor.

## 5. Diseño técnico

### 5.1 Componentes (C4 nivel 3)
```
index.html
 ├─ js/main.js            enrutador por hash, preferencias, arranque perezoso de vistas
 ├─ js/core/theory.js     dominio puro: notas, escalas, acordes, tonalidades, transporte, detección
 ├─ js/core/audio.js      motor: contexto, reverberación, piano, guitarra, clic, programador
 ├─ js/core/pitch.js      detección de tono desde micrófono
 ├─ js/core/store.js      progreso y preferencias en localStorage (con try/catch)
 ├─ js/core/ui.js         utilidades DOM seguras (h(), toast)
 └─ js/views/*.js         una vista por sección; dependen de core, nunca entre sí
```
Dependencias: vistas → core; core no conoce el DOM salvo ui.js. Ningún módulo usa `innerHTML` con datos del usuario.

### 5.2 Algoritmos
- **midi→Hz:** `440·2^((m−69)/12)`.
- **Acordes diatónicos:** para cada grado g, apilar terceras dentro de la escala: notas `[g, g+2, g+4] mod 7`; calidad según semitonos (4,7 mayor; 3,7 menor; 3,6 disminuido).
- **Detección de tonalidad:** para las 24 tonalidades, puntaje = Σ acordes que pertenecen (+2 si coincide calidad, +1 si solo la raíz) + 2 si el primer o último acorde es la tónica. O(24·n).
- **Detección de acorde:** clases de altura únicas → para cada raíz candidata y cada plantilla, coincidencia exacta; preferir la nota más grave como raíz.
- **Tono (pitch):** autocorrelación normalizada sobre 2048 muestras, umbral RMS 0,01, interpolación parabólica. O(N²) acotado a lags 40–1000 Hz.
- **Programador de audio:** `setInterval` 25 ms, ventana 120 ms (patrón "A Tale of Two Clocks").
- **Karplus-Strong:** buffer de ruido de longitud `sr/f`, promedio con decaimiento 0,996, prerenderizado y cacheado por nota.

### 5.3 Persistencia
`localStorage` clave `musica3d:v1` → `{prefs:{naming}, roadmap:{id:bool}, ear:{id:{ok,total,streak}}, vocalRange:{low,high}}`. Sin datos personales. Migración: si la versión cambia, se conserva lo compatible.

### 5.4 Estrategia de pruebas
- Unitarias (Node, `tests/theory.test.mjs`): midi→Hz, escalas, acordes diatónicos de Do y La menor, transporte, detección de tonalidad y de acorde, detector de tono con seno sintético.
- Manual E2E (navegador): cada vista carga sin errores de consola; tocar teclas; rueda; micrófono denegado.
- Accesibilidad: navegación por teclado, foco, contraste.

## 6. Backlog y planificación

Escala Fibonacci; referencia: "RF-04 transportador" = 5 puntos.

| ID | Historia (Como estudiante quiero… para…) | Pts | Sprint |
|---|---|---|---|
| H-01 | …una base sonora sin latencia para oír cada ejercicio | 5 | S1 |
| H-02 | …teoría pura y probada para que todo lo que veo sea correcto | 8 | S1 |
| H-03 | …tocar un piano 3D con mi teclado para practicar sin piano | 13 | S1 |
| H-04 | …girar una rueda de tonalidades para ver los acordes de cada tono | 8 | S1 |
| H-05 | …transportar canciones y saber la cejilla | 5 | S1 |
| H-06 | …un mástil, acordes y rasgueos para mi guitarra acústica | 13 | S2 |
| H-07 | …ejercicios de oído con puntaje | 8 | S2 |
| H-08 | …un afinador de voz, rango y calentamientos | 8 | S2 |
| H-09 | …un metrónomo y lecciones de ritmo | 5 | S2 |
| H-10 | …15 lecciones de teoría fáciles con sonido | 8 | S2 |
| H-11 | …una ruta por niveles con progreso | 3 | S2 |

Total: 11 historias, 84 puntos, 2 sprints (en esta sesión de construcción asistida). Hecho = funciona en navegador sin errores de consola + lógica con prueba + contenido revisado.

## 7. Revisión previa al código · Trazabilidad

| Requisito | CU | Vista | Componente | Historia | Prueba |
|---|---|---|---|---|---|
| RF-01, RF-02, RF-13 | CU-1 | Piano 3D | views/piano, audio | H-01, H-03 | midi→Hz, manual |
| RF-03 | CU-2 | Rueda | views/wheel, theory | H-04 | acordes diatónicos |
| RF-04 | CU-3 | Rueda | theory.transpose/detectKey | H-05 | transporte, tonalidad |
| RF-05 | CU-4 | Rueda, Oído, Teoría | views/ear | H-07, H-10 | manual |
| RF-06, RF-14 | — | Teoría | views/theory | H-10 | revisión |
| RF-07 | CU-6 | Guitarra | views/guitar, audio.guitar | H-06 | datos de acordes |
| RF-08 | CU-1 | Piano 3D | theory.detectChord | H-03 | detección acorde |
| RF-09 | CU-4 | Oído | views/ear, store | H-07 | manual |
| RF-10 | CU-5 | Canto | pitch, views/voice | H-08 | seno sintético |
| RF-11 | CU-7 | Ruta | views/home, store | H-11 | manual |
| RF-12 | CU-6 | Ritmo | views/rhythm, audio.scheduler | H-09 | manual |

Sin contradicciones críticas. **Listo para construir:** el encargo autoriza implementar y no hay bloqueos.

## 8. Construcción y validación
Ver `docs/VALIDACION.md` (resultados reales de pruebas y revisión en navegador).

## 9. Entrega y operación
- Ejecutar: `python3 -m http.server 8080` en la carpeta y abrir `http://localhost:8080`.
- Actualizaciones: editar archivos; no hay datos que migrar salvo `localStorage`.
- Retiro: borrar la carpeta; para borrar el progreso, botón "Reiniciar progreso" en Ruta.
- Publicación: GitHub Pages desde la rama `main` (raíz), autorizada por el usuario el 2026-12-17. Actualizar = `git push`.

## Licencias de terceros
| Recurso | Versión | Licencia | Uso |
|---|---|---|---|
| three.js | 0.187.0 | MIT (`vendor/three/LICENSE`) | Escena 3D |
| RoomEnvironment (three/examples) | 0.187.0 | MIT | Reflejos del piano |
Todo el contenido didáctico, colores, sonidos e interfaz son originales. La rueda se inspira en el concepto público del círculo de quintas, no copia la marca ni el diseño del producto de referencia.
