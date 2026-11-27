/** Tutti i comandi: i tasti del controller PS5, contesto per contesto (dati: docs/data/comandi.json) */
import { db } from '../data.js';
import { esc } from '../ui/dom.js';
import { sectionHead, sectionOf } from './shared.js';

const section = { ...sectionOf('meccaniche'), title: 'Comandi', tagline: 'Ogni tasto, situazione per situazione' };
const EMOJI = { 'A piedi': '🚶', 'Corpo a corpo': '🥊', 'Armi e mira': '🎯', 'In auto': '🚗', 'Moto e bici': '🏍️', 'Barche e acqua': '🚤', 'Aerei ed elicotteri': '🚁', 'Paracadute e nuoto': '🪂', Partner: '🤝', 'Telefono e WAiNK': '📱', Mappa: '🗺️', 'Attività': '🎳', 'Menu e foto': '📸', 'Impostazioni utili': '⚙️' };
const FACE = { '○': 'o', '△': 't', '□': 'q', '✕': 'x' };
const KEY = /(○|△|□|✕|\bX\b|\b[LR][123]\b|↑|↓|←|→|Touchpad|Options|[Ll]evetta sinistra|[Ll]evetta destra|[Ll]evette)/g;

/** Una parola del campo «tasto» diventa un tasto disegnato */
function cap(k) {
  if (k === 'X') k = '✕';
  if (FACE[k]) return `<kbd class="key key--face key--${FACE[k]}">${k}</kbd>`;
  if (/^[LR][12]$/.test(k)) return `<kbd class="key key--sh">${k}</kbd>`;
  if (/^[LR]3$/.test(k)) return `<kbd class="key key--stick key--press">${k}</kbd>`;
  if ('↑↓←→'.includes(k)) return `<kbd class="key key--pad">${k}</kbd>`;
  if (/sinistra/i.test(k)) return `<kbd class="key key--stick" aria-label="levetta sinistra">L</kbd>`;
  if (/destra/i.test(k)) return `<kbd class="key key--stick" aria-label="levetta destra">R</kbd>`;
  if (/levette/i.test(k)) return `<kbd class="key key--stick" aria-label="levetta sinistra">L</kbd><kbd class="key key--stick" aria-label="levetta destra">R</kbd>`;
  return `<kbd class="key key--wide">${esc(k)}</kbd>`;
}
/** Nei testi discorsivi (schede di Come si gioca) i tasti sono scritti anche a parole: «Quadrato», «Triangolo», «Cerchio» */
const WORD = { Quadrato: '□', Triangolo: '△', Cerchio: '○' };
export const keysProse = (text) => String(text || '').split(/(○|△|□|✕|\bX\b|\b[LR][123]\b|\bQuadrato\b|\bTriangolo\b|\bCerchio\b|\bTouchpad\b|\bOptions\b)/g).map((p, i) => (i % 2 ? cap(WORD[p] || p) : esc(p))).join('');
export const keys = (text) => String(text || '').split(KEY).map((p, i) => (i % 2 ? cap(p) : esc(p))).join('');

export const count = () => list().length;
const list = () => (db.comandi?.items || []).filter((c) => c.tasto && c.tasto !== '—' && c.azione);

function row(c) {
  return `<li id="${esc(c.id)}" class="cmd${c.nascosto ? ' is-hidden-cmd' : ''}" data-cmd-n="${c.nascosto ? 1 : 0}" data-cmd-t="${esc(`${c.tasto} ${c.azione}`.toLowerCase())}">
    <span class="cmd__keys">${keys(c.tasto)}</span>
    <span class="cmd__what">${keys(c.azione)}${c.status !== 'verificato' ? ' <span class="chip chip--da-verificare">Da verificare</span>' : ''}</span>
    ${c.nascosto ? '<span class="cmd__star" title="Il gioco non lo spiega" aria-label="Il gioco non lo spiega">★</span>' : ''}</li>`;
}

export function render(params, query = {}) {
  // dalla Ricerca: si arriva sulla riga giusta, evidenziata
  if (query.id) setTimeout(() => { const li = document.getElementById(query.id); if (li) { li.scrollIntoView({ block: 'center' }); li.classList.add('is-found'); } }, 120);
  const all = list(); const ctx = (db.comandi?.contesti || []).filter((c) => all.some((x) => x.contesto === c));
  const hidden = all.filter((c) => c.nascosto).length;
  const left = `${sectionHead(section, `${all.length} comandi`)}
    <input class="input" type="search" placeholder="Cerca: radio, fari, capriola…" data-cmd-q aria-label="Cerca un comando" style="margin-bottom:var(--s-3)">
    <div class="filters" data-cmd-filters>
      <button class="filter filter--star" type="button" aria-pressed="false" data-cmd-star>★ Nascosti · ${hidden}</button>
      <button class="filter" type="button" aria-pressed="true" data-cmd-c="">Tutti</button>
      ${ctx.map((c) => `<button class="filter" type="button" aria-pressed="false" data-cmd-c="${esc(c)}">${EMOJI[c] || ''} ${esc(c)}</button>`).join('')}
    </div>
    ${ctx.map((c) => { const l = all.filter((x) => x.contesto === c); return `<section class="cmdsec" data-cmd-sec="${esc(c)}">
      <h2 class="pgroup__h"><span class="cmdsec__e" aria-hidden="true">${EMOJI[c] || ''}</span>${esc(c)}<span>${l.length}</span></h2><ul class="cmdlist">${l.map(row).join('')}</ul></section>`; }).join('')}
    <p class="muted small" data-cmd-empty hidden>Nessun comando con questa parola.</p>
    <p class="muted small cmd__legend">★ = il gioco non lo spiega · PS5, schema predefinito</p>`;
  return { left, right: '', show: 'left', accent: section.accent, title: 'Tutti i comandi' };
}

function apply(root) {
  const q = (root.querySelector('[data-cmd-q]')?.value || '').toLowerCase().trim();
  const c = root.querySelector('[data-cmd-c][aria-pressed="true"]')?.dataset.cmdC || '';
  const star = root.querySelector('[data-cmd-star]')?.getAttribute('aria-pressed') === 'true';
  let tot = 0;
  root.querySelectorAll('[data-cmd-sec]').forEach((sec) => {
    let n = 0; const off = !!c && sec.dataset.cmdSec !== c;
    sec.querySelectorAll('.cmd').forEach((li) => { const ok = !off && (!star || li.dataset.cmdN === '1') && (!q || li.dataset.cmdT.includes(q)); li.hidden = !ok; if (ok) n++; });
    sec.hidden = !n; tot += n; const k = sec.querySelector('.pgroup__h span:last-child'); if (k) k.textContent = n;
  });
  const e = root.querySelector('[data-cmd-empty]'); if (e) e.hidden = tot > 0;
}

export function bind(root) {
  root.addEventListener('click', (e) => {
    const s = e.target.closest('[data-cmd-star]');
    if (s) { s.setAttribute('aria-pressed', s.getAttribute('aria-pressed') !== 'true'); apply(root); return; }
    const f = e.target.closest('[data-cmd-c]'); if (!f) return;
    root.querySelectorAll('[data-cmd-c]').forEach((b) => b.setAttribute('aria-pressed', b === f));
    apply(root); if (f.dataset.cmdC) f.scrollIntoView({ inline: 'center', block: 'nearest' });
  });
  root.addEventListener('input', (e) => { if (e.target.closest('[data-cmd-q]')) apply(root); });
}
