/**
 * Progressi: la copia del menu «Progressi» del gioco (Mike, 25/11: «tracciamento identico tra gioco, guida e banda»).
 * L'albero sta in docs/data/progressi.json (nomi, ordine e totali del gioco). Qui si contano solo le spunte già esistenti:
 * nessun id nuovo, quindi niente di quello che la banda ha segnato va perso.
 * SCHIZZO in attesa dell'OK di Mike: raggiungibile solo da #/progressi, non è ancora nei menu.
 */
import { db } from '../data.js';
import * as progress from '../store/progress.js';
import { esc } from '../ui/dom.js';
import { vis, sectionHead, sectionOf } from './shared.js';
import { vehicleCounts } from './veicoli.js';
import { counts as sfideCounts } from './sfide.js';

/** Le pagine che stanno dentro «Progressi» (barra dei telefoni, pulsante «‹ Progressi», fila del Duo) */
export const isProgressPath = (p) => ['/progressi', '/collezionabili', '/sfide'].some((x) => p === x || p.startsWith(x + '/'));

/** { done, total } di una voce, oppure null se la guida non la traccia ancora */
function count(n, st = progress.get()) {
  const c = n.count; let r = null;
  if (c?.type === 'vehicles') { const v = vehicleCounts(); r = { done: v.found, total: v.total }; }
  else if (c?.type === 'sfide') r = sfideCounts();
  else if (c?.type === 'owned') { const l = vis(db[c.of] || []); r = { done: l.filter((x) => st.owned?.[x.id]).length, total: l.length }; }
  else if (c?.type === 'collectibles') { const l = vis(db.collectibles || []).filter((x) => x.categoryId === c.cat && (!c.prefix || x.name.startsWith(c.prefix + ' · '))); r = { done: l.filter((x) => st.collectibles?.[x.id]).length, total: l.length }; }
  else if (n.groups) { const all = n.groups.flatMap((g) => g.items).map((i) => count(i, st) || { done: 0, total: i.total || 0 }); r = { done: all.reduce((a, x) => a + x.done, 0), total: all.reduce((a, x) => a + x.total, 0), tracked: n.groups.flatMap((g) => g.items).some((i) => i.count) }; }
  if (r && n.total) r.total = n.total;   // il totale del gioco vince su quello della guida
  return r;
}
const bar = (r) => `<span class="pbar"><i style="width:${r && r.total ? Math.min(100, (r.done / r.total) * 100) : 0}%"></i></span>`;

function index() {
  const st = progress.get();
  const main = vis(db.missions || []), side = vis(db.sideMissions || []);
  const done = (l) => l.filter((m) => st.missions[m.id]?.state === 'completata').length;
  const row = (n, i) => { const r = count(n, st); const tracked = r && r.tracked !== false; const to = n.href || (n.groups ? `#/progressi/${esc(n.id)}` : '');
    return `<${to ? `a href="${to}"` : 'div'} class="prow ${tracked ? '' : 'prow--off'}"><span class="prow__num">${String(i + 1).padStart(2, '0')}</span>
        <svg class="prow__ico" aria-hidden="true"><use href="#n-${esc(n.icon || 'collezionabili')}"/></svg>
        <span class="prow__main"><span class="prow__name">${esc(n.name)}</span>${tracked ? bar(r) : `<span class="prow__todo">${esc(n.todo || 'Non ancora tracciato nella guida')}</span>`}</span>
        <b class="prow__n">${tracked ? `${r.done}<span> / ${r.total}</span>` : `<span>${n.total || r?.total || ''}</span>`}</b>${to ? '<svg class="prow__chev" aria-hidden="true"><use href="#i-arrow"/></svg>' : ''}</${to ? 'a' : 'div'}>`; };
  const tot = (db.progressi || []).map((n) => count(n, st)).filter((r) => r && r.tracked !== false);
  return `${sectionHead(sectionOf('progressi'), `${tot.reduce((a, r) => a + r.done, 0)} fatti`)}
    <a class="pstory" href="#/missioni"><span class="pstory__k">Riassunto della storia</span>
      <span class="pstory__nums"><span><b>${done(main)}</b> / ${main.length}<small>Missioni</small></span><span><b>${done(side)}</b> / ${side.length}<small>Opzionali</small></span></span>
      <svg aria-hidden="true"><use href="#i-arrow"/></svg></a>
    <div class="plist">${(db.progressi || []).map(row).join('')}</div>`;
}

function group(n) {
  const st = progress.get(), tot = count(n, st);
  return `<a class="vback" href="#/progressi">‹ Progressi</a>
    <header class="phead"><h1>${esc(n.name)}</h1>${tot?.tracked ? `<p>${tot.done} / ${tot.total}</p>` : ''}</header>
    ${n.groups.map((g) => `<section class="pgroup">${g.name ? `<h2 class="pgroup__h">${esc(g.name)}<span>${g.items.length > 1 ? `${g.items.length} categorie` : ''}</span></h2>` : ''}
      <div class="pcats">${g.items.map((i) => { const r = count(i, st); const to = i.href || '';
        return `<${to ? `a href="${esc(to)}"` : 'div'} class="pcat ${r ? '' : 'pcat--off'} ${r && r.done >= r.total ? 'is-full' : ''}"><span class="pcat__name">${esc(i.name)}${i.unseen ? '<small>nome da confermare nel gioco</small>' : ''}</span>
          <b class="pcat__n">${r ? `${r.done}<span> / ${r.total}</span>` : `<span>${i.total}</span>`}</b>${bar(r)}</${to ? 'a' : 'div'}>`; }).join('')}</div>
      ${g.note ? `<p class="small muted">${esc(g.note)}</p>` : ''}</section>`).join('')}`;
}

export function render(params) {
  const n = params.id ? (db.progressi || []).find((x) => x.id === params.id && x.groups) : null;
  return { left: n ? '' : index(), right: n ? group(n) : '', show: n ? 'right' : 'left', accent: 'teal', title: n ? n.name : 'Progressi' };
}
