// Canto: afinador con trazo, rango vocal, "repite la nota", calentamientos y técnica.
import { h, nn, tabs, toast } from '../core/ui.js';
import * as T from '../core/theory.js';
import { audio, piano, melody, now, tone, at } from '../core/audio.js';
import { get, update } from '../core/store.js';
import { tunerWidget } from './tuner.js';

export function mount(root) {
  root.append(h('h1', 'Canto'), h('p.lead', 'Cantar afinado es escuchar + ajustar. Aquí ves tu voz en tiempo real, descubres tu rango, calientas como los profesionales y aprendes la técnica paso a paso.'),
    h('div.tip.warn', '🩺 Canta sin dolor. Si sientes ardor, carraspeo constante o ronquera más de 2 semanas, descansa la voz y consulta a un otorrinolaringólogo o fonoaudiólogo. Bebe agua y no grites para "alcanzar" notas.'));
  const body = h('div');
  let un = null;
  const sections = [
    { label: '🎤 Afinador de voz', render: tunerSection },
    { label: '🎯 Repite la nota', render: matchSection },
    { label: '📏 Mi rango vocal', render: rangeSection },
    { label: '🔥 Calentamientos', render: warmupSection },
    { label: '📚 Técnica', render: techniqueSection },
  ];
  const tb = tabs(sections, (it) => { un?.(); un = null; body.replaceChildren(it.render((f) => { un = f; })); });
  root.append(tb.el, body);
  body.append(sections[0].render((f) => { un = f; }));
  return { unmount() { un?.(); } };
}

function tunerSection(setUn) {
  const t = tunerWidget();
  setUn(() => t.stop());
  return h('section.panel', h('h2', 'Mira tu voz'),
    h('p.muted', 'Canta una vocal larga ("aaa" o "uuu"). El trazo muestra tu nota en el tiempo: una línea recta y estable = voz afinada y con buen apoyo. Si tiembla mucho, apoya más con el aire. Funciona también con silbido o con tu guitarra.'),
    t.el);
}

function matchSection(setUn) {
  const range = get().vocalRange;
  let target = null, holdMs = 0, last = 0, okCount = 0;
  const lo = range?.low ?? 48, hi = range?.high ?? 67;
  const status = h('div.big-num', '—');
  const msg = h('p', { style: { textAlign: 'center' } }, 'Pulsa "Nueva nota", escúchala y cántala. Mantén la nota 1 segundo dentro de ±25 cents.');
  const bar = h('div.progress', h('i', { style: { width: '0%' } }));
  const t = tunerWidget({
    onPitch(p) {
      if (!target || !p) { holdMs = 0; return; }
      const nowT = performance.now(); const dt = last ? nowT - last : 0; last = nowT;
      // aceptar la nota en cualquier octava (útil si tu voz está una octava abajo/arriba)
      let diff = (p.exact - target) * 100;
      diff = ((diff % 1200) + 1800) % 1200 - 600;
      if (Math.abs(diff) <= 25) holdMs += dt; else holdMs = Math.max(0, holdMs - dt * 2);
      bar.firstChild.style.width = Math.min(100, (holdMs / 1000) * 100) + '%';
      msg.textContent = Math.abs(diff) <= 25 ? '¡Ahí! Mantén…' : diff > 0 ? `Un poco ALTO (${Math.round(diff)} cents): baja` : `Un poco BAJO (${Math.round(diff)} cents): sube`;
      if (holdMs >= 1000) {
        okCount++; toast('¡Afinado! 🎉', 'ok'); target = null; holdMs = 0; status.textContent = `✔ ${okCount}`;
        msg.textContent = 'Excelente. Pide otra nota.';
      }
    },
  });
  const newNote = () => {
    audio(); target = T.mod(0, 1) + lo + 2 + Math.floor(Math.random() * Math.max(1, hi - lo - 4));
    t.setGuide(target);
    status.textContent = nn(target % 12) + (Math.floor(target / 12) - 1);
    piano(target, { dur: 1.6 }); holdMs = 0; last = 0;
    msg.textContent = 'Ahora cántala.';
  };
  setUn(() => t.stop());
  return h('section.panel', h('h2', 'Repite la nota'),
    h('p.muted', range ? `Usando tu rango guardado: ${nn(lo % 12)}${Math.floor(lo / 12) - 1} a ${nn(hi % 12)}${Math.floor(hi / 12) - 1}.` : 'Consejo: mide primero tu rango en "Mi rango vocal" para que las notas te queden cómodas.'),
    h('div.row', { style: { justifyContent: 'center' } },
      h('button.btn.primary.big', { on: { click: newNote } }, '🎵 Nueva nota'),
      h('button.btn', { on: { click: () => { if (target) { audio(); piano(target, { dur: 1.6 }); } } } }, '🔁 Repetir'),
      h('button.btn', { on: { click: () => { if (target) { audio(); tone(target, { dur: 2 }); } } } }, '〰 Tono puro')),
    status, msg, bar, h('div', { style: { marginTop: '14px' } }, t.el));
}

function rangeSection(setUn) {
  let low = null, high = null, phase = null, buf = [];
  const out = h('div');
  const info = h('p', { style: { textAlign: 'center' } });
  const t = tunerWidget({
    trail: true,
    onPitch(p) {
      if (!phase || !p) return;
      buf.push(p.exact);
      if (buf.length > 40) buf.shift();
      // valor estable: mediana de las últimas lecturas
      if (buf.length >= 25) {
        const s = [...buf].sort((a, b) => a - b); const med = Math.round(s[Math.floor(s.length / 2)]);
        if (phase === 'low') low = low == null ? med : Math.min(low, med);
        if (phase === 'high') high = high == null ? med : Math.max(high, med);
        paint();
      }
    },
  });
  const paint = () => {
    const name = (m) => (m == null ? '—' : nn(m % 12) + (Math.floor(m / 12) - 1));
    info.textContent = `Nota más grave: ${name(low)} · Nota más aguda: ${name(high)}`;
    if (low != null && high != null && high - low >= 5) {
      const v = T.classifyVoice(low, high);
      out.replaceChildren(h('div.card', h('h3', `Tu rango: ${name(low)} – ${name(high)} (${high - low} semitonos)`),
        h('p', 'Clasificación aproximada: ', h('b', { style: { color: 'var(--amber)' } }, v.name),
          ` (rango típico ${name(v.low)}–${name(v.high)}).`),
        h('p.small.muted', 'Es orientativo: el tipo de voz real depende también del timbre y de dónde tu voz suena más cómoda (tesitura). Con entrenamiento el rango crece 3–6 semitonos.'),
        h('button.btn.primary', { on: { click: () => { update((s) => { s.vocalRange = { low, high }; }); toast('Rango guardado ✔', 'ok'); } } }, '💾 Guardar mi rango')));
    }
  };
  const go = (p) => { phase = p; buf = []; info.textContent = p === 'low' ? 'Canta "uuu" bajando lo más grave que puedas SIN forzar…' : 'Canta "iii" o haz una sirena subiendo lo más agudo cómodo (puede ser en falsete)…'; };
  setUn(() => t.stop());
  const saved = get().vocalRange;
  const types = h('table.t', h('thead', h('tr', h('th', 'Tipo'), h('th', 'Rango típico'))), h('tbody', T.VOICE_TYPES.map((v) => h('tr', h('td', v.name), h('td', `${nn(v.low % 12)}${Math.floor(v.low / 12) - 1} – ${nn(v.high % 12)}${Math.floor(v.high / 12) - 1}`)))));
  return h('div', h('section.panel', h('h2', 'Descubre tu rango'),
    h('p.muted', '1) Activa el micrófono. 2) Pulsa "Grave" y canta tu nota más baja cómoda. 3) Pulsa "Agudo" y sube. Mantén cada nota 1–2 segundos.'),
    saved ? h('p', `Rango guardado: ${nn(saved.low % 12)}${Math.floor(saved.low / 12) - 1} – ${nn(saved.high % 12)}${Math.floor(saved.high / 12) - 1}`) : null,
    h('div.row', { style: { justifyContent: 'center' } },
      h('button.btn', { on: { click: () => go('low') } }, '⬇ Medir grave'), h('button.btn', { on: { click: () => go('high') } }, '⬆ Medir agudo'),
      h('button.btn.ghost', { on: { click: () => { low = high = null; phase = null; paint(); out.replaceChildren(); } } }, 'Reiniciar')),
    info, out, h('div', { style: { marginTop: '12px' } }, t.el)),
  h('section.panel', h('h2', 'Tipos de voz'), types));
}

const WARMUPS = [
  { id: 'breath', name: 'Respiración 4-4-8', desc: 'Inhala por la nariz 4 tiempos llevando el aire a la barriga (no subas los hombros), sostén 4, suelta con "sss" en 8. Activa el diafragma y el apoyo.', breath: true },
  { id: 'lip', name: 'Vibración de labios (brrr)', desc: 'Labios sueltos haciendo "brrrr" como un motor, siguiendo las notas. Relaja y conecta aire con voz. Si no te sale, pon los dedos en las mejillas.', pattern: [0, 2, 4, 5, 7, 5, 4, 2, 0] },
  { id: 'siren', name: 'Sirena (nnng)', desc: 'Con la boca cerrada "nnng", desliza de grave a agudo y de vuelta, sin cortes. Une los registros (pecho → cabeza).', pattern: [0, 4, 7, 12, 7, 4, 0], step: 0.5 },
  { id: 'five', name: '5 notas "Ma-me-mi-mo-mu"', desc: 'Escala 1-2-3-4-5-4-3-2-1. Cada repetición sube medio tono. Boca bien abierta y vocales claras.', pattern: [0, 2, 4, 5, 7, 5, 4, 2, 0] },
  { id: 'arp', name: 'Arpegio "Ia-ia-ia"', desc: 'Notas 1-3-5-8-5-3-1. Trabaja los saltos y la agilidad. Piensa la nota antes de cantarla.', pattern: [0, 4, 7, 12, 7, 4, 0] },
  { id: 'stac', name: 'Staccato "Ha-ha-ha"', desc: 'Notas cortas con golpecitos del abdomen (como una risa). Fortalece el apoyo.', pattern: [0, 4, 7, 4, 0], step: 0.32, dur: 0.15 },
  { id: 'minor', name: 'Escala menor "Lu"', desc: 'Para afinar los semitonos (3ª menor). Canta despacio y escucha cada nota.', pattern: [0, 2, 3, 5, 7, 5, 3, 2, 0] },
];

function warmupSection(setUn) {
  const range = get().vocalRange;
  const lo = range?.low ?? 48, hi = range?.high ?? 67;
  let timers = [], stopFlag = false;
  const stopAll = () => { stopFlag = true; timers.forEach(clearTimeout); timers = []; };
  setUn(stopAll);
  const curEl = h('div.big-num', '');
  const run = (w) => {
    stopAll(); stopFlag = false; audio();
    if (w.breath) return breathe();
    const step = w.step ?? 0.42, dur = w.dur ?? step * 0.95;
    let start = lo + 1;
    const top = hi - Math.max(...w.pattern);
    const reps = [];
    for (let r = start; r <= top && reps.length < 8; r++) reps.push(r);
    let t0 = now() + 0.1;
    reps.forEach((root) => {
      // acorde de preparación
      piano(root - 12, { when: t0, dur: 0.6, vel: 0.5 }); piano(root, { when: t0, dur: 0.6, vel: 0.4 }); piano(root + 4 + (w.id === 'minor' ? -1 : 0), { when: t0, dur: 0.6, vel: 0.35 }); piano(root + 7, { when: t0, dur: 0.6, vel: 0.35 });
      const rt = t0;
      timers.push(at(rt, () => { curEl.textContent = `Tono: ${nn(root % 12)}${Math.floor(root / 12) - 1}`; }));
      melody(w.pattern.map((x) => root + x), { when: t0 + 0.9, step, dur, vel: 0.6 });
      t0 += 0.9 + w.pattern.length * step + 0.8;
    });
    timers.push(at(t0, () => { curEl.textContent = '¡Listo!'; }));
  };
  const circle = h('div.breath', 'Listo');
  function breathe() {
    const phases = [['Inhala', 4, 1.35], ['Sostén', 4, 1.35], ['Exhala "sss"', 8, 0.8]];
    let i = 0, cycles = 0;
    const nextPhase = () => {
      if (stopFlag || cycles >= 4) { circle.textContent = 'Bien hecho'; circle.style.transform = 'scale(1)'; return; }
      const [label, secs, scale] = phases[i];
      circle.textContent = label; circle.style.transitionDuration = secs + 's'; circle.style.transform = `scale(${scale})`;
      timers.push(setTimeout(() => { i = (i + 1) % 3; if (i === 0) cycles++; nextPhase(); }, secs * 1000));
    };
    nextPhase();
  }
  return h('div',
    h('section.panel', h('h2', 'Rutina de calentamiento (10 min)'),
      h('p.muted', range ? 'Los ejercicios se ajustan a tu rango guardado.' : 'Tip: guarda tu rango en "Mi rango vocal" para que los ejercicios se ajusten a tu voz.'),
      circle, curEl,
      h('div.row', { style: { justifyContent: 'center' } }, h('button.btn', { on: { click: stopAll } }, '⏹ Detener'))),
    h('div.grid.g3', WARMUPS.map((w) => h('div.card', h('h3', w.name), h('p.small', w.desc), h('button.btn.primary', { on: { click: () => run(w) } }, '▶ Empezar')))));
}

function techniqueSection() {
  const topics = [
    ['1. Postura', 'De pie, pies al ancho de los hombros, rodillas sueltas, pecho abierto sin tensión, cabeza alineada (no levantes la barbilla para las notas agudas).'],
    ['2. Respiración diafragmática', 'Al inhalar se expande la zona de la barriga y las costillas bajas; los hombros no suben. Prueba: acostado, pon un libro sobre el abdomen y haz que suba al inhalar.'],
    ['3. Apoyo', 'Es controlar la salida del aire: la barriga "resiste" suavemente al exhalar para que el aire salga parejo. El apoyo da afinación, potencia y notas largas estables.'],
    ['4. Afinación', 'Cantar afinado = escuchar primero, luego producir. Usa el afinador: si estás bajo, piensa la nota "más arriba" y abre más la boca; si estás alto, relaja. Grábate.'],
    ['5. Registros', 'Voz de pecho (grave, hablada), voz de cabeza (aguda, ligera), falsete (aireado) y voz mixta (mezcla de ambas, la que usan los cantantes de pop para agudos fuertes sin gritar). Las sirenas unen los registros.'],
    ['6. Resonancia', 'El sonido se amplifica en boca, nariz y cabeza. Tararea "mmm" y siente la vibración en labios y nariz: esa "máscara" da brillo sin esfuerzo.'],
    ['7. Vocales y dicción', 'Canta con vocales puras y abiertas (a, e, i, o, u). Las consonantes, rápidas y claras. En agudos, abre las vocales (la "i" hacia "e", la "e" hacia "a").'],
    ['8. Vibrato', 'Es una oscilación natural de la nota (~5–6 por segundo) que aparece cuando la voz está libre y apoyada. No lo fuerces con la garganta; primero domina notas rectas.'],
    ['9. Higiene vocal', 'Agua a temperatura ambiente, dormir bien, evitar gritar, carraspear y fumar. Calienta antes y enfría después (sirenas suaves). Descansa la voz si está cansada.'],
    ['10. Escoger el tono de una canción', 'Busca la nota más aguda y la más grave de la canción. Si la aguda queda fuera de tu rango, baja la canción con el Transportador (sección Rueda) hasta que quepa cómoda.'],
  ];
  const path = [
    ['Semana 1–2', 'Respiración 4-4-8 diaria, encontrar tu rango, afinador con notas largas en tu zona cómoda.'],
    ['Semana 3–4', '"Repite la nota" 10 min al día, labios brrr y 5 notas. Entrena "Mayor o menor" en Oído.'],
    ['Mes 2', 'Arpegios, staccato, intervalos (Oído). Cantar una canción sencilla con el afinador abierto.'],
    ['Mes 3–4', 'Sirenas para unir registros, trabajar voz mixta suave. Cantar mientras tocas acordes básicos en la guitarra.'],
    ['Mes 5+', 'Ampliar rango 1 semitono a la vez, dinámicas (suave/fuerte), interpretación. Considera clases con un profesor para revisar tu técnica.'],
  ];
  return h('div',
    h('section.panel', h('h2', 'Técnica vocal, paso a paso'), h('div.grid.g2', topics.map(([t, d]) => h('div.card', h('h3', t), h('p', d))))),
    h('section.panel', h('h2', 'Tu ruta en el canto'), h('table.t', h('tbody', path.map(([a, b]) => h('tr', h('th', a), h('td', b)))))));
}
