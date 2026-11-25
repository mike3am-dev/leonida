/**
 * Progressi: la copia del menu «Progressi» del gioco (Mike, 25/11: «tracciamento identico tra gioco, guida e banda»).
 * L'albero sta in docs/data/progressi.json (nomi, ordine e totali del gioco). Qui si contano solo le spunte già esistenti:
 * nessun id nuovo, quindi niente di quello che la banda ha segnato va perso.
 * SCHIZZO in attesa dell'OK di Mike: raggiungibile solo da #/progressi, non è ancora nei menu.
 */
import { db } from '../data.js';
import * as progress from '../store/progress.js';
import { esc } from '../ui/dom.js';
import { vis } from './shared.js';
import { vehicleCounts } from './veicoli.js';
import { counts as sfideCounts } from './sfide.js';

/** Le pagine che stanno dentro «Progressi» (barra dei telefoni, pulsante «‹ Progressi», fila del Duo) */
/** `wide`: sui telefoni contano anche Missioni, Veicoli e Armi, che nel gioco stanno in Progressi (sul Duo hanno la loro voce nella fila) */
export const isProgressPath = (p, wide = false) => ['/progressi', '/collezionabili', '/sfide', ...(wide ? ['/missioni', '/veicoli', '/armi'] : [])].some((x) => p === x || p.startsWith(x + '/'));

/** { done, total } di una voce, oppure null se la guida non la traccia ancora */
function count(n, st = progress.get()) {
  const c = n.count; let r = null;
  if (c?.type === 'vehicles') { const v = vehicleCounts(); r = { done: v.found, total: v.total }; }
  else if (c?.type === 'sfide') r = sfideCounts();
  else if (c?.type === 'missions' || c?.type === 'side') { const l = vis((c.type === 'side' ? db.sideMissions : db.missions) || []); r = { done: l.filter((m) => st.missions[m.id]?.state === 'completata').length, total: l.length }; }
  else if (c?.type === 'owned') { const l = vis(db[c.of] || []); r = { done: l.filter((x) => st.owned?.[x.id]).length, total: l.length }; }
  else if (c?.type === 'collectibles') { const l = vis(db.collectibles || []).filter((x) => x.categoryId === c.cat && (!c.prefix || x.name.startsWith(c.prefix + ' · '))); r = { done: l.filter((x) => st.collectibles?.[x.id]).length, total: l.length }; }
  else if (n.groups) { const all = n.groups.flatMap((g) => g.items).map((i) => count(i, st) || { done: 0, total: i.total || 0 }); r = { done: all.reduce((a, x) => a + x.done, 0), total: all.reduce((a, x) => a + x.total, 0), tracked: n.groups.flatMap((g) => g.items).some((i) => i.count) }; }
  if (r && n.total) r.total = n.total;   // il totale del gioco vince su quello della guida
  return r;
}
const bar = (r) => `<span class="pbar"><i style="width:${r && r.total ? Math.min(100, (r.done / r.total) * 100) : 0}%"></i></span>`;

function index() {
  const st = progress.get();
  // stessi tasselli della pagina Game (classi .ggrid/.gtile): un'icona, il nome, il numero. Niente descrizioni.
  const tile = (n) => { const r = count(n, st); const tracked = r && r.tracked !== false; const to = n.href || (n.groups ? `#/progressi/${esc(n.id)}` : '');
    return `<${to ? `a href="${to}"` : 'div'} class="gtile ptile ${tracked ? '' : 'ptile--off'} ${tracked && r.total && r.done >= r.total ? 'is-full' : ''}" style="--h:${n.hue ?? 172}">
        <span class="gtile__icon" aria-hidden="true"><svg><use href="#n-${esc(n.icon || 'progressi')}"/></svg></span>
        <span class="gtile__text"><span class="gtile__name">${esc(n.name)}</span><span class="gtile__num">${tracked ? `<b>${r.done}</b> / ${r.total}` : (n.total || r?.total || '')}</span>${tracked ? bar(r) : ''}</span></${to ? 'a' : 'div'}>`; };
  return `<header class="ghead"><h1>Progressi</h1></header>
    <div class="ggrid ggrid--prog">${(db.progressi || []).map(tile).join('')}</div>`;
}

function group(n) {
  const st = progress.get(), tot = count(n, st);
  return `<a class="vback" href="#/progressi">‹ Progressi</a>
    <header class="ghead phead2"><h1>${esc(n.name)}</h1>${tot?.tracked ? `<span class="phead2__n"><b>${tot.done}</b> / ${tot.total}</span>` : ''}</header>
    ${n.groups.map((g) => `<section class="pgroup">${g.name ? `<h2 class="pgroup__h">${esc(g.name)}<span>${g.items.length > 1 ? g.items.length : ''}</span></h2>` : ''}
      <div class="pcats">${g.items.map((i) => { const r = count(i, st); const to = i.href || '';
        return `<${to ? `a href="${esc(to)}"` : 'div'} class="pcat ${r ? '' : 'pcat--off'} ${r && r.done >= r.total ? 'is-full' : ''}"><span class="pcat__name">${esc(i.name)}</span>
          <b class="pcat__n">${r ? `${r.done}<span> / ${r.total}</span>` : `<span>${i.total}</span>`}</b>${bar(r)}</${to ? 'a' : 'div'}>`; }).join('')}</div></section>`).join('')}`;
}

export function render(params) {
  const n = params.id ? (db.progressi || []).find((x) => x.id === params.id && x.groups) : null;
  return { left: n ? '' : index(), right: n ? group(n) : '', show: n ? 'right' : 'left', accent: 'teal', title: n ? n.name : 'Progressi' };
}
