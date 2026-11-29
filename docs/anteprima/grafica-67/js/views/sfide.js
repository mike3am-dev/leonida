/**
 * Sfide: le 80 sfide del gioco (Progressi › Sfide), 8 categorie da 10. Sezione propria dal 25/11 (Mike: «non nel manuale, nessuno le cercherebbe lì»).
 * Dati: activities.json → voci con `challenges` (id, name, todo), `short`, `emoji`, `hue`, `milestones` (premi a 5 e a 10).
 * I traguardi generali (trofeo, 100%, jet) stanno nella voce con `challengeHub` (`goals`). Le spunte sono `progress.checks['sfida:<categoria>:<sfida>']`.
 */
import { db } from '../data.js';
import * as progress from '../store/progress.js';
import { esc } from '../ui/dom.js';
import { sectionHead, sectionOf, vis } from './shared.js';

const section = sectionOf('sfide');
export const categories = () => vis(db.activities || []).filter((a) => Array.isArray(a.challenges) && a.challenges.length);
const hub = () => (db.activities || []).find((a) => a.challengeHub) || {};
const key = (c, x) => `sfida:${c.id}:${x.id}`;
const doneIn = (c) => c.challenges.filter((x) => progress.isChecked(key(c, x))).length;
/** { done, total } di tutte le sfide (Game, Home, percentuale) */
export function counts() { const cs = categories(); return { done: cs.reduce((a, c) => a + doneIn(c), 0), total: cs.reduce((a, c) => a + c.challenges.length, 0) }; }

const bar = (n, t, marks = []) => `<span class="sbar"><i style="width:${t ? (n / t) * 100 : 0}%"></i>${marks.map((m) => `<b style="left:${(m / t) * 100}%" class="${n >= m ? 'is-on' : ''}"></b>`).join('')}</span>`;

function goalsHtml(done, total) {
  const goals = (hub().goals || []).filter((g) => g.at <= total);
  const next = goals.find((g) => done < g.at);
  return `<section class="sgoal">
      <div class="sgoal__top"><div class="sgoal__num"><b>${done}</b><span>/ ${total}</span></div>
        <p class="sgoal__say">${next ? `Te ne ${next.at - done === 1 ? 'manca <b>1</b>' : `mancano <b>${next.at - done}</b>`} per: ${esc(next.text)}` : 'Le hai fatte tutte. Niente male.'}</p></div>
      <div class="sgoal__track">${bar(done, total)}${goals.map((g) => `<span class="sgoal__mark ${done >= g.at ? 'is-on' : ''}" style="left:${(g.at / total) * 100}%"><i></i><small>${g.at}</small></span>`).join('')}</div>
      <ul class="sgoal__list">${goals.map((g) => `<li class="${done >= g.at ? 'is-on' : ''}"><b>${g.at}</b><span>${esc(g.text)}</span></li>`).join('')}</ul>
    </section>`;
}

function index() {
  const cs = categories(), { done, total } = counts();
  if (!cs.length) return `${sectionHead(section)}<div class="placeholder"><strong>Nessuna sfida ancora</strong>L'elenco non si è caricato. Chiudi e riapri la guida.</div>`;
  return `<a class="vback pback" href="#/progressi">‹ Progressi</a>${sectionHead(section, `${done} / ${total} fatte`)}
    ${goalsHtml(done, total)}
    <div class="scats">${cs.map((c) => { const n = doneIn(c), t = c.challenges.length; return `<a class="scat ${n >= t ? 'is-full' : ''}" href="#/sfide/${esc(c.id)}" style="--h:${Number(c.hue) || 0}">
        <span class="scat__emoji" aria-hidden="true">${esc(c.emoji || '🎯')}</span>
        <b class="scat__n">${n}<span> / ${t}</span></b>
        <span class="scat__name">${esc(c.short || c.name)}</span>
        ${bar(n, t, (c.milestones || []).map((m) => m.at).filter((m) => m < t))}
        <span class="scat__prizes">${(c.milestones || []).map((m) => `<span class="${n >= m.at ? 'is-on' : ''}"><i>${m.at}</i>${esc(m.text)}</span>`).join('')}</span></a>`; }).join('')}</div>
    ${hub().description ? `<p class="small muted" style="margin-top:var(--s-4)">${esc(hub().description)} Nel gioco le trovi in Progressi › Sfide.</p>` : ''}`;
}

function detail(c) {
  const n = doneIn(c), t = c.challenges.length;
  const tips = (c.requirements || []).slice(1);
  return `<a class="vback" href="#/sfide">‹ Sfide</a>
    <header class="shead" style="--h:${Number(c.hue) || 0}"><span class="scat__emoji" aria-hidden="true">${esc(c.emoji || '🎯')}</span>
      <div class="shead__text"><h1>${esc(c.short || c.name)}</h1><p>${esc(c.description || '')}</p></div>
      <b class="scat__n">${n}<span> / ${t}</span></b>
      ${bar(n, t, (c.milestones || []).map((m) => m.at).filter((m) => m < t))}
      <div class="scat__prizes">${(c.milestones || []).map((m) => `<span class="${n >= m.at ? 'is-on' : ''}"><i>${m.at}</i>Trucco: ${esc(m.text)}</span>`).join('')}</div></header>
    ${tips.length ? `<p class="callout small">${tips.map(esc).join(' ')}</p>` : ''}
    <ul class="slist">${c.challenges.map((x, i) => { const on = progress.isChecked(key(c, x)); return `<li><button type="button" class="srow ${on ? 'is-done' : ''}" role="checkbox" aria-checked="${on}" data-sfida="${esc(key(c, x))}">
        <span class="srow__tick" aria-hidden="true"><svg><use href="#i-check"/></svg></span>
        <span class="srow__main"><span class="srow__name">${esc(x.name)}</span><span class="srow__todo">${esc(x.todo)}</span></span>
        <span class="srow__num" aria-hidden="true">${i + 1}</span></button></li>`; }).join('')}</ul>
    <p class="small muted">I premi sono trucchi dei veicoli: si usano dopo la storia.</p>`;
}

export function render(params) {
  const c = params.id ? categories().find((x) => x.id === params.id) : null;
  return { left: c ? '' : index(), right: c ? detail(c) : '', show: c ? 'right' : 'left', accent: section.accent, title: c ? `Sfide: ${c.short || c.name}` : 'Sfide' };
}

export function bind(root, rerender) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sfida]'); if (!b) return;
    progress.toggleCheck(b.dataset.sfida); rerender();
  });
}
