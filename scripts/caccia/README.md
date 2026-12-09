# Giro di caccia — come si fa

**Cos'è.** Una passata a tappeto per trovare quello che manca nella guida o che è superato: otto squadre in parallelo, una per ambito, che confrontano i dati con tutto ciò che le fonti hanno pubblicato fino a quel momento. Nata il 18/11/2026 notte, quando Mike ha trovato da solo «Feels» su Flash FM e la guida non ce l'aveva: quel giro ha portato 61 trucchi, 80 sfide, 28 missioni, 37 personaggi, 221 punti d'interesse e ha scovato uno spoiler già online.

**Quando.** Ogni 12 ore finché la guida non è esaustiva (Mike, 18/11). Dal 20/11 non c'è più il promemoria programmato: il giro parte solo quando Mike lo chiede. Momenti in cui le fonti esplodono: l'uscita in America (sera del 18/11 ora italiana) e il primo weekend (21-23/11).

## MENU PROGRESSO DAL GIOCO DI MIKE (25/11 notte) — intoccabile
111 foto trascritte in `scripts/caccia/foto-progressi.md` (riepilogo in `gioco-mike.md`, «secondo invio»): nomi e testi delle 80 sfide, righe delle attività, ordine dei tesori di Kenton e testi delle bande vengono dal gioco di Mike e non si sostituiscono con le guide; nelle ricerche si usano i nomi italiani di lì. Da cercare fuori restano solo: 12 prove a tempo, droni Top Fun, 6 bande bloccate, bancomat (righe «solo dalle foto di Mike» di `completezza.mjs`). Ogni squadra riceve questa regola da `BRIEF.md`.

## DA CONTROLLARE NEI PROSSIMI GIRI (Mike, 27/11: «cercalo tu, appuntatelo»; non chiederli a lui)
- Nome del covo M7 di Hamlet: «M7 Compound» (mappa) o «Nova Auto Junkyard» (IGN, Game8)? Serve una schermata del riquadro dopo la visita.
- Weed Grow degli M7 (Lummox): 3 o 4 oggetti di valore? (Game Rant e altre due guide dicono 4.)
- Cappello: si gira con L1 e poi → sulla croce?
- **Bancomat: NON se ne parla più** (Mike, 27/11): nessun totale nel menu, tolto dal report.

## LEZIONE DEL 27/11 (Mike: «le righe in basso del report sono ferme da giorni»)
- Le righe di `completezza.mjs` si **calcolano dai dati**, mai numeri scritti a mano (erano ferme anche quando i dati erano già pieni: droni 42/42, prove a tempo 13/13). Ogni campo nuovo che una caccia riempie (`valuables`, `menuRows`, `counters`…) ha la sua riga calcolata.
- Le cose che si leggono **solo nel gioco italiano di Mike** (testi delle bande bloccate, nomi italiani delle prove, ordine dei droni) stanno nel gruppo «Solo dal gioco di Mike (fuori media)»: la caccia non le può chiudere e non devono abbassare la media.
- Il livello di dettaglio richiesto è quello delle operazioni delle bande del 27/11: **una riga per voce**, con numero, cosa/dove, fonti e «certo sì/no»; i buchi si chiudono voce per voce, non per categoria. Se Mike trova una fonte che noi non abbiamo usato, è un errore nostro: la si legge subito e si ricontrollano le voci vicine.

## LEZIONI DEL 25/11 (Mike: «cacce superficiali, ho dovuto lanciarne di mirate a mano») — valgono prima di tutto il resto
Cosa è andato storto: le squadre partivano da un TEMA («personaggi») e cercavano voci nuove; nessuno guardava i CAMPI vuoti delle voci che c'erano già. Così 99 personaggi senza foto (Kirk compreso), 287 veicoli senza foto, 78 sfide senza nome italiano e i buchi del menu Progressi sono rimasti lì finché Mike non li ha visti. E finivano in fretta: una fonte, «non trovato», avanti.
Come si fa da ora:
1. **Si parte dai buchi, non dai temi.** Primo passo di ogni giro: `node scripts/caccia/buchi.mjs --tutto`. Ogni squadra riceve la SUA lista di id da chiudere (campo per campo) oltre al compito solito, e nel rapporto dice per ciascun id: chiuso / non esiste nel gioco / non trovato con le fonti provate.
2. **Il menu del gioco è la lista di controllo.** I totali del menu Progressi (`scripts/caccia/progressi.md`) e del 100% valgono come «totale»: ogni riga sotto il 100% in `completezza.mjs` è un compito. Ogni richiesta nuova di Mike diventa una riga di `completezza.mjs` (fatto il 25/11 per Progressi e foto), così non si perde.
3. **Indici completi, non ricerche a campione.** Per ogni sezione si scorre l'indice intero di chi ha una scheda per ogni voce: PowerPyx `gta-6-all-characters/` (≈140 schede con ritratto `wp-content/uploads/gta-6-<nome>.jpg`) e le altre pagine «all …»; gtabase `gtabase.com/gta-6/characters/` e `/vehicles/`, `/weapons/`; IGN Wiki; l'API di gta.wiki (`list=allimages`, `prop=pageimages`). Prima di dire «non c'è» si confronta l'elenco intero dell'indice con il nostro.
4. **Minimo 3 fonti per buco**, elencate nel rapporto. «Non trovato» senza fonti provate = squadra da rimandare.
5. **Seconda passata di controllo**: finite le squadre, un'altra squadra riceve SOLO l'elenco dei «non trovato» e riprova con fonti diverse (anche YouTube/reel/infografiche: i reel di Lollo e le infografiche sono arrivati prima delle guide).
6. **Le foto si provano come le vedrà Mike**: alcuni siti (gtabase) bloccano il link diretto da un altro sito; si controlla nel browser (Playwright, pagina della scheda) e, se bloccano, online si usa un'altra copia e il file buono va in `scripts/immagini.json`.
7. **Fine giro**: `buchi.mjs` di nuovo e nel riepilogo a Mike il prima/dopo dei buchi, non solo le voci aggiunte.

## Procedura (coordinatore)
1. **Prima di partire**: leggi CLAUDE.md, STATO.md (sezioni 4u e successive: cosa è stato fatto e cosa manca), lancia `node scripts/completezza.mjs` per avere i numeri attuali **e `node scripts/caccia/buchi.mjs --tutto` per la lista dei buchi da dividere tra le squadre (lezione del 25/11)**.
2. **Aggiorna i compiti**: in `compiti/*.md` le righe di stato («Stato: … 56/255 …», «due ore fa nessuna guida aveva…») sono di un giro vecchio: riscrivile con i numeri di oggi e con l'elenco «ancora da fare» di STATO.
3. **Cartella di lavoro**: crea `<scratchpad>/caccia/` e copiaci `BRIEF.md` sostituendo `<CARTELLA>` con il percorso vero.
4. **Lancia le otto squadre in parallelo** (Agent, in background, modello Opus se il limite di Fable è vicino: il primo giro si è fermato tutto insieme sul limite). Prompt di ognuna: «Leggi e segui `<scratchpad>/caccia/BRIEF.md` e il tuo compito `<repo>/scripts/caccia/compiti/<nome>.md`. Il tuo nome file di uscita è `<nome>`.»
   Squadre: `musica`, `trucchi-segreti`, `missioni` (capitoli 3-5), `controllo-missioni` (Prologo e capitoli 1-2: solo controllo con due guide), `mappa-mondo`, `personaggi`, `collezionabili`, `come-si-gioca`, `arsenale`, `news` (il giro news di CLAUDE.md). Dieci in tutto dal 19/11.
5. **Quando una squadra finisce**, leggi il rapporto e controlla le scelte dubbie (nomi nuovi, «verificato» con una sola fonte, testi che citano titoli di missioni, trucchi come spazi speciali per eludere il controllo anti-spoiler: vanno tolti).
6. **Applica** tutte le squadre insieme, da repo:
   - unisci i file in uno: le update sullo stesso id di squadre diverse si sostituiscono (i campi interi: liste comprese) → guarda i doppioni prima;
   - `python3 -I scripts/caccia/prova.py <unione.json>` → «OK»;
   - `python3 -I scripts/caccia/applica.py scripts/caccia/vuoto.json <unione.json>`;
   - `python3 -I scripts/caccia/dopo.py <cartella del giro>`: porta in testa le notizie nuove, collega le immagini dei file `*-immagini.json` (voce + `scripts/immagini.json`) ed elenca ciò che resta da fare a mano;
   - file `*-togliere.json`: le cancellazioni le fai a mano (controlla i riferimenti con grep: relatedIds, GROUPS in `docs/js/views/editoriale.js`);
   - file `*-immagini.json`: metti `image` (percorso locale) + `imageUrl` (fallback) nella voce e aggiungi la riga in `scripts/immagini.json`;
   - `python3 -I scripts/caccia/codici.py`: copre con ⟦…⟧ codici, password e soluzioni degli enigmi (regola di Mike del 24/11);
   - «Da non perdere» dei capitoli (`acts[].missables`): `applica.py` non li tocca; unisci a mano i file `*-missables.json` delle squadre per `id` (vedi giro 10);
   - personaggi nuovi → aggiungili ai gruppi `GROUPS` di `editoriale.js`; missioni nuove → rinumera `order` per atto con interi.
7. **Controllo spoiler globale**: cerca in tutti i file (non missions.json) i titoli delle missioni dei capitoli ≥ 2 dentro testi con `spoilerLevel` più basso. Falsi positivi noti: Ocean Beach, Coffee Break, Tyrone, Welcome to Vice City, Sinfrontera National Bank (luoghi, persone, slogan).
8. **Rilascio** come da CLAUDE.md (versione, changelog, validazione, prova nel browser NON incatenata con `&&` al rilascio, commit, push, verifica live), poi grafico di completezza e riepilogo a Mike con le 5 cose più importanti «che ci stavamo perdendo».

## Fonti che hanno funzionato (18/11)
- **PowerPyx** — fonte n.1. L'API REST restituisce tutte le pagine GTA 6 in 3 richieste: `https://www.powerpyx.com/wp-json/wp/v2/posts?search=gta%206&per_page=100&page=1..3&_fields=slug,link,modified,title,content` (ordina per `modified` per vedere cosa è nuovo). Feed: `/feed/`. Righe «Reward:» e «Quest Giver» nelle missioni.
- **DayOne (playday.one)** — elenchi completi e firmati: armi con barre, auto/moto/barche/aerei/servizi con statistiche, equipaggiamento, trucchi, caccia (animali con habitat e arma). Indice dal feed `https://playday.one/feed/?paged=N`.
- **gta.wiki (solo API, mai gta.fandom.com)** — `Radio Stations in GTA VI` (scalette dal gioco), categorie `Characters_in_GTA_VI`, `Vehicles_in_GTA_VI`, `Businesses_in_GTA_VI`, `Real-world_people_credited_on_GTA_VI`; `list=recentchanges` per le novità.
- **GameSpot** — l'HTML blocca (403), ma i feed `https://www.gamespot.com/feeds/news/`, `/feeds/game-news`, `/feeds/mashup/` hanno il testo completo.
- **VGC** — walkthrough del capitolo 1 e guide di sistema: hub `https://www.videogameschronicle.com/guide/grand-theft-auto-6-complete-walkthrough-hub/` (feed: `/feed/`).
- **PC Gamer** — `/games/grand-theft-auto/gta-6-…` (cheats-list, mission list, criminal profile, romance, steal cars, slim-jim, snap-gun, clone-keys, military base, safe codes, save game).
- **Insider Gaming** — 100%, sfide, profili criminali, forma fisica, comandi, armi, elenco missioni (`every-chapter-story-mission-in-gta-6-game-length-explained`).
- **GTA BOOM** — walkthrough firmati con prezzi e codici (sitemap `https://www.gtaboom.com/sitemap-editorial-0.xml`), feed `/rss`.
- **Kotaku** — prove sul campo (mappa a piedi, benzina), 32 consigli senza spoiler, diretta del lancio con i segreti.
- **GamesRadar, Eurogamer, Push Square, Mashable, Rock Paper Shotgun** — conferme e seconde fonti; **The Big Lead** per i collezionabili (fermo dal 18/11 pomeriggio).
- Musica: gta.wiki (sopra), Pulse Nigeria (AfroBank), HotNewHipHop, Loudwire, Billboard (album), pagina musica di Rockstar `https://www.rockstargames.com/VI/music`.
- Italiano: GameSource.it (100%), CoPlaNet (nomi dei trofei). Nessuna fonte italiana dà ancora i titoli italiani delle missioni.

**Da scartare** (fabbriche di contenuti o dati inventati): alcasthq, techwiser, leonidaverse, gmtreks, ggexplore, gamerfuzion, ofzenandcomputing, cultr, games.gg, GameLuster, New Music Magazine (220 canzoni senza fonte), siti `*.pages.dev`, thegameswiki.com, nettoge.com. Bloccati: Everyeye (anche il feed), ProGameGuides, PSNProfiles/Exophase.

## Fonti nuove del giro del 19/11
- **IGN Wiki** (ora viva, si scarica con curl): `https://www.ign.com/wikis/gta-6/<Pagina>` — `Walkthrough`, `Optional_Missions`, `All_Chapter_1_Missables`, `Collectible_Cards` (+18 pagine dei set), `Basketball_Hoop_Locations`, `Under_the_Bridge`, `Ahol_Street_Art`, `Landmarks`, `Sculptures`, `Curiosities`, `NoFlusher_Tags`, `PeeWee_Billboards`, `WAiNK_Locations`, `Kenton%27s_Treasures`, `Book_Swaps`, `GTA_6_100_Percent_Guide`. Ancora 404: `BASE_Jumps`, `Knife_Flights`, `Stunt_Jumps`, `Fishing`. La mappa `ign.com/maps/gta-6/leonida` dà i conteggi per categoria nel `__NEXT_DATA__`; le coordinate stanno in un servizio interno: NON interrogarlo senza il permesso di Mike.
- **Eurogamer** — hub firmato dei walkthrough `https://www.eurogamer.net/gta-6-walkthrough` (capitoli 1-2 e inizio del 3; seconda fonte per le missioni), indice `https://www.eurogamer.net/feed/guides`.
- **Push Square** — `https://www.pushsquare.com/guides/gta-6-guide` (~35 guide firmate: lista di Randy, Moses, WAiNK, relitti di Kenton, consigli).
- **GamesRadar** — 22 guide «come fare» (`gamesradar.com/games/grand-theft-auto/gta-6-…`: indice della mappa, soldi, bancomat, cuffie e podcast, rifornimento e riparazioni).
- **Polygon** (trucchi con sequenze), **GameRant** (lista lunga delle canzoni: va incrociata, ha errori di stazione), **Kotaku** (diretta del lancio), **Vice Central** RSS `https://vice-central.com/feed/`, **Metacritic** (`__NUXT_DATA__` nell'HTML: voto, numero di recensioni, testate).
- **DayOne** via API REST (`https://playday.one/wp-json/wp/v2/posts?slug=…`): gang con scheda di gioco, Ammu-Nation per zona, veicoli con le 5 barre (`speed, accel, handling, offroad, strength`).
- **gta.wiki**: registro dei caricamenti per trovare i ritratti (`list=logevents&letype=upload`), miniature con `iiurlwidth=600`, categoria `Businesses_in_GTA_VI` (454 aziende), marker di gtasixmap (`…workers.dev/markers`, stesso sistema `xy` dei nostri POI).
- Da scartare (aggiunte): eGamers.io, games.gg, Music Mundial, cwibc, demokratis; Sportskeeda mai da sola.

## Dal gioco di Mike (20/11 mattina, schermate in italiano) — fonte `gioco-mike`, vale più delle guide
- **Statistiche, sezione «Progressi col partner»:** Completamento della storia (%), Tempo di gioco, Tempo nei panni di Jason / di Lucia, **Veicoli di spicco trovati 0/280**, **Varianti uniche di armi trovate 0/130**, **Abbonamenti in palestra acquistati 0/8**, Negozi scoperti (33 dopo 1h30), Officine trovate (3). Sezione **«Benessere»**: Potenziamenti della salute, Superpotenziamenti della salute. → i totali veri di «Standout» (280, non 281) e delle varianti uniche (130); le palestre sono 8 (non 9).
- **Progresso / Veicoli:** sei schede, Auto · Motocicli, quad e bici · Imbarcazioni · Velivoli · Servizio · Speciali. Le Auto hanno 9 classi; ogni classe ha una frase e «Scoperti X / Y»: **Coupé** «Auto per passeggeri, agili e compatte» 18; **Veicoli muscle** «Veicoli rumorosi, potenti e dallo stile aggressivo» 26. Le altre 7 classi e i totali delle altre schede: da chiedere a Mike o cercare.
- **Scheda del veicolo:** nome col modello prima dell'anno («Vapid Ganado '70»), frase del gioco («Muscle truck potente con profilo aggressivo e pianale lungo»), «Statistiche del modello base»: Velocità, Accelerazione, **Manovrabilità sull'asfalto**, **Manovrabilità fuoristrada**, Robustezza (0-10, un decimale), più «Valutazione» con due numeri (330 e 458 per il Ganado, icone asfalto/fuoristrada?). Le barre del Ganado coincidono con le nostre (4,7 · 5,3 · 3,6 · 4,5 · 3,0): i `stats` che abbiamo sono quelli del gioco.

## Cosa manca alla fine del giro 21 (9/12: news + barre)
Completezza 96,5% → 97,6%. News 4-9/12 (patch 01.003.001 dell'8/12, trucco della borsa della refurtiva chiuso, Game Awards il 10/12, streaming su TV Samsung, «Vice City Dreamin'»). Da fare al prossimo giro: risultati dei Game Awards (10/12) e score dei Justice (11/12).
- **Barre**: campi nuovi `noPoint` (POI senza un punto unico: catene, strade, reti, esclusi dalla riga Mappa) e `noFace` (personaggi senza volto); `noData: ["stats"]` vale anche per le armi. Patch in completezza.mjs e buchi.mjs.
- **Veicoli**: GTABase ha riscritto le schede (4-9/12): «Can Be Registered: No» per aerei, elicotteri, barche, bici, camion, servizio, industriali, emergenza, militari → `noData: price`. Restano 128 Veicoli di spicco senza prezzo (solo WAiNK), 9 prezzi di Veicoli di spicco presi da Dexerto nel giro 17 da controllare (Gold Rush Tempesta, Beer Nuts Yosemite, Spiderweb Coquette, Seafoam Picador, Freddie's Dubsta, Battler Picador, Murica Dominator, Status RSX, Black Widow Emerus), prezzi di registrazione delle auto di Wyman mai pubblicati. IGN risponde 403 (9/12).
- **Mappa**: restano 5 posti senza fonte (studio di Boobie, La Perle Market, Rent a Rack, Ray's Watersports, Grassrivers Stilt House). Wyman's World è a est di Capri (gtadb, PowerPyx, gta.wiki): `brands.json` e la pagina di Ambrosia in `luoghi.json` dicono ancora Ambrosia → da riallineare. gta6-maps.net/markers.json ora 404.
- **Personaggi**: 17 senza foto (nessun ritratto pubblicato), 9 da verificare con una sola fonte.
## Cosa manca alla fine del giro 20 (6/12: italiano e 100%)
- **100%**: le 35 voci ci sono tutte con le soglie giuste (gta.wiki, PowerPyx 30/11, IGN 4/12); `collectibles.json → cento` riscritto coi nomi del gioco e col punto del menu Progressi. Scoperte subacquee = 6 relitti di Kenton + 27 altre (Belpoint e Bobcat non contano). Pesi delle voci solo da IGN (Storia 50%, Opzionali 6%, bande 3%…): non nei dati. Da chiedere a Mike: totale delle Rapine a mano armata nel menu (91 o 109). Proposte per la Grafica: lista del 100% da spuntare collegata ai conteggi; biliardo = avversari battuti (x/7) oltre ai tavoli; le 40 gare una per una; contatori dei caveau e delle soglie di vendita al ricettatore.
- **Italiano, cosa resta in inglese**: 69 titoli di missioni opzionali/compiti (nessuna fonte italiana: servono Wikily «side missions/strangers» incollata da Mike o le sue schermate), 38/39 operazioni delle bande, 9 righe dei contatti, 52 varianti di armi, Snap Gun e Key Cloner, 27 nomi di scoperte subacquee, 9 posti di meditazione, 42 percorsi dei droni, righe dei 4 videogiochi, «Medal»/«Best Score». Canali YouTube: Safutobu e SPARTACUS GAMING traducono da sé (non valgono); nuovo valido: Fabrizio Gherardi. oEmbed di YouTube dà il titolo originale del video. Steal the Scooter: serve la schermata di Mike.
## Cosa manca alla fine del giro 19 (4/12, sei squadre)
Buchi prima → dopo: Personaggi senza foto 42 → 40 · Missioni senza titolo italiano 76 → 72 (su 204) · Veicoli senza prezzo 298 → 288, senza dove 87 → 85, senza barre 45 → 44 · Fenicotteri 120 → 125/125 · Mappa 83 → 73. Collezionabili con `xy` 1.356 → 1.625 su 1.926 (canestri 100/100, WAiNK 108/108). Completezza 96,5%.
- **News** 2-4/12 (23): port PC (richieste di rimozione Take-Two), score dei Justice l'11/12, Game Awards il 10/12 (Players' Voice), mappa di carta, numeri di Rockstar. Nessuna patch dopo la 01.003.000 del 30/11.
- **Come si gioca**: le armi si passano al partner (IGN 2/12, la patch corregge il passaggio); da non perdere nuovi: post di 1010 su Snapmatic (cap. 3), festa di Eddie Acosta (cap. 4, una sola fonte). Auto di Wyman bloccate dal cap. 4: solo PowerPyx, non confermato (avviso in `mec-bonus-edizioni` e `act-auto-wyman`). Stelle grigie: IGN «ti hanno perso di vista», noi «polizia in arrivo»: da vedere nel gioco.
- **Missioni**: `mis-president-russos-bunkers` e `mis-brainwashing` (Bermúdez, cap. 3) nuove; le 4 «Easter Egg» di gta.wiki sono i segreti già nei Trucchi (titleEn aggiunto); paga delle auto di Randy corretta (prezzo fisso 3.150-20.200 $ + premio se intatta) in 21 testi. Titolo di «Steal the Scooter»: tre versioni, serve Mike. Brainwasher 1922 in weapons.json: per VGC si prende dalla foto nel laboratorio, non alla fine.
- **Veicoli**: i prezzi dei 178 Veicoli di spicco non li ha nessuna fonte (la tabella IGN è già tutta nei dati): solo WAiNK nel gioco. Cheetah '95 e Preziosa Cheetah NON sono doppioni (Supercar vs Ultra-lusso). Bonus dell'Ultimate: si registrano e si vendono (tranne il Typhoon Squalo).
- **Posizioni**: rimasti 20 meteoriti, 7 carte, 7 stili, 1 murale, 1 rivista, fenicotteri 14/15/16/60/124/125; possibili doppioni di fenicotteri 16≈42, 15≈26, 60≈9 (da far vedere a Mike); 8 carte con la puntina su una copia diversa dalla prima del testo (1, 11, 14, 50, 53, 57, 102, 113). Sandbars: Kelly County per le fonti, `dis-capri` da noi.
- **Personaggi**: Krever non ha volto (solo cartelli); ritratti su gta.wiki senza nostra voce: Andre (Andre Ye), Crystal Skies, Rolo Cristobal, Scarlet Sun, Fabien LaRouche. Wyman's World: Port Gellhorn (gta.wiki) o Ambrosia (gtadb, gtasixmap, luoghi.json)? Emerald Springs: distretti diversi tra luoghi.json e districts.json.
## Cosa manca alla fine del giro 18 (mirato, sei squadre)
Buchi prima → dopo: Missioni con meno di 2 passi 2 → 0 (e nessuna con meno di 3 obiettivi); Missioni senza titolo italiano 71 → 76 (5 missioni opzionali nuove con titolo inglese: mis-search-the-dive-sites, mis-dunks-robbery-tips, mis-tyrones-robbery-tips, mis-no-paws-clause, mis-by-invitation-only). Collezionabili con `xy`: 0 → 1.356 su 1.921. Completezza 96,3%.
- **Edizioni**: campo `edition` = ultimate 63 · preordine 4 · gtaplus 5 (anche dentro `variants` di 4 armi, in `acts[].missables` e nella riga Wyman di progressi.json). Elenco completo con fonti: `scripts/caccia/edizioni.md`. 100% e trofei: nessun contenuto esclusivo è obbligatorio (PowerPyx «no DLC required»). Da sistemare: testi di `veh-crest-kayak` e `veh-shitzu-squalo` (descrivono l'esemplare Ultimate, ma il modello esiste anche in Standard); possibile doppione `veh-grotti-cheetah-95` / `veh-sp-grotti-preziosa-cheetah`; `mec-bonus-edizioni` dice che i veicoli bonus non si vendono, PowerPyx dice che le auto di Wyman sì. Modelli base segnati ultimate solo per GTABase (Cheetah '95, Dominator Buggy '67, Enduro '72, Transgressor '67, Deviant '72, Kit Car): se Mike li vede nel traffico, togliere `edition`.
- **Posizioni**: formula per fbrito/Open GTA 6 Map ricavata su 3.531 punti (strumenti in scratchpad pos-tools, non nel repo). Restano senza xy: canestri 95 (la fonte numera per contea), fenicotteri 81 e meteoriti 58 (guide senza coordinate), animali (nessun punto unico), 18 carte, 20 stili, 16 WAiNK, 9 murales, 9 riviste. L'API di MapGenie (`/api/v1/maps/1100/data`) è stata bloccata dai permessi: servirebbe l'OK di Mike.
- **Nomi italiani**: nessun testo del gioco trovato per operazioni (39), contatori dei contatti (9 righe), stili (80). Servono foto di Mike: lista operazioni (Mappa o Progressi › Bande), Progressi › Contatti (Bret, Donnie, Pete, Randy, Tyrone, Yasmani), nomi degli stili dal parrucchiere/tatuatore/armadio. La schermata «Operazioni illegali» in inglese del 28/11 era quasi certamente la mappa di GTABase, non il gioco.
- **Missioni**: President Russo's Bunkers e Brainwashing (solo nomi su gta.wiki), Bret's Hunting Decks (solo come attività), missioni «Easter Egg» di gta.wiki (Defeat Satan, Manhunt, Mushroom Trip, UFO Abduction), Wanted Posters e Blow Dart Kidnapping: da valutare. Paga delle auto di Randy: PowerPyx 3.150-20.200 $ ad auto, i nostri testi (act-ricettazione, Clonin' Keys) dicono 30-35.000 $.
- **Altro**: `poi-thirsty-wolf` (Ambrosia o contea di Leonard?); WKTT è parlata e senza musica (resta vuota); prezzi di Teniente Manana, Buccaneer, Sultan verificati giusti (Dexerto sbaglia sui Veicoli di spicco: non usarlo per i loro prezzi).
## Cosa manca alla fine del giro del 2/12 (giro 17: news + buchi, sei squadre)
Buchi prima: Missioni 133 senza titolo italiano · Mappa 437 senza coordinate · Veicoli 318 senza prezzo, 122 senza dove, 89 senza barre · Personaggi 45 senza foto, 19 da verificare.
Buchi dopo: Missioni 71 senza titolo italiano (solo facoltative/incarichi) · Mappa 83 (voci generiche: catene, strade) · Veicoli 298 senza prezzo (178 Veicoli di spicco: nessuna fonte), 87 senza dove, 45 senza barre · Personaggi 42 senza foto (17 senza volto), 14 da verificare. Completezza 93,8% → 96,2%.
- **Titoli italiani delle missioni**: Wikily «story» (incollata da Mike) = tutte le missioni con titolo a schermo, compresi incarichi che il menu di Mike mette tra le Opzionali (es. «Manuale di vita» nel cap. 1): la nostra divisione principale/opzionale segue il menu del gioco. Canali YouTube che giocano in italiano: IosonoOtakuman, PANZA MARANZA GAMING, Jugin Gamer, Gabe Lamar, ATLAS (controllo: stesso titolo chiedendo la pagina in inglese e in tedesco = scritto dal canale).
- **Coordinate**: conversione giusta da gta6-maps.net/GTABase/gtadb: x = 0.57130·X − 0.00003·Y + 3712.79 ; y = −0.00061·X + 0.57059·Y − 570.79 (scarto 3); da gta.wiki: x = 3.6564·X − 0.0003·Y − 3306.94 ; y = −0.0040·X + 3.6516·Y − 6405.72. La formula usata nel giro 16 per i ricettatori nuovi (Kenton, Killtelligence, Pete) era sbagliata: **ricalcolare i loro `xy`**.
- **Da sistemare**: Timeless Peculiars e Lori Scott sono a Watson Bay, non a Key Lento; Payline Loans 247 a Hamlet; Sinfrontera a Tequesta; Belville: Ambrosia (luoghi.json) o Waning Sands (districts.json)?; doppioni `poi-fleeca-4th` = `poi-banca-fleeca-washington-beach`; prezzi forse invertiti (Teniente Manana, Buccaneer) e Sultan 5.400/1.600: controllare con WAiNK.
- Missioni nuove da riempire (obiettivi): `mis-take-out-kitty-litter` («Butta la sabbietta»), `mis-randys-wish-list` («Lista dei desideri di Randy»). Missioni di gta.wiki che forse ci mancano: Pilot Pete (Hostile Takeover, Stormy Weather, Over and Out), Kyle, Kirk, Kenton «Search the Dive Sites», By Invitation Only, No Paws Clause, President Russo's Bunkers, Brainwashing, Dunk's/Tyrone's Robbery Tips.
- Fonti nuove: Dexerto wiki veicoli (indipendente da GTABase), sitemap GTABase, titoli di coda ufficiali (FULL CAST), multiplayer.it/sitemap-news.xml, feed Spaziogames/Vgmag/RockstarINTEL.
## Cosa manca alla fine del giro del 27/11 mattina (giro 15, con le infografiche di Mike)
Buchi prima:
    Personaggi        47  senza foto (su 238)\n    Personaggi         3  senza primo incontro (firstMissionId) (su 238)\n    Personaggi        35  da verificare (su 238)\n    Missioni         133  senza titolo italiano (su 191)\n    Armi               1  senza statistiche (su 71)\n    Armi               7  senza prezzo (su 71)\n    Veicoli          143  senza dove trovarlo (su 558)\n    Veicoli            1  senza foto (su 558)\n    Collezionabili    47  Fenicotteri della cocaina: 78 su 125 (su 125)\n    Collezionabili     9  Stili: 70 su 79 (su 79)\n    Mappa            440  punti senza coordinate (su 650)
Buchi dopo:
    Personaggi        45  senza foto (su 238)\n    Personaggi         3  senza primo incontro (firstMissionId) (su 238)\n    Personaggi        35  da verificare (su 238)\n    Missioni         133  senza titolo italiano (su 195)\n    Armi               1  senza statistiche (su 71)\n    Armi               7  senza prezzo (su 71)\n    Veicoli          126  senza dove trovarlo (su 593)\n    Veicoli            1  senza foto (su 593)\n    Collezionabili    37  Fenicotteri della cocaina: 88 su 125 (su 125)\n    Collezionabili     8  Stili: 71 su 79 (su 79)\n    Mappa            440  punti senza coordinate (su 650)
- Infografiche di @gta6latest (10, fatte con l'IA): soglie del 100% giuste (già in `collectibles.json → cento`), 7 scelte del capitolo 3 e 4 armi perdibili verificate e messe nelle missioni e nei «Da non perdere»; 3 comandi sbagliati nell'infografica; «assicurare le auto» non esiste.
- Seconda passata non fatta: i «non trovati» di oggi sono dati che nessuna fonte ha pubblicato (prezzi dei veicoli di spicco, posizioni degli stili, totale dei meteoriti), già cercati con 4-6 fonti. Regola: la seconda passata si fa quando la prima indica fonti non ancora provate.
- Prossimo giro, primi controlli: registro caricamenti di gta.wiki («-GTAVI-Portrait»: nuovi Andre, Crystal Skies, Rolo Cristobal senza voce da noi); confronto della Open GTA 6 Map con la copia di oggi (`caccia15/dl-col/locations.json`); feed RSS dei tre canali italiani; pagine IGN per veicolo della notte; cronologia della pagina trucchi di gta.wiki.
- Restano: 212 veicoli di spicco senza prezzo, ~126 veicoli senza posto, 37 fenicotteri, 8 stili, totale dei meteoriti (noi 113), 129 titoli italiani; da chiedere a Mike: Kenton 6 o 7 set, Preziosa Cheetah, cappello (L1 + →?), industriali 5 o 6.

## Cosa manca alla fine del giro del 26/11 mattina (giro 14, dai buchi + seconda passata)
Buchi prima:
    Personaggi        34  senza foto (su 224)
    Personaggi         9  senza primo incontro (firstMissionId) (su 224)
    Personaggi        31  da verificare (su 224)
    Missioni         133  senza titolo italiano (su 186)
    Armi               1  senza statistiche (su 71)
    Armi               8  senza prezzo (su 71)
    Veicoli          163  senza dove trovarlo (su 547)
    Veicoli            1  senza foto (su 547)
    Collezionabili    65  Fenicotteri della cocaina: 60 su 125 (su 125)
    Collezionabili    27  Stili: 52 su 79 (su 79)
    Trofei             1  senza consiglio verificato (su 55)
    Mappa            440  punti senza coordinate (su 650)
Buchi dopo:
    Personaggi        47  senza foto (su 238)
    Personaggi         3  senza primo incontro (firstMissionId) (su 238)
    Personaggi        35  da verificare (su 238)
    Missioni         133  senza titolo italiano (su 191)
    Armi               1  senza statistiche (su 71)
    Armi               7  senza prezzo (su 71)
    Veicoli          143  senza dove trovarlo (su 558)
    Veicoli            1  senza foto (su 558)
    Collezionabili    47  Fenicotteri della cocaina: 78 su 125 (su 125)
    Collezionabili     9  Stili: 70 su 79 (su 79)
    Mappa            440  punti senza coordinate (su 650)
- Primo controllo del prossimo giro: registro caricamenti di gta.wiki (`list=logevents&letype=upload`, file «-GTAVI-Portrait») per le foto dei personaggi; sitemap IGN con date (pagine per veicolo di spicco pubblicate di notte); confronto della Open GTA 6 Map (`raw.githubusercontent.com/fbritoferreira/gta6/main/public/data/locations.json`) con la copia del giro prima (ieri +1000 punti: fenicotteri, orologi, riviste, meteoriti 111 contro i nostri 76).
- Personaggi: 47 senza foto (i 16 nuovi dai titoli di coda nelle guide si vedono solo di sfuggita); ~36 nomi dei titoli di coda ancora senza ruolo noto (capitoli 4-5, incontri casuali).
- Missioni: 133 titoli italiani; i tre canali italiani sono fermi al capitolo 3 (ID per i feed RSS nel rapporto di STATO); YouTube blocca dopo ~10 richieste.
- Veicoli: 143 senza posto (traffico, polizia, aerei, barche); 178 veicoli di spicco senza prezzo (l'hub IGN ne copre 84). IGN Standout_Vehicles: `__NEXT_DATA__` con lz-string, basta curl. 12 voci IGN che non corrispondono a nostri veicoli di spicco: forse spicco mancanti (abbiamo 243, il gioco 280).
- Armi: 7 «senza prezzo» non si vendono (si raccolgono/regali): non sono buchi veri; accessori con prezzo solo per la SM-69 (Nerd's Chalk).
- Menu Progresso fuori dal gioco di Mike: prove a tempo e droni coi nomi inglesi del gioco (schermate PowerPyx), 6 bande con righe; nomi italiani e ordine dei droni solo dal gioco di Mike; bancomat probabilmente senza totale.
- Trucchi: 34 sequenze non pubblicate da nessuno; 5 nuove solo da GTA BOOM («da provare»).

## Cosa manca alla fine del giro del 25/11 sera (giro 13, il primo «dai buchi»)
Buchi prima (`buchi.mjs`):
    Personaggi        30  senza foto (su 217)
    Personaggi        76  senza primo incontro (firstMissionId) (su 217)
    Personaggi        41  da verificare (su 217)
    Missioni          16  con meno di 2 passi (su 184)
    Missioni         157  senza titolo italiano (su 184)
    Missioni           8  senza contatto (su 184)
    Armi              19  senza statistiche (su 72)
    Armi              11  senza prezzo (su 72)
    Veicoli          280  senza dove trovarlo (su 547)
    Veicoli          287  senza foto (su 547)
    Collezionabili    66  Fenicotteri della cocaina: 59 su 125 (su 125)
    Collezionabili    27  Stili: 52 su 79 (su 79)
    Progressi         78  sfide senza nome italiano (su 80)
    Attività          43  senza righe del menu (menuRows) (su 53)
    Trofei             1  senza consiglio verificato (su 55)
    Radio              1  senza scaletta (su 25)
    Mappa            440  punti senza coordinate (su 650)
Buchi dopo:
    Personaggi        34  senza foto (su 224)
    Personaggi         9  senza primo incontro (firstMissionId) (su 224)
    Personaggi        31  da verificare (su 224)
    Missioni         133  senza titolo italiano (su 186)
    Armi               1  senza statistiche (su 71)
    Armi               8  senza prezzo (su 71)
    Veicoli          163  senza dove trovarlo (su 547)
    Veicoli            1  senza foto (su 547)
    Collezionabili    65  Fenicotteri della cocaina: 60 su 125 (su 125)
    Collezionabili    27  Stili: 52 su 79 (su 79)
    Progressi         78  sfide senza nome italiano (su 80)
    Trofei             1  senza consiglio verificato (su 55)
    Mappa            440  punti senza coordinate (su 650)
- Personaggi: 34 senza foto (voci radio/podcast, solo nominati, e gli 8 nuovi che nelle guide si vedono solo di spalle o in scene osé: Dobbs, Maryam, Sasha e Samantha, Doug, Wax, Dante Fresh, Danica, Cullen) → foto di Mike o ritratti futuri di gta.wiki. `buchi.mjs` ora salta 50 personaggi che non si incontrano in missione (lista FUORI).
- Missioni: 133 titoli italiani; fonti affidabili = i tre canali YouTube italiani (PANZA MARANZA GAMING, IosonoOtakuman, Jugin Gamer), fermi a metà capitolo 3; YouTube blocca dopo ~40 richieste di fila. Canali da NON usare (traducono da sé): elenco nel rapporto missioni del giro 13 in STATO.
- Veicoli: 163 senza «dove trovarlo», quasi tutti auto del traffico senza posto fisso, polizia, aerei, barche. 235 foto sono solo su gtabase (blocca il link diretto): si vedono dopo `scarica-immagini.mjs` sul Mac.
- Armi: prezzi degli accessori non pubblicati; molotov e Flash Grenade non in vendita; tanica da confermare.
- Sfide 78 nomi italiani, ordine dei droni, bancomat: solo foto di Mike.
- Fonti nuove del giro: API mappa Dexerto (1337 punti), schede veicolo Dexerto, tabella IGN Vehicles (Playwright, apolloState lz-string), API Game8 896 (armi) e 897 (veicoli), sitemap Game8 game_1500.xml.gz, titoli di coda di Rockstar (indice completo dei personaggi: 46 nomi ancora fuori), PowerPyx «gta-6-all-<classe>».

## Cosa manca alla fine del giro del 25/11 mattina (giro 11, da ricontrollare per primo)
- **Fatto** (318 modifiche più quelle a mano, completezza 84,1% → 87,6%): **scoperte subacquee 33/33** (PowerPyx, elenco dei nomi; posizioni ricavate dalle sue mappe, «da verificare»), meteoriti 76 voci; capitolo 4 verificato con IGN (26 missioni e 26 personaggi); 3 facoltative nuove (ultima di Papa Audacity, regalo di Dre'Quan, bancomat di Yasmani); **ottava serie di «Sconosciuti e folli» = Papa Audacity** (PowerPyx); la meditazione del capitolo 1 non conta e torna nel capitolo 2 (tolta dai «Da non perdere», dal trofeo e dalla roadmap); 72 Veicoli di spicco (235/280, Fuoristrada 8/8); 8 personaggi (conduttori radio) e 23 ritratti; UFO con la guida IGN; capriola mirando: non esiste (IGN corretto); armi gratis nel capitolo 1 (`tip-armi-gratis-inizio`); garage (17 posti, 20 coi bonus); Wyman's World a Port Gellhorn (la regione «Da collocare» è vuota e ora si nasconde: `atlante.js`); Sahara; «Da non perdere» del capitolo 4 a 6 voci.
- **Missioni:** capitolo 5 con una sola fonte (IGN arriverà); Yasmani Payday Loans e furgone portavalori senza passi; titoli italiani 27/184.
- **Collezionabili:** fenicotteri 66, stili 27 (gta.wiki: orologi 34, diversi per Jason e Lucia); animali: 66 nomi sono varianti dentro voci di gruppo (scelta di struttura).
- **Arsenale:** 45 Veicoli di spicco (candidati senza classe sulla Open GTA 6 Map); equipaggiamenti 19 da noi contro 12 di PowerPyx (controllare); «Duke 1992» o «1922» (chiesto a Mike); Lifta.
- **Trucchi:** 39 sequenze; animale di «Bersagli leciti»; seconda fonte per Papa Audacity come ottava serie.

## (Storico) Cosa mancava alla fine del giro del 24/11 sera (giro 10)
- **Fatto** (268 modifiche più quelle a mano, completezza 82% → 84,1%): **«Da non perdere» dei capitoli riempiti** (capitolo 1: 8 voci, capitolo 3: 7, capitolo 4: 3, capitolo 5: 3), uniti a mano da sei squadre (`applica.py` non tocca `acts`: le squadre consegnano file `*-missables.json`/`*-atti.json` con il campo intero; si uniscono per `id`); Papa Audacity a 5 missioni; 31 ricompense; animali 189/255 (elenco IGN dei 255: tutti i nomi in guida), stili 51/79, fenicotteri 59/125; 35 Veicoli di spicco (163/280), Buckingham Volatus, Cursed Knife spostata tra le varianti dell'EDC Knife (129/130); 3 personaggi (207); TV di casa; Strike! con seconda fonte; 5 segreti; la meditazione del capitolo 1 non serve per «Mentalità positiva» (PowerPyx). Tolte 11 voci che nel gioco non esistono (5 veicoli di prima dell'uscita, 4 animali, Key Lento Store, una news doppia) e la news sulla somiglianza con Gary Plauche (caso di cronaca, nessuna conferma).
- **Missioni:** capitoli 4-5 con una sola fonte; Yasmani (bancomat, Payday Loans, furgone), regalo di Felipe senza pagina; titoli italiani 27/181; Missing Person: VGC dice che giocando in coppia si perdono solo gli occhiali (da noi anche le tre armi).
- **Collezionabili:** fenicotteri 66, stili 28, scoperte subacquee 25, meteoriti (78 sulla Open GTA 6 Map, nessun totale).
- **Arsenale:** 117 Veicoli di spicco; 19 varianti senza posto; velivoli 15/16; Fuoristrada 10/8 (Mike).
- **Fonte nuova importante:** Open GTA 6 Map `github.com/fbritoferreira/gta6` (`public/data/locations.json`, CC BY 4.0, 4.688 punti, aggiornata più di gta.wiki; **contiene codici in chiaro**: sempre ⟦…⟧). Dexerto wiki veicoli per classe; IGN `Animals` (255); Gamer Social Club (trofei giocati); VICE (perdibili per capitolo); sitemap news di IGN.

## (Storico) Cosa mancava alla fine del giro del 24/11 mattina (giro 9)
- **Fatto** (241 modifiche, completezza 81,2% → 82%): principali con passi 91/91 (Unfinished Business, The End of the Road, Protective Custody); 6 facoltative nuove (3 di Papa Audacity, Freddie, Missing Person); Tourist Trap corretta (i poliziotti uccisi pesano sul profilo di Lucia); Save for the Future con i traguardi; Collect Moses' Gift verificata; fenicotteri 50/125, stili 28/79, animali 151/255; 50 Veicoli di spicco (128/280) e classi Moto, Imbarcazioni, Servizio, Trasporto complete; Bottcher; 24 personaggi (204, 140 confermati); stazioni: 25 = 24 punti (lo scambio di NW 3rd Street conta due volte), «Manatees Stadium»; segreti nuovi (fungo di Millport, granchio Karkinos, Hyde Island, inferno); trofei In principio… e Corsia preferenziale con seconda fonte; 11 news (dati Sony, streaming cloud). **Polvere dentro il testo**: `⟦…⟧` nei dati, `inkMarks` in `spoiler.js`, `scripts/caccia/codici.py` per coprire i codici (regola di Mike).
- **Missioni:** capitoli 4-5 con una sola fonte (PowerPyx); titoli italiani 27/179; Freddie: entrate e premio diversi tra PowerPyx e VGC; Papa Audacity: bio da ricontrollare.
- **Collezionabili:** fenicotteri 75, stili 51, animali 104, scoperte subacquee 25, orologi di lusso senza posizioni.
- **Arsenale:** 152 Veicoli di spicco (API JSON di Game8: `game8.co/api/tool_structural_mappings/897.json` veicoli, `896.json` armi; Dexerto wiki veicoli); Berline 30/29 e Fuoristrada 10/8 (una o due voci di troppo: Mike); Nagasaki Dinghy e Shitzu Tropic in nessuna fonte; 2 velivoli, 1 militare; 2 varianti uniche.
- **Trofei:** 39 sequenze dei trucchi; ottava serie di «Sconosciuti e folli»; animale di «Bersagli leciti»; Strike! con una sola fonte.
- **Da chiedere a Mike:** «Key Lento Store»; colore di «Folle»; rapine per il 100% (50 o 100); classi in eccesso (Berline, Fuoristrada).
- **Fonti nuove:** API JSON di Game8; Dexerto wiki veicoli e animali; Push Square guide giocate; Gamer Social Club (trofei); Notebookcheck (bug e patch); PlayStation Blog (dati ufficiali).

## (Storico) Cosa mancava alla fine del giro del 23/11 sera (giro 8)
- **Fatto** (266 modifiche più quelle a mano, completezza 79,8% → 81,2%; applicato dopo l'ok di Mike, che ha voluto vedere prima le scoperte): patch 01.002.002 (news e Come si gioca); soldi a fine capitolo 1 (`tip-fine-capitolo-1-soldi`, `-scorta`); serie facoltative nuove: Gellhorn's Missing Tourists (capitolo 2) e Dodos Rising (capitolo 3, 4 missioni, gruppo nuovo in `editoriale.js`); **No Flushers diventata missione facoltativa del capitolo 1 `mis-final-flush` «The Final Flush»** (contatto Dr. Merle, confermato da Mike; tolta `act-no-flushers`); 7 serie su 8 di «Sconosciuti e folli»; portale per la Vice City del 2002 e serie dell'UFO nei segreti; fenicotteri 41/125, stili 25/79, riviste 27/27, animali 148/255; Veicoli di spicco 78/280; varianti 128/130; trucchi 22/61; personaggi 179 (124 confermati); Ocean Beach Marina; Arnold 10.000 $; finale con i 2 milioni (due fonti). Prologo di Lucia: Mike non è riuscito a seminare la polizia (IGN dice che si può). Tolti `poi-love-magazine`, la news doppia del Festival e la voce «Abbonamenti in palestra» dalla lista del 100% (non è tra le 35 categorie di IGN/PowerPyx; Mike: «decidi tu»).
- **Missioni:** passi di Unfinished Business e The End of the Road, Heist Plans in Place, Rafa's Kidnapping, Mall Rats; serie di Papa Audacity, Pilot Pete, Randy, Kenton, Kyle senza passi; Freddie (bunker, solo VGC); capitoli 4-5 con una sola fonte; Collect Moses' Gift da verificare; titoli italiani 27/174.
- **Collezionabili:** fenicotteri 84, stili 54, animali ~107, scoperte subacquee 25 (candidati sulla mappa di gta.wiki: KZ-59 affondato, Selkie Hole, auto del Missing Person); «Dazzle» o «Law & Litigation» come 27ª rivista; Messaggi in bottiglia (6, solo gta.wiki).
- **Arsenale:** 202 Veicoli di spicco; 2 varianti + 21 senza posto; 3 velivoli; Muck Spreader Bandito e Vapid Cuban Hermes senza classe; classe della Growler di Vanessa e della Lustrous Toros dedotte dal colore (Mike).
- **Trofei:** ottava serie di «Sconosciuti e folli»; animale di «Bersagli leciti»; seconda fonte per In principio…, Strike!, Corsia preferenziale; 39 sequenze dei trucchi.
- **Da chiedere a Mike:** stazione 25; «Key Lento Store»; profilo di Arnold risparmiato (Game8/PC Gamer dicono «Restrained»); rapine ai negozi per il 100% (50 o 100, nel menu Progresso).
- **Attenzione:** il sito di PowerPyx il 23/11 aveva il certificato HTTPS scaduto: si legge con `http://` o con WebFetch. Non forzare.
- **Fonti nuove:** guida IGN (capitolo 3, facoltative, Landmarks, patch note); Game8 (finali `/639471`, scelte `/638542`, punti di non ritorno `/638531`); GTA BOOM (soluzioni giocate del capitolo 2); Sportskeeda (soluzioni firmate, auto nei container); RPS (armi con prezzi); Dexerto wiki animali; pagine-mappa di gta.wiki (`Map:GTA_VI:_Hidden_Packages` ecc.); titoli di coda di Rockstar per il cast; VGC hub (UFO, turisti scomparsi, Freddie).

## (Storico) Cosa mancava alla fine del giro del 22/11 (giro 7)
- **Fatto** (294 modifiche, completezza 76,7% → 79,8%): principali con passi 89/91 (capitolo 4 quasi intero, capitolo 5 fino a Operation Savage Glory; punto di non ritorno del capitolo 4 spostato su Sunset; Tyrone missione a sé); capitolo 3 verificato con IGN (24 missioni); ricompense di 21 missioni dei capitoli 1-2 e 18 dei capitoli 3-5; Mr. Mangrove con tre finali e anche per Jason; Kingpin Bowling col codice 0300 (niente bombe adesive); salti 130/130, street art 117/117, animali 137/255, meditazioni 10/10 (10 punti = 18 meditazioni); cacce Snapmatic di Bret (`act-caccia-snapmatic`); 27 personaggi (155, gruppi in `editoriale.js`); 18 Veicoli di spicco (61/280); varianti uniche 127/130 con 29 posti nuovi; 10 luoghi e 8 voci Mondo; attrezzi, covi ripetibili, viaggio rapido, arresto in Come si gioca; 21 news (falsa patch del 25/11, Festival). Tolti `col-pesca-gambit-bay` (non è un animale) e `act-trunk-stream` (non esiste nel gioco).
- **Missioni:** passi di Unfinished Business, del secondo Pay Abe's Fee, di Protective Custody (oltre la scelta) e di The End of the Road; Heist Plans in Place e Rafa's Kidnapping; facoltative di Push Square (Papa Audacity, Pilot Pete, Kenton, Randy) senza passi; capitoli 4-5 con la sola fonte PowerPyx; finale con 2 milioni di risparmi (solo PC Gamer); Arnold risparmiato: PowerPyx dice che se ne va e basta (Eurogamer dava 10.000 $), da sistemare in `mis-hey-arnold`/consigli; titoli italiani 27/168.
- **Collezionabili:** fenicotteri 24/125, stili 16/79, animali 137/255 (Dexerto wiki blocca, sitemap `sitemap-game-gta-6.xml`), scoperte subacquee 8/33, 1 rivista. Pagine-mappa di gta.wiki (`Map:GTA_VI:_<Nome>`, CC BY) hanno i segni di tutte le collezioni: senza coordinate servono solo per nomi e conteggi. «8 animali unici» (PowerPyx) contro 9 Snapmatic + 2 leggendari (IGN) in `act-caccia` e nella sfida: da allineare.
- **Arsenale:** 219 Veicoli di spicco (Game8 ne ha 62; elenchi per classe solo con JS); 22 varianti senza posto (quasi tutte con il nome di un personaggio: premi di missione), 3 mancanti; prezzi IGN contro Game8 per 6 varianti (tenuto IGN); Western Searing Zombie Robber senza classe; 3 velivoli; «Kolinga .50» citata da Come si gioca non è in weapons.json.
- **Personaggi:** una ventina di comparse di PowerPyx non aggiunte (Hector, Marti, Rocco…); capitoli 4-5 con la sola fonte PowerPyx; «Kevin Kueh» o «Kevin Crumbles».
- **Trucchi e trofei:** 41 sequenze; secondo metodo per In principio…, Sfortuna forse, Strike!; le 8 serie di «Sconosciuti e folli» secondo gta.wiki (PowerPyx ne conferma 4).
- **Da chiedere a Mike:** stazione 25 (manca una «Mule City Line» a Vice City); «Ocean Beach Marina» o «Vice Beach Marina»; «Key Lento Store» (forse doppione del Mini Mart, ha un pin); colore di «Folle»; RydeMe dal capitolo 1 o 2.
- **Falsi positivi del controllo spoiler:** «Ocean Beach», «Moses», «Another Life», «Cooties» (titoli che sono anche luoghi, personaggi o brani). `prova.py` li segnala ancora: le squadre riscrivono i testi, ma «Ocean Beach Lab» è il nome di un covo.
- **Fonti nuove:** sitemap IGN con `lastmod` (capitolo 3 completo, covi, Snapmatic); PowerPyx `post-sitemap13.xml` (missioni) e `post-sitemap14.xml` (135 schede personaggio, indice `gta-6-all-characters`); Game8 sitemap `game_1500.xml.gz` (`curl -L`); gta.wiki `recentchanges`, pagine-mappa e `Strangers_%26_Freaks`; Audubon (uccelli); GTA BOOM sitemap editoriale (guide provate); feed guide di VGC ed Eurogamer; PC Gamer per le scelte del capitolo 5.

## (Storico) Cosa mancava alla fine del giro del 21/11 (giro 6)
- **Fatto in questo giro** (290 modifiche, completezza 75,6% → 76,7%): 3 soluzioni del capitolo 4 + 8 tappe brevi (principali con passi 75/91); 4 facoltative dei capitoli 1-2 corrette; 14 brani radio corretti sui titoli di coda ufficiali (`rockstargames.com/VI/credits`, si scarica con curl) e 5 cover del Rusty Anchor; riviste 26/27, Kenton con 8 siti; 4 personaggi nuovi e 7 confermati (80/128); 13 Veicoli di spicco (43/280) e 71 nomi col modello prima dell'anno in tutta la guida; tolto il martello; 11 segreti; 34/55 trofei legati alle missioni; polizia, impostazioni, profilo criminale e scorciatoie in «Come si gioca»; 14 news (vendite ufficiali Take-Two) e 21 voci Mondo.
- **Missioni:** capitolo 5 intero e le ultime 8 principali del capitolo 4 (nessuna guida); facoltative citate solo da Push Square (serie di Papa Audacity e di Pilot Pete, Kenton «Martime Disputes», Randy «¡Dale Mamba!»); «Tyrone» è una missione a sé? (chiedere a Mike); capitolo 3 con una sola fonte (VGC arriva a ~5 missioni al giorno).
- **Collezionabili:** fenicotteri 22/125, stili 12/79, animali 108/255, scoperte subacquee 8/33, 1 rivista, 5 murales 1010 (solo i nomi su GTABase), 1 salto. Meditazioni «10/18» è completa (10 punti valgono 18 meditazioni): sistemare il totale della categoria.
- **Arsenale:** Veicoli di spicco 237 (sitemap di Game8 `game_1500.xml.gz`, «Locations and Stats»); 3 velivoli; accessori arma per arma; Benefactor «Pubsta» o «Dubsta»? (Mike). Varianti uniche: elenco IGN di 123 voci (pagina `Unique_Weapon_Variants`), struttura da decidere con Mike.
- **Personaggi:** Gustavo Herrera, Liz Jackson, Kevin Kueh, Dardan (spoiler 5) senza ruolo noto; 47 da verificare.
- **Trucchi e trofei:** 41 sequenze; secondo metodo per In principio…, Sfortuna forse, Strike!; le 4 serie in più di «Sconosciuti e folli».
- **In attesa di Mike:** togliere `poi-gsm-rockrige-ammu-nation` e `poi-gsm-port-gellhorn-car-wash` (non esistono nel gioco, ma hanno un pin sulla mappa); 3 brani con il titolo di missioni (Kano «Another Life», Real Dimez «Cooties»): poi aggiunti su richiesta di Mike; `act-trunk-stream` forse da togliere; colori della resistenza (blu?) e di «Folle» (viola?); fari con uno o due tocchi di Cerchio.
- **Guida IGN letta tutta (21/11, squadra «ign», 57 modifiche):** ricompense di 33 missioni dei capitoli 1-2, 3 oggetti perdibili del capitolo 1, il settimo avversario di biliardo (Rusty Anchor), codici delle casseforti dei covi, regole pratiche (affitto del motel, Moses, pedaggio). Per rileggerla: indice completo dalla sitemap `https://www.ign.com/rss/sitemap-wikis-gta-6.xml` (211 pagine, con `lastmod`), scaricare le pagine nuove in `<cartella>/raw/` e lanciare `python3 -I scripts/caccia/ign-testo.py <cartella>`: tira fuori anche i testi dietro «Tap to Reveal» (`[[…]]`, ricompense e codici). IGN è ferma al capitolo 2. Veicoli da aggiungere (Arsenale): Vapid Smuggler Caracara (Brooks Boatworks), Vapid Truth & Justice Caracara (June Warehouse), Western Searing Zombie Robber (fine della serie di Kyle): classe da trovare.
- **Falso positivo nuovo del controllo spoiler:** «Moses» (personaggio e artisti radio).
- **Fonti nuove:** guida ufficiale IGN fatta con Rockstar (`ign.com/wikis/gta-6/`: polizia, profilo criminale, varianti uniche); titoli di coda di Rockstar; Game8 (sitemap, pagine per missione); Screenhype (riviste); Push Square (capitoli e facoltative, scoperte subacquee); sitemap di PowerPyx con date (`post-sitemap13.xml`); IGN «99 dettagli»; SEC per i numeri di Take-Two.

## (Storico) Cosa mancava alla fine del giro del 19/11 sera
- **Fatto in questo giro:** soluzioni del capitolo 4 (9 missioni), 3 facoltative nuove, cast dai titoli di coda ufficiali, tutte le voci radio (831 canzoni), carte 480/480, 35 pesci, 12 garage, 21 punti dalla mappa ufficiale, 35 nomi di veicoli, metodo di «In principio…» e «La verità è là fuori».
- **Missioni:** capitolo 5 senza soluzioni; seconda fonte per i capitoli 3-4; titoli italiani 27/168 (nessuna fonte completa).
- **Collezionabili:** fenicotteri 22/125, stili 11/79, animali 95/255, scoperte subacquee 6/33, riviste 23/27; garage 15 in guida contro 12 dichiarati: ricontare.
- **Arsenale:** veicoli confermati 180/557; armi con dati 53/72.
- **Mappa e Mondo:** punti con coordinate 213/621 (MapGenie e IGN restano in attesa del permesso di Mike); personaggi confermati 57/103; 3 stazioni radio senza scaletta.
- I dubbi aperti del pomeriggio (sotto) non sono stati ricontrollati tutti.

## (Storico) Cosa mancava alla fine del giro del 19/11 pomeriggio
- **Missioni:** soluzioni dei capitoli 3 (seconda fonte), 4 e 5: nessuna guida le ha (IGN ed Eurogamer sono fermi al capitolo 2); 11 missioni senza passi; «Mandy's Dark Secret» (IGN 404); da verificare Clock Out, Donnie's Lost Drugs, Veteran Hunted, Painkiller Supplier; chi riceve la caccia a Mr. Mangrove (PowerPyx: solo Lucia dal capitolo 2; IGN: Jason dal capitolo 1). Titoli italiani: nessuna fonte.
- **Trofei:** 4 segreti senza metodo (In principio…, Sfortuna forse, La verità è là fuori, Strike!); 41 sequenze dei trucchi.
- **Collezionabili:** fenicotteri 22/125, stili 11/79, animali 63/255 (e gli 8 di Bret), scoperte subacquee 6/33 (GameSpot ha una guida ma blocca), riviste 23/27, 5 murales 1010, 1 salto, 3 carte.
- **Arsenale:** prezzi delle armi comuni e degli accessori; auto 11-22 di Randy; barre di barche e aerei; 281 veicoli «Standout»; candidati con una sola fonte (16 auto IGN, 13 auto e 5 moto DayOne); armi dubbie ancora in elenco (martello, fucile subacqueo, stecca, mazza da minigolf, tanica).
- **Personaggi:** resto del cast (la pagina dei titoli di coda di Rockstar dà 404), 35 ritratti, schede dei capitoli 4-5.
- **Radio:** 13 loghi; scalette di The Vault e The Sniper of La Perle; «Radio La Ola» è il nome nel gioco? (solo VGC).
- **Mappa:** MapGenie ha aperto (`mapgenie.io/grand-theft-auto-6/maps/leonida`) ma le posizioni stanno nel servizio interno: serve il permesso di Mike, come per IGN; nomi di 9 palestre e 5 club; 6 operazioni delle gang; stazioni doppie.
- **Dubbi aperti:** conti correnti separati (solo GamesRadar); RydeMe dal capitolo 2 (PowerPyx, GamesRadar) o col conto in banca (VGC); Squalo solo nel capitolo 4; Arnold risparmiato vale 10.000 $ (Eurogamer) o niente (IGN); Duke 1992/1922; PD-80/PD-90.
- **Fonti nuove:** IGN Wiki `Weapons`, `Unique_Weapon_Variants`, `Vehicles` (tabelle dentro `__NEXT_DATA__ → apolloState`, compresse con lz-string), `Stunt_Jumps`, `Knife_Flights`, `BASE_Jumps`, `<Missione>_Walkthrough`, `Illegal_Operations`; GamesRadar e The Big Lead per il cast; VGC per podcast e interviste; Digital Foundry via Kotaku.

## (Storico) Cosa mancava alla fine del giro del 19/11 mattina
- **Missioni:** passi di 11 missioni (Tyrone, Get Your Wheels, Ocean Beach, Another Life, Tie Up Loose Ends, Rafa's Kidnapping, Heist Plans in Place, Starting From Zero, Taking Liberties, Unfinished Business, The End of the Road) e soluzioni vere di quasi tutti i capitoli 4-5 (16 missioni hanno solo l'obiettivo di partenza: i passi dedotti dai riassunti sono stati tolti). Seconda fonte per il capitolo 3 (oggi solo PowerPyx). Da verificare: Deposit Cash, Save for the Future, Clock Out, Donnie's Lost Drugs, Pick Up a Gun, Impounded Vehicle, Checking Out (chi è in moto). IGN elenca «Mandy's Dark Secret» e «Ring the Bell!» (capitolo 1): pagine ancora vuote. Titoli italiani: nessuna fonte.
- **Trofei:** metodo dei 5 segreti (nessuna guida); 41 sequenze dei trucchi su 61.
- **Collezionabili:** salti 24/130, voli tra i palazzi 0/40, lanci 0/25, fenicotteri 22/125, stili 11/79, animali 63/255 (e gli 8 unici di Bret), scoperte subacquee 6/33, riviste 23/27, 5 murales 1010, 3 carte senza posizione.
- **Personaggi:** 35 senza ritratto da nessuna parte (usano le iniziali); doppiatori (solo Lucia, Jason, Brian); schede di Nate, Rafa, Vinny, Raina, Kordell, Lorena (servono le guide dei capitoli 4-5).
- **Arsenale:** prezzi di pistole, mitra, fucili e accessori; nomi delle 9 armi bianche; barre di barche e aerei; auto 11-22 di Randy; i 280 veicoli «Standout». Molte immagini dei veicoli hanno ancora `imageUrl` su static.wikia.nocookie.net (Fandom): da sostituire con gta.wiki.
- **Radio:** 13 loghi; scalette di The Vault e The Sniper of La Perle; playlist ufficiali.
- **Mappa:** `xy` di ~390 POI; 6 palestre e 5 club dell'elenco IGN; 6 operazioni delle gang; stazioni forse doppie (ne abbiamo 32, PowerPyx 25, IGN 21).
- **Dubbi aperti (una versione scelta, «da verificare»):** conti correnti separati e solo il Risparmio Familiare in comune (GamesRadar); Squalo solo nel capitolo 4 (PowerPyx; Eurogamer dice «dal capitolo 4»); RydeMe dal capitolo 2 (PowerPyx) o 1 (GamesRadar); No Flusher 15 (IGN) o 23 (PowerPyx); ambulanza Declasse o Interstate; armi dei leak ancora in elenco (Coil Shocker, fucile subacqueo, AR-15, MP9).

## (Storico) Cosa mancava alla fine del giro del 18/11
Soluzioni dei capitoli 4 e 5; metodo dei 5 trofei segreti; posizioni di fenicotteri (22/125), stili (11/79), canestri (8/100), salti (24/130), sotto i ponti, voli tra i palazzi, lanci col paracadute, scoperte subacquee e set di Kenton; ~350 carte; elenco dei 255 animali; titoli italiani delle missioni; loghi di 13 stazioni radio; coordinate `xy` dei POI nuovi; prezzi delle armi comuni e potenziamenti; cast dei doppiatori (riservatezza fino al 19/11).
