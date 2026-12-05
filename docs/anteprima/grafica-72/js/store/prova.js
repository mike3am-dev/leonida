/**
 * Modalità di prova (26/11): aggiungendo «?prova» all'indirizzo la guida si apre come un giocatore finto già entrato,
 * a metà del capitolo 1, con una banda inventata, foto, avvisi e promemoria. Serve a Mike per provare le anteprime
 * (e a far vedere la guida a un collega) senza toccare niente di vero:
 *  - i progressi finti stanno sotto chiavi a parte (`leonida:prova:…`): quelli veri non vengono né letti né scritti;
 *  - Supabase non viene mai chiamato: `cloud.js` passa tutto a `rpc()` qui sotto, che risponde con dati inventati.
 * Ogni volta che si apre la pagina la prova riparte da capo.
 */
import { db } from '../data.js';

export const PROVA = (() => { try { return new URLSearchParams(location.search).has('prova'); } catch { return false; } })();
/** Chiave di localStorage: in prova è separata da quella vera */
export const key = (k) => (PROVA ? k.replace(/^leonida:/, 'leonida:prova:') : k);

const H = 3600e3, ago = (h) => new Date(Date.now() - h * H).toISOString();
const FOTO = ['molo.jpg', 'oceandrive.jpg', 'palme.jpg', 'oceanview-notte.jpg', 'stripclub.jpg'];
export const photo = (path) => `../../assets/img/sfondi/${FOTO[(Number(String(path).match(/(\d+)/)?.[1]) || 0) % FOTO.length]}`;

if (PROVA) { try {   // prima di tutto: si entra come utente finto, e avvisi e promemoria ripartono da capo
  localStorage.setItem(key('leonida:account'), JSON.stringify({ email: 'prova@leonida.test', localAt: ago(0), pushedAt: ago(0) }));
  localStorage.removeItem(key('leonida:progress:v1')); localStorage.removeItem(key('leonida:promemoria')); localStorage.removeItem(key('leonida:admin')); localStorage.removeItem(key('leonida:nuovo:visti')); localStorage.removeItem(key('leonida:nuovo:chiuso'));
  localStorage.setItem(key('leonida:avvisi'), JSON.stringify({ at: ago(72), me: 'Mike', rank: { Mike: 1, Dada: 2, Lollo: 3, Salvo: 4 }, lastPhoto: ago(72), lastSoffiata: ago(72) }));
} catch {} }

const main = () => (db.missions || []), side = () => (db.sideMissions || []);
/** Uno stato finto: n missioni principali, s opzionali, trofei, e un po' di tutto il resto */
function make({ m, s = 0, tro = [], crime = '', hours = 0, extra = 1, edition = null }) {
  const st = { missions: {}, trophies: {}, collectibles: {}, checks: {}, counters: {}, owned: {}, discovered: {}, myVehicles: {}, crime, playHours: hours, ...(edition ? { edition } : {}) };
  main().slice(0, m).forEach((x, i) => { st.missions[x.id] = { state: 'completata', at: ago(6 + (m - i) * 9), extras: {} }; });
  side().filter((x) => x.actId === 'act-1').slice(0, s).forEach((x, i) => { st.missions[x.id] = { state: 'completata', at: ago(20 + i * 7), extras: {} }; });
  tro.forEach((id, i) => { st.trophies[id] = ago(30 + i * 20); });
  (db.collectibles || []).filter((_, i) => i % Math.round(60 / extra) === 0).forEach((c, i) => { st.collectibles[c.id] = ago(4 + i); });
  // Veicoli, come in una partita vera: una ventina scoperti in giro, tre parcheggiati nel garage, i contatori un po' più avanti
  st.checks['veh:v2'] = true;
  (db.vehicles || []).filter((v) => v.class !== 'fuori-elenco').filter((_, i) => i % Math.round(28 / extra) === 0).forEach((v, k) => { st.checks['veh:' + v.id] = ago(40); if (k % 7 === 2) st.owned[v.id] = ago(30); });
  st.counters['prog:veicoli:c:coupe'] = 3 * extra; st.counters['prog:veicoli:c:muscle'] = 5 * extra; st.counters['prog:veicoli:c:berlina'] = 4 * extra; st.counters['prog:veicoli:c:sp-retro'] = 3 * extra;
  // Armi, come in una partita vera a metà capitolo 1: nell'armadietto due pistole, un fucile a pompa, una mitraglietta e un'arma bianca;
  // scoperte di più (anche quelle raccolte e poi lasciate), con qualche variante
  const pick = (cls, n) => (db.weapons || []).filter((w) => w.class === cls).slice(0, n).forEach((w) => { st.owned[w.id] = ago(40); });
  pick('pistola', 2 * extra); pick('fucile-pompa', 1); pick('mitra', 1); (db.weapons || []).filter((w) => w.class === 'corpo-a-corpo' && w.menu !== false).slice(0, 1).forEach((w) => { st.owned[w.id] = ago(40); });
  (db.weapons || []).filter((w) => w.class === 'cecchino' || w.class === 'lancio').slice(0, 2).forEach((w) => { st.checks['arma:' + w.id] = ago(30); });   // viste e lasciate lì
  st.counters['prog:armi:fuoco'] = 5 + 4 * extra; st.counters['prog:armi:corpo'] = 3; st.counters['prog:armi:esplosivi'] = 1; st.counters['prog:armi:varianti'] = 4 + 2 * extra;
  ['wpn-binoculars', 'wpn-flashlight', 'wpn-duffel'].forEach((id) => { st.owned[id] = ago(50); });
  (db.activities || []).filter((a) => Array.isArray(a.challenges)).slice(0, 2 * extra).forEach((c, k) => c.challenges.slice(0, 4 - k).forEach((x) => { st.checks[`sfida:${c.id}:${x.id}`] = ago(25); }));
  st.checks['prog:sport:pesca'] = ago(30); st.checks['prog:sport:basket'] = ago(28); st.counters['prog:rapine:minimarket'] = 4 * extra;
  // 27/11: contatti a mano, operazioni scoperte/smantellate, contatori accanto agli elenchi
  st.checks['prog:contatti:v2'] = true; st.checks['prog:contatto:chr-brian'] = ago(40); st.checks['prog:opf:poi-gang-fishing-shacks'] = ago(20); st.checks['prog:opf:poi-gang-manatee-motel'] = ago(18);
  st.counters['prog:n:salti'] = 11 * extra; st.counters['prog:n:carte:vice-city-flamingos'] = 6 * extra;
  return st;
}

/** Lo stato del giocatore di prova: prologo fatto, capitolo 1 a metà, una missione in corso, le ore di gioco non aggiornate da un po' */
export function state(empty) {
  const pro = main().filter((x) => x.actId === 'act-0').length;
  const st = { ...empty, ...make({ m: pro + 10, s: 3, tro: ['tro-just-like-paradise'], crime: 'professionale|senza-scrupoli', hours: 14, edition: { ed: 'ultimate', pre: true, plus: false } }) };
  const next = main()[pro + 10]; if (next) { st.missions[next.id] = { state: 'in-corso', at: ago(1), extras: {} }; st.current = { ...(empty.current || {}), missionId: next.id }; }
  st.playHoursAt = ago(60); st.crimeAt = ago(60);
  st.settings = { ...(empty.settings || {}), welcomeSeen: true, nick: 'Mike', spoilerShield: true };
  st.notes = [{ id: 'n-prova', ts: ago(5), text: 'Fenicottero sul tetto del motel a Hamlet?', districtId: null, missionId: null }];
  return st;
}

const NOMI = [['Dada', { m: 24, s: 5, tro: ['tro-just-like-paradise', 'tro-paradise-lost'], crime: 'folle|violento', hours: 31, extra: 2, edition: { ed: 'ultimate', plus: true } }], ['Lollo', { m: 9, s: 8, tro: ['tro-just-like-paradise'], crime: 'senza-scrupoli', hours: 12 }],
  ['Salvo', { m: 7, s: 0, tro: [], crime: 'violento', hours: 9, edition: { ed: 'ultimate' } }], ['Gigio', { m: 3, s: 1, tro: [], crime: '', hours: 2 }]];
const shots = () => [
  { id: 'p1', nick: 'Dada', percorso: 'prova/1.jpg', didascalia: 'Alba sul molo di Key Lento', zona: 'Leonida Keys', spoiler: 0, creato: ago(5), mio: false, likes: 3, piace: false, commenti: 2 },
  { id: 'p2', nick: 'Lollo', percorso: 'prova/2.jpg', didascalia: 'Ocean Drive di sera', zona: 'Vice City', spoiler: 0, creato: ago(20), mio: false, likes: 1, piace: true, commenti: 0 },
  { id: 'p3', nick: 'Salvo', percorso: 'prova/3.jpg', didascalia: 'Non guardare se non ci sei arrivato', zona: 'Vice City', spoiler: 9, creato: ago(26), mio: false, likes: 0, piace: false, commenti: 1 },
  { id: 'p4', nick: 'Mike', percorso: 'prova/4.jpg', didascalia: 'La mia prima notte a Vice Beach', zona: 'Vice Beach', spoiler: 2, creato: ago(90), mio: true, likes: 2, piace: false, commenti: 0 }];

/** Soffiate finte (3.1): una su una missione già fatta, una che «rivela», una di un capitolo avanti, una su un'attività */
let sfMine = [];
const sfs = () => { const pro = main().filter((x) => x.actId === 'act-0').length, done = main()[pro + 4], far = main().find((x) => x.actId === 'act-3');
  return [...sfMine,
    { id: 's1', nick: 'Lollo', oggetto: (db.pois || []).find((p) => /dino golf/i.test(p.name))?.id || 'act-minigolf-zoo', testo: 'Il minigolf dei dinosauri si gioca davvero! Non è solo scenografia: entri dal cancello e parte la partita.', spoiler: 0, rivela: false, creato: ago(3), mio: false, utili: 2, utile: false, utili_settimana: 2 },
    done && { id: 's2', nick: 'Dada', oggetto: done.id, testo: 'Prima di partire passa dal negozio sul molo: dopo questa missione chiude per un bel po’.', spoiler: 1, rivela: false, creato: ago(30), mio: false, utili: 5, utile: true, utili_settimana: 5 },
    done && { id: 's3', nick: 'Salvo', oggetto: done.id, testo: 'Occhio a chi ti aspetta al ritorno: non è chi pensi.', spoiler: 1, rivela: true, creato: ago(20), mio: false, utili: 1, utile: false, utili_settimana: 1 },
    far && { id: 's4', nick: 'Dada', oggetto: far.id, testo: 'Qui conviene arrivare con il fucile di precisione già comprato.', spoiler: 3, rivela: false, creato: ago(50), mio: false, utili: 3, utile: false, utili_settimana: 3 }].filter(Boolean); };

/** Le risposte finte al posto di Supabase */
export async function rpc(fn, args) {
  await new Promise((r) => setTimeout(r, 150));
  if (fn === 'banda') return [{ nick: 'Mike', sei_tu: true, aggiornato: ago(0), progressi: {} }, ...NOMI.map(([nick, o], i) => ({ nick, sei_tu: false, aggiornato: ago(2 + i * 9), progressi: make(o) }))];
  if (fn === 'scatti_lista') return shots();
  if (fn === 'scatto_commenti') return [{ id: 'c1', nick: 'Lollo', testo: 'Che luce!', creato: ago(4), mio: false }, { id: 'c2', nick: 'Mike', testo: 'Dove l’hai fatta?', creato: ago(3), mio: true }];
  if (fn === 'scatto_piace') return true;
  if (fn === 'scatto_nuovo') return 'p-nuova';
  if (fn === 'soffiate_lista') return sfs();
  if (fn === 'soffiata_nuova') { sfMine = [{ id: 'm' + Date.now(), nick: 'Mike', oggetto: args.p_oggetto, testo: args.p_testo, spoiler: args.p_spoiler, rivela: args.p_rivela, creato: new Date().toISOString(), mio: true, utili: 0, utile: false, utili_settimana: 0 }, ...sfMine]; return 'nuova'; }
  if (fn === 'leonida_admin_ok') return args?.p_codice === 'provaprova';   // nel link di prova il codice admin è «provaprova»
  return null;   // salvataggi, modifiche, cancellazioni: in prova non succede niente
}
