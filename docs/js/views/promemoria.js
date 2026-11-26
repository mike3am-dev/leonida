/**
 * Promemoria (26/11): una riga sola in cima a Gioca, con una frase alla GTA, quando c'è qualcosa che vale la pena segnare.
 * Regole di Mike: delicati e discreti. Quindi: mai più di uno alla volta; legati a quello che hai fatto, non all'orologio
 * (tranne le missioni ferme); chiuso un promemoria, quello tace per 3 giorni e per mezza giornata non ne esce un altro;
 * si spengono da Impostazioni › Profilo (`settings.promemoria`). Le frasi stanno in docs/data/promemoria.json:
 * più varianti per la stessa cosa, scelte a caso ma ferme per tutta la giornata.
 */
import { db, byId } from '../data.js';
import * as progress from '../store/progress.js';
import * as cloud from '../store/cloud.js';
import { esc } from '../ui/dom.js';
import { vis } from './shared.js';
import { typeOf, pair } from './criminale.js';

import { key } from '../store/prova.js';
const KEY = key('leonida:promemoria'), DAY = 86400000;
const mem = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (m) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {} };
const on = () => progress.settings().promemoria !== false;
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** Tutti i promemoria che avrebbero senso adesso, dal più utile al meno */
export function candidates(st = progress.get(), now = Date.now()) {
  const out = [];
  const main = vis(db.missions || []), all = [...main, ...vis(db.sideMissions || [])];
  const done = all.filter((m) => st.missions?.[m.id]?.state === 'completata');
  const at = (m) => Date.parse(st.missions[m.id]?.at) || 0;
  const mainDone = main.filter((m) => st.missions?.[m.id]?.state === 'completata');
  const since = (iso) => done.filter((m) => at(m) > (Date.parse(iso) || 0)).length;
  const acts = db.acts || [];
  // 1. Il capitolo sta per chiudersi e ci sono cose che poi spariscono
  const cur = acts.find((a) => { const l = main.filter((m) => m.actId === a.id); return l.length && l.some((m) => st.missions?.[m.id]?.state) && !l.every((m) => st.missions?.[m.id]?.state === 'completata'); });
  if (cur) { const l = main.filter((m) => m.actId === cur.id), left = l.filter((m) => st.missions?.[m.id]?.state !== 'completata').length;
    const pend = all.filter((m) => m.actId === cur.id && m.missable && m.optional && st.missions?.[m.id]?.state !== 'completata').length + (cur.missables || []).filter((x, i) => !st.checks?.[`dnp:${cur.id}:${x.id || x.kind + i}`]).length;
    if (left <= 3 && pend > 0) out.push({ type: 'capitolo', vars: { cap: cur.number, n: pend }, href: '#/missioni' }); }
  // 2. Un trofeo che la storia ti ha già dato e non hai segnato
  const tro = vis(db.trophies || []).find((t) => !st.trophies?.[t.id] && ((t.missions || []).some((id) => st.missions?.[id]?.state === 'completata') || (t.chapterDone && (() => { const l = main.filter((m) => m.actId === t.chapterDone); return l.length && l.every((m) => st.missions?.[m.id]?.state === 'completata'); })())));
  if (tro) out.push({ type: 'trofeo', vars: { trofeo: tro.name }, href: '#/trofei' });
  // 3. Ore di gioco: hai segnato missioni senza aggiornarle (o non le hai mai scritte)
  if (st.playHoursAt) { const n = since(st.playHoursAt); if (n >= 3) out.push({ type: 'ore', vars: { n }, attr: 'data-hours-edit' }); }
  else if (!st.playHours && mainDone.length >= 3) out.push({ type: 'ore-mai', vars: {}, attr: 'data-hours-edit' });
  // 4. Profilo criminale: mai scelto, oppure scelto tante missioni fa
  if (!st.crime && mainDone.length >= 3) out.push({ type: 'profilo', vars: {}, href: '#/', scroll: 'profilo-criminale' });
  else if (st.crime && st.crimeAt) { const n = since(st.crimeAt); if (n >= 8) out.push({ type: 'profilo-vecchio', vars: { n, profilo: typeOf(pair(st.crime).jason)?.name || '' }, href: '#/', scroll: 'profilo-criminale' }); }
  // 5. Missioni ferme da giorni (l'unico a tempo: è una domanda, non un rimprovero)
  const last = done.reduce((a, m) => Math.max(a, at(m)), 0);
  if (last && mainDone.length < main.length) { const giorni = Math.floor((now - last) / DAY); if (giorni >= 3) out.push({ type: 'missioni', vars: { giorni }, href: '#/missioni' }); }
  // 6. Solo missioni: niente segnato in Progressi
  const others = Object.keys(st.collectibles || {}).length + Object.keys(st.owned || {}).length + Object.keys(st.checks || {}).filter((k) => /^(prog|sfida):/.test(k)).length;
  if (mainDone.length >= 6 && !others) out.push({ type: 'progressi', vars: {}, href: '#/progressi' });
  // 7. Progressi solo su questo telefono
  if (!cloud.account() && mainDone.length >= 5) out.push({ type: 'email', vars: {}, href: '#/impostazioni' });
  return out.filter((c) => db.promemoria?.[c.type]?.phrases?.length);
}

/** Quello da mostrare adesso (uno solo), oppure null */
export function current(now = Date.now()) {
  if (!on()) return null;
  const m = mem();
  if (m._quiet && now < m._quiet) return null;
  const c = candidates(progress.get(), now).find((x) => !(m[x.type] && now < m[x.type]));
  if (!c) return null;
  const def = db.promemoria[c.type], day = Math.floor(now / DAY);
  const text = def.phrases[hash(c.type + day) % def.phrases.length].replace(/\{(\w+)\}/g, (_, k) => esc(String(c.vars[k] ?? '')));
  return { ...c, text, action: def.action, stars: Math.max(1, Math.min(6, def.stars || 1)) };
}

/** Le sei stelle di sospetto del gioco: se ne accendono tante quanto è urgente il promemoria (da 4 in su diventano rosse) */
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.200-6.5L2.5 9.5l6.600-.9z"/></svg>';
const stars = (n) => `<span class="memo__stars ${n >= 4 ? 'is-hot' : ''}" role="img" aria-label="Urgenza ${n} su 6">${Array.from({ length: 6 }, (_, i) => `<i class="${i >= 6 - n ? 'is-on' : ''}">${STAR}</i>`).join('')}</span>`;

export function bannerHtml() {
  const c = current(); if (!c) return '';
  const go = `${esc(c.action)}<svg aria-hidden="true"><use href="#i-arrow"/></svg>`;
  const act = c.attr ? `<button type="button" class="memo__go" ${c.attr} data-memo-done="${esc(c.type)}">${go}</button>` : `<a class="memo__go" href="${c.href}" data-memo-done="${esc(c.type)}" ${c.scroll ? `data-memo-scroll="${esc(c.scroll)}"` : ''}>${go}</a>`;
  return `<aside class="memo" aria-label="Promemoria">${stars(c.stars)}<button type="button" class="memo__x" data-memo-x="${esc(c.type)}" aria-label="Non ora">×</button>
    <p class="memo__t">${c.text}</p>${act}</aside>`;
}

export function bind(root, rerender) {
  root.addEventListener('click', (e) => {
    const x = e.target.closest('[data-memo-x]');
    if (x) { const m = mem(), now = Date.now(); m[x.dataset.memoX] = now + 3 * DAY; m._quiet = now + DAY / 2; save(m); rerender(); return; }
    const g = e.target.closest('[data-memo-done]');
    if (g) { const m = mem(), now = Date.now(); m[g.dataset.memoDone] = now + DAY; m._quiet = now + DAY / 2; save(m);   // l'hai seguito: per oggi basta
      if (g.dataset.memoScroll) { e.preventDefault(); document.getElementById(g.dataset.memoScroll)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      if (g.tagName === 'BUTTON' || g.dataset.memoScroll) setTimeout(rerender, 400); }
  });
}
