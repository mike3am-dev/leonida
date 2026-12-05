/**
 * Soffiate della banda (3.1, idea di Fra Daniotti, 5/12): un consiglio lasciato alla banda su una missione, un'attività o un luogo.
 * Server: scripts/supabase/soffiate.sql. Si leggono una volta all'apertura (e dopo ogni invio), poi si ridisegna.
 * Spoiler: chi non è ancora arrivato al capitolo della voce la vede coperta; se l'autore dice che «rivela qualcosa» è coperta per tutti.
 * Si scopre col tocco (solo su questo telefono, per questa apertura). Le mie non sono mai coperte.
 * Spento «La vede la banda» diventa un appunto privato, come prima.
 */
import { db, byId, actNum } from '../data.js';
import * as cloud from '../store/cloud.js';
import * as progress from '../store/progress.js';
import * as spoiler from '../spoiler.js';
import { esc, relTime, toast } from '../ui/dom.js';
import { showSheet, closeSheet } from '../ui/sheet.js';

let rows = null, loading = null;
const open = new Set();
const HUE = ['#ff3d8b', '#2ec4b6', '#8b5cf6', '#ff8a3d', '#3b82f6', '#16a34a', '#e11d48'];
const hueOf = (n) => HUE[[...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % HUE.length];
const rerender = () => { document.dispatchEvent(new CustomEvent('leonida:rerender')); refreshSheets(); };
/** I blocchi dentro i fogli che salgono dal basso (attività) non li ridisegna la pagina: si aggiornano qui */
function refreshSheets() { document.querySelectorAll('.sheet [data-sf-block]').forEach((el) => { const k = el.dataset.sfBlock; const it = itemOf(k); el.outerHTML = it ? block(it) : block(null, { ids: k.split('|'), choices: (el.dataset.sfChoices || '').split('|').filter(Boolean).map((id) => ({ id })) }); }); }

export const all = () => rows || [];

/* ---------- La stessa cosa in più posti (Mike, 5/12) ----------
 * Il Dino Golf è un luogo, una riga di Sport, una curiosità di WAiNK: una soffiata scritta su uno dei tre si vede anche negli altri.
 * Si collegano le voci che hanno lo stesso «nome vero» (senza parole generiche come sfida, challenge, curiosità…). */
const pseudo = new Map();   // righe di Progressi (id = chiave della spunta): { id, name, href, _type: 'riga' }
export function registerRows(list) { list.forEach((r) => { if (r.id && !pseudo.has(r.id)) pseudo.set(r.id, { ...r, _type: 'riga', spoilerLevel: 0 }); }); }
export const itemOf = (id) => byId(id) || pseudo.get(id) || null;
const STOP = new Set(['sfida', 'sfide', 'challenge', 'curiosita', 'scultura', 'punto', 'interesse', 'di', 'del', 'della', 'dei', 'delle', 'da', 'la', 'il', 'lo', 'le', 'i', 'gli', 'un', 'una', 'e', 'a', 'al', 'the', 'of', 'golfistica', 'missione', 'scheda']);
const norm = (t) => String(t || '').split(' · ').pop().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const core = (t) => norm(t).split(' ').filter((w) => w && !STOP.has(w)).join(' ');
let pool = null; const relCache = new Map();
function poolOf() {
  if (pool) return pool;
  const L = [...(db.pois || []), ...(db.activities || []), ...(db.collectibles || []).filter((x) => x.categoryId !== 'cat-fauna'), ...(db.luoghi || []), ...(db.characters || []), ...(db.vehicles || []), ...(db.weapons || []), ...pseudo.values()];
  pool = L.map((x) => ({ id: x.id, c: core(x.title || x.name) })).filter((x) => x.c.length >= 5);
  return pool;
}
const wordIn = (a, b) => (' ' + b + ' ').includes(' ' + a + ' ');
/** Gli id che parlano della stessa cosa (lui compreso) */
export function related(id) {
  if (relCache.has(id)) return relCache.get(id);
  const it = itemOf(id), c = it ? core(it.title || it.name) : '', out = new Set([id]);
  if (c.length >= 5 && it?._type !== 'mission' && it?._type !== 'district') {
    const strong = c.includes(' ') || c.length >= 8;   // una parola sola corta («golf», «molo») collegherebbe troppo
    for (const p of poolOf()) { if (p.id === id) continue;
      if (p.c === c || (strong && p.c.length >= 5 && (wordIn(c, p.c) || ((p.c.includes(' ') || p.c.length >= 8) && wordIn(p.c, c))))) out.add(p.id); }
  }
  relCache.set(id, out); return out;
}
/** Le soffiate su questa voce o su una gemella */
export const forIds = (ids) => { const set = new Set(); ids.forEach((id) => related(id).forEach((x) => set.add(x))); return all().filter((s) => set.has(s.oggetto)); };
export const countFor = (id) => (rows ? forIds([id]).length : 0);
/** L'indizio sulle righe (Mike, 5/12: «indizi disseminati riconoscibili»): 💬 2, tocca e le leggi. Senza soffiate non c'è. */
export const chip = (id) => { const n = countFor(id); return n ? `<button type="button" class="sfchip" data-sf-show="${esc(id)}" aria-label="${n} ${n === 1 ? 'soffiata' : 'soffiate'} della banda">💬 ${n}</button>` : ''; };
/** L'indizio nelle schede: se la banda ha lasciato qualcosa si vede (💬 2 soffiate · Leggi), altrimenti un invito discreto a lasciarne una */
export function hint(it, { ids = null, choices = null } = {}) {
  if (!it && !ids) return '';
  if (rows === null) load();
  const own = ids || [it.id], n = forIds(own).length, key = it ? it.id : own.join('|');
  const pick = choices && choices.length ? choices.map((c) => c.id).join('|') : '';
  return n ? `<button type="button" class="sfhint is-on" data-sf-show="${esc(key)}" ${pick ? `data-sf-pick="${esc(pick)}"` : ''}><i aria-hidden="true">💬</i><span><b>${n} ${n === 1 ? 'soffiata' : 'soffiate'}</b> della banda</span><em>Leggi</em></button>`
    : `<button type="button" class="sfhint" data-sf-new="${esc(it ? it.id : '')}" ${pick ? `data-sf-pick="${esc(pick)}"` : ''}><i aria-hidden="true">💬</i><span>Hai scoperto qualcosa qui? <b>Lascia una soffiata</b></span></button>`;
}
export function load(force = false) {
  if (!cloud.account() || progress.settings().banda === false) return Promise.resolve([]);
  if (loading && !force) return loading;
  loading = cloud.call('soffiate_lista').then((r) => { const was = rows; rows = r || []; if (!was || force) rerender(); return rows; }).catch(() => { rows = rows || []; return rows; });
  return loading;
}

/** Il capitolo di una voce della guida: per le missioni quello della storia, per il resto il suo spoilerLevel */
export const chapterOf = (it) => (!it || it._type === 'riga' ? 0 : it._type === 'mission' ? actNum(it.actId) : Number(it.spoilerLevel) || 0);
const label = (it) => it?.title || it?.name || '';
const EMO = { riga: '✅', vehicle: '🚗', weapon: '🔫', mission: '🏁', activity: '🎯', poi: '📍', luogo: '📍', collectible: '⭐', character: '👤', mechanic: '🎮', district: '🗺️' };
const route = (it) => (!it ? '#/banda' : it._type === 'riga' ? it.href : it._type === 'mission' ? `#/missioni/${it.id}` : it._type === 'activity' ? `#/meccaniche?att=${it.id}` : it._type === 'poi' ? (it.districtId ? `#/mappa/${it.districtId}/${it.id}` : `#/mappa?punto=${encodeURIComponent('poi:' + it.id)}`) : it._type === 'collectible' ? '#/collezionabili?apri=' + it.id : it._type === 'character' ? `#/personaggi/${it.id}` : it._type === 'vehicle' ? `#/veicoli/${it.id}` : it._type === 'weapon' ? `#/armi/${it.id}` : it._type === 'mechanic' ? `#/meccaniche/${it.id}` : '#/banda');

/** Perché è coperta (o '' se si legge) */
function cover(s) {
  if (s.mio || open.has(s.id)) return '';
  if (s.rivela) return 'Rivela qualcosa · tocca per leggere';
  const r = spoiler.reachedAct();
  if (s.spoiler > r) return `Dopo il capitolo ${s.spoiler} · tu sei al ${r}`;
  return '';
}

function card(s, { target = false, here = null } = {}) {
  const it = s.oggetto ? itemOf(s.oggetto) : null, cov = cover(s);
  if (here && !here.has(s.oggetto)) target = true;
  const tgt = target && it ? `<a class="sfc__tgt" href="${route(it)}">${EMO[it._type] || '•'} ${esc(spoiler.isHidden(it) && cov ? `Una voce del capitolo ${s.spoiler}` : label(it))}</a>` : '';
  return `<article class="sfc ${cov ? 'sfc--cov' : ''}" data-sf="${esc(s.id)}">${tgt}
    <div class="sfc__who"><span class="sfc__av" style="background:${hueOf(s.nick)}">${esc((s.nick || '?')[0].toUpperCase())}</span><b>${esc(s.nick)}</b><span>· ${esc(relTime(s.creato))}</span></div>
    ${cov ? `<button type="button" class="sfc__cover" data-sf-open="${esc(s.id)}"><span class="sfc__blur" aria-hidden="true">${esc(s.testo.replace(/\S/g, 'x').slice(0, 140))}</span><span class="sfc__why"><i>${esc(cov)}</i></span></button>` : `<p class="sfc__t">${esc(s.testo)}</p>`}
    <div class="sfc__foot">${s.mio ? `<span class="sfc__ok sfc__ok--mine">👍 ${s.utili}</span>` : `<button type="button" class="sfc__ok ${s.utile ? 'is-on' : ''}" aria-pressed="${!!s.utile}" data-sf-ok="${esc(s.id)}">👍 Utile${s.utili ? ` · ${s.utili}` : ''}</button>`}
      ${s.mio || cloud.isAdmin() ? `<button type="button" class="sfc__del" data-sf-del="${esc(s.id)}">Cancella${s.mio ? '' : ' (admin)'}</button>` : ''}</div></article>`;
}

/** Il blocco nella scheda di una voce: le soffiate su quella voce e il pulsante per lasciarne una */
export function block(it, { ids = null, choices = null, title = '' } = {}) {
  if (!it && !ids) return '';
  if (rows === null) load();
  const own = ids || [it.id], here = new Set(own);
  const l = forIds(own);
  const pick = choices && choices.length ? choices.map((c) => c.id).join('|') : '';
  return `<section class="sf" data-sf-block="${esc(it ? it.id : own.join('|'))}" ${pick ? `data-sf-choices="${esc(pick)}"` : ''}><div class="sf__h"><h3>Soffiate della banda${title ? ` · ${esc(title)}` : ''}</h3>${l.length ? `<span>${l.length}</span>` : ''}</div>
    ${l.map((s) => card(s, { here })).join('') || `<p class="small muted sf__empty">${rows === null && cloud.account() ? 'Carico…' : 'Ancora nessuna. Hai scoperto qualcosa? Dillo alla banda.'}</p>`}
    <button type="button" class="btn btn--accent btn--block sf__new" data-sf-new="${esc(it ? it.id : '')}" ${pick ? `data-sf-pick="${esc(pick)}"` : ''}>💬 Lascia una soffiata</button></section>`;
}

/** Nella pagina Banda: le ultime soffiate e l'informatore della settimana */
export function feed() {
  if (!cloud.account()) return '';
  if (rows === null) load();
  const l = all(); if (!l.length) return '';
  const pts = {}; l.forEach((s) => { pts[s.nick] = (pts[s.nick] || 0) + (s.utili_settimana || 0); });
  const top = Object.entries(pts).sort((a, b) => b[1] - a[1])[0];
  const first = l.slice(0, 5), rest = l.slice(5, 40);
  return `<section class="sf sf--feed" id="soffiate"><div class="sf__h"><h3>Ultime soffiate</h3><span>${l.length}</span></div>
    ${top && top[1] > 0 ? `<div class="sf__star"><i aria-hidden="true">🕵️</i><div><b>Informatore della settimana: ${esc(top[0])}</b><span>${top[1]} «utile» dalla banda negli ultimi 7 giorni</span></div></div>` : ''}
    ${first.map((s) => card(s, { target: true })).join('')}
    ${rest.length ? `<details class="sf__more"><summary>Altre ${rest.length}</summary>${rest.map((s) => card(s, { target: true })).join('')}</details>` : ''}</section>`;
}

/** In Home: «coperta» al posto del testo se non si può leggere */
export const coveredText = (s) => { const c = cover(s); return c ? `<i class="muted">${esc(c)}</i>` : ''; };
/** Per gli avvisi: le soffiate degli altri arrivate dopo `since` */
export const since = (at) => all().filter((s) => !s.mio && s.creato > (at || ''));
export const latestAt = () => all().reduce((a, s) => (s.creato > a ? s.creato : a), '');
export const targetLabel = (s) => { const it = s.oggetto ? itemOf(s.oggetto) : null; return it && !(spoiler.isHidden(it) || chapterOf(it) > spoiler.reachedAct()) ? label(it) : ''; };
export const targetRoute = (s) => route(s.oggetto ? itemOf(s.oggetto) : null);

export function writeSheet(id, pick = []) {
  let it = id ? itemOf(id) : null;
  const opts = pick.map(itemOf).filter(Boolean);
  if (!it && opts.length) it = opts[0];
  const body = document.createElement('div');
  body.innerHTML = `${opts.length > 1 ? `<label class="sf__pick"><span>Su cosa?</span><select class="select" data-sf-target>${opts.map((o) => `<option value="${esc(o.id)}" ${o.id === it?.id ? 'selected' : ''}>${esc(label(o))}</option>`).join('')}</select></label>`
      : it ? `<p class="sf__tgtline">${EMO[it._type] || '•'} <b>${esc(label(it))}</b></p>` : '<p class="sf__tgtline">💬 Una soffiata generale, per tutta la banda</p>'}
    <textarea class="input sf__ta" rows="5" maxlength="600" placeholder="Cosa hai scoperto? Un posto, un trucco, una cosa da non perdere…" data-sf-text></textarea>
    <div class="switch-row"><div><div>La vede la banda</div><p>Spento resta un appunto tuo.</p></div><button class="switch" role="switch" aria-checked="${cloud.account() ? 'true' : 'false'}" data-sf-sw="banda"></button></div>
    <div class="switch-row"><div><div>Rivela qualcosa della storia</div><p>La copro: la legge solo chi vuole.</p></div><button class="switch" role="switch" aria-checked="false" data-sf-sw="rivela"></button></div>
    <p class="small muted">Chi non è ancora arrivato ${it?._type === 'mission' ? 'a questa missione' : 'a questo punto'} la vede coperta da sola.</p>
    <button type="button" class="btn btn--accent btn--block" data-sf-send>Manda la soffiata</button>`;
  const sw = (k) => body.querySelector(`[data-sf-sw="${k}"]`);
  const sync = () => { body.querySelector('[data-sf-send]').textContent = sw('banda').getAttribute('aria-checked') === 'true' ? 'Manda la soffiata' : 'Salva l\'appunto'; };
  body.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-sf-sw]');
    if (s) { if (s.dataset.sfSw === 'banda' && !cloud.account() && s.getAttribute('aria-checked') !== 'true') { toast('Per la banda serve il profilo: Impostazioni › Profilo.'); return; } s.setAttribute('aria-checked', s.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); sync(); return; }
    const go = e.target.closest('[data-sf-send]'); if (!go) return;
    const text = body.querySelector('[data-sf-text]').value.trim();
    if (text.length < 3) { toast('Scrivi qualcosa prima.'); return; }
    const toBand = sw('banda').getAttribute('aria-checked') === 'true';
    const sel = body.querySelector('[data-sf-target]'); if (sel) it = itemOf(sel.value);
    if (!toBand) { progress.addNote({ text, missionId: it?._type === 'mission' ? it.id : null, districtId: it?.districtId || null, target: it?.id || null }); closeSheet(); toast('Appunto salvato.'); rerender(); return; }
    go.disabled = true; go.textContent = 'Invio…';
    try { await cloud.call('soffiata_nuova', { p_oggetto: it?.id || '', p_testo: text, p_spoiler: chapterOf(it), p_rivela: sw('rivela').getAttribute('aria-checked') === 'true' }); closeSheet(); toast('Soffiata mandata alla banda.'); await load(true); }
    catch (err) { go.disabled = false; sync(); toast(/troppe/.test(err.message) ? 'Hai già mandato tante soffiate oggi.' : 'Non riesco a mandarla: riprova tra poco.'); }
  });
  sync();
  showSheet({ title: 'Una soffiata alla banda', body });
  setTimeout(() => body.querySelector('[data-sf-text]')?.focus(), 250);
}

export function bind() {
  document.addEventListener('click', async (e) => {
    const n = e.target.closest('[data-sf-new]'); if (n) { writeSheet(n.dataset.sfNew, (n.dataset.sfPick || '').split('|').filter(Boolean)); return; }
    const sh = e.target.closest('[data-sf-show]');
    if (sh) { e.preventDefault(); e.stopPropagation(); const k = sh.dataset.sfShow, it = itemOf(k), pick = (sh.dataset.sfPick || '').split('|').filter(Boolean);
      const body = document.createElement('div'); body.innerHTML = it ? block(it) : block(null, { ids: k.split('|'), choices: pick.map((id) => ({ id })) });
      showSheet({ title: it ? label(it) : 'Soffiate della banda', body }); return; }
    const o = e.target.closest('[data-sf-open]'); if (o) { open.add(o.dataset.sfOpen); rerender(); return; }
    const ok = e.target.closest('[data-sf-ok]');
    if (ok) { const s = all().find((x) => x.id === ok.dataset.sfOk); if (!s) return;
      s.utile = !s.utile; s.utili = Math.max(0, (s.utili || 0) + (s.utile ? 1 : -1)); s.utili_settimana = Math.max(0, (s.utili_settimana || 0) + (s.utile ? 1 : -1)); rerender();
      try { await cloud.call('soffiata_utile', { p_id: s.id }); } catch { toast('Non riesco a salvarlo: riprova.'); load(true); } return; }
    const d = e.target.closest('[data-sf-del]');
    if (d) { if (!confirm('Cancello questa soffiata?')) return;
      try { await cloud.call('soffiata_cancella', { p_id: d.dataset.sfDel, p_codice: cloud.adminCode() || null }); rows = all().filter((x) => x.id !== d.dataset.sfDel); rerender(); toast('Cancellata.'); }
      catch { toast('Non riesco a cancellarla.'); } }
  });
}
