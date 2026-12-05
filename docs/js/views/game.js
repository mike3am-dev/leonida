/**
 * «Game»: sugli iPhone la barra in basso ha quattro voci fisse (Home, Game, Social, News).
 * Game apre questa pagina: un tassello grande per ogni sezione del gioco, con un numero vivo.
 * Dentro ogni sezione, in alto a sinistra, il pulsante «‹ Game» riporta qui (app.js, `gameBack`). Sul Duo aperto resta la fila a sinistra.
 * (Proposta di Lollo, 19/11; in anteprima dalla 1.1.)
 */
import { armiFound } from './punteggio.js';
import { vehicleCounts } from './veicoli.js';
import { counts as sfideCounts } from './sfide.js';
import { db } from '../data.js';
import * as progress from '../store/progress.js';
import { esc } from '../ui/dom.js';
import { SECTIONS, stats, vis, isMet, sectionHead } from './shared.js';
import * as nuovo from '../nuovo.js';
import * as soffiate from './soffiate.js';

/** Le sezioni che stanno dentro «Game» (tutto tranne Home, La banda e News) */
/** Missioni, Veicoli e Armi sui telefoni stanno in Progressi, come nel gioco (25/11) */
export const GAME_IDS = ['meccaniche', 'mappa', 'personaggi', 'radio', 'mondo', 'diario'];
export const isGamePath = (p) => p === '/game' || p === '/trucchi' || p === '/comandi' || p === '/altro' || SECTIONS.some((s) => GAME_IDS.includes(s.id) && (p === s.path || p.startsWith(s.path + '/')));
function numbers() {
  const st = progress.get(), s = stats();
  const chars = vis(db.characters || []);
  return {
    missioni: `${s.missions.done} / ${s.missions.total} fatte`,
    meccaniche: `${vis(db.meccaniche || []).filter((m) => m.id !== 'mec-trucchi').length} schede`,   // i Trucchi hanno la loro pagina: stesso conto della pagina Come si gioca
    mappa: `${vis(db.districts || []).filter((d) => d.id !== 'dis-da-collocare').length} regioni`,
    personaggi: `${chars.filter(isMet).length} / ${chars.length} incontrati`,
    armi: (() => { const f = armiFound(st); return `${f.reduce((a, x) => a + x.n, 0)} / ${f.reduce((a, x) => a + x.total, 0)} scoperte`; })(),
    garage: (() => { const c = vehicleCounts(); return `${c.found} / ${c.total} scoperti`; })(),
    collezionabili: `${s.collectibles.done} / ${s.collectibles.total} trovati`,
    trofei: `${vis(db.trophies || []).filter((t) => st.trophies?.[t.id]).length} / ${vis(db.trophies || []).length}`,
    sfide: (() => { const c = sfideCounts(); return `${c.done} / ${c.total} fatte`; })(),
    radio: `${vis(db.radio || []).length} stazioni`,
    mondo: `${vis(db.brands || []).length} voci`,
    diario: soffiate.all().length ? `${soffiate.all().length} dalla banda` : 'Quello che la banda ha scoperto',
  };
}

export function render() {
  const n = numbers();
  const secs = GAME_IDS.map((id) => SECTIONS.find((s) => s.id === id)).filter(Boolean);
  const tile = (s) => `<a class="gtile" href="#${s.path}" style="--h:${s.hue}">
      <span class="gtile__icon" aria-hidden="true"><svg><use href="#n-${s.id}"/></svg></span>
      <span class="gtile__text"><span class="gtile__name">${esc(s.title)}${nuovo.tabHas(s.path) ? nuovo.badge(nuovo.unseen().find((n) => (n.tabs || []).includes(s.path))?.id) : ''}</span><span class="gtile__num">${esc(n[s.id] || s.tagline || '')}</span></span></a>`;
  const left = `${sectionHead({ id: 'meccaniche', title: 'Guida', tagline: 'Quello che il gioco non ti spiega', hue: 172, bg: 'oceandrive.jpg' }, `${secs.length} sezioni`)}
    <div class="ggrid">${secs.map(tile).join('')}</div>
    <div class="glinks"><a class="btn btn--ghost" href="#/trucchi">Trucchi</a><a class="btn btn--ghost" href="#/ricerca"><svg aria-hidden="true"><use href="#i-search"/></svg>Cerca nella guida</a></div>`;
  return { left, right: '', show: 'left', accent: 'teal', title: 'Guida' };
}
