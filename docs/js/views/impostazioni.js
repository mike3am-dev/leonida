import { db } from '../data.js';
import * as progress from '../store/progress.js';
import { esc, toast } from '../ui/dom.js';
import { showSheet, closeSheet } from '../ui/sheet.js';
import { currentAct } from '../spoiler.js';
import { opener } from './shared.js';
import * as cloud from '../store/cloud.js';
import { panelHtml } from './profilo.js';
import * as edizione from '../edizione.js';

const section = { id: 'impostazioni', num: 12, title: 'Impostazioni', accent: 'teal' };

export function render(params, query = {}) {
  if (query.ed !== undefined) setTimeout(() => document.getElementById('edizione')?.scrollIntoView({ block: 'start' }), 80);
  const s = progress.settings();
  const sw = (key, label, desc) => `<div class="switch-row"><div><div>${esc(label)}</div>${desc ? `<p>${esc(desc)}</p>` : ''}</div>
    <button class="switch" role="switch" aria-checked="${!!s[key]}" data-switch="${key}" aria-label="${esc(label)}"></button></div>`;

  const act = currentAct();
  const left = `<header class="chapter-head"><h1>Impostazioni</h1></header>
    <div class="block" id="profilo"><span class="kicker">Profilo</span>
      ${panelHtml()}
    </div>
    <div class="block" id="edizione"><span class="kicker">Edizione del gioco</span>
      <p class="small muted" style="margin:0 0 var(--s-2)">Quello che non hai sparisce dalla guida. La percentuale della banda conta solo le cose che hanno tutti.</p>
      ${edizione.picker()}
    </div>
    <div class="block"><span class="kicker">Spoiler</span>
      ${sw('spoilerShield', 'Scudo spoiler', 'Copre quello che viene dopo il punto in cui sei.')}
      ${sw('virginMode', 'Modalità vergine', 'Per chi non ha visto nemmeno i trailer.')}
      <div class="switch-row switch-row--select"><div><div>A che capitolo sei</div><p>Lo capisco dalle missioni: ${act === 0 ? 'Prologo' : `capitolo ${act}`}.</p></div>
        <select class="select" data-manual-act aria-label="Capitolo raggiunto">
          <option value="" ${s.manualAct === null ? 'selected' : ''}>Automatico</option>
          ${db.acts.map((a) => `<option value="${a.number}" ${s.manualAct === a.number ? 'selected' : ''}>${esc(a.title)}</option>`).join('')}
        </select></div>
    </div>
    <div class="block"><span class="kicker">Aspetto</span>
      <div class="switch-row"><div>Tema</div>
        <div class="segmented" role="group" aria-label="Tema">
          ${['dark', 'light', 'auto'].map((t) => `<button type="button" aria-pressed="${s.theme === t}" data-theme-set="${t}">${{ dark: 'Scuro', light: 'Chiaro', auto: 'Auto' }[t]}</button>`).join('')}
        </div></div>
      <div class="switch-row"><div><div>Promemoria</div><p>Una riga in cima a Gioca quando c'è qualcosa da segnare.</p></div>
        <button class="switch" role="switch" aria-checked="${s.promemoria !== false}" data-switch="promemoria" aria-label="Promemoria"></button></div>
    </div>
    <div class="block"><span class="kicker">La guida</span>
      <div class="btn-row"><a class="btn btn--ghost" href="#/benvenuto">Come funziona</a>
        <button class="btn btn--ghost" type="button" data-check-update>Cerca aggiornamenti</button></div>
      <p class="small muted" style="margin-top:var(--s-2)">Versione ${esc(window.__LEONIDA_VERSION__ || '')} · dati del ${esc(db.meta.updatedAt)}</p>
    </div>
    <details class="block setmore"><summary class="kicker">Copie e cose da esperti</summary>
      <p class="small muted">${cloud.account() ? 'I tuoi segni sono su questo telefono e online, nel profilo.' : 'I tuoi segni sono solo su questo telefono: entra con l’email per salvarli online.'}</p>
      <div class="btn-row">
        <button class="btn btn--ghost" type="button" data-export>Salva una copia</button>
        <label class="btn btn--ghost" style="cursor:pointer">Ripristina una copia<input type="file" accept="application/json,.json" data-import hidden></label>
        <button class="btn btn--ghost" type="button" data-reset style="color:var(--orange)">Azzera tutto</button>
      </div>
      ${sw('creatorTools', 'Strumenti del curatore', 'Il «Pacchetto per Claude» negli Appunti. Serve solo a chi aggiorna la guida.')}
    </details>
    <p class="small muted" style="margin-top:var(--s-4)">Guida personale, non ufficiale. Grand Theft Auto è un marchio di Rockstar Games e Take-Two.</p>`;
  const right = '';

  return { left, right, show: 'left', accent: section.accent, title: 'Impostazioni' };
}

export function bind(root, rerender, { applyTheme, checkUpdate }) {
  root.addEventListener('click', async (e) => {
    const sw = e.target.closest('[data-switch]');
    if (sw) { progress.setSetting(sw.dataset.switch, sw.getAttribute('aria-checked') !== 'true'); document.documentElement.dataset.avvisi = progress.settings().avvisi === false ? '0' : document.documentElement.dataset.avvisi || '0'; rerender(); return; }
    const th = e.target.closest('[data-theme-set]');
    if (th) { progress.setSetting('theme', th.dataset.themeSet); applyTheme(); rerender(); return; }
    if (e.target.closest('[data-export]')) {
      const blob = new Blob([progress.exportJSON()], { type: 'application/json' });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `leonida-backup-${new Date().toISOString().slice(0, 10)}.json` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast('Copia salvata'); return;
    }
    if (e.target.closest('[data-reset]')) {
      if (confirm('Azzerare TUTTI i progressi e gli appunti su questo telefono? Non si può annullare.')) { await progress.resetAll(); applyTheme(); rerender(); toast('Progressi azzerati'); }
      return;
    }
    if (e.target.closest('[data-check-update]')) { checkUpdate(); }
  });
  root.addEventListener('change', async (e) => {
    const sel = e.target.closest('[data-manual-act]');
    if (sel) { progress.setSetting('manualAct', sel.value === '' ? null : Number(sel.value)); rerender(); return; }
    const inp = e.target.closest('[data-import]');
    if (inp && inp.files[0]) {
      try {
        const text = await inp.files[0].text();
        const { state, summary } = progress.previewImport(text);
        const body = document.createElement('div');
        body.innerHTML = `<p>Questa copia contiene:</p><dl class="facts">
          <dt>Missioni completate</dt><dd>${summary.missioni}</dd><dt>Collezionabili</dt><dd>${summary.collezionabili}</dd>
          <dt>Appunti</dt><dd>${summary.appunti}</dd><dt>Esportato il</dt><dd>${summary.esportato ? new Date(summary.esportato).toLocaleString('it-IT') : '—'}</dd></dl>
          <p class="callout callout--warn" style="margin-top:var(--s-4)"><strong>Attenzione:</strong> sostituirà tutti i progressi presenti su questo telefono.</p>
          <button class="btn btn--accent btn--block" type="button" data-confirm-import>Sostituisci e ripristina</button>`;
        body.querySelector('[data-confirm-import]').onclick = async () => { await progress.importState(state); document.dispatchEvent(new CustomEvent('leonida:migra')); closeSheet(); applyTheme(); rerender(); toast('Copia ripristinata'); };
        showSheet({ title: 'Ripristina una copia', body });
      } catch (err) { toast('Non riesco a ripristinare: ' + err.message, { ms: 5000 }); }
      inp.value = '';
    }
  });
}
