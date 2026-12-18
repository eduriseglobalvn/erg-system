"""Dong goi PNG cua sprites.py thanh WebP + art.json.  python pack.py <thu muc png> <assets/shared | assets/ten-map>
Chi dong goi PNG co trong thu muc; phan con lai giu nguyen trong art.json."""
import sys, os, glob, json, math
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; PX = 150; C = math.cos(math.radians(9))
art = json.load(open(f'{out}/art.json')) if os.path.exists(f'{out}/art.json') else {}
# hiep si: cat chung mot khung de chan khong nhay
if os.path.exists(f'{src}/knight_run00.png'):
    seq = ['run%02d' % i for i in range(12)] + ['idle%02d' % i for i in range(8)] + ['rise00', 'rise01', 'apex00', 'fall00', 'fall01', 'land00']
    ims = [Image.open(f'{src}/knight_{n}.png') for n in seq]; bb = [i.getbbox() for i in ims]
    x0, y0, x1, y1 = min(b[0] for b in bb), min(b[1] for b in bb), max(b[2] for b in bb), max(b[3] for b in bb)
    w, h = x1 - x0 + 2, y1 - y0 + 2; cols = 7
    sheet = Image.new('RGBA', (cols * w, math.ceil(len(ims) / cols) * h))
    for k, im in enumerate(ims): sheet.paste(im.crop((x0, y0, x1, y1)), (k % cols * w + 1, k // cols * h + 1))
    sheet.save(f'{out}/knight.webp', quality=90, method=6)
    W, H = ims[0].size; art['knight'] = dict(w=w, h=h, ox=round(W / 2 - x0 + 1), oy=round(H / 2 + .95 * C * PX - y0 + 1))
CZ = {'ground': .6, 'ledge-wide': -.1, 'ledge-lamp': -.1, 'ledge-mid': -.2, 'ledge-small': -.3, 'summit': -.4, 'bridge': 0,
      'fence': .3, 'thrower': .8, 'thrower-armed': .8, 'ball': 0, 'saw': 0, 'boulder': 0, 'log': 0, 'beam': .2, 'catapult': .5, 'catapult-arm': 0, 'heart': 0, 'ledge-crack': -.3, 'icicle': -.4,
      'gust': 0, 'ledge-bounce': -.3, 'ledge-belt': -.4, 'belt': -.13, 'spore': .3,
      'ledge-moss': -.2, 'stream': 0, 'bubbles': 0, 'bolt': 2.9, 'cog': 0, 'snow-load': -.35,
      'ledge-web': -.2, 'spider': 0, 'ledge-sink': -.2, 'mud': .3, 'ledge-plate': -.2, 'slot': .4, 'arrow': .4, 'ledge-ghost': -.2, 'ghost': 0,
      'lava': -1.5, 'crystal': 0}
for n, cz in CZ.items():
    if not os.path.exists(f'{src}/prop_{n}.png'): continue
    im = Image.open(f'{src}/prop_{n}.png'); b = im.getbbox(); im.crop(b).save(f'{out}/{n}.webp', quality=88, method=6)
    art[n] = dict(w=b[2] - b[0], h=b[3] - b[1], ox=round(im.width / 2 - b[0]), oy=round(im.height / 2 + cz * C * PX - b[1]))
if os.path.exists(f'{src}/prop_rope.png'):
    im = Image.open(f'{src}/prop_rope.png'); b = im.getbbox(); im.crop((b[0], 20, b[2], im.height - 20)).save(f'{out}/rope.webp', quality=90)
if os.path.exists(f'{src}/bg_tall.png'): Image.open(f'{src}/bg_tall.png').convert('RGB').save(f'{out}/backdrop.webp', quality=84, method=6)
json.dump(art, open(f'{out}/art.json', 'w', newline='\n'), indent=2); print(art)
