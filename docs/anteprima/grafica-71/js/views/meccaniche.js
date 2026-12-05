/** Come si gioca: una scheda per ogni sistema di gioco (furto d'auto, polizia, relazione…) */
import { db, byId, TYPE_ROUTE } from '../data.js';
import { esc, statusChip } from '../ui/dom.js';
import { showSheet } from '../ui/sheet.js';
import * as comandi from './comandi.js';
import * as foto from './foto.js';
import { sectionHead, backLink, vis, sectionOf, extrasHtml } from './shared.js';
import * as soffiate from './soffiate.js';
import * as nuovo from '../nuovo.js';

const section = sectionOf('meccaniche');
const GROUPS = [['Crimine', '🔫', 'Rubare, rapinare, sparare, scappare'], ['Personaggi', '👥', 'Jason, Lucia e come cambiano'], ['Mondo e vita', '🌴', 'Telefono, strade, animali, svaghi']];

function card(m) {
  return `<a class="mcard" href="#/meccaniche/${esc(m.id)}"><span class="mcard__emoji" aria-hidden="true">${esc(m.emoji || '•')}</span>
    <span class="mcard__body"><span class="mcard__title">${esc(m.title)}</span><span class="mcard__short">${esc(m.short || '')}</span><span class="chips">${statusChip(m)}</span></span>
    <svg class="mcard__go" aria-hidden="true"><use href="#i-arrow"/></svg></a>`;
}

function index(q) {
  const all = vis(db.meccaniche || []).filter((m) => m.id !== TRUCCHI);
  const needle = (q || '').toLowerCase().trim();
  const list = needle ? all.filter((m) => JSON.stringify([m.title, m.short, m.steps, m.details, m.tips]).toLowerCase().includes(needle)) : all;
  const body = !all.length ? '<div class="placeholder"><strong>In preparazione</strong>Le schede dei sistemi di gioco arrivano a breve.</div>'
    : needle ? `<div class="mgrid">${list.map(card).join('') || '<p class="muted small">Niente con questa parola.</p>'}</div>`
    : GROUPS.map(([g, emoji, sub]) => { const l = list.filter((m) => m.group === g); return l.length ? `<div class="group-head"><span class="group-head__emoji" aria-hidden="true">${emoji}</span><div><h2>${esc(g)}</h2><p>${esc(sub)}</p></div></div><div class="mgrid">${l.map(card).join('')}</div>` : ''; }).join('')
      + (() => { const rest = list.filter((m) => !GROUPS.some(([g]) => g === m.group)); return rest.length ? `<div class="mgrid">${rest.map(card).join('')}</div>` : ''; })();
  const acts = vis(db.activities || []).filter((a) => a.group && !a.challenges && !a.challengeHub);   // le sfide hanno la loro sezione
  const AG = ['Corse', 'Sport acquatici', 'Pesca e caccia', 'Sport e fitness', 'Lavoretti e crimini', 'Svago'];
  const actBlock = needle || !acts.length ? '' : `<div class="group-head"><span class="group-head__emoji" aria-hidden="true">🎯</span><div><h2>Attività</h2><p>Cosa fare fuori dalle missioni</p></div></div>
    <div class="filters" data-act-filters><button class="filter" type="button" aria-pressed="true" data-act-f="">Tutte</button>${AG.filter((g) => acts.some((a) => a.group === g)).map((g) => `<button class="filter" type="button" aria-pressed="false" data-act-f="${esc(g)}">${esc(g)}</button>`).join('')}</div>
    <div class="chips actlist">${acts.map((a) => `<button class="chip chip--btn actchip" type="button" data-act="${esc(a.id)}" data-g="${esc(a.group)}">${esc(a.name)}</button>`).join('')}</div>`;
  return `${sectionHead(section, `${all.length} schede`)}
    <input class="input" type="search" placeholder="Cerca: furto, polizia, palestra…" value="${esc(q || '')}" data-mec-q aria-label="Cerca nelle meccaniche" style="margin-bottom:var(--s-3)">
    ${needle || !db.comandi?.items?.length ? '' : `<a class="cmd__link" href="#/comandi"><span class="cmd__pad" aria-hidden="true">🎮</span><span><b>Tutti i comandi</b><span>${comandi.count()} tasti, situazione per situazione</span></span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>`}
    ${needle || !foto.count() ? '' : `<a class="cmd__link cmd__link--foto" href="#/foto"><span class="cmd__pad" aria-hidden="true">📸</span><span><b>Scuola di foto${nuovo.badge('scuola-foto')}</b><span>Luci, fuoco e colori della Modalità foto</span></span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>`}
    ${needle || !db.dritte?.items?.length ? '' : `<a class="cmd__link cmd__link--dri" href="#/dritte"><span class="cmd__pad" aria-hidden="true">💡</span><span><b>Se l'avessi saputo prima${nuovo.badge('dritte')}</b><span>${db.dritte.items.length} dritte che quasi tutti scoprono tardi</span></span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>`}
    ${body}
    ${actBlock}`;
}

const TRUCCHI = 'mec-trucchi';
const GATE = 'leonida:trucchi:visti';
/** Trucchi: pagina a parte (da «Altro»), dietro un avviso: si usano solo a storia finita e bloccano salvataggi e trofei */
export function renderTrucchi() {
  const m = byId(TRUCCHI);
  if (!m) return { left: '<p class="muted">Elenco dei trucchi in arrivo.</p>', right: '', show: 'left', accent: 'orange', title: 'Trucchi' };
  let seen = false; try { seen = sessionStorage.getItem(GATE) === '1'; } catch {}
  const gate = `<a class="back-link only-closed" href="#/altro"><svg aria-hidden="true"><use href="#i-back"/></svg>Altro</a>
    <div class="cheat-gate"><span class="cheat-gate__icon" aria-hidden="true">🎮</span><h1>Trucchi</h1>
      <p>I trucchi di GTA VI si usano <b>solo a storia finita</b>. Mentre ne hai uno attivo <b>non puoi salvare</b> e i <b>trofei sono bloccati</b>: se punti al Platino, tienili per dopo.</p>
      <p class="small muted">Nell'elenco ci sono anche le condizioni per sbloccarli: alcune parlano di cose che trovi avanti nel gioco.</p>
      <button class="btn btn--accent btn--block" type="button" data-cheats-open>Mostrami i trucchi</button></div>`;
  if (!seen) return { left: '', right: gate, show: 'right', accent: 'orange', title: 'Trucchi' };
  return { left: '', right: detail(m).replace(`href="#/meccaniche"`, `href="#/altro"`).replace('>Come si gioca</a>', '>Altro</a>'), show: 'right', accent: 'orange', title: 'Trucchi' };
}

function detail(m) {
  const rel = (m.relatedIds || []).map((id) => byId(id)).filter(Boolean);
  const link = (it) => { const r = TYPE_ROUTE[it._type]; const href = it._type === 'news' ? `/news/${it.id}` : it._type === 'tip' ? `/news/${it.id}` : r ? r(it) : null; return href ? `<a class="chip chip--btn" href="#${esc(href)}">${esc(it.title || it.name)}</a>` : ''; };
  return `${backLink('/meccaniche', 'Come si gioca')}
    <header class="mhero"><span class="mhero__emoji" aria-hidden="true">${esc(m.emoji || '•')}</span><div><span class="kicker kicker--accent">${esc(m.group || 'Come si gioca')}</span><h1>${esc(m.title)}</h1><div class="chips">${statusChip(m)}</div></div></header>
    ${m.short ? `<p class="lede">${esc(m.short)}</p>` : ''}
    ${m.steps?.length ? `<section class="msteps"><h3 class="fsec__t">Passo per passo</h3><ol>${m.steps.map((s) => `<li><span>${comandi.keysProse(s)}</span></li>`).join('')}</ol></section>` : ''}
    ${(m.details || []).map((d) => `<section class="fsec"><h3 class="fsec__t">${esc(d.title)}</h3><p>${comandi.keysProse(d.text)}</p></section>`).join('')}
    ${m.tips?.length ? `<section class="mtips"><h3 class="fsec__t">Consigli</h3><ul>${m.tips.map((t) => `<li><span>${comandi.keysProse(t)}</span></li>`).join('')}</ul></section>` : ''}
    ${extrasHtml(m)}
    ${rel.length ? `<section class="fsec"><h3 class="fsec__t">Ne parla anche</h3><div class="chips">${rel.map(link).join('')}</div></section>` : ''}
    ${soffiate.block(m)}`;
}

export function render(params, query = {}) {
  if (params.id === TRUCCHI) { location.replace('#/trucchi'); return renderTrucchi(); }
  const m = params.id ? byId(params.id) : null;
  if (m) return { left: '', right: detail(m), show: 'right', accent: section.accent, title: m.title };
  if (query.att) { const a = byId(query.att); if (a) setTimeout(() => { history.replaceState(history.state, '', '#/meccaniche'); document.querySelector('[data-act-filters]')?.scrollIntoView({ block: 'start' }); actSheet(a); }, 80); }
  return { left: index(query.q), right: '', show: 'left', accent: section.accent, title: 'Come si gioca' };
}

function actSheet(a) {
  const body = document.createElement('div');
  body.innerHTML = `<div class="chips" style="margin-bottom:var(--s-2)">${statusChip(a)}<span class="chip">${esc(a.group || '')}</span>${a.districtId && byId(a.districtId) ? `<a class="chip chip--btn" href="#/mappa?zona=${esc(a.districtId)}">${esc(byId(a.districtId).name)}</a>` : ''}</div><p>${esc(a.description || '')}</p>
    ${a.steps?.length ? `<section class="fsec"><h3 class="fsec__t">Come si fa</h3><ol class="steps">${a.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>` : ''}
    ${a.requirements?.length ? `<section class="fsec"><h3 class="fsec__t">Per il 100% e i trofei</h3><ul class="flist flist--tips">${a.requirements.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    ${a.rewards?.length ? `<section class="fsec"><h3 class="fsec__t">Ricompense</h3><ul class="flist">${a.rewards.map((x) => `<li>${esc(typeof x === 'string' ? x : x.label || '')}</li>`).join('')}</ul></section>` : ''}
    ${extrasHtml(a)}
    ${soffiate.block(a)}`;
  body.addEventListener('click', (e) => { if (e.target.closest('a')) setTimeout(() => document.querySelector('.sheet-backdrop')?.click(), 0); });
  showSheet({ title: a.name, body });
}
export function bind(root, rerender) {
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-cheats-open]')) { try { sessionStorage.setItem(GATE, '1'); } catch {} rerender(); return; }
    const f = e.target.closest('[data-act-f]');
    if (f) { const g = f.dataset.actF; f.parentElement.querySelectorAll('[data-act-f]').forEach((b) => b.setAttribute('aria-pressed', b === f)); document.querySelectorAll('.actchip').forEach((c) => { c.hidden = !!g && c.dataset.g !== g; }); return; }
    const a = e.target.closest('[data-act]'); if (a) { const it = byId(a.dataset.act); if (it) actSheet(it); }
  });
  let t = null;
  root.addEventListener('input', (e) => {
    const q = e.target.closest('[data-mec-q]'); if (!q) return;
    clearTimeout(t); t = setTimeout(() => { const v = q.value.trim(); const pos = q.selectionStart; history.replaceState(history.state, '', v ? `#/meccaniche?q=${encodeURIComponent(v)}` : '#/meccaniche'); rerender(); const n = document.querySelector('[data-mec-q]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch {} } }, 250);
  });
}
