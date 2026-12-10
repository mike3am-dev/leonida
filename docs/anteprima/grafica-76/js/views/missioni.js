/**
 * Missioni: la storia, capitolo per capitolo, senza spoiler.
 * Regola: si vede solo ciò che stai facendo o hai già fatto. Il resto è «Missione 03 · bloccata».
 * La prossima missione si rivela quando tocchi «Inizia».
 */
import { db, byId, actNum } from '../data.js';
import * as progress from '../store/progress.js';
import { esc, statusChip, protagonistChip, pad2 } from '../ui/dom.js';
import { sectionHead, backLink, row, acc, hero, vis, sectionOf, missionActLabel, extrasHtml, face } from './shared.js';
import * as spoiler from '../spoiler.js';
import { openMissionDone } from './diario.js';
import * as soffiate from './soffiate.js';

const section = sectionOf('missioni');

/** La missione è visibile se in corso o completata (o se il modo spoiler è spento) */
export function isRevealed(m) { return spoiler.missionRevealed(m); }
/** Il capitolo è «aperto» se contiene una missione in corso o completata */
function chapterState(a, missions) {
  const st = progress.get();
  const list = missions.filter((m) => m.actId === a.id);
  const done = list.filter((m) => st.missions[m.id]?.state === 'completata').length;
  const started = list.some((m) => st.missions[m.id]?.state);
  const cur = list.some((m) => st.missions[m.id]?.state === 'in-corso');
  return { list, done, started, cur, complete: list.length > 0 && done === list.length };
}
/** Capitolo corrente: quello con la missione in corso; altrimenti il primo non completato dopo l'ultimo iniziato */
export function currentAct(missions = vis(db.missions)) {
  const acts = db.acts;
  const withCur = acts.find((a) => chapterState(a, missions).cur); if (withCur) return withCur;
  const started = acts.filter((a) => chapterState(a, missions).started);
  const lastStarted = started[started.length - 1];
  if (lastStarted && !chapterState(lastStarted, missions).complete) return lastStarted;
  const idx = lastStarted ? acts.indexOf(lastStarted) + 1 : 0;
  return acts[idx] || acts[0];
}

function ringHtml(pct, label, sub) {
  const circ = 2 * Math.PI * 54;
  return `<div class="ring ring--story"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring__track" cx="60" cy="60" r="54" fill="none" stroke-width="8"/><circle class="ring__bar" cx="60" cy="60" r="54" fill="none" stroke-width="8" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pct / 100)}"/></svg><div class="ring__label"><b>${pct}%</b><small>${esc(label)}</small></div></div>`;
}

/** La prossima missione da giocare: la prima, in ordine, che non hai ancora toccato.
 *  Dal 20/11 (gioco di Mike) il capitolo non è una fila indiana: se salti una missione, resta lei la prossima. */
export function nextUp(missions = vis(db.missions)) {
  const st = progress.get();
  if (missions.some((m) => st.missions[m.id]?.state === 'in-corso')) return null;
  return missions.find((m) => !st.missions[m.id]?.state) || null;
}
/** Nel capitolo in cui sei (e in quelli prima) le missioni si fanno in qualsiasi ordine, come nel gioco.
 *  Una missione di un capitolo dopo resta «Non ancora», ma si apre con «L'ho trovata nel gioco». */
function chapterOpen(m) { return actNum(m.actId) <= spoiler.reachedAct(); }
const actName = (a) => (a ? (a.number === 0 ? 'Prologo' : `Capitolo ${a.number}`) : '');
const isSide = (m) => !!(m.optional || m.kind);
function place(m) {
  if (isSide(m)) { const all = vis(db.sideMissions || []).filter((x) => x.actId === m.actId); return { i: all.indexOf(m) + 1, n: all.length, act: actName(db.acts.find((x) => x.id === m.actId)), side: m.kind === 'compito' ? 'Compito' : 'Opzionale' }; }
  const all = vis(db.missions).filter((x) => x.actId === m.actId);
  return { i: all.indexOf(m) + 1, n: all.length, act: actName(db.acts.find((x) => x.id === m.actId)) };
}
const checkHtml = (missionId, id, label, done) => `
  <div class="check" data-done="${done}">
    <button class="check__box" role="checkbox" aria-checked="${done}" data-extra="${esc(id)}" data-mission="${esc(missionId)}" aria-label="${esc(label)}"><i><svg aria-hidden="true"><use href="#i-check"/></svg></i></button>
    <div class="check__body"><div class="check__title">${esc(label)}</div></div>
  </div>`;

function index() {
  const st = progress.get();
  const missions = vis(db.missions);
  const acts = db.acts;
  if (!missions.length) return `${sectionHead(section)}<div class="placeholder"><strong>Nessuna missione ancora</strong>L'elenco delle missioni non si è caricato. Chiudi e riapri la guida.</div>`;
  const cur = currentAct(missions);
  const cs = chapterState(cur, missions);
  const chapterPct = cs.list.length ? Math.round(cs.done / cs.list.length * 100) : 0;
  const curMission = missions.find((m) => st.missions[m.id]?.state === 'in-corso');
  const nx = nextUp(missions);
  const totalDone = missions.filter((m) => st.missions[m.id]?.state === 'completata').length;
  const curLabel = actName(cur);
  const shield = progress.settings().spoilerShield;
  const left = cs.list.length - cs.done;
  const cta = curMission
    ? `<a class="btn btn--solid" href="#/missioni/${esc(curMission.id)}"><svg aria-hidden="true"><use href="#i-book"/></svg>Apri il taccuino</a>`
    : nx ? `<button class="btn btn--solid" type="button" data-start-mission="${esc(nx.id)}"><svg aria-hidden="true"><use href="#i-flag"/></svg>Inizia la prossima</button>` : '';

  return `${sectionHead(section, `${totalDone} fatte`)}
    ${recap(missions, st)}
    ${chapterCard(cur, cs, chapterPct, curMission, nx, missions, st)}
    ${beforeChapterEnds(cur, st, shield, curMission, nx)}
    ${shield ? '' : '<p class="callout callout--warn small">Scudo spoiler spento: vedi tutti i nomi. Riaccendilo in Impostazioni.</p>'}
    <label class="pfind mfind"><svg aria-hidden="true"><use href="#i-search"/></svg><input class="input" type="search" data-mis-q placeholder="Cerca una missione" autocomplete="off" autocorrect="off" aria-label="Cerca una missione"></label>
    <p class="small muted mfind__none" data-mis-none hidden>Nessuna missione con questo nome tra quelle che hai già raggiunto.</p>
    <div class="chapters">${acts.map((a) => {
      const c = chapterState(a, missions);
      const isCur = a === cur;
      const named = c.started || !shield;
      const off = !c.list.length;
      const p = c.list.length ? Math.round(c.done / c.list.length * 100) : 0;
      const title = named ? a.title : actName(a);
      return `<div class="acc chapter ${isCur ? 'is-open chapter--current' : ''} ${c.complete ? 'chapter--done' : ''} ${off || (!named && !isCur) ? 'chapter--off' : ''}">
        <button class="acc__btn chapter__btn" type="button" aria-expanded="${isCur}">
          <span class="chapter__num" aria-hidden="true">${pad2(a.number)}</span><span class="chapter__text"><span class="chapter__title">${esc(title)}</span><span class="chapter__meta">${off ? 'in arrivo' : `${c.done} di ${c.list.length}${c.complete ? ' · completato' : ''}`}</span>${off || !c.started ? '' : `<span class="progress"><i style="--p:${p}%"></i></span>`}</span>
          <span class="chapter__pct">${off || !c.started ? '' : p + '%'}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
        <div class="acc__body">${off ? `<p class="small muted" style="padding:var(--s-2) 0 var(--s-3)">${esc(db.actsNote || 'Capitolo segnaposto.')}</p>` : ''}${c.list.length ? splitList(c.list.map((m, i) => ({ m, html: missionRow(m, { n: i + 1, state: st.missions[m.id]?.state, next: nx && nx.id === m.id }) })), st, `${a.id}-storia`, 'mlist', 'missioni fatte') : ''}${(() => {
          const side = vis(db.sideMissions || []).filter((m) => m.actId === a.id);
          if (!side.length || (!c.started && !isCur && shield)) return '';
          return `<p class="kicker side-head">Opzionali · ${side.filter((m) => st.missions[m.id]?.state === 'completata').length} di ${side.length}</p>${splitList(side.map((m, i) => ({ m, html: missionRow(m, { n: i + 1, state: st.missions[m.id]?.state, side: true }) })), st, `${a.id}-opz`, 'mlist mlist--side', 'opzionali fatte')}`;
        })()}</div></div>`; }).join('')}</div>
    ${db.actsExtras?.length ? `<div class="block"><span class="kicker">Indiscrezioni sulla struttura</span>${spoiler.wrap({ spoilerLevel: 9 }, extrasHtml({ extras: db.actsExtras }))}</div>` : ''}`;
}

/** Le fatte non spariscono ma si fanno piccole (Lollo, 10/12): una riga «✓ 8 missioni fatte» da aprire, sotto quelle che mancano.
 *  Se sono tutte fatte la riga resta l'unica cosa del capitolo. Aperta resta aperta (anche ridisegnando). */
const openDone = new Set();
function splitList(rows, st, key, cls, label) {
  const done = rows.filter((r) => st.missions[r.m.id]?.state === 'completata'), todo = rows.filter((r) => !done.includes(r));
  if (!done.length) return `<ol class="${cls}">${todo.map((r) => r.html).join('')}</ol>`;
  return `<details class="mdone" data-mdone="${esc(key)}" ${openDone.has(key) ? 'open' : ''}><summary><span class="mdone__tick" aria-hidden="true"><svg><use href="#i-check"/></svg></span><span><b>${done.length}</b> ${esc(label)}${todo.length ? '' : ' · tutte'}</span><span class="mdone__more">Mostra</span></summary><ol class="${cls} mlist--done">${done.map((r) => r.html).join('')}</ol></details>
    ${todo.length ? `<ol class="${cls}">${todo.map((r) => r.html).join('')}</ol>` : ''}`;
}

/** Il riquadro del capitolo in cima alla pagina Missioni (ridisegnato il 19/11: era troppo vuoto) */
function chapterCard(a, cs, pct, curMission, nx, missions, st) {
  if (!a) return '';
  const name = a.title.replace(/^Capitolo \d+:\s*/, '').replace(/^Prologo$/, '');
  const named = cs.started || !progress.settings().spoilerShield || a.number <= 1;
  const side = vis(db.sideMissions || []).filter((m) => m.actId === a.id);
  const sideDone = side.filter((m) => st.missions[m.id]?.state === 'completata').length;
  const left = cs.list.length - cs.done;
  const m = curMission || nx;
  const bg = SECTIONS_BG[a.number] || 'rapina.jpg';
  return `<section class="chapcard" style="--chap-img:url(../assets/img/sfondi/${bg})">
    <div class="chapcard__top">
      <div class="chapcard__ring">${ringHtml(pct, '', '')}</div>
      <div class="chapcard__head"><span class="chapcard__kicker">${esc(actName(a))}${cs.complete ? ' · completato' : ''}</span>
        <h2 class="chapcard__title">${esc(named && name ? name : actName(a))}</h2>
        <p class="chapcard__count"><b>${cs.done}</b> di ${cs.list.length} missioni della storia${left && cs.list.length ? ` · ne mancano ${left}` : ''}</p></div>
    </div>
    ${cs.list.length ? `<div class="chapcard__bar" role="img" aria-label="${cs.done} missioni fatte su ${cs.list.length}">${cs.list.map((x) => `<i class="${st.missions[x.id]?.state === 'completata' ? 'is-done' : st.missions[x.id]?.state === 'in-corso' ? 'is-cur' : ''}"></i>`).join('')}</div>` : ''}
    ${side.length ? `<p class="chapcard__side">Opzionali: <b>${sideDone}</b> di ${side.length}</p>` : ''}
    ${m ? `<a class="chapcard__cta" href="#/missioni/${esc(m.id)}"><span class="chapcard__cta-dot ${curMission ? 'is-cur' : ''}" aria-hidden="true"></span><span class="chapcard__cta-text"><small>${curMission ? 'In corso' : 'La prossima'}</small><b>${esc(spoiler.missionName(m, 'Si scopre quando parti'))}</b></span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>` : ''}
  </section>`;
}
const SECTIONS_BG = { 0: 'rapina.jpg', 1: 'molo.jpg', 2: 'palme.jpg', 3: 'oceandrive.jpg', 4: 'oceanview-notte.jpg', 5: 'keyart.jpg' };

/** Titolo come nel gioco in italiano, con l'originale inglese tra parentesi (se diverso) */
export const titleHtml = (m) => `${esc(m.title)}${m.titleEn && m.titleEn !== m.title ? ` <span class="title-en">(${esc(m.titleEn)})</span>` : ''}`;
const WHO = { jason: 'Jason', lucia: 'Lucia', entrambi: 'Jason e Lucia' };

/** Una riga dell'elenco: numero, titolo in chiaro (se il capitolo è raggiunto), zona e protagonista, e lo stato detto a parole */
function missionRow(m, { n, state, next = false, side = false }) {
  const named = spoiler.missionNamed(m);
  const cls = state === 'completata' ? 'is-done' : state === 'in-corso' ? 'is-cur' : next ? 'is-next' : '';
  const tag = state === 'in-corso' ? '<span class="mrow__tag mrow__tag--cur"><i aria-hidden="true"></i>In corso</span>' : next ? '<span class="mrow__tag mrow__tag--next">La prossima</span>'
    : state === 'completata' ? '<span class="mrow__tag mrow__tag--done"><svg aria-hidden="true"><use href="#i-check"/></svg>Fatta</span>' : '';
  const kind = side ? (m.kind === 'compito' ? 'Compito' : 'Opzionale') : '';
  const meta = named ? [kind, byId(m.districtId)?.name, WHO[m.protagonist], m.missable ? 'si può perdere' : ''].filter(Boolean).join(' · ') : (side ? 'Si scopre giocando' : 'Capitolo non ancora raggiunto');
  return `<li ${named ? `data-mt="${esc(`${m.title} ${m.titleEn || ''} ${m.anteprima || ''}`.toLowerCase())}"` : ''}><a class="mrow ${cls}" href="#/missioni/${esc(m.id)}" ${state === 'in-corso' ? 'aria-current="true"' : ''}>
      <span class="mrow__n" aria-hidden="true">${side ? '·' : n}</span>
      <span class="mrow__text"><span class="mrow__title">${named ? titleHtml(m) : `<span class="muted">${side ? `${kind} ${n}` : `Missione ${n}`}</span>`}</span>${named && m.anteprima ? `<span class="mrow__ante">${esc(m.anteprima)}</span>` : ''}${meta ? `<span class="mrow__meta">${esc(meta)}</span>` : ''}</span>
      ${tag}<svg class="mrow__go" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>`;
}

/** «Dove eravamo rimasti»: cosa è successo nelle ultime missioni fatte (solo quelle fatte: niente spoiler).
 *  Chi non ha ancora iniziato vede la presentazione ufficiale della storia. */
function recap(missions, st) {
  const done = missions.filter((m) => st.missions[m.id]?.state === 'completata');
  if (!done.length) return db.synopsis ? `<blockquote class="synopsis"><span class="kicker kicker--accent">La storia</span><p>${esc(db.synopsis)}</p></blockquote>` : '';
  const last = done[done.length - 1], before = done.slice(-4, -1).reverse();
  const dot = (t) => (/[.!?…]$/.test(t) ? t : t + '.');   // «Chi dorme…» ha già la sua punteggiatura
  const told = (m) => db.recap?.[m.id] || m.summary || '';   // al passato, con la voce di un compagno di gioco (docs/data/recap.json)
  const first = (t) => { const i = String(t || '').search(/[.!?](\s|$)/); return i > 0 ? t.slice(0, i + 1) : (t || ''); };
  return `<section class="recap"><span class="kicker kicker--accent">Dove eravamo rimasti</span>
      <p class="recap__last"><b>${esc(dot(last.title))}</b> ${esc(told(last))}</p>
      ${before.length ? `<details class="recap__more"><summary>Prima ancora</summary><ul>${before.map((m) => `<li><b>${esc(dot(m.title))}</b> ${esc(first(told(m)))}</li>`).join('')}</ul></details>` : ''}
    </section>`;
}

/** Trofei legati a questa missione (campo `trophyTips`: arriva da solo / attento a non perderlo / buona occasione).
 *  Stanno in cima ai consigli, ben visibili; il trofeo già preso è spuntato. */
const TRO_KIND = { arriva: 'Arriva da solo', attento: 'Da non perdere', occasione: 'Buona occasione' };
function trophyTipsHtml(m, open) {
  const st = progress.get();
  const rows = (m.trophyTips || []).map((x) => ({ ...x, t: byId(x.trophyId) })).filter((x) => x.t);
  if (!rows.length) return '';
  return `<ul class="ttips">${rows.map((x) => { const got = !!st.trophies?.[x.t.id]; const secret = spoiler.isHidden(x.t) && !got;
    return `<li class="ttip ttip--${esc(x.tipo)} ${got ? 'is-got' : ''}"><span class="ttip__cup" aria-hidden="true"><svg><use href="#i-${got ? 'check' : 'trophy'}"/></svg></span>
      <span class="ttip__body"><span class="ttip__head"><a href="#/trofei">${esc(secret ? 'Un trofeo' : x.t.name)}</a><span class="ttip__kind">${esc(got ? 'Già preso' : TRO_KIND[x.tipo] || 'Trofeo')}</span></span>
      <span class="ttip__text">${x.spoiler && !open ? spoiler.ink(esc(x.testo), { inline: true }) : esc(x.testo)}</span></span></li>`; }).join('')}</ul>`;
}

/** Consigli della missione: quelli che anticipano la trama iniziano con «[spoiler] » nei dati e restano sotto l'inchiostro */
function tipsHtml(m) {
  const tips = (m.tips || []).filter((t) => typeof t === 'string' && t.trim());
  const open = progress.get().missions[m.id]?.state === 'completata';   // a missione compiuta non c'è più niente da nascondere
  const tro = trophyTipsHtml(m, open);
  if (!tips.length && !tro) return '';
  return `<div class="notebook__part notebook__tips"><span class="kicker">${open ? 'Consigli' : 'Consigli prima di partire'}</span>${tro}${tips.length ? '<ul>' : ''}${tips.map((t) => (t.startsWith('[spoiler]') && !open
    ? `<li class="is-spoiler">${spoiler.ink(esc(t.replace(/^\[spoiler\]\s*/, '')), { inline: true })}</li>` : `<li>${esc(t.replace(/^\[spoiler\]\s*/, ''))}</li>`)).join('')}${tips.length ? '</ul>' : ''}</div>`;
}

/* Platino: cose da fare PRIMA di questa missione (punto di non ritorno), senza spoiler */
function warnings(m, phase = 'any') {
  // prima di iniziarla non si mostra quello che succede «durante» (sarebbe uno spoiler)
  const w = (m.missables || []).filter((x) => phase !== 'before' || x.when !== 'durante');
  if (m.pointOfNoReturn?.text) w.unshift({ text: m.pointOfNoReturn.text });
  if (m.missableNote) w.push({ text: m.missableNote });
  return w;
}
function warnHtml(m, phase = 'any') {
  const w = warnings(m, phase);
  if (!w.length) return '';
  return `<div class="warnbox ${w.some((x) => x.ponr) ? 'warnbox--ponr' : ''}" role="note"><b>${w.some((x) => x.ponr) ? 'Da non perdere · punto di non ritorno' : 'Da non perdere in questa missione'}</b><ul>${w.map((x) => `<li>${esc(x.text)}${x.trophy ? ` <span class="small muted">· trofeo «${esc(x.trophy)}»</span>` : ''}</li>`).join('')}</ul></div>`;
}

/* Timbro «Scelta senza ritorno» */
function stampHtml(m) {
  return m.choice?.irreversible ? `<div class="noreturn" role="note"><b>Scelta senza ritorno</b><span>Salva prima di iniziare: in questa missione prendi una decisione che non si può cambiare.</span></div>` : '';
}

/** Il taccuino: tutto quello che serve per chiudere la missione al 100%, da spuntare mentre giochi */
function notebook(m) {
  const ex = progress.get().missions[m.id]?.extras || {};
  const obj = (m.objectives || []).filter(Boolean);
  const extra = m.extraObjectives || [];
  const contact = m.contact ? (byId(m.contact) ? `<a href="#/personaggi/${esc(m.contact)}">${esc(byId(m.contact).name)}</a>` : esc(m.contact)) : '';
  const d = byId(m.districtId);
  const people = vis(db.characters).filter((c) => c.firstMissionId === m.id);
  const total = obj.length + extra.length;
  const done = obj.filter((_, i) => ex[`obj-${i + 1}`]).length + extra.filter((o) => ex[o.id]).length;
  return `<section class="notebook">
    <header class="notebook__head"><span class="notebook__title">Taccuino</span>${total ? `<span class="notebook__count">${done} / ${total}</span>` : ''}</header>
    ${contact || d ? `<div class="notebook__where">
      ${contact ? `<div><span class="kicker">Chi te la dà</span><b>${contact}</b></div>` : ''}
      ${d ? `<div><span class="kicker">Dove</span><b>${esc(d.name)}</b></div><a class="btn btn--ghost btn--sm" href="#/mappa?zona=${esc(d.id)}"><svg aria-hidden="true"><use href="#i-map"/></svg>Mappa</a>` : ''}
    </div>` : ''}
    ${tipsHtml(m)}
    <div class="notebook__part"><span class="kicker">Cosa devi fare</span>
      ${obj.length ? obj.map((o, i) => checkHtml(m.id, `obj-${i + 1}`, o, !!ex[`obj-${i + 1}`])).join('') : '<p class="small muted">Nessuna guida ha ancora pubblicato i passi di questa missione: li aggiungiamo appena escono.</p>'}
    </div>
    ${people.length ? `<div class="notebook__part"><span class="kicker">Chi incontri</span><div class="notebook__people">${people.map((c) => `<a class="notebook__person" href="#/personaggi/${esc(c.id)}">${face(c, { small: true })}<span>${esc(c.name)}</span></a>`).join('')}</div></div>` : ''}
    ${extra.length ? `<div class="notebook__part"><span class="kicker">Per il 100%</span>${extra.map((o) => checkHtml(m.id, o.id, o.label, !!ex[o.id])).join('')}</div>` : ''}
    ${rewardsHtml(m)}
  </section>`;
}

/** Ricompense della missione: una riga per premio, con l'icona del tipo (soldi, arma, veicolo, altro) come nei «Da non perdere» */
const REWARD_KIND = [
  [/\$|soldi|pagamento|conto/i, 'i-cash', 'teal'],
  [/arma|fucile|pistola|granat|mitra|munizion|coltell/i, 'i-crosshair', 'orange'],
  [/auto|veicol|garage|moto|barca|motoscafo|ganado|tulip/i, 'i-car', 'magenta'],
  [/trofeo/i, 'i-trophy', 'gold'],
];
function rewardsHtml(m) {
  const r = (m.rewards || []).map((t) => (typeof t === 'string' ? t : t?.label || t?.title || '')).filter(Boolean);
  if (!r.length) return '';
  const row = (t) => { const [, icon, tone] = REWARD_KIND.find(([re]) => re.test(t)) || [0, 'i-gift', 'magenta'];
    const hide = t.startsWith('[spoiler]') && progress.get().missions[m.id]?.state !== 'completata';
    const txt = esc(t.replace(/^\[spoiler\]\s*/, ''));
    return `<li class="reward" data-tone="${tone}"><span class="dnp__badge" aria-hidden="true"><svg><use href="#${icon}"/></svg></span><span class="reward__t">${hide ? spoiler.ink(txt, { inline: true }) : txt}</span></li>`; };
  return `<div class="notebook__part notebook__rewards"><span class="kicker">Cosa ottieni</span><ul class="rewards">${r.map(row).join('')}</ul></div>`;
}

function detail(m) {
  const st = progress.get();
  const state = st.missions[m.id]?.state;
  const district = byId(m.districtId);
  const shown = isRevealed(m);
  const list = (arr) => `<ul>${arr.map((t) => `<li>${esc(typeof t === 'string' ? t : t.label || t.title || JSON.stringify(t))}</li>`).join('')}</ul>`;
  const pl = place(m);
  const all = vis(db.missions); const pi = all.indexOf(m); const prevM = pi > 0 ? all[pi - 1] : null;
  const blocked = !isSide(m) && !state && !chapterOpen(m) && prevM && st.missions[prevM.id]?.state !== 'completata';
  const next = isSide(m) ? null : all.find((x) => x !== m && st.missions[x.id]?.state !== 'completata');
  if (!shown) {
    return `
    ${backLink('/missioni', 'Missioni')}
    <div class="hero hero--text hero--locked"><div class="hero__text"><span class="kicker">${esc(pl.act)} · ${pl.side ? pl.side + ' ' + pl.i : pl.i + ' di ' + pl.n}</span><h1>${blocked ? 'Non ancora' : 'Pronta a partire'}</h1><p class="lede">${blocked ? 'Di solito arriva dopo la missione prima. Se nel gioco ce l\'hai già, aprila tu.' : 'Il nome, il luogo e chi incontri si scoprono quando la inizi.'}</p></div></div>
    ${blocked ? '' : warnHtml(m, 'before')}
    ${stampHtml(m)}
    <div class="actions">${blocked
      ? `<button class="btn btn--solid" type="button" data-start-mission="${esc(m.id)}"><svg aria-hidden="true"><use href="#i-flag"/></svg>L'ho trovata nel gioco</button>
         <a class="btn btn--ghost" href="#/missioni/${esc(prevM?.id || '')}">Vai alla missione prima</a>`
      : `<button class="btn btn--solid btn--big" type="button" data-start-mission="${esc(m.id)}"><svg aria-hidden="true"><use href="#i-flag"/></svg>Inizia</button>
         <button class="btn btn--ghost" type="button" data-mission="${esc(m.id)}" data-set="completata">L'ho già fatta</button>`}</div>`;
  }
  const sum = m.summary || '';
  const cut = state !== 'completata' ? sum.search(/[.!?](\s|$)/) : -1;
  const summary = !sum ? '' : (cut > 0 && cut < sum.length - 2)
    ? `<p class="lede">${esc(sum.slice(0, cut + 1))}</p>${spoiler.ink(`<p>${esc(sum.slice(cut + 1).trim())}</p>`)}`
    : `<p class="lede">${esc(sum)}</p>`;
  const reqs = (m.prerequisites || []).map((id) => byId(id)).filter(Boolean);
  const unl = (m.unlocks || []).map((u) => (u?.type === 'mission' && u.ref && byId(u.ref) && !spoiler.missionRevealed(byId(u.ref))) ? 'Una nuova missione' : u);
  // Nomi di ciò che si sblocca: le missioni già rivelate col titolo, le altre come «Una nuova missione» (una volta sola)
  const unlNames = [...new Set(unl.map((u) => (typeof u === 'string' ? u : u.label || (u?.type === 'mission' && byId(u.ref) ? byId(u.ref).title : ''))).filter(Boolean))];
  return `
    ${backLink('/missioni', 'Missioni')}
    ${hero(m, { kicker: `${pl.act} · ${pl.side ? pl.side : pl.i + ' di ' + pl.n}${district ? ' · ' + district.name : ''}`, title: m.title, lede: m.titleEn && m.titleEn !== m.title ? `(${m.titleEn})` : '', chips: statusChip(m) + protagonistChip(m.protagonist) })}
    ${state === 'completata' ? `<div class="passed">
        <span class="passed__title">Missione compiuta</span>
        <div class="actions">${next ? (st.missions[next.id]?.state ? `<a class="btn btn--solid" href="#/missioni/${esc(next.id)}">Vai alla prossima</a>` : `<button class="btn btn--solid" type="button" data-start-mission="${esc(next.id)}"><svg aria-hidden="true"><use href="#i-flag"/></svg>Inizia la prossima</button>`) : ''}<a class="btn btn--ghost" href="#/missioni">Torna alle missioni</a></div>
        <p class="passed__more"><button type="button" class="linkbtn" data-mission="${esc(m.id)}" data-set="in-corso">Rigiocala</button> · <button type="button" class="linkbtn" data-mission="${esc(m.id)}" data-set="">Non l'ho finita</button></p>
      </div>` : warnHtml(m) + stampHtml(m)}
    <div class="prose">${summary}</div>
    ${soffiate.hint(m)}
    ${extrasHtml(m)}
    ${notebook(m)}
    ${state === 'in-corso' ? `<div class="actions mission-actions">
      <button class="btn btn--solid btn--big" type="button" data-mission="${esc(m.id)}" data-set="completata"><svg aria-hidden="true"><use href="#i-check"/></svg>Missione compiuta</button>
    </div>
    <p class="small muted"><button type="button" class="linkbtn" data-mission="${esc(m.id)}" data-set="">Non la sto giocando</button></p>` : ''}
    ${(() => { const a = db.acts.find((x) => x.id === m.actId); return a ? chapterMissables(a, st, progress.settings().spoilerShield, false, { title: a.number === 0 ? 'Da non perdere nel Prologo' : `Da non perdere nel capitolo ${a.number}`, skipMission: m.id }) : ''; })()}
    ${m.secrets?.length ? `<div class="block"><span class="kicker">Segreti</span><div class="prose">${state === 'completata' ? list(m.secrets) : spoiler.ink(list(m.secrets))}</div></div>` : ''}
    ${reqs.length || unlNames.length ? `<p class="small muted mission-links">${reqs.length ? `Dopo: ${reqs.map((p) => `<a href="#/missioni/${esc(p.id)}">${esc(spoiler.missionName(p, 'una missione precedente'))}</a>`).join(', ')}.` : ''} ${unlNames.length ? `Sblocca: ${unlNames.map(esc).join(', ')}.` : ''}</p>` : ''}
`;
}


/** «Da non perdere» del capitolo, come lista di cose da fare (v0.52.3):
 *  1) scadenze del capitolo (bonus, soldi, trofei, collezionabili che spariscono: quelli con lo stesso motivo stanno in una riga sola),
 *  2) avvisi delle missioni che conosci, 3) avvisi delle missioni non ancora iniziate, sotto l'inchiostro.
 *  Si spunta da sola: trofeo preso, collezionabile trovato, missione fatta. A mano solo i bonus del capitolo (progress.toggleCheck). */
const DNP_KIND = {
  bonus: ['i-gift', 'Bonus', 'magenta'], soldi: ['i-cash', 'Soldi', 'teal'], arma: ['i-crosshair', 'Arma', 'orange'],
  trofeo: ['i-trophy', 'Trofeo', 'gold'], collezionabile: ['i-star', 'Collezionabili', 'orange'],
  missione: ['i-flag', 'Missione', 'ink'], ponr: ['i-lock', 'Punto di non ritorno', 'red'],
};
const dnpOpen = (id, cur) => { try { const v = sessionStorage.getItem('leonida:dnp:' + id); return v === null ? false : v === '1'; } catch { return cur; } };
/** Prima frase in evidenza, il resto sotto: si legge a colpo d'occhio */
function dnpText(text) {
  const m = /^(.{24,}?[.!?])\s+(?=[A-ZÀ-Ý«])([\s\S]+)$/.exec(String(text || ''));
  return m ? `<span class="dnp__lead">${esc(m[1])}</span><span class="dnp__rest">${esc(m[2])}</span>` : `<span class="dnp__lead">${esc(text)}</span>`;
}
function chapterMissables(a, st, shield, cur = false, { title = 'Da non perdere', skipMission = null } = {}) {
  const n = a.number;
  const due = [], inMission = [], later = [], past = [];
  (a.missables || []).forEach((x, i) => {
    const key = `dnp:${a.id}:${x.id || x.kind + i}`;
    due.push({ kind: DNP_KIND[x.kind] ? x.kind : 'bonus', title: x.title || '', body: dnpText(x.text), done: progress.isChecked(key), check: key });
  });
  for (const t of vis(db.trophies || []).filter((x) => x.timing?.until === n)) {
    due.push({ kind: 'trofeo', title: (t.hidden || spoiler.isHidden(t)) && !progress.get().trophies?.[t.id] ? 'Un trofeo' : t.name, href: '#/trofei', body: dnpText(t.timing.note || 'Va ottenuto entro la fine di questo capitolo.'), done: !!st.trophies?.[t.id] });
  }
  const groups = new Map();
  for (const c of vis(db.collectibles || []).filter((x) => x.missable && Number(x.chapter) === n)) {
    const k = c.categoryId + '|' + c.missable; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c);
  }
  for (const list of groups.values()) {
    const cat = (db.collectibleCategories || []).find((k) => k.id === list[0].categoryId);
    const got = list.filter((c) => st.collectibles?.[c.id]).length;
    due.push({ kind: 'collezionabile', title: `${cat?.name || 'Collezionabili'} · ${got}/${list.length}`, href: `#/collezionabili?cat=${esc(list[0].categoryId)}`, body: dnpText(list[0].missable),
      chips: list.map((c) => `<a class="dnp__chip ${st.collectibles?.[c.id] ? 'is-done' : ''}" href="#/collezionabili?cat=${esc(c.categoryId)}">${esc(c.name)}</a>`).join(''), done: got === list.length });
  }
  const WHEN = { 'prima di iniziare': 'Prima di iniziarla', durante: 'Durante la missione', 'fine capitolo': 'Prima di chiudere il capitolo' };
  const all = [...vis(db.missions || []), ...vis(db.sideMissions || [])].filter((m) => m.actId === a.id);
  for (const m of all) {
    if (m.id === skipMission) continue;   // gli avvisi di questa missione sono già in cima alla sua pagina
    const state = st.missions[m.id]?.state, known = !!state || !shield;
    for (const w of m.missables || []) {
      const o = { kind: w.ponr ? 'ponr' : 'missione', when: WHEN[w.when] || '', trophy: w.trophy || '', done: state === 'completata' };
      if (o.done) past.push({ ...o, title: m.title, href: `#/missioni/${esc(m.id)}`, body: dnpText(w.text) });
      else if (known) inMission.push({ ...o, title: m.title, href: `#/missioni/${esc(m.id)}`, body: dnpText(w.text) });
      else later.push({ ...o, title: '', extra: m.optional ? 'Missione opzionale' : '', body: spoiler.ink(`<span class="dnp__lead">${esc(w.text)}</span>`, { inline: true }) });
    }
  }
  const total = due.length + inMission.length + later.length + past.length; if (!total) return '';
  const todo = due.filter((x) => !x.done).length + inMission.length + later.length, done = total - todo;
  const row = (o) => { const [icon, label, tone] = DNP_KIND[o.kind];
    return `<li class="dnp__row ${o.done ? 'is-done' : ''}" data-tone="${tone}">
      ${o.check ? `<button type="button" class="dnp__tick" role="checkbox" aria-checked="${o.done}" aria-label="Segna come fatto" data-dnp-check="${esc(o.check)}"><svg aria-hidden="true"><use href="#i-check"/></svg></button>`
        : `<span class="dnp__badge" aria-hidden="true"><svg><use href="#${o.done ? 'i-check' : icon}"/></svg></span>`}
      <div class="dnp__main"><div class="dnp__top">${o.kind === 'ponr' ? `<span class="dnp__tag">${esc(label)}</span>` : ''}<span class="dnp__tag">${esc(o.when || label)}</span>${o.extra ? `<span class="dnp__tag dnp__tag--soft">${esc(o.extra)}</span>` : ''}${o.trophy ? `<span class="dnp__tag dnp__tag--gold">Trofeo «${esc(o.trophy)}»</span>` : ''}</div>
        ${o.title ? `<div class="dnp__name">${o.href ? `<a href="${o.href}">${esc(o.title)}</a>` : esc(o.title)}</div>` : ''}
        <p class="dnp__text">${o.body}</p>${o.chips ? `<div class="dnp__chips">${o.chips}</div>` : ''}</div></li>`; };
  const sec = (title, sub, list) => (list.length ? `<section class="dnp__sec"><h4 class="dnp__h">${title}<span>${sub}</span></h4><ul>${list.map(row).join('')}</ul></section>` : '');
  const bits = [due.filter((x) => !x.done).length && `${due.filter((x) => !x.done).length} ${due.filter((x) => !x.done).length === 1 ? 'scadenza' : 'scadenze'}`, (inMission.length + later.length) && `${inMission.length + later.length} nelle missioni`, done && `${done} ${done === 1 ? 'fatta' : 'fatte'}`].filter(Boolean).join(' · ');
  return `<details class="dnp" data-dnp="${esc(a.id)}" ${dnpOpen(a.id, cur) ? 'open' : ''}>
    <summary><span class="dnp__mark" aria-hidden="true"><svg><use href="#i-alert"/></svg></span>
      <span class="dnp__headtext"><span class="dnp__title">${esc(title)}</span><span class="dnp__sub">${esc(bits || 'Tutto fatto')}</span></span>
      <span class="dnp__meter" aria-hidden="true"><i style="width:${total ? (done / total) * 100 : 0}%"></i></span>
      <span class="dnp__n" aria-label="${todo} da fare">${todo}</span><svg class="dnp__chev" aria-hidden="true"><use href="#i-arrow"/></svg></summary>
    <div class="dnp__body">
      ${sec('Prima che il capitolo finisca', 'Dopo non si può più', due.slice().sort((x, y) => x.done - y.done))}
      ${sec('Nelle missioni', 'Quando arrivi a queste missioni', inMission)}
      ${later.length ? `<details class="dnp__more"><summary><span>${later.length === 1 ? '1 avviso' : `${later.length} avvisi`} per le missioni che non hai ancora iniziato</span><small>Piccoli spoiler: il testo è coperto, lo leggi con un tocco</small></summary><ul>${later.map(row).join('')}</ul></details>` : ''}
      ${past.length ? `<details class="dnp__more dnp__more--past"><summary><span>${past.length === 1 ? '1 avviso' : `${past.length} avvisi`} di missioni già fatte</span></summary><ul>${past.map(row).join('')}</ul></details>` : ''}
    </div>
  </details>`;
}

/** «Prima che finisca il capitolo» (chat Grafica, 24/11; rivista lo stesso giorno dopo la prova di Mike).
 *  Un riquadro chiuso in cima alla pagina Missioni: un tocco e si vede TUTTO, già leggibile, senza aprire riga per riga.
 *  Dentro solo quello che scade col capitolo: 1) le facoltative che poi spariscono (`missable` sulle missioni, es. quelle di Shirley),
 *  2) bonus, soldi, trofei e collezionabili del capitolo, 3) gli avvisi della missione in corso e della prossima (questa sotto la polvere).
 *  Niente elenco di tutte le missioni del capitolo: era un muro. Tutto si spunta da qui. */
const pcfIsOpen = () => { try { return sessionStorage.getItem('leonida:pcf:open') === '1'; } catch { return false; } };
function beforeChapterEnds(a, st, shield, cur, nx) {
  if (!a) return '';
  const n = a.number, gone = [], due = [];
  const all = [...vis(db.missions || []), ...vis(db.sideMissions || [])].filter((x) => x.actId === a.id);
  for (const m of all.filter((x) => x.missable && x.optional)) {
    const named = spoiler.missionNamed(m) || !!st.missions[m.id]?.state, who = m.contact ? byId(m.contact) : null;
    gone.push({ kind: 'missione', title: named ? titleHtml(m) : 'Una opzionale da scoprire', sub: [named && who ? `Per ${esc(who.name.split(' ')[0])}` : '', esc(m.missableNote || 'Si fa solo in questo capitolo.')].filter(Boolean).join(' · '),
      done: st.missions[m.id]?.state === 'completata', tick: `data-pcf-mission="${esc(m.id)}"`, link: named ? `#/missioni/${esc(m.id)}` : '' });
  }
  (a.missables || []).forEach((x, i) => {
    const key = `dnp:${a.id}:${x.id || x.kind + i}`;
    due.push({ kind: DNP_KIND[x.kind] ? x.kind : 'bonus', title: esc(x.title || ''), sub: esc(x.text), done: progress.isChecked(key), tick: `data-dnp-check="${esc(key)}"` });
  });
  for (const t of vis(db.trophies || []).filter((x) => x.timing?.until === n)) {
    const hid = (t.hidden || spoiler.isHidden(t)) && !st.trophies?.[t.id];
    due.push({ kind: 'trofeo', title: hid ? 'Un trofeo nascosto' : esc(t.name), sub: esc(t.timing.note || 'Va ottenuto entro la fine di questo capitolo.'), done: !!st.trophies?.[t.id], tick: `data-pcf-trophy="${esc(t.id)}"` });
  }
  const groups = new Map();
  for (const c of vis(db.collectibles || []).filter((x) => x.missable && Number(x.chapter) === n)) { const k = c.categoryId + '|' + c.missable; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); }
  for (const list of groups.values()) {
    const cat = (db.collectibleCategories || []).find((x) => x.id === list[0].categoryId); const got = list.filter((c) => st.collectibles?.[c.id]).length;
    due.push({ kind: 'collezionabile', title: esc(cat?.name || 'Collezionabili'), count: `${got}/${list.length}`, sub: esc(list[0].missable), done: got === list.length,
      chips: list.map((c) => `<button type="button" class="dnp__chip ${st.collectibles?.[c.id] ? 'is-done' : ''}" data-pcf-coll="${esc(c.id)}" aria-pressed="${!!st.collectibles?.[c.id]}">${esc(c.name)}</button>`).join('') });
  }
  const WHEN = { 'prima di iniziare': 'Prima di iniziarla', durante: 'Durante la missione', 'fine capitolo': 'Prima di chiudere il capitolo' };
  const warn = (m, covered) => (m && m.actId === a.id ? (m.missables || []).map((w, i) => { const key = `dnp:${m.id}:w${i}`;
    return { kind: w.ponr ? 'ponr' : 'missione', title: esc(WHEN[w.when] || 'Da sapere'), sub: covered ? spoiler.ink(`<span>${esc(w.text)}</span>`, { inline: true }) : esc(w.text), done: progress.isChecked(key), tick: `data-dnp-check="${esc(key)}"` }; }) : []);
  const now = warn(cur, false), next = cur ? [] : warn(nx, shield);
  const counted = [...gone, ...due]; if (!counted.length && !now.length && !next.length) return '';
  const done = counted.filter((x) => x.done).length, total = counted.length, full = total > 0 && done === total;
  const row = (o) => { const [icon, , tone] = DNP_KIND[o.kind];
    return `<li class="pcf__row ${o.done ? 'is-done' : ''}" data-tone="${tone}">
        ${o.count ? `<span class="pcf__count ${o.done ? 'is-done' : ''}">${esc(o.count)}</span>` : `<button type="button" class="pcf__tick" role="checkbox" aria-checked="${o.done}" aria-label="Segna come fatto" ${o.tick}><svg aria-hidden="true"><use href="#i-check"/></svg></button>`}
        <div class="pcf__main"><span class="pcf__title"><svg class="pcf__ico" aria-hidden="true"><use href="#${icon}"/></svg>${o.title}</span>${o.sub ? `<span class="pcf__sub">${o.sub}</span>` : ''}${o.chips ? `<div class="dnp__chips">${o.chips}</div>` : ''}</div>
        ${o.link ? `<a class="pcf__go" href="${o.link}" aria-label="Apri la missione"><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>` : ''}</li>`; };
  const sec = (title, sub, list) => (list.length ? `<section class="pcf__sec"><h3 class="pcf__sech">${esc(title)}${sub ? `<span>${esc(sub)}</span>` : ''}</h3><ul>${list.slice().sort((x, y) => x.done - y.done).map(row).join('')}</ul></section>` : '');
  const others = all.filter((m) => m !== cur && m !== nx && (m.missables || []).length && st.missions[m.id]?.state !== 'completata').length;
  return `<details class="pcf ${full ? 'pcf--done' : ''}" id="prima-del-capitolo" data-pcf-box ${pcfIsOpen() ? 'open' : ''}>
    <summary class="pcf__head"><span class="pcf__mark" aria-hidden="true"><svg><use href="#i-alert"/></svg></span>
      <span class="pcf__headtext"><span class="pcf__h">Prima che finisca il capitolo</span><span class="pcf__lede">${full ? 'Tutto fatto: puoi chiudere il capitolo.' : `${esc(actName(a))} · ${total - done === 1 ? 'ti manca 1 cosa' : `ti mancano ${total - done} cose`}`}</span></span>
      <span class="pcf__num" aria-label="${done} fatte su ${total}"><b>${done}</b><span>/ ${total}</span></span><svg class="pcf__chev" aria-hidden="true"><use href="#i-arrow"/></svg>
      <span class="pcf__meter" aria-hidden="true"><i style="width:${total ? (done / total) * 100 : 0}%"></i></span></summary>
    <div class="pcf__body">
      ${sec('Missioni che poi spariscono', 'Opzionali: si fanno solo in questo capitolo', gone)}
      ${sec('Da prendere o fare adesso', 'Dopo il capitolo non si può più', due)}
      ${sec(cur ? `Nella missione in corso: ${spoiler.missionName(cur, 'quella che stai giocando')}` : '', 'Promemoria, non contano nel totale', now)}
      ${sec(next.length ? `Prima della prossima: ${spoiler.missionName(nx, 'la prossima missione')}` : '', shield ? 'Coperto dalla polvere: lo leggi con un tocco' : '', next)}
      ${others ? `<p class="pcf__foot">${others === 1 ? "Un'altra missione di questo capitolo ha" : `Altre ${others} missioni di questo capitolo hanno`} un avviso: lo trovi qui quando ci arrivi, e in cima alla pagina della missione.</p>` : ''}
    </div>
  </details>`;
}

export function render(params) {
  const m = params.id ? byId(params.id) : null;
  const shown = m && isRevealed(m);
  return { left: m ? '' : index(), right: m ? detail(m) : '', show: m ? 'right' : 'left', accent: section.accent, title: m ? (shown ? m.title : 'Missione bloccata') : 'Missioni' };
}

export function bind(root, rerender) {
  // «Fatte · N»: ricordo se l'hai aperta
  root.addEventListener('toggle', (e) => { const d = e.target.closest?.('[data-mdone]'); if (!d) return; if (d.open) openDone.add(d.dataset.mdone); else openDone.delete(d.dataset.mdone); }, true);
  // Cerca una missione: filtra le righe senza ridisegnare; mentre cerchi si vedono anche i capitoli chiusi e le fatte
  root.addEventListener('input', (e) => {
    const q = e.target.closest('[data-mis-q]'); if (!q) return;
    const k = q.value.trim().toLowerCase(), box = root.querySelector('.chapters'); if (!box) return;
    box.classList.toggle('is-searching', !!k); let hits = 0;
    box.querySelectorAll('.mdone').forEach((d) => { if (k) { if (d.dataset.was === undefined) d.dataset.was = d.open ? '1' : ''; d.open = true; } else if (d.dataset.was !== undefined) { d.open = d.dataset.was === '1'; delete d.dataset.was; } });
    box.querySelectorAll('.mlist > li').forEach((li) => { const ok = !k || (li.dataset.mt || '').includes(k); li.hidden = !ok; if (ok && k) hits++; });
    box.querySelectorAll('.chapter').forEach((c) => { c.classList.toggle('has-hit', !!k && !!c.querySelector('.mlist > li[data-mt]:not([hidden])')); });
    const none = root.querySelector('[data-mis-none]'); if (none) none.hidden = !k || hits > 0;
  });
  const start = (id) => {
    progress.setMissionState(id, 'in-corso');
    const target = `#/missioni/${id}`;
    if (location.hash === target) rerender(); else location.hash = target;
  };
  root.addEventListener('click', (e) => {
    const go = e.target.closest('[data-start-mission]');
    if (go) { start(go.dataset.startMission); return; }
    const b = e.target.closest('[data-mission][data-set]');
    if (b) {
      progress.setMissionState(b.dataset.mission, b.dataset.set || null); rerender();
      if (b.dataset.set === 'completata') {
        const list = vis(db.missions), i = list.findIndex((x) => x.id === b.dataset.mission);
        const nx = i < 0 ? null : list.find((x) => !progress.get().missions[x.id]?.state);
        openMissionDone(byId(b.dataset.mission), { next: nx, onNext: nx ? () => start(nx.id) : null });
      }
      return;
    }
    // si spunta toccando tutta la riga, non solo il pallino (Mike, 21/11)
    const x = e.target.closest('[data-extra]') || (e.target.closest('a, button') ? null : e.target.closest('.check')?.querySelector(':scope > [data-extra]'));
    if (x) { progress.toggleExtra(x.dataset.mission, x.dataset.extra); rerender(); }
  });
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-dnp-check]');
    if (t) { e.preventDefault(); progress.toggleCheck(t.dataset.dnpCheck); rerender(); return; }
    const tr = e.target.closest('[data-pcf-trophy]');
    if (tr) { e.preventDefault(); progress.toggleTrophy(tr.dataset.pcfTrophy); rerender(); return; }
    const co = e.target.closest('[data-pcf-coll]');
    if (co) { e.preventDefault(); progress.toggleCollected(co.dataset.pcfColl); rerender(); return; }
    const mi = e.target.closest('[data-pcf-mission]');
    if (mi) { e.preventDefault(); const id = mi.dataset.pcfMission; progress.setMissionState(id, progress.missionState(id) === 'completata' ? null : 'completata'); rerender(); }
  });
  // «Prima che finisca il capitolo» resta aperto o chiuso come l'hai lasciato (parte chiuso)
  root.addEventListener('toggle', (e) => {
    const d = e.target; if (!d?.matches?.('details[data-pcf-box]')) return;
    try { sessionStorage.setItem('leonida:pcf:open', d.open ? '1' : '0'); } catch {}
  }, true);
  // il riquadro «Da non perdere» resta aperto o chiuso come l'hai lasciato
  root.addEventListener('toggle', (e) => {
    const d = e.target; if (!d?.matches?.('details.dnp[data-dnp]')) return;
    try { sessionStorage.setItem('leonida:dnp:' + d.dataset.dnp, d.open ? '1' : '0'); } catch {}
  }, true);
}
