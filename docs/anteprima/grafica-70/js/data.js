/**
 * Carica i JSON dei contenuti e li mette in relazione.
 * L'interfaccia legge da qui e basta: nessun contenuto vive nel codice.
 */
const FILES = ['meta', 'missions', 'districts', 'collectibles', 'activities', 'characters', 'radio', 'brands', 'tips', 'vehicles', 'weapons', 'news', 'trophies', 'luoghi', 'teorie', 'meccaniche', 'progressi', 'promemoria', 'comandi', 'recap', 'dritte', 'scuola-foto'];

export const db = {
  meta: null,
  acts: [], missions: [], districts: [], collectibles: [], collectibleCategories: [],
  activities: [], characters: [], radio: [], brands: [], tips: [], vehicles: [], weapons: [], news: [], trophies: [], pois: [], luoghi: [], guide: [], teorie: [], meccaniche: [],
  byId: new Map(),
  ready: false,
};

export async function loadAll() {
  const results = await Promise.all(FILES.map(async (name) => {
    const res = await fetch(`data/${name}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Non riesco a leggere data/${name}.json (${res.status})`);
    return [name, await res.json()];
  }));
  const raw = Object.fromEntries(results);

  db.meta = raw.meta;
  db.acts = raw.missions.acts || [];
  db.actsNote = raw.missions.actsNote || '';
  db.synopsis = raw.missions.synopsis || '';
  db.actsExtras = raw.missions.actsExtras || [];
  // La storia è la sequenza delle missioni principali; facoltative e «compiti» stanno a parte e non bloccano niente
  const allMissions = raw.missions.items || [];
  db.missions = allMissions.filter((m) => !m.optional && !m.kind);
  db.sideMissions = allMissions.filter((m) => m.optional || m.kind);
  db.districts = raw.districts.items || [];
  db.collectibleCategories = raw.collectibles.categories || [];
  db.collectibles = raw.collectibles.items || [];
  db.cento = raw.collectibles.cento || [];
  db.activities = raw.activities.items || [];
  db.progressi = raw.progressi?.tree || [];
  db.punteggio = raw.progressi?.score || [];
  db.promemoria = raw.promemoria?.items || {};
  db.comandi = raw.comandi || { contesti: [], items: [] };
  db.recap = raw.recap?.items || {};
  db.dritte = raw.dritte || { gruppi: [], items: [] };
  db.scuolaFoto = raw['scuola-foto'] || { lezioni: [] };
  // foto.json (menu completo, ricette, profili) lo prepara la Caccia: facoltativo, se manca non si rompe niente
  fetch('data/foto.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) { db.foto = j; if (location.hash.startsWith('#/foto')) document.dispatchEvent(new CustomEvent('leonida:rerender')); } }).catch(() => {});
  (db.dritte.items || []).forEach((d) => { d._type = 'dritta'; d.spoilerLevel = d.spoilerLevel ?? 0; });
  db.characters = raw.characters.items || [];
  db.radio = raw.radio.items || [];
  db.brands = raw.brands.items || [];
  db.tips = raw.tips.items || [];
  db.vehicles = raw.vehicles.items || [];
  db.vehicleGroups = raw.vehicles.groups || [];
  db.weapons = raw.weapons.items || [];
  db.trophies = raw.trophies.items || [];
  db.roadmap = raw.trophies.roadmap || [];
  db.news = (raw.news.items || []).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  // Schede dei luoghi e guide (gtasixmap.com, tradotte): id derivato dallo slug
  db.luoghi = (raw.luoghi.items || []).map((l) => ({ ...l, id: 'luogo-' + l.slug, name: l.name, status: /Confermato/.test((l.badges || []).join(' ')) ? 'verificato' : 'da-verificare', source: 'community', spoilerLevel: 0, example: false }));
  db.teorie = (raw.teorie?.items || []).map((t) => ({ ...t, verdict: t.status, status: 'da verificare' }));
  db.guide = (raw.luoghi.guides || []).map((g) => ({ ...g, id: 'guida-' + g.slug, status: 'da-verificare', source: 'community', spoilerLevel: 0, example: false }));
  // i punti segnati `menu: false` (doppioni, voci che il gioco non ha) non vanno sulla Mappa né negli elenchi dei luoghi (caccia 16)
  db.districts.forEach((d) => { if (d.pois) d.pois = d.pois.filter((x) => x.menu !== false); });
  db.pois = db.districts.flatMap((d) => (d.pois || []).map((p) => ({ ...p, districtId: d.id, status: p.status || d.status, source: p.source || d.source, spoilerLevel: p.spoilerLevel ?? 0, example: p.example ?? d.example })));

  db.meccaniche = raw.meccaniche?.items || [];
  db.byId.clear();
  const tag = (list, type) => list.forEach((it) => { it._type = type; db.byId.set(it.id, it); });
  tag(db.acts, 'act'); tag(db.missions, 'mission'); tag(db.sideMissions, 'mission'); tag(db.districts, 'district');
  tag(db.collectibles, 'collectible'); tag(db.activities, 'activity'); tag(db.characters, 'character');
  tag((db.comandi.items || []).filter((c) => c.tasto && c.tasto !== '—' && c.azione), 'comando');
  tag(db.radio, 'radio'); tag(db.brands, 'brand'); tag(db.tips, 'tip'); tag(db.collectibleCategories, 'category'); tag(db.vehicles, 'vehicle'); tag(db.weapons, 'weapon'); tag(db.news, 'news'); tag(db.trophies, 'trophy'); tag(db.pois, 'poi'); tag(db.luoghi, 'luogo'); tag(db.guide, 'guida'); tag(db.teorie, 'teoria'); tag(db.meccaniche, 'mechanic');

  const byOrder = (a, b) => actNum(a.actId) - actNum(b.actId) || (a.chapter || 0) - (b.chapter || 0) || (a.order || 0) - (b.order || 0);
  db.missions.sort(byOrder); db.sideMissions.sort(byOrder);
  db.ready = true;
  return db;
}

export function actNum(actId) { return db.acts.find((a) => a.id === actId)?.number ?? 99; }
export function byId(id) { return db.byId.get(id); }

/** Filtra via le voci ESEMPIO quando l'utente le ha nascoste */
export function visible(list, showExamples) {
  return showExamples ? list : list.filter((x) => !x.example);
}

export const TYPE_LABEL = {
  mission: 'Missione', district: 'Regione', collectible: 'Collezionabile', activity: 'Attività',
  character: 'Personaggio', radio: 'Radio', brand: 'Marchio', tip: 'Consiglio', act: 'Capitolo', category: 'Categoria', vehicle: 'Veicolo', weapon: 'Arma', poi: 'Luogo', news: 'Novità', trophy: 'Trofeo', luogo: 'Scheda luogo', guida: 'Guida', teoria: 'Teoria', mechanic: 'Come si gioca', dritta: 'Dritta', comando: 'Comando',
};
export const TYPE_ROUTE = {
  mission: (it) => `/missioni/${it.id}`, district: (it) => `/atlante/${it.id}`,
  collectible: (it) => (it.id.startsWith('lmk-') ? '/mappa' : `/collezionabili?cat=${it.categoryId}&apri=${it.id}`),
  activity: (it) => `/meccaniche?att=${it.id}`, character: (it) => `/personaggi/${it.id}`,
  radio: (it) => `/cultura/${it.id}`, brand: (it) => (['Colonna sonora', 'Musica'].includes(it.category) ? `/cultura/${it.id}` : `/mondo/${it.id}`), tip: (it) => `/news/${it.id}`,
  act: (it) => `/missioni?atto=${it.id}`, category: (it) => `/collezionabili?cat=${it.id}`,
  comando: (it) => `/comandi?id=${it.id}`,
  dritta: (it) => `/dritte?id=${it.id}`,
  trophy: (it) => `/trofei?q=${encodeURIComponent(it.name)}`,
  mechanic: (it) => `/meccaniche/${it.id}`, vehicle: (it) => `/veicoli/${it.id}`, weapon: (it) => `/armi/${it.id}`, news: (it) => `/novita/${it.id}`, poi: (it) => `/mappa?punto=${encodeURIComponent('poi:' + it.id)}`,
  luogo: (it) => `/mappa/luogo/${it.slug}`, guida: (it) => `/news/${it.id}`, teoria: (it) => `/news?tipo=teorie`,
};
