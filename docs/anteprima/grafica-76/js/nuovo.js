/**
 * «Novità della versione» (Mike, 5/12): quando arriva una funzione nuova, una riga in cima a Gioca e un pallino sulla voce del menu
 * che porta lì, finché non ci vai. Le funzioni nuove si scrivono in docs/data/meta.json → `nuovo`
 * ({ id, title, text, href, tabs: voci del menu da segnare, paths: pagine che la segnano come vista }).
 * Chi apre la guida per la prima volta non vede niente: per lui è tutto nuovo.
 */
import { db } from './data.js';
import * as progress from './store/progress.js';
import { esc } from './ui/dom.js';
import { key } from './store/prova.js';

const SEEN = key('leonida:nuovo:visti'), SHUT = key('leonida:nuovo:chiuso');
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const list = () => db.meta?.nuovo || [];

export function init() {
  // primo avvio: niente «novità», è tutto nuovo
  if (!progress.settings().welcomeSeen) { const s = read(SEEN); list().forEach((n) => { s[n.id] = true; }); write(SEEN, s); }
}
export const unseen = () => { const s = read(SEEN); return list().filter((n) => !s[n.id]); };
/** Da chiamare a ogni cambio di pagina: le funzioni di quella pagina diventano «viste» */
export function visit(path) {
  const s = read(SEEN); let ch = false;
  list().forEach((n) => { if (!s[n.id] && (n.paths || []).some((p) => path === p || path.startsWith(p + '/'))) { s[n.id] = true; ch = true; } });
  if (ch) write(SEEN, s);
}
/** La voce del menu ha qualcosa di nuovo dentro? (pallino) */
export const tabHas = (path) => unseen().some((n) => (n.tabs || []).includes(path));
/** Etichetta «Nuovo» su un collegamento interno */
export const badge = (id) => (unseen().some((n) => n.id === id) ? '<span class="newdot" aria-label="Nuovo">Nuovo</span>' : '');

/** La riga in cima a Gioca: una riga per funzione, al massimo tre; la × la chiude (i pallini restano finché non ci vai) */
export function bannerHtml() {
  const l = unseen(), shut = read(SHUT); if (!l.length) return '';
  const sig = l.map((n) => n.id).join(','); if (shut.sig === sig) return '';
  const v = db.meta?.nuovoVersione || '';
  return `<aside class="nuovo" aria-label="Novità della versione"><div class="nuovo__head"><span class="kicker kicker--accent">✨ Novità${v ? ` della ${esc(v)}` : ''}</span><button type="button" class="avvisi__x" data-nuovo-x aria-label="Chiudi">×</button></div>
    ${l.slice(0, 3).map((n) => `<a class="nuovo__row" href="${esc(n.href)}"><b>${esc(n.title)}</b><span>${esc(n.text || '')}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>`).join('')}</aside>`;
}
export function bind(root, rerender) {
  root.addEventListener('click', (e) => { if (!e.target.closest('[data-nuovo-x]')) return; write(SHUT, { sig: unseen().map((n) => n.id).join(',') }); rerender(); });
}
