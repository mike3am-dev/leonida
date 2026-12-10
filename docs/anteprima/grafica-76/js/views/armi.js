/** Armi: la ruota delle armi, otto spicchi come nel gioco; l'equipaggiamento sotto */
import { db, byId } from '../data.js';
import * as progress from '../store/progress.js';
import { esc, statusChip, srcBadge } from '../ui/dom.js';
import { showSheet } from '../ui/sheet.js';
import { sectionHead, backLink, hero, galleryHtml, vis, sectionOf, extrasHtml, haveFilter, passHave, thumbImg } from './shared.js';
import * as spoiler from '../spoiler.js';
import { specSheet, WEAPON_AXES } from './specs.js';
import { armiFound, variantKey } from './punteggio.js';
import * as edizione from '../edizione.js';
import * as soffiate from './soffiate.js';

const section = sectionOf('armi');
// Ordine della ruota (in senso orario dall'alto): come la ruota delle armi di GTA
export const SLICES = [
  ['corpo-a-corpo', 'Armi da corpo a corpo', 'Corpo a corpo'], ['pistola', 'Pistole', 'Pistole'], ['fucile-assalto', "Fucili d'assalto", "Fucili d'assalto"], ['mitra', 'Mitragliette', 'Mitragliette'],
  ['fucile-pompa', 'Fucili a pompa', 'Fucili a pompa'], ['cecchino', 'Fucili di precisione', 'Fucili di precisione'], ['pesante', 'Armi pesanti', 'Armi pesanti'], ['lancio', 'Armi da lancio', 'Da lancio'],
];
const SRC = { stampa: 'stampa', rumor: 'rumor', leak: 'leak', community: 'community' };

/** Etichetta su due righe se è lunga (es. «Fucili / a pompa») */
function wrapLabel(t, x, y) {
  const w = t.split(' ');
  if (w.length < 2 || t.length < 11) return `<text x="${x}" y="${y}" text-anchor="middle" class="wheel__label">${esc(t)}</text>`;
  let best = 1, diff = 1e9;
  for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < diff) { diff = d; best = i; } }
  return `<text x="${x}" y="${y - 4}" text-anchor="middle" class="wheel__label"><tspan x="${x}">${esc(w.slice(0, best).join(' '))}</tspan><tspan x="${x}" dy="8">${esc(w.slice(best).join(' '))}</tspan></text>`;
}
/** La ruota in SVG: 8 spicchi, numero di armi per spicchio, spicchio attivo acceso */
export function wheel(counts, active, favs) {
  const R = 100, r = 40, cx = 110, cy = 110, n = SLICES.length, gap = 0.035;
  const arc = (a0, a1, ro, ri) => {
    const p = (a, rr) => [cx + rr * Math.sin(a), cy - rr * Math.cos(a)];
    const [x0, y0] = p(a0, ro), [x1, y1] = p(a1, ro), [x2, y2] = p(a1, ri), [x3, y3] = p(a0, ri);
    const big = a1 - a0 > Math.PI ? 1 : 0;
    return `M${x0} ${y0} A${ro} ${ro} 0 ${big} 1 ${x1} ${y1} L${x2} ${y2} A${ri} ${ri} 0 ${big} 0 ${x3} ${y3} Z`;
  };
  const slices = SLICES.map(([k, label, short], i) => {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / n + gap, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / n - gap;
    const am = (a0 + a1) / 2, lr = (R + r) / 2 + 7;
    const lx = cx + lr * Math.sin(am), ly = cy - lr * Math.cos(am);
    const c = counts[k] || 0, f = favs[k] || 0;
    return `<a class="wheel__slice ${active === k ? 'is-active' : ''} ${c ? '' : 'is-empty'}" href="#/armi${active === k ? '' : '?cat=' + k}" aria-label="${esc(label)}: ${c} armi">
      <path d="${arc(a0, a1, R, r)}"/>
      ${f ? `<path class="wheel__fill" d="${arc(a0, a1, r + (R - r) * Math.min(1, f / Math.max(1, c)), r)}"/>` : ''}
      ${wrapLabel(short || label, lx, ly - 9)}
      <circle cx="${lx}" cy="${ly + 7}" r="8.5" class="wheel__bubble"/>
      <text x="${lx + 0.3}" y="${ly + 10.6}" text-anchor="middle" class="wheel__count">${c}</text></a>`;
  }).join('');
  const total = SLICES.reduce((a, [k]) => a + (counts[k] || 0), 0);
  return `<svg class="wheel" viewBox="0 0 220 220" role="group" aria-label="Ruota delle armi">
    <defs><linearGradient id="wheel-num" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd166"/><stop offset=".45" stop-color="#ff8a3d"/><stop offset="1" stop-color="#ff3d8b"/></linearGradient><radialGradient id="wheel-bg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgba(255,255,255,.06)"/><stop offset="1" stop-color="rgba(0,0,0,.35)"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="${R + 4}" class="wheel__ring"/>
    ${slices}
    <a class="wheel__all" href="#/armi" aria-label="Tutte le armi"><circle cx="${cx}" cy="${cy}" r="${r - 4}" class="wheel__hub"/>
    <text x="${cx}" y="${cy + 3}" text-anchor="middle" class="wheel__total">${total}</text>
    <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="wheel__sub">${active ? 'tutte' : 'armi'}</text></a>
  </svg>`;
}

const CMP_MAX = 3;
const hasStats = (w) => !!w.stats && WEAPON_AXES.every(([k]) => typeof w.stats[k] === 'number');
const num = (v) => Number(v).toLocaleString('it-IT', { maximumFractionDigits: 1 });
const fold = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const classLabel = (w) => (SLICES.find(([k]) => k === w.class) || [])[1] || 'Attrezzatura';
/** Nome corto per le righe del confronto: senza il produttore davanti */
const shortName = (w) => (w.manufacturer && w.name.startsWith(w.manufacturer + ' ') ? w.name.slice(w.manufacturer.length + 1) : w.name);
const owned = () => progress.get().owned || {};
/** «Scoperta» di una singola arma (checks['arma:<id>']); chi ce l'ha l'ha per forza scoperta */
const FOUND = 'arma:';
/** L'ultimo tocco su «Scoperta» / «Ce l'ho» si può annullare (Mike, 27/11): un tocco sbagliato in armadietto faceva sparire la riga */
let undo = null;
const undoBtn = () => (undo && Date.now() - undo.t < 60000 ? `<button type="button" class="wundo" data-armi-undo><svg aria-hidden="true"><use href="#i-back"/></svg>Annulla</button>` : '');
const snap = (id) => { const st = progress.get(); undo = { id, owned: st.owned?.[id], found: st.checks?.[FOUND + id], t: Date.now() }; };
const byDamage = (a, b) => b.stats.damage - a.stats.damage;
const pool = () => vis(db.weapons).filter(hasStats);

/** Con cosa si confronta di partenza: l'arma scelta più le tue più potenti della stessa categoria */
function startSet(w) {
  const o = owned();
  const mine = pool().filter((x) => o[x.id] && x.id !== w?.id && (!w || x.class === w.class)).sort(byDamage);
  return (w ? [w, ...mine] : mine).slice(0, CMP_MAX);
}

/**
 * Confronto tra armi (fino a 3). Il foglio è anche il posto dove si aggiungono e si tolgono:
 * in alto le armi scelte con la ×, accanto «Aggiungi» che apre l'elenco (prima l'armadietto) con la ricerca.
 */
function compareSheet(start, { cat = '' } = {}) {
  let sel = start.slice(0, CMP_MAX), adding = sel.length < 2, q = '';
  const body = document.createElement('div'); body.className = 'cmp';
  const axes = [...WEAPON_AXES, ['avg', 'Nel complesso']];
  const val = (w, k) => (k === 'avg' ? WEAPON_AXES.reduce((a, [x]) => a + w.stats[x], 0) / WEAPON_AXES.length : w.stats[k]);

  const pickerHtml = () => {
    const o = owned(); const ref = sel[0]?.class || cat;
    const cand = pool().filter((w) => !sel.includes(w) && (!q || fold(`${w.name} ${w.manufacturer || ''} ${w.realModel || ''} ${classLabel(w)}`).includes(fold(q))));
    const groups = [['Quelle che hai', cand.filter((w) => o[w.id]).sort((a, b) => (b.class === ref) - (a.class === ref) || byDamage(a, b))],
      [ref ? 'Stessa categoria' : 'Tutte le armi', cand.filter((w) => !o[w.id] && (!ref || w.class === ref))],
      ['Le altre', cand.filter((w) => !o[w.id] && ref && w.class !== ref)]];
    const item = (w) => `<button type="button" class="cmp__opt" data-cmp-add="${esc(w.id)}"><span class="cmp__optimg">${w.image ? thumbImg(w.image, w.imageUrl, 'mini') : '<svg aria-hidden="true"><use href="#i-crosshair"/></svg>'}</span><span><b>${esc(w.name)}</b><span class="small muted">${esc(classLabel(w))} · danno ${num(w.stats.damage)}</span></span><svg class="cmp__plus" aria-hidden="true"><use href="#i-plus"/></svg></button>`;
    return `<div class="cmp__picker"><input class="input" type="search" placeholder="Cerca un'arma da aggiungere…" value="${esc(q)}" data-cmp-q aria-label="Cerca un'arma da aggiungere" autocomplete="off" autocorrect="off">
      <div class="cmp__opts">${groups.filter(([, l]) => l.length).map(([t, l]) => `<div class="cmp__label">${esc(t)}</div>${l.map(item).join('')}`).join('') || '<p class="muted small">Nessun\'arma con questo nome tra quelle che hanno le barre del gioco.</p>'}</div></div>`;
  };

  const draw = ({ keepFocus = false } = {}) => {
    const o = owned(); const ws = sel;
    const best = (k) => { if (ws.length < 2) return []; const m = Math.max(...ws.map((w) => val(w, k))); const l = ws.filter((w) => Math.abs(val(w, k) - m) < 0.05); return l.length === ws.length ? [] : l; };
    const top = best('damage');
    const verdict = ws.length < 2 ? '' : top.length === 1 ? `La più potente è <b>${esc(shortName(top[0]))}</b>: danno ${num(val(top[0], 'damage'))}.`
      : top.length ? `Le più potenti, alla pari: <b>${top.map((w) => esc(shortName(w))).join('</b> e <b>')}</b>.` : 'Fanno lo stesso danno: guarda le altre barre.';
    const facts = [['Calibro', 'caliber'], ['Caricatore', 'magazine'], ['Fuoco', 'fireMode'], ['Prezzo', 'price'], ['Dove si compra', 'whereToBuy']].filter(([, k]) => ws.some((w) => w[k]));
    const slots = ws.length + (ws.length < CMP_MAX ? 1 : 0);
    body.style.setProperty('--n', Math.max(1, ws.length)); body.style.setProperty('--slots', Math.max(2, slots));
    body.innerHTML = `<div class="cmp__heads">${ws.map((w, i) => `<div class="cmp__head cmp--${i}">
        <button type="button" class="cmp__x" data-cmp-del="${esc(w.id)}" aria-label="Togli ${esc(w.name)} dal confronto"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
        <a href="#/armi/${esc(w.id)}"><span class="cmp__img">${w.image ? `<img src="${esc(w.image)}" ${w.imageUrl ? `data-fallback="${esc(w.imageUrl)}"` : ''} alt="">` : '<svg aria-hidden="true"><use href="#i-crosshair"/></svg>'}</span>
        <b>${esc(shortName(w))}</b><span class="small muted">${esc(w.manufacturer || '')}${o[w.id] ? ' · in possesso' : ''}</span></a></div>`).join('')}
      ${ws.length < CMP_MAX ? `<button type="button" class="cmp__head cmp__addcard ${adding ? 'is-on' : ''}" data-cmp-toggle aria-expanded="${adding}"><span class="cmp__img"><svg aria-hidden="true"><use href="#i-plus"/></svg></span><b>${ws.length ? 'Aggiungi' : 'Scegli un\'arma'}</b><span class="small muted">${ws.length ? `fino a ${CMP_MAX}` : 'per cominciare'}</span></button>` : ''}</div>
      ${adding && ws.length < CMP_MAX ? pickerHtml() : ''}
      ${ws.length === 1 && !adding ? '<p class="cmp__verdict">Aggiungi un\'altra arma per il confronto.</p>' : ''}
      ${verdict ? `<p class="cmp__verdict">${verdict}</p>` : ''}
      ${ws.length ? axes.map(([k, label]) => { const b = best(k); return `<div class="cmp__axis ${k === 'avg' ? 'cmp__axis--avg' : ''}"><div class="cmp__label">${esc(label)}</div>
        ${ws.map((w, i) => { const v = val(w, k); const win = b.includes(w); return `<div class="cmp__row cmp--${i} ${win ? 'is-best' : ''}"><span class="cmp__name">${esc(shortName(w))}</span><span class="cmp__track"><i style="width:${Math.max(0, Math.min(100, v * 10))}%"></i></span><span class="cmp__val">${num(v)}${win ? '<svg aria-label="la migliore"><use href="#i-check"/></svg>' : ''}</span></div>`; }).join('')}</div>`; }).join('') : ''}
      ${ws.length && facts.length ? `<div class="cmp__facts">${facts.map(([l, k]) => `<div class="cmp__label">${esc(l)}</div><div class="cmp__cells">${ws.map((w, i) => `<span class="cmp--${i}">${esc(w[k] ? String(w[k]) : '—')}</span>`).join('')}</div>`).join('')}</div>` : ''}
      ${ws.length ? '<p class="small muted">Barre del gioco, da 0 a 10. «Nel complesso» è la media delle quattro. Tocca la × per togliere un\'arma, il nome per aprire la sua scheda.</p>' : ''}`;
    if (keepFocus) { const n = body.querySelector('[data-cmp-q]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(q.length, q.length); } catch {} } }
  };

  body.addEventListener('click', (e) => {
    const add = e.target.closest('[data-cmp-add]'), del = e.target.closest('[data-cmp-del]');
    if (add) { const w = byId(add.dataset.cmpAdd); if (w && sel.length < CMP_MAX) sel.push(w); q = ''; adding = sel.length < 2; draw(); body.closest('.sheet__body')?.scrollTo({ top: 0 }); return; }
    if (del) { sel = sel.filter((w) => w.id !== del.dataset.cmpDel); adding = sel.length < 2; draw(); return; }
    if (e.target.closest('[data-cmp-toggle]')) { adding = !adding; q = ''; draw(); }
  });
  let t = null;
  body.addEventListener('input', (e) => { const i = e.target.closest('[data-cmp-q]'); if (!i) return; q = i.value; clearTimeout(t); t = setTimeout(() => draw({ keepFocus: true }), 200); });
  draw();
  showSheet({ title: 'Confronta le armi', body, cls: 'sheet--cmp' });
}

/** Varianti uniche dell'arma (IGN): nome, dove si trova, barre rispetto al modello base */
function variantsHtml(it) {
  const v = it.variants || [];
  if (!v.length) return '';
  const base = it.stats || {};
  const stat = (x) => WEAPON_AXES.filter(([k]) => typeof x.stats?.[k] === 'number').map(([k, label]) => {
    const d = typeof base[k] === 'number' ? x.stats[k] - base[k] : 0;
    const cls = d > 0.05 ? 'is-up' : d < -0.05 ? 'is-down' : '';
    return `<span class="uvar__stat ${cls}">${esc(label)} <b>${num(x.stats[k])}</b>${cls ? `<i>${d > 0 ? '▲' : '▼'}</i>` : ''}</span>`;
  }).join('');
  return `<details class="fsec uvars"><summary class="uvars__sum"><span class="fsec__t">Varianti uniche · ${v.length}</span><span class="small muted">${v.length === 1 ? esc(v[0].name) : 'Tocca per vederle'}</span></summary>
    <ul class="uvar-list">${v.map((x) => `<li class="uvar"><b class="uvar__name">${esc(x.name)}</b>
      <span class="uvar__how">${esc(x.howToGet || 'Dove si trova: le guide non lo dicono ancora.')}</span>
      ${x.stats ? `<span class="uvar__stats">${stat(x)}</span>` : ''}</li>`).join('')}</ul>
    <p class="source-line">Elenco di <a href="${esc(it.variantsSource || '')}" target="_blank" rel="noopener">IGN</a>; non si modificano e, una volta prese, le hanno sia Jason sia Lucia. ▲▼ rispetto all'arma base; nel gioco sono 130.</p></details>`;
}
function detail(it) {
  const own = progress.isOwned(it.id), fnd1 = own || !!progress.get().checks?.[FOUND + it.id];
  return `
    ${backLink('/armi', 'Armi')}
    ${hero(it, { kicker: `${(SLICES.find(([k]) => k === it.class) || [])[1] || 'Attrezzatura'}${it.manufacturer ? ' · ' + it.manufacturer : ''}`, title: it.name, chips: statusChip(it) })}
    ${soffiate.hint(it)}
    <div class="actions actions--w">
      <button class="btn btn--ghost wstate wstate--found ${fnd1 ? 'is-on' : ''}" type="button" role="checkbox" aria-checked="${fnd1}" data-found="${esc(it.id)}"><svg aria-hidden="true"><use href="#i-eye"/></svg>Scoperta</button>
      <button class="btn btn--ghost wstate wstate--own ${own ? 'is-on' : ''}" type="button" role="checkbox" aria-checked="${own}" data-own="${esc(it.id)}"><svg aria-hidden="true"><use href="#i-check"/></svg>In possesso</button>
      ${hasStats(it) ? `<button class="icon-btn wcmp-round" type="button" data-cmp-open="${esc(it.id)}" aria-label="Confronta" title="Confronta"><svg aria-hidden="true"><use href="#i-compare"/></svg></button>` : ''}
    </div>
    <div class="prose">${spoiler.wrap(it, `<p class="dropcap">${esc(it.description || 'Scheda in arrivo.')}</p>`)}</div>
    ${extrasHtml(it)}
    ${specSheet(it, 'weapon')}
    ${it.ultimate ? '<p class="small muted">Bonus della Ultimate Edition.</p>' : ''}
    ${it.insight ? `<div class="prose small"><p>${esc(it.insight)}</p><p class="source-line">Da <a href="https://vice-central.com/guide-toutes-les-armes-identifiees-dans-gta-vi-pistolets-fusils-melee/" target="_blank" rel="noopener">vice-central.com</a>.</p></div>` : ''}
    ${it.facts?.length ? `<section class="fsec"><h3 class="fsec__t">Cosa sappiamo</h3><ul class="flist flist--tips">${it.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>` : ''}
    ${it.seen?.length ? `<section class="fsec"><h3 class="fsec__t">Dove si è vista</h3><ul class="flist">${it.seen.map((v) => `<li><b>${esc(v.where)}</b><span>${esc(v.what)}</span></li>`).join('')}</ul></section>` : ''}
    ${galleryHtml(it)}
    ${it.howToGet && !/^Da verificare\.?$/.test(it.howToGet) ? `<div class="block"><span class="kicker">Come ottenerla</span><div class="prose">${spoiler.wrap(it, `<p>${esc(it.howToGet)}</p>`)}</div></div>` : ''}
    ${variantsHtml(it)}
    <p class="source-line">Fonte: ${esc(it.source)}${it.sourceUrl ? ` · <a href="${esc(it.sourceUrl)}" target="_blank" rel="noopener">fonte</a>` : ''}</p>`;
}

export function render(params, query) {
  const it = params.id ? byId(params.id) : null;
  if (it) return { left: '', right: detail(it), show: 'right', accent: section.accent, title: it.name };
  const all = vis(db.weapons);
  const favs = owned(), chk = progress.get().checks || {};
  const q = fold(query.q).trim();
  const fnd = armiFound(progress.get());
  const GEAR = { id: 'equip', name: 'Attrezzatura', classes: ['equipaggiamento'] };
  const grp = query.gruppo ? [...fnd.map((f) => ({ ...f, id: f.counter.split(':').pop() })), GEAR].find((g) => g.id === query.gruppo) : null;
  // Riga di un'arma: la scheda a sinistra, a destra il segno «nell'armadietto» (si tocca) 
  const item = (w, eye = true) => `<div class="row wrow ${edizione.has(w) ? '' : 'is-ed-off'}"><a class="wrow__main" href="#/armi/${esc(w.id)}">
      <span class="row__thumb">${w.image ? thumbImg(w.image, w.imageUrl, 'mini') : '<svg aria-hidden="true"><use href="#i-crosshair"/></svg>'}</span>
      <span><span class="row__title">${esc(w.name)}${edizione.chip(w)}</span><span class="row__meta">${edizione.has(w) ? '' : 'Non è nella tua edizione · '}${esc(w.manufacturer || classLabel(w))}${w.realModel ? ' · ' + esc(w.realModel) : ''}${srcBadge(w)}</span></span></a>
      <span class="wrow__marks">${!eye ? '' : `<button type="button" class="wrow__have wrow__have--eye ${favs[w.id] || chk[FOUND + w.id] ? 'is-on' : ''}" role="checkbox" aria-checked="${!!(favs[w.id] || chk[FOUND + w.id])}" data-found="${esc(w.id)}" aria-label="Scoperta"><span class="srow__tick" aria-hidden="true"><svg><use href="#i-eye"/></svg></span></button>`}
      <button type="button" class="wrow__have ${favs[w.id] ? 'is-on' : ''}" role="checkbox" aria-checked="${!!favs[w.id]}" data-own="${esc(w.id)}" aria-label="In possesso"><span class="srow__tick" aria-hidden="true"><svg><use href="#i-check"/></svg></span></button></span></div>`;
  const list = (arr, eye = true) => arr.map((w) => item(w, eye)).join('');
  const tools = `<div class="wtools"><input class="input" type="search" placeholder="Cerca un'arma…" value="${esc(query.q || '')}" data-weapon-q aria-label="Cerca un'arma" autocomplete="off" autocorrect="off" enterkeyhint="search">
      <button class="btn btn--solid" type="button" data-cmp-open="" data-cmp-cat=""><svg aria-hidden="true"><use href="#i-compare"/></svg>Confronta</button></div>`;
  // Elenco di un gruppo (dal pulsante con le lineette): tutte le armi, divise per tipo, con il segno dell'armadietto
  // Varianti uniche: tutte quelle che la guida conosce, arma per arma, da spuntare quando le trovi
  if (grp?.extra && !q) { const ws = all.filter((w) => (w.variants || []).length).sort((a, b) => a.name.localeCompare(b.name, 'it'));
    const left = `<a class="vback pback" href="#/armi">‹ Armi</a>
      <header class="ghead phead2" style="--h:0"><h1>${esc(grp.name)}</h1></header>
      <div class="pbig pbig--tally"><button type="button" data-prog-step="${esc(grp.counter)}" data-d="-1" data-max="${grp.total}" data-min="${grp.min}" aria-label="Uno in meno">−</button><b>${grp.n}<span> / ${grp.total}</span></b><button type="button" data-prog-step="${esc(grp.counter)}" data-d="1" data-max="${grp.total}" data-min="${grp.min}" aria-label="Uno in più">+</button></div>
      ${ws.map((w) => `<section class="pgroup"><h2 class="pgroup__h"><a href="#/armi/${esc(w.id)}">${esc(w.name)}</a><span>${w.variants.length}</span></h2><ul class="slist">${w.variants.map((v) => { const k = variantKey(w, v), on = !!chk[k];
        return `<li class="sitem ${on ? 'is-done' : ''}"><button type="button" class="srow sitem__tick ${on ? 'is-done' : ''}" role="checkbox" aria-checked="${on}" data-prog-check="${esc(k)}"><span class="srow__tick" aria-hidden="true"><svg><use href="#i-check"/></svg></span><span class="srow__main"><span class="srow__name">${esc(v.name)}${v.nameEn && v.nameEn !== v.name ? ` <small class="muted">${esc(v.nameEn)}</small>` : ''}</span>${v.howToGet ? `<span class="srow__todo">${esc(v.howToGet)}</span>` : ''}</span></button></li>`; }).join('')}</ul></section>`).join('')}`;
    return { left, right: '', show: 'left', accent: section.accent, title: grp.name, fromTop: true }; }
  if (grp && !q) { const inCls = all.filter((w) => grp.classes.includes(w.class));
    const ws = inCls.filter((w) => w.menu !== false), extra = inCls.filter((w) => w.menu === false); const have = ws.filter((w) => favs[w.id]).length;
    let first = 0; const legend = `<p class="wlegend">${undoBtn()}<span class="wlegend__f"><i><svg aria-hidden="true"><use href="#i-eye"/></svg></i>scoperta</span><span class="wlegend__o"><i><svg aria-hidden="true"><use href="#i-check"/></svg></i>in possesso</span></p>`;
    const left = `<a class="vback pback" href="#/armi">‹ Armi</a>
      <header class="ghead phead2" style="--h:0"><h1>${esc(grp.name)}</h1></header>
      ${grp.counter ? `<div class="pbig pbig--tally"><button type="button" data-prog-step="${esc(grp.counter)}" data-d="-1" data-max="${grp.total}" data-min="${grp.min}" aria-label="Uno in meno">−</button><b>${grp.n}<span> / ${grp.total}</span></b><button type="button" data-prog-step="${esc(grp.counter)}" data-d="1" data-max="${grp.total}" data-min="${grp.min}" aria-label="Uno in più">+</button></div>` : ''}
      ${grp.classes.map((c) => { const l = ws.filter((w) => w.class === c).sort((a, b) => a.name.localeCompare(b.name, 'it')); return l.length ? `<section class="pgroup"><div class="whead"><h2 class="pgroup__h">${grp.classes.length > 1 ? esc(classLabel(l[0])) : ''}</h2>${first++ ? '' : legend}</div><div class="wlist">${list(l)}</div></section>` : ''; }).join('')}
      ${extra.length ? `<section class="pgroup"><h2 class="pgroup__h">Il gioco non le conta</h2><div class="wlist">${list(extra)}</div></section>` : ''}`;
    return { left, right: '', show: 'left', accent: section.accent, title: grp.name, fromTop: true }; }
  const found = q ? all.filter((w) => fold(`${w.name} ${w.manufacturer || ''} ${w.realModel || ''} ${classLabel(w)}`).includes(q)) : [];
  const mine = all.filter((w) => favs[w.id] && w.class !== 'equipaggiamento').sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const base = fnd;   // il totale in testata è su 196 (armi + varianti), come nel tassello dei Progressi
  const left = `<a class="vback pback" href="#/progressi">‹ Progressi</a>${sectionHead(section, `${base.reduce((a, x) => a + x.n, 0)} / ${base.reduce((a, x) => a + x.total, 0)} scoperte`)}
    ${q ? `${tools}<div class="wheel-panel wresults"><span class="kicker kicker--accent">${found.length === 1 ? '1 arma trovata' : `${found.length} armi trovate`}</span>
        ${list(found) || `<p class="muted small">Niente con «${esc(query.q)}». Si cerca nel nome, nel produttore e nella categoria.</p>`}</div>`
    : `<section class="wfound"><h2 class="pgroup__h">Scoperte</h2><div class="cstats" style="--h:0">${fnd.map((x) => `<div class="cstat">${0 ? '' : `<a class="cstat__name wfound__open" href="#/armi?gruppo=${esc(x.counter.split(':').pop())}"><svg aria-hidden="true"><use href="#i-list"/></svg>${esc(x.name)}</a>`}<span class="pstep pstep--tile"><button type="button" data-prog-step="${esc(x.counter)}" data-d="-1" data-max="${x.total}" data-min="${x.min}" aria-label="Uno in meno">−</button><b>${x.n}<span> / ${x.total}</span></b><button type="button" data-prog-step="${esc(x.counter)}" data-d="1" data-max="${x.total}" data-min="${x.min}" aria-label="Uno in più">+</button></span></div>`).join('')}</div></section>
    ${tools}
    <section class="wlocker"><h2 class="pgroup__h wzaino__h">Il tuo armadietto${undoBtn()}<span>${mine.length}</span></h2>
      ${mine.length ? `<div class="wlist">${list(mine, false)}</div>` : '<p class="muted small">Vuoto, come appena usciti di galera. Apri un elenco qui sopra e segna i ferri che hai.</p>'}</section>`}`;
  return { left, right: '', show: 'left', accent: section.accent, title: 'Armi', fromTop: true };
}

export function bind(root, rerender) {
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-armi-undo]') && undo) { const u = undo; undo = null;
      progress.update((s) => { s.owned = s.owned || {}; s.checks = s.checks || {}; if (u.owned) s.owned[u.id] = u.owned; else delete s.owned[u.id]; if (u.found) s.checks[FOUND + u.id] = u.found; else delete s.checks[FOUND + u.id]; }); rerender(); return; }
    const f = e.target.closest('[data-own]');
    // «Ce l'ho» vuol dire anche scoperta; togliere «Scoperta» toglie anche «Ce l'ho»
    if (f && location.hash.startsWith('#/armi')) { const id = f.dataset.own; snap(id); progress.toggleOwned(id); if (progress.isOwned(id)) progress.update((s) => { s.checks = s.checks || {}; s.checks[FOUND + id] = true; }); rerender(); return; }
    const fd = e.target.closest('[data-found]');
    if (fd && location.hash.startsWith('#/armi')) { const id = fd.dataset.found; snap(id); const on = progress.isOwned(id) || !!progress.get().checks?.[FOUND + id];
      if (on && progress.isOwned(id)) progress.toggleOwned(id);
      progress.update((s) => { s.checks = s.checks || {}; if (on) delete s.checks[FOUND + id]; else s.checks[FOUND + id] = true; }); rerender(); return; }
    const c = e.target.closest('[data-cmp-open]');
    if (c) {
      e.preventDefault();
      const w = c.dataset.cmpOpen ? byId(c.dataset.cmpOpen) : null; const cat = c.dataset.cmpCat || '';
      // Dal bottone in alto: le tue armi più potenti (della categoria aperta, se ce n'è una)
      const start = w ? startSet(w) : pool().filter((x) => owned()[x.id] && (!cat || x.class === cat)).sort(byDamage).slice(0, CMP_MAX);
      compareSheet(start, { cat: w?.class || cat });
    }
  });
  let t = null;
  root.addEventListener('input', (e) => { const i = e.target.closest('[data-weapon-q]'); if (!i) return; clearTimeout(t); t = setTimeout(() => { const v = i.value.trim(); const pos = i.selectionStart; history.replaceState(history.state, '', v ? `#/armi?q=${encodeURIComponent(v)}` : '#/armi'); rerender(); const n = document.querySelector('[data-weapon-q]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch {} } }, 250); });
}
