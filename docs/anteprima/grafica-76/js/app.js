/**
 * Avvio di Leonida.
 */
import { loadAll, db, byId } from './data.js';
import * as progress from './store/progress.js';
import * as router from './router.js';
import { buildIndex } from './search.js';
import * as spoiler from './spoiler.js';
import { startPosture, isOpen } from './posture.js';
import { esc, toast } from './ui/dom.js';
import { closeSheet } from './ui/sheet.js';
import { SECTIONS } from './views/shared.js';
import * as game from './views/game.js';
import * as sessione from './views/sessione.js';
import * as missioni from './views/missioni.js';
import * as atlante from './views/atlante.js';
import * as collezionabili from './views/collezionabili.js';
import * as edizione from './edizione.js';
import * as editoriale from './views/editoriale.js';
import * as diario from './views/diario.js';
import * as impostazioni from './views/impostazioni.js';
import * as ricerca from './views/ricerca.js';
import * as veicoli from './views/veicoli.js';
import * as novita from './views/novita.js';
import * as trofei from './views/trofei.js';
import * as sfide from './views/sfide.js';
import * as progressi from './views/progressi.js';
import * as armi from './views/armi.js';
import * as meccaniche from './views/meccaniche.js';
import * as criminale from './views/criminale.js';
import * as avvisi from './views/avvisi.js';
import * as prova from './store/prova.js';
import * as promemoria from './views/promemoria.js';
import * as benvenuto from './views/benvenuto.js';
import { morph, remember } from './ui/morph.js';
import * as comandi from './views/comandi.js';
import * as dritte from './views/dritte.js';
import * as foto from './views/foto.js';
import * as soffiate from './views/soffiate.js';
import * as nuovo from './nuovo.js';
import * as profilo from './views/profilo.js';
import * as playlistView from './views/playlist.js';
import * as radioDeck from './views/radio.js';
import * as banda from './views/banda.js';
import * as scatti from './views/scatti.js';
import * as cloud from './store/cloud.js';

window.__LEONIDA_VERSION__ = 'prova grafica-76';

const $ = (id) => document.getElementById(id);
// iPhone/iPad: classe «ios» sulla pagina, per togliere gli effetti che su Safari costano centinaia di MB (29/11)
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) document.documentElement.classList.add('ios');
let currentRender = null;
let lastKey = '';

function applyTheme() {
  const t = progress.settings().theme || 'auto';
  const resolved = t === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t;
  document.documentElement.dataset.theme = resolved;
  document.querySelector('meta[name="theme-color"]:not([media])')?.setAttribute('content', resolved === 'light' ? '#efe8dc' : '#0b0a0f');
}

function navHtml(activePath, forRail) {
  const items = SECTIONS.filter((s) => !s.hidden);
  const tabs = items.map((s) => {
    // Fila del Duo: «Come si gioca» è la voce «Guida», che apre la pagina a tasselli e resta accesa nelle sezioni senza una voce loro
    const guida = s.id === 'meccaniche';
    const active = guida ? ['/game', '/meccaniche', '/comandi', '/dritte', '/foto', '/mondo', '/diario', '/trucchi', '/altro'].some((x) => activePath === x || activePath.startsWith(x + '/')) : s.id === 'progressi' ? progressi.isProgressPath(activePath) : activePath === s.path || (s.path !== '/' && activePath.startsWith(s.path));
    const label = guida ? 'Guida' : s.title;
    const home = s.path === '/';
    return `<a class="tab ${home ? 'tab--home' : ''} ${s.disabled ? 'is-disabled' : ''} ${nuovo.tabHas(guida ? '/game' : s.path) ? 'has-new' : ''}" href="#${guida ? '/game' : s.path}" ${active ? 'aria-current="page"' : ''} ${s.disabled ? 'aria-disabled="true"' : ''}>
      <svg aria-hidden="true"><use href="#n-${s.id}"/></svg><span>${esc(label)}</span></a>`;
  });
  if (!forRail) {
    // Telefono: cinque voci fisse (dal 25/11). «Game» raccoglie le sezioni del gioco (pagina a tasselli), «Progressi» sta in mezzo:
    // è dove si compila quello che si è fatto, con il gioco aperto davanti; «Social» è La banda con gli Scatti
    const four = [['/', 'home', 'Gioca', activePath === '/'], ['/game', 'meccaniche', 'Guida', game.isGamePath(activePath) && !progressi.isProgressPath(activePath, true)],
      ['/progressi', 'progressi', 'Progressi', progressi.isProgressPath(activePath, true)],
      ['/banda', 'banda', 'Banda', activePath.startsWith('/banda') || activePath.startsWith('/scatti')], ['/news', 'news', 'Novità', activePath.startsWith('/news')]];
    return four.map(([path, icon, label, on]) => `<a class="tab tab--four ${path === '/' ? 'tab--home' : ''} ${nuovo.tabHas(path) ? 'has-new' : ''}" href="#${path}" ${on ? 'aria-current="page"' : ''}><span class="tab__pill"><svg aria-hidden="true"><use href="#n-${icon}"/></svg></span><span>${label}</span></a>`).join('');
  }
  return tabs.join('');
}

function renderAltro() {
  const SEC = SECTIONS.filter((s) => s.id !== 'collezionabili');
  const left = `<header class="chapter-head"><h1>Altro</h1></header>
    <ol class="toc">${SEC.map((s, i) => `<li><a class="toc__row ${s.disabled ? 'is-disabled' : ''}" href="#${s.path}"><span class="toc__num">${String(i + 1).padStart(2, '0')}</span><span class="toc__title">${esc(s.title)}${s.disabled ? ' <span class="soon">v2</span>' : ''}</span><span class="toc__end"><svg aria-hidden="true"><use href="#i-arrow"/></svg></span></a></li>`).join('')}
    <li><a class="toc__row" href="#/impostazioni"><span class="toc__num">${String(SEC.length + 1).padStart(2, '0')}</span><span class="toc__title">Impostazioni</span><span class="toc__end"><svg aria-hidden="true"><use href="#i-arrow"/></svg></span></a></li>
    <li><a class="toc__row" href="#/ricerca"><span class="toc__num">${String(SEC.length + 2).padStart(2, '0')}</span><span class="toc__title">Ricerca</span><span class="toc__end"><svg aria-hidden="true"><use href="#i-arrow"/></svg></span></a></li>
    <li><a class="toc__row" href="#/trucchi"><span class="toc__num">${String(SEC.length + 3).padStart(2, '0')}</span><span class="toc__title">Trucchi</span><span class="toc__end"><svg aria-hidden="true"><use href="#i-arrow"/></svg></span></a></li></ol>`;
  return { left, right: '', show: 'left', accent: 'magenta', title: 'Altro' };
}

/** In cima alla Banda, gli avvisi che il pallino annunciava */
const conAvvisi = (out) => ({ ...out, left: avvisi.bannerHtml(true) + (out.left || '') });
const views = {
  '/': sessione.render,
  '/missioni/:id?': missioni.render,
  '/meccaniche/:id?': (p, q) => meccaniche.render(p, q),
  '/trucchi': () => meccaniche.renderTrucchi(),
  '/comandi': (p, q) => comandi.render(p, q),
  '/dritte': (p, q) => dritte.render(p, q),
  '/foto/:id?': (p, q) => foto.render(p, q),
  '/game': () => game.render(),
  '/banda': (p, q = {}) => { if ('soffiate' in q) setTimeout(() => document.getElementById('soffiate')?.scrollIntoView({ block: 'start' }), 400); return conAvvisi(banda.render()); },
  '/scatti': () => { setTimeout(() => document.getElementById('scatti')?.scrollIntoView({ block: 'start' }), 120); return conAvvisi(banda.render()); },
  '/mappa/:id?/:poi?': atlante.render,
  '/veicoli/:id?': veicoli.render,
  '/armi/:id?': armi.render,
  '/news/:id?': novita.render,
  '/mondo/:id?': (p, q) => editoriale.renderMondo(p, q),
  '/trofei': (p, q) => trofei.render(p, q),
  '/sfide/:id?': (p) => sfide.render(p),
  '/progressi/:id?/:cat?': (p, q) => progressi.render(p, q),
  '/collezionabili': collezionabili.render,
  '/personaggi/:id?': (p, q) => editoriale.renderPersonaggi(p, q),
  '/cultura/:id?': (p, q) => editoriale.renderCultura(p, q),
  '/diario': diario.render,
  '/impostazioni': impostazioni.render,
  '/ricerca': ricerca.render,
  '/altro': renderAltro,
  '/benvenuto': benvenuto.render,
};
for (const [pattern, fn] of Object.entries(views)) router.register(pattern, fn);

/** Sui telefoni, dentro una sezione di gioco: al posto di «GTA VI» c'è «‹ Game», che riporta sempre ai tasselli */
function gameBack(path) {
  const mh = $('masthead'); let b = mh.querySelector('.mh-back');
  const prog = progressi.isProgressPath(path, true) && path !== '/progressi';
  const show = !isOpen() && (prog || (path !== '/game' && game.isGamePath(path)));
  if (show && !b) { b = document.createElement('a'); b.className = 'mh-back'; mh.prepend(b); }
  if (b && show) { b.href = prog ? '#/progressi' : '#/game'; b.innerHTML = `<svg aria-hidden="true"><use href="#i-back"/></svg><span>${prog ? 'Progressi' : 'Guida'}</span>`; }
  if (b) b.hidden = !show;
  mh.classList.toggle('has-back', show);
}
/** La striscia «Ora stai giocando» è stata tolta (Mike, 19/11): la missione in corso sta in Home. */
function followBar() { const bar = $('follow-bar'); bar.hidden = true; bar.innerHTML = ''; }

const REDIRECT = { '/atlante': '/mappa', '/novita': '/news', '/prima-ora': '/news', '/online': '/' };
let lastMatch = null, dossierPath = null, lastLeftHtml = '';
/* Posizione di ogni voce nella cronologia: serve a chiudere TUTTO il fascicolo con un tocco fuori,
   anche dopo aver navigato dentro (si torna all'indice da cui l'avevi aperto, non alla scheda prima). */
let curPos = 0, dossierStart = 0;
/* Scorrimento di ogni pagina della cronologia (Lollo, 10/12: su iPhone tornando indietro a volte si ripartiva dall'inizio).
   Lasciando una pagina se ne ricorda la posizione; tornandoci con «indietro» la si rimette dov'era. */
const scrollMem = new Map(); let restoreTo = null;
function trackPos() {
  const m = $('main'); if (m && !document.body.classList.contains('has-dossier')) scrollMem.set(curPos, m.scrollTop);
  if (history.state && typeof history.state.pos === 'number') { curPos = history.state.pos; restoreTo = scrollMem.has(curPos) ? scrollMem.get(curPos) : null; }
  else { curPos += 1; restoreTo = null; history.replaceState({ ...(history.state || {}), pos: curPos }, '', location.href); }
}
/** Safari a volte ignora lo scorrimento messo subito dopo aver cambiato la pagina: lo si rimette anche al fotogramma dopo e quando le foto hanno preso il loro spazio */
function holdScroll(el, y) { el.scrollTop = y; requestAnimationFrame(() => { if (Math.abs(el.scrollTop - y) > 2) el.scrollTop = y; }); setTimeout(() => { if (Math.abs(el.scrollTop - y) > 2 && el.scrollHeight - el.clientHeight >= y) el.scrollTop = y; }, 250); }
function closeAllDossier() { const n = curPos - dossierStart + 1; if (n >= 1) history.go(-n); else history.back(); }
const sectionOfPath = (p) => SECTIONS.find((s) => p === s.path || (s.path !== '/' && p.startsWith(s.path)));

/* ---------- Fascicolo: la scheda scivola da destra sopra l'indice, che resta dov'è ---------- */
function openDossier(html, { replace = false, keepScroll = replace, soft = false } = {}) {
  let d = $('dossier');
  if (!d) {
    d = document.createElement('aside'); d.id = 'dossier'; d.className = 'dossier';
    d.innerHTML = `<div class="dossier__backdrop"></div><div class="dossier__panel" role="dialog" aria-modal="true"><div class="dossier__inner page__inner"></div></div>`;
    d.querySelector('.dossier__backdrop').addEventListener('click', closeAllDossier);
    $('app').append(d);
  }
  const inner = d.querySelector('.dossier__inner');
  const keep = replace && keepScroll ? d.querySelector('.dossier__panel').scrollTop : 0;   // scheda nuova (per esempio «Inizia la prossima»): si riparte dall'inizio
  if (soft && inner.firstChild) morph(inner, html); else { inner.innerHTML = html; remember(inner); }   // ridisegno della stessa scheda: niente lampi
  const panel = d.querySelector('.dossier__panel'); panel.scrollTop = keep;
  if (!replace) { dossierStart = curPos; d.classList.remove('is-closing'); void d.offsetWidth; d.classList.add('is-open'); }
  document.body.classList.add('has-dossier'); kickImages();
}
function closeDossier() {
  const d = $('dossier'); if (!d) return;
  d.classList.add('is-closing'); d.classList.remove('is-open'); document.body.classList.remove('has-dossier');
  setTimeout(() => { if (!d.classList.contains('is-open')) d.remove(); }, 280);
}

function render(match, { dir, refresh } = {}) {
  if (!match) {
    const raw = location.hash.replace(/^#/, '');
    const hit = Object.keys(REDIRECT).find((k) => raw === k || raw.startsWith(k + '/') || raw.startsWith(k + '?'));
    router.go(hit ? raw.replace(hit, REDIRECT[hit]) : '/', { replace: true }); return;
  }
  // Primo avvio (amici): una volta sola la pagina di benvenuto
  if (match.path === '/' && !progress.settings().welcomeSeen) { router.go('/benvenuto', { replace: true }); return; }
  // Il pallino porta alla Banda: lì si vedono gli avvisi (prima si cancellavano senza mostrarli, Mike 28/11) e diventano «visti»;
  // restano sulla pagina finché non vai altrove o li chiudi
  if (match.path === '/banda' || match.path === '/scatti') avvisi.seen(); else avvisi.forget();
  nuovo.visit(match.path);
  if (match.path === '/collezionabili') { router.go((match.query?.apri && progressi.routeForItem(match.query.apri)) || progressi.routeForCategory(match.query?.cat), { replace: true }); return; }
  if (!refresh) { trackPos(); closeSheet(); }
  currentRender = () => render(router.parse() || match, { refresh: true });
  const out = match.route.handler(match.params, match.query);
  const spread = $('main');
  const left = $('page-left'), right = $('page-right');
  document.documentElement.dataset.accent = out.accent || 'magenta';
  document.title = `${out.title ? out.title + ' — ' : ''}Leonida`;
  const sec = sectionOfPath(match.path);
  const detail = out.show === 'right';
  const prevSec = lastMatch ? sectionOfPath(lastMatch.path) : null;
  const indexBeneath = !!left.innerHTML.trim() && prevSec && sec && prevSec.id === sec.id && sec.path !== '/';

  // Scheda aperta come fascicolo sopra l'indice della stessa sezione
  if (detail && (dossierPath || indexBeneath) && !refresh) {
    openDossier(`<div class="page__inner">${out.right || ''}</div>`, { replace: !!dossierPath, keepScroll: dossierPath === match.path });
    dossierPath = match.path; lastMatch = match; followBar(); return;
  }
  if (detail && refresh && dossierPath) { openDossier(`<div class="page__inner">${out.right || ''}</div>`, { replace: true, soft: true }); followBar(); return; }

  // Si torna all'indice da un fascicolo: lo chiudo e l'indice resta fermo dov'era (ridisegnato per i progressi)
  const closing = !detail && dossierPath;
  if (closing) { closeDossier(); dossierPath = null; }
  const samePage = lastMatch && lastMatch.path === match.path && !detail;
  const keepScroll = (refresh || closing || (samePage && !out.fromTop)) ? spread.scrollTop : (!refresh && restoreTo !== null ? restoreTo : null);

  const isOpener = (h) => !h || /class="opener"/.test(h);
  $('page-top').innerHTML = !detail && out.top ? `<div class="page__inner">${out.top}</div>` : '';
  // Se l'indice sotto non è cambiato (chiusura di una scheda senza modifiche) non lo ridisegno: niente lampo delle foto
  const newLeft = !detail ? `<div class="page__inner">${out.left || ''}</div>` : '';
  const leftChanged = newLeft !== lastLeftHtml || !left.innerHTML;
  // Ridisegno della stessa pagina (una spunta, un contatore): si cambia solo ciò che è diverso, così le foto non lampeggiano.
  // La mappa no: monta i suoi pezzi a mano dopo ogni disegno.
  const soft = (refresh || closing) && lastMatch && (lastMatch.path === match.path || closing) && !match.path.startsWith('/mappa');   // chiudendo una scheda l'indice sotto si aggiorna senza ricostruirlo
  const put = (el, html) => { if (soft && el.firstChild && html) morph(el, html); else { el.innerHTML = html; remember(el); } };
  if (leftChanged) { put(left, newLeft); lastLeftHtml = newLeft; }
  put(right, detail ? `<div class="page__inner">${out.right || ''}</div>` : (isOpener(out.right) ? '' : `<div class="page__inner">${out.right}</div>`));
  spread.dataset.show = out.show || 'left';
  if (keepScroll !== null) holdScroll(spread, keepScroll); else spread.scrollTop = 0;

  const key = match.path;
  if (key !== lastKey && !closing) {
    const target = $('sheet-page');
    target.classList.remove('turn-in', 'turn-back'); void target.offsetWidth;
    target.classList.add(dir === 'back' ? 'turn-back' : 'turn-in');
  }
  lastKey = key; lastMatch = match;

  if (match.path.startsWith('/mappa') && !detail && (leftChanged || /[?&]punto=/.test(location.hash))) atlante.afterRender($('app'), { remount: leftChanged });
  { // la barra in basso mantiene lo scorrimento e porta in vista la sezione attiva
    const prevX = $('tabbar').querySelector('[data-tabtrack]')?.scrollLeft || 0;
    $('tabbar').innerHTML = navHtml(match.path, false);
    gameBack(match.path);
    const tr = $('tabbar').querySelector('[data-tabtrack]');
    if (tr) { tr.scrollLeft = prevX; const a = tr.querySelector('[aria-current="page"]'); if (a && (a.offsetLeft < tr.scrollLeft || a.offsetLeft + a.offsetWidth > tr.scrollLeft + tr.clientWidth)) tr.scrollTo({ left: a.offsetLeft - (tr.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); }
  }
  $('rail').innerHTML = `${navHtml(match.path, true)}<span class="rail__spacer"></span>`;
  followBar(); kickImages();
}

/* Safari su iPhone a volte non carica le immagini «lazy» dentro riquadri che scorrono (pagina, fascicolo, strisce orizzontali):
   quando entrano nello schermo (con un margine) le carichiamo noi. */
let kickT = null;
/** Nitidezza garantita (Mike, 29/11: «mai sgranate»). Le miniature servono a non riempire la memoria dell'iPhone, ma se su questo
 *  schermo (densità ×3 iPhone, ×2 Mac, Duo aperto…) la miniatura è più piccola del riquadro in cui si vede, si passa da soli alla
 *  foto originale (la prima della catena data-fallback che non è una miniatura). Fuori la mappa, che ha regole sue. */
const LADDER = [['mini', 160], ['mini-m', 480], ['mini-l', 1138]];   // mini-l: lato corto 640
function sharpen(im) {
  const src = im.currentSrc || im.src || '';
  const m = /^(.*\/assets\/img\/)(mini(?:-[mla])?)\/(.+)$/.exec(src);
  if (!m || !im.naturalWidth || im.closest('.mapboard')) return;
  const r = im.getBoundingClientRect(); if (!r.width || !r.height) return;
  const fit = getComputedStyle(im).objectFit, sx = r.width / im.naturalWidth, sy = r.height / im.naturalHeight;
  const need = (fit === 'contain' || fit === 'scale-down' ? Math.min(sx, sy) : Math.max(sx, sy)) * (devicePixelRatio || 1);
  if (need <= 1.1) return;   // la miniatura basta: nitida
  // un gradino alla volta: la miniatura più piccola che basta (se manca, il 404 passa alla catena data-fallback = originale)
  // si sale di un gradino; al caricamento si ricontrolla, e se non basta ancora si sale di nuovo
  const cur = LADDER.findIndex(([f]) => f === m[2]), want = Math.max(im.naturalWidth, im.naturalHeight) * need;
  const step = cur >= 0 && LADDER.slice(cur + 1).find(([f, side], k, all) => f === 'mini-l' || side >= want * 0.95);
  if (step) { im.src = `${m[1]}${step[0]}/${m[3].replace(/\.png$/, '.jpg')}`; return; }
  // nessuna miniatura basta: la foto originale (la prima della catena che non è una miniatura)
  const chain = (im.dataset.fallback || '').split('|').filter(Boolean);
  const i = chain.findIndex((u) => !/\/assets\/img\/mini(-[mla])?\//.test(u)); if (i < 0) return;
  im.dataset.fallback = chain.slice(i + 1).join('|'); if (!im.dataset.fallback) delete im.dataset.fallback;
  im.src = chain[i];
}
function kickImages() {
  clearTimeout(kickT); kickT = setTimeout(() => {
    for (const im of document.querySelectorAll('img:not(.is-loaded)')) if (im.complete && im.naturalWidth) { im.classList.add('is-loaded'); sharpen(im); }
    const H = innerHeight, W = innerWidth;
    for (const im of document.querySelectorAll('img[loading="lazy"]')) {
      // la mappa intera sta tutta «sullo schermo» rimpicciolita: forzarle faceva partire centinaia di foto insieme (29/11)
      if ((im.complete && im.naturalWidth) || im.closest('.mapboard')) continue;
      const r = im.getBoundingClientRect(); if (!r.width && !r.height) continue;
      if (r.bottom > -600 && r.top < H + 600 && r.right > -W && r.left < W * 2) { im.loading = 'eager'; }
    }
  }, 150);
}

function bindGlobal() {
  const root = $('app');
  const ver = document.createElement('span'); ver.className = 'masthead__ver'; ver.textContent = window.__LEONIDA_VERSION__; document.querySelector('.masthead__tools').prepend(ver);
  profilo.mountWho();
  // Immagini mancanti: spariscono senza icona rotta
  // (se ha un'alternativa online in data-fallback, prima prova quella)
  // Le foto compaiono solo quando sono arrivate per intero (Safari altrimenti ne lascia disegnata solo una parte)
  document.addEventListener('load', (e) => { if (e.target?.tagName === 'IMG') { e.target.classList.add('is-loaded'); sharpen(e.target); } }, true);
  // Il Duo che si apre, la finestra del Mac che si allarga: le foto già caricate si ricontrollano
  let sharpT = null; addEventListener('resize', () => { clearTimeout(sharpT); sharpT = setTimeout(() => document.querySelectorAll('img.is-loaded').forEach(sharpen), 300); });
  document.addEventListener('error', (e) => {
    const im = e.target; if (im?.tagName !== 'IMG') return;
    // data-fallback può avere più indirizzi separati da «|»: si provano in ordine (miniatura → foto locale → copia online)
    if (im.dataset.fallback) { const [next, ...rest] = im.dataset.fallback.split('|'); if (rest.length) im.dataset.fallback = rest.join('|'); else delete im.dataset.fallback; if (next) { im.src = next; return; } }
    if (im.dataset.pinicon) { im.insertAdjacentHTML('afterend', `<svg aria-hidden="true"><use href="#i-${im.dataset.pinicon}"/></svg>`); im.remove(); return; }
    if (im.dataset.mono && !im.classList.contains('pop__img')) { const m = document.createElement('span'); m.className = 'monogram'; m.style.setProperty('--h', im.dataset.hue || '340'); m.textContent = im.dataset.mono; im.replaceWith(m); return; }
    im.closest('figure, .placecard__img, .nearcard__img, .lmk__photo')?.classList.add('is-empty'); im.remove();
  }, true);
  spoiler.bind(root);
  spoiler.mountInk();
  const rerender = () => currentRender?.();
  sessione.bind(root);
  missioni.bind(root, rerender);
  atlante.bind(root, rerender);
  collezionabili.bind(root, rerender);
  diario.bind(root, rerender);
  impostazioni.bind(root, rerender, { applyTheme, checkUpdate });
  ricerca.bind(root);
  edizione.bind(root, rerender);
  veicoli.bind(root, rerender);
  trofei.bind(root, rerender);
  sfide.bind(root, rerender);
  progressi.bind(root, rerender);
  armi.bind(root, rerender);
  meccaniche.bind(root, rerender);
  comandi.bind(root);
  dritte.bind(root);
  foto.bind(root);
  soffiate.bind();
  nuovo.bind(root, rerender);
  benvenuto.bind(root);
  playlistView.bind(root, rerender);
  radioDeck.bind(root);
  banda.bind(root, rerender);
  criminale.bind(root, rerender);
  avvisi.bind(root, rerender);
  promemoria.bind(root, rerender);
  scatti.bind(root);
  profilo.bind(root, rerender, { after: () => { if (router.parse()?.path === '/benvenuto') benvenuto.done(); } });
  let qt = null;
  root.addEventListener('input', (e) => { const q = e.target.closest('[data-char-q]'); if (!q) return; clearTimeout(qt); qt = setTimeout(() => { const v = q.value.trim(); const pos = q.selectionStart; history.replaceState(history.state, '', v ? `#/personaggi?q=${encodeURIComponent(v)}` : '#/personaggi'); rerender(); const n = document.querySelector('[data-char-q]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch {} } }, 250); });
  let mq = null;
  root.addEventListener('input', (e) => { const q = e.target.closest('[data-mondo-q]'); if (!q) return; clearTimeout(mq); mq = setTimeout(() => { const v = q.value.trim(); const pos = q.selectionStart; history.replaceState(history.state, '', v ? `#/mondo?q=${encodeURIComponent(v)}` : '#/mondo'); rerender(); const n = document.querySelector('[data-mondo-q]'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch {} } }, 250); });
  root.addEventListener('click', (e) => {
    const d = e.target.closest('[data-discover]'); if (d) { progress.toggleDiscovered(d.dataset.discover); rerender(); return; }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'search') { router.go('/ricerca'); }
    if (a.dataset.action === 'note') {
      const m = router.currentRoute();
      const ctx = { onSaved: rerender };
      if (a.dataset.missionCtx) ctx.missionId = a.dataset.missionCtx;
      else if (m?.path.startsWith('/missioni/') && m.params.id) ctx.missionId = m.params.id;
      if (m?.path.startsWith('/mappa/') && m.params.id) ctx.districtId = m.params.id;
      diario.openNoteSheet(ctx);
    }
  });
  // Swipe verso destra, da qualsiasi punto della pagina = indietro (tutta l'app).
  // Si ignora se il dito parte da un elemento che scorre in orizzontale (gallerie, filtri, mappa).
  // Se la guida è stata aperta direttamente su una sezione non c'è una «pagina prima»: sul telefono si torna ai tasselli di Game
  let navCount = 0; addEventListener('hashchange', () => { navCount++; });
  let sx = null, sy = null, st = 0, sOk = false;
  const scrollsX = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true; } return false; };
  addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); sOk = !scrollsX(e.target) && !e.target.closest('input,textarea,select,.map-full,.map-frame,.mapboard,.wheel'); }, { passive: true });
  addEventListener('touchend', (e) => {
    if (sx === null) return; const t = e.changedTouches[0]; const dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
    if (sOk && dx > 80 && dy < 60 && dx > dy * 2 && Date.now() - st < 800) {
      const sheet = document.querySelector('.sheet-backdrop');
      if (sheet) { sheet.click(); }
      else if (!isOpen()) { /* sui telefoni le pagine non tornano indietro con lo scorrimento (Mike, 19/11): c'è «‹ Game» in alto */ }
      else { const back = document.querySelector('#dossier .back-link') || document.querySelector('.back-link'); if (back) { location.hash = back.getAttribute('href'); } else if (location.hash && location.hash !== '#/' && location.hash !== '') { if (navCount > 0) history.back(); else location.hash = !isOpen() && game.isGamePath(location.hash.slice(1).split('?')[0]) && location.hash !== '#/game' ? '#/game' : '#/'; } }
    }
    sx = null;
  }, { passive: true });
  // Cambio di postura (apri/chiudi il Duo): ridisegna conservando pagina e scroll
  let wasOpen = isOpen();
  addEventListener('resize', () => { const now = isOpen(); if (now !== wasOpen) { wasOpen = now; rerender(); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && dossierPath && !document.querySelector('.sheet')) closeAllDossier(); });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);
  progress.subscribe(followBar);
  document.addEventListener('leonida:rerender', rerender);
  document.addEventListener('scroll', kickImages, { capture: true, passive: true });
  addEventListener('resize', kickImages);
  // Tocco di sessione
  progress.touchSession();
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') progress.touchSession(); });
}

/* ---------- Service worker e aggiornamenti ---------- */
let swReg = null;
async function registerSW() {
  // Le anteprime (docs/anteprima/<nome>/) non installano il service worker: devono mostrare sempre i file appena pubblicati
  if (!('serviceWorker' in navigator) || location.pathname.includes('/anteprima/')) return;
  try {
    swReg = await navigator.serviceWorker.register('sw.js');
    // L'avviso «Aggiornamento disponibile» (Mike, 28/11: deve uscire a OGNI apertura se c'è una versione nuova, non «ogni tanto»):
    // si mostra quando la versione nuova ha finito di scaricarsi e anche ogni volta che riapri l'app e ce n'è una già pronta in attesa.
    let told = 0;
    const offer = (w) => { if (!w || !navigator.serviceWorker.controller || Date.now() - told < 20000) return; told = Date.now();
      toast('Aggiornamento disponibile', { action: 'Ricarica', onAction: () => { w.postMessage({ type: 'SKIP_WAITING' }); }, ms: 30000 }); };
    swReg.addEventListener('updatefound', () => {
      const nw = swReg.installing;
      nw?.addEventListener('statechange', () => { if (nw.state === 'installed') offer(nw); });
    });
    if (swReg.waiting) offer(swReg.waiting);
    // Safari controlla da solo solo ogni tanto: lo chiediamo noi all'apertura e ogni volta che torni sull'app
    const look = () => { swReg.update().catch(() => {}); if (swReg.waiting) offer(swReg.waiting); };
    look();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(); });
    // Si ricarica solo quando una versione nuova prende il posto di quella vecchia, non alla prima installazione
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) location.reload(); });
  } catch (e) { console.warn('[sw] registrazione fallita', e); }
}
async function checkUpdate() {
  try { await swReg?.update(); toast('Controllo fatto: se c’è una versione nuova compare un avviso.'); }
  catch { toast('Non riesco a controllare ora'); }
}

/* ---------- Avvio ---------- */
(async function main() {
  await progress.init();
  applyTheme();
  cloud.start({ applied: () => { progressi.migrate(); veicoli.migrate(); applyTheme(); currentRender?.(); } });
  startPosture();
  try {
    await loadAll();
  } catch (e) {
    $('page-left').innerHTML = `<div class="page__inner"><div class="empty"><h2>Dati non disponibili</h2><p>${esc(e.message)}</p><p class="small">Se sei offline, riapri l’app quando torni in rete: la prossima volta i dati resteranno salvati.</p></div></div>`;
    return;
  }
  if (prova.PROVA) { await progress.importState(prova.state(progress.get())); document.documentElement.dataset.prova = '1'; }   // ?prova: giocatore finto, niente di vero viene toccato
  progressi.migrate(); veicoli.migrate(); nuovo.init();
  soffiate.registerRows(progressi.rowsIndex());
  document.addEventListener('leonida:migra', () => { progressi.migrate(); veicoli.migrate(); });   // dopo aver ripristinato una copia vecchia
  buildIndex();
  bindGlobal();
  router.start(render);
  registerSW();
  avvisi.check(() => { if (['/', '/banda', '/scatti'].includes(router.parse()?.path || '/')) currentRender?.(); });   // novità dalla banda dall'ultima volta
})();

/* Legenda delle etichette: toccando un'etichetta (fuori dai link) si spiega cosa significa */
const LEGEND = [
  ['chip--verificato', 'Ufficiale', 'Viene da Rockstar: trailer, sito, Extended Look o dichiarazioni dirette degli sviluppatori. Dopo il 19, anche quello che hai confermato tu giocando.'],
  ['chip--src-stampa', 'Stampa', 'Riportato da giornali e siti di videogiochi che hanno visto o provato il gioco.'],
  ['chip--src-community', 'Community', 'Ricostruito dai giocatori analizzando trailer e immagini: di solito affidabile, ma non confermato.'],
  ['chip--src-rumor', 'Rumor', 'Voce che circola senza prove solide. Può rivelarsi vera o no.'],
  ['chip--src-leak', 'Leak', 'Materiale trapelato prima del tempo: spesso vero, ma può essere vecchio o cambiato nella versione finale.'],
  ['chip--da-verificare', 'Da verificare', 'Informazione ancora da controllare nel gioco.'],
  ['chip--segnaposto', 'Segnaposto', 'Spazio pronto: si riempie con quello che scopri giocando.'],
];
document.addEventListener('click', (e) => {
  const c = e.target.closest('.chip');
  if (!c || c.closest('a, button, .legend')) return;
  if (!LEGEND.some(([k]) => c.classList.contains(k))) return;
  import('./ui/sheet.js').then(({ showSheet }) => showSheet({ title: 'Cosa vogliono dire le etichette', body: `<div class="legend">${LEGEND.map(([k, l, d]) => `<div class="legend__row${c.classList.contains(k) ? ' is-on' : ''}"><span class="chip ${k}">${l}</span><p class="small">${d}</p></div>`).join('')}</div>` }));
});
