/**
 * Progressi: la copia del menu «Progressi» del gioco (Mike, 25/11: «tracciamento identico tra gioco, guida e banda»).
 * L'albero sta in docs/data/progressi.json (nomi, ordine e totali del gioco). Qui si contano solo le spunte già esistenti:
 * nessun id nuovo, quindi niente di quello che la banda ha segnato va perso.
 * SCHIZZO in attesa dell'OK di Mike: raggiungibile solo da #/progressi, non è ancora nei menu.
 */
import { db } from '../data.js';
import * as progress from '../store/progress.js';
import { esc } from '../ui/dom.js';
import { byId } from '../data.js';
import { vis, isMet } from './shared.js';
import * as spoiler from '../spoiler.js';
import { vehicleCounts } from './veicoli.js';
import { counts as sfideCounts } from './sfide.js';

/** Le pagine che stanno dentro «Progressi» (barra dei telefoni, pulsante «‹ Progressi», fila del Duo) */
/** Veicoli e Armi stanno dentro Progressi ovunque; `wide`: sui telefoni anche Missioni (sul Duo ha la sua voce nella fila, Mike ci va sempre da lì) */
export const isProgressPath = (p, wide = false) => ['/progressi', '/collezionabili', '/sfide', '/veicoli', '/armi', ...(wide ? ['/missioni'] : [])].some((x) => p === x || p.startsWith(x + '/'));

/** Stato di una voce-foglia che si spunta o si conta da qui: { on } oppure { n, total } */
function leaf(i, st) {
  if (i.check) return { on: !!st.checks?.[i.check] };
  if (i.owned) return { on: !!st.owned?.[i.owned] };
  if (i.collected) return { on: !!st.collectibles?.[i.collected] };
  if (i.met) { const c = byId(i.met); return { on: !!(c && isMet(c)) }; }
  if (i.counter) { const n = Number(st.counters?.[i.counter]) || 0; return { n, total: i.total || 0, on: !!i.total && n >= i.total }; }
  return null;
}
/** { done, total } di una voce, come il numero che il gioco mostra accanto */
function count(n, st = progress.get()) {
  const c = n.count; let r = null;
  if (c?.type === 'vehicles') { const v = vehicleCounts(); r = { done: v.found, total: v.total }; }
  else if (c?.type === 'sfide') r = sfideCounts();
  else if (c?.type === 'missions' || c?.type === 'side') { const l = vis((c.type === 'side' ? db.sideMissions : db.missions) || []); r = { done: l.filter((m) => st.missions[m.id]?.state === 'completata').length, total: l.length }; }
  else if (c?.type === 'owned') { const l = vis(db[c.of] || []); r = { done: l.filter((x) => st.owned?.[x.id]).length, total: l.length }; }
  else if (c?.type === 'collectibles') { const l = vis(db.collectibles || []).filter((x) => x.categoryId === c.cat && (!c.prefix || x.name.startsWith(c.prefix + ' · '))); r = { done: l.filter((x) => st.collectibles?.[x.id]).length, total: l.length }; }
  else if (n.groups) {
    const items = n.groups.flatMap((g) => g.items);
    if (n.sum) { const all = items.map((i) => count(i, st) || { done: 0, total: i.total || 0 }); r = { done: all.reduce((a, x) => a + x.done, 0), total: all.reduce((a, x) => a + x.total, 0) }; }
    else if (n.unit === 'groups') r = { done: n.groups.filter((g) => g.items.every((i) => full(i, st))).length, total: n.groups.length };
    else r = { done: items.filter((i) => full(i, st)).length, total: items.length };   // una voce = 1, come nel gioco (Sport 9, Attrezzatura 12…)
  }
  if (r && n.total) { r.total = n.total; r.done = Math.min(r.done, r.total); }   // il totale del gioco vince su quello della guida
  return r;
}
const full = (i, st) => { const l = leaf(i, st); if (l) return l.on; const r = count(i, st); return !!r && r.total > 0 && r.done >= r.total; };
const bar = (r) => `<span class="pbar"><i style="width:${r && r.total ? Math.min(100, (r.done / r.total) * 100) : 0}%"></i></span>`;

function index() {
  const st = progress.get();
  // stessi tasselli della pagina Game (classi .ggrid/.gtile): un'icona, il nome, il numero. Niente descrizioni.
  const tile = (n) => { const r = count(n, st); const tracked = !!r; const to = n.href || (n.groups ? `#/progressi/${esc(n.id)}` : '');
    return `<${to ? `a href="${to}"` : 'div'} class="gtile ptile ${tracked ? '' : 'ptile--off'} ${tracked && r.total && r.done >= r.total ? 'is-full' : ''}" style="--h:${n.hue ?? 172}">
        <span class="gtile__icon" aria-hidden="true"><svg><use href="#n-${esc(n.icon || 'progressi')}"/></svg></span>
        <span class="gtile__text"><span class="gtile__name">${esc(n.name)}</span><span class="gtile__num">${tracked ? `<b>${r.done}</b> / ${r.total}` : (n.total || r?.total || '')}</span>${tracked ? bar(r) : ''}</span></${to ? 'a' : 'div'}>`; };
  return `<header class="ghead"><h1>Progressi</h1></header>
    <div class="ggrid ggrid--prog">${(db.progressi || []).map(tile).join('')}</div>`;
}

function group(n) {
  const st = progress.get(), tot = count(n, st), reached = spoiler.reachedAct();
  const cell = (i) => {
    const l = leaf(i, st);
    if (l && i.counter) return `<div class="pcat pcat--count ${l.on ? 'is-full' : ''}"><span class="pcat__name">${esc(i.name)}</span>
        <span class="pstep"><button type="button" data-prog-step="${esc(i.counter)}" data-d="-1" data-max="${i.total || ''}" aria-label="Uno in meno">−</button><b class="pcat__n">${l.n}${i.total ? `<span> / ${i.total}</span>` : ''}</b><button type="button" data-prog-step="${esc(i.counter)}" data-d="1" data-max="${i.total || ''}" aria-label="Uno in più">+</button></span></div>`;
    if (l) { const covered = i.met && !l.on && i.chapter > reached; const [k, v] = i.check ? ['check', i.check] : i.owned ? ['owned', i.owned] : i.collected ? ['coll', i.collected] : ['met', i.met];
      return `<button type="button" class="pcat pcat--tick ${l.on ? 'is-on' : ''}" role="checkbox" aria-checked="${l.on}" data-prog-${k}="${esc(v)}"><span class="pcat__name">${covered ? 'Da scoprire' : esc(i.name)}</span><span class="pcat__dot" aria-hidden="true"><svg><use href="#i-check"/></svg></span></button>`; }
    const r = count(i, st), to = i.href || '';
    return `<${to ? `a href="${esc(to)}"` : 'div'} class="pcat ${r && r.total && r.done >= r.total ? 'is-full' : ''}"><span class="pcat__name">${esc(i.name)}</span><b class="pcat__n">${r ? `${r.done}<span> / ${r.total}</span>` : `<span>${i.total || ''}</span>`}</b>${bar(r)}</${to ? 'a' : 'div'}>`; };
  return `<a class="vback" href="#/progressi">‹ Progressi</a>
    <header class="ghead phead2"><h1>${esc(n.name)}</h1>${tot ? `<span class="phead2__n"><b>${tot.done}</b> / ${tot.total}</span>` : ''}</header>
    ${n.groups.map((g) => { const d = g.items.filter((i) => full(i, st)).length;
      return `<section class="pgroup">${g.name ? `<h2 class="pgroup__h">${esc(g.name)}<span>${d} / ${g.items.length}</span></h2>` : ''}<div class="pcats">${g.items.map(cell).join('')}</div></section>`; }).join('')}`;
}

export function render(params) {
  const n = params.id ? (db.progressi || []).find((x) => x.id === params.id && x.groups) : null;
  return { left: n ? '' : index(), right: n ? group(n) : '', show: n ? 'right' : 'left', accent: 'teal', title: n ? n.name : 'Progressi' };
}

export function bind(root, rerender) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-prog-check],[data-prog-owned],[data-prog-coll],[data-prog-met],[data-prog-step]'); if (!b) return;
    const d = b.dataset;
    if (d.progCheck) progress.toggleCheck(d.progCheck);
    else if (d.progOwned) progress.toggleOwned(d.progOwned);
    else if (d.progColl) progress.toggleCollected(d.progColl);
    else if (d.progMet) progress.toggleDiscovered(d.progMet);
    else if (d.progStep) progress.update((s) => { s.counters = s.counters || {}; const max = Number(d.max) || Infinity; const v = Math.max(0, Math.min(max, (Number(s.counters[d.progStep]) || 0) + Number(d.d))); if (v) s.counters[d.progStep] = v; else delete s.counters[d.progStep]; });
    rerender();
  });
}
