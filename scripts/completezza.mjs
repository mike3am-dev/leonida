#!/usr/bin/env node
/**
 * Quanto è completa la guida, sezione per sezione (0–100%), con lo storico degli aggiornamenti.
 * Uso:  node scripts/completezza.mjs [--salva "v0.37.0"]
 * Stampa la tabella; con --salva aggiunge una riga a scripts/completezza-storico.json.
 * I totali sono quelli del gioco (guide del 18/11); dove il gioco non dà un totale si usa il nostro elenco.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const D = (f) => JSON.parse(readFileSync(new URL(`../docs/data/${f}.json`, import.meta.url), 'utf8'));
const missions = D('missions'), trophies = D('trophies'), coll = D('collectibles'), weapons = D('weapons'),
  vehicles = D('vehicles'), acts = D('activities'), chars = D('characters'), radio = D('radio'), districts = D('districts');

const pois = districts.items.flatMap((d) => d.pois || []);
const pct = (n, t) => (t ? Math.min(100, Math.round((n / t) * 1000) / 10) : 0);
const rows = [];
const add = (gruppo, nome, n, t, nota = '') => rows.push({ gruppo, nome, n, t, pct: pct(n, t), nota });

// Storia
const main = missions.items.filter((m) => !m.optional && !m.kind);
const side = missions.items.filter((m) => m.optional || m.kind);
const full = (m) => (m.objectives || []).length >= 2;
add('Storia', 'Missioni principali (passi)', main.filter(full).length, main.length);
add('Storia', 'Facoltative e compiti (passi)', side.filter(full).length, side.length);
add('Storia', 'Titoli italiani ufficiali', missions.items.filter((m) => m.titleEn).length, missions.items.length);

// Trofei
add('Trofei', 'Trofei con consiglio', trophies.items.filter((t) => t.guide && t.status === 'verificato').length, 55);

// Collezionabili (totali del gioco)
const byCat = (id) => coll.items.filter((i) => i.categoryId === id).length;
for (const c of coll.categories) {
  if (!c.total || c.id === 'cat-rifugi') continue;
  add('Collezionabili', c.name, byCat(c.id), c.total);
}

// Mappa e mondo
const kind = (re) => pois.filter((p) => re.test(p.kind || '')).length;
add('Mappa', 'Operazioni delle bande', kind(/gang|band/i), 39);
add('Mappa', 'Garage', kind(/^garage/i), 12);
const conPunto = pois.filter((p) => !p.noPoint); // catene, strade, reti: niente punto unico (caccia 21)
add('Mappa', 'Punti con coordinate', conPunto.filter((p) => Array.isArray(p.xy)).length, conPunto.length, 'escluse le voci senza un punto unico (catene, strade, reti)');

// Arsenale e garage
const arms = weapons.items.filter((w) => w.class !== 'equipaggiamento');
const armsBarre = arms.filter((w) => !['corpo-a-corpo', 'lancio'].includes(w.class) && !(w.noData || []).includes('stats')); // armi bianche ed esplosivi nel gioco non hanno barre
add('Arsenale', 'Armi con dati veri', armsBarre.filter((w) => w.stats && Object.keys(w.stats).length).length, armsBarre.length);
const ndv = (x, f) => (x.noData || []).includes(f);
for (const [nome, f] of [['Veicoli con «dove trovarlo»', 'whereToFind'], ['Veicoli con il prezzo', 'price'], ['Veicoli con le barre', 'stats']]) {
  const L = vehicles.items.filter((x) => !ndv(x, f));
  add('Arsenale', nome, L.filter((x) => x[f]).length, L.length);
}
add('Arsenale', 'Veicoli confermati', vehicles.items.filter((v) => v.status === 'verificato' || v.whereToFind).length, 557, 'totale del gioco: 557');

// Attività, persone, radio
add('Mondo', 'Attività con requisiti e premi', acts.items.filter((a) => (a.requirements || []).length || (a.rewards || []).length).length, acts.items.length);
add('Mondo', 'Personaggi confermati', chars.items.filter((c) => c.status === 'verificato').length, chars.items.length);
const radioMus = radio.items.filter((r) => r.genre !== 'Talk radio'); // WKTT è solo parlata
add('Mondo', 'Stazioni radio con scaletta', radioMus.filter((r) => (r.highlights || r.tracks || []).length).length, radioMus.length);

// Richieste di Mike del 24-26/11 (Progressi del gioco, foto, capitoli)
const animali = coll.items.filter((i) => i.categoryId === 'cat-animali' || i.gameGroup);
add('Progressi', 'Animali con la categoria del gioco', animali.filter((i) => i.gameGroup).length, 255);
add('Progressi', 'Tesori di Kenton (41 in 7 siti)', coll.items.reduce((a, i) => a + (i.treasures || []).length, 0), 41);
add('Progressi', 'Sfide (80): nomi italiani', acts.items.flatMap((a) => a.challenges || []).filter((c) => c.nameEn).length, 80, 'dal gioco di Mike (111 foto, 25/11)');
// Righe calcolate dai dati (27/11: prima erano numeri scritti a mano e restavano ferme)
const actBy = Object.fromEntries(acts.items.map((a) => [a.id, a]));
const droni = actBy['act-droni-top-fun']?.menuRows || [];
add('Progressi', 'Droni Top Fun: gare con nome e tempo', droni.filter((r) => r.name && r.par).length, 42);
const prove = actBy['act-sfide-gara']?.menuItems || [];
add('Progressi', 'Sfide in gara: posto e cosa fare', prove.filter((x) => x.where && x.todo).length, 13);
const prog = D('progressi');
const contatti = (prog.tree.find((g) => g.id === 'contatti')?.groups || []).flatMap((g) => g.items || []);
add('Progressi', 'Contatti con le righe del menu del gioco', contatti.filter((c) => c.menuChecked).length, contatti.length || 10);
const ops = pois.filter((p) => p.gang && p.id !== 'poi-ptt-compound');
add('Progressi', 'Operazioni: oggetti di valore certi', ops.filter((p) => p.valuables != null && !p.valuablesNote).length, 39);
// Cose che si leggono solo nel gioco italiano di Mike (le fonti esterne non le hanno): fuori dalla media
const extra = [];
const addX = (nome, n, t, nota) => extra.push({ gruppo: 'Solo dal gioco di Mike (fuori media)', nome, n, t, pct: pct(n, t), nota, fuori: true });
addX('Bande: testo italiano della scheda', 3, 9, 'le 6 bande bloccate si leggono quando le sblocchi');
addX('Prove a tempo: nome italiano', prove.filter((x) => x.source === 'gioco-mike' || /Prova a tempo/.test(x.name || '')).length, 13);
addX('Droni Top Fun: ordine nel menu', 0, 14, 'nel gioco di Mike sono ancora bloccati');
add('Progressi', 'Bande con emblema e testo del gioco', D('brands').items.filter((b) => b.emblem && b.gameText).length, 9, 'testi in inglese; nomi italiani: foto di Mike');
add('Progressi', 'Capitoli con «Prima che finisca»', missions.acts.filter((a) => (a.missables || []).length).length, missions.acts.filter((a) => a.id !== 'act-0').length);
const senzaVolto = (c) => c.noFace || /condutt(?:or|ric)|\bdj\b|podcast|radio|solo nominat|citato|elenco/i.test(`${c.role || ''} ${c.name}`);
const conVolto = chars.items.filter((c) => !senzaVolto(c));
add('Mondo', 'Personaggi con foto', conVolto.filter((c) => c.image || c.imageUrl).length, conVolto.length, 'escluse le voci della radio e chi è solo nominato');

const args = process.argv.slice(2);
const label = args.includes('--salva') ? args[args.indexOf('--salva') + 1] : null;
const STORICO = new URL('./completezza-storico.json', import.meta.url);
const storico = existsSync(STORICO) ? JSON.parse(readFileSync(STORICO, 'utf8')) : [];
const prev = storico[storico.length - 1];
for (const r of rows) {
  const p = prev?.valori?.[r.nome];
  r.delta = p == null ? null : Math.round((r.pct - p) * 10) / 10;
}
const media = Math.round(rows.reduce((a, r) => a + r.pct, 0) / rows.length * 10) / 10;
for (const r of extra) { const p = prev?.valori?.[r.nome]; r.delta = p == null ? null : Math.round((r.pct - p) * 10) / 10; }
rows.push(...extra);
console.log(JSON.stringify({ media, rows }, null, 2));
if (label) {
  storico.push({ versione: label, data: new Date().toISOString().slice(0, 10), media, valori: Object.fromEntries(rows.map((r) => [r.nome, r.pct])) });
  writeFileSync(STORICO, JSON.stringify(storico, null, 2) + '\n');
}
