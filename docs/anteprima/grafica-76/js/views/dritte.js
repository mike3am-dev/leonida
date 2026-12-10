/**
 * «Se l'avessi saputo prima» (idea di Lollo, 4/12): le dritte che quasi tutti scoprono tardi.
 * I dati stanno in docs/data/dritte.json; i tasti arrivano dai comandi collegati (comandi.json), così c'è una sola verità.
 */
import { db, byId } from '../data.js';
import { esc } from '../ui/dom.js';
import { keys } from './comandi.js';
import { backLink } from './shared.js';

const EMOJI = { 'In auto': '🚗', 'A piedi': '🚶', Combattimento: '👊', Mappa: '🗺️' };
const cmdOf = (id) => (db.comandi?.items || []).find((c) => c.id === id);
export const list = () => db.dritte?.items || [];
export const count = () => list().length;
/** Una dritta è «da verificare» se lo è uno dei suoi comandi (o la sua scheda) */
const unsure = (d) => (d.status ? d.status !== 'verificato' : (d.cmd || []).some((id) => cmdOf(id)?.status !== 'verificato') || (d.mec ? byId(d.mec)?.status !== 'verificato' : false));

function card(d, n) {
  const cs = (d.cmd || []).map(cmdOf).filter(Boolean);
  return `<li class="dri" id="${esc(d.id)}" data-dri-g="${esc(d.gruppo)}" data-dri-t="${esc(`${d.title} ${d.text}`.toLowerCase())}">
    <span class="dri__n" aria-hidden="true">${String(n).padStart(2, '0')}</span>
    <div class="dri__b"><h2>${esc(d.title)}</h2>
      ${cs.length ? `<p class="dri__keys">${cs.map((c) => `<a href="#/comandi?id=${esc(c.id)}" aria-label="Apri il comando">${keys(c.tasto)}</a>`).join('<i>·</i>')}</p>` : ''}
      <p>${esc(d.text)}</p>
      ${d.dubbio ? `<p class="dri__dub">${esc(d.dubbio)} <span class="chip chip--da-verificare">Da verificare</span></p>` : unsure(d) ? '<p class="dri__dub"><span class="chip chip--da-verificare">Da verificare</span></p>' : ''}
      ${d.mec && byId(d.mec) ? `<a class="dri__more" href="#/meccaniche/${esc(d.mec)}">${esc(byId(d.mec).title)} ›</a>` : ''}</div></li>`;
}

export function render(params, query = {}) {
  if (query.id) setTimeout(() => { const li = document.getElementById(query.id); if (li) { li.scrollIntoView({ block: 'center' }); li.classList.add('is-found'); } }, 120);
  const all = list(), gs = (db.dritte?.gruppi || []).filter((g) => all.some((d) => d.gruppo === g));
  const left = `${backLink('/meccaniche', 'Come si gioca')}
    <header class="drihead"><span class="kicker kicker--accent">${all.length} dritte</span><h1>Se l'avessi saputo prima</h1>
      <p class="lede">Le cose che il gioco non ti dice e che scopri alla quarantesima ora. Qui le scopri adesso.</p></header>
    <div class="filters" data-dri-filters><button class="filter" type="button" aria-pressed="true" data-dri-f="">Tutte</button>${gs.map((g) => `<button class="filter" type="button" aria-pressed="false" data-dri-f="${esc(g)}">${EMOJI[g] || ''} ${esc(g)}</button>`).join('')}</div>
    <ol class="drilist">${all.map((d, i) => card(d, i + 1)).join('')}</ol>
    <p class="muted small cmd__legend">PS5, schema predefinito · tocca i tasti per aprire il comando</p>`;
  return { left, right: '', show: 'left', accent: 'teal', title: "Se l'avessi saputo prima" };
}

export function bind(root) {
  root.addEventListener('click', (e) => {
    const f = e.target.closest('[data-dri-f]'); if (!f) return;
    const g = f.dataset.driF; f.parentElement.querySelectorAll('[data-dri-f]').forEach((b) => b.setAttribute('aria-pressed', b === f));
    root.querySelectorAll('.dri').forEach((li) => { li.hidden = !!g && li.dataset.driG !== g; });
  });
}
