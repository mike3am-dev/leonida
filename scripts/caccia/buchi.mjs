#!/usr/bin/env node
/**
 * Elenco dei BUCHI della guida, voce per voce: si lancia all'INIZIO di ogni giro di caccia
 * e ogni squadra riceve la sua parte come lista di cose da chiudere (lezione del 25/11).
 * Uso:  node scripts/caccia/buchi.mjs            (riassunto)
 *       node scripts/caccia/buchi.mjs --tutto    (con gli id, da dare alle squadre)
 */
import { readFileSync } from 'node:fs';
const D = (f) => JSON.parse(readFileSync(new URL(`../../docs/data/${f}.json`, import.meta.url), 'utf8'));
const all = process.argv.includes('--tutto');
const out = [];
const hole = (sezione, cosa, ids, totale) => out.push({ sezione, cosa, n: ids.length, totale, ids });

const ch = D('characters').items;
hole('Personaggi', 'senza foto', ch.filter((c) => !c.image && !c.imageUrl && !c.noFace).map((c) => c.id), ch.length);
// non si incontrano in una missione: voci radio/TV, band, poster, trailer, incontri casuali, solo nominati (seconda passata del 25/11)
const FUORI = new Set(["chr-alex-consani", "chr-apex", "chr-big-fan-brian", "chr-bodega", "chr-bud", "chr-burna", "chr-camillo", "chr-celine", "chr-chase", "chr-chunkee-the-manatee", "chr-danny", "chr-delta-dawne", "chr-dj-al", "chr-dj-kerry", "chr-dj-pretzel", "chr-dj-tom", "chr-dolls-of-destruction", "chr-dolores", "chr-donnie-profanaldi", "chr-dr-nita", "chr-dumpster-man", "chr-el-enigma", "chr-el-martillo", "chr-erin-henshaw", "chr-fede-the-flamingo", "chr-gutless-wonders", "chr-hammer-lady", "chr-jackson-poligono", "chr-kenny-brewster", "chr-kent-paul", "chr-kodak-black", "chr-krever", "chr-la-gata", "chr-leak-names", "chr-leonida-joker", "chr-lexy-campbell", "chr-lil-ricky-sawdust", "chr-macca", "chr-madame-brigitte", "chr-monalisa", "chr-ms-sharleen", "chr-mud-dog-mike", "chr-mw", "chr-officer-buttski", "chr-pablo", "chr-palmsy", "chr-phil", "chr-pinche-the-crab", "chr-priscilla-pace", "chr-ray-de-angelo-harris", "chr-reagan-carter", "chr-ri-ri", "chr-richard-bastion", "chr-robyn", "chr-rudi", "chr-shanese", "chr-sunny", "chr-the-brick", "chr-the-hummers-the-strummers", "chr-tish", "chr-trick-daddy", "chr-trina", "chr-wade-hebert"]);
hole('Personaggi', 'senza primo incontro (firstMissionId)', ch.filter((c) => !c.firstMissionId && !c.isProtagonist && !FUORI.has(c.id)).map((c) => c.id), ch.length);
hole('Personaggi', 'da verificare', ch.filter((c) => c.status !== 'verificato').map((c) => c.id), ch.length);

const ms = D('missions');
hole('Missioni', 'con meno di 2 passi', ms.items.filter((m) => (m.objectives || []).length < 2).map((m) => m.id), ms.items.length);
hole('Missioni', 'senza titolo italiano', ms.items.filter((m) => !m.titleEn).map((m) => m.id), ms.items.length);
hole('Missioni', 'senza contatto', ms.items.filter((m) => !m.contact).map((m) => m.id), ms.items.length);

const w = D('weapons').items.filter((x) => x.class !== 'equipaggiamento');
// armi bianche ed esplosivi nel gioco non hanno barre (caccia del 25/11 sera, RPS/Game8/IGN/DayOne)
hole('Armi', 'senza statistiche', w.filter((x) => !['corpo-a-corpo', 'lancio'].includes(x.class) && !(x.noData || []).includes('stats') && (!x.stats || !Object.keys(x.stats).length)).map((x) => x.id), w.length);
hole('Armi', 'senza prezzo', w.filter((x) => x.price == null).map((x) => x.id), w.length);
const v = D('vehicles').items;
const nd = (x, f) => (x.noData || []).includes(f);
hole('Veicoli', 'senza dove trovarlo', v.filter((x) => !x.whereToFind && !nd(x, 'whereToFind')).map((x) => x.id), v.length);
hole('Veicoli', 'senza prezzo', v.filter((x) => !x.price && !nd(x, 'price')).map((x) => x.id), v.length);
hole('Veicoli', 'senza barre', v.filter((x) => !x.stats && !nd(x, 'stats')).map((x) => x.id), v.length);
hole('Veicoli', 'senza foto', v.filter((x) => !x.image && !x.imageUrl).map((x) => x.id), v.length);

const co = D('collectibles');
for (const c of co.categories) {
  if (!c.total) continue;
  const n = co.items.filter((i) => i.categoryId === c.id).length;
  if (n < c.total) out.push({ sezione: 'Collezionabili', cosa: `${c.name}: ${n} su ${c.total}`, n: c.total - n, totale: c.total, ids: [] });
}
const ac = D('activities').items;
const sf = ac.flatMap((a) => a.challenges || []);
hole('Progressi', 'sfide senza nome italiano', sf.filter((s) => !s.nameEn).map((s) => s.id), sf.length);
// attività che nel menu Progressi non hanno una scheda con righe proprie (caccia del 25/11 sera)
const NOMENU = new Set(['act-pesca-dettagli', 'act-zoo-dettagli', 'act-caccia-snapmatic', 'act-sconosciuti-folli', 'act-nautica', 'act-airboat', 'act-rifornimento', 'act-dirt-bike', 'act-nightlife', 'act-wrestling', 'act-appuntamenti', 'act-hiking', 'act-moto-d-acqua-jet-ski', 'act-kayak', 'act-immersioni-con-bombole-scuba', 'act-combattimenti-in-gabbia', 'act-football-americano', 'act-sfide', 'act-palestra', 'act-eventi-casuali', 'act-riviste', 'act-auto-wyman']);
hole('Attività', 'senza righe del menu (menuRows)', ac.filter((a) => !NOMENU.has(a.id) && !(a.challenges || []).length && !(a.menuRows || []).length).map((a) => a.id), ac.length);
const tr = D('trophies').items;
hole('Trofei', 'senza consiglio verificato', tr.filter((t) => !(t.guide && t.status === 'verificato')).map((t) => t.id), tr.length);
const ra = D('radio').items;
hole('Radio', 'senza scaletta', ra.filter((r) => r.genre !== 'Talk radio' && !(r.highlights || r.tracks || []).length).map((r) => r.id), ra.length);
const pois = D('districts').items.flatMap((d) => d.pois || []);
hole('Mappa', 'punti senza coordinate', pois.filter((p) => !Array.isArray(p.xy) && !p.noPoint).map((p) => p.id), pois.length);

for (const h of out.filter((h) => h.n)) {
  console.log(`${h.sezione.padEnd(15)} ${String(h.n).padStart(4)}  ${h.cosa}${h.totale ? ` (su ${h.totale})` : ''}`);
  if (all && h.ids.length) console.log('   ' + h.ids.join(' '));
}
