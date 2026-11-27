# Copre con la polvere magica (⟦…⟧) codici, password e soluzioni degli enigmi nei dati (regola di Mike, 24/11).
# Uso, dalla radice del repo:  python3 -I scripts/caccia/codici.py        (scrive i file e stampa cosa ha coperto)
#                             python3 -I scripts/caccia/codici.py --dry  (solo elenco)
# L'app trasforma ogni ⟦…⟧ in inchiostro in linea (inkMarks in docs/js/spoiler.js). Si può rilanciare: non copre due volte.
import json, re, sys

FILES = ['collectibles', 'districts', 'missions', 'tips', 'trophies', 'weapons', 'meccaniche', 'activities',
         'characters', 'luoghi', 'brands', 'vehicles', 'comandi']
SKIP_KEYS = {'id', 'image', 'imageUrl', 'sourceUrl', 'moreSources', 'updatedAt', 'variantsSource'}
KW = re.compile(r"(?i)(codic[ei]|combinazione|cassaforte|casseforti|password|capanno|porta|si apre con|apri\b|aprire|uscito|segue|è il doppio|garage|tastierino)")
MESI = r"(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)"
# parole e frasi che sono soluzioni di enigmi
WORDS = [r'\bCLEAVES\b', r'LIFE IS PASSING ME BY', r'\bLIFEISPASSINGMEBY\b']
log = []

def tag(t):
    o = t
    for w in WORDS:
        t = re.sub(r'(?<!⟦)(' + w + r')(?!⟧)', r'⟦\1⟧', t)
    def num(m):
        if m.group(0) == '1922': return m.group(0)   # Duke 1922, Russo's 1922…: è il nome della pistola, non un codice
        s = m.start(); before = t[max(0, s - 70):s]; after = t[m.end():m.end() + 3]
        if '$' in after or re.match(r'[.,]\d', after) or t[s - 1:s] in '.$': return m.group(0)
        if not KW.search(before): return m.group(0)
        if re.search(r'\b(nel|del|dal|anno|fino al|al|' + MESI + r')\s*$', before, re.I): return m.group(0)
        return '⟦' + m.group(0) + '⟧'
    t = re.sub(r'(?<![⟦\d.,])\b\d{4,6}\b(?![⟧\d])', num, t)
    if t != o: log.append(t)
    return t

def walk(o, k=None):
    if isinstance(o, dict): return {kk: (v if kk in SKIP_KEYS else walk(v, kk)) for kk, v in o.items()}
    if isinstance(o, list): return [walk(v, k) for v in o]
    if isinstance(o, str): return tag(o)
    return o

dry = '--dry' in sys.argv
for f in FILES:
    p = f'docs/data/{f}.json'; d = json.load(open(p)); nd = walk(d)
    if nd != d and not dry: open(p, 'w').write(json.dumps(nd, ensure_ascii=False, indent=2) + '\n')
for t in log:
    for m in re.finditer(r'.{0,40}⟦[^⟧]*⟧.{0,20}', t): print('·', m.group(0))
print(len(log), 'testi con codici nuovi coperti')
