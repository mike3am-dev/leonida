/**
 * Avvisi della banda (27/11): cosa è successo dall'ultima volta che hai guardato.
 * Solo dentro l'app, senza niente di nuovo sul server: all'apertura si leggono la banda e gli Scatti e si confrontano
 * con la fotografia salvata su questo telefono (`leonida:avvisi`). Tre tipi: un membro nuovo, qualcuno che ti ha
 * superato o è salito in classifica, foto nuove. Si spengono quando chiudi il riquadro o apri la pagina Banda.
 * Le persone si riconoscono dal nick (la banda non passa altro): chi cambia nick risulta nuovo.
 */
import * as cloud from '../store/cloud.js';
import { esc } from '../ui/dom.js';
import { summary } from './banda.js';
import * as progress from '../store/progress.js';
import * as soffiate from './soffiate.js';

import { key } from '../store/prova.js';
const KEY = key('leonida:avvisi');
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
const write = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
let pending = null;   // { items: [{ kind, text, href }], snap }
let shown = null;     // avvisi appena visti nella pagina Banda: restano lì finché non vai altrove

const on = () => progress.settings().avvisi !== false;   // si spengono da Impostazioni › Profilo
export const count = () => (on() ? pending?.items.length || 0 : 0);
const paint = () => { document.documentElement.dataset.avvisi = count() ? '1' : '0'; };

/** Confronta la fotografia vecchia con quella di adesso */
export function diff(old, now) {
  const items = [];
  const fresh = Object.keys(now.rank).filter((n) => !(n in old.rank) && n !== now.me);
  for (const n of fresh.slice(0, 3)) items.push({ kind: 'nuovo', text: `<b>${esc(n)}</b> è un nuovo membro della banda`, href: '#/banda' });
  if (fresh.length > 3) items.push({ kind: 'nuovo', text: `e altri ${fresh.length - 3} nuovi membri`, href: '#/banda' });
  const up = Object.keys(now.rank).filter((n) => n !== now.me && n in old.rank && now.rank[n] < old.rank[n]).sort((a, b) => now.rank[a] - now.rank[b]);
  const myOld = old.rank[old.me ?? now.me], myNow = now.rank[now.me];
  for (const n of up.slice(0, 3)) { const passed = myOld && myNow && old.rank[n] > myOld && now.rank[n] < myNow;
    items.push({ kind: 'su', text: passed ? `<b>${esc(n)}</b> ti ha superato: ora è ${now.rank[n]}º` : `<b>${esc(n)}</b> è salito al ${now.rank[n]}º posto`, href: '#/banda' }); }
  const who = [...new Set(now.photos.filter((p) => p.at > (old.lastPhoto || '') && !p.mine).map((p) => p.nick))];
  const nPh = now.photos.filter((p) => p.at > (old.lastPhoto || '') && !p.mine).length;
  if (nPh) items.push({ kind: 'foto', text: nPh === 1 ? `<b>${esc(who[0])}</b> ha caricato una foto` : who.length === 1 ? `<b>${esc(who[0])}</b> ha caricato ${nPh} foto` : `${nPh} foto nuove da <b>${who.slice(0, 2).map(esc).join('</b> e <b>')}</b>${who.length > 2 ? ' e altri' : ''}`, href: '#/scatti' });
  // soffiate nuove degli altri (3.1): una riga per le prime due, poi il conto
  const sf = (now.soffiate || []).filter((s) => s.at > (old.lastSoffiata || ''));
  for (const s of sf.slice(0, 2)) items.push({ kind: 'soffiata', text: `<b>${esc(s.nick)}</b> ha lasciato una soffiata${s.on ? ` su <b>${esc(s.on)}</b>` : ''}`, href: s.href });
  if (sf.length > 2) items.push({ kind: 'soffiata', text: `e altre ${sf.length - 2} soffiate`, href: '#/banda?soffiate' });
  return items;
}

/** Da chiamare all'apertura: legge banda e Scatti, prepara gli avvisi */
export async function check(onReady) {
  if (!cloud.account() || progress.settings().banda === false || !on()) return;
  try {
    const [rows, shots, sfs] = await Promise.all([cloud.call('banda'), cloud.call('scatti_lista').catch(() => []), soffiate.load().catch(() => [])]);
    const list = (rows || []).map((r) => ({ nick: r.nick, me: r.sei_tu, s: summary(r.sei_tu ? progress.get() : r.progressi) })).sort((x, y) => y.s.pct - x.s.pct || y.s.tro - x.s.tro);
    const photos = (shots || []).map((p) => ({ at: p.creato, nick: p.nick, mine: !!p.mio }));
    const sfNow = (sfs || []).filter((s) => !s.mio).map((s) => ({ at: s.creato, nick: s.nick, on: soffiate.targetLabel(s), href: soffiate.targetRoute(s) }));
    const now = { at: new Date().toISOString(), me: list.find((x) => x.me)?.nick || '', rank: Object.fromEntries(list.map((x, i) => [x.nick, i + 1])), photos, soffiate: sfNow };
    const snap = { at: now.at, me: now.me, rank: now.rank, lastPhoto: photos.reduce((a, p) => (p.at > a ? p.at : a), ''), lastSoffiata: (sfs || []).reduce((a, s) => (s.creato > a ? s.creato : a), '') };
    const old = read();
    if (!old) { write(snap); return; }   // la prima volta si prende solo la fotografia
    if (old.lastSoffiata === undefined) old.lastSoffiata = snap.lastSoffiata;   // chi aggiorna dalla 3.0: si parte da adesso
    const items = diff(old, now);
    pending = items.length ? { items, snap } : null;
    if (!items.length) write(snap);
    paint(); if (items.length) onReady?.();
  } catch { /* senza rete o banda non attiva: nessun avviso */ }
}

/** Visti: si salva la fotografia nuova e il riquadro sparisce */
export function seen() { if (!pending) return; write(pending.snap); shown = pending.items; pending = null; paint(); }
/** Uscito dalla Banda (o riquadro chiuso): gli avvisi già visti non si mostrano più */
export function forget() { shown = null; }

const ICON = { nuovo: 'n-banda', su: 'i-arrow', foto: 'i-photo', soffiata: 'i-pen' };
/** keep: nella pagina Banda si mostrano anche quelli appena segnati come visti */
export function bannerHtml(keep = false) {
  const items = count() ? pending.items : keep && on() ? shown : null;
  if (!items?.length) return '';
  return `<section class="avvisi" aria-label="Novità dalla banda"><div class="avvisi__head"><span class="kicker kicker--accent">Dalla banda</span><button type="button" class="avvisi__x" data-avvisi-x aria-label="Chiudi">×</button></div>
    ${items.map((i) => `<a class="avvisi__row avvisi__row--${i.kind}" href="${i.href}"><span class="avvisi__ico" aria-hidden="true"><svg><use href="#${ICON[i.kind]}"/></svg></span><span>${i.text}</span><svg class="avvisi__go" aria-hidden="true"><use href="#i-arrow"/></svg></a>`).join('')}</section>`;
}
export function bind(root, rerender) {
  root.addEventListener('click', (e) => { if (e.target.closest('[data-avvisi-x]')) { seen(); forget(); rerender(); } });
}
