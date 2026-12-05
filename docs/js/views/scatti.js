/**
 * Scatti: galleria di foto della banda (ispirata agli Scapes di GT7), con mi piace e commenti.
 * Le foto vanno nel bucket pubblico «scatti» di Supabase, rimpicciolite sul telefono (lato lungo 1600 px, JPEG).
 * Una foto con spoiler resta sfocata: finché non hai FINITO il capitolo N, oppure per tutti (9).
 */
import { db, actNum } from '../data.js';
import * as progress from '../store/progress.js';
import * as cloud from '../store/cloud.js';
import { esc, toast } from '../ui/dom.js';
import { showSheet, closeSheet } from '../ui/sheet.js';
import { vis } from './shared.js';

let cache = null, loading = false, error = '';

const when = (iso) => { try { return new Date(iso).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
const heart = (on) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1z" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
/** Spoiler: 1-5 = capitolo (coperta finché non hai FINITO quel capitolo); 9 = coperta per tutti, l'ha chiesto chi l'ha caricata o l'admin.
 *  Prima bastava averlo iniziato: una foto della fine del capitolo 1 si vedeva da chi era ancora a metà (Mike, 28/11).
 *  Coperta vuol dire sfocata: un tocco la scopre, il secondo la apre. La propria foto si vede sempre. */
const COVER = 9;
/** Hai finito il capitolo n: tutte le sue missioni principali compiute (o il capitolo scelto a mano in Impostazioni è più avanti) */
function finished(n) {
  const manual = progress.settings().manualAct; if (manual !== null && manual !== undefined) return Number(manual) > n;
  const st = progress.get().missions || {};
  const list = vis(db.missions || []).filter((m) => actNum(m.actId) === n);
  return list.length > 0 && list.every((m) => st[m.id]?.state === 'completata');
}
const hidden = (s) => !s.mio && !revealed.has(s.id) && (Number(s.spoiler) === COVER || (s.spoiler > 0 && !finished(Number(s.spoiler))));
/** Pallino piccolo sulla foto contrassegnata come spoiler, sempre visibile (anche sulle tue e su quelle già scoperte): così sai che gli altri la vedono coperta */
const spDot = (s) => `<span class="shot__dot" title="${esc(spLabel(s))}" aria-label="${esc(spLabel(s))}">${Number(s.spoiler) === COVER ? '!' : esc(String(s.spoiler))}</span>`;
const spLabel = (s) => (Number(s.spoiler) === COVER ? 'Spoiler' : `Spoiler del capitolo ${s.spoiler}`);
/** Scelta a pastiglie al posto delle tendine di sistema (Mike non le vuole): un campo nascosto più i pulsanti */
const picks = (name, label, opts, cur) => `<div class="field"><span>${label}</span><input type="hidden" name="${name}" value="${esc(cur)}"><div class="picks" data-picks="${name}">${opts.map(([v, l]) => `<button type="button" class="pick" data-pick="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${esc(l)}</button>`).join('')}</div></div>`;
const wirePicks = (body) => body.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (!b) return; const box = b.closest('[data-picks]'); box.previousElementSibling.value = b.dataset.pick; box.querySelectorAll('[data-pick]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
/** «Contiene spoiler?» No · Capitolo 1…5 (Mike, 28/11: semplice, chi carica sa se è spoiler). «Per tutti» resta solo per le foto già coperte così */
const spPicks = (cur = 0) => { const c = Number(cur) || 0; const b = (v, l) => `<button type="button" class="pick" data-pick="${v}" aria-pressed="${v === c}">${l}</button>`;
  return `<div class="field"><span>Contiene spoiler?</span><input type="hidden" name="sp" value="${c}"><div class="picks" data-picks="sp">${b(0, 'No')}${[1, 2, 3, 4, 5].map((n) => b(n, `Capitolo ${n}`)).join('')}${c === COVER ? b(COVER, 'Per tutti') : ''}</div></div>`; };
const zonaPicks = (zones, cur = '') => picks('zona', 'Zona', [['', 'Non lo dico'], ...zones.map((d) => [d.name, d.name])], cur || '');
// Foto con spoiler: sfocata (Mike, 25/11: meglio della polvere). Il primo tocco la mette a fuoco e non apre la foto;
// qui si ricorda quale è stata scoperta, così resta scoperta
document.addEventListener('click', (e) => {
  const el = e.target.closest?.('[data-shot-blur]'); if (!el) return;
  e.preventDefault(); e.stopPropagation();
  const tile = el.closest('.shot'), lab = tile?.querySelector('.shot__sp');
  // prima di scoprirla si chiede (Mike, 28/11)
  if (!confirm(`${lab?.textContent || 'Spoiler'}: la vuoi vedere lo stesso?`)) return;
  revealed.add(el.dataset.shotBlur);
  tile?.classList.remove('is-spoiler'); tile?.classList.add('is-revealed'); el.removeAttribute('data-shot-blur');
  el.removeAttribute('role'); el.removeAttribute('tabindex');
  if (lab) { const d = document.createElement('span'); d.className = 'shot__dot'; d.title = lab.textContent; d.textContent = (lab.textContent.match(/\d+/) || ['!'])[0]; lab.replaceWith(d); }
}, true);
const revealed = new Set();
const errMsg = (e) => (/404|PGRST202/.test(String(e?.message)) ? 'Gli Scatti non sono ancora attivi: manca un passaggio in Supabase.' : (e?.message || 'Qualcosa non ha funzionato.'));

async function load() {
  if (loading) return; loading = true; error = '';
  try { cache = { at: Date.now(), list: (await cloud.call('scatti_lista')) || [] }; }
  catch (e) { error = errMsg(e); }
  finally { loading = false; document.dispatchEvent(new CustomEvent('leonida:rerender')); }
}

const tile = (s, i) => { const img = `<img src="${esc(cloud.photoUrl(s.percorso))}" alt="${esc(hidden(s) ? 'Foto coperta: spoiler' : s.didascalia || 'Scatto di ' + s.nick)}" loading="lazy">`;
  return `<button type="button" class="shot ${hidden(s) ? 'is-spoiler' : ''}" data-shot="${i}">
    ${hidden(s) ? `<span class="shot__blur" data-shot-blur="${esc(s.id)}" role="button" tabindex="0" aria-label="Spoiler: tocca per vedere la foto">${img}</span><span class="shot__sp">${esc(spLabel(s))}</span>` : `${img}${Number(s.spoiler) ? spDot(s) : ''}`}
    <span class="shot__foot"><b>${esc(s.nick)}</b><span>${heart(s.piace)} ${s.likes}${s.commenti ? ` · 💬 ${s.commenti}` : ''}</span></span></button>`; };

/** La galleria, in fondo alla pagina della banda */
export function galleryBlock() {
  if (!cloud.account()) return '';
  if (!cache || Date.now() - cache.at > 60000) setTimeout(load, 0);
  const list = cache?.list || [];
  return `<section class="shots-block" id="scatti">
    <div class="shots-head"><svg aria-hidden="true"><use href="#n-scatti"/></svg><div><h2>Scatti</h2><p class="small muted">Le foto migliori della banda${list.length ? ` · ${list.length}` : ''}</p></div></div>
    <label class="btn btn--accent btn--block shot-up"><svg aria-hidden="true"><use href="#i-photo"/></svg>Carica uno scatto<input type="file" accept="image/*" data-shot-file hidden></label>
    <p class="small muted">Dalla PS5: tieni premuto il tasto Create per salvare la foto, poi aprila sul telefono con l'app PlayStation e salvala nelle Foto.</p>
    <a class="shot-school" href="#/foto"><span aria-hidden="true">📸</span><span><b>Impara a scattare</b> · luci, fuoco e colori della Modalità foto</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a>
    ${error ? `<p class="callout callout--warn small">${esc(error)}</p>` : ''}
    ${!cache && !error ? '<p class="muted">Carico gli scatti…</p>' : ''}
    ${list.length ? `<div class="shots">${list.map(tile).join('')}</div>` : (cache ? '<p class="muted">Ancora nessuno scatto. Il primo è tuo.</p>' : '')}
  </section>`;
}

/** Rimpicciolisce sul telefono: lato lungo 1600 px, JPEG 0.82 (circa 300 KB) */
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('Non riesco a leggere la foto.')); i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    if (!blob) throw new Error('Non riesco a preparare la foto.');
    return { blob, preview: c.toDataURL('image/jpeg', 0.6) };
  } finally { URL.revokeObjectURL(url); }
}

function uploadSheet(prep) {
  const zones = vis(db.districts || []).filter((d) => d.id !== 'dis-da-collocare');
  const body = document.createElement('div');
  body.innerHTML = `<img class="shot-prev" src="${prep.preview}" alt="">
    <form data-shot-form>
      <label class="field"><span>Didascalia</span><input class="input" name="did" maxlength="280" placeholder="Tramonto su Ocean Drive…" autocomplete="off"></label>
      ${zonaPicks(zones)}
      ${spPicks()}
      <button class="btn btn--accent btn--block" type="submit">Pubblica</button>
      <p class="small muted">La vedono tutti quelli della banda. Se contiene spoiler resta sfocata per chi non ha ancora finito quel capitolo.</p>
    </form>`;
  body.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Carico…';
    try {
      const path = `${new Date().getFullYear()}/${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)}.jpg`;
      await cloud.uploadPhoto(path, prep.blob);
      await cloud.call('scatto_nuovo', { p_percorso: path, p_didascalia: f.did.value.trim(), p_zona: f.zona.value, p_spoiler: Number(f.sp.value) });
      closeSheet(); toast('Scatto pubblicato'); cache = null; load();
    } catch (err) { btn.disabled = false; btn.textContent = 'Pubblica'; toast(errMsg(err), { ms: 5000 }); }
  });
  wirePicks(body); showSheet({ title: 'Nuovo scatto', body });
}

/** Il server risponde 404 se una funzione nuova non è ancora stata creata in Supabase */
const OLD_SERVER = /404|PGRST202/;

/** L'autore corregge didascalia, zona e spoiler della sua foto */
function editSheet(s) {
  const zones = vis(db.districts || []).filter((d) => d.id !== 'dis-da-collocare');
  const body = document.createElement('div');
  body.innerHTML = `<img class="shot-prev" src="${esc(cloud.photoUrl(s.percorso))}" alt="">
    <form data-shot-edit-form>
      <label class="field"><span>Didascalia</span><input class="input" name="did" maxlength="280" value="${esc(s.didascalia || '')}" autocomplete="off"></label>
      ${zonaPicks(zones, s.zona)}
      ${spPicks(s.spoiler)}
      <button class="btn btn--accent btn--block" type="submit">Salva le modifiche</button>
    </form>`;
  body.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, btn = f.querySelector('button'); btn.disabled = true;
    try {
      await cloud.call('scatto_modifica', { p_id: s.id, p_didascalia: f.did.value.trim(), p_zona: f.zona.value, p_spoiler: Number(f.sp.value) });
      closeSheet(); toast('Foto aggiornata'); cache = null; load();
    } catch (err) { btn.disabled = false; toast(OLD_SERVER.test(String(err?.message)) ? 'La modifica non è ancora attiva: manca un passaggio in Supabase.' : errMsg(err), { ms: 5000 }); }
  });
  wirePicks(body); showSheet({ title: 'Modifica la foto', body });
}

/** Admin: segna la foto di chiunque come spoiler di un capitolo (o per tutti), oppure toglie la sfocatura (Mike, 26/11) */
function coverSheet(s) {
  const body = document.createElement('div'); const c = Number(s.spoiler) || 0;
  const b = (v, l) => `<button type="button" class="pick" data-pick="${v}" aria-pressed="${v === c}">${l}</button>`;
  body.innerHTML = `<img class="shot-prev" src="${esc(cloud.photoUrl(s.percorso))}" alt="">
    <form data-shot-cover-form>
      <div class="field"><span>Foto di ${esc(s.nick)}: contiene spoiler?</span><input type="hidden" name="sp" value="${c}"><div class="picks" data-picks="sp">${b(0, 'No')}${[1, 2, 3, 4, 5].map((n) => b(n, `Capitolo ${n}`)).join('')}${b(COVER, 'Per tutti')}</div></div>
      <p class="small muted">Capitolo: resta sfocata per chi non l'ha ancora finito. Per tutti: sfocata per chiunque.</p>
      <button class="btn btn--accent btn--block" type="submit">Salva</button>
    </form>`;
  body.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault(); const v = Number(e.currentTarget.sp.value); const btn = e.currentTarget.querySelector('[type=submit]'); btn.disabled = true;
    try { await cloud.call('scatto_copri', { p_id: s.id, p_spoiler: v, p_codice: cloud.adminCode() || null }); s.spoiler = v; closeSheet(); toast(v === COVER ? 'Foto sfocata per tutti' : v ? `Segnata come spoiler del capitolo ${v}` : 'Sfocatura tolta'); cache = null; load(); }
    catch (err) { btn.disabled = false; toast(OLD_SERVER.test(String(err?.message)) ? 'Non è ancora attivo: manca un passaggio in Supabase.' : errMsg(err), { ms: 5000 }); }
  });
  wirePicks(body); showSheet({ title: 'Spoiler (admin)', body });
}

async function shotSheet(s) {
  const body = document.createElement('div'); body.className = 'shotview';
  const paint = (comments) => {
    body.innerHTML = `<a class="shotview__open" href="${esc(cloud.photoUrl(s.percorso))}" target="_blank" rel="noopener" aria-label="Apri la foto grande"><img src="${esc(cloud.photoUrl(s.percorso))}" alt=""></a>
      <div class="shotview__meta"><b>${esc(s.nick)}</b><span class="small muted">${esc(when(s.creato))}${s.zona ? ' · ' + esc(s.zona) : ''}${s.spoiler ? ` · ${esc(spLabel(s).toLowerCase())}` : ''}</span></div>
      ${s.didascalia ? `<p>${esc(s.didascalia)}</p>` : ''}
      <div class="btn-row"><button class="btn ${s.piace ? 'btn--accent' : ''} shot-like" type="button" data-like>${heart(s.piace)} ${s.likes}</button>
        <a class="btn btn--ghost" href="${esc(cloud.photoUrl(s.percorso))}" target="_blank" rel="noopener">Apri la foto</a>
        ${s.mio ? '<button class="btn btn--ghost" type="button" data-shot-edit>Modifica</button>' : ''}
        ${!s.mio && cloud.isAdmin() ? `<button class="btn btn--ghost" type="button" data-shot-cover>Spoiler (admin)</button>` : ''}
        ${s.mio || cloud.isAdmin() ? `<button class="btn btn--ghost" type="button" data-shot-del style="color:var(--orange)">Cancella${s.mio ? '' : ' (admin)'}</button>` : ''}</div>
      <h3 class="fsec__t">Commenti</h3>
      ${comments === null ? '<p class="muted small">Carico…</p>' : comments.length ? `<ul class="cmts">${comments.map((c) => `<li><b>${esc(c.nick)}</b> <span class="small muted">${esc(when(c.creato))}</span>${c.mio || cloud.isAdmin() ? ` <button type="button" class="linkbtn small" data-cmt-del="${esc(c.id)}">cancella</button>` : ''}<p>${esc(c.testo)}</p></li>`).join('')}</ul>` : '<p class="muted small">Nessun commento: scrivi il primo.</p>'}
      <form data-cmt-form class="cmt-form"><input class="input" name="t" maxlength="500" placeholder="Scrivi un commento…" autocomplete="off"><button class="btn btn--solid" type="submit">Invia</button></form>`;
  };
  const reload = async () => { try { paint(await cloud.call('scatto_commenti', { p_id: s.id }) || []); } catch (e) { paint([]); toast(errMsg(e)); } };
  paint(null); reload();
  body.addEventListener('click', async (e) => {
    if (e.target.closest('[data-like]')) {
      try { s.piace = await cloud.call('scatto_piace', { p_id: s.id }); s.likes += s.piace ? 1 : -1; reload(); document.dispatchEvent(new CustomEvent('leonida:rerender')); } catch (err) { toast(errMsg(err)); }
      return;
    }
    if (e.target.closest('[data-shot-edit]')) { editSheet(s); return; }
    if (e.target.closest('[data-shot-cover]')) {
      coverSheet(s); return;
    }
    if (e.target.closest('[data-shot-del]')) {
      if (!confirm(s.mio ? 'Sei sicuro? La foto sparisce per tutti, con i suoi commenti, e non si può recuperare.' : `Sei sicuro di cancellare la foto di ${s.nick}? Sparisce per tutti e non si può recuperare.`)) return;
      try {
        let path;
        try { path = await cloud.call('scatto_cancella', { p_id: s.id, p_codice: cloud.adminCode() || null }); }
        catch (err) { if (!s.mio || !OLD_SERVER.test(String(err?.message))) throw err; await cloud.call('scatto_togli', { p_id: s.id }); }   // server non ancora aggiornato: almeno la nasconde
        if (path) await cloud.deletePhoto(path);
        closeSheet(); toast('Foto cancellata'); cache = null; load();
      } catch (err) { toast(errMsg(err)); }
      return;
    }
    const d = e.target.closest('[data-cmt-del]');
    if (d) {
      if (!confirm('Cancellare questo commento?')) return;
      try {
        try { await cloud.call('commento_cancella', { p_id: d.dataset.cmtDel, p_codice: cloud.adminCode() || null }); }
        catch (err) { if (!OLD_SERVER.test(String(err?.message))) throw err; await cloud.call('commento_togli', { p_id: d.dataset.cmtDel }); }
        s.commenti = Math.max(0, s.commenti - 1); reload();
      } catch (err) { toast(errMsg(err)); }
    }
  });
  body.addEventListener('submit', async (e) => {
    const f = e.target.closest('[data-cmt-form]'); if (!f) return; e.preventDefault();
    const t = f.t.value.trim(); if (!t) return;
    try { await cloud.call('scatto_commenta', { p_id: s.id, p_testo: t }); s.commenti += 1; reload(); } catch (err) { toast(errMsg(err)); }
  });
  showSheet({ title: 'Scatto', body, cls: 'sheet--shot' });
}

export function bind(root) {
  root.addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-shot-file]'); if (!inp || !inp.files[0]) return;
    try { uploadSheet(await shrink(inp.files[0])); } catch (err) { toast(err.message); }
    inp.value = '';
  });
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-shot]'); if (!t || !cache) return;
    const s = cache.list[Number(t.dataset.shot)]; if (!s) return;
    if (hidden(s)) { revealed.add(s.id); document.dispatchEvent(new CustomEvent('leonida:rerender')); return; }
    shotSheet(s);
  });
}
