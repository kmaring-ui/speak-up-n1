/* Speak Up! · motor de la app (Nivel 1) · HTML/CSS/JS sin librerías.
   Lee data/level.json, data/<unidad>/unit.json y un JSON por lección. Esquema en docs/SCHEMA.md. */
'use strict';
const VER = '1.0.0';
// Modo docente: solo se guarda el hash SHA-256 de 'speakup-n1:' + clave. La clave no está en el código.
const TEACHER_HASH = '4fff6f1c8e3420682e521f07b27753c14cc0602c7e997dfe68e01832e0076446';
// Sal del código de verificación del certificado (frena la falsificación casual; ver plan, "Límites").
const SIGN = 'SU-N1-2026-cert';
const KEY = 'speakup.n1';

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s).replace(/\*([^*]+)\*/g, '<i>$1</i>'); // *cursiva* en textos en español
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date()), yesterday = () => ymd(new Date(Date.now() - 864e5));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => String(s).toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.,!?¿¡;:"()…]/g, ' ').replace(/\s+/g, ' ').trim();
const words = s => norm(s).split(' ').filter(Boolean);
const LET = 'ABCDEFGHIJ';
const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  mic: '<svg class="ico" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>'
};
const SKILL = { vocabulary: 'Vocabulario', grammar: 'Gramática', listening: 'Escucha', reading: 'Lectura', pronunciation: 'Pronunciación', speaking: 'Speaking', writing: 'Escritura' };
const stars = n => '★'.repeat(n) + `<i>${'★'.repeat(3 - n)}</i>`;
const starsFor = pct => pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;

// SHA-256 compacto (funciona también sin HTTPS, donde crypto.subtle no existe)
function sha256(str) {
  const frac = x => ((x - Math.floor(x)) * 4294967296) | 0, K = [], H = [];
  for (let p = 2, n = 0; n < 64; p++) {
    let pr = true; for (let d = 2; d * d <= p; d++) if (p % d === 0) { pr = false; break; }
    if (pr) { if (n < 8) H[n] = frac(Math.sqrt(p)); K[n++] = frac(Math.cbrt(p)); }
  }
  const b = new TextEncoder().encode(str), l = b.length, m = new Uint8Array(((l + 9 + 63) >> 6) << 6);
  m.set(b); m[l] = 0x80; const dv = new DataView(m.buffer); dv.setUint32(m.length - 4, l * 8);
  const w = new Int32Array(64); let h = H.slice();
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < m.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], c = w[i - 2];
      w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10))) | 0;
    }
    let [A, B, C, D, E, F, G, X] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (X + (r(E, 6) ^ r(E, 11) ^ r(E, 25)) + ((E & F) ^ (~E & G)) + K[i] + w[i]) | 0;
      const t2 = ((r(A, 2) ^ r(A, 13) ^ r(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) | 0;
      X = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
    }
    h = [A, B, C, D, E, F, G, X].map((x, i) => (x + h[i]) | 0);
  }
  return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
// Código de verificación: 8 caracteres legibles (sin 0/O/1/I)
function certCode(name, lessonId, pct, date) {
  const hx = sha256([SIGN, norm(name), lessonId, pct, date].join('|')), A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = ''; for (let i = 0; i < 8; i++) s += A[parseInt(hx.substr(i * 2, 2), 16) % 32];
  return s.slice(0, 4) + '-' + s.slice(4);
}

/* ---------- estado guardado ---------- */
const DEF = { name: '', streak: { last: '', n: 0 }, lessons: {}, known: {}, settings: { dark: false, es: true, sound: true, rate: 1 } };
let S = (() => { try { return Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(KEY)) || {}); } catch { return structuredClone(DEF); } })();
S.settings = Object.assign({}, DEF.settings, S.settings);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('No pude guardar tu progreso en este navegador.'); } };
const totalPts = () => Object.values(S.lessons).reduce((a, l) => a + (l.pts || 0), 0);
function touchStreak() {
  const t = today();
  if (S.streak.last === t) return;
  S.streak.n = S.streak.last === yesterday() ? S.streak.n + 1 : 1; S.streak.last = t; save();
}
const streakNow = () => (S.streak.last === today() || S.streak.last === yesterday()) ? S.streak.n : 0;

/* ---------- datos ---------- */
const cache = {};
async function getJSON(path) {
  if (cache[path]) return cache[path];
  const r = await fetch(path); if (!r.ok) throw new Error(path);
  return (cache[path] = await r.json());
}
const level = () => getJSON('data/level.json');
const unit = u => getJSON(`data/${u}/unit.json`);
async function lesson(u, id) {
  const un = await unit(u), meta = un.lessons.find(l => l.id === id);
  if (!meta || !meta.file) throw new Error('lesson');
  return { un, meta, L: await getJSON(`data/${u}/${meta.file}`) };
}
// Todos los ids de imagen y audio de un objeto (lección o unidad)
function media(o, out = new Set()) {
  if (Array.isArray(o)) o.forEach(x => media(x, out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string' && /^(img|cover|scene)$/.test(k)) out.add(`img/${v}.webp`);
    else if (typeof v === 'string' && /^audio/.test(k)) out.add(`audio/${v}.mp3`);
    else media(v, out);
  }
  return out;
}
async function cacheMedia(urls, onp) {
  if (!('caches' in window)) return false;
  const c = await caches.open('su-media'); let n = 0, bad = 0;
  for (const u of urls) {
    try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); else bad++; } } catch { bad++; }
    onp && onp(++n, urls.length);
  }
  return bad === 0;
}

/* ---------- audio, sonidos, voz ---------- */
const AU = new Audio(); let auBtn = null, auDone = null;
function stopAudio() { AU.pause(); auBtn && auBtn.classList.remove('on'); auBtn = null; auDone && auDone(); auDone = null; }
function play(id, btn) {
  if (!id) return Promise.resolve();
  if (btn && auBtn === btn && !AU.paused) { stopAudio(); return Promise.resolve(); }
  stopAudio();
  return new Promise(res => {
    auDone = res; auBtn = btn || null; btn && btn.classList.add('on');
    AU.src = `audio/${id}.mp3`; AU.playbackRate = S.settings.rate || 1;
    AU.play().catch(() => { stopAudio(); });
  });
}
AU.onended = () => stopAudio();
AU.onerror = () => { missing(AU.src); stopAudio(); };
const playBtn = (id, small, label = 'Escuchar') => id ? `<button class="play${small ? ' sm' : ''}" data-play="${esc(id)}" aria-label="${label}">${ICON.play}</button>` : '';
let ac;
function beep(ok) {
  if (!S.settings.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime, notes = ok ? [660, 880] : [300, 220];
    notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(.0001, t + i * .12); g.gain.exponentialRampToValueAtTime(.18, t + i * .12 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .12 + .2); o.connect(g).connect(ac.destination); o.start(t + i * .12); o.stop(t + i * .12 + .22); });
  } catch { }
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen() {
  return new Promise((res, rej) => {
    const r = new SR(); let got = false;
    r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 4;
    r.onresult = e => { got = true; res([...e.results[0]].map(a => a.transcript)); };
    r.onerror = e => { got = true; rej(e.error); };
    r.onend = () => { if (!got) res([]); };
    r.start();
  });
}
// Compara lo dicho con la frase modelo: palabras acertadas y falladas
function compare(target, alts) {
  const t = words(target); let best = { hit: -1 };
  for (const a of alts.length ? alts : ['']) {
    const said = words(a), hit = t.map(w => said.includes(w));
    const n = hit.filter(Boolean).length; if (n > best.hit) best = { hit: n, marks: hit, said: a };
  }
  return { score: t.length ? best.hit / t.length : 0, marks: best.marks, tokens: target.split(/\s+/), said: best.said };
}

/* ---------- avisos ---------- */
function toast(msg, action, fn, ms = 4500) {
  const d = document.createElement('div'); d.className = 'toast';
  d.innerHTML = `<span class="sp">${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  if (action) d.querySelector('button').onclick = () => { fn(); d.remove(); };
  $('#toasts').append(d); if (ms) setTimeout(() => d.remove(), ms); return d;
}
const missed = new Set();
function missing(src) {
  const f = String(src).split('/').pop(); if (!f || missed.has(f)) return; missed.add(f);
  toast(`Falta un archivo (${f}). Puedes seguir con el ejercicio.`);
}
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG') { t.style.visibility = 'hidden'; missing(t.src); } }, true);
let offT;
addEventListener('offline', () => { offT = toast('Sin conexión. Puedes seguir con lo que ya está descargado.', null, null, 0); });
addEventListener('online', () => { offT && offT.remove(); toast('Conexión recuperada.'); });

/* ---------- pantallas ---------- */
const app = $('#app');
const img = (id, alt = '') => id ? `<img src="img/${esc(id)}.webp" alt="${esc(alt)}" loading="lazy">` : '';
function view(html, back) {
  stopAudio(); closeSheet(); $('#menu').hidden = true;
  const f = $('#foot'); f && f.remove();
  app.innerHTML = html; app.focus({ preventScroll: true }); scrollTo(0, 0);
  const b = $('#back'); b.hidden = !back; b.onclick = () => location.hash = back;
  $('#pts').textContent = S.name ? `⭐ ${totalPts()}  🔥 ${streakNow()}` : '';
}
function foot(btns) {
  let f = $('#foot'); if (!f) { f = document.createElement('div'); f.id = 'foot'; f.className = 'foot'; document.body.append(f); }
  f.innerHTML = '<div class="in"></div>';
  btns.forEach(b => { const e = document.createElement(b.href ? 'a' : 'button'); e.className = 'btn ' + (b.cls || ''); e.innerHTML = b.label; if (b.href) e.href = b.href; if (b.fn) e.onclick = b.fn; if (b.disabled) e.disabled = true; if (b.id) e.id = b.id; f.firstChild.append(e); });
  return f;
}
document.addEventListener('click', e => {
  const p = e.target.closest('[data-play]'); if (p) { e.preventDefault(); play(p.dataset.play, p); }
  if (!e.target.closest('#menu,#menuBtn')) $('#menu').hidden = true;
});
$('#menuBtn').onclick = () => { $('#menu').hidden = !$('#menu').hidden; };

const R = {};
R.welcome = () => {
  view(`<div class="hero"><img src="img/brand/logo.png" alt="Speak Up!">
  <h1>Welcome!</h1><p class="mu">Inglés para la universidad y el colegio. Nivel 1 (A1).</p></div>
  <div class="card"><label for="nm">¿Cómo te llamas? Escribe tu nombre o apodo</label>
  <input id="nm" type="text" maxlength="40" autocomplete="given-name" placeholder="Por ejemplo: Valentina">
  <p class="sm mu">Tu nombre aparece en tus certificados. Tu progreso se guarda solo en este dispositivo.</p>
  <button id="go" class="btn wide">Entrar</button></div>`);
  const go = () => { const v = $('#nm').value.trim(); if (!v) return $('#nm').focus(); S.name = v; save(); location.hash = '#/'; route(); };
  $('#go').onclick = go; $('#nm').onkeydown = e => e.key === 'Enter' && go();
};
let installEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; const b = $('#inst'); if (b) b.hidden = false; });
R.level = async () => {
  const lv = await level();
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
  const units = await Promise.all(lv.units.map(u => unit(u.id).catch(() => null)));
  view(`<h1>Hi, ${esc(S.name)}! 👋</h1>
  <div class="card stat"><div><b>${totalPts()}</b>puntos</div><div><b>${streakNow()}</b>días de racha</div><div><b>${Object.values(S.lessons).filter(l => l.done).length}</b>lecciones</div></div>
  <p class="mu">${esc(lv.title)} · ${esc(lv.cefr)} (${esc(lv.sub)})</p>
  ${lv.units.map((u, i) => { const un = units[i], n = un ? un.lessons.filter(l => S.lessons[l.id]?.done).length : 0, tot = un ? un.lessons.length : u.lessons || 0;
    return `<a class="les card" href="#/unit/${u.id}" style="min-height:0"><div class="n">UNIDAD ${i + 1}</div><div class="t" style="font-size:1.2rem">${esc(u.title)}</div>
    <div class="prog"><i style="width:${tot ? n / tot * 100 : 0}%"></i></div><div class="sm mu">${n} de ${tot} lecciones</div></a>`; }).join('')}
  <div class="noprint"><button id="inst" class="btn alt wide" ${installEv ? '' : 'hidden'}>Instalar la app</button>
  ${ios ? '<p class="sm mu c">En iPhone: toca Compartir y luego "Agregar a inicio" para instalar la app.</p>' : ''}</div>`);
  $('#inst').onclick = async () => { if (!installEv) return; installEv.prompt(); await installEv.userChoice; installEv = null; $('#inst').hidden = true; };
};
R.unit = async u => {
  const un = await unit(u);
  const done = un.lessons.filter(l => S.lessons[l.id]?.done).length;
  view(`<p class="tag">Unidad ${esc(un.n)}</p><h1>${esc(un.title)}</h1>
  <div class="card"><div class="prog"><i style="width:${done / un.lessons.length * 100}%"></i></div>
  <div class="row" style="margin-top:10px"><span class="sm mu sp">${done} de ${un.lessons.length} lecciones terminadas</span>
  <button id="dl" class="btn gh">Descargar unidad</button></div><div id="dls" class="sm mu"></div></div>
  <div class="lgrid">${un.lessons.map(l => { const r = S.lessons[l.id];
    return `<a class="les${l.file ? '' : ' lock'}" href="#/lesson/${u}/${l.id}"><div class="n">${l.kind === 'test' ? 'EXAMEN' : l.kind === 'review' ? 'REPASO' : 'LECCIÓN ' + l.n}</div>
    <div class="t">${esc(l.title)}</div>${l.file ? `<div class="stars">${stars(r?.stars || 0)}</div>` : '<div class="sm mu">Próximamente</div>'}</a>`; }).join('')}</div>`, '#/');
  $('#dl').onclick = async () => {
    const b = $('#dl'), st = $('#dls'); b.disabled = true;
    if (!('caches' in window)) { st.textContent = 'Este navegador no permite guardar la unidad. Ábrela desde la dirección https de la app.'; return; }
    try {
      const ls = await Promise.all(un.lessons.filter(l => l.file).map(l => getJSON(`data/${u}/${l.file}`)));
      const urls = [...media([un, ls])];
      const ok = await cacheMedia(urls, (n, t) => { st.textContent = `Descargando ${n} de ${t} archivos…`; });
      st.textContent = ok ? `Listo: la unidad funciona sin conexión (${urls.length} archivos).` : 'Algunos archivos no se pudieron descargar. Intenta de nuevo con conexión.';
    } catch { st.textContent = 'No se pudo descargar. Revisa la conexión.'; }
    b.disabled = false;
  };
};
R.lesson = async (u, id) => {
  const { L } = await lesson(u, id), r = S.lessons[id];
  cacheMedia([...media(L)]); // se guarda en segundo plano para usarla sin conexión
  const lp = L.learningPoints || [];
  view(`<div class="card">${L.cover ? `<div class="cover">${img(L.cover, L.coverAlt)}</div>` : ''}
  <p class="tag">${L.kind === 'test' ? 'Unit Test' : 'Lesson ' + esc(L.n || '')}</p><h1>${esc(L.title)}</h1>
  ${L.canDo ? `<h3>What I will learn</h3><ul class="can">${L.canDo.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
  ${r ? `<p class="sm">Tu mejor resultado: <b>${r.best} %</b> <span class="stars">${stars(r.stars)}</span></p>` : ''}</div>
  ${lp.map(p => `<div class="card"><h3>Learning point · ${esc(p.title)}</h3><p>${md(p.explain_es)}</p>
    ${(p.examples || []).map(x => `<div class="row" style="margin:6px 0">${playBtn(x.audio, 1)}<span>${esc(x.en)}</span>${x.es ? `<span class="sm mu">· ${esc(x.es)}</span>` : ''}</div>`).join('')}
    ${p.note_es ? `<p class="sm"><b>Ojo:</b> ${md(p.note_es)}</p>` : ''}</div>`).join('')}
  ${L.kind === 'test' ? '<div class="card"><p>Este examen no muestra si aciertas o fallas hasta el final. Al terminar verás tu resultado por habilidad.</p></div>' : ''}
  <p class="c noprint"><a href="#/summary/${u}/${id}">Resumen imprimible</a></p>`, `#/unit/${u}`);
  const b = [];
  if (L.targetWords?.length) b.push({ label: 'Explore target words', cls: 'gh', href: `#/words/${u}/${id}` });
  b.push({ label: L.kind === 'test' ? 'Empezar examen' : 'Empezar', fn: () => { P = null; location.hash = `#/play/${u}/${id}`; } });
  foot(b);
};
R.words = async (u, id) => {
  const { L } = await lesson(u, id);
  view(`<h1>Target words</h1><p class="mu">Toca ▶ para escuchar. Toca "ES" para ver la traducción.</p>
  <div class="words">${L.targetWords.map(w => `<div class="word">${img(w.img, w.word)}<div class="b">
  <h3>${playBtn(w.audio, 1)}${esc(w.word)}</h3><p class="sm">${esc(w.def)}</p>
  <div class="row">${playBtn(w.audioEx, 1, 'Escuchar ejemplo')}<i>${esc(w.example)}</i></div>
  <p><button class="btn gh" style="min-height:0;padding:4px 12px" data-es>ES</button> <span class="es" hidden>${esc(w.es)}</span></p></div></div>`).join('')}</div>`, `#/lesson/${u}/${id}`);
  $$('[data-es]').forEach(b => b.onclick = () => { b.nextElementSibling.hidden = !b.nextElementSibling.hidden; });
  foot([{ label: 'Empezar ejercicios', fn: () => { P = null; location.hash = `#/play/${u}/${id}`; } }]);
};

/* ---------- reproductor de ejercicios ---------- */
let P = null;
const T = {}; // plantillas: T[type] = { skill, scored, steps(ex), render(step, ctx) }
async function R_play(u, id, si) {
  if (!P || P.id !== id) {
    const { L } = await lesson(u, id);
    const steps = [];
    L.exercises.forEach((ex, bi) => {
      const t = T[ex.type]; if (!t) { console.warn('Tipo desconocido', ex.type); return; }
      let items = ex.items || [];
      if (ex.pick && items.length > ex.pick) items = shuffle(items).slice(0, ex.pick);
      const e2 = Object.assign({}, ex, { items });
      t.steps(e2).forEach(st => steps.push(Object.assign({ ex: e2, bi, max: 1, skill: ex.skill || t.skill }, st, t.scored === false ? { max: 0 } : {})));
    });
    P = { u, id, L, steps, res: [], test: L.kind === 'test' };
    touchStreak();
  }
  renderStep(Math.min(+si || 0, P.steps.length - 1));
}
function renderStep(i) {
  P.cur = i; const st = P.steps[i], ex = st.ex, t = T[ex.type];
  const s11 = /^s11_/.test(ex.type);
  view(`<div class="exhead"><div class="prog"><i style="width:${(i + 1) / P.steps.length * 100}%"></i></div>
  <div class="jump" role="navigation" aria-label="Ir a la pantalla">${P.steps.map((s, k) => { const r = P.res[k];
    const c = k === i ? 'cur' : !r ? '' : P.test ? 'ok' : r.practice ? 'ok' : r.got >= r.max ? 'ok' : 'no';
    return `<button class="${c}" data-j="${k}" aria-label="Pantalla ${k + 1}">${k + 1}</button>`; }).join('')}</div></div>
  <span class="tag${s11 ? ' s11' : ''}">${esc(s11 ? 'Saber 11 · ' + t.part : t.label)}</span>
  <p class="instr">${esc(ex.instr || t.instr || '')}${S.settings.es && (ex.instr_es || t.instr_es) ? `<small>${esc(ex.instr_es || t.instr_es)}</small>` : ''}</p>
  <div id="ex"></div>`, `#/lesson/${P.u}/${P.id}`);
  $$('[data-j]').forEach(b => b.onclick = () => go(+b.dataset.j));
  $('.jump .cur')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  foot([]).hidden = true;
  const tok = P.tok = (P.tok || 0) + 1, alive = () => P && P.tok === tok; // evita que un audio que termina tarde toque otra pantalla
  const ctx = {
    el: $('#ex'), step: st, test: P.test, alive,
    foot: btns => { if (!alive()) return; const f = foot(btns); f.hidden = !btns.length; },
    check: (got, max, info = {}) => record(i, got, max, info),
    practice: () => { if (!P.res[i]) P.res[i] = { got: 0, max: 0, practice: true }; next(); },
    next
  };
  t.render(st, ctx);
}
function go(i) { location.hash = `#/play/${P.u}/${P.id}/${i}`; }
function next() { closeSheet(); P.cur < P.steps.length - 1 ? go(P.cur + 1) : finish(); }
function record(i, got, max, info) {
  const prev = P.res[i];
  if (!prev || (info.best && got > prev.got)) P.res[i] = { got, max, skill: P.steps[i].skill };
  if (P.test) return next();
  const ok = got >= max, part = !ok && got > 0;
  beep(ok);
  sheet(`<h2>${info.title || (ok ? '✔ ¡Correcto!' : part ? '◐ Casi' : '✘ No es correcto')}</h2>
  ${!ok && info.correct ? `<p><b>Respuesta:</b> ${esc(info.correct)}</p>` : ''}
  ${info.why ? `<p>${md(info.why)}</p>` : ''}
  ${!ok && info.hint ? `<p class="sm"><b>Pista:</b> ${md(info.hint)}</p>` : ''}
  <div class="row">${!ok && !info.noRetry ? '<button class="btn gh sp" id="rt">Reintentar</button>' : ''}<button class="btn sp" id="nx">Continuar</button></div>`, ok ? 'ok' : 'no');
  $('#nx').onclick = next; $('#nx').focus();
  const rt = $('#rt'); if (rt) rt.onclick = () => { closeSheet(); renderStep(i); };
}
function sheet(html, cls) { const s = $('#sheet'); s.className = 'sheet ' + cls; s.innerHTML = `<div class="in">${html}</div>`; s.hidden = false; }
function closeSheet() { const s = $('#sheet'); s.hidden = true; s.innerHTML = ''; }
function score(steps, res) {
  let got = 0, max = 0; const sk = {};
  steps.forEach((s, k) => { if (!s.max || res[k]?.practice) return; const r = res[k], g = r ? Math.min(r.got, s.max) : 0; got += g; max += s.max;
    const a = sk[s.skill] = sk[s.skill] || [0, 0]; a[0] += g; a[1] += s.max; });
  return { got, max, pct: max ? Math.round(got / max * 100) : 100, skills: sk };
}
function finish() {
  const { id, L, steps, res, u } = P, sc = score(steps, res), d = today();
  const pts = Math.round(sc.got * 10) + 20, prev = S.lessons[id];
  const better = !prev || sc.pct >= prev.best;
  if (better) S.lessons[id] = { done: true, best: sc.pct, stars: starsFor(sc.pct), pts: Math.max(pts, prev?.pts || 0), date: d, code: certCode(S.name, id, sc.pct, d), skills: sc.skills, title: L.title };
  else prev.pts = Math.max(pts, prev.pts);
  touchStreak(); save();
  P.last = sc; location.hash = `#/done/${u}/${id}`;
}
R.done = async (u, id) => {
  const { L } = await lesson(u, id), r = S.lessons[id], sc = P && P.id === id && P.last;
  if (!r) return location.hash = `#/lesson/${u}/${id}`;
  const pct = sc ? sc.pct : r.best, sk = sc ? sc.skills : r.skills;
  view(`<div class="card c"><p class="tag">${L.kind === 'test' ? 'Unit Test' : 'Lección terminada'}</p><h1>${pct >= 70 ? 'Great job!' : 'Good effort!'}</h1>
  <div class="big stars">${stars(starsFor(pct))}</div><div class="big">${pct} %</div>
  <div class="stat" style="margin-top:12px"><div><b>${r.pts}</b>puntos</div><div><b>${streakNow()}</b>días de racha</div><div><b>${r.best} %</b>mejor resultado</div></div></div>
  <div class="card"><h3>Resultado por habilidad</h3><table>${Object.entries(sk || {}).map(([k, [g, m]]) =>
    `<tr><td>${SKILL[k] || k}</td><td style="width:45%"><div class="prog"><i style="width:${m ? g / m * 100 : 0}%"></i></div></td><td>${m ? Math.round(g / m * 100) : 0} %</td></tr>`).join('')}</table>
  ${pct < 70 ? '<p class="sm mu">Repite la lección para subir tus estrellas. Cuenta tu mejor resultado.</p>' : ''}</div>
  <div class="row"><a class="btn sp" href="#/cert/${u}/${id}">Ver certificado</a><a class="btn gh sp" href="#/summary/${u}/${id}">Resumen</a></div>`, `#/unit/${u}`);
  foot([{ label: 'Repetir', cls: 'gh', fn: () => { P = null; location.hash = `#/play/${u}/${id}`; } }, { label: 'Volver a la unidad', href: `#/unit/${u}` }]);
};
R.cert = async (u, id) => {
  const { L } = await lesson(u, id), r = S.lessons[id];
  if (!r) return location.hash = `#/lesson/${u}/${id}`;
  view(`<div class="cert"><img src="img/brand/logo.png" alt="Speak Up!"><p>Certificado de logro · Certificate of achievement</p>
  <div class="nm">${esc(S.name)}</div><p>completó la lección</p><h1>${esc(L.title)}</h1>
  <p>Nivel 1 · ${esc(id)}<br>Puntaje: <b>${r.best} %</b> <span class="stars">${stars(r.stars)}</span><br>Fecha: ${r.date}</p>
  <p>Código de verificación<br><span class="code">${r.code}</span></p></div>
  <p class="sm mu c">Toma una captura de pantalla para guardarlo o enviarlo.</p>`, `#/done/${u}/${id}`);
};
R.summary = async (u, id) => {
  const { L } = await lesson(u, id);
  view(`<div class="card"><p class="tag">Resumen · Speak Up! Nivel 1</p><h1>${esc(L.title)}</h1>
  ${L.canDo ? `<h3>What I will learn</h3><ul class="can">${L.canDo.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
  ${(L.learningPoints || []).map(p => `<h3>${esc(p.title)}</h3><p>${md(p.explain_es)}</p>${p.examples ? `<p>${p.examples.map(x => esc(x.en)).join(' · ')}</p>` : ''}${p.note_es ? `<p>${md(p.note_es)}</p>` : ''}`).join('')}
  ${L.targetWords ? `<h3>Target words</h3><table><tr><th>Word</th><th>Meaning</th><th>Example</th><th>Español</th></tr>
  ${L.targetWords.map(w => `<tr><td><b>${esc(w.word)}</b></td><td>${esc(w.def)}</td><td><i>${esc(w.example)}</i></td><td>${esc(w.es)}</td></tr>`).join('')}</table>` : ''}</div>
  <button class="btn wide noprint" onclick="print()">Imprimir o guardar en PDF</button>`, `#/lesson/${u}/${id}`);
};
R.glossary = async () => {
  const lv = await level(), list = [];
  for (const u of lv.units) { const un = await unit(u.id).catch(() => null); if (!un) continue;
    for (const l of un.lessons.filter(l => l.file)) { const L = await getJSON(`data/${u.id}/${l.file}`).catch(() => null); (L?.targetWords || []).forEach(w => list.push(Object.assign({ les: L.title }, w))); } }
  list.sort((a, b) => a.word.localeCompare(b.word));
  view(`<h1>Glosario (Abc)</h1><input id="q" type="text" placeholder="Buscar en inglés o en español" aria-label="Buscar">
  <div id="gl" style="margin-top:12px"></div>`, '#/');
  const draw = () => { const q = norm($('#q').value);
    $('#gl').innerHTML = list.filter(w => !q || norm(w.word + ' ' + w.es + ' ' + w.def).includes(q)).map(w =>
      `<div class="card row">${playBtn(w.audio, 1)}<div class="sp"><b>${esc(w.word)}</b> · <span class="es">${esc(w.es)}</span><div class="sm mu">${esc(w.def)} · <i>${esc(w.example)}</i></div></div></div>`).join('') || '<p class="mu">No hay palabras con esa búsqueda.</p>'; };
  $('#q').oninput = draw; draw();
};
function progressText() {
  const ls = Object.entries(S.lessons).filter(([, l]) => l.done);
  return [`Speak Up! Nivel 1 · Resumen de ${S.name} · ${today()}`]
    .concat(ls.map(([id, l]) => `Nombre: ${S.name} · ${id} ${l.title || ''} · ${l.best} % · ${l.date} · Código ${l.code}`)).join('\n');
}
R.progress = async () => {
  const sk = {}; Object.values(S.lessons).forEach(l => Object.entries(l.skills || {}).forEach(([k, [g, m]]) => { const a = sk[k] = sk[k] || [0, 0]; a[0] += g; a[1] += m; }));
  const ls = Object.entries(S.lessons).filter(([, l]) => l.done);
  view(`<h1>Mi progreso</h1><div class="card stat"><div><b>${totalPts()}</b>puntos</div><div><b>${streakNow()}</b>días de racha</div><div><b>${ls.length}</b>lecciones</div></div>
  <div class="card"><h3>Por habilidad</h3>${Object.keys(sk).length ? `<table>${Object.entries(sk).map(([k, [g, m]]) => `<tr><td>${SKILL[k] || k}</td><td style="width:45%"><div class="prog"><i style="width:${m ? g / m * 100 : 0}%"></i></div></td><td>${m ? Math.round(g / m * 100) : 0} %</td></tr>`).join('')}</table>` : '<p class="mu">Aún no terminas ninguna lección.</p>'}</div>
  <div class="card"><h3>Lecciones</h3>${ls.map(([id, l]) => `<div class="row" style="padding:6px 0"><span class="sp">${esc(l.title || id)}</span><span class="stars">${stars(l.stars)}</span><b>${l.best} %</b></div>`).join('') || '<p class="mu">—</p>'}</div>
  <div class="row noprint"><a class="btn sp" id="wa" target="_blank" rel="noopener">Enviar al docente por WhatsApp</a><button class="btn gh sp" id="cp">Copiar resumen</button></div>`, '#/');
  $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(progressText());
  $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(progressText()); toast('Resumen copiado.'); } catch { toast('No se pudo copiar.'); } };
};
let taps = 0;
R.settings = () => {
  const s = S.settings;
  view(`<h1>Ajustes</h1><div class="card">
  <label class="sw">Modo oscuro <input type="checkbox" id="s-dark" ${s.dark ? 'checked' : ''}></label>
  <label class="sw">Instrucciones también en español <input type="checkbox" id="s-es" ${s.es ? 'checked' : ''}></label>
  <label class="sw">Sonidos de acierto y error <input type="checkbox" id="s-sound" ${s.sound ? 'checked' : ''}></label>
  <label class="sw">Velocidad del audio <select id="s-rate" style="width:auto">${[[.75, 'Lenta'], [1, 'Normal'], [1.25, 'Rápida']].map(([v, t]) => `<option value="${v}" ${s.rate == v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="sw">Nombre o apodo <input type="text" id="s-name" value="${esc(S.name)}" maxlength="40" style="width:55%"></label></div>
  <div class="card"><button class="btn gh wide" id="wipe">Borrar todos mis datos</button></div>
  <p class="sm mu c" id="ver">Speak Up! versión ${VER}</p>`, '#/');
  const set = (k, v) => { s[k] = v; save(); applySettings(); };
  $('#s-dark').onchange = e => set('dark', e.target.checked);
  $('#s-es').onchange = e => set('es', e.target.checked);
  $('#s-sound').onchange = e => set('sound', e.target.checked);
  $('#s-rate').onchange = e => set('rate', +e.target.value);
  $('#s-name').onchange = e => { const v = e.target.value.trim(); if (v) { S.name = v; save(); toast('Nombre actualizado. Los certificados nuevos usarán este nombre.'); } };
  $('#wipe').onclick = () => { if (confirm('¿Borrar tu nombre, tus puntos y tu progreso? No se puede deshacer.')) { localStorage.removeItem(KEY); S = structuredClone(DEF); location.hash = '#/'; route(); } };
  $('#ver').onclick = () => { if (++taps >= 5) { taps = 0; location.hash = '#/docente'; } };
};
function applySettings() { document.documentElement.classList.toggle('dark', !!S.settings.dark); }

/* ---------- modo docente (oculto: tocar 5 veces la versión en Ajustes) ---------- */
function checkLine(line) {
  const m = line.match(/Nombre:\s*(.+?)\s*·\s*(N\d+_U\d+_L\d+)\b.*?·\s*(\d{1,3})\s*%\s*·\s*(\d{4}-\d{2}-\d{2})\s*·\s*Código\s*([A-Z0-9]{4}-[A-Z0-9]{4})/i);
  if (!m) return null;
  const [, name, id, pct, date, code] = m;
  return { name, id, pct: +pct, date, code: code.toUpperCase(), ok: certCode(name, id, +pct, date) === code.toUpperCase() };
}
R.docente = () => {
  if (sessionStorage.getItem('su-doc') !== '1') {
    view(`<h1>Modo docente</h1><div class="card"><label for="pw">Clave</label><input id="pw" type="password" autocomplete="current-password">
    <button class="btn wide" id="in" style="margin-top:12px">Entrar</button><p id="er" class="no-t" hidden>Clave incorrecta.</p></div>`, '#/settings');
    const enter = () => { if (sha256('speakup-n1:' + $('#pw').value) === TEACHER_HASH) { sessionStorage.setItem('su-doc', '1'); R.docente(); } else $('#er').hidden = false; };
    $('#in').onclick = enter; $('#pw').onkeydown = e => e.key === 'Enter' && enter(); return;
  }
  view(`<h1>Modo docente</h1><div class="card"><label for="tx">Pega el resumen que te envió el estudiante por WhatsApp</label>
  <textarea id="tx" rows="6" placeholder="Nombre: … · N1_U1_L1 … · 92 % · 2026-12-13 · Código ABCD-EFGH"></textarea>
  <button class="btn wide" id="ck" style="margin-top:10px">Verificar</button><div id="out" style="margin-top:12px"></div></div>
  <div class="card"><h3>O escribe los datos de un certificado</h3>
  <label>Nombre</label><input id="c-n" type="text"><label>Lección (por ejemplo N1_U1_L1)</label><input id="c-l" type="text">
  <div class="row"><div class="sp"><label>Puntaje (%)</label><input id="c-p" type="text" inputmode="numeric"></div><div class="sp"><label>Fecha (AAAA-MM-DD)</label><input id="c-d" type="text"></div></div>
  <label>Código</label><input id="c-c" type="text"><button class="btn wide" id="ck2" style="margin-top:10px">Verificar certificado</button><p id="out2"></p></div>
  <button class="btn gh wide" id="lo">Salir del modo docente</button>`, '#/settings');
  $('#ck').onclick = () => {
    const rs = $('#tx').value.split(/\n/).map(checkLine).filter(Boolean);
    $('#out').innerHTML = rs.length ? `<table><tr><th></th><th>Estudiante</th><th>Lección</th><th>%</th><th>Fecha</th></tr>${rs.map(r => `<tr><td class="${r.ok ? 'ok-t' : 'no-t'}">${r.ok ? '✔ Válido' : '✘ No válido'}</td><td>${esc(r.name)}</td><td>${esc(r.id)}</td><td>${r.pct}</td><td>${r.date}</td></tr>`).join('')}</table>
    <p class="sm mu">"No válido" quiere decir que el nombre, el puntaje, la fecha o el código no coinciden con lo que generó la app.</p>` : '<p class="no-t">No encontré líneas con el formato del resumen.</p>';
  };
  $('#ck2').onclick = () => { const ok = certCode($('#c-n').value.trim(), $('#c-l').value.trim().toUpperCase(), +$('#c-p').value, $('#c-d').value.trim()) === $('#c-c').value.trim().toUpperCase();
    $('#out2').innerHTML = ok ? '<span class="ok-t">✔ Certificado válido.</span>' : '<span class="no-t">✘ No coincide. Revisa que los datos estén escritos igual que en el certificado.</span>'; };
  $('#lo').onclick = () => { sessionStorage.removeItem('su-doc'); location.hash = '#/settings'; };
};

/* ---------- plantillas de ejercicio ---------- */
const kOpts = (opts, cls = '') => `<div class="opts ${cls}">${opts.map((o, k) => `<button class="opt" data-o="${k}"><span class="k">${LET[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>`;
// Opción múltiple con un toque: marca, revisa y abre la retroalimentación
function mc(ctx, it, html = '', cls = '') {
  ctx.el.insertAdjacentHTML('beforeend', html + kOpts(it.options, cls));
  $$('.opt', ctx.el).forEach(b => b.onclick = () => {
    const k = +b.dataset.o, ok = k === it.answer;
    $$('.opt', ctx.el).forEach(x => x.disabled = true);
    if (ctx.test) b.classList.add('sel');
    else { b.classList.add(ok ? 'ok' : 'no'); }
    stopAudio();
    ctx.check(ok ? 1 : 0, 1, { why: it.why_es, hint: it.hint_es, correct: it.options[it.answer] });
  });
}
const listenBox = (id, auto, ctx) => { if (auto && id) setTimeout(() => { const b = $(`[data-play="${CSS.escape(id)}"]`, ctx.el); b && play(id, b); }, 350); return `<div class="listen">${playBtn(id)}<span class="mu sm">Escucha</span></div>`; };
const charOf = (who) => (P?.L?.characters || P?.charMap || {})[who] || CH[who] || { name: who, color: '#6B7780' };
const CH = {}; // se llena con unit.characters
const GEST = { wave: '👋', smile: '🙂', nod: '🙂', think: '🤔', surprised: '😮', laugh: '😄' };
const bubble = (l, side, txt) => { const c = charOf(l.who); return `<div class="ln${side ? ' r' : ''}"><div class="av" style="background:${esc(c.color)}" aria-hidden="true">${esc((c.name || '?').slice(0, 1))}</div><div class="bub"><b>${esc(c.name)} ${GEST[l.gesture] || ''}</b>${txt ?? esc(l.text)}</div></div>`; };
// Varias brechas (select o texto) dentro de un texto: [[1]], [[2]]…
function gapsText(text, gaps, numbered) {
  return text.replace(/\[\[(\d+)\]\]/g, (_, n) => { const g = gaps[n - 1]; if (!g) return '';
    const lab = numbered ? `<b>(${n})</b> ` : '';
    return g.options ? `${lab}<select class="gapsel" data-g="${n - 1}" aria-label="Espacio ${n}"><option value="">${numbered ? '…' : '___'}</option>${g.options.map((o, k) => `<option value="${k}">${esc(o)}</option>`).join('')}</select>`
      : `${lab}<input class="gapin" type="text" data-g="${n - 1}" aria-label="Espacio ${n}" autocomplete="off" autocapitalize="off" spellcheck="false">`; });
}
function checkGaps(ctx, gaps, it) {
  if (ctx.done) return; ctx.done = 1;
  let got = 0; const right = [];
  $$('[data-g]', ctx.el).forEach(e => { const g = gaps[+e.dataset.g];
    const ok = g.options ? e.value !== '' && +e.value === g.answer : [g.answer].concat(g.accept || []).some(a => norm(a) === norm(e.value));
    if (ok) got++; right.push(g.options ? g.options[g.answer] : g.answer);
    if (!ctx.test) e.classList.add(ok ? 'ok' : 'no'); e.disabled = true; });
  ctx.check(got, gaps.length, { why: it.why_es, hint: it.hint_es, correct: right.join(' · ') });
}
const gapsFoot = (ctx, gaps, it) => ctx.foot([{ label: ctx.test ? 'Siguiente' : 'Comprobar', fn: () => checkGaps(ctx, gaps, it) }]);
const perItem = ex => ex.items.map((item, i) => ({ item, i }));

// 1 · Autoevaluación de vocabulario
T.vocab_check = { label: 'Vocabulary', scored: false, skill: 'vocabulary', instr: 'Which words do you know?', instr_es: 'Marca las palabras que ya conoces. Toca ▶ para escuchar.',
  steps: () => [{}],
  render(st, ctx) {
    const ws = P.L.targetWords || [];
    ctx.el.innerHTML = ws.map(w => `<div class="card row">${img(w.img, w.word).replace('<img', '<img style="width:64px;height:64px;border-radius:10px;object-fit:cover"')}
    <div class="sp"><b>${esc(w.word)}</b></div>${playBtn(w.audio, 1)}
    <button class="btn ${S.known[w.id] ? '' : 'gh'}" data-k="${esc(w.id)}" style="min-height:0;padding:8px 14px">${S.known[w.id] ? '✔ La conozco' : 'La conozco'}</button></div>`).join('');
    $$('[data-k]', ctx.el).forEach(b => b.onclick = () => { const k = b.dataset.k; S.known[k] = !S.known[k]; save(); b.classList.toggle('gh', !S.known[k]); b.textContent = S.known[k] ? '✔ La conozco' : 'La conozco'; });
    ctx.foot([{ label: 'Continuar', fn: ctx.practice }]);
  } };
// 2 · Diálogo animado (escena + preguntas)
T.dialogue = { label: 'Dialogue', skill: 'listening', instr: 'Watch and listen.', instr_es: 'Mira y escucha la conversación.',
  steps: ex => [{ watch: true, max: 0 }].concat((ex.questions || []).map((item, i) => ({ item, i }))),
  render(st, ctx) {
    const ex = st.ex;
    if (!st.watch) {
      ctx.el.innerHTML = `<div class="row" style="justify-content:center;margin-bottom:8px">${playBtn(ex.audio, 1, 'Escuchar el diálogo')}<span class="sm mu">Escucha otra vez</span></div>`;
      return mc(ctx, st.item, `<div class="say">${esc(st.item.q)}</div>`);
    }
    const ls = ex.lines, sides = [...new Set(ls.map(l => l.who))];
    ctx.el.innerHTML = `<div class="pic wide">${img(ex.scene, ex.alt)}</div>
    <div class="row" style="justify-content:center"><button class="btn alt" id="pl">${ICON.play.replace('<svg', '<svg width="20" height="20" fill="currentColor"')} Play</button><label class="row sm"><input type="checkbox" id="tr" checked> Ver texto</label></div>
    <div class="dlg">${ls.map(l => bubble(l, sides.indexOf(l.who) % 2)).join('')}</div>`;
    // Sin audio por línea: cada línea aparece en proporción a su largo (o en su segundo "t", si lo trae)
    const lines = $$('.ln', ctx.el), tot = ls.reduce((a, l) => a + l.text.length + 8, 0);
    let starts = [], acc = 0; ls.forEach(l => { starts.push(l); l._f = acc / tot; acc += l.text.length + 8; });
    let showN = -1; const show = all => lines.forEach((e, k) => e.classList.toggle('on', all || k <= showN));
    $('#tr', ctx.el).onchange = e => $('.dlg', ctx.el).hidden = !e.target.checked;
    const tick = () => { if (!AU.duration) return; const now = AU.currentTime;
      showN = starts.filter(l => (l.t ?? l._f * AU.duration) <= now + .15).length - 1; lines.forEach((e, k) => { e.classList.toggle('on', k <= showN); e.classList.toggle('now', k === showN); }); };
    $('#pl', ctx.el).onclick = async () => {
      showN = -1; show(false); AU.addEventListener('timeupdate', tick);
      await play(ex.audio, $('#pl', ctx.el)); AU.removeEventListener('timeupdate', tick);
      showN = lines.length; show(true); lines.forEach(e => e.classList.remove('now'));
      ctx.foot([{ label: 'Play again', cls: 'gh', fn: () => $('#pl', ctx.el).click() }, { label: 'Continuar', fn: ctx.practice }]);
    };
    ctx.foot([{ label: 'Continuar', cls: 'gh', fn: ctx.practice }]);
  } };
// 3 · Escucha y elige
T.listen_choose = { label: 'Listen and choose', skill: 'listening', instr: 'Listen and choose.', instr_es: 'Escucha y elige la respuesta.',
  steps: perItem, render(st, ctx) { mc(ctx, st.item, listenBox(st.item.audio, true, ctx) + (st.item.q ? `<div class="say">${esc(st.item.q)}</div>` : ''), st.item.options.length <= 2 ? 'two' : ''); } };
// 4 · Imagen y opción
T.image_choice = { label: 'Picture', skill: 'vocabulary', instr: 'Look at the picture. Choose the answer.', instr_es: 'Mira la imagen y elige.',
  steps: perItem, render(st, ctx) { mc(ctx, st.item, `<div class="pic">${img(st.item.img, st.item.alt)}</div>${st.item.q ? `<div class="say">${esc(st.item.q)}</div>` : ''}`); } };
// 5 · Dictado: "Good ___, Valentina." (un ___ por respuesta)
T.dictation = { label: 'Dictation', skill: 'listening', instr: 'Listen and write the missing word.', instr_es: 'Escucha y escribe la palabra que falta.',
  steps: perItem,
  render(st, ctx) {
    const it = st.item, ans = [].concat(it.answer); let n = 0;
    const gaps = ans.map((a, k) => ({ answer: a, accept: (it.accept || [])[k] ? [].concat(it.accept[k]) : [] }));
    ctx.el.innerHTML = listenBox(it.audio, true, ctx) + `<div class="card text c">${esc(it.text).replace(/_{3,}/g, () => `[[${++n}]]`).replace(/\[\[(\d+)\]\]/g, m => gapsText(m, gaps))}</div>`;
    $('.gapin', ctx.el)?.focus(); ctx.el.onkeydown = e => e.key === 'Enter' && checkGaps(ctx, gaps, it);
    gapsFoot(ctx, gaps, it);
  } };
// 6 · Completar el diálogo (elige la línea que falta)
T.dialogue_fill = { label: 'Complete the dialogue', skill: 'grammar', instr: 'Complete the conversation.', instr_es: 'Completa la conversación.',
  steps: perItem,
  render(st, ctx) {
    const it = st.item, sides = [...new Set(it.lines.map(l => l.who))];
    mc(ctx, it, `<div class="dlg">${it.lines.map(l => bubble(l, sides.indexOf(l.who) % 2, /_{3,}/.test(l.text) ? esc(l.text).replace(/_{3,}/, '<span class="gap">?</span>') : null).replace('class="ln', 'class="ln on')).join('')}</div>`);
  } };
// 7 · Ordenar palabras
T.word_order = { label: 'Word order', skill: 'grammar', instr: 'Put the words in order.', instr_es: 'Ordena las palabras para formar la frase.',
  steps: perItem,
  render(st, ctx) {
    const it = st.item, tiles = shuffle(it.tiles.map((t, k) => ({ t, k })));
    ctx.el.innerHTML = `${it.audio ? listenBox(it.audio, false, ctx) : ''}<div class="tiles" id="ans" aria-label="Tu frase"></div><div class="tiles" id="bank" style="border-style:solid">${tiles.map(x => `<button class="tile" data-k="${x.k}">${esc(x.t)}</button>`).join('')}</div>`;
    const ans = $('#ans', ctx.el), bank = $('#bank', ctx.el);
    bank.onclick = e => { const b = e.target.closest('.tile'); if (!b || b.classList.contains('used')) return; b.classList.add('used'); const c = b.cloneNode(true); c.classList.remove('used'); ans.append(c); };
    ans.onclick = e => { const b = e.target.closest('.tile'); if (!b) return; $(`.tile[data-k="${b.dataset.k}"]`, bank).classList.remove('used'); b.remove(); };
    ctx.foot([{ label: ctx.test ? 'Siguiente' : 'Comprobar', fn: () => {
      const said = $$('.tile', ans).map(b => b.textContent).join(' ');
      const ok = [it.answer].concat(it.accept || []).some(a => norm(a) === norm(said)) && $$('.tile', ans).length === it.tiles.length;
      ctx.check(ok ? 1 : 0, 1, { why: it.why_es, hint: it.hint_es, correct: it.answer }); } }]);
  } };
// 8 · Lectura con espacios (y base de Saber 11 partes 4 y 7)
const clozeR = numbered => function (st, ctx) {
  const it = st.item;
  ctx.el.innerHTML = `${it.title ? `<h3>${esc(it.title)}</h3>` : ''}${it.img ? `<div class="pic">${img(it.img, it.alt)}</div>` : ''}<div class="read text">${gapsText(esc(it.text), it.gaps, numbered)}</div>`;
  gapsFoot(ctx, it.gaps, it);
};
const gapSteps = ex => ex.items.map((item, i) => ({ item, i, max: item.gaps.length }));
T.reading_cloze = { label: 'Reading', skill: 'reading', instr: 'Read and complete the text.', instr_es: 'Lee y completa el texto.', steps: gapSteps, render: clozeR(false) };
// 9 · Formulario: campos como en un formulario real
T.form_fill = { label: 'Form', skill: 'writing', instr: 'Complete the form.', instr_es: 'Llena el formulario.',
  steps: ex => ex.items.map((item, i) => ({ item, i, max: item.fields.length })),
  render(st, ctx) {
    const it = st.item;
    ctx.el.innerHTML = `${it.audio ? listenBox(it.audio, true, ctx) : ''}${it.text ? `<div class="read">${esc(it.text)}</div>` : ''}
    <div class="card form"><h3>${esc(it.title || 'Form')}</h3>${it.fields.map((f, k) => `<label for="f${k}">${esc(f.label)}</label>${f.long ? `<textarea id="f${k}" data-f="${k}" rows="3"></textarea>` : `<input id="f${k}" data-f="${k}" type="text" placeholder="${esc(f.placeholder || '')}" autocomplete="off">`}`).join('')}</div>`;
    ctx.foot([{ label: ctx.test ? 'Siguiente' : 'Comprobar', fn: () => {
      let got = 0; const right = [];
      $$('[data-f]', ctx.el).forEach(e => { const f = it.fields[+e.dataset.f], v = e.value.trim();
        const ok = f.answer == null ? v.length >= (f.min || 1) : [f.answer].concat(f.accept || []).some(a => norm(a) === norm(v));
        if (ok) got++; if (f.answer != null) right.push(`${f.label}: ${f.answer}`); if (!ctx.test) e.classList.add(ok ? 'ok' : 'no'); e.style.borderColor = ctx.test ? '' : ok ? 'var(--em)' : 'var(--no)'; });
      ctx.check(got, it.fields.length, { why: it.why_es, hint: it.hint_es, correct: right.join(' · ') }); } }]);
  } };
// 10 · Pronunciación: escucha, graba y compara
T.pronunciation = { label: 'Pronunciation', skill: 'pronunciation', instr: 'Listen. Then say it.', instr_es: 'Escucha el modelo y repite la frase.',
  steps: perItem,
  render(st, ctx) {
    const it = st.item;
    ctx.el.innerHTML = `<div class="card c"><p style="font-size:1.5rem;font-weight:700;margin:.2em 0">${esc(it.text)}</p>${it.es ? `<p class="mu">${esc(it.es)}</p>` : ''}
    <div class="listen">${playBtn(it.audio)}<span class="sm mu">Modelo</span><button class="play" id="rec" aria-label="Grabar" style="background:var(--dg);color:#fff">${ICON.mic}</button><span class="sm mu" id="rl">Toca y habla</span></div>
    <div id="res"></div></div>`;
    const rec = $('#rec', ctx.el), out = $('#res', ctx.el), rl = $('#rl', ctx.el);
    if (SR) {
      rec.onclick = async () => {
        stopAudio(); rec.classList.add('on'); rl.textContent = 'Te escucho…';
        try {
          const alts = await listen(), c = compare(it.text, alts), pct = Math.round(c.score * 100);
          out.innerHTML = `<div class="meter">${c.tokens.map((t, k) => `<span class="${c.marks[k] ? '' : 'miss'}">${esc(t)}</span>`).join('')}</div>
          <p><b>${pct} %</b> ${pct >= 80 ? '· ¡Muy bien!' : pct >= 50 ? '· Casi. Practica las palabras subrayadas.' : '· Escucha el modelo y vuelve a intentarlo.'}</p>${c.said ? `<p class="sm mu">Entendí: "${esc(c.said)}"</p>` : ''}`;
          P.res[P.cur] = (!P.res[P.cur] || c.score > P.res[P.cur].got) ? { got: c.score, max: 1, skill: st.skill } : P.res[P.cur];
          ctx.foot([{ label: 'Otra vez', cls: 'gh', fn: () => rec.click() }, { label: 'Continuar', fn: next }]);
        } catch (e) {
          out.innerHTML = `<p class="sm">${e === 'not-allowed' ? 'Necesito permiso para usar el micrófono.' : 'No pude escucharte. Intenta otra vez.'}</p>`;
        }
        rec.classList.remove('on'); rl.textContent = 'Toca y habla';
      };
    } else if (navigator.mediaDevices && window.MediaRecorder) {
      // Sin reconocimiento de voz (Firefox, algunos iPhone): grabar y comparar, con autoevaluación
      let mr, chunks = [];
      rec.onclick = async () => {
        if (mr && mr.state === 'recording') return mr.stop();
        try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); stopAudio(); mr = new MediaRecorder(s); chunks = [];
          mr.ondataavailable = e => chunks.push(e.data);
          mr.onstop = () => { s.getTracks().forEach(t => t.stop()); rec.classList.remove('on'); rl.textContent = 'Toca y habla';
            const url = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })); out.innerHTML = `<p>Escúchate y compara con el modelo.</p><audio controls src="${url}"></audio>
            <div class="row" style="justify-content:center;margin-top:10px"><button class="btn gh" data-s="0">Debo practicar</button><button class="btn" data-s="1">Me salió bien</button></div>`;
            $$('[data-s]', out).forEach(b => b.onclick = () => { P.res[P.cur] = { got: 0, max: 0, practice: true }; next(); }); };
          mr.start(); rec.classList.add('on'); rl.textContent = 'Grabando… toca para parar';
        } catch { out.innerHTML = '<p class="sm">No tengo acceso al micrófono. Repite la frase en voz alta y continúa.</p>'; ctx.foot([{ label: 'Continuar', fn: ctx.practice }]); }
      };
    } else { rec.hidden = true; rl.textContent = 'Repite en voz alta'; }
    // Saltar no castiga (puede no haber micrófono); la pantalla cuenta solo si el estudiante habló
    ctx.foot([{ label: 'Saltar', cls: 'gh', fn: ctx.practice }]);
  } };
// 11 · Speaking final: conversación con ramas
T.speaking = { label: 'Speaking', skill: 'speaking', instr: 'Talk with the characters.', instr_es: 'Conversa: elige o di tu respuesta.',
  steps: ex => [{ max: ex.nodes.filter(n => n.options.some(o => o.ok)).length }],
  render(st, ctx) {
    const ex = st.ex, nodes = Object.fromEntries(ex.nodes.map(n => [n.id, n])), firstTry = {}; let got = 0;
    ctx.el.innerHTML = `<div class="pic wide">${img(ex.scene, ex.alt)}</div>${ex.intro_es ? `<p class="mu">${md(ex.intro_es)}</p>` : ''}<div class="dlg" id="log"></div><div id="ch"></div>`;
    const log = $('#log', ctx.el), ch = $('#ch', ctx.el);
    const say = (l, me) => { log.insertAdjacentHTML('beforeend', me ? `<div class="ln on r"><div class="av" style="background:var(--or)">${esc(S.name.slice(0, 1))}</div><div class="bub"><b>${esc(S.name)}</b>${esc(l)}</div></div>` : bubble(l, 0).replace('class="ln', 'class="ln on')); log.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    const run = async id => {
      if (!ctx.alive()) return;
      const n = nodes[id]; ch.innerHTML = '';
      if (n.time) log.insertAdjacentHTML('beforeend', `<p class="c sm mu">🕘 ${esc(n.time)}</p>`);
      say(n); await play(n.audio); if (!ctx.alive()) return;
      ch.innerHTML = `${kOpts(n.options.map(o => o.text))}${SR ? `<div class="c"><button class="btn gh" id="sv">${ICON.mic} Decir mi respuesta</button></div>` : ''}`;
      const pick = async k => {
        const o = n.options[k]; ch.innerHTML = ''; say(o.text, 1);
        if (!(n.id in firstTry)) { firstTry[n.id] = !!o.ok; if (o.ok) got++; }
        if (o.reply) { say(o.reply); await play(o.reply.audio); if (!ctx.alive()) return; }
        if (o.fb_es) { log.insertAdjacentHTML('beforeend', `<p class="say sm" style="border-color:${o.ok ? 'var(--em)' : 'var(--no)'}">${md(o.fb_es)}</p>`); }
        if (o.next === 'end') return end();
        if (o.next) return run(o.next);
        ch.innerHTML = '<p class="c"><button class="btn alt" id="again">Intenta otra vez</button></p>'; $('#again', ch).onclick = () => run(n.id);
      };
      $$('.opt', ch).forEach(b => b.onclick = () => pick(+b.dataset.o));
      const sv = $('#sv', ch); if (sv) sv.onclick = async () => { sv.disabled = true; sv.textContent = 'Te escucho…';
        try { const alts = await listen(); let best = -1, bs = 0;
          n.options.forEach((o, k) => alts.forEach(a => { const s = compare(o.text, [a]).score; if (s > bs) { bs = s; best = k; } }));
          if (bs >= .5) pick(best); else { toast('No te entendí bien. Inténtalo otra vez o toca una opción.'); sv.disabled = false; sv.innerHTML = `${ICON.mic} Decir mi respuesta`; }
        } catch { toast('No pude usar el micrófono. Toca una opción.'); sv.disabled = false; sv.innerHTML = `${ICON.mic} Decir mi respuesta`; } };
    };
    const end = () => { ch.innerHTML = ''; ctx.check(got, st.max, { title: got >= st.max ? '✔ ¡Conversación perfecta!' : `Conversación terminada · ${got} de ${st.max} turnos al primer intento`, why: ex.end_es, hint: ex.hint_es }); };
    ctx.foot([]); run(ex.start || ex.nodes[0].id);
  } };

/* ---------- plantillas tipo Saber 11 (textos propios, no del ICFES) ---------- */
// Parte 1: relacionar 5 descripciones con 7 palabras (A–G, sobran 2)
T.s11_match = { part: 'Parte 1', skill: 'vocabulary', instr: 'Which word (A–G) matches each description? There are two extra words.', instr_es: '¿Qué palabra (A–G) corresponde a cada descripción? Sobran dos.',
  steps: ex => ex.items.map((item, i) => ({ item, i, max: item.descriptions.length })),
  render(st, ctx) {
    const it = st.item, gaps = it.answers.map(a => ({ options: it.words.map((_, k) => LET[k]), answer: a }));
    ctx.el.innerHTML = `<div class="card"><div class="mt"><div class="bank">${it.words.map((w, k) => `<span class="chip"><b>${LET[k]}</b> ${esc(w)}</span>`).join('')}</div>
    ${it.descriptions.map((d, k) => `<span><b>${k + 1}.</b> ${gapsText(`[[${k + 1}]]`, gaps)}</span><span>${esc(d)}</span>`).join('')}</div></div>`;
    gapsFoot(ctx, gaps, Object.assign({}, it, { why_es: it.why_es || it.descriptions.map((d, k) => `${k + 1} → ${LET[it.answers[k]]} (${it.words[it.answers[k]]})`).join(' · ') }));
  } };
// Parte 2: ¿dónde se ve este aviso? (3 opciones)
T.s11_notice = { part: 'Parte 2', skill: 'reading', instr: 'Where can you see this notice?', instr_es: '¿Dónde puedes ver este aviso?',
  steps: perItem, render(st, ctx) { mc(ctx, st.item, `<div class="notice">${esc(st.item.notice)}</div>`); } };
// Parte 3: completar una conversación corta (3 opciones)
T.s11_conversation = { part: 'Parte 3', skill: 'reading', instr: 'Complete the conversation.', instr_es: 'Elige la respuesta que completa la conversación.',
  steps: perItem, render(st, ctx) { mc(ctx, st.item, `<div class="dlg">${bubble({ who: st.item.who || 'a', text: st.item.say }, 0).replace('class="ln', 'class="ln on')}<div class="ln on r"><div class="av" style="background:var(--or)">?</div><div class="bub"><span class="gap">?</span></div></div></div>`); } };
// Parte 4: texto con espacios, gramática (3 opciones)
T.s11_cloze_grammar = { part: 'Parte 4', skill: 'grammar', instr: 'Read the text. Choose the right word for each space.', instr_es: 'Lee el texto y elige la palabra correcta para cada espacio.', steps: gapSteps, render: clozeR(true) };
// Partes 5 y 6: comprensión literal (3 opciones) e inferencial (4 opciones). Una pantalla por pregunta, con el texto
const readQ = { steps: ex => ex.items.flatMap((item, i) => item.questions.map((q, j) => ({ item: q, text: item, i, j }))),
  render(st, ctx) { const tx = st.text; mc(ctx, st.item, `<details class="card" ${st.j === 0 ? 'open' : ''}><summary><b>${esc(tx.title || 'Text')}</b> <span class="sm mu">(toca para ver u ocultar)</span></summary>${tx.img ? `<div class="pic">${img(tx.img, tx.alt)}</div>` : ''}<div class="read">${esc(tx.text)}</div></details><div class="say">${st.j + 1}. ${esc(st.item.q)}</div>`); } };
T.s11_literal = Object.assign({ part: 'Parte 5', skill: 'reading', instr: 'Read the text and answer the questions.', instr_es: 'Lee el texto y responde. La respuesta está en el texto.' }, readQ);
T.s11_inferential = Object.assign({ part: 'Parte 6', skill: 'reading', instr: 'Read the text and answer the questions.', instr_es: 'Lee el texto y responde. Piensa en lo que el texto quiere decir.' }, readQ);
// Parte 7: texto con espacios, gramática y léxico (4 opciones)
T.s11_cloze_lexis = { part: 'Parte 7', skill: 'vocabulary', instr: 'Read the text. Choose the right word for each space.', instr_es: 'Lee el texto y elige la palabra correcta para cada espacio.', steps: gapSteps, render: clozeR(true) };

/* ---------- enrutador ---------- */
async function route() {
  const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!S.name) return R.welcome();
  try {
    const [r, a, b, c] = p;
    if (!r) return await R.level();
    if (r === 'play') return await R_play(a, b, c);
    if (R[r]) return await R[r](a, b, c);
    location.hash = '#/';
  } catch (e) { console.error(e); view(`<div class="card"><h2>No pude abrir esta pantalla</h2><p>Puede que falte un archivo o que estés sin conexión y esta parte no esté descargada.</p><a class="btn" href="#/">Volver al inicio</a></div>`); }
}
addEventListener('hashchange', route);

/* ---------- arranque y service worker ---------- */
applySettings();
unit('u1').then(un => Object.assign(CH, un.characters || {})).catch(() => { }).finally(route);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const ask = w => toast('Nueva versión disponible.', 'Actualizar', () => w.postMessage('skip'), 0);
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); }); });
  }).catch(() => { });
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
