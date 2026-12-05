/**
 * Veicoli: come la pagina «Progresso / Veicoli» del gioco.
 * Sei schede (Auto, Motocicli quad e bici, Imbarcazioni, Velivoli, Servizio, Speciali), ogni scheda divisa
 * nelle classi del gioco con «Scoperti X / Y». I totali stanno in vehicles.json → groups (dal gioco di Mike, 20/11).
 * Il garage è personale: i veicoli della guida si segnano con la chiave; quelli che nella guida non ci sono
 * si aggiungono a mano (progress.myVehicles) e finiscono anche nel Pacchetto per Claude.
 */
import { db, byId } from '../data.js';
import * as progress from '../store/progress.js';
import { esc, statusChip } from '../ui/dom.js';
import { sectionHead, backLink, hero, vis, sectionOf, extrasHtml, galleryHtml, mini } from './shared.js';
import { veicoliFound } from './punteggio.js';
import * as spoiler from '../spoiler.js';
import { specSheet } from './specs.js';
import * as edizione from '../edizione.js';
import * as soffiate from './soffiate.js';

const section = sectionOf('garage');
const SRC = { stampa: 'stampa', rumor: 'rumor', leak: 'leak', community: 'community' };
const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const groups = () => db.vehicleGroups || [];
const classes = () => groups().flatMap((g) => g.classes.map((c) => ({ ...c, group: g })));
export const classOf = (id) => classes().find((c) => c.id === id) || null;
export const classLabel = (id) => (id === 'fuori-elenco' ? 'Fuori elenco' : classOf(id)?.name || id || '');
/** Totale dei veicoli del gioco e quanti ne hai scoperti (somma dei contatori delle schede) */
export function vehicleCounts(st = progress.get()) {
  const groupsFound = veicoliFound(st);
  return { groups: groupsFound, total: groupsFound.reduce((a, x) => a + x.total, 0), found: groupsFound.reduce((a, x) => a + x.n, 0) };
}
/** Dal 28/11 «scoperto» e «nel garage» sono due segni. Una volta sola: i veicoli segnati finora (che volevano dire «scoperto»)
 *  diventano scoperti e il garage riparte vuoto: ci metti solo quelli che hai davvero. I contatori non cambiano. */
const FOUND = 'veh:', V2 = 'veh:v2';
export function migrate() {
  const st = progress.get(); if (st.checks?.[V2] || !(db.vehicles || []).length) return;
  const ids = new Set(db.vehicles.map((v) => v.id));
  progress.update((s) => { s.checks = s.checks || {}; for (const id of Object.keys(s.owned || {})) if (ids.has(id)) { s.checks[FOUND + id] = s.owned[id]; delete s.owned[id]; } s.checks[V2] = true; });
}

const href = (o = {}) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v) p.set(k, v); const s = p.toString(); return `#/veicoli${s ? '?' + s : ''}`; };

/** Foto delle righe: la miniatura (mini 160 px), mai la foto intera: con le foto intere Safari su iPhone si chiudeva (Dada, 20/11) */
function thumb(x, folder) {
  const m = mini(x.image, folder); const chain = [x.image, x.imageUrl].filter(Boolean);
  const src = m || chain.shift();
  return `<img src="${esc(src)}" ${chain.length ? `data-fallback="${esc(chain.join('|'))}"` : ''} alt="" loading="lazy" decoding="async">`;
}
/** L'ultimo tocco su «Scoperto» / «Nel garage» si può annullare, come nelle armi */
let undo = null;
const undoBtn = () => (undo && Date.now() - undo.t < 60000 ? `<button type="button" class="wundo" data-veh-undo><svg aria-hidden="true"><use href="#i-back"/></svg>Annulla</button>` : '');
const snap = (id) => { const st = progress.get(); undo = { id, owned: st.owned?.[id], found: st.checks?.[FOUND + id], t: Date.now() }; };
const stepper = (x, big) => `${big ? '<div class="pbig pbig--tally">' : '<span class="pstep pstep--tile">'}<button type="button" data-prog-step="${esc(x.counter)}" data-d="-1" data-max="${x.total}" data-min="${x.min}" aria-label="Uno in meno">−</button><b>${x.n}<span> / ${x.total}</span></b><button type="button" data-prog-step="${esc(x.counter)}" data-d="1" data-max="${x.total}" data-min="${x.min}" aria-label="Uno in più">+</button>${big ? '</div>' : '</span>'}`;

export function render(params, query) {
  const it = params.id ? byId(params.id) : null;
  const st = progress.get(), own = st.owned || {}, chk = st.checks || {}, mine = st.myVehicles || {};
  if (it) return detail(it, own, chk);

  const all = vis(db.vehicles);
  const { groups: fnd, total, found } = vehicleCounts(st);
  const q = fold(query.q).trim();
  // Riga di un veicolo: la scheda a sinistra; a destra «scoperto» (occhio) e «nel garage» (spunta)
  const item = (x, eye = true) => `<div class="row wrow ${edizione.has(x) ? '' : 'is-ed-off'}"><a class="wrow__main" href="#/veicoli/${esc(x.id)}">
      <span class="row__thumb">${x.image ? thumb(x, 'mini') : '<svg aria-hidden="true"><use href="#i-car"/></svg>'}</span>
      <span><span class="row__title">${esc(x.name)}${edizione.chip(x)}</span><span class="row__meta">${edizione.has(x) ? '' : 'Non è nella tua edizione · '}${esc(q || !eye ? classLabel(x.class) : (x.manufacturer || ''))}${x.status !== 'verificato' ? ` · ${esc(SRC[x.source] || 'da verificare')}` : ''}</span></span></a>
      <span class="wrow__marks">${!eye ? '' : `<button type="button" class="wrow__have wrow__have--eye ${own[x.id] || chk[FOUND + x.id] ? 'is-on' : ''}" role="checkbox" aria-checked="${!!(own[x.id] || chk[FOUND + x.id])}" data-found="${esc(x.id)}" aria-label="Scoperto"><span class="srow__tick" aria-hidden="true"><svg><use href="#i-eye"/></svg></span></button>`}
      <button type="button" class="wrow__have ${own[x.id] ? 'is-on' : ''}" role="checkbox" aria-checked="${!!own[x.id]}" data-own="${esc(x.id)}" aria-label="Nel garage"><span class="srow__tick" aria-hidden="true"><svg><use href="#i-check"/></svg></span></button></span></div>`;
  const mineRow = ([id, m]) => `<div class="row wrow"><button class="wrow__main" type="button" data-mine="${esc(id)}"><span class="row__thumb"><svg aria-hidden="true"><use href="#i-key"/></svg></span><span><span class="row__title">${esc(m.name)}</span><span class="row__meta">${esc(classLabel(m.cls))} · aggiunto da te</span></span></button></div>`;
  const tools = `<div class="wtools wtools--one"><input class="input" type="search" placeholder="Cerca un veicolo…" value="${esc(query.q || '')}" data-vehicle-q aria-label="Cerca un veicolo" autocomplete="off" autocorrect="off" enterkeyhint="search"></div>`;
  const head = '<a class="vback pback" href="#/progressi">‹ Progressi</a>' + sectionHead(section, `${found} / ${total} scoperti`);
  // trofei collegati ai veicoli: una riga sola ciascuno, come nelle altre pagine di Progressi (progressi.json → veicoli.trophies)
  const cups = ((db.progressi || []).find((n) => n.id === 'veicoli')?.trophies || []).map((id) => byId(id)).filter(Boolean).map((t) => { const on = !!st.trophies?.[t.id], hid = (t.hidden || spoiler.isHidden(t)) && !on; return `<p class="pcup ${on ? 'is-on' : ''}"><span aria-hidden="true">🏆</span><span><b>${hid ? 'Un trofeo nascosto' : esc(t.name)}</b>${hid ? '' : ` · ${esc(t.description || '')}`}</span></p>`; }).join('');

  if (q) {
    const hits = all.filter((v) => fold(`${v.name} ${v.manufacturer || ''} ${v.realModel || ''} ${classLabel(v.class)}`).includes(q));
    const myHits = Object.entries(mine).filter(([, m]) => fold(m.name).includes(q));
    const left = `${head}${tools}
      <div class="wheel-panel wresults"><span class="kicker kicker--accent">${hits.length === 1 ? '1 veicolo trovato' : `${hits.length} veicoli trovati`}</span>
        ${hits.map((x) => item(x)).join('')}${myHits.map(mineRow).join('')}
        ${hits.length ? '' : `<p class="muted small">Nella guida non c'è niente con «${esc(query.q)}».</p>`}
        <button class="btn btn--solid vadd" type="button" data-vadd="${esc(query.q)}"><svg aria-hidden="true"><use href="#i-key"/></svg>Aggiungi «${esc(query.q)}»</button></div>`;
    return { left, right: '', show: 'left', accent: section.accent, title: 'Veicoli' };
  }

  const EMO = { auto: '🚗', moto: '🏍️', imbarcazioni: '🚤', velivoli: '✈️', servizio: '🚚', speciali: '⭐' };
  const HUES = [205, 265, 172, 24, 44, 335, 130, 300, 0, 95];
  const g = query.gruppo ? fnd.find((x) => x.id === query.gruppo) : null;
  const one = g && g.classes.length === 1;
  const c = g ? (one ? g.classes[0] : g.classes.find((x) => x.id === query.classe) || null) : null;
  const myList = Object.entries(mine);

  // Terzo livello: l'elenco di una classe. Contatore grande in alto, sotto i veicoli con i due segni
  if (c) {
    const l = all.filter((v) => v.class === c.id).sort((a, b) => a.name.localeCompare(b.name, 'it')), my = myList.filter(([, m]) => m.cls === c.id);
    const legend = `<p class="wlegend">${undoBtn()}<span class="wlegend__f"><i><svg aria-hidden="true"><use href="#i-eye"/></svg></i>scoperto</span><span class="wlegend__o"><i><svg aria-hidden="true"><use href="#i-check"/></svg></i>nel garage</span></p>`;
    const left = `<a class="vback pback" href="${one ? '#/veicoli' : href({ gruppo: g.id })}">‹ ${esc(one ? 'Veicoli' : g.name)}</a>
      <header class="ghead phead2" style="--h:205"><h1>${esc(c.name)}</h1></header>
      ${stepper(c, true)}
      <div class="whead whead--legend">${legend}</div>
      ${l.length || my.length ? `<div class="wlist">${l.map((x) => item(x)).join('')}${my.map(mineRow).join('')}</div>` : '<p class="muted small">Nella guida non ce n\'è ancora nessuno.</p>'}
      <button class="btn btn--ghost vadd" type="button" data-vadd="" data-vadd-cls="${esc(c.id)}"><svg aria-hidden="true"><use href="#i-key"/></svg>Aggiungi un veicolo che non c'è</button>`;
    return { left, right: '', show: 'left', accent: section.accent, title: c.name, fromTop: true }; }

  // Secondo livello: le classi di una scheda, a caselle con il contatore (come «Voli sotto i ponti»); tutta la casella apre l'elenco
  if (g) {
    const tile = (x, k) => { const to = href({ gruppo: g.id, classe: x.id }), cv = all.find((v) => v.id === x.cover && v.image) || all.find((v) => v.class === x.id && v.image);
      return `<div class="scat ptile3 ptile3--act ptile3--go ${x.n >= x.total ? 'is-full' : ''}" data-tile-href="${to}" style="--h:${HUES[k % HUES.length]}">
        ${cv ? `<span class="ptile3__face vtile__face">${thumb(cv, 'mini')}</span>` : '<span class="scat__emoji" aria-hidden="true">🚗</span>'}
        <a class="ptile3__i ptile3__list" href="${to}" aria-label="Apri l'elenco"><svg aria-hidden="true"><use href="#i-list"/></svg></a>
        <span class="scat__name">${esc(x.name)}</span>
        ${stepper(x)}</div>`; };
    const left = `<a class="vback pback" href="#/veicoli">‹ Veicoli</a>
      <header class="ghead phead2" style="--h:205"><h1>${esc(g.name)}</h1><span class="phead2__n"><b>${g.n}</b> / ${g.total}</span></header>
      <div class="scats ptls3">${g.classes.map(tile).join('')}</div>`;
    return { left, right: '', show: 'left', accent: section.accent, title: g.name, fromTop: true }; }

  // Primo livello: le sei schede del gioco, a caselle con la barra (come Sport, Gare, Poligoni)
  const garage = all.filter((v) => own[v.id]).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const gtile = (x, k) => `<a class="scat ptile3 ${x.n >= x.total ? 'is-full' : ''}" href="${href({ gruppo: x.id })}" style="--h:${HUES[k % HUES.length]}">
      <span class="scat__emoji" aria-hidden="true">${EMO[x.id] || '🚗'}</span>
      <b class="scat__n">${x.n}<span> / ${x.total}</span></b>
      <span class="scat__name">${esc(x.name)}</span>
      <span class="sbar"><i style="width:${Math.min(100, (x.n / x.total) * 100)}%"></i></span></a>`;
  const left = `${head}${cups}
    <div class="scats ptls3 vtiles">${fnd.map(gtile).join('')}</div>
    ${tools}
    <section class="wlocker"><h2 class="pgroup__h wzaino__h">Il tuo garage${undoBtn()}<span>${garage.length}</span></h2>
      ${garage.length ? `<div class="wlist">${garage.map((x) => item(x, false)).join('')}</div>` : '<p class="muted small">Vuoto. Entra in una categoria e segna quelli che hai parcheggiato davvero.</p>'}</section>`;
  return { left, right: '', show: 'left', accent: section.accent, title: 'Veicoli', fromTop: true };
}

function detail(it, own, chk) {
  const c = classOf(it.class);
  const isOwn = !!own[it.id], isFound = isOwn || !!chk[FOUND + it.id];
  const right = `
    ${backLink(c ? `/veicoli?gruppo=${c.group.id}${c.group.classes.length > 1 ? '&classe=' + c.id : ''}` : '/veicoli', c ? c.name : 'Veicoli')}
    ${hero(it, { kicker: `${c ? `${c.group.name}${c.group.classes.length > 1 ? ' · ' + c.name : ''}` : classLabel(it.class)}${it.manufacturer ? ' · ' + it.manufacturer : ''}`, title: it.name, chips: statusChip(it) })}
    ${soffiate.hint(it)}
    <div class="actions actions--w actions--w2">
      <button class="btn btn--ghost wstate wstate--found ${isFound ? 'is-on' : ''}" type="button" role="checkbox" aria-checked="${isFound}" data-found="${esc(it.id)}"><svg aria-hidden="true"><use href="#i-eye"/></svg>Scoperto</button>
      <button class="btn btn--ghost wstate wstate--own ${isOwn ? 'is-on' : ''}" type="button" role="checkbox" aria-checked="${isOwn}" data-own="${esc(it.id)}"><svg aria-hidden="true"><use href="#i-check"/></svg>Nel garage</button>
    </div>
    ${it.class === 'fuori-elenco' ? '<p class="small muted">Visto nel mondo di gioco ma non nell\'elenco dei veicoli del gioco: non conta per «Scoperti».</p>' : ''}
    <div class="prose">${spoiler.wrap(it, `<p class="dropcap">${esc(it.description || 'Scheda in arrivo.')}</p>`)}</div>
    ${extrasHtml(it)}
    ${specSheet(it, 'vehicle')}
    ${galleryHtml(it)}
    ${it.howToGet && !/^Da verificare\.?$/.test(it.howToGet.trim()) ? `<div class="block"><span class="kicker">Come ottenerlo</span><div class="prose">${spoiler.wrap(it, `<p>${esc(it.howToGet)}</p>`)}</div></div>` : ''}
    <p class="source-line">Fonte: ${esc(it.source)}${it.sourceUrl ? ` · <a href="${esc(it.sourceUrl)}" target="_blank" rel="noopener">fonte</a>` : ''}</p>`;
  return { left: '', right, show: 'right', accent: section.accent, title: it.name };
}

/** Foglio per aggiungere un veicolo che nella guida non c'è: nome + classe, come nel gioco */
async function addSheet(name = '', preset = '') {
  const { showSheet } = await import('../ui/sheet.js');
  let gid = (classOf(preset)?.group.id) || groups()[0].id;
  const body = document.createElement('div');
  const paint = () => {
    const g = groups().find((x) => x.id === gid);
    body.innerHTML = `<label class="small muted" for="vadd-name">Nome, come lo vedi nel gioco</label>
      <input class="input" id="vadd-name" type="text" value="${esc(body.querySelector('#vadd-name')?.value ?? name)}" autocomplete="off" autocorrect="off">
      <p class="small muted vadd__hint">Tocca la classe: lo segno tra gli scoperti.</p>
      <div class="vtabs vtabs--sheet">${groups().map((x) => `<button type="button" role="tab" aria-selected="${x.id === gid}" data-vg="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>
      <div class="chips vadd__cls">${g.classes.map((x) => `<button type="button" class="chip chip--btn ${x.id === preset ? 'is-on' : ''}" data-vc="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>`;
  };
  paint();
  const sh = showSheet({ title: 'Aggiungi un veicolo', body });
  body.addEventListener('click', (e) => {
    const t = e.target.closest('[data-vg]'); if (t) { gid = t.dataset.vg; paint(); return; }
    const c = e.target.closest('[data-vc]'); if (!c) return;
    const inp = body.querySelector('#vadd-name'); const v = inp.value.trim();
    if (!v) { inp.focus(); inp.classList.add('is-error'); return; }
    progress.addMyVehicle(v, c.dataset.vc); sh.close(); setTimeout(() => document.dispatchEvent(new CustomEvent('leonida:rerender')), 0);
    location.hash = href({ gruppo: classOf(c.dataset.vc).group.id, classe: classOf(c.dataset.vc).group.classes.length > 1 ? c.dataset.vc : '' });
  });
}

async function mineSheet(id, rerender) {
  const m = (progress.get().myVehicles || {})[id]; if (!m) return;
  const { showSheet } = await import('../ui/sheet.js');
  const sh = showSheet({ title: m.name, body: `<p>${esc(classLabel(m.cls))} · aggiunto da te il ${new Date(m.at).toLocaleDateString('it-IT')}.</p><p class="small muted">Non è ancora nella guida.</p><div class="actions"><button class="btn btn--ghost" type="button" data-mine-del>Toglilo</button></div>` });
  sh.el.querySelector('[data-mine-del]').onclick = () => { progress.removeMyVehicle(id); sh.close(); rerender(); };
}

export function bind(root, rerender) {
  root.addEventListener('click', (e) => {
    if (!location.hash.startsWith('#/veicoli')) return;
    if (e.target.closest('[data-veh-undo]') && undo) { const u = undo; undo = null;
      progress.update((s) => { s.owned = s.owned || {}; s.checks = s.checks || {}; if (u.owned) s.owned[u.id] = u.owned; else delete s.owned[u.id]; if (u.found) s.checks[FOUND + u.id] = u.found; else delete s.checks[FOUND + u.id]; }); rerender(); return; }
    const f = e.target.closest('[data-own]');
    // «Nel garage» vuol dire anche scoperto; togliere «Scoperto» toglie anche il garage
    if (f) { e.preventDefault(); const id = f.dataset.own; snap(id); progress.toggleOwned(id); if (progress.isOwned(id)) progress.update((s) => { s.checks = s.checks || {}; s.checks[FOUND + id] = s.checks[FOUND + id] || new Date().toISOString(); }); rerender(); return; }
    const fd = e.target.closest('[data-found]');
    if (fd) { const id = fd.dataset.found; snap(id); const on = progress.isOwned(id) || !!progress.get().checks?.[FOUND + id];
      if (on && progress.isOwned(id)) progress.toggleOwned(id);
      progress.update((s) => { s.checks = s.checks || {}; if (on) delete s.checks[FOUND + id]; else s.checks[FOUND + id] = new Date().toISOString(); }); rerender(); return; }
    const a = e.target.closest('[data-vadd]');
    if (a) { addSheet(a.dataset.vadd, a.dataset.vaddCls || ''); return; }
    const m = e.target.closest('[data-mine]');
    if (m) mineSheet(m.dataset.mine, rerender);
  });
  let t = null;
  root.addEventListener('input', (e) => { const i = e.target.closest('[data-vehicle-q]'); if (!i) return; clearTimeout(t); t = setTimeout(() => { const v = i.value.trim(); const pos = i.selectionStart; history.replaceState(history.state, '', v ? `#/veicoli?q=${encodeURIComponent(v)}` : '#/veicoli'); rerender(); const n = document.querySelector('[data-vehicle-q]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch {} } }, 250); });
}
