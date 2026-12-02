/**
 * Benvenuto: si vede una volta sola, al primo avvio (gli amici a cui Mike passa la guida).
 * Si riapre da Impostazioni › Come funziona.
 */
import * as progress from '../store/progress.js';
import { esc } from '../ui/dom.js';
import * as cloud from '../store/cloud.js';
import { panelHtml } from './profilo.js';
import * as edizione from '../edizione.js';

const SHARE_ICON = `<svg class="welcome__share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

export function isInstalled() {
  return window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
}

export function render() {
  const s = progress.settings();
  const installed = isInstalled();
  const sw = (key, label, desc) => `<div class="switch-row"><div><div>${esc(label)}</div>${desc ? `<p>${esc(desc)}</p>` : ''}</div>
    <button class="switch" role="switch" aria-checked="${!!s[key]}" data-switch="${key}" aria-label="${esc(label)}"></button></div>`;
  const can = [
    ['🎯', 'Missioni', 'Cosa fare, passo passo. E cosa non perderti prima che il capitolo si chiuda.', 330],
    ['📊', 'Progressi', 'Il menu del gioco, uguale: armi, veicoli, bande, rapine. Copi i numeri e punti al 100%.', 265],
    ['😈', 'Profilo criminale', 'Che tipo sei con Jason, che tipo con Lucia. E quante ore ci hai buttato.', 10],
    ['🤝', 'Banda', 'Classifica, confronto con gli amici e avvisi quando qualcuno si muove.', 175],
    ['📸', 'Scatti', 'Carica le tue foto migliori. Se è spoiler, resta sfocata.', 40],
    ['🏆', 'Trofei e Guida', 'Platino, mappa, trucchi e tutti i comandi: a portata di pollice.', 210],
  ];
  const left = `<header class="chapter-head"><h1>Benvenuto a Leonida</h1>
      <p class="lede">Tu giochi, lei tiene i conti. Senza rovinarti la storia.</p></header>
    <ul class="wcan">${can.map(([e, t, d, h]) => `<li class="wcan__i" style="--h:${h}"><span class="wcan__e" aria-hidden="true">${e}</span><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ul>
    <ol class="welcome">
      <li class="card welcome__step">
        <span class="welcome__num">1</span>
        <div><h2>${installed ? 'È installata' : 'Mettila sulla schermata Home'}</h2>
        ${installed ? '<p>La apri dalla sua icona e funziona anche senza rete.</p>'
          : `<p>Da Safari tocca ${SHARE_ICON} <b>Condividi</b> e scegli <b>«Aggiungi alla schermata Home»</b>. Poi aprila sempre dall'icona.</p>`}</div>
      </li>
      <li class="card welcome__step" id="edizione">
        <span class="welcome__num">2</span>
        <div><h2>Che edizione hai?</h2>
        <p>La guida ti mostra solo quello che c'è nel tuo gioco. Puoi cambiarla quando vuoi da Impostazioni.</p>
        ${edizione.picker()}</div>
      </li>
      <li class="card welcome__step">
        <span class="welcome__num">3</span>
        <div><h2>Niente spoiler</h2>
        <p>Vedi solo fin dove sei arrivato: ogni missione si scopre quando tocchi <b>«Inizia»</b>. Mai visto nemmeno i trailer? Accendi la modalità vergine.</p>
        ${sw('virginMode', 'Modalità vergine', 'Nasconde anche i personaggi che non hai ancora incontrato.')}</div>
      </li>
      <li class="card welcome__step" id="profilo">
        <span class="welcome__num">4</span>
        <div><h2>${cloud.account() ? 'Il tuo profilo' : 'Entra con la tua email'}</h2>
        ${panelHtml({ compact: true })}</div>
      </li>
    </ol>
    ${cloud.account() ? '<button class="btn btn--accent btn--block" type="button" data-welcome-done>Entra nella guida</button>'
      : '<button class="btn btn--ghost btn--block" type="button" data-welcome-done>Continua senza profilo</button><p class="small muted" style="text-align:center;margin-top:4px">Senza profilo niente banda, e i progressi restano solo su questo telefono. Puoi entrare dopo da Impostazioni.</p>'}`;
  return { left, right: '', show: 'left', accent: 'magenta', title: 'Benvenuto' };
}

export function done() {
  progress.setSetting('welcomeSeen', true);
  location.hash = '/';
}

export function bind(root) {
  root.addEventListener('click', (e) => { if (e.target.closest('[data-welcome-done]')) done(); });
}
