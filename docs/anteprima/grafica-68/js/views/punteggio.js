/**
 * La percentuale di GTA VI, una sola per Home, Progressi e La banda (rifatta il 27/11 con Mike).
 * Cinque righe, con i pesi in docs/data/progressi.json → score:
 *   Missioni 50 · Trofei 15 · Scoperte 15 · Opzionali 10 · Attività e sfide 10.
 * Le righe accorpate sono la media pesata delle loro voci di Progressi (`parts`), e ogni voce è la media delle sue
 * categorie, non la somma dei pezzi: se no i 557 veicoli e le 480 carte schiaccerebbero tutto.
 * Si calcola su uno stato qualsiasi (il mio o quello di un amico della banda), senza leggere lo stato locale.
 */
import { db, byId } from '../data.js';
import { vis } from './shared.js';

const clamp = (x) => Math.max(0, Math.min(1, x || 0));
const mean = (a) => { const l = a.filter((x) => x !== null); return l.length ? l.reduce((s, x) => s + x, 0) / l.length : 0; };
const done = (st, m) => st.missions?.[m.id]?.state === 'completata';

/** Una voce-foglia: 0 o 1, oppure la frazione del contatore (null se il gioco non dà un totale) */
function item(i, st) {
  // contatti: a mano dal 27/11; finché un amico non ha aperto la versione nuova vale il vecchio conto (incontrato dalla storia)
  if (i.check && i.met && !st.checks?.['prog:contatti:v2']) { const c = byId(i.met); return st.checks?.[i.check] || st.discovered?.[i.met] || (c?.firstMissionId && st.missions?.[c.firstMissionId]?.state) ? 1 : 0; }
  if (i.check) return st.checks?.[i.check] ? 1 : 0;
  if (i.owned) return st.owned?.[i.owned] ? 1 : 0;
  if (i.collected) return st.collectibles?.[i.collected] ? 1 : 0;
  if (i.met) { const c = byId(i.met); return st.discovered?.[i.met] || (c?.firstMissionId && st.missions?.[c.firstMissionId]?.state) ? 1 : 0; }
  if (i.counter) return i.total ? clamp((Number(st.counters?.[i.counter]) || 0) / i.total) : null;
  if (i.count?.type === 'collectibles') { const l = vis(db.collectibles || []).filter((x) => x.categoryId === i.count.cat && (!i.count.prefix || x.name.startsWith(i.count.prefix + ' · '))); const c = collTally(l, st); const t = i.total || c.total; const n = Math.max(c.done, i.tally ? Number(st.counters?.[i.tally]) || 0 : 0, (i.parts || []).reduce((a, x) => a + Math.min(x.total || Infinity, Number(st.counters?.[x.key]) || 0), 0)); return t ? clamp(n / t) : null; }
  return null;
}
const group = (g, st) => mean(g.items.filter((i) => !i.edition).map((i) => item(i, st)));   // le esclusive di un'edizione non contano: percentuale uguale per tutti (Mike, 2/12)

/** Armi scoperte (Mike, 27/11): i contatori del menu Progresso. Vale il più alto tra il numero messo a mano e le armi nello zaino di quelle classi.
 *  → [{ name, counter, total, n, min, extra }] ; `extra` (Varianti) non entra nel totale «x / 66» */
/** Collezionabili contati come nel menu del gioco (Pubblicazione 3.0, 27/11): le voci `menu: false` non contano;
 *  se le voci hanno `car` (auto di Wyman) conta l'auto, fatta quando tutti i suoi rottami sono spuntati. */
export function collTally(l, st) {
  const c = l.filter((x) => x.menu !== false), got = (x) => !!st.collectibles?.[x.id];
  if (c.some((x) => x.car)) { const g = {}; c.forEach((x) => { const k = x.car || x.id; (g[k] = g[k] || []).push(x); }); const cars = Object.values(g); return { done: cars.filter((a) => a.every(got)).length, total: cars.length }; }
  return { done: c.filter(got).length, total: c.length };
}
export const variantKey = (w, v) => `variante:${w.id}:${String(v.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
export function armiFound(st) {
  const node = (db.progressi || []).find((x) => x.id === 'armi'); const ws = vis(db.weapons || []).filter((w) => w.menu !== false);
  const out = (node?.found || []).map((f) => { const min = Math.min(f.total, ws.filter((w) => f.classes.includes(w.class) && (st.owned?.[w.id] || st.checks?.['arma:' + w.id])).length);
    return { ...f, min, n: Math.min(f.total, Math.max(min, Number(st.counters?.[f.counter]) || 0)) }; });
  // le Varianti uniche sono un conto a parte: il minimo sono quelle spuntate nell'elenco (checks['variante:<arma>:<nome>'])
  const vs = vis(db.weapons || []).flatMap((w) => (w.variants || []).map((v) => variantKey(w, v))).filter((k) => st.checks?.[k]).length;   // anche quelle delle armi fuori menu (la mazza): il gioco le conta nelle 130
  return out.map((x) => (x.extra ? { ...x, min: Math.min(x.total, vs), n: Math.min(x.total, Math.max(vs, Number(st.counters?.[x.counter]) || 0)) } : x));
}
/** Veicoli scoperti (Mike, 28/11, come le armi): un contatore per scheda del gioco (Auto, Motocicli…, Speciali).
 *  Vale il più alto tra il numero messo a mano e i veicoli segnati: «scoperto» (checks['veh:<id>']), «nel garage» (owned) e quelli
 *  aggiunti a mano (myVehicles). Chi non ha ancora la versione nuova ha solo `owned`: conta uguale.
 *  → [{ id, name, total, counter, n, min, classes }] */
export function veicoliFound(st) {
  const vs = vis(db.vehicles || []), mine = Object.values(st.myVehicles || {});
  return (db.vehicleGroups || []).map((g) => { const ids = g.classes.map((c) => c.id), total = g.classes.reduce((a, c) => a + c.total, 0), counter = `prog:veicoli:${g.id}`;
    // dentro la scheda ogni classe ha il suo contatore (`prog:veicoli:c:<classe>`): la scheda vale almeno la somma delle sue classi
    const classes = g.classes.map((c) => { const k = `prog:veicoli:c:${c.id}`, m = Math.min(c.total, vs.filter((v) => v.class === c.id && (st.owned?.[v.id] || st.checks?.['veh:' + v.id])).length + mine.filter((x) => x.cls === c.id).length);
      return { ...c, counter: k, min: m, n: Math.min(c.total, Math.max(m, Number(st.counters?.[k]) || 0)) }; });
    const min = Math.min(total, classes.reduce((a, c) => a + c.n, 0));
    return { id: g.id, name: g.name, total, counter, min, n: min, classes }; });
}
/** Quanto è completa una voce di Progressi, da 0 a 1 */
export function nodeFrac(id, st) {
  const n = (db.progressi || []).find((x) => x.id === id); if (!n) return 0;
  const list = (l) => (l.length ? l.filter((m) => done(st, m)).length / l.length : 0);
  if (id === 'missioni') return list(vis(db.missions || []));
  if (id === 'opzionali') return list(vis(db.sideMissions || []));
  if (id === 'armi') { const f = armiFound(st); return f.length ? mean(f.map((x) => x.n / x.total)) : 0; }
  if (id === 'sfide') { const all = vis(db.activities || []).filter((a) => Array.isArray(a.challenges)).flatMap((c) => c.challenges.map((x) => `sfida:${c.id}:${x.id}`)); return all.length ? all.filter((k) => st.checks?.[k]).length / all.length : 0; }
  if (id === 'veicoli') { const f = veicoliFound(st), tot = f.reduce((a, x) => a + x.total, 0); return tot ? f.reduce((a, x) => a + x.n, 0) / tot : 0; }
  if (n.catsFrom) { const f = n.catsFrom, l = vis(db.collectibles || []).filter((x) => x.categoryId === f.cat && x.menu !== false); const t = n.total || l.length;
    // con il contatore per categoria (Animali): per ognuna vale il più alto tra il numero a mano e le spunte, fino al suo totale
    const got = f.tally ? Object.keys(f.labels).reduce((a, k) => { const g = l.filter((x) => x[f.by] === k), tk = g.filter((x) => st.collectibles?.[x.id]).length; return a + Math.min(f.totals?.[k] || g.length, Math.max(tk, Number(st.counters?.[`${f.tally}:${k}`]) || 0)); }, 0) : l.filter((x) => st.collectibles?.[x.id]).length;
    return t ? clamp(got / t) : 0; }
  const gs = (n.groups || []).filter((g) => !g.extra);
  // Collezioni: ogni categoria vale uguale (un set di carte quanto i tesori di Kenton); le altre voci: media dei loro gruppi
  if (n.sum) return mean(gs.flatMap((g) => (g.items.every((i) => !i.count) ? [group(g, st)] : g.items.filter((i) => !i.edition).map((i) => item(i, st)))));
  return mean(gs.map((g) => group(g, st)));
}

/** { pct, rows: [{ id, name, weight, pct, done?, total? }] } per uno stato */
export function score(st) {
  const rows = (db.punteggio || []).map((r) => {
    if (r.id === 'trofei') { const l = vis(db.trophies || []), d = l.filter((t) => st.trophies?.[t.id]).length; return { ...r, done: d, total: l.length, frac: l.length ? d / l.length : 0 }; }
    const parts = Object.entries(r.parts || {}), w = parts.reduce((a, [, p]) => a + p, 0);
    const frac = w ? parts.reduce((a, [id, p]) => a + p * nodeFrac(id, st), 0) / w : 0;
    if (parts.length === 1) { const l = vis((parts[0][0] === 'opzionali' ? db.sideMissions : db.missions) || []); return { ...r, frac, done: l.filter((m) => done(st, m)).length, total: l.length }; }
    return { ...r, frac };
  });
  const w = rows.reduce((a, r) => a + r.weight, 0);
  return { pct: w ? rows.reduce((a, r) => a + r.weight * r.frac, 0) / w * 100 : 0, rows: rows.map((r) => ({ ...r, pct: Math.round(r.frac * 100) })) };
}
