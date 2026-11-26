/**
 * Profilo criminale: il giocatore dichiara qual è il suo nel gioco (uno dei cinque tipi di `mec-profilo-criminale.profileTypes`).
 * Si sceglie in Home, si salva nei progressi (`state.crime`) e la banda lo vede accanto al nick.
 * Non si calcola da niente: è quello che il gioco mostra a lui.
 */
import { db } from '../data.js';
import * as progress from '../store/progress.js';
import { esc } from '../ui/dom.js';
import { showSheet, closeSheet } from '../ui/sheet.js';

const MEC = 'mec-profilo-criminale';
export const types = () => (db.meccaniche || []).find((m) => m.id === MEC)?.profileTypes || [];
export const typeOf = (id) => types().find((t) => t.id === id) || null;
export const mine = () => typeOf(progress.get().crime);
/** Ore di gioco dichiarate (state.playHours): le legge dal menu Statistiche del gioco e le scrive qui; la banda le vede */
export const hours = (st = progress.get()) => Math.max(0, Math.round(Number(st.playHours) || 0));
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
export function tag(id) {
  const t = typeOf(id); if (!t) return '';
  return `<span class="crimtag" style="--c:${esc(t.color)}">${devil(t, 16)}<span class="crimtag__t">${esc(t.name)}</span></span>`;
}

/** Riquadro della Home */
export function homeCard() {
  const list = types(); if (!list.length) return '';
  const cur = mine();
  return `<section class="crim" id="profilo-criminale">
      <div class="profile__head"><span class="kicker kicker--accent">Profilo criminale</span><button type="button" class="info-btn" data-crim-info aria-label="Come funzionano profilo criminale e tempo di gioco">i</button></div>
      <div class="crim__grid" role="radiogroup" aria-label="Il tuo profilo criminale">${list.map((t) => `<button type="button" class="crim__opt ${cur?.id === t.id ? 'is-on' : ''}" role="radio" aria-checked="${cur?.id === t.id}" data-crime="${esc(t.id)}" style="--c:${esc(t.color)}">${devil(t, 34)}<b>${esc(t.name)}</b></button>`).join('')}</div>
      <p class="small crim__say">${cur ? `<b>${esc(cur.name)}.</b> ${esc(cur.short)} La banda lo vede accanto al tuo nome.` : 'Qual è il tuo nel gioco? Toccalo: la banda lo vede accanto al tuo nome.'}</p>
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

export function bind(root, rerender) {
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-crim-info]')) { infoSheet(); return; }
    const h = e.target.closest('[data-hours]');
    if (h) { setHours(hours() + Number(h.dataset.hours)); rerender(); return; }
    if (e.target.closest('[data-hours-edit]')) {
      const body = document.createElement('form'); body.className = 'crim__form';
      body.innerHTML = `<p class="small muted">Lo trovi nel gioco, in Statistiche › Tempo di gioco. Scrivi solo le ore.</p><label class="field"><span>Ore di gioco</span><input class="input" name="h" type="number" inputmode="numeric" min="0" max="9999" step="1" value="${hours() || ''}" enterkeyhint="done"></label><button class="btn btn--accent btn--block" type="submit">Salva</button>`;
      body.addEventListener('submit', (ev) => { ev.preventDefault(); setHours(body.h.value); closeSheet(); rerender(); });
      showSheet({ title: 'Tempo di gioco', body }); setTimeout(() => body.h.focus(), 250); return; }
    const b = e.target.closest('[data-crime]'); if (!b) return;
    const id = b.dataset.crime;
    progress.update((s) => { if (s.crime === id) delete s.crime; else s.crime = id; s.crimeAt = new Date().toISOString(); });
    rerender();
  });
}
