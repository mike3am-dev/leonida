/**
 * Scuola di foto (3.1, idea di Mike dopo la «Lezione di foto 1» di Dada, 5/12).
 * Dati: docs/data/scuola-foto.json (lezioni della banda, glossario, ricette) + docs/data/foto.json della Caccia, facoltativo.
 * Niente ridisegni mentre trascini il cursore Prima/Dopo: cambia solo una variabile CSS (niente lampeggi).
 */
import { db } from '../data.js';
import { esc } from '../ui/dom.js';
import { keys, keysProse } from './comandi.js';
import { backLink } from './shared.js';
import * as spoiler from '../spoiler.js';
import { showSheet } from '../ui/sheet.js';

const S = () => db.scuolaFoto || { lezioni: [] };
const extra = () => db.foto || {};
export const count = () => (S().lezioni || []).length;
const img = (src, w, h, alt = '', cls = '') => `<img class="${cls}" src="${esc(src)}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async">`;

/** Il confronto Prima/Dopo: due foto sovrapposte, un cursore nativo sopra (si trascina col dito, si usa da tastiera) */
function compare(l) {
  return `<figure class="fba" style="--x:50%;aspect-ratio:${l.w}/${l.h}">
    ${img(l.prima, l.w, l.h, 'Prima', 'fba__a')}${img(l.dopo, l.w, l.h, 'Dopo', 'fba__b')}
    <span class="fba__lab fba__lab--l">Prima</span><span class="fba__lab fba__lab--r">Dopo</span>
    <span class="fba__line" aria-hidden="true"><span class="fba__knob">⇆</span></span>
    <input class="fba__in" type="range" min="0" max="100" value="50" aria-label="Sposta per confrontare prima e dopo" data-fba>
  </figure><p class="small muted fba__hint">Trascina per vedere la differenza</p>`;
}

function step(p, i, l) {
  return `<section class="fstep" id="passo-${i + 1}">
    ${p.img ? `<div class="fstep__img">${img(p.img, l.w, l.h, p.title)}</div>` : ''}
    <div class="fstep__b"><h2><span class="fstep__n">${i + 1}</span>${esc(p.title)}</h2>
      ${(p.text || []).map((t) => `<p>${keysProse(t)}</p>`).join('')}
      ${(p.keys || []).length ? `<div class="fchips">${p.keys.map((k) => `<span>${keys(k)}</span>`).join('')}</div>` : ''}
      ${(p.valori || []).length ? `<div class="fchips fchips--v">${p.valori.map((v) => `<span>${esc(v)}</span>`).join('')}</div>` : ''}
      ${p.trucco ? `<p class="ftrick"><b>Il trucco di ${esc(l.autore)}</b> · ${keysProse(p.trucco)}</p>` : ''}</div></section>`;
}

function lesson(l) {
  const ps = l.passi || [];
  return `${backLink('/foto', 'Scuola di foto')}
    <header class="fsch"><span class="kicker kicker--accent">Scuola di foto · Lezione ${esc(l.num)}</span><h1>${esc(l.title)}</h1>
      <div class="fby"><i aria-hidden="true">${esc((l.autore || '?')[0])}</i><div><b>di ${esc(l.autore)}</b><span>${ps.length} passi · ${esc(l.durata || '')}</span></div></div></header>
    ${compare(l)}
    ${l.intro ? `<p class="lede">${esc(l.intro)}</p>` : ''}
    <nav class="fnav" aria-label="Passi">${ps.map((p, i) => `<a href="#/foto/${esc(l.id)}?passo=${i + 1}">${i + 1} · ${esc(p.title)}</a>`).join('')}</nav>
    ${ps.map((p, i) => step(p, i, l)).join('')}
    <a class="cmd__link" href="#/scatti"><span class="cmd__pad" aria-hidden="true">🖼️</span><span><b>Fai il tuo e mettilo negli Scatti</b><span>La banda vota la foto della settimana</span></span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>`;
}

/** Nomi italiani del gioco (schermate di Dada) per le voci che la Caccia ha trovato solo in inglese */
const IT = { Grid: 'Griglia', Roll: 'Rotazione', 'Aspect Ratio': 'Proporzioni immagine', 'Depth of Field': 'Profondità di campo', Character: 'Personaggio', Intensity: 'Intensità', 'Inner Beam Angle': 'Angolatura raggio interno', 'Outer Beam Angle': 'Angolatura raggio esterno', 'On / Off': 'Visibilità', Contrast: 'Contrasto', Shadows: 'Ombre', Saturation: 'Saturazione', Grain: 'Grana', 'Chromatic Aberration': 'Aberrazione cromatica', Exposure: 'Esposizione', Temperature: 'Temperatura', Sharpness: 'Nitidezza', Vignette: 'Vignettatura', Bulb: 'Lampadina' };
const TABS = { Camera: '📷 Visuale', Effects: '✨ Bilanciamento', Lighting: '💡 Illuminazione', Vehicle: '🚗 Veicolo', Overlays: '🎞️ Filtri e rifiniture' };
const it = (v) => IT[v] || v;
const ok = (x) => !x || !(Number(x.spoilerLevel) > spoiler.reachedAct());

const BG = ['linear-gradient(160deg,#ffb347,#c2410c)', 'linear-gradient(160deg,#0f766e,#111827)', 'linear-gradient(160deg,#ff3d8b,#3d2bd6)', 'linear-gradient(160deg,#334155,#0b0a0f)', 'linear-gradient(160deg,#2ec4b6,#1e3a8a)', 'linear-gradient(160deg,#f2c14e,#b45309)'];
const ricette = () => [...(S().ricette || []).map((r) => ({ titolo: r.title, quando: r.text, da: r.da, bg: r.bg, gruppo: 'Dalla banda' })), ...(extra().ricette || []).filter(ok)];
/** Una ricetta si apre sopra tutto, in un foglio che sale dal basso: leggi e chiudi */
function recipeSheet(i) {
  const r = ricette()[i]; if (!r) return;
  const body = document.createElement('div');
  body.innerHTML = `<div class="frec__top" style="background:${esc(r.bg || BG[i % BG.length])}"><span>${esc(r.gruppo || '')}</span><p>${esc(r.quando || '')}</p>${r.da ? `<small>di ${esc(r.da)}</small>` : ''}</div>
    ${(r.passi || []).length ? `<ol class="frec__steps">${r.passi.map((p) => `<li>${keysProse(p)}</li>`).join('')}</ol>` : ''}`;
  showSheet({ title: r.titolo, body });
}

function index() {
  const s = S(), x = extra(), ls = s.lezioni || [];
  // Il menu: quello completo della Caccia (foto.json) se c'è, altrimenti il glossario della lezione
  const menu = (x.menu || []).filter((v) => ok(v) && v.scheda !== 'Tutte');
  const gl = menu.length ? Object.keys(TABS).filter((k) => menu.some((v) => v.scheda === k)).map((k) => ({ scheda: TABS[k], voci: menu.filter((v) => v.scheda === k).map((v) => [it(v.voce), v.cosaFa + (v.valori ? ` (${v.valori})` : '')]) })) : (s.glossario || []);
  const luci = (x.luci || []).filter(ok), dove = (x.dove || []).filter(ok);
  const ric = ricette();
  const prof = (x.profili || []).filter(ok);
  return `${backLink('/meccaniche', 'Come si gioca')}
    <header class="fsch"><span class="kicker kicker--accent">Modalità foto</span><h1>Scuola di foto</h1>
      <p class="lede">Luci, fuoco, colori: le cose che trasformano uno screenshot in un quadro. Si impara una lezione alla volta.</p></header>
    <div class="flessons">${ls.map((l) => `<a class="flesson" href="#/foto/${esc(l.id)}">${img(l.cover || l.dopo, l.w, l.h, '', 'flesson__img')}
      <span class="flesson__b"><span class="kicker">Lezione ${esc(l.num)} · di ${esc(l.autore)}</span><b>${esc(l.title)}</b><span>${esc(l.sub || '')}</span></span></a>`).join('')}</div>
    ${dove.length ? `<h2 class="pgroup__h">Come si entra, dove finiscono le foto</h2><dl class="fdove">${dove.map((d) => `<dt>${esc(d.voce)}</dt><dd>${keysProse(d.testo)}</dd>`).join('')}</dl>` : ''}
    ${(s.comandi || []).length ? `<h2 class="pgroup__h">I comandi</h2><ul class="fkeys">${s.comandi.map(([k, a]) => `<li><span>${keys(k)}</span>${esc(a)}</li>`).join('')}</ul>` : ''}
    ${gl.length ? `<h2 class="pgroup__h">Il menu, voce per voce</h2>${gl.map((g) => `<details class="fgl"><summary>${esc(g.scheda)}<span class="fgl__n">${(g.voci || []).length}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></summary><dl>${(g.voci || []).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${keysProse(b)}</dd>`).join('')}</dl></details>`).join('')}` : ''}
    ${luci.length ? `<h2 class="pgroup__h">Le sei luci</h2><div class="fluci">${luci.map((l, i) => `<div class="fluce"><b>${i + 1} · ${esc(it(l.nome))}</b><span>${esc(l.forma || '')}</span>${l.quando ? `<small>${esc(l.quando)}</small>` : ''}</div>`).join('')}</div>` : ''}
    ${ric.length ? `<h2 class="pgroup__h">Ricette veloci</h2><p class="small muted frec__hint">Tocca una ricetta per vedere i passi.</p>${[...new Set(ric.map((r) => r.gruppo || 'Dalla banda'))].map((g) => `<h3 class="frec__g">${esc(g)}</h3><div class="frec">${ric.map((r, i) => [r, i]).filter(([r]) => (r.gruppo || 'Dalla banda') === g).map(([r, i]) => `<button type="button" class="frec__i" style="background:${esc(r.bg || BG[i % BG.length])}" data-ricetta="${i}"><b>${esc(r.titolo)}</b><span>${esc(r.quando || '')}</span>${r.da ? `<small>di ${esc(r.da)}</small>` : ''}</button>`).join('')}</div>`).join('')}` : ''}
    ${prof.length ? `<h2 class="pgroup__h">Chi seguire</h2><ul class="fprof">${prof.map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener"><b>${esc(p.nome || p.name)}</b><span>${esc([p.piattaforma, p.stile || p.desc].filter(Boolean).join(' · '))}</span></a></li>`).join('')}</ul>` : ''}`;
}

export function render(params, query = {}) {
  const l = params.id ? (S().lezioni || []).find((x) => x.id === params.id) : null;
  if (l) { if (query.passo) setTimeout(() => document.getElementById('passo-' + query.passo)?.scrollIntoView({ block: 'start' }), 60);
    return { left: '', right: lesson(l), show: 'right', accent: 'magenta', title: l.title }; }
  return { left: index(), right: '', show: 'left', accent: 'magenta', title: 'Scuola di foto', fromTop: true };
}

export function bind(root) {
  // il cursore: solo una variabile CSS, nessun ridisegno della pagina
  root.addEventListener('input', (e) => { const r = e.target.closest('[data-fba]'); if (r) r.closest('.fba')?.style.setProperty('--x', r.value + '%'); });
  // i passi: scorrono dentro la pagina senza cambiare indirizzo (niente ridisegno)
  root.addEventListener('click', (e) => { const rc = e.target.closest('[data-ricetta]'); if (rc) { recipeSheet(Number(rc.dataset.ricetta)); return; } const a = e.target.closest('.fnav a'); if (!a) return; e.preventDefault(); document.getElementById('passo-' + a.getAttribute('href').split('passo=')[1])?.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
}
