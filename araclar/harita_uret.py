"""OSM ham verisini (veri/genis-*.json) oyunun okuduğu bölge dosyalarına çevirir.
Çalıştır: python araclar/harita_uret.py   Çıktı: docs/harita/index.json + <bolge>.json
Koordinat: metre; x doğu, y kuzey; başlangıç noktası ORIGIN."""
import json, math, re, collections
from pathlib import Path
KOK = Path(__file__).resolve().parent.parent
ORIGIN = (51.76625, 19.4752)
MX = 111320 * math.cos(math.radians(ORIGIN[0])); MY = 111250
ANA = (51.7500, 19.4495, 51.7825, 19.5010)   # istenen alan + kenar payı
EK = (51.7475, 19.4405, 51.7560, 19.4495)    # Basecamp 2 için batı eki
MAN = (51.7725, 19.4378, 51.7838, 19.4500)    # Manufaktura eki
# sıra önemli: ilk uyan bölge alır (güney, batı, kuzey, doğu)
BOLGELER = [
 ('manufaktura', 'Manufaktura', (51.7755, 19.4370, 51.7840, 19.4515)),
 ('yurtlar', 'Lumumbowo: Yurtlar', (51.7775, 19.4885, 51.7830, 19.5020)),
 ('kampus', 'Üniversite Kampüsü', (51.7725, 19.4805, 51.7830, 19.5020)),
 ('rewolucji', 'Rewolucji: Basecamp 1', (51.7725, 19.4620, 51.7830, 19.4805)),
 ('plac-wolnosci', 'Plac Wolności', (51.7725, 19.4370, 51.7830, 19.4620)),
 ('piotrkowska', 'Piotrkowska: Gece Hayatı', (51.7635, 19.4490, 51.7725, 19.4640)),
 ('fabryczna', 'Fabryczna', (51.7635, 19.4640, 51.7725, 19.4805)),
 ('dogu', 'Doğu Mahallesi', (51.7635, 19.4805, 51.7725, 19.5020)),
 ('politechnika', 'Politechnika: Indeks ve Basecamp 2', (51.7470, 19.4400, 51.7565, 19.4560)),
 ('piotrkowska-guney', 'Piotrkowska Güney', (51.7490, 19.4490, 51.7635, 19.4660)),
 ('ksiezy-mlyn', 'Księży Młyn', (51.7490, 19.4660, 51.7635, 19.5020)),
]
# Nevzatcan'ın saydığı yerler: ad, OSM kimliği, tür
OZEL = [
 ('Basecamp 1', 'w122355291', 'yurt'), ('Basecamp 2', 'w989434451', 'yurt'),
 ('Prywatka', 'n7700332796', 'gece'), ("Lordi's", 'n2056467628', 'gece'),
 ('Pub Biblioteka', 'n1913414387', 'gece'), ('El Cubano', 'n5752716172', 'gece'),
 ('Indeks', 'n2881409357', 'gece'),
 ('Üniversite Kütüphanesi (BUŁ)', 'w103526315', 'okul'), ('Filoloji Fakültesi', 'w284457369', 'okul'),
 ('Lidl Pomorska', 'w136107334', 'market'), ('Lidl Konstytucyjna', 'w1010287282', 'market'),
 ('Biedronka Tamka', 'w114648648', 'market'), ('Biedronka Pomorska', 'w105636090', 'market'),
 ("Manufaktura", 'w174638513', 'market'),
 ('Manekin', 'n1360232267', 'kafe'), ('The Brick Coffee Factory', 'n7101642149', 'kafe'), ('Czupito', 'n11691200097', 'gece'),
]
def icinde(la, lo, b): return b[0] <= la <= b[2] and b[1] <= lo <= b[3]
def alan_ici(la, lo): return icinde(la, lo, ANA) or icinde(la, lo, EK) or icinde(la, lo, MAN)
def xy(la, lo): return (round((lo - ORIGIN[1]) * MX, 1), round((la - ORIGIN[0]) * MY, 1))
def ll(x, y): return y / MY + ORIGIN[0], x / MX + ORIGIN[1]
def bolge(la, lo): return next((k for k, _, b in BOLGELER if icinde(la, lo, b)), None)
# Yol ve ray oyun alanının biraz dışına taşar; batıda Gdańska-Żeromskiego tramvayı alandan çıkıp geri girdiği için oradaki şerit de alınır
PAY = .0011; BATI = (51.7540, 19.4462, 51.7735, 19.4495)
def yol_alani(la, lo): return any(icinde(la, lo, (b[0]-PAY, b[1]-PAY*1.6, b[2]+PAY, b[3]+PAY*1.6)) for b in (ANA, EK, MAN)) or icinde(la, lo, BATI)
def yol_bolge(la, lo):
    if not yol_alani(la, lo): return None
    def uzak(b): return math.hypot(max(b[0]-la, 0, la-b[2])*MY, max(b[1]-lo, 0, lo-b[3])*MX)
    return bolge(la, lo) or min(BOLGELER, key=lambda k: uzak(k[2]))[0]
def sik(G, adim):
    """Uzun parçaları böler ki bölge ve alan sınırında yolun ucu kaybolmasın."""
    par = [G[0]]
    for a, b in zip(G, G[1:]):
        n = max(1, math.ceil(math.dist(xy(*a), xy(*b)) / adim))
        par += [(a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n) for i in range(1, n)] + [b]
    return par
def sade(p, tol):
    """Douglas-Peucker"""
    if len(p) < 3: return p
    (ax, ay), (bx, by) = p[0], p[-1]; L = math.hypot(bx-ax, by-ay); en, ei = 0, 0
    for i in range(1, len(p)-1):
        x, y = p[i]
        d = abs((bx-ax)*(ay-y)-(ax-x)*(by-ay))/L if L else math.hypot(x-ax, y-ay)
        if d > en: en, ei = d, i
    return sade(p[:ei+1], tol)[:-1] + sade(p[ei:], tol) if en > tol else [p[0], p[-1]]
def halka_alan(p): return sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p)))/2
def poly_ic(x, y, p):
    c = False
    for i in range(len(p)):
        (x1, y1), (x2, y2) = p[i-1], p[i]
        if (y1 > y) != (y2 > y) and x < (x2-x1)*(y-y1)/(y2-y1)+x1: c = not c
    return c
def halkalar(uyeler):
    """Relation üyelerini kapalı halkalara birleştirir."""
    par = [[(g['lat'], g['lon']) for g in m['geometry'] if g] for m in uyeler if m.get('geometry')]
    cik = []
    while par:
        r = par.pop()
        while r[0] != r[-1]:
            for i, q in enumerate(par):
                if q[0] == r[-1]: r = r + q[1:]
                elif q[-1] == r[-1]: r = r + q[::-1][1:]
                else: continue
                par.pop(i); break
            else: break
        if r[0] == r[-1] and len(r) > 3: cik.append(r)
    return cik
ham = {}
for f in ('genis-tram', 'genis-bina', 'genis-diger', 'genis-ek', 'genis-manufaktura', 'genis-mural'):
    for e in json.loads((KOK/f'veri/{f}.json').read_text('utf-8'))['elements']:
        ham.setdefault(e['type'][0]+str(e['id']), e)
# Tramvay: hatlar makaslarda bölünür (oyunda parçalar uçlarından bağlanıyor), harita kenarına kadar 3 m'lik adımlarla sıklaştırılır
from collections import Counter
RAY = {k: [(g['lat'], g['lon']) for g in e['geometry'] if g] for k, e in ham.items() if k[0] == 'w' and e.get('tags', {}).get('railway') == 'tram'}
ORTAK = Counter(p for G in RAY.values() for p in dict.fromkeys(G))
def ray_parcala(G):
    par = [G[0]]
    for a, b in zip(G, G[1:]):
        n = max(1, math.ceil(math.dist(xy(*a), xy(*b)) / 3))
        par += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n)] + [b]
        if ORTAK[b] > 1: yield par; par = [b]
    if len(par) > 1: yield par
cikti = {k: dict(binalar=[], yollar=[], yesil=[], su=[], otopark=[], tramvay=[], meydan=[], peron=[], gecit=[], cizgi=[], tunel=[], agaclar=[], mekanlar=[]) for k, _, _ in BOLGELER}
VARSAYILAN = dict(apartments=5, residential=4, dormitory=8, university=4, office=5, commercial=3, retail=1, supermarket=1,
    garage=1, garages=1, shed=1, roof=1, detached=2, semidetached_house=2, house=2, terrace=2, church=5, hotel=6, industrial=2)
GORUNUM = json.loads((KOK/'araclar/gorunum.json').read_text('utf-8'))
AD_RENK = dict(maroon='#7a3b34', red='#a8483a', brown='#8a5a40', beige='#ddd0b4', white='#e8e6e0', grey='#9a9ea3', gray='#9a9ea3', lightgrey='#c4c6c8',
    darkgrey='#74787d', lightyellow='#eadfae', tan='#c9ad82', silver='#b4b8bc', green='#7d9a72', lime='#a5bf6a')
MALZEME = dict(brick='#9a4f3c', bricks='#9a4f3c', sandstone='#cdb488', stone='#aaa294', concrete='#a5a7a8', wood='#8f6a48')
def renk(t):
    c = (t.get('building:colour') or '').lower()
    if re.fullmatch(r'#[0-9a-f]{6}', c): return '#a8483a' if c == '#ff0000' else c   # saf kırmızı etiketi tuğla demek
    return AD_RENK.get(c) or MALZEME.get(t.get('building:material'))
def stil(tur, kat, t):
    if t.get('building:material') in ('glass', 'mirror') or tur in ('office', 'commercial', 'retail', 'supermarket'): return 'cam'
    return 'blok' if tur == 'dormitory' or kat >= 6 or (tur == 'apartments' and kat == 5 and t.get('roof:shape') == 'flat') else 'kamienica'
sayi = lambda s: float(m.group()) if (m := re.match(r'\d+(\.\d+)?', str(s or ''))) else None
# Araç yolu genişliği: OSM'deki şerit sayısından; yoksa türün olağan genişliği
ARAC = dict(primary=11, secondary=9, tertiary=7.6, residential=6.4, living_street=5.5, unclassified=6, service=4)
INSAAT = set(ARAC) | {k+'_link' for k in ARAC} | {'footway', 'path', 'cycleway', 'pedestrian'}
def genislik(hw, t):
    k = hw.replace('_link', '')
    if k not in ARAC: return None
    w, n, tek = sayi(t.get('width')), sayi(t.get('lanes')), t.get('oneway') == 'yes' or t.get('junction') == 'roundabout'
    if w and 2.5 <= w <= 24 and not n: return round(w, 1)
    if k == 'service': return None
    if n: return round(n*3.3 + (1.4 if n == 1 else .8), 1)
    return 4.7 if '_link' in hw else ARAC[k]*(.75 if tek else 1)
say = collections.Counter(); bul = {}; ARACLI = []; GECIT = []; TUNEL = []
def ekle_poly(e, dis, delik, k):
    la = sum(p[0] for p in dis)/len(dis); lo = sum(p[1] for p in dis)/len(dis)
    b = bolge(la, lo) if alan_ici(la, lo) else None
    if not b: return
    t = e['tags']; P = sade([xy(*p) for p in dis], .35)[:-1]
    if len(P) < 3: return
    D = [q for q in (sade([xy(*p) for p in d], .35)[:-1] for d in delik) if len(q) > 2]
    if 'building' in t:
        a = abs(halka_alan(P)); tur = t['building']
        if a < 12: return
        yuk = sayi(t.get('height')); kat = sayi(t.get('building:levels')); tahmin = not (yuk or kat)
        if not yuk:
            kat = kat or VARSAYILAN.get(tur) or (1 if a < 60 else 2 if a < 150 else 4)
            yuk = kat*3.2 + (0 if tur in ('roof', 'garage', 'garages', 'shed') else .8)
        o = dict(id=k, p=P, h=round(yuk, 1), tur=tur)
        if D: o['delik'] = D
        st = stil(tur, kat or yuk/3.2, t); st != 'kamienica' and o.update(stil=st)
        if renk(t): o['renk'] = renk(t); say['renkli'] += 1
        if b == 'manufaktura' and a > 150 and k != 'w174638513' and 51.7772 < la < 51.7815 and 19.4408 < lo < 19.4503: o.update(renk='#9a4632', stil='fabrika')   # Poznański fabrikası: sıvasız kırmızı tuğla
        o.update({a: v for a, v in GORUNUM.get(k, {}).items() if a in ('renk', 'cati', 'stil')})
        if tahmin: o['tahmin'] = 1
        if t.get('name'): o['ad'] = t['name']
        if t.get('addr:street'): o['adres'] = (t['addr:street']+' '+t.get('addr:housenumber', '')).strip()
        cikti[b]['binalar'].append(o); bul.setdefault(k, (o, b)); say['bina'] += 1; say['tahmin'] += tahmin
    else:
        yer = 'su' if t.get('natural') == 'water' else 'otopark' if t.get('amenity') == 'parking' else 'yesil'
        cikti[b][yer].append(P)
for k, e in ham.items():
    t = e.get('tags', {})
    if k[0] == 'r':
        dis = halkalar([m for m in e['members'] if m['type'] == 'way' and m['role'] in ('outer', '')])
        ic = halkalar([m for m in e['members'] if m['type'] == 'way' and m['role'] == 'inner'])
        for d in dis:
            dx = [xy(*p) for p in d]
            ekle_poly(e, d, [i for i in ic if poly_ic(*xy(*i[0]), dx)], k)
    elif k[0] == 'w':
        G = [(g['lat'], g['lon']) for g in e.get('geometry', []) if g]
        hw = t.get('highway'); rw = t.get('railway')
        if hw == 'construction' and t.get('construction') in INSAAT: hw = t['construction']   # yapım sürse de yol yerinde
        if 'platform' in (hw, rw) or t.get('public_transport') == 'platform':
            b = yol_bolge(*G[0]) if G else None
            if b and 'building' not in t and not (t.get('layer') or '0').startswith('-') and t.get('tunnel') != 'yes':
                P = sade([xy(*p) for p in G], .3); kapali = len(G) > 3 and G[0] == G[-1]
                if len(P) > 1: cikti[b]['peron'].append(P[:-1] if kapali else [*P, 0]); say['peron'] += 1   # sondaki 0: açık çizgi
            if hw or rw: continue
        if hw and t.get('area') == 'yes':
            b = yol_bolge(*G[0]) if len(G) > 3 and G[0] == G[-1] and hw in ('pedestrian', 'footway', 'living_street') and t.get('tunnel') != 'yes' and not (t.get('layer') or '0').startswith('-') and not t.get('indoor') else None
            if b: cikti[b]['meydan'].append(sade([xy(*p) for p in G], .35)[:-1]); say['meydan'] += 1
            continue
        if (hw or rw) and not t.get('area') == 'yes':
            if hw in ('proposed', 'construction', 'corridor', 'platform', 'elevator'): continue
            if t.get('footway') == 'crossing' or t.get('cycleway') == 'crossing':
                if hw == 'footway' and t.get('crossing') not in ('unmarked', 'no') and t.get('crossing:markings') != 'no': GECIT.append([xy(*p) for p in G])
                if hw == 'footway': continue
            if hw == 'service' and t.get('service') in ('parking_aisle', 'driveway'): continue
            if t.get('tunnel') == 'yes':
                if hw and hw.replace('_link', '') in ARAC and hw != 'service': TUNEL.append((G, genislik(hw, t) or 6))
                continue
            if rw and rw != 'tram': say['atlanan_ray'] = say.get('atlanan_ray', 0) + 1; continue
            # bölge sınırında böl ki her parça kendi bölgesiyle yüklensin
            par, son = [], None
            def bitir():
                if son and len(par) > 1:
                    P = sade([xy(*p) for p in par], .4)
                    if rw: cikti[son]['tramvay'].append(P)
                    else:
                        o = dict(p=P, tur=hw)
                        if t.get('name'): o['ad'] = t['name']
                        if w: o['w'] = w
                        if kal: o['kal'] = 1
                        if t.get('footway') == 'sidewalk': o['w'] = 2.6
                        cikti[son]['yollar'].append(o); say['yol'] += 1
            w = genislik(hw, t) if hw else None; hk = (hw or '').replace('_link', '')
            if hk in ARAC: ARACLI.append((k, [xy(*p) for p in G], w or 4, hk, t, hw.endswith('_link')))
            kal = (t.get('sidewalk') in ('both', 'yes', 'left', 'right') or t.get('sidewalk:both') == 'yes' or hk in ('residential', 'tertiary') and not ({'sidewalk', 'sidewalk:both', 'sidewalk:left', 'sidewalk:right'} & set(t))) if hk in ARAC and hk != 'service' else False
            for G in (ray_parcala(G) if rw else [sik(G, 25)]):
              par, son = [], None
              for p in G:
                b = yol_bolge(*p)
                if rw and p[0] < 51.76 and p[1] < BATI[1]: b = None   # ağa bağlanmayan batı ucu
                if b != son and par:
                    if b and son: par.append(p)
                    bitir(); par = [par[-1]] if b and son else []
                    if par and par[-1] == p: par = []
                son = b
                if b: par.append(p)
              bitir()
        elif len(G) > 3 and G[0] == G[-1]: ekle_poly(e, G, [], k)
    elif 'lat' in e and (alan_ici(e['lat'], e['lon']) or t.get('railway') == 'tram_stop') and (b := yol_bolge(e['lat'], e['lon'])):
        q = xy(e['lat'], e['lon'])
        if t.get('natural') == 'tree': cikti[b]['agaclar'].append(q); say['agac'] += 1
        elif t.get('railway') == 'tram_stop' or t.get('highway') == 'bus_stop': cikti[b]['mekanlar'].append(dict(ad=t.get('name', ''), tur='durak', p=q))
        elif t.get('name') and (t.get('shop') or t.get('amenity') or t.get('leisure') or t.get('tourism')):
            cikti[b]['mekanlar'].append(dict(ad=t['name'], tur=t.get('shop') or t.get('amenity') or t.get('leisure') or t.get('tourism'), p=q)); say['mekan'] += 1
# ---- şerit çizgileri, yaya geçitleri ve tünel ağızları: hepsi kavşakları bilerek
IZG = collections.defaultdict(list)
for n, (k, P, w, hk, t, link) in enumerate(ARACLI):
    for a, b in zip(P, P[1:]):
        for i in range(math.floor((min(a[0], b[0])-12)/25), math.floor((max(a[0], b[0])+12)/25)+1):
            for j in range(math.floor((min(a[1], b[1])-12)/25), math.floor((max(a[1], b[1])+12)/25)+1): IZG[i, j].append((a, b, w, n, hk))
def par_uz(x, y, a, b):
    dx, dy = b[0]-a[0], b[1]-a[1]; u = max(0, min(1, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy or 1)))
    return math.hypot(a[0]+dx*u-x, a[1]+dy*u-y)
def yollarda(x, y): return IZG.get((math.floor(x/25), math.floor(y/25)), ())
def adimla(P, adim):
    for a, b in zip(P, P[1:]):
        L = math.dist(a, b)
        if L < .05: continue
        n = max(1, round(L/adim)); tx, ty = (b[0]-a[0])/L, (b[1]-a[1])/L
        for i in range(n): yield a[0]+tx*L*(i+.5)/n, a[1]+ty*L*(i+.5)/n, tx, ty
def xy_bolge(x, y): return yol_bolge(*ll(x, y))
ZEB = collections.defaultdict(list)
for P in GECIT:
    par, kum = None, []
    for x, y, tx, ty in adimla(P, .25):
        ic = any(hk != 'service' and par_uz(x, y, a, b) < w/2-.15 and abs(((b[0]-a[0])*tx+(b[1]-a[1])*ty)/(math.dist(a, b) or 1)) < .75 for a, b, w, n, hk in yollarda(x, y))
        if ic: kum.append((x, y))
        if not ic and kum or ic and len(kum) > 160: par = kum; kum = []
        if par:
            if len(par) > 10 and (b := xy_bolge(*par[0])):
                u, v = par[0], par[-1]; cikti[b]['gecit'].append([round(c, 1) for c in (*u, *v)]); say['gecit'] += 1
                for q in par[::4]: ZEB[math.floor(q[0]/6), math.floor(q[1]/6)].append(q)
            par = None
    if len(kum) > 10 and (b := xy_bolge(*kum[0])): cikti[b]['gecit'].append([round(c, 1) for c in (*kum[0], *kum[-1])]); say['gecit'] += 1
RIZ = collections.defaultdict(list)
for G in RAY.values():
    for p in sik(G, 2):
        q = xy(*p); RIZ[math.floor(q[0]/4), math.floor(q[1]/4)].append(q)
def rayda(x, y): return any(math.dist((x, y), q) < 1.9 for i in (-1, 0, 1) for j in (-1, 0, 1) for q in RIZ.get((math.floor(x/4)+i, math.floor(y/4)+j), ()))
def zebrada(x, y): return any(math.dist((x, y), q) < 4 for i in (-1, 0, 1) for j in (-1, 0, 1) for q in ZEB.get((math.floor(x/6)+i, math.floor(y/6)+j), ()))
for n, (k, P, w, hk, t, link) in enumerate(ARACLI):
    if hk in ('service', 'living_street') or link or w < 6.9: continue
    s = int(sayi(t.get('lanes')) or 2)
    if s < 2: continue
    for q in range(1, s):
        d = (q - s/2) * (w-.8)/s; par = []
        def yaz():
            if len(par) > 5 and (b := xy_bolge(*par[len(par)//2])): cikti[b]['cizgi'].append(sade([(round(x, 1), round(y, 1)) for x, y in par], .12)); say['cizgi'] += 1
        for x, y, tx, ty in adimla(P, 1.5):
            x, y = x-ty*d, y+tx*d
            kes = zebrada(x, y) or rayda(x, y) or any(m != n and h2 != 'service' and abs(((b[0]-a[0])*tx+(b[1]-a[1])*ty)/(math.dist(a, b) or 1)) < .9 and par_uz(x, y, a, b) < w2/2+2.5 for a, b, w2, m, h2 in yollarda(x, y))
            if kes: yaz(); par = []
            else: par.append((x, y))
        yaz()
TUC = Counter(p for G, w in TUNEL for p in (G[0], G[-1])); ACIK = {(round(p[0], 1), round(p[1], 1)) for _, P, *_ in ARACLI for p in (P[0], P[-1])}
for G, w in TUNEL:
    for a, b in ((G[0], G[1]), (G[-1], G[-2])):
        p, q = xy(*a), xy(*b); L = math.dist(p, q) or 1
        if TUC[a] == 1 and p in ACIK and (r := yol_bolge(*a)): cikti[r]['tunel'].append([*p, round((q[0]-p[0])/L, 3), round((q[1]-p[1])/L, 3), w]); say['tunel'] += 1
def bina_bul(q):
    en = None
    for k, z in cikti.items():
        for o in z['binalar']:
            if poly_ic(*q, o['p']): return o, 0
            d = min(math.dist(q, v) for v in o['p'])
            if en is None or d < en[1]: en = (o, d)
    return en
# Żabka Nano: gerçek yeri bilinmiyor (OSM'de ve web'de Łódź kaydı bulunamadı); Basecamp 1'in yanına tahminî küçük kulübe
NANO = (-625, 891)
cikti['rewolucji']['binalar'].append(dict(id='nano1', p=[(NANO[0]+a, NANO[1]+b) for a, b in ((-3.5, -2.5), (3.5, -2.5), (3.5, 2.5), (-3.5, 2.5))], h=3.4, tur='kiosk', stil='cam', ad='Żabka Nano', tahmin=1))
ozel = []
def ozel_ekle(ad, k, tur):
    e = ham.get(k)
    if not e: print('EKSİK', ad, k); return
    if k[0] == 'n': q = xy(e['lat'], e['lon']); o, d = bina_bul(q); b = bolge(e['lat'], e['lon'])
    else:
        o, b = bul[k]; d = 0; q = tuple(round(sum(v[i] for v in o['p'])/len(o['p']), 1) for i in (0, 1))
    ozel.append(dict(ad=ad, tur=tur, bolge=b, p=q, bina=o['id'], h=o['h']))
    print(f'{ad:42} {b:18} bina {o["id"]:12} uzaklik {d:.0f} m')
for x in OZEL: ozel_ekle(*x)
ozel.append(dict(ad='Żabka Nano', tur='market', bolge='rewolucji', p=NANO, bina='nano1', h=3.4))
for k, e in ham.items():
    ad = e.get('tags', {}).get('name', '')
    if e.get('tags', {}).get('building') == 'dormitory' and 'Dom Studenta' in ad and k in bul:
        ozel_ekle(re.sub(r'.*?(\S+) Dom Studenta.*„(.+)”', r'\1. Yurt \2', ad), k, 'yurt')
    if re.search('żabka', ad, re.I) and 'lat' in e and bolge(e['lat'], e['lon']) in ('yurtlar', 'kampus') and alan_ici(e['lat'], e['lon']):
        ozel_ekle('Żabka '+e['tags'].get('addr:street', ''), k, 'market')
mural = []
for k, e in ham.items():
    t = e.get('tags', {})
    if t.get('artwork_type') not in ('mural', 'graffiti') and 'mural' not in t.get('name', '').lower(): continue
    if 'lat' in e: la, lo = e['lat'], e['lon']
    elif e.get('geometry'): g = [q for q in e['geometry'] if q]; la = sum(q['lat'] for q in g)/len(g); lo = sum(q['lon'] for q in g)/len(g)
    else: continue
    if alan_ici(la, lo) and bolge(la, lo):
        q = xy(la, lo); o, d = bina_bul(q)
        if d < 25: mural.append(dict(ad=t.get('name', ''), sanatci=t.get('artist_name', ''), p=q, bina=o['id']))
(KOK/'docs/harita/muraller.json').write_text(json.dumps(mural, ensure_ascii=False, separators=(',', ':')), 'utf-8')
print('mural', len(mural), [(m['ad'], m['sanatci']) for m in mural][:14])
dizin = []
for k, ad, _ in BOLGELER:
    z = cikti[k]; f = KOK/f'docs/harita/{k}.json'
    f.write_text(json.dumps(z, ensure_ascii=False, separators=(',', ':')), 'utf-8')
    xs = [p for b in z['binalar'] for p in b['p']]
    uz = collections.Counter()
    for y in z['yollar']:
        if y.get('ad'): uz[y['ad']] += sum(math.dist(*c) for c in zip(y['p'], y['p'][1:]))
    dizin.append(dict(id=k, ad=ad, kutu=[min(p[0] for p in xs), min(p[1] for p in xs), max(p[0] for p in xs), max(p[1] for p in xs)],
        bina=len(z['binalar']), sokaklar=[s for s, m in uz.most_common() if m > 60]))
    print(f'{k:18} bina {len(z["binalar"]):5} yol {len(z["yollar"]):5} sokak {len(dizin[-1]["sokaklar"]):3} {f.stat().st_size//1024} KB')
(KOK/'docs/harita/index.json').write_text(json.dumps(dict(kaynak='© OpenStreetMap contributors (ODbL)', origin=ORIGIN, bolgeler=dizin, ozel=ozel), ensure_ascii=False, indent=1), 'utf-8')
print(dict(say), 'ozel', len(ozel))
