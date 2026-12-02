/**
 * L'edizione del gioco (idea di un collega di Mike, schizzi approvati il 2/12): Standard o Ultimate, più il pacchetto
 * del preordine (Vintage Vice City Pack) e GTA+. Sta nei progressi (`state.edition = { ed, pre, plus, at }`), così va online
 * e la banda la vede (scripts/supabase/edizione.sql). Le voci esclusive hanno `edition` nei dati (Caccia 18).
 * Regola: finché non scegli, la guida mostra tutto. La percentuale conta solo le cose che hanno tutti (punteggio.js).
 */
import * as progress from './store/progress.js';
import { esc } from './ui/dom.js';

export const LABEL = { ultimate: 'Ultimate', preordine: 'Preordine', gtaplus: 'GTA+' };
export const mine = (st = progress.get()) => st?.edition || null;
export const chosen = (st = progress.get()) => !!st?.edition?.ed;

/** Ce l'hai? Le voci senza `edition` sì; se non hai ancora scelto, sì (la guida mostra tutto) */
export function has(item, st = progress.get()) {
  const e = item?.edition, m = st?.edition; if (!e || !m?.ed) return true;
  if (e === 'ultimate') return m.ed === 'ultimate';
  if (e === 'preordine') return !!m.pre;
  if (e === 'gtaplus') return !!m.plus;
  return true;
}
/** Targhetta piccola accanto al nome di una voce esclusiva */
export const chip = (item) => (item?.edition && LABEL[item.edition] ? `<span class="edchip edchip--${esc(item.edition)}">${item.edition === 'ultimate' ? '✦ ' : ''}${esc(LABEL[item.edition])}</span>` : '');
export const OFF = '<span class="edoff">Non è nella tua edizione</span>';

/** Variante C (Mike, 2/12): in fondo alla riga grigia della Banda, niente accanto al nome. Il preordine in Banda non compare. */
export function bandaLine(e) {
  if (!e?.ed) return '';
  return `${e.ed === 'ultimate' ? ' · <span class="edt">✦ Ultimate</span>' : ''}${e.plus ? ' · <span class="edt edt--plus">GTA+</span>' : ''}`;
}

/** La scelta: due caselle e due interruttori (benvenuto e Impostazioni) */
export function picker() {
  const m = mine() || {};
  const box = (id, icon, name, desc) => `<button type="button" class="edpick__b ${m.ed === id ? 'is-on' : ''} edpick__b--${id}" aria-pressed="${m.ed === id}" data-ed="${id}"><i aria-hidden="true">${icon}</i><b>${name}</b><span>${desc}</span></button>`;
  const sw = (k, label, desc) => `<div class="switch-row"><div><div>${label}</div><p>${desc}</p></div><button class="switch" role="switch" aria-checked="${!!m[k]}" data-ed-flag="${k}" aria-label="${label}"></button></div>`;
  return `<div class="edpick">${box('standard', '🎮', 'Standard', 'Il gioco base')}${box('ultimate', '✨', 'Ultimate', 'Auto di Wyman, Paradise Garage, saloni e tatuaggi esclusivi')}</div>
    ${sw('pre', 'Pacchetto del preordine', 'Vintage Vice City Pack: la Stanier del ’55 e lo Shore Court Garage')}
    ${sw('plus', 'GTA+', 'Il garage di Crosstown e l’Elegy del mese, finché l’abbonamento è attivo')}`;
}

export function bind(root, rerender) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ed], [data-ed-flag]'); if (!b) return;
    progress.update((s) => { const m = { ...(s.edition || {}) };
      if (b.dataset.ed) m.ed = b.dataset.ed; else m[b.dataset.edFlag] = !m[b.dataset.edFlag];
      if (!m.ed) m.ed = 'standard';   // chi tocca solo un interruttore ha almeno la Standard
      m.at = new Date().toISOString(); s.edition = m; });
    rerender();
  });
}
