import { TYPE_ROUTE } from '../data.js';
import { esc } from '../ui/dom.js';
import { search, highlight } from '../search.js';
import * as spoiler from '../spoiler.js';
import { showEx, opener, isMet } from './shared.js';
import { keys } from './comandi.js';
import * as progress from '../store/progress.js';
import { routeForItem } from './progressi.js';
import * as edizione from '../edizione.js';

/** Segna al volo dalla ricerca (Mike, 28/11): le cose che stanno in un elenco da spuntare hanno il loro pulsante già nel risultato.
 *  Animali, veicoli e armi si «scoprono» (occhio, arancione); il resto si «trova» (spunta, verde acqua). */
const QUICK = { collectible: (it) => !it.id.startsWith('lmk-') && it.menu !== false && !!routeForItem(it.id), vehicle: () => true, weapon: (it) => it.menu !== false };
const quickOn = (it, st = progress.get()) => (it._type === 'collectible' ? !!st.collectibles?.[it.id] : !!(st.owned?.[it.id] || st.checks?.[(it._type === 'vehicle' ? 'veh:' : 'arma:') + it.id]));
const quickEye = (it) => it._type !== 'collectible' || it.categoryId === 'cat-fauna';
function quickBtn(it) {
  if (!QUICK[it._type]?.(it) || spoiler.isHidden(it) || !edizione.has(it)) return '';
  const on = quickOn(it), eye = quickEye(it), fem = it._type === 'weapon';
  return `<button type="button" class="qtick ${eye ? 'qtick--eye' : ''} ${on ? 'is-on' : ''}" role="checkbox" aria-checked="${on}" data-quick="${esc(it._type)}:${esc(it.id)}"><svg aria-hidden="true"><use href="#i-${eye ? 'eye' : 'check'}"/></svg>${eye ? (fem ? 'Scoperta' : 'Scoperto') : 'Trovato'}</button>`;
}
const hrefOf = (it) => (it._type === 'collectible' && routeForItem(it.id)) || TYPE_ROUTE[it._type]?.(it) || '/';
/** Solo le cose che si possono segnare, per il «Cerca e segna» in cima a Progressi */
export function quickRows(q, limit = 8) {
  return search(q, { limit: 60, showExamples: showEx() }).filter((r) => QUICK[r.item._type]?.(r.item) && !spoiler.isHidden(r.item)).slice(0, limit)
    .map((r) => `<div class="result-row"><a class="result" href="#${hrefOf(r.item)}"><div class="result__type">${esc(r.type)}</div><div class="result__title">${highlight(esc(r.title.includes(' · ') && r.item.categoryId === 'cat-waink' ? r.title.split(' · ')[1] : r.title), q)}</div></a>${quickBtn(r.item)}</div>`).join('');
}
/** Il tocco su un pulsante «Scoperto / Trovato»: cambia lo stato e ridisegna solo il pulsante */
export function quickTap(e) {
  const b = e.target.closest('[data-quick]'); if (!b) return false;
  e.preventDefault(); const [type, id] = b.dataset.quick.split(':');
  if (type === 'collectible') progress.toggleCollected(id);
  else { const k = (type === 'vehicle' ? 'veh:' : 'arma:') + id, own = progress.isOwned(id);
    if (!own) progress.update((s) => { s.checks = s.checks || {}; if (s.checks[k]) delete s.checks[k]; else s.checks[k] = type === 'vehicle' ? new Date().toISOString() : true; }); }
  const st = progress.get(), on = type === 'collectible' ? !!st.collectibles?.[id] : !!(st.owned?.[id] || st.checks?.[(type === 'vehicle' ? 'veh:' : 'arma:') + id]);
  b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); return true;
}

const section = { id: 'ricerca', num: 0, title: 'Ricerca', accent: 'magenta' };

export function render(params, query) {
  const q = query.q || '';
  const results = q ? search(q, { showExamples: showEx() }) : [];
  const left = `<header class="chapter-head"><h1>Ricerca</h1></header>
    <form class="search-box" data-search-form role="search">
      <svg aria-hidden="true"><use href="#i-search"/></svg>
      <input class="input" type="search" name="q" value="${esc(q)}" placeholder="Missioni, luoghi, personaggi, radio…" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Cerca">
    </form>
    <div data-results>${resultsHtml(results, q)}</div>`;
  return { left, right: opener(section, 'Istantanea e tollerante ai refusi: «lusia» trova Lucia. I contenuti protetti dallo scudo spoiler restano coperti anche qui.'), show: 'left', accent: section.accent, title: 'Ricerca' };
}

function resultsHtml(results, q) {
  if (!q) return '<p class="muted small">Scrivi almeno due lettere.</p>';
  if (!results.length) return `<div class="placeholder"><strong>Nessun risultato</strong>Niente per «${esc(q)}». Prova con un'altra parola.</div>`;
  const virgin = spoiler.virgin();
  // i primi tre comandi salgono in cima: chi cerca «radio» mentre gioca vuole il tasto
  const top = results.filter((r) => r.item._type === 'comando').slice(0, 3);
  results = [...top, ...results.filter((r) => !top.includes(r))];
  return results.filter((r) => !(virgin && r.item._type === 'character' && !isMet(r.item)) && !(r.item._type === 'mission' && !spoiler.missionRevealed(r.item))).map((r) => {
    if (r.item._type === 'comando') return `<a class="result result--cmd" href="#/comandi?id=${esc(r.item.id)}"><div class="result__type">Comando · ${esc(r.item.contesto)}</div><div class="result__title">${keys(r.item.tasto)}</div><div class="result__snip">${highlight(esc(r.item.azione), q)}</div></a>`;
    const hidden = spoiler.isHidden(r.item);
    // in modalità vergine si vedono solo i titoli: gli estratti possono raccontare la trama
    if (virgin && !hidden) r = { ...r, snippet: '' };
    const qb = hidden ? '' : quickBtn(r.item);
    const edOff = !edizione.has(r.item);
    return `${qb ? '<div class="result-row">' : ''}<a class="result ${edOff ? 'is-ed-off' : ''}" href="#${hrefOf(r.item)}">
      <div class="result__type">${esc(r.type)}${r.item.example ? ' · Esempio' : ''}${hidden ? '' : edizione.chip(r.item)}</div>
      <div class="result__title">${hidden ? '<span class="muted">• • • (spoiler)</span>' : highlight(esc(r.title), q)}</div>
      <div class="result__snip">${hidden ? 'Contenuto protetto dallo scudo spoiler.' : edOff ? 'Non è nella tua edizione.' : highlight(esc(r.snippet), q)}</div>
    </a>${qb ? qb + '</div>' : ''}`; }).join('');
}

export function bind(root) {
  root.addEventListener('click', (e) => { quickTap(e); });
  root.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-search-form] input');
    if (!inp) return;
    const q = inp.value;
    history.replaceState(history.state, '', '#/ricerca' + (q ? '?q=' + encodeURIComponent(q) : ''));
    root.querySelector('[data-results]').innerHTML = resultsHtml(q ? search(q, { showExamples: showEx() }) : [], q);
  });
  root.addEventListener('focusin', (e) => { const inp = e.target.closest('[data-search-form] input'); if (inp && inp.value) setTimeout(() => inp.select(), 0); });
  root.addEventListener('submit', (e) => { if (e.target.closest('[data-search-form]')) { e.preventDefault(); e.target.querySelector('input').blur(); } });
}
