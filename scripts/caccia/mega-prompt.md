# MEGA PROMPT — missioni opzionali di GTA VI in italiano

Copia tutto quello che sta sotto la riga «INIZIO PROMPT» e incollalo in Gemini, ChatGPT, Grok (e nelle altre AI), una alla volta, in una chat nuova. Se l'AI ha la ricerca sul web o la «ricerca approfondita» (Deep Research), attivala. Poi salva la risposta (copia il testo, oppure esporta in PDF) e passala alla chat Caccia.

---------------------------------------------------------------- INIZIO PROMPT

Sei un ricercatore molto preciso. Ti chiedo un lavoro di verifica sul videogioco **Grand Theft Auto VI** (Rockstar Games, uscito il 19 novembre 2026 su PS5 e Xbox Series X|S), giocato con **lingua del gioco in italiano**. Serve per una guida personale. L'errore più grave che puoi fare è **inventare**: preferisco cento caselle vuote a un solo titolo inventato.

## Cosa ti chiedo

Per ognuna delle 113 missioni **opzionali** elencate nella tabella in fondo (sono missioni secondarie, incarichi dei contatti, «Sconosciuti e folli» e piccoli compiti; non le missioni principali della storia), mi servono due cose:

**1. Il titolo ITALIANO ufficiale, quello che compare nel gioco italiano.**
- Vale SOLO se l'hai visto in una fonte che mostra il gioco in italiano: un video di qualcuno che gioca con il gioco in italiano (titolo della missione a schermo, nel menu Progresso › Missioni › Opzionali, nel telefono, nella mappa), una schermata, una guida italiana che riporta il testo del gioco, la wiki italiana Wikily (wikily.gg/it/gta-6), un elenco trofei italiano.
- NON vale: tradurre tu il titolo inglese; il titolo tradotto in automatico da YouTube (YouTube traduce i titoli dei video stranieri: controlla che il canale sia italiano e giochi in italiano); siti che traducono a macchina (per esempio GTABase in italiano); un youtuber italiano che si inventa il titolo del video (controlla che coincida con quello a schermo).
- Se non lo trovi con certezza scrivi **NON TROVATO**. Se lo trovi in una sola fonte, scrivilo ma segna «1 fonte».
- Attenzione ai giochi di parole: alcuni titoli italiani non sono traduzioni letterali (esempio vero: «Buck Me» → «Tasche buckate», «Lawyer Up» → «Meglio sentire un avvocato», «Watch It» → «L'orologio fa il monaco»).

**2. Una riga di ANTEPRIMA in italiano, scritta da te.**
- Serve a far riconoscere la missione a chi l'ha già giocata, prima di aprire la scheda: «ah, è quella!».
- Massimo **15 parole**. Dice **chi** incontri o per chi lavori, **dove** e **che cosa fai all'inizio**.
- **NIENTE SPOILER**: niente finale, niente colpi di scena, niente chi muore o chi tradisce, niente nomi di altre missioni. Descrivi l'inizio, non come va a finire.
- Esempio di riga buona: «Un professore eccentrico ti coinvolge nella sua indagine sugli sciacquoni dei bagni pubblici.»
- Esempio di riga sbagliata (spoiler): «Scopri che dietro gli sciacquoni c'è il governo e alla fine il professore ti tradisce.»
- Se non sai di che missione si tratta, scrivi «NON SO» invece di indovinare.

## Come rispondere

Rispondi con **una sola tabella**, dentro un blocco di codice, in formato CSV separato da punto e virgola, con QUESTE colonne nell'ordine e una riga per ogni codice (tutte e 113, anche quelle che non trovi):

```
codice;titolo_inglese;titolo_italiano;fonti_titolo;sicurezza;anteprima;fonte_anteprima
```

- **codice**: quello della tabella (M001…M113), identico.
- **titolo_italiano**: il titolo trovato, oppure NON TROVATO.
- **fonti_titolo**: il link (URL completo) dove l'hai visto, e se è un video anche il minuto (es. «https://youtu.be/xxxx?t=754»). Più link separati da spazio.
- **sicurezza**: ALTA (due fonti italiane indipendenti, o una schermata del menu del gioco), MEDIA (una sola fonte), BASSA (indizio indiretto), oppure vuoto se NON TROVATO.
- **anteprima**: la riga di massimo 15 parole, oppure NON SO.
- **fonte_anteprima**: il link da cui hai capito di che missione si tratta (una guida, un walkthrough, una wiki).

Dopo la tabella aggiungi solo:
- quante righe hai con titolo italiano trovato e quante con sicurezza ALTA;
- le fonti italiane che ti sono state più utili (canali YouTube, siti, wiki).

Non scrivere altro, non riassumere la trama, non aggiungere missioni che non sono nella tabella. Se nella tabella c'è già un «titolo italiano che abbiamo», controllalo: se è giusto ricopialo con la tua fonte, se è sbagliato metti quello giusto e scrivi «CORRETTO» in sicurezza.

## Le 113 missioni

Colonne: codice · capitolo (1-5) · titolo inglese ufficiale · contatto / chi ti dà la missione · titolo italiano che abbiamo già (da confermare; vuoto = non lo sappiamo).

| codice | cap. | titolo inglese | contatto | titolo italiano che abbiamo |
|---|---|---|---|---|
| M001 | 1 | Get Shirley's Rum | Shirley Baker | Prendi il rum di Shirley |
| M002 | 1 | Steal the Scooter | Shirley Baker |  |
| M003 | 1 | Search for the Skunk Ape | Kirk | Cerca la scimmia skunk |
| M004 | 1 | Catch a Bigger Fish | Cal Hampton | Pesca un pesce più grande |
| M005 | 1 | Search for Tree Effigies | Kirk | Cerca le effigi sugli alberi |
| M006 | 1 | Pick Up Groceries | Lucia Caminos |  |
| M007 | 1 | Buy Flowers | Lucia Caminos |  |
| M008 | 1 | Buy Lucia a Necklace | Lucia Caminos |  |
| M009 | 1 | Get The Chop | Lucia Caminos |  |
| M010 | 1 | If the Clothes Fit | Andy Lee-Scott |  |
| M011 | 1 | Deposit Cash Into BuckMe | app BuckMe |  |
| M012 | 1 | Save for the Future | app BuckMe |  |
| M013 | 1 | Find the Lost Drugs | Cal Hampton | La droga smarrita |
| M014 | 1 | Building a Life | Lucia Caminos | Manuale di vita |
| M015 | 1 | Clock Out | Lucia Caminos |  |
| M016 | 1 | Ring the Bell! | Cal Hampton | Suona il campanello! |
| M017 | 1 | Donnie's Lost Drugs | Brian Heder |  |
| M018 | 1 | The Final Flush | Dr. Merle | L'ultimo sciacquone |
| M019 | 1 | Retest Freddie's Defenses | Freddie |  |
| M020 | 1 | Scarlet Sun | Scarlet |  |
| M021 | 1 | Check in with Kenton | Kenton Rees |  |
| M022 | 1 | Search the Dive Sites | Kenton Rees |  |
| M023 | 2 | Take Care of Jason | Jason Duval |  |
| M024 | 2 | Overnight Charges | Linda | Tariffa notturna |
| M025 | 2 | Pick Up a Gun | Lucia Caminos |  |
| M026 | 2 | New Look | Lucia Caminos |  |
| M027 | 2 | How Do I Look? | Lucia Caminos |  |
| M028 | 2 | Painkiller Supplier | Dunk Porter |  |
| M029 | 2 | Check Out McKittrick Farm | Kyle McKittrick |  |
| M030 | 2 | Behind on Payments | Linda | Pagamenti arretrati |
| M031 | 2 | Steal Vehicles for Moses | Moses «Mo» Watkins |  |
| M032 | 2 | Collect Moses' Gift | Moses «Mo» Watkins |  |
| M033 | 2 | Collect Chemicals for Kyle | Kyle McKittrick | Prendi i prodotti chimici per Kyle |
| M034 | 2 | Help Kirk Find Mr. Mangrove | Kirk | Aiuta Kirk a trovare Mr. Mangrove |
| M035 | 2 | Thrillbillies | Billy | Fangoterapia |
| M036 | 2 | Twist Wrist, Smash, Grab | Billy | Rapina a manetta |
| M037 | 2 | Hit Avery Pawn | Lucia Caminos |  |
| M038 | 2 | Hit Kingpin Bowling | Lucia Caminos |  |
| M039 | 2 | Impounded Vehicle | Lucia Caminos |  |
| M040 | 2 | Prepare for Vice City | Lucia Caminos |  |
| M041 | 2 | Veteran Hunted | Bret Vogel | Veterani di caccia |
| M042 | 2 | Gellhorn's Missing Tourists | Kelly County Tip Line |  |
| M043 | 2 | Missing Person | Kelly County Tip Line |  |
| M044 | 3 | Get Your Wheels | Nessuno: la trovi da sola nell'elenco delle missioni |  |
| M045 | 3 | Join a Street Race | Yago Jiménez |  |
| M046 | 3 | Take Out Kitty Litter | Tyrone Russo | Butta la sabbietta |
| M047 | 3 | Send Money to Lorena | Lorena | Invia soldi a Lorena |
| M048 | 3 | Encrypted Hard Drive | Cal Hampton |  |
| M049 | 3 | Buddy? | Kyle |  |
| M050 | 3 | Yasmani's Jewelry Jobs | Yasmani Cabrera |  |
| M051 | 3 | Bumper to Bumper | Yago Jiménez | Da paraurti a paraurti |
| M052 | 3 | Send More Money to Lorena | Lorena |  |
| M053 | 3 | Climbing the Cellerichain | Andy | Scalare la Celleriscala |
| M054 | 3 | Pay the Cellerica Fee | Andy |  |
| M055 | 3 | Peach! | Andy | Pesca! |
| M056 | 3 | Read the Label | Andy |  |
| M057 | 3 | Puff Puff Pass | Andy | Svapa che ti passa |
| M058 | 3 | Randy's Wish List | Randy Kozlov | Lista dei desideri di Randy |
| M059 | 3 | ¡Dale Mamba! | Randy Kozlov |  |
| M060 | 3 | Raul's Next Job | Raul Bautista |  |
| M061 | 3 | Race Against Yago | Yago Jiménez | Gara contro Yago |
| M062 | 3 | Heist Planning | Raul Bautista |  |
| M063 | 3 | Mall Rats | Billy | Shopping sfrenato |
| M064 | 3 | The Impaler | Billy | La Impaler |
| M065 | 3 | Hometown Heroes | Billy | Eroi della città |
| M066 | 3 | Brother to Brother | Yago Jiménez | Da fratello a fratello |
| M067 | 3 | Spin On This | Tyrone Russo | Centrifugami questo |
| M068 | 3 | Sisters of the Sea | Rosebud | Sorelle del mare |
| M069 | 3 | Bring Out the Chimp | Noah | Fuori lo scimpanzé |
| M070 | 3 | Twin Flames | Tyler | Il fuoco della rivoluzione |
| M071 | 3 | Dodo, Rise! | Yvonne | Dodo alla riscossa! |
| M072 | 3 | The Unknown Stuntman | Papa Audacity |  |
| M073 | 3 | Trial by Tire | Papa Audacity | Il battesimo dell'asfalto |
| M074 | 3 | Quit Your Job, Sell Your House | Papa Audacity | Molla il lavoro, vendi la casa |
| M075 | 3 | AudaCity Stunts | Papa Audacity | Acrobazie per Audacity |
| M076 | 3 | Catching a Whale | Papa Audacity |  |
| M077 | 3 | The Audacity | Papa Audacity | La fortuna aiuta Audacity |
| M078 | 3 | Maritime Dispute | Kenton Rees | Dispute marittime |
| M079 | 3 | Mansion Thrax | Randy Kozlov |  |
| M080 | 3 | Delivery Day | Randy Kozlov | Giorno della consegna |
| M081 | 3 | Collect the Tempesta | Randy Kozlov |  |
| M082 | 3 | Yasmani's Payday Loan Jobs | Yasmani Cabrera |  |
| M083 | 3 | Steal the Gold Blammer | Yasmani Cabrera |  |
| M084 | 3 | Dunk's Robbery Tips | Dunk Porter |  |
| M085 | 3 | Tyrone's Robbery Tips | Tyrone Russo |  |
| M086 | 3 | No Paws Clause | Chase |  |
| M087 | 3 | By Invitation Only | Nessuno: parte da sola se ti arrendi alla polizia di Capri |  |
| M088 | 3 | President Russo's Bunkers | José Bermúdez (memoriale Friends of Freedom, Downtown Vice City) |  |
| M089 | 3 | Brainwashing | José Bermúdez (memoriale Friends of Freedom, Downtown Vice City) |  |
| M090 | 4 | Pool Day | Lucia Caminos |  |
| M091 | 4 | The Last Mile: Passing the Torch | Pete «Pilot Pete» Wozniak | L'ultimo miglio: passare il testimone |
| M092 | 4 | The Last Mile: Backseat Pilot | Pete «Pilot Pete» Wozniak |  |
| M093 | 4 | Pete's Deliveries | Pete «Pilot Pete» Wozniak |  |
| M094 | 4 | It's A Date! | Nessuno: si segna da sola sulla mappa |  |
| M095 | 4 | Pay Abe's Fee | Abe Gonzalez |  |
| M096 | 4 | Bad Driver! | Andrea |  |
| M097 | 4 | Attend Eddie Acosta's Party | Eddie Acosta | La festa di Eddie Acosta |
| M098 | 4 | Dre'Quan's Gift | Dre'Quan Priest | Regalo di Dre'Quan |
| M099 | 4 | Blood Sweat and Gear | Nathan «Nate» Bozer | Sangue, sudore e bombe |
| M100 | 4 | Yasmani's ATM Jobs | Yasmani Cabrera |  |
| M101 | 4 | Call Nate | Nathan «Nate» Bozer |  |
| M102 | 4 | Nate Will Be in Touch | Nathan «Nate» Bozer |  |
| M103 | 4 | Rafa's Kidnapping | Abe Gonzalez |  |
| M104 | 4 | This is a Free Call From… | Shayna |  |
| M105 | 4 | Heist Plans in Place | Raul Bautista |  |
| M106 | 4 | Tie Up Loose Ends | Nessuno: si apre da sola nell'elenco delle missioni |  |
| M107 | 4 | That's Where The Money Is… | Yasmani Cabrera | Il profumo dei soldi |
| M108 | 4 | Call Valentina Back | Valentina |  |
| M109 | 4 | Yasmani's Bank Jobs | Yasmani Cabrera |  |
| M110 | 4 | Tail the Security Van | Yasmani Cabrera |  |
| M111 | 5 | Honest Abe | Abe Gonzalez | Abe l'onesto |
| M112 | 5 | Unfinished Business | Abe Gonzalez |  |
| M113 | 5 | Pay Abe's Fee | Abe Gonzalez |  |

---------------------------------------------------------------- FINE PROMPT
