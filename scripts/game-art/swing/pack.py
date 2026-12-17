"""Dong goi hinh va luoi bam cua game Du vach.  python pack.py chunks <png cua world.py> <assets>   |   python pack.py person <png cua parts.py> <assets>   |   python pack.py sky - <assets>
terrain.json: moi doan vach 2400x1600 px game, luoi o 10 px tu mask (g = bam duoc, s = tron, . = trong), hang duoi truoc."""
import sys, os, json, math, itertools
from PIL import Image
kind, src, out = sys.argv[1:4]; HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(out, exist_ok=True)
NAMES = ('base', 'easy-1', 'easy-2', 'medium-1', 'medium-2', 'medium-3', 'hard-1', 'hard-2')  # so thu tu = N trong chunk-N.webp
if kind == 'chunks':  # src: thu muc co <ten>-tile.png va <ten>-mask.png cua world.py ... chunk
    W, CH, CELL, chunks = 2400, 1600, 10, []
    for n, name in enumerate(NAMES):
        MAP = json.load(open(os.path.join(HERE, 'chunks', name + '.json'))); rows = []
        m = Image.open(f'{src}/{name}-mask.png').convert('RGBA').resize((W // CELL, CH // CELL), Image.NEAREST); px = m.load()
        for y in range(m.height - 1, -1, -1):
            row = ''.join('.' if px[x, y][3] < 128 else 'g' if px[x, y][1] > 128 else 's' for x in range(m.width)); rows.append(''.join(f'{len(list(g))}{k}' for k, g in itertools.groupby(row)))
        Image.open(f'{src}/{name}-tile.png').save(f'{out}/chunk-{n}.webp', quality=80, alpha_quality=80, method=6)
        chunks.append(dict(name=name, tier=MAP['tier'], rows=rows, rests=[dict(x=round(x * 100), h=round(z * 100)) for x, z in sorted(MAP['rests'], key=lambda r: r[1])]))
    json.dump(dict(cell=CELL, width=W, chunkHeight=CH, bottom=-150, chunks=chunks), open(f'{out}/terrain.json', 'w', newline='\n'), separators=(',', ':')); print(len(chunks), 'doan')
if kind == 'person':
    K = 2 / 3; art = {}; um = lambda v: round(v * K / 2, 1)  # anh 300 px moi don vi -> xuat 200, tuc 2 px cho 1 px game
    def save(im, box, name): im = im.crop(tuple(round(b) for b in box)); im.resize((round(im.width * K), round(im.height * K)), Image.LANCZOS).save(f'{out}/{name}.webp', quality=88, alpha_quality=90, method=6)
    read = lambda n: (Image.open(f'{src}/{n}.png'), json.load(open(f'{src}/{n}.json'))); solid = lambda i: i.getchannel('A').point(lambda a: 255 * (a > 24)).getbbox()
    def around(boxes, pad=4): return min(b[0] for b in boxes) - pad, min(b[1] for b in boxes) - pad, max(b[2] for b in boxes) + pad, max(b[3] for b in boxes) + pad
    im, t = read('trunk'); box = around([solid(im)]); save(im, box, 'trunk'); mx, my = (t['shoulder'][0][0] + t['shoulder'][1][0]) / 2, t['shoulder'][0][1]
    art['trunk'] = dict(w=um(box[2] - box[0]), h=um(box[3] - box[1]), ox=um(mx - box[0]), oy=um(my - box[1])); art['shoulder'] = um(t['shoulder'][1][0] - mx); art['hip'] = dict(x=um(t['hip'][1][0] - mx), y=um(t['hip'][0][1] - my)); art.update({n: um(t[n][1] - my) for n in ('neck', 'knot', 'tail')})
    heads = []  # (anh da cat theo o quanh co, goc quay)
    for n in ('heads-0', 'heads-1'):
        im, j = read(n); heads += [(im.crop((round(x - 190), round(y - 360), round(x + 190), round(y + 120))), a) for (x, y), a in zip(j['neck'], j['turns'])]
    box = around([solid(h) for h, _ in heads]); art['head'] = dict(w=um(box[2] - box[0]), h=um(box[3] - box[1]), ox=um(190 - box[0]), oy=um(360 - box[1]), frames=len(heads))
    for k, (h, _) in enumerate(heads): save(h, box, f'head-{k}')
    for job, ims, names in (('arms', ('arms-grip', 'arms-half', 'arms-open'), 'arm-{}-grip arm-{}-half arm-{}-open'.split()), ('legs', ('legs',), ['leg-{}'])):
        got = [read(n) for n in ims]; j = got[0][1]; R = 105; b = around([solid(i) for i, _ in got], 3); y0, y1 = b[1], b[3]  # R: nua be ngang mot dai
        for (im, _), n in zip(got, names):
            for x, d in zip(j['x'], 'lr'): save(im, (x - R, y0, x + R, y1), n.format(d))
        art[job] = dict(h=um(y1 - y0), root=um(j['root'] - y0), mid=um(j['mid'] - y0), end=um(j['end'] - y0))  # tinh tu mep tren cua dai anh
    im, j = read('streamers'); art['lengths'] = {}
    for (x, y), name, R, up in zip(j['at'], ('scarf', 'tail', 'feather'), (48, 48, 30), (0, 0, 1)):  # cac dai bay: cat sat tu goc toi ngon
        strip = im.crop((round(x - R), 0, round(x + R), im.height)); b = solid(strip); y0, y1 = (b[1], y) if up else (y, b[3]); save(strip, (0, y0, 2 * R, y1), name); art['lengths'][name] = um(y1 - y0)
    json.dump(art, open(f'{out}/wukong.json', 'w', newline='\n'), indent=2); print(art)
    b = Image.open(f'{src}/../of/bg.png') if os.path.exists(f'{src}/../of/bg.png') else None
    if b: x = b.getbbox(); b.crop((0, x[1], b.width, b.height)).save(f'{out}/sea.webp', quality=85, method=6)
if kind == 'sky':  # dai troi tu tren xuong: hoang hon do tu video, dem la cua minh
    for name, hexes in dict(dusk='1c4a78 36709e 4682af 5d8cb2 8190a5 b69588 f8a457', night='07142b 0c2140 143257 1f5180 36709e 4682af 5d8cb2').items():
        cs = [bytes.fromhex(h) for h in hexes.split()]; im = Image.new('RGB', (4, 512))
        for y in range(512):
            f = y / 511 * (len(cs) - 1); i = min(int(f), len(cs) - 2); im.paste(tuple(round(a + (b - a) * (f - i)) for a, b in zip(cs[i], cs[i + 1])), (0, y, 4, y + 1))
        im.save(f'{out}/{name}.webp', lossless=True)
