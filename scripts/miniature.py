"""Crea le miniature leggere delle foto già presenti in docs/assets/img, per i punti dove la foto si vede piccola
(segnaposto della mappa, cerchi dei personaggi in Home, Polaroid). Senza miniature l'iPhone caricava le foto intere:
sulla mappa erano circa 315 MB in memoria e l'app si chiudeva (segnalazione del 19/11).

Uso (dal repo, serve Pillow):  python3 scripts/miniature.py
Scrive docs/assets/img/mini/<stesso percorso>.jpg (lato lungo 160 px) e docs/assets/img/mini-m/<stesso percorso>.jpg (480 px)
solo per le foto usate in quei punti, e salta quelle già fatte. L'app prova la miniatura e, se manca, mette un'icona."""
import json, os, sys
from PIL import Image

D = 'docs/'; IMG = 'assets/img/'
def L(f): 
    d = json.load(open(D + 'data/' + f)); return d['items'] if isinstance(d, dict) else d
small, medium = set(), set()
for x in L('luoghi.json'):
    if x.get('xy') and (x.get('hero') or {}).get('local'): small.add(x['hero']['local'])
    for k in x.get('landmarks') or []:
        if k.get('xy') and k.get('local'): small.add(k['local'])
for x in L('districts.json'):
    if x.get('image'): medium.add(x['image'])
for x in L('characters.json'):
    if x.get('image'): small.add(x['image'])
# Pagina Mappa: schede dei luoghi, foto delle regioni, guida della regione (mini-m) e punti d'interesse (mini).
# Con le foto intere la pagina caricava ~256 MB all'apertura e Safari su iPhone si chiudeva (24/11).
for x in L('luoghi.json'):
    if (x.get('hero') or {}).get('local'): medium.add(x['hero']['local'])
    for k in x.get('landmarks') or []:
        if k.get('local'): small.add(k['local'])
for x in L('districts.json'):
    for g in x.get('gallery') or []:
        if isinstance(g, str): medium.add(g)
    for g in x.get('galleryX') or []:
        if g.get('src'): medium.add(g['src'])
    for q in x.get('pois') or []:
        if q.get('image'): small.add(q['image'])
# Veicoli: schede (mini-m) e righe della ricerca (mini). Con le foto intere Safari su iPhone si chiudeva (20/11).
for x in L('vehicles.json'):
    if x.get('image'): small.add(x['image']); medium.add(x['image'])

# Schede grandi (personaggi, 200-400 px sullo schermo): mini-l 720 px, nitide su iPhone e un quarto del peso (29/11)
large = set()
for x in L('characters.json'):
    if x.get('image'): large.add(x['image'])
# Armi: righe e confronto (64 px): mini
for x in L('weapons.json'):
    if x.get('image'): small.add(x['image'])

# Novità: le foto delle notizie e delle guide sono prese dai dati collegati (personaggi, regioni, luoghi) o da foto fisse in novita.js:
# schede piccole mini-m, apertura grande mini-l (29/11: la pagina arrivava a ~190 MB di foto intere)
import re
def walk(v):
    if isinstance(v, dict):
        for x in v.values(): yield from walk(x)
    elif isinstance(v, list):
        for x in v: yield from walk(x)
    elif isinstance(v, str) and v.startswith(IMG): yield v
news = set()
for f in ('news.json', 'tips.json', 'teorie.json'):
    try: news.update(walk(json.load(open(D + 'data/' + f))))
    except FileNotFoundError: pass
for f in ('characters.json', 'districts.json'):
    for x in L(f):
        if x.get('image'): news.add(x['image'])
for x in L('luoghi.json'):
    if (x.get('hero') or {}).get('local'): news.add(x['hero']['local'])
news.update(re.findall(r"assets/img/[^'\"`)]+", open(D + 'js/views/novita.js').read()))
medium |= news; large |= news
# Taglie che il codice chiede e che prima non si creavano mai (23 richieste a vuoto a ogni giro di controllo, 28/11):
# foto delle guide ai luoghi (mini-m e mini-l), marchi del Mondo e loghi della Radio usati nelle Novità (mini-m),
# foto fisse citate nelle altre viste (the-score, radio-cocoteo…), armi nelle schede grandi (mini-l)
import glob
guide = set(walk(json.load(open(D + 'data/luoghi.json')).get('guides') or []))   # solo le guide: le schede dei luoghi hanno già le loro taglie
medium |= guide; large |= guide
for f in ('brands.json', 'radio.json'):
    medium.update(walk(json.load(open(D + 'data/' + f))))
for v in glob.glob(D + 'js/views/*.js'):
    medium.update(re.findall(r"assets/img/[^'\"`)| ]+\.(?:jpg|jpeg|png|webp)", open(v).read()))
for x in L('weapons.json'):
    if x.get('image'): large.add(x['image'])
# Radio: loghi (PNG trasparenti) in mini-a, PNG 360 px con la trasparenza
alpha = set()
for x in L('radio.json'):
    if x.get('image'): alpha.add(x['image'])

def rgb(f):
    """Foto in RGB; i PNG trasparenti (loghi) si appoggiano su un fondo scuro invece di diventare neri a chiazze"""
    im = Image.open(f)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); bg = Image.new('RGB', im.size, (23, 20, 28)); bg.paste(im, mask=im.split()[3]); return bg
    return im.convert('RGB')
def make(src, folder, side, q):
    if not src.startswith(IMG): return 0
    f = D + src
    if not os.path.exists(f): return 0
    out = D + IMG + folder + '/' + os.path.splitext(src[len(IMG):])[0] + ('.png' if folder == 'mini-a' else '.jpg')
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(f): return 0
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if folder == 'mini-l':
        im = rgb(f); k = 640 / min(im.size)
        if k < 1: im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
        im.save(out, 'JPEG', quality=q, optimize=True)
    elif folder == 'mini-a':
        im = Image.open(f).convert('RGBA'); im.thumbnail((side, side), Image.LANCZOS); im.save(out, 'PNG', optimize=True)
    else:
        im = rgb(f); im.thumbnail((side, side), Image.LANCZOS); im.save(out, 'JPEG', quality=q, optimize=True)
    return 1
# Ogni foto con una miniatura ha anche le taglie più grandi: l'app sale di un gradino alla volta finché è nitida
# su quello schermo (iPhone ×3, Duo, Mac ×2), e passa all'originale solo se nemmeno 720 px bastano (29/11)
medium |= small
# mini-l solo dove servono schede grandi (personaggi, veicoli, notizie, regioni e luoghi): lato CORTO 640 px,
# così anche una foto verticale ritagliata in un riquadro largo resta nitida su iPhone (×3)
for x in L('vehicles.json'):
    if x.get('image'): large.add(x['image'])
large |= news
n = sum(make(s, 'mini', 160, 72) for s in sorted(small)) + sum(make(s, 'mini-m', 480, 76) for s in sorted(medium)) + sum(make(s, 'mini-l', 720, 80) for s in sorted(large)) + sum(make(s, 'mini-a', 360, 0) for s in sorted(alpha))
tot = sum(os.path.getsize(os.path.join(r, f)) for folder in ('mini', 'mini-m', 'mini-l', 'mini-a') for r, _, fs in os.walk(D + IMG + folder) for f in fs)
print(f'miniature nuove: {n} · in tutto {tot / 1e6:.1f} MB')
