/** Home: la plancia del tuo avanzamento. Da qui non si cambia mai tab: tutto si apre in un foglio davanti. */
import { db, byId, actNum } from '../data.js';
import * as progress from '../store/progress.js';
import { esc, fmtDate, relTime, statusChip } from '../ui/dom.js';
import { showSheet } from '../ui/sheet.js';
import { stats, districtStats, currentMission, nextMission, vis, sectionOf, missionActLabel, isMet, isFound, face, thumbImg } from './shared.js';
import { currentAct } from './missioni.js';
import { newsImgTag } from './novita.js';
import { cup } from './trofei.js';
import * as spoiler from '../spoiler.js';
import * as criminale from './criminale.js';
import { nodeCount } from './progressi.js';
import { score } from './punteggio.js';
import * as avvisi from './avvisi.js';
import * as promemoria from './promemoria.js';
import { pctLabel } from './shared.js';
import * as nuovo from '../nuovo.js';

const section = sectionOf('home');
const HERO = '../../assets/img/sfondi/keyart.jpg';
const dayIndex = () => Math.floor(Date.now() / 86400000);

function countdown() {
  const ms = new Date(db.meta.releaseDate + 'T00:00:00') - Date.now();
  if (ms <= 0) return { after: true, days: Math.floor(-ms / 86400000) + 1 };
  return { after: false, d: Math.floor(ms / 86400000), h: Math.floor((ms % 86400000) / 3600000), m: Math.floor((ms % 3600000) / 60000), s: Math.floor((ms % 60000) / 1000) };
}
const two = (n) => String(n).padStart(2, '0');
function countdownHtml() {
  const c = countdown();
  if (c.after) return `<span class="home-hero__eyebrow">Giorno ${c.days} a Leonida</span>`;
  return `<span class="home-hero__eyebrow">Mancano</span><div class="countdown" data-countdown><b>${c.d}</b><span>giorni</span><b>${two(c.h)}</b><span>ore</span><b>${two(c.m)}</b><span>min</span><b class="countdown__sec">${two(c.s)}</b><span>sec</span></div>`;
}

/** Ordine di incontro nella storia: la missione in cui compare il personaggio, poi il resto */
function storyOrder(items, firstMission) {
  const order = new Map(vis(db.missions).map((m, i) => [m.id, i]));
  return [...items].sort((a, b) => (order.get(firstMission(a)) ?? 999) - (order.get(firstMission(b)) ?? 999));
}
function firstMissionOfDistrict(d) { return vis(db.missions).find((m) => m.districtId === d.id)?.id; }

export function render() {
  const s = stats();
  { const sc = score(progress.get()); s.raw = sc.pct; s.pct = pctLabel(sc.pct); }   // la percentuale nuova a cinque righe (punteggio.js)
  const cur = currentMission();
  const next = nextMission();
  const st = progress.get();
  const districts = vis(db.districts).filter((d) => d.id !== 'dis-da-collocare');
  const zones = storyOrder(districts, firstMissionOfDistrict).map((d) => ({ d, s: districtStats(d.id), found: isFound(d) }));
  const chars = storyOrder(vis(db.characters).filter((c) => c.image || c.imageUrl || c.firstMissionId), (c) => c.firstMissionId);
  const met = isMet;
  const lockLabel = (c) => { const m = c.firstMissionId ? byId(c.firstMissionId) : null; const a = m ? db.acts.find((x) => x.id === m.actId) : null; return a ? (a.number === 0 ? 'Prologo' : `Cap. ${a.number}`) : '?'; };
  const latestNews = vis(db.news).slice(0, 3);
  const trophies = Object.keys(st.trophies || {}).length, trophyTotal = (db.trophies || []).length;
  const tpct = trophyTotal ? Math.round(trophies / trophyTotal * 100) : 0;
  const di = dayIndex();
  const rel = new Date(db.meta.releaseDate + 'T00:00:00');
  const playSessions = (st.sessions || []).filter((x) => new Date(x.start) >= rel);
  const playDays = new Set(playSessions.map((x) => x.start.slice(0, 10))).size;
  const circ = 2 * Math.PI * 54;
  const pc = nodeCount('collezioni'), pa = nodeCount('attivita');   // gli stessi numeri della pagina Progressi
  const metCount = chars.filter(met).length, foundCount = zones.filter((z) => z.found).length;

  const left = `
    ${promemoria.todoHtml()}
    ${nuovo.bannerHtml()}
    ${avvisi.bannerHtml()}
    ${avvisi.count() || promemoria.todoHtml() ? '' : promemoria.bannerHtml()}
    ${storyHero(st)}

    <section class="profile">
      <div class="profile__head"><span class="kicker kicker--accent">I tuoi progressi</span></div>
      <div class="profile__grid">
        <div class="ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <defs><linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a3d"/><stop offset="1" stop-color="#ff3d8b"/></linearGradient></defs>
            <circle class="ring__track" cx="60" cy="60" r="54" fill="none" stroke-width="7"/>
            <circle class="ring__bar" cx="60" cy="60" r="54" fill="none" stroke-width="7" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - s.raw / 100)}"/>
          </svg>
          <div class="ring__label"><b>${s.pct}%</b><small>Totale</small></div>
        </div>
        <div class="pside">${sideInfo(st)}</div>
      </div>
      <div class="profile__tiles">
        <div class="tiles tiles--neon">
          <a class="tile tile--teal" href="#/missioni"><svg aria-hidden="true"><use href="#i-flag"/></svg><b>${s.missions.done}<span>/${s.missions.total}</span></b><small>Missioni</small><i class="progress"><i style="--p:${s.missions.total ? s.missions.done / s.missions.total * 100 : 0}%"></i></i></a>
          <a class="tile tile--orange" href="#/progressi/collezioni"><svg aria-hidden="true"><use href="#i-star"/></svg><b>${pc.done}<span>/${pc.total}</span></b><small>Collezioni</small><i class="progress"><i style="--p:${pc.total ? pc.done / pc.total * 100 : 0}%"></i></i></a>
          <a class="tile tile--gold" href="#/trofei">${cup('oro', 22)}<b>${trophies}<span>/${trophyTotal || '?'}</span></b><small>Trofei</small><i class="progress"><i style="--p:${tpct}%"></i></i></a>
          <a class="tile tile--magenta" href="#/progressi/attivita"><svg aria-hidden="true"><use href="#i-map"/></svg><b>${pa.done}<span>/${pa.total}</span></b><small>Attività</small><i class="progress"><i style="--p:${pa.total ? pa.done / pa.total * 100 : 0}%"></i></i></a>
        </div>
      </div>
    </section>

    ${criminale.homeCard()}

    <section class="block">
      <div class="block__head"><span class="kicker">Personaggi incontrati · ${metCount} / ${chars.length}</span></div>
      <div class="stories">${chars.map((c) => { const ok = met(c); return `<button type="button" class="story ${ok ? 'is-met' : 'is-locked'}" data-home-char="${esc(c.id)}"><span class="story__ring">${!ok && spoiler.virgin() ? '<span class="story__unknown" aria-hidden="true">?</span>' : face(c, { small: true })}</span><span class="story__name">${!ok && spoiler.virgin() ? '???' : esc(c.name.split(' ')[0])}</span>${ok ? '' : `<span class="story__lock">${esc(lockLabel(c))}</span>`}</button>`; }).join('')}</div>
    </section>

    <section class="block">
      <div class="block__head"><span class="kicker">Regioni scoperte · ${foundCount} / ${zones.length}</span></div>
      <div class="zonestrip">${zones.map(({ d, s: z, found }) => `<button type="button" class="zcard ${found ? 'is-found' : 'is-locked'}" data-home-zone="${esc(d.id)}">${d.image ? thumbImg(d.image, null, 'mini-m') : ''}<span class="zcard__veil"></span><span class="zcard__text"><b>${esc(d.name.replace(' National Park', ''))}</b><small>${found ? (z.total ? `${z.done} / ${z.total} fatti` : 'scoperta') : 'da scoprire'}</small>${found ? `<i class="progress"><i style="--p:${z.pct}%"></i></i>` : ''}</span></button>`).join('')}</div>
    </section>

    ${notesCard(st)}

    <div class="actions actions--home"><a class="btn btn--ghost" href="#/ricerca"><svg aria-hidden="true"><use href="#i-search"/></svg>Cerca nella guida</a></div>`;

  return { left, right: '', show: 'left', accent: section.accent, title: 'Gioca' };
}

/** Le tre righe accanto all'anello (27/11): l'ultima cosa segnata per trofei e collezioni, e dove sei. Niente «prossima missione»: Mike non va in ordine. */
function sideInfo(st) {
  const last = (map, ok) => { let best = null; for (const [id, v] of Object.entries(map || {})) { const it = byId(id); if (!it || (ok && !ok(it))) continue; const t = Date.parse(v) || 0; if (!best || t >= best.t) best = { it, t }; } return best; };
  const tro = last(st.trophies, (x) => x._type === 'trophy'), col = last(st.collectibles, (x) => x._type === 'collectible');
  // Dove sei = la regione della missione in corso, come «Tu sei qui» della mappa. L'ultima regione aperta nella Mappa
  // (current.districtId) vale solo se non hai una missione in corso: prima vinceva lei e diceva Grassrivers mentre giocavi a Port Gellhorn (Mike, 29/11)
  const mz = currentMission()?.districtId; const zid = mz && byId(mz) ? mz : (st.current.districtId && byId(st.current.districtId) ? st.current.districtId : null); const zone = zid && byId(zid);
  const when = (b) => (b.t ? esc(relTime(new Date(b.t).toISOString())) : '');
  const row = (icon, label, main, sub, href) => `<${href ? `a href="${href}"` : 'div'} class="pside__row"><svg aria-hidden="true"><use href="#${icon}"/></svg><span class="pside__t"><small>${label}</small><b>${main}</b>${sub ? `<i>${sub}</i>` : ''}</span></${href ? 'a' : 'div'}>`;
  return [
    row('i-trophy', 'Ultimo trofeo', tro ? esc(tro.it.name) : 'Ancora nessuno', tro ? when(tro) : '', '#/trofei'),
    row('i-star', 'Ultima scoperta', col ? esc(col.it.name.split(' · ').pop()) : 'Ancora niente', col ? when(col) : '', '#/progressi/collezioni'),
    row('i-pin', 'Dove sei', zone ? esc(zone.name) : 'Leonida', '', zone ? `#/mappa?zona=${esc(zone.id)}` : '#/mappa'),
  ].join('');
}

/** La copertina della Home: un banner solo con dove sei nella storia (missione, capitolo, «N di X») e i suoi pulsanti.
 *  Prima (fino alla v1.0.0) la missione in corso compariva tre volte: striscia in alto, copertina e riquadro sotto. */
function storyHero(st) {
  const missions = vis(db.missions);
  const cur = missions.find((m) => st.missions[m.id]?.state === 'in-corso');
  const lastDone = missions.reduce((acc, m, i) => (st.missions[m.id]?.state === 'completata' ? i : acc), -1);
  const next = cur ? null : missions.find((m) => !st.missions[m.id]?.state); // la prima non toccata: le missioni saltate restano lì (20/11)
  const m = cur || next;
  const day = countdown();
  const tag = day.after ? `<span class="home-hero__tag">Giorno ${day.days} a Leonida</span>` : '';
  let body;
  if (m) {
    const a = db.acts.find((x) => x.id === m.actId), list = missions.filter((x) => x.actId === m.actId);
    const i = list.indexOf(m) + 1, done = list.filter((x) => st.missions[x.id]?.state === 'completata').length;
    const chapter = a ? (a.number === 0 ? 'Prologo' : `Capitolo ${a.number}`) : '';
    const chapterName = a && (cur || lastDone >= 0 || !progress.settings().spoilerShield || a.number <= 1) ? a.title.replace(/^Capitolo \d+:\s*/, '').replace(/^Prologo$/, '') : '';
    body = `<span class="home-hero__eyebrow">${cur ? '<span class="follow-bar__dot" aria-hidden="true"></span> Ora stai giocando' : lastDone < 0 ? 'Si comincia da qui' : 'La prossima missione'}</span>
        <h1 class="home-hero__title">${esc(cur ? cur.title : spoiler.missionName(next, 'Si scopre quando parti'))}</h1>
        <div class="home-hero__where"><span>${esc(chapter)}${chapterName ? ` · ${esc(chapterName)}` : ''}</span><b>${i} di ${list.length}</b></div>
        <div class="home-hero__bar" role="img" aria-label="${done} missioni fatte su ${list.length} in questo capitolo"><i style="width:${list.length ? (done / list.length) * 100 : 0}%"></i></div>
        <div class="home-hero__actions">${cur
          ? `<a class="btn btn--accent" href="#/missioni/${esc(cur.id)}"><svg aria-hidden="true"><use href="#i-book"/></svg>Apri la missione</a><button class="btn home-hero__done" type="button" data-mission="${esc(cur.id)}" data-set="completata"><svg aria-hidden="true"><use href="#i-check"/></svg>Compiuta</button>`
          : `<button class="btn btn--accent" type="button" data-start-mission="${esc(next.id)}"><svg aria-hidden="true"><use href="#i-flag"/></svg>Inizia</button><a class="btn home-hero__done" href="#/missioni">Tutte le missioni</a>`}</div>`;
  } else if (missions.length) {
    body = `<span class="home-hero__eyebrow">La storia</span><h1 class="home-hero__title">Completata. Bravo.</h1><div class="home-hero__actions"><a class="btn btn--accent" href="#/trofei">Verso il Platino</a><a class="btn home-hero__done" href="#/progressi">Progressi</a></div>`;
  } else body = countdownHtml();
  return `<section class="home-hero home-hero--story">
      <img src="${HERO}" alt="">
      <div class="home-hero__veil"></div>
      ${tag}
      <div class="home-hero__text">${body}</div>
    </section>`;
}

/** Taccuino in Home: compatto, con la «i» che spiega */
function notesCard(st) {
  const notes = st.notes || []; const pending = notes.filter((n) => !n.exported);
  return `<section class="notesbox"><div class="block__head"><span class="kicker">Appunti${notes.length ? ` · ${notes.length}` : ''}</span><button type="button" class="info-btn" data-home-notes-info aria-label="Come funzionano gli appunti">i</button></div>
    <div class="actions" style="margin:0 0 var(--s-3)"><button class="btn btn--solid" type="button" data-action="note"><svg aria-hidden="true"><use href="#i-pen"/></svg>Nuovo appunto</button>${progress.settings().creatorTools ? `<a class="btn ${pending.length ? 'btn--accent' : 'btn--ghost'}" href="#/diario${notes.length ? '?pacchetto=1' : ''}">Pacchetto per Claude${pending.length ? ` · ${pending.length}` : ''}</a>` : ''}</div>
    ${notes.slice(0, 3).map((n) => `<div class="note-mini"><span class="note__time">${esc(relTime(n.ts))}</span>${esc(n.text.slice(0, 110))}${n.text.length > 110 ? '…' : ''}</div>`).join('') || `<p class="small muted">${progress.settings().creatorTools ? 'Scrivi mentre giochi: posti, trucchi, domande con «?». Poi il pacchetto li porta a Claude e diventano guida.' : 'Scrivi mentre giochi: posti, trucchi, cose da ricordare. Ogni appunto si aggancia da solo alla missione che stai giocando e alla zona.'}</p>`}
    ${notes.length > 3 ? `<a class="small" href="#/diario">Tutti gli appunti</a>` : ''}</section>`;
}
function notesInfoSheet() {
  const body = document.createElement('div');
  if (!progress.settings().creatorTools) {
    body.innerHTML = `<ol class="steps">
      <li><b>Giochi e scrivi.</b> Un appunto per ogni cosa che vuoi ricordare: un posto, un trucco, un collezionabile, una cosa da rifare.</li>
      <li><b>Si aggancia da solo.</b> Ogni appunto prende la missione che stai giocando e la zona: li ritrovi nella pagina Appunti e nel taccuino della missione.</li>
      <li><b>Restano tuoi.</b> Gli appunti stanno sul tuo telefono e, se sei entrato con l’email, nel tuo profilo online. Gli amici della banda non li vedono.</li></ol>`;
    showSheet({ title: 'Come funzionano gli appunti', body }); return;
  }
  body.innerHTML = `<ol class="steps">
      <li><b>Giochi e scrivi.</b> Un appunto per ogni cosa che scopri: una missione, un posto, un collezionabile, un trucco. Metti un «?» se è da verificare. L’appunto si aggancia da solo alla missione in corso e alla regione.</li>
      <li><b>Tocchi «Pacchetto per Claude».</b> L’app impacchetta gli appunti non ancora inviati in un testo già formattato, con le istruzioni e gli id della guida.</li>
      <li><b>Copi e incolli in chat con Claude.</b> Claude trasforma gli appunti in schede vere: missioni, luoghi, collezionabili, consigli. Non inventa nulla: solo quello che hai scritto tu.</li>
      <li><b>Claude aggiorna la guida e fa il push.</b> Alla riapertura dell’app i tuoi appunti sono diventati contenuto. Poi tocchi «Segna come inviati».</li></ol>`;
  showSheet({ title: 'Come funzionano gli appunti', body });
}

/* ---------- Fogli davanti alla Home ---------- */
const discoverBtnLocal = (it, l, dl) => { const on = !!progress.get().discovered?.[it.id]; return `<button class="btn ${on ? 'btn--accent' : 'btn--ghost'}" type="button" data-discover="${esc(it.id)}"><svg aria-hidden="true"><use href="#i-${on ? 'check' : 'eye'}"/></svg>${esc(on ? dl : l)}</button>`; };
function charSheet(c) {
  const st = progress.get(); const ok = c.firstMissionId && st.missions[c.firstMissionId]?.state;
  const m = c.firstMissionId ? byId(c.firstMissionId) : null;
  const body = document.createElement('div');
  body.innerHTML = `${c.image || c.imageUrl ? face(c, { cls: `pop__img ${ok ? '' : 'is-locked'}`, lazy: false }) : ''}
    <div class="chips" style="margin:var(--s-2) 0">${statusChip(c)}${c.role ? `<span class="chip">${esc(c.role)}</span>` : ''}</div>
    <p class="small">${ok ? esc((c.tagline || c.bio || '').slice(0, 220)) : (m ? `Lo incontri in una missione del ${esc(missionActLabel(m).replace(/:.*$/, ''))}. Si accende da solo quando la inizi, oppure segnalo tu.` : 'Non sappiamo ancora quando lo incontri: segnalo tu quando succede.')}</p>
    <div class="actions" style="margin-bottom:0"><a class="btn btn--solid" href="#/personaggi/${esc(c.id)}">Scheda completa</a>${ok && c.firstMissionId && st.missions[c.firstMissionId]?.state ? '' : discoverBtnLocal(c, 'Incontrato', 'Incontrato ✓')}</div>`;
  body.addEventListener('click', (e) => { if (e.target.closest('a')) setTimeout(() => document.querySelector('.sheet-backdrop')?.click(), 0); });
  showSheet({ title: c.name, body });
}
function zoneSheet(d, found) {
  const z = districtStats(d.id); const body = document.createElement('div');
  body.innerHTML = `${d.image ? `<img class="pop__img ${found ? '' : 'is-locked'}" src="${esc(d.image)}" alt="">` : ''}
    <p class="small" style="margin:var(--s-2) 0">${found ? esc(d.tagline || '') : 'Ancora da scoprire: si accende quando una missione ti porta qui, o quando lo apri dalla Mappa.'}</p>
    ${found && z.total ? `<div class="progress"><i style="--p:${z.pct}%"></i></div><p class="small muted">${z.done} / ${z.total} fatti</p>` : ''}
    <div class="actions" style="margin-bottom:0"><a class="btn btn--solid" href="#/mappa?zona=${esc(d.id)}">Vai sulla mappa</a>${discoverBtnLocal(d, 'Scoperta', 'Scoperta ✓')}</div>`;
  body.addEventListener('click', (e) => { if (e.target.closest('a')) setTimeout(() => document.querySelector('.sheet-backdrop')?.click(), 0); });
  showSheet({ title: d.name, body });
}
function articleSheet(n) {
  const body = document.createElement('div');
  body.innerHTML = `<div class="pop__imgwrap">${newsImgTag(n)}</div>
    <div class="chips" style="margin:var(--s-2) 0">${statusChip(n)}${n.outlet ? `<span class="chip">${esc(n.outlet)}</span>` : ''}${n.date ? `<span class="chip">${esc(fmtDate(n.date, { day: 'numeric', month: 'long' }))}</span>` : ''}</div>
    <div class="prose small">${spoiler.wrap(n, `<p>${esc(n.body || '')}</p>`)}</div>
    <div class="actions" style="margin-bottom:0">${n.sourceUrl ? `<a class="btn btn--solid" href="${esc(n.sourceUrl)}" target="_blank" rel="noopener">Leggi la fonte</a>` : ''}<a class="btn btn--ghost" href="#/news/${esc(n.id)}">Apri in News</a></div>`;
  body.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) setTimeout(() => document.querySelector('.sheet-backdrop')?.click(), 0); });
  showSheet({ title: n.title, body });
}

let timer = null;
export function bind(root) {
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-home-notes-info]')) { notesInfoSheet(); return; }
    const ch = e.target.closest('[data-home-char]'); if (ch) { const c = byId(ch.dataset.homeChar); if (c && spoiler.virgin() && !isMet(c)) { import('../ui/dom.js').then(({ toast }) => toast('Lo scopri quando lo incontri')); return; } if (c) charSheet(c); return; }
    const z = e.target.closest('[data-home-zone]'); if (z) { const d = byId(z.dataset.homeZone); if (d) zoneSheet(d, z.classList.contains('is-found')); return; }
    const t = e.target.closest('[data-home-tip]'); if (t) { const tip = byId(t.dataset.homeTip); if (tip) articleSheet(tip); return; }
    const n = e.target.closest('[data-home-news]'); if (n) { const it = byId(n.dataset.homeNews); if (it) articleSheet(it); }
  });
  // Conto alla rovescia vivo, secondo per secondo
  clearInterval(timer);
  timer = setInterval(() => {
    const el = document.querySelector('[data-countdown]'); if (!el) return;
    const c = countdown(); if (c.after) { el.outerHTML = countdownHtml(); return; }
    const bs = el.querySelectorAll('b'); if (bs.length < 4) return;
    bs[0].textContent = c.d; bs[1].textContent = two(c.h); bs[2].textContent = two(c.m); bs[3].textContent = two(c.s);
  }, 1000);
}
