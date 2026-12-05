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
import { vis, isMet, mini, sectionHead, sectionOf, pctLabel } from './shared.js';
import { score, armiFound, collTally } from './punteggio.js';
import * as spoiler from '../spoiler.js';
import { showSheet } from '../ui/sheet.js';
import { vehicleCounts } from './veicoli.js';
import { counts as sfideCounts } from './sfide.js';
import { quickRows } from './ricerca.js';
import * as edizione from '../edizione.js';
import * as soffiate from './soffiate.js';

/** Le pagine che stanno dentro «Progressi» (barra dei telefoni, pulsante «‹ Progressi», fila del Duo) */
/** Veicoli e Armi stanno dentro Progressi ovunque; `wide`: sui telefoni anche Missioni e Trofei (sul Duo hanno la loro voce nella fila) */
export const isProgressPath = (p, wide = false) => ['/progressi', '/collezionabili', '/sfide', '/veicoli', '/armi', ...(wide ? ['/missioni', '/trofei'] : [])].some((x) => p === x || p.startsWith(x + '/'));

/** Stato di una voce-foglia che si spunta o si conta da qui: { on } oppure { n, total } */
function leaf(i, st) {
  if (i.check && i.counter) { const n = rowN(i, st); return { on: !!st.checks?.[i.check] || n > 0, n, total: i.total || 0, full: !!i.total && n >= i.total }; }   // on = conta nel 3/9; full = finita davvero (Mike, 29/11)   // sport e gare (Mike, 28/11): fatta se l'hai spuntata o se hai contato almeno 1
  if (i.check) return { on: !!st.checks?.[i.check] };
  if (i.owned) return { on: !!st.owned?.[i.owned] };
  if (i.collected) return { on: !!st.collectibles?.[i.collected] };
  if (i.met) { const c = byId(i.met); return { on: !!(c && isMet(c)) }; }
  if (i.counter) { const n = Number(st.counters?.[i.counter]) || 0; return { n, total: i.total || 0, on: !!i.total && n >= i.total }; }
  return null;
}
/** Contatore accanto a un elenco (`tally`, Mike 27/11): vale il più alto tra il numero messo a mano e le spunte dell'elenco, così nessuno perde niente */
const tallyN = (key, ticked, st) => Math.max(Number(st.counters?.[key]) || 0, ticked);
/** Una casella con più contatori dentro (Stili scoperti: Jason, Lucia, tatuaggi, orologi): il suo numero è la somma */
const partsN = (parts, st) => (parts || []).reduce((a, x) => a + Math.min(x.total || Infinity, Number(st.counters?.[x.key]) || 0), 0);
/** Il contatore accanto a una riga di Sport o Gare; con `ticks` (Pesca, Caccia) è lo stesso numero della casella degli Animali */
const rowTicked = (i, st) => (i.ticks ? collTally(listOf(i.ticks), st).done : 0);
const rowN = (i, st) => { const n = tallyN(i.counter, rowTicked(i, st), st); return i.total ? Math.min(n, i.total) : n; };
/** Contatti a mano (27/11): una volta sola, chi aveva toccato «Incontrato» lo ritrova; quelli segnati da soli dalla storia no */
const CONTACTS_V2 = 'prog:contatti:v2';
export function migrate() {
  const old = progress.get().counters?.['prog:sport:n:canestri'];
  if (old) progress.update((s) => { s.counters['prog:n:canestri'] = Math.max(Number(s.counters['prog:n:canestri']) || 0, Number(old) || 0); delete s.counters['prog:sport:n:canestri']; });
  const st = progress.get(); if (st.checks?.[CONTACTS_V2] || !(db.progressi || []).length) return;
  const items = ((db.progressi.find((n) => n.id === 'contatti') || {}).groups || []).flatMap((g) => g.items);
  progress.update((s) => { s.checks = s.checks || {}; for (const i of items) if (i.check && i.met && s.discovered?.[i.met]) s.checks[i.check] = true; s.checks[CONTACTS_V2] = true; });
}
/** { done, total } di una voce principale di Progressi (per la Home) */
export const nodeCount = (id) => { const n = (db.progressi || []).find((x) => x.id === id); return (n && count(n)) || { done: 0, total: 0 }; };
/** Dove sta oggi una categoria della vecchia pagina Collezionabili (i vecchi collegamenti #/collezionabili?cat=… arrivano qui) */
export function routeForCategory(cat) {
  if (!cat) return '/progressi/collezioni';
  for (const n of db.progressi || []) {
    if (n.catsFrom?.cat === cat) return `/progressi/${n.id}`;
    const all = sections(n).flatMap((s) => s.cats);
    const one = all.filter((c) => c.list?.cat === cat);
    if (one.length === 1 && !one[0].list.prefix) return `/progressi/${n.id}/${one[0].id}`;
    if (one.length) return `/progressi/${n.id}`;
  }
  return '/progressi/collezioni';
}
/** { done, total } di una voce, come il numero che il gioco mostra accanto */
function count(n, st = progress.get()) {
  const c = n.count; let r = null;
  if (c?.type === 'vehicles') { const v = vehicleCounts(); r = { done: v.found, total: v.total }; }
  else if (c?.type === 'sfide') r = sfideCounts();
  else if (c?.type === 'armi') { const f = armiFound(st); /* tutte e quattro le righe: 53 + 9 + 4 + 130 varianti = 196 */ r = { done: f.reduce((a, x) => a + x.n, 0), total: f.reduce((a, x) => a + x.total, 0) }; }
  else if (c?.type === 'trophies') { const l = vis(db.trophies || []); r = { done: l.filter((t) => st.trophies?.[t.id]).length, total: l.length }; }
  else if (c?.type === 'missions' || c?.type === 'side') { const l = vis((c.type === 'side' ? db.sideMissions : db.missions) || []); r = { done: l.filter((m) => st.missions[m.id]?.state === 'completata').length, total: l.length }; }
  else if (c?.type === 'owned') { const l = vis(db[c.of] || []); r = { done: l.filter((x) => st.owned?.[x.id]).length, total: l.length }; }
  else if (n.catsFrom?.tally) { const all = sections(n)[0].cats.map((x) => catCount(x, st)); r = { done: all.reduce((a, x) => a + x.done, 0), total: all.reduce((a, x) => a + x.total, 0) }; }
  else if (c?.type === 'collectibles') { const l = vis(db.collectibles || []).filter((x) => x.categoryId === c.cat && (!c.prefix || x.name.startsWith(c.prefix + ' · '))); r = collTally(l, st); if (n.tally) r.done = tallyN(n.tally, r.done, st); if (n.parts) r.done = Math.max(r.done, partsN(n.parts, st)); }
  else if (n.groups) {
    const items = n.groups.filter((g) => !g.extra).flatMap((g) => g.items).filter((i) => edizione.has(i, st));   // le caselle della tua edizione
    if (n.sum) { const all = items.map((i) => (i.counter ? (i.total ? { done: Math.min(Number(st.counters?.[i.counter]) || 0, i.total), total: i.total } : { done: 0, total: 0 }) : count(i, st) || { done: 0, total: i.total || 0 })); r = { done: all.reduce((a, x) => a + x.done, 0), total: all.reduce((a, x) => a + x.total, 0) }; }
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
  const tile = (n) => { const r = count(n, st); const tracked = !!r; const to = n.href || (n.groups || n.catsFrom ? `#/progressi/${esc(n.id)}` : '');
    return `<${to ? `a href="${to}"` : 'div'} class="gtile ptile ${tracked ? '' : 'ptile--off'} ${tracked && r.total && r.done >= r.total ? 'is-full' : ''}" style="--h:${n.hue ?? 172}">
        <span class="gtile__icon" aria-hidden="true"><svg><use href="#n-${esc(n.icon || 'progressi')}"/></svg></span>
        <span class="gtile__text"><span class="gtile__name">${esc(n.name)}</span><span class="gtile__num">${tracked ? `<b>${r.done}</b> / ${r.total}` : (n.total || r?.total || '')}</span>${tracked ? bar(r) : ''}</span></${to ? 'a' : 'div'}>`; };
  return `${sectionHead(sectionOf('progressi'), `${pctLabel(score(st).pct)}% di GTA VI`)}
    <label class="pfind pfind--top"><svg aria-hidden="true"><use href="#i-search"/></svg><input class="input" type="search" data-prog-find placeholder="Cerca e segna: granchio blu, Stanier…" autocomplete="off" autocorrect="off" aria-label="Cerca una cosa da segnare"></label>
    <div class="pfound" data-prog-found></div>
    <div class="ggrid ggrid--prog">${(db.progressi || []).map(tile).join('')}</div>`;
}

const slug = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lower = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1);

/** Secondo livello: le categorie di una voce, come tasselli (uguale alla pagina Sfide). Ogni categoria ha `items` (foglie)
 *  oppure `count` (una categoria di collezionabili). Regole: una voce con un solo gruppo senza nome → ogni riga è una categoria
 *  (Attrezzatura, Contatti, Rapine); un gruppo di sole foglie → una categoria (Sport, una banda, i tesori di Kenton);
 *  un gruppo di categorie di collezionabili → un titolo con una categoria per riga (Carte, WAiNK, Esplorazione, Acrobazie). */
function sections(n) {
  if (n.catsFrom) { const f = n.catsFrom, keys = Object.keys(f.labels);
    return [{ name: '', cats: keys.map((k) => ({ id: k, name: f.labels[k], emoji: f.emojis?.[k], desc: f.descs?.[k], total: f.totals?.[k], list: { cat: f.cat, by: f.by, value: k }, tally: f.tally ? `${f.tally}:${k}` : undefined })) }]; }
  const gs = n.groups || [];
  if (gs.length === 1 && !gs[0].name) return [{ name: '', cats: gs[0].items.map((i) => ({ id: slug(i.name), name: i.name, emoji: i.emoji, desc: i.desc, trophies: i.trophies, single: i })) }];
  return gs.map((g) => (g.items.every((i) => !i.count)
    ? { name: '', cats: [{ id: slug(g.name), name: g.name, emoji: g.emoji, desc: g.desc, trophies: g.trophies, items: g.items }] }
    : { name: g.name, trophies: g.trophies, cats: g.items.map((i) => ({ id: slug(g.name + ' ' + i.name), name: i.name, emoji: i.emoji, desc: i.desc, trophies: i.trophies, total: i.total, list: i.count, tally: i.tally, parts: i.parts, hidden: i.hidden, edition: i.edition, rest: i.rest, restName: i.restName })) }))
    .map((x, k) => (gs[k]?.sort === 'az' ? { ...x, cats: x.cats.slice().sort((a, b) => az(a.name, b.name)) } : x))
    .reduce((acc, x) => { const last = acc[acc.length - 1]; if (last && !last.name && !x.name) last.cats.push(...x.cats); else acc.push(x); return acc; }, []);
}
/** L'immagine di copertina di una categoria: una foto vera quando la guida ce l'ha (il personaggio, il primo animale del gruppo, l'oggetto), altrimenti null (sfondo della voce) */
function cover(c) {
  if (c.single?.met) { const x = byId(c.single.met); return x?.image ? { image: x.image, imageUrl: x.imageUrl, face: true } : null; }
  if (c.single?.owned) { const x = byId(c.single.owned); return x?.image ? x : null; }
  if (c.list) return listOf(c.list).find((x) => x.image) || null;
  return null;
}
const whereOpen = new Set();
/** Trofei collegati: la coppa sul tassello (accesa se l'hai preso) e una riga sola che dice cosa serve */
const cupMark = (ids, st, cls = '') => ((ids || []).length ? `<span class="ptile3__cup ${cls} ${ids.every((id) => st.trophies?.[id]) ? 'is-on' : ''}" aria-label="Trofeo collegato">🏆</span>` : '');
const cupLine = (ids, st) => (ids || []).map((id) => byId(id)).filter(Boolean).map((t) => { const on = !!st.trophies?.[t.id], hid = (t.hidden || spoiler.isHidden(t)) && !on;
  return `<p class="pcup ${on ? 'is-on' : ''}"><span aria-hidden="true">🏆</span><span><b>${hid ? 'Un trofeo nascosto' : esc(t.name)}</b>${hid ? '' : ` · ${esc(t.description || '')}`}</span></p>`; }).join('');
/** Colori dei tasselli: la tavolozza dell'app, a rotazione, partendo dal colore della voce (niente muri di un colore solo) */
const PAL = [335, 24, 44, 130, 172, 205, 265, 300, 0, 95];
const hueOf = (n, k) => PAL[(Math.max(0, PAL.indexOf(n.hue)) + k) % PAL.length];
/** I collezionabili di una categoria-elenco */
const az = (a, b) => String(a).localeCompare(String(b), 'it', { sensitivity: 'base', numeric: true });
/** In ordine alfabetico (Mike, 27/11): è più facile trovare la riga da spuntare */
const listOf = (l) => vis(db.collectibles || []).filter((x) => x.categoryId === l.cat && (!l.prefix || x.name.startsWith(l.prefix + ' · ')) && (!l.by || x[l.by] === l.value)).sort((a, b) => az(a.name, b.name));   // sempre in ordine alfabetico (Mike, 27/11); l'ordine del gioco resta nei dati (`menuPos`)   // con `menuPos` (Animali) l'ordine è quello del menu del gioco: così «5/61» torna
/** Le righe del gioco nella scheda di un animale (campi della caccia del 28/11): si vedono aprendo la riga col segnaposto */
const gameInfo = (x) => { const r = [['Classe', x.gameClass], ['Arma consigliata', x.weapon], ['Habitat', x.habitat], ['Dimensioni', x.size], ['Pelle', x.pelt && typeof x.pelt === 'object' ? Object.entries(x.pelt).map(([k, v]) => `${k} ${v}`).join(' · ') : x.pelt], ['Mazzo di Bret', x.bretDeck]].filter(([, v]) => v);
  return `${x.directions ? `<span>${esc(x.directions)}</span>` : ''}${r.length ? `<span class="sitem__facts">${r.map(([k, v]) => `<span><i>${k}</i> ${esc(String(v))}</span>`).join('')}</span>` : ''}`; };
/** { done, total, on, n } di una categoria */
function catCount(c, st) {
  if (c.single) { const l = leaf(c.single, st); return i18n(l, c.single); }
  if (c.items) return { done: c.items.filter((i) => full(i, st)).length, total: c.items.length };
  const l = listOf(c.list), ct = collTally(l, st), ticked = ct.done, total = c.total || (c.tally ? 0 : ct.total);   // come il menu del gioco: niente voci menu:false, auto di Wyman per auto
  const done = Math.max(c.tally ? tallyN(c.tally, ticked, st) : ticked, partsN(c.parts, st));
  return { done: total ? Math.min(done, total) : done, total, ticked };
}
const i18n = (l, i) => (i.counter ? { done: l.n, total: i.total || 0, counter: true, on: l.on } : { done: l.on ? 1 : 0, total: 1, single: true, on: l.on });

const stepper = (key, n, total, min = 0) => `<span class="pstep pstep--tile"><button type="button" data-prog-step="${esc(key)}" data-d="-1" data-max="${total || ''}" data-min="${min}" aria-label="Uno in meno">−</button><b>${n}${total ? `<span> / ${total}</span>` : ''}</b><button type="button" data-prog-step="${esc(key)}" data-d="1" data-max="${total || ''}" data-min="${min}" aria-label="Uno in più">+</button></span>`;

function page(n) {
  const st = progress.get(), tot = count(n, st) || (() => { const all = sections(n).flatMap((s) => s.cats).map((c) => catCount(c, st)); return { done: all.reduce((a, r) => a + r.done, 0), total: all.reduce((a, r) => a + r.total, 0) }; })();
  const reached = spoiler.reachedAct();
  let k = 0;
  // Stesso tassello delle Sfide (.scat): ogni categoria ha il suo disegno e il suo colore. I Contatti hanno il ritratto.
  const tile = (c) => { const r = catCount(c, st); const covered = c.single?.met && !r.on && c.single.chapter > reached;
    const done = r.on || (!r.single && !r.counter && r.total && r.done >= r.total);
    const face = c.single?.met && !covered ? byId(c.single.met) : null;
    // Voci senza sottocategorie (Attrezzatura, Contatti, Rapine): si spunta o si conta dal tassello, la «i» apre due righe di spiegazione
    if (c.single && !c.single.met) { const i = c.single, l = leaf(i, st), kk = k++;
      const [dk, dv] = i.owned ? ['owned', i.owned] : i.met ? ['met', i.met] : i.collected ? ['coll', i.collected] : ['check', i.check || ''];
      const label = i.met ? 'Incontrato' : i.owned ? 'In possesso' : 'Fatto';
      return `<div class="scat ptile3 ptile3--act ${done ? 'is-full' : ''}" style="--h:${hueOf(n, kk)}">
        ${face?.image ? `<img class="ptile3__face" src="${esc(mini(face.image) || face.image)}" data-fallback="${esc([face.image, face.imageUrl].filter(Boolean).join('|'))}" alt="" loading="lazy">` : `<span class="scat__emoji" aria-hidden="true">${covered ? '❔' : esc(c.emoji || '⭐')}</span>`}
        ${cupMark(i.trophies, st)}
        ${covered || !c.desc ? '' : `<button type="button" class="ptile3__i" data-prog-info="${esc(n.id)}/${esc(c.id)}" aria-label="Che cos'è">i</button>`}
        <span class="scat__name">${covered ? 'Da scoprire' : esc(c.name)}</span>
        ${i.counter ? `<span class="pstep pstep--tile"><button type="button" data-prog-step="${esc(i.counter)}" data-d="-1" data-max="${i.total || ''}" aria-label="Uno in meno">−</button><b>${l.n}${i.total ? `<span> / ${i.total}</span>` : ''}</b><button type="button" data-prog-step="${esc(i.counter)}" data-d="1" data-max="${i.total || ''}" aria-label="Uno in più">+</button></span>`
          : `<button type="button" class="ptile3__have ${l.on ? 'is-on' : ''}" role="checkbox" aria-checked="${l.on}" data-prog-${dk}="${esc(dv)}"><span class="srow__tick" aria-hidden="true"><svg><use href="#i-check"/></svg></span>${label}</button>`}</div>`; }
    // Elenchi lunghi (carte, esplorazione, acrobazie): si conta con − e +, l'elenco resta dietro il pulsante in alto
    if (c.tally && !c.parts) return `<div class="scat ptile3 ptile3--act ptile3--go ${done ? 'is-full' : ''}" data-tile-href="#/progressi/${esc(n.id)}/${esc(c.id)}" style="--h:${hueOf(n, k++)}">
        <span class="scat__emoji" aria-hidden="true">${esc(c.emoji || '⭐')}</span>${cupMark(c.trophies, st)}
        <a class="ptile3__i ptile3__list" href="#/progressi/${esc(n.id)}/${esc(c.id)}" aria-label="Apri l'elenco"><svg aria-hidden="true"><use href="#i-list"/></svg></a>
        <span class="scat__name">${esc(c.name)}</span>
        ${stepper(c.tally, r.done, r.total, r.ticked)}</div>`;
    const first = c.single?.met && !covered ? (c.single.counters || [])[0] : null;
    if (first) { const v = Number(st.counters?.[first.key]) || 0;
      return `<div class="scat ptile3 ptile3--act ptile3--go ptile3--who ${done ? 'is-full' : ''}" data-tile-href="#/progressi/${esc(n.id)}/${esc(c.id)}" style="--h:${hueOf(n, k++)}">
        ${face?.image ? `<img class="ptile3__face" src="${esc(mini(face.image) || face.image)}" data-fallback="${esc([face.image, face.imageUrl].filter(Boolean).join('|'))}" alt="" loading="lazy">` : `<span class="scat__emoji" aria-hidden="true">${esc(c.emoji || '👤')}</span>`}
        ${cupMark(c.trophies, st)}
        <span class="scat__name">${esc(c.name)}</span><span class="ptile3__what">${esc(first.name)}</span>
        ${stepper(first.key, v, first.total, 0)}</div>`; }
    const ops = c.items?.some((i) => i.found) ? c.items : null;
    return `<a class="scat ptile3 ${done ? 'is-full' : ''}" href="#/progressi/${esc(n.id)}/${esc(c.id)}" style="--h:${hueOf(n, k++)}">
        ${face?.image ? `<img class="ptile3__face" src="${esc(mini(face.image) || face.image)}" data-fallback="${esc([face.image, face.imageUrl].filter(Boolean).join('|'))}" alt="" loading="lazy">` : `<span class="scat__emoji" aria-hidden="true">${covered ? '❔' : esc(c.emoji || '⭐')}</span>`}
        ${cupMark(c.trophies, st, 'ptile3__cup--l')}
        ${ops ? '' : `<b class="scat__n">${r.single ? (r.on ? '✓' : '—') : `${r.done}${r.total ? `<span> / ${r.total}</span>` : ''}`}</b>`}
        <span class="scat__name">${covered ? 'Da scoprire' : esc(c.name)}</span>
        ${ops ? `<span class="ptile3__two"><span>Scoperte <b>${ops.filter((i) => st.checks?.[i.found] || st.checks?.[i.check]).length}</b> / ${ops.length}</span><span>Smantellate <b>${r.done}</b> / ${r.total}</span></span>` : ''}
        ${r.single || !r.total ? '<span class="sbar sbar--off"></span>' : `<span class="sbar"><i style="width:${Math.min(100, (r.done / r.total) * 100)}%"></i></span>`}</a>`; };
  return `<a class="vback pback" href="#/progressi">‹ Progressi</a>
    <header class="ghead phead2" style="--h:${n.hue ?? 172}"><h1>${esc(n.name)}</h1>${tot ? `<span class="phead2__n"><b>${tot.done}</b> / ${tot.total}</span>` : ''}</header>${cupLine(n.trophies, st)}
    ${sections(n).map((s) => `<section class="pgroup">${s.name ? `<h2 class="pgroup__h">${esc(s.name)}<span>${s.cats.filter((c) => !c.hidden && edizione.has(c, st)).length}</span></h2>${cupLine(s.trophies, st)}` : ''}<div class="scats ptls3">${s.cats.filter((c) => !c.hidden && edizione.has(c, st)).map(tile).join('')}</div></section>`).join('')}`;
}

/** La scheda di un contatto: chi è, se l'hai incontrato (da solo, dalla storia), gli incarichi che ti dà con quanti ne hai fatti, e i suoi contatori */
function contactSheet(n, c, st) {
  const i = c.single, ch = byId(i.met), met = !!st.checks?.[i.check];
  const covered = !met && i.chapter > spoiler.reachedAct();
  const all = sections(n).flatMap((x) => x.cats), hue = hueOf(n, all.indexOf(c));
  const jobs = [...vis(db.missions || []), ...vis(db.sideMissions || [])].filter((m) => m.contact === i.met);
  const done = jobs.filter((m) => st.missions[m.id]?.state === 'completata').length;
  const step = (x) => { const v = Number(st.counters?.[x.key]) || 0;
    return `<div class="cstat"><span class="cstat__name">${esc(x.name)}</span><span class="pstep pstep--tile"><button type="button" data-prog-step="${esc(x.key)}" data-d="-1" data-max="${x.total || ''}" aria-label="Uno in meno">−</button><b>${v}${x.total ? `<span> / ${x.total}</span>` : ''}</b><button type="button" data-prog-step="${esc(x.key)}" data-d="1" data-max="${x.total || ''}" aria-label="Uno in più">+</button></span></div>`; };
  if (covered) return `<a class="vback" href="#/progressi/${esc(n.id)}">‹ ${esc(n.name)}</a><header class="shead" style="--h:${hue}"><span class="scat__emoji" aria-hidden="true">❔</span><div class="shead__text"><h1>Da scoprire</h1></div><p class="shead__lore">Lo incontri più avanti nella storia.</p></header>`;
  return `<a class="vback" href="#/progressi/${esc(n.id)}">‹ ${esc(n.name)}</a>
    <header class="shead shead--who" style="--h:${hue}">${ch?.image ? `<img class="ptile3__face" src="${esc(mini(ch.image) || ch.image)}" data-fallback="${esc([ch.image, ch.imageUrl].filter(Boolean).join('|'))}" alt="">` : `<span class="scat__emoji" aria-hidden="true">👤</span>`}
      <div class="shead__text"><h1>${esc(c.name)}</h1>${ch?.role ? `<p class="shead__role">${esc(ch.role)}</p>` : ''}</div>
      ${c.desc ? `<p class="shead__lore">${esc(c.desc)}</p>` : ''}
      <div class="cmeta"><button type="button" class="cpill ${met ? 'is-on' : ''}" role="checkbox" aria-checked="${met}" data-prog-check="${esc(i.check)}"><svg aria-hidden="true"><use href="#i-check"/></svg>${met ? 'Incontrato' : 'Non ancora incontrato'}</button>
        <a class="cpill cpill--link" href="#/personaggi/${esc(i.met)}">Scheda completa ›</a></div></header>
    ${cupLine(c.trophies, st)}
    ${jobs.length ? `<section class="pgroup"><h2 class="pgroup__h">Incarichi<span>${done} / ${jobs.length}</span></h2><span class="sbar"><i style="width:${(done / jobs.length) * 100}%;background:hsl(${hue} 78% 56%)"></i></span>
      <ul class="slist cjobs">${jobs.map((m) => { const on = st.missions[m.id]?.state === 'completata', named = spoiler.missionNamed(m) || !!st.missions[m.id]?.state;
        return `<li class="sitem ${on ? 'is-done' : ''}"><button type="button" class="srow sitem__tick ${on ? 'is-done' : ''}" role="checkbox" aria-checked="${on}" data-prog-mission="${esc(m.id)}"><span class="srow__tick" aria-hidden="true"><svg><use href="#i-check"/></svg></span><span class="srow__main"><span class="srow__name">${named ? esc(m.title) : 'Da scoprire'}</span><span class="srow__todo">${m.optional || m.kind ? 'Opzionale' : 'Missione'}</span></span></button>${named ? `<a class="sitem__pin" href="#/missioni/${esc(m.id)}" aria-label="Apri la missione"><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>` : ''}</li>`; }).join('')}</ul></section>` : ''}
    ${(i.counters || []).length ? `<section class="pgroup"><h2 class="pgroup__h">Nel menu del gioco</h2><div class="cstats" style="--h:${hue}">${i.counters.map(step).join('')}</div></section>` : ''}`;
}

/** Terzo livello: la scheda che entra da destra, con le cose da spuntare. Solo nomi: niente muri di parole. */
let listQ = '', listKey = '', hit = '';
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const finder = () => `<label class="pfind"><svg aria-hidden="true"><use href="#i-search"/></svg><input class="input" type="search" data-prog-q value="${esc(listQ)}" placeholder="Cerca in questo elenco" autocomplete="off" autocorrect="off" aria-label="Cerca in questo elenco"></label>`;
function sheet(n, c, query = {}) {
  const key = `${n.id}/${c.id}`; if (key !== listKey) { listKey = key; listQ = ''; hit = ''; }
  if (query.apri) { hit = query.apri; listQ = ''; }
  const st = progress.get(), r = catCount(c, st);
  const tick = (on, attr, name, where = '', id = '', extra = '', half = false) => { const it = id ? byId(id) : null, mineEd = edizione.has(it, st);
    if (it?.edition) name += edizione.chip(it) + (mineEd ? '' : edizione.OFF);
    const sfc = id ? soffiate.chip(id) : '';
    return `<li class="sitem ${sfc ? 'sitem--sf' : ''} ${on && !half ? 'is-done' : ''} ${half ? 'is-half' : ''} ${mineEd ? '' : 'is-ed-off'} ${where && whereOpen.has(id) ? 'is-open' : ''} ${id && id === hit ? 'is-hit' : ''} ${extra ? 'sitem--n' : ''}" data-en="${esc(byId(id)?.nameEn || '')}" ${listQ && !norm(name + ' ' + (byId(id)?.nameEn || '')).includes(norm(listQ)) ? 'hidden' : ''}><button type="button" class="srow sitem__tick ${on && !half ? 'is-done' : ''} ${half ? 'is-half' : ''}" role="checkbox" aria-checked="${on}" ${attr}><span class="srow__tick" aria-hidden="true"><svg><use href="#i-check"/></svg></span><span class="srow__main"><span class="srow__name">${name}</span></span></button>${sfc}${extra}${where ? `<button type="button" class="sitem__pin" data-prog-where="${esc(id)}" aria-label="Dove si trova"><svg aria-hidden="true"><use href="#i-pin"/></svg></button><p class="sitem__where">${where}</p>` : ''}</li>`; };
  let body;
  if (c.single?.met) return contactSheet(n, c, st);
  if (c.single?.counter) { const l = leaf(c.single, st), k = esc(c.single.counter), max = c.single.total || '';
    body = `<div class="pbig"><button type="button" data-prog-step="${k}" data-d="-1" data-max="${max}" aria-label="Uno in meno">−</button><b>${l.n}${max ? `<span> / ${max}</span>` : ''}</b><button type="button" data-prog-step="${k}" data-d="1" data-max="${max}" aria-label="Uno in più">+</button></div>`; }
  else if (c.single) { const i = c.single, l = leaf(i, st); const [k, v] = i.owned ? ['owned', i.owned] : i.collected ? ['coll', i.collected] : i.met ? ['met', i.met] : ['check', i.check];
    const label = i.met ? 'Incontrato' : i.owned ? 'In possesso' : 'Fatto'; const to = i.met ? `#/personaggi/${esc(i.met)}` : i.owned ? `#/armi/${esc(i.owned)}` : '';
    body = `<ul class="slist">${tick(l.on, `data-prog-${k}="${esc(v)}"`, label)}</ul>${to ? `<a class="pcf__link" href="${to}">Apri la scheda ›</a>` : ''}`; }
  else if (c.items?.some((i) => i.found)) { const f = (i) => !!(st.checks?.[i.found] || st.checks?.[i.check]);
    body = `<p class="opsum"><span>Scoperte <b>${c.items.filter(f).length}</b> / ${c.items.length}</span><span>Smantellate <b>${r.done}</b> / ${r.total}</span></p>
      <ul class="slist oplist">${c.items.slice().sort((x, y) => az(x.name, y.name)).map((i) => { const on = !!st.checks?.[i.check], fo = f(i);
        return `<li class="sitem op ${on ? 'is-done' : ''}"><span class="op__name">${esc(i.name)}</span><span class="op__btns"><button type="button" class="cpill ${fo ? 'is-on' : ''}" role="checkbox" aria-checked="${fo}" data-prog-op="${esc(i.found)}" data-op-done="${esc(i.check)}" data-op="found"><svg aria-hidden="true"><use href="#i-eye"/></svg>Scoperta</button><button type="button" class="cpill ${on ? 'is-on' : ''}" role="checkbox" aria-checked="${on}" data-prog-op="${esc(i.found)}" data-op-done="${esc(i.check)}" data-op="done"><svg aria-hidden="true"><use href="#i-check"/></svg>Smantellata</button></span></li>`; }).join('')}</ul>`; }
  else if (c.items) body = `${c.items.length > 12 ? finder() : ''}<ul class="slist ${c.items.some((i) => i.check && i.counter) ? 'slist--even' : ''}">${c.items.slice().sort((x, y) => az(x.name, y.name)).map((i) => { const l = leaf(i, st); const [k, v] = i.check ? ['check', i.check] : i.collected ? ['coll', i.collected] : i.owned ? ['owned', i.owned] : ['met', i.met];
      const n = i.check && i.counter ? `<span class="sitem__n">${i.where ? `<a class="sitem__list" href="${esc(i.where)}" aria-label="Dove sono"><svg aria-hidden="true"><use href="#i-list"/></svg></a>` : ''}${stepper(i.counter, l.n, i.total, rowTicked(i, st))}</span>` : '';
      return tick(l.on, `data-prog-${k}="${esc(v)}"`, esc(i.name) + (n ? `<span class="srow__what">${esc(i.counterName || '')}</span>` : ''), '', i.check || '', n, !!n && l.on && !l.full); }).join('')}</ul>`;
  else { const cut = c.list.prefix ? c.list.prefix.length + 3 : 0;
    const part = (x) => `<div class="cstat"><span class="cstat__name">${esc(x.name)}</span>${stepper(x.key, Math.min(x.total || Infinity, Number(st.counters?.[x.key]) || 0), x.total, 0)}</div>`;
    body = `${c.parts ? `<div class="cstats cstats--parts" style="--h:${hueOf(n, sections(n).flatMap((x) => x.cats).indexOf(c))}">${c.parts.map(part).join('')}</div><p class="small muted ptally__note">Copia i quattro numeri dal gioco. Sotto, l'elenco per chi vuole sapere dove stanno.</p>` : c.tally ? `<div class="pbig pbig--tally">${stepper(c.tally, r.done, r.total, r.ticked).replace(/^<span class="pstep pstep--tile">|<\/span>$/g, '')}</div><p class="small muted ptally__note">Copia il numero dal gioco. Sotto, l'elenco per chi vuole sapere dove stanno.</p>` : ''}${listOf(c.list).length > 12 ? finder() : ''}<ul class="slist">${listOf(c.list).filter((x) => x.menu !== false).map((x) => tick(!!st.collectibles?.[x.id], `data-prog-coll="${esc(x.id)}"`, esc(lower(x.name.slice(cut))), gameInfo(x), x.id)).join('')}</ul>
      ${c.rest ? (() => { const mine = new Set(listOf(c.list).map((x) => x.id)), more = listOf(c.rest).filter((x) => !mine.has(x.id)); return more.length ? `<h2 class="pgroup__h">${esc(c.restName || 'Gli altri')}<span>${more.length}</span></h2><ul class="slist">${more.map((x) => tick(!!st.collectibles?.[x.id], `data-prog-coll="${esc(x.id)}"`, esc(x.name), gameInfo(x), x.id)).join('')}</ul>` : ''; })() : ''}
      ${(() => { const off = listOf(c.list).filter((x) => x.menu === false); return off.length ? `<h2 class="pgroup__h">Il gioco non le conta</h2><ul class="slist">${off.map((x) => tick(!!st.collectibles?.[x.id], `data-prog-coll="${esc(x.id)}"`, esc(lower(x.name.slice(cut))), gameInfo(x), x.id)).join('')}</ul>` : ''; })()}`; }
  const all = sections(n).flatMap((x) => x.cats), hue = hueOf(n, all.indexOf(c));
  const face = c.single?.met ? byId(c.single.met) : null;
  const sfIds = c.items ? c.items.map((i) => i.check).filter(Boolean) : c.list ? listOf(c.list).map((x) => x.id) : c.single?.check ? [c.single.check] : [];
  const sfHint = sfIds.length ? soffiate.hint(null, { ids: sfIds, choices: c.items || c.single ? sfIds.map((id) => ({ id })) : null }) : '';
  return `<a class="vback" href="#/progressi/${esc(n.id)}">‹ ${esc(n.name)}</a>
    <header class="shead" style="--h:${hue}">${face?.image ? `<img class="ptile3__face" src="${esc(mini(face.image) || face.image)}" data-fallback="${esc([face.image, face.imageUrl].filter(Boolean).join('|'))}" alt="">` : `<span class="scat__emoji" aria-hidden="true">${esc(c.emoji || '⭐')}</span>`}
      <div class="shead__text"><h1>${esc(c.name)}</h1></div>${c.desc && !(c.single?.met && !leaf(c.single, st).on && c.single.chapter > spoiler.reachedAct()) ? `<p class="shead__lore">${esc(c.desc)}</p>` : ''}
      ${r.single || c.items?.some((i) => i.found) ? '' : `<b class="scat__n">${r.done}${r.total ? `<span> / ${r.total}</span>` : ''}</b>${r.total ? `<span class="sbar"><i style="width:${Math.min(100, (r.done / r.total) * 100)}%"></i></span>` : ''}`}</header>
    ${cupLine(c.trophies, st)}
    ${sfHint}
    ${body}`;
}

/** Dove sta, dentro Progressi, una voce da spuntare: la sua scheda, con la riga evidenziata (dalla ricerca, Mike 28/11) */
export function routeForItem(id) {
  const it = byId(id); if (!it) return null;
  for (const n of db.progressi || []) for (const c of sections(n).flatMap((s) => s.cats)) if (c.list && [...listOf(c.list), ...(c.rest ? listOf(c.rest) : [])].some((x) => x.id === id)) return `/progressi/${n.id}/${c.id}?apri=${id}`;
  return null;
}
/** Le righe di Progressi con una spunta (sport, gare, operazioni…): per le soffiate sono voci come le altre */
export function rowsIndex() {
  const out = [];
  for (const n of db.progressi || []) for (const c of sections(n).flatMap((s) => s.cats)) {
    for (const i of c.items || []) if (i.check) out.push({ id: i.check, name: i.name, href: `#/progressi/${n.id}/${c.id}` });
    if (c.single?.check) out.push({ id: c.single.check, name: c.single.name || c.name, href: `#/progressi/${n.id}/${c.id}` });
  }
  return out;
}
export function render(params, query) {
  const n = params.id ? (db.progressi || []).find((x) => x.id === params.id && (x.groups || x.catsFrom)) : null;
  const c = n && params.cat ? sections(n).flatMap((s) => s.cats).find((x) => x.id === params.cat) : null;
  if (c) { if (query?.apri) setTimeout(() => { history.replaceState(history.state, '', location.hash.replace(/[?&]apri=[^&]*/, '')); document.querySelector('.sitem.is-hit')?.scrollIntoView({ block: 'center' }); }, 60);
    return { left: '', right: sheet(n, c, query), show: 'right', accent: 'teal', title: c.name }; }
  listKey = '';
  return { left: n ? page(n) : index(), right: '', show: 'left', accent: 'teal', title: n ? n.name : 'Progressi' };
}

export function bind(root, rerender) {
  root.addEventListener('input', (e) => {
    const q = e.target.closest('[data-prog-q]');
    if (q) { listQ = q.value; const k = norm(listQ); for (const li of q.closest('.page__inner, .page')?.querySelectorAll('.slist > li') || []) li.hidden = !!k && !norm(li.querySelector('.srow__name, .op__name')?.textContent + ' ' + (li.dataset.en || '')).includes(k); return; }
    const f = e.target.closest('[data-prog-find]');
    if (f) { const box = root.querySelector('[data-prog-found]'); if (box) box.innerHTML = f.value.trim().length < 2 ? '' : (quickRows(f.value, 8) || '<p class="small muted">Niente da segnare con questo nome.</p>'); }
  });
  root.addEventListener('click', (e) => {
    // Caselle con il contatore: tutta la casella apre l'elenco (Mike, 28/11), tranne − e +
    const tl = e.target.closest('[data-tile-href]'); if (tl && !e.target.closest('button, a')) { location.hash = tl.dataset.tileHref; return; }
    const inf = e.target.closest('[data-prog-info]');
    if (inf) { const [nid, cid] = inf.dataset.progInfo.split('/'); const n = (db.progressi || []).find((x) => x.id === nid); const c = n && sections(n).flatMap((x) => x.cats).find((x) => x.id === cid); if (!c) return;
      const i = c.single || {}, to = i.met ? `#/personaggi/${esc(i.met)}` : i.owned ? `#/armi/${esc(i.owned)}` : '';
      const body = document.createElement('div');
      const cups = (i.trophies || []).map((id) => byId(id)).filter(Boolean).map((t) => `<p class="pinfo pinfo--cup"><span class="pinfo__e" aria-hidden="true">🏆</span><span><b>${(t.hidden || spoiler.isHidden(t)) && !progress.get().trophies?.[t.id] ? 'Un trofeo nascosto' : `Trofeo «${esc(t.name)}»`}</b>${(t.hidden || spoiler.isHidden(t)) && !progress.get().trophies?.[t.id] ? '' : `<br>${esc(t.description || '')}`}</span></p>`).join('');
      body.innerHTML = `<p class="pinfo"><span class="pinfo__e" aria-hidden="true">${esc(c.emoji || '')}</span>${esc(c.desc || '')}</p>${cups}${to ? `<div class="actions" style="margin-bottom:0"><a class="btn btn--ghost" href="${to}">Scheda completa</a></div>` : ''}`;
      body.addEventListener('click', (ev) => { if (ev.target.closest('a')) setTimeout(() => document.querySelector('.sheet-backdrop')?.click(), 0); });
      showSheet({ title: c.name, body }); return; }
    const w = e.target.closest('[data-prog-where]');
    if (w) { const id = w.dataset.progWhere; if (whereOpen.has(id)) whereOpen.delete(id); else whereOpen.add(id); w.closest('.sitem')?.classList.toggle('is-open'); return; }
    const b = e.target.closest('[data-prog-op],[data-prog-check],[data-prog-owned],[data-prog-coll],[data-prog-met],[data-prog-step],[data-prog-mission]'); if (!b) return;
    const d = b.dataset;
    if (d.progOp) progress.update((s) => { s.checks = s.checks || {}; const fo = !!(s.checks[d.progOp] || s.checks[d.opDone]), on = !!s.checks[d.opDone];
      // smantellata vuol dire anche scoperta; togliere «scoperta» toglie tutte e due
      if (d.op === 'done') { if (on) delete s.checks[d.opDone]; else { s.checks[d.opDone] = true; s.checks[d.progOp] = true; } if (on) s.checks[d.progOp] = true; }
      else if (fo) { delete s.checks[d.progOp]; delete s.checks[d.opDone]; } else s.checks[d.progOp] = true; });
    else if (d.progCheck) progress.toggleCheck(d.progCheck);
    else if (d.progOwned) progress.toggleOwned(d.progOwned);
    else if (d.progColl) progress.toggleCollected(d.progColl);
    else if (d.progMet) progress.toggleDiscovered(d.progMet);
    else if (d.progMission) progress.setMissionState(d.progMission, progress.missionState(d.progMission) === 'completata' ? null : 'completata');
    else if (d.progStep) progress.update((s) => { s.counters = s.counters || {}; const max = Number(d.max) || Infinity; const min = Number(d.min) || 0; const v = Math.max(min, Math.min(max, Math.max(Number(s.counters[d.progStep]) || 0, min) + Number(d.d))); if (v) s.counters[d.progStep] = v; else delete s.counters[d.progStep]; });
    rerender();
  });
}
