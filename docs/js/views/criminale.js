/**
 * Profilo criminale: il giocatore dichiara qual è il suo nel gioco (uno dei cinque tipi di `mec-profilo-criminale.profileTypes`).
 * Si sceglie in Home, si salva nei progressi (`state.crime`) e la banda lo vede accanto al nick.
 * Non si calcola da niente: è quello che il gioco mostra a lui.
 */
import { db } from '../data.js';
import * as progress from '../store/progress.js';
import { esc } from '../ui/dom.js';
import * as spoiler from '../spoiler.js';
import { showSheet, closeSheet } from '../ui/sheet.js';

const MEC = 'mec-profilo-criminale';
export const types = () => (db.meccaniche || []).find((m) => m.id === MEC)?.profileTypes || [];
export const typeOf = (id) => types().find((t) => t.id === id) || null;
/** Dal capitolo 2 Jason e Lucia possono avere due profili diversi (Mike, 26/11). Si salva tutto in `state.crime`:
 *  «professionale» = lo stesso per tutti e due; «professionale|folle» = Jason|Lucia. Così la banda lo riceve senza toccare Supabase. */
export const pair = (v) => { const [j, l] = String(v || '').split('|'); return { jason: j || '', lucia: (l ?? j) || '' }; };
const join = (j, l) => (j === l ? j : `${j}|${l}`);
export const isSplit = (v) => { const p = pair(v); return !!p.jason && !!p.lucia && p.jason !== p.lucia; };
export const mine = () => typeOf(pair(progress.get().crime).jason);
const WHO = [['jason', 'Jason'], ['lucia', 'Lucia']];
// Jason e Lucia senza lettere né avatar (scelta di Mike dal menabò del 26/11, alternativa 8): due diavoletti accostati,
// il primo è sempre Jason, il secondo Lucia. Dove c'è spazio (confronto) sotto ci sono i due nomi dei profili.
// Solo nel riquadro della Home (dove rosa e verde acqua non vogliono dire altro): J verde acqua e L rosa in un cerchio, come piace a Mike
const jl = (w, cls = '') => `<span class="crimjl crimjl--${w} ${cls}" role="img" aria-label="${w === 'jason' ? 'Jason' : 'Lucia'}">${w === 'jason' ? 'J' : 'L'}</span>`;
const duo = (a, b, size) => `<span class="crimduo2" style="--s:${size}px">${devil(a, size)}${devil(b, size)}</span>`;
let who = 'jason', seenSplit = false;
/** Ore di gioco dichiarate (state.playHours): le legge dal menu Statistiche del gioco e le scrive qui; la banda le vede */
export const hours = (st = progress.get()) => Math.max(0, Math.round(Number(st.playHours) || 0));
/** Il foglio per scrivere le ore di gioco (si apre dalla Home, dal banner «da fare» e dal confronto della banda) */
export function openHours(rerender) {
  const body = document.createElement('form'); body.className = 'crim__form';
  body.innerHTML = `<p class="small muted">Lo trovi nel gioco, in Statistiche › Tempo di gioco. Scrivi solo le ore.</p><label class="field"><span>Ore di gioco</span><input class="input" name="h" type="number" inputmode="numeric" min="0" max="9999" step="1" value="${hours() || ''}" enterkeyhint="done"></label><button class="btn btn--accent btn--block" type="submit">Salva</button>`;
  body.addEventListener('submit', (ev) => { ev.preventDefault(); setHours(body.h.value); closeSheet(); rerender?.(); });
  showSheet({ title: 'Tempo di gioco', body }); setTimeout(() => body.h.focus(), 250);
}
const setHours = (v) => progress.update((s) => { const n = Math.max(0, Math.min(9999, Math.round(Number(v) || 0))); if (n) s.playHours = n; else delete s.playHours; s.playHoursAt = new Date().toISOString(); });

/** Il diavoletto del gioco, ricalcato dal menu (foto di Mike, 27/11): ogni profilo ha il suo colore e la sua faccia.
 *  Professionale giallo chiaro e impassibile, Senza scrupoli arancione e accigliato, Violento viola a denti stretti,
 *  Folle azzurro chiaro, senza bocca, con gli occhi stretti e maligni color magenta; Oltre ogni redenzione blu a placche crepate, occhi scuri a fessura. */
const INK = '#2a1d2e';
const FACES = {
  professionale: `<path d="M7.3 11.300h3.200M13.5 11.300h3.2" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/><circle cx="9" cy="13" r=".9" fill="${INK}"/><circle cx="15" cy="13" r=".9" fill="${INK}"/><path d="M9.6 16.800h4.8" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`,
  'senza-scrupoli': `<path d="M7 10.400l3.4 1.500M17 10.400l-3.4 1.5" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/><circle cx="9.2" cy="13.2" r=".95" fill="${INK}"/><circle cx="14.8" cy="13.2" r=".95" fill="${INK}"/><path d="M9.3 17.300q2.7-1.7 5.4 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`,
  violento: `<path d="M6.8 10.200l3.7 1.900M17.2 10.200l-3.7 1.9" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/><path d="M8 13.300l2.4.5M16 13.300l-2.4.5" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/><rect x="8.3" y="15.3" width="7.4" height="2.7" rx=".7" fill="#fff" stroke="${INK}" stroke-width=".9"/><path d="M10.150 15.300v2.700M12 15.300v2.700M13.850 15.300v2.7" stroke="${INK}" stroke-width=".7"/>`,
  folle: `<path d="M6.6 11.2q2.6.1 4.2 2.5q-2.8.6-4.2-2.5zM17.4 11.2q-2.6.1-4.2 2.5q2.8.6 4.2-2.5z" fill="#c2188f"/><path d="M6.6 11.2q2.6.1 4.2 2.5M17.4 11.2q-2.6.1-4.2 2.5" fill="none" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/>`,
  'oltre-ogni-redenzione': `<path d="M12 5.9v4.2M12 10.1q-2.6.3-4.9-1.900M12 10.100q2.6.300 4.9-1.900M12 10.100v3.200M5 15.200q2.3.500 4 2.600M19 15.200q-2.3.500-4 2.600M9 17.800q3 1.5 6 0M12 18.500v2.4" fill="none" stroke="#1d4868" stroke-width=".85" stroke-linecap="round"/><path d="M6.7 11.700q2.3.200 3.8 2.200q-2.6.700-3.8-2.200zM17.3 11.700q-2.3.200-3.8 2.200q2.6.700 3.8-2.200z" fill="${INK}"/><path d="M8.3 12.700l1.3.9M15.7 12.700l-1.3.9" stroke="#bfe6ff" stroke-width=".6" stroke-linecap="round"/>`,
};
export function devil(t, size = 22) {
  const horns = esc(t.horns || t.color);
  return `<svg class="devil" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4.7 10.800C3 8.7 2.6 6.4 3.2 4.500c1.7.6 3.3 1.9 4.3 3.500zM19.3 10.800c1.7-2.1 2.1-4.4 1.5-6.3-1.7.6-3.3 1.9-4.3 3.500z" fill="${horns}"/>
    <circle cx="12" cy="13.4" r="7.6" fill="${esc(t.color)}" stroke="${horns}" stroke-width=".8"/>${FACES[t.id] || FACES.professionale}</svg>`;
}

/** Etichetta piccola (classifica della banda, confronto): diavoletto + nome */
export function tag(v) {
  const p = pair(v), a = typeOf(p.jason), b = typeOf(p.lucia);
  if (a && b && a.id !== b.id) return `<span class="crimtag2" title="Jason: ${esc(a.name)} · Lucia: ${esc(b.name)}" aria-label="Jason ${esc(a.name)}, Lucia ${esc(b.name)}">${duo(a, b, 22)}</span>`;
  const t = a || b; if (!t) return '';
  return `<span class="crimtag" style="--c:${esc(t.color)}">${devil(t, 16)}<span class="crimtag__t">${esc(t.name)}</span></span>`;
}
/** Per il confronto della banda: i diavoletti grandi e sotto i nomi dei profili (`mirror` = colonna di destra) */
export function tagLong(v, mirror = false) {
  const p = pair(v), a = typeOf(p.jason), b = typeOf(p.lucia); if (!a && !b) return '';
  const same = !a || !b || a.id === b.id, t = a || b;
  return `<span class="crimcmp ${mirror ? 'crimcmp--r' : ''}">${same ? devil(t, 34) : duo(a, b, 34)}<small>${same ? esc(t.name) : `${esc(a.name)} · ${esc(b.name)}`}</small></span>`;
}

/** Riquadro della Home */
export function homeCard() {
  const list = types(); if (!list.length) return '';
  const st = progress.get(), p = pair(st.crime), split = isSplit(st.crime);
  if (split) seenSplit = true;
  const canSplit = seenSplit || spoiler.reachedAct() >= 2;   // nel capitolo 1 c'è un profilo solo: niente scelta in più
  // Dal capitolo 2 si scelgono separatamente, uno e poi l'altro (Mike, 26/11); nel capitolo 1 il profilo è uno solo
  const w = canSplit ? who : 'both';
  const on = (id) => p.jason === id || p.lucia === id;
  const marks = (id) => (canSplit ? `${p.jason === id ? jl('jason', 'crimjl--mark') : ''}${p.lucia === id ? jl('lucia', 'crimjl--mark crimjl--r') : ''}` : '');
  const a = typeOf(p.jason), b = typeOf(p.lucia);
  const say = canSplit ? '' : (!a ? 'Qual è il tuo nel gioco? Toccalo: la banda lo vede accanto al tuo nome.' : '');
  return `<section class="crim" id="profilo-criminale" data-crim-w="${w}">
      <div class="profile__head"><span class="kicker kicker--accent">Profilo criminale</span><button type="button" class="info-btn" data-crim-info aria-label="Come funzionano profilo criminale e tempo di gioco">i</button></div>
      ${canSplit ? `<div class="crim__who" role="tablist" aria-label="Di chi è il profilo">${WHO.map(([k, l]) => { const t = typeOf(p[k]); return `<button type="button" role="tab" aria-selected="${w === k}" data-crim-who="${k}">${jl(k)}<span>${l}<small>${t ? esc(t.name) : 'da scegliere'}</small></span></button>`; }).join('')}</div>` : ''}
      <div class="crim__grid" role="radiogroup" aria-label="Il profilo criminale">${list.map((t) => `<button type="button" class="crim__opt ${on(t.id) ? 'is-on' : ''}" role="radio" aria-checked="${on(t.id)}" data-crime="${esc(t.id)}" style="--c:${esc(t.color)}">${marks(t.id)}${devil(t, 34)}<b>${esc(t.name)}</b></button>`).join('')}</div>
      ${say ? `<p class="small crim__say">${say}</p>` : ''}
      <div class="crim__time"><span class="crim__timel"><svg aria-hidden="true"><use href="#i-clock"/></svg>Tempo di gioco</span>
        <span class="pstep pstep--time"><button type="button" data-hours="-1" aria-label="Un'ora in meno">−</button><button type="button" class="crim__hours" data-hours-edit aria-label="Scrivi le ore">${hours() ? `<b>${hours()}</b> h` : '<span>tocca per scrivere</span>'}</button><button type="button" data-hours="1" aria-label="Un'ora in più">+</button></span></div>
    </section>`;
}

/** La «i» del riquadro: poche righe, non la scheda intera (Mike, 26/11: «è la Divina Commedia») */
function infoSheet() {
  const q = (db.meccaniche || []).find((m) => m.id === MEC)?.quick || {};
  const body = document.createElement('div'); body.className = 'criminfo';
  body.innerHTML = `<h3 class="fsec__t">Profilo criminale</h3><p>${esc(q.what || '')}</p>
    <ul class="criminfo__list">${types().map((t) => `<li>${devil(t, 26)}<span><b>${esc(t.name)}</b> ${esc(t.short)}</span></li>`).join('')}</ul>
    ${q.where ? `<p class="small muted">${esc(q.where)}</p>` : ''}
    ${(q.playTime || []).length ? `<h3 class="fsec__t">Tempo di gioco: dove lo trovi</h3><ol class="steps">${q.playTime.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${q.playTimeNote ? `<p class="small muted">${esc(q.playTimeNote)}</p>` : ''}` : ''}
    <div class="actions" style="margin-bottom:0"><a class="btn btn--ghost" href="#/meccaniche/${MEC}">Scheda completa del profilo</a></div>`;
  body.addEventListener('click', (e) => { if (e.target.closest('a')) setTimeout(() => document.querySelector('.sheet-backdrop')?.click(), 0); });
  showSheet({ title: 'Come funziona', body });
}

/** Ridisegna solo il riquadro: ridisegnare tutta la pagina faceva sfarfallare le foto dei personaggi sotto (Mike, 26/11) */
const repaint = () => { const el = document.getElementById('profilo-criminale'); if (!el) return false; const t = document.createElement('template'); t.innerHTML = homeCard(); el.replaceWith(t.content.firstElementChild); return true; };

export function bind(root, rerender0) {
  const rerender = () => { if (!repaint()) rerender0(); };
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-crim-info]')) { infoSheet(); return; }
    const h = e.target.closest('[data-hours]');
    if (h) { setHours(hours() + Number(h.dataset.hours)); rerender(); return; }
    if (e.target.closest('[data-hours-edit]')) { openHours(rerender); return; }
    const w = e.target.closest('[data-crim-who]');
    if (w) { who = w.dataset.crimWho; rerender(); return; }
    const b = e.target.closest('[data-crime]'); if (!b) return;
    const id = b.dataset.crime;
    const cur = document.getElementById('profilo-criminale')?.dataset.crimW || 'both';
    progress.update((s) => { const p = pair(s.crime);
      if (cur === 'jason') { p.jason = id; if (!p.lucia) p.lucia = id; } else if (cur === 'lucia') { p.lucia = id; if (!p.jason) p.jason = id; }
      else if (p.jason === id && p.lucia === id) { p.jason = ''; p.lucia = ''; } else { p.jason = id; p.lucia = id; }
      if (!p.jason && !p.lucia) delete s.crime; else s.crime = join(p.jason, p.lucia);
      s.crimeAt = new Date().toISOString();
      if (cur !== 'both') { s.checks = s.checks || {}; s.checks['crim:due'] = true; } });   // dal capitolo 2: il profilo doppio è stato guardato almeno una volta
    rerender();
  });
}
