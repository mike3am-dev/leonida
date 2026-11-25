// Uso: node scripts/controlli/progressi.cjs  (server locale su 8080; dura circa 10 minuti). Apre ogni pagina e scheda di Progressi su 5 schermi × 2 temi:
// errori JS, testi rotti, pagine vuote, cose fuori dallo schermo o dal riquadro, testo tagliato o troppo piccolo, pulsanti piccoli, immagini mancanti.
// Falso allarme noto: «poco contrasto» sulle righe dei trofei (.pcup) e sui segni −, +, — dei tasselli: il controllo non legge i fondi sfumati.
// Giro di verifica delle novità di Progressi: ogni pagina e ogni scheda, su più schermi e nei due temi.
const { chromium } = require('/opt/node-tools/node_modules/playwright/index.js');
const fs = require('fs');
const tree = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../docs/data/progressi.json'), 'utf8')).tree;
const slug = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const routes = ['#/', '#/game', '#/progressi', '#/sfide', '#/sfide/act-sfide-combattimento', '#/veicoli', '#/armi', '#/missioni', '#/banda'];
for (const n of tree) { if (!n.groups && !n.catsFrom) continue; routes.push(`#/progressi/${n.id}`);
  if (n.catsFrom) for (const k of Object.keys(n.catsFrom.labels)) routes.push(`#/progressi/${n.id}/${k}`);
  const gs = n.groups || [];
  if (gs.length === 1 && !gs[0].name) { for (const i of gs[0].items) if (i.met) routes.push(`#/progressi/${n.id}/${slug(i.name)}`); }
  else for (const g of gs) { if (g.items.every((i) => !i.count)) routes.push(`#/progressi/${n.id}/${slug(g.name)}`); else for (const i of g.items) routes.push(`#/progressi/${n.id}/${slug(g.name + ' ' + i.name)}`); } }
const SCREENS = [['se', 375, 667], ['pro', 393, 852], ['promax', 440, 956], ['duo', 703, 1000], ['desktop', 1280, 800]];
(async () => { const b = await chromium.launch(); const out = []; let pages = 0;
  for (const [name, w, h] of SCREENS) for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: scheme, serviceWorkers: 'block', hasTouch: w < 800, isMobile: w < 600 });
    await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.goto('http://localhost:8080/'); await p.waitForTimeout(700);
    const raw = await p.evaluate(() => localStorage.getItem('leonida:progress:v1')); await p.goto('http://localhost:8080/data/meta.json');
    await p.evaluate(async (raw) => { const s = JSON.parse(raw); s.settings.welcomeSeen = true; const m = (await (await fetch('/data/missions.json')).json()).items.filter((x) => !x.optional && !x.kind); m.slice(0, 60).forEach((x) => { s.missions[x.id] = { state: 'completata', extras: {} }; }); s.trophies = { 'tro-top-fun': 'x' }; s.counters = { 'prog:rapine:minimarket': 72, 'prog:contatti:chr-kenton-rees:1': 99 }; localStorage.setItem('leonida:progress:v1', JSON.stringify(s)); }, raw);
    for (const r of routes) { errs.length = 0;
      await p.goto('http://localhost:8080/' + r); await p.waitForTimeout(name === 'promax' && scheme === 'light' ? 420 : 300); pages++;
      const res = await p.evaluate(() => { const o = []; const vw = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > vw + 1) o.push('la pagina scorre di lato di ' + (document.documentElement.scrollWidth - vw) + ' px');
        const root = document.querySelector('#app'); const txt = root.innerText;
        const bad = txt.match(/\b(undefined|NaN|null|\[object Object\])\b/); if (bad) o.push('testo rotto: ' + bad[0]);
        if (txt.trim().length < 20) o.push('pagina vuota');
        const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [.2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]), m[3] === undefined ? 1 : m[3]]; };
        const bgOf = (el) => { for (let n = el; n; n = n.parentElement) { const cs = getComputedStyle(n); const c = cs.backgroundColor; if (c && lum(c)[1] > .5) return c; if (cs.backgroundImage && cs.backgroundImage !== 'none' && /gradient/.test(cs.backgroundImage)) { const m = cs.backgroundImage.match(/rgba?\([^)]+\)|color\(srgb[^)]+\)/g); if (m) { const last = m[m.length - 1]; if (/^rgb/.test(last)) return last; } } } return getComputedStyle(document.body).backgroundColor; };
        const seen = new Set();
        for (const el of root.querySelectorAll('.gtile, .scat, .ptile3, .shead, .srow, .sitem, .pcup, .cstat, .cpill, .pgroup__h, .phead2, .section-head, .ptile3__have, .pstep, .vback, .sgoal, .prow, .pcat')) {
          const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const bx = el.getBoundingClientRect(); if (!bx.width) continue;
          if (bx.right > vw + 2 || bx.left < -2) { if (!el.closest('.stories, .zonestrip, .vtabs, .keys')) o.push(`fuori dallo schermo: .${el.className.split(' ')[0]} (${Math.round(bx.left)}→${Math.round(bx.right)} su ${vw})`); }
          for (const t of el.querySelectorAll('*')) { if (t.children.length || !t.textContent.trim() || seen.has(t)) continue; seen.add(t); const ts = getComputedStyle(t); if (ts.display === 'none' || ts.visibility === 'hidden' || +ts.opacity === 0) continue; const tb = t.getBoundingClientRect(); if (!tb.width) continue;
            if (tb.right > bx.right + 2 || tb.left < bx.left - 2) o.push(`testo che esce dal riquadro: «${t.textContent.trim().slice(0, 30)}» in .${el.className.split(' ')[0]}`);
            if (t.scrollWidth > t.clientWidth + 2 && ts.overflow !== 'visible' && ts.textOverflow !== 'ellipsis' && ts.webkitLineClamp === 'none' && tb.height < 40 && ts.display !== 'inline') o.push(`testo tagliato: «${t.textContent.trim().slice(0, 30)}»`);
            if (parseFloat(ts.fontSize) < 11) o.push(`testo troppo piccolo (${ts.fontSize}): «${t.textContent.trim().slice(0, 24)}»`);
            try { const [lt] = lum(ts.color), [lb] = lum(bgOf(t)); const cr = (Math.max(lt, lb) + .05) / (Math.min(lt, lb) + .05); if (cr < 2.6 && !t.closest('.is-done, .ptile3__cup, .srow__num')) o.push(`poco contrasto (${cr.toFixed(1)}): «${t.textContent.trim().slice(0, 24)}» in .${el.className.split(' ')[0]}`); } catch {} } }
        for (const btn of root.querySelectorAll('button, a.ptile3, a.scat, a.gtile')) { const bx = btn.getBoundingClientRect(); if (bx.width && (bx.width < 28 || bx.height < 28) && !btn.closest('[hidden]')) o.push(`pulsante piccolo (${Math.round(bx.width)}×${Math.round(bx.height)}): ${btn.className.split(' ')[0] || btn.textContent.trim().slice(0, 12)}`); }
        for (const im of root.querySelectorAll('img')) if (im.complete && !im.naturalWidth && im.getBoundingClientRect().width) o.push('immagine mancante: ' + (im.getAttribute('src') || '').slice(-40));
        return [...new Set(o)]; });
      for (const e of [...new Set(errs)]) res.push('errore JS: ' + e.slice(0, 120));
      for (const x of res) out.push({ schermo: name, tema: scheme, pagina: r, problema: x }); }
    await ctx.close(); }
  await b.close();
  const by = {}; for (const o of out) { const k = o.problema.replace(/\d+/g, 'N'); (by[k] = by[k] || []).push(`${o.schermo}/${o.tema} ${o.pagina}`); }
  console.log('pagine controllate:', pages, '· percorsi:', routes.length, '· segnalazioni:', out.length);
  for (const [k, v] of Object.entries(by).sort((a, b) => b[1].length - a[1].length).slice(0, 60)) console.log(`${v.length}× ${k}\n     es. ${v.slice(0, 3).join(' | ')}`);
})();
