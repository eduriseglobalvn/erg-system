"""Hinh map kim tu thap. blender -b --factory-startup --python pyramid.py -- <out> <ten,ten,...|all>
Dung lai do trang tri va phan xuat anh cua desert.py. Be o day xay bang gach da, thu dan xuong nhu kim tu thap up nguoc.
Be bay (ledge-plate) co phien da xanh vien do. Khe ban (slot) va mui ten (arrow) huong sang phai, day hang o goc toa do, nong va than ten cao .42."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_P, PICK_P = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_P, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#C89A5A', .8, bump=.5, bscale=9, col2='#A87A40', cscale=2.5), rock2=mat('rock2', '#E0B878', .8, bump=.5, bscale=9, col2='#C09450', cscale=2.5), wood2=mat('w2', '#5A3A22', .7, bump=.5, bscale=12, col2='#3E2816'))
lime = mat('lime', '#F2DCA8', .7, bump=.3, bscale=20, col2='#E0C488', cscale=3); teal = mat('teal', '#1FA6A0', .3, coat=.6); wrap = mat('wrap', '#EDE4C8', .8, bump=.5, bscale=30, col2='#CFC29A', cscale=5); wrap2 = mat('wrap2', '#A8997A', .8)
eye = mat('eye', '#7AFF6A', .3, emit=3); steelm = mat('steelm', '#E8ECF5', .25, .85); hole = mat('hole', '#1A0E0A', .9)
flagm = mat('flag', '#E8283C', .75, bump=.2, bscale=40, col2='#B81F30', cscale=2, sheen=.5)


def bricks(x0, x1, depth, seed, taper=.5):
    """Be gach da: mat phang, nep vang co ky hieu, cac hang gach thu dan xuong."""
    rnd = random.Random(seed); w = x1 - x0; cx = (x0 + x1) / 2
    box((cx, .15, -.07), (w, 1.2, .14), lime, None, .02); box((cx, -.46, -.08), (w + .03, .05, .1), gold, None, .01)
    for i in range(int(w / .5)): box((x0 + .3 + i * .5, -.49, -.08), (.1, .02, .05), blue if i % 2 else red, None, .005)
    rows = max(1, round(depth / .36)); z = -.14
    for k in range(rows):
        rw = w * (1 - taper * (k + 1) / (rows + 1)) - .06; n = max(1, round(rw / .62)); bw = rw / n
        for i in range(n): box((cx - rw / 2 + bw * (i + .5), .15 + rnd.uniform(-.03, .03), z - .17), (bw - .025, 1.05 - .1 * k, .33), M['rock'] if (i + k) % 2 else M['rock2'], None, .035)
        z -= .35


def pyramidion(c, r, h, m):
    o = lathe([(r, 0), (.005, h)], m, None, 4); o.rotation_euler = (0, 0, math.pi / 4); o.location = c
    for p in o.data.polygons: p.use_smooth = False


def obelisk(x, y, h):
    box((x, y, .06), (.42, .42, .14), M['rock'], None, .02); box((x, y, h * .5), (.26, .26, h), lime, None, .02); pyramidion((x, y, h), .19, .3, gold)
    for k in range(int(h / .28)): box((x, y - .135, .3 + k * .28), (.12, .01, .08), (blue, red, teal)[k % 3], None, .004)


def coffin(x, y):  # quan tai vang dung
    box((x, y, .72), (.5, .36, 1.4), gold, None, .12)
    for z in (.3, .5, .7, .9): box((x, y - .19, z), (.44, .02, .08), blue, None, .01)
    ball((x, y - .12, 1.26), (.17, .12, .19), gold); ball((x, y - .05, 1.3), (.26, .12, .26), blue)
    for s in (-1, 1): ball((x + s * .07, y - .23, 1.28), (.04, .015, .025), dark)


def plate():  # be bay: phien da xanh hoi nho len, vien do co hinh thoi vang
    bricks(-1.15, 1.15, 1.3, 21, .7)
    box((0, .12, .0), (2.0, 1.06, .08), blue, None, .02); box((0, -.47, -.07), (2.16, .08, .2), red, None, .02)
    for i in range(7): box((-.84 + i * .28, -.52, -.07), (.1, .02, .1), gold, None, .005, (0, math.pi / 4, 0))
    for s in (-1, 1): ball((s * .9, -.2, .05), (.07, .07, .03), gold)


def slot():  # khoi da co nong ban huong sang phai: tam nong cao .42
    box((0, .1, .42), (.62, .6, .62), M['rock2'], None, .04); box((0, .1, .78), (.74, .7, .12), lime, None, .02); box((0, -.22, .76), (.76, .04, .08), gold, None, .01)
    pyramidion((0, .1, .08), .01, 0, M['rock'])
    for k, wd in enumerate((.5, .32)): box((0, .1, .0 - k * .2), (wd, .5, .2), M['rock'] if k else M['rock2'], None, .03)
    o = lathe([(.06, 0), (.13, 0), (.15, .1), (.13, .2), (.06, .2)], gold, None, 20); o.rotation_euler = (0, math.pi / 2, 0); o.location = (.26, -.1, .42)
    ball((.47, -.1, .42), (.02, .055, .055), hole)
    for s in (-1, 1): ball((-.06, -.21, .42 + s * .13), (.07, .02, .04), eye)


def arrow():  # mui ten bay sang phai: ve to hon vung va cham (dai .68) mot chut de kip nhin thay
    tube([(-.42, 0, .42), (.3, 0, .42)], .03, M['wood'])
    o = lathe([(.1, 0), (.005, .26)], steelm, None, 4); o.rotation_euler = (0, math.pi / 2, 0); o.location = (.24, 0, .42)
    for a in (.6, -.6): box((-.38, 0, .42 + .06 * math.sin(a) / .56), (.2, .014, .09), red, None, .004, (0, -a * .7, 0))
    tube([(.22, .034 * math.cos(t * math.tau / 8), .42 + .034 * math.sin(t * math.tau / 8)) for t in range(8)], .012, gold, cyclic=True)


def rolling_stone():  # da xam lan, khac mau gach de de thay
    r, r2 = M['rock'], M['rock2']; M.update(rock=mat('granite', '#8A8FA8', .8, bump=.7, bscale=6, col2='#5E6480', cscale=2), rock2=mat('granite2', '#B0B4C8', .8, bump=.7, bscale=6, col2='#7E84A0', cscale=2))
    boulder(); M.update(rock=r, rock2=r2)


def spears():  # hang giao nhon: thap va rong nhu hang rao
    box((0, 0, .04), (1.04, .42, .14), M['rock2'], None, .03); box((0, -.2, .04), (1.06, .03, .08), gold, None, .008)
    for x, h, lean in ((-.4, .5, -.06), (-.2, .68, .02), (0, .58, -.02), (.2, .7, .03), (.4, .48, .07)):
        tube([(x, 0, .08), (x + lean * .5, 0, h * .5)], .03, M['wood2']); o = lathe([(.075, 0), (.004, h * .5)], steelm, None, 12); o.location = (x + lean * .5, 0, h * .5); o.rotation_euler = (0, lean, 0)
        tube([(x + lean * .5 + .06 * math.cos(t * math.tau / 10), .06 * math.sin(t * math.tau / 10), h * .5) for t in range(10)], .018, red, cyclic=True)


def mummy(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(40))
    ball((0, 0, .5), (.31, .27, .46), wrap, R); ball((0, 0, 1.08), (.27, .25, .27), wrap, R)
    for z, q in ((.2, .22), (.36, .29), (.52, .31), (.68, .29), (.84, .2), (.96, .2), (1.2, .22)): tube([(q * math.cos(t * math.tau / 16), q * .87 * math.sin(t * math.tau / 16), z + .03 * math.sin(t * math.tau / 8)) for t in range(16)], .02, wrap2, R, cyclic=True)
    ball((0, -.17, 1.1), (.2, .1, .075), dark, R)
    for s in (-1, 1): ball((s * .09, -.25, 1.1), .042, eye, R); ball((s * .13, -.02, .07), (.13, .18, .08), wrap, R)
    tube([(.2, .05, .95), (.38, .1, .82), (.44, .14, .56)], [.035, .03, .012], wrap, R)
    up = [(-.28, 0, .78), (-.52, .02, 1.02), (-.48, .04, 1.36)] if throw else [(-.28, 0, .76), (-.5, -.16, .7), (-.62, -.4, .72)]
    tube(up, [.085, .075, .065], wrap, R); tube([(.28, 0, .76), (.46, -.14, .62), (.56, -.36, .56)], [.085, .075, .065], wrap, R)
    if throw:
        before = set(COL.objects); scarab((-.48, .04, 1.52))
        for o in set(COL.objects) - before: o.parent = R


def scarab(c=(0, 0, 0)):
    x, y, z = c; ball(c, (.17, .13, .14), blue); ball((x, y - .1, z + .06), (.09, .06, .07), gold); tube([(x, y - .13, z + .1), (x, y - .14, z - .12)], .012, gold)
    for s in (-1, 1):
        for k in (-1, 0, 1): tube([(x + s * .14, y - .05, z + k * .06), (x + s * .24, y - .06, z + k * .1 - .03)], [.02, .004], dark)


def tomb_ground():
    box((0, .15, -.07), (13.8, 1.2, .14), lime, None, .02); box((0, -.46, -.08), (13.84, .05, .1), gold, None, .01)
    for i in range(27): box((-6.6 + i * .5, -.49, -.08), (.1, .02, .05), blue if i % 2 else red, None, .005)
    for row, z in enumerate((-.42, -.98)):
        x = -6.9
        while x < 6.85: w = min(1.15, 6.9 - x); box((x + w / 2, .2, z), (w - .03, 1.0, .54), M['rock'] if (round(x * 3) + row) % 3 else M['rock2'], None, .04); x += w
    obelisk(-5.8, .8, 2.2); obelisk(6.1, .7, 1.7); coffin(-4.6, .8); coffin(5.0, .8); brazier(-3.3, .5); pot(3.5, .3, 1.1); pot(3.95, .5, .8); pyramidion((-1.9, .7, 0), .5, .6, lime)


pyramid_items = {
    'ground': (14.2, 5, .6, tomb_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (bricks(-1.8, 1.8, 2.0, 34, .7), obelisk(1.15, .8, 1.7), pot(-1.4, .5, .8), pyramidion((.4, .75, 0), .34, .42, lime))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (bricks(-1.5, 1.5, 1.1, 55, .6), brazier(-.95, .55), coffin(1.05, .8))),
    'ledge-mid': (4, 4, -.2, lambda: (bricks(-1.15, 1.15, 1.3, 21, .7), obelisk(-.75, .8, 1.1))),
    'ledge-small': (3, 3, -.3, lambda: bricks(-.75, .75, .9, 12, .6)),
    'ledge-plate': (4, 4, -.2, plate),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (bricks(-2.4, 2.4, 2.2, 88, .75), flag(), obelisk(-1.9, .85, 1.9), coffin(1.4, .8), pyramidion((2.05, .7, 0), .34, .42, lime), pot(.95, .3, .8))),
    'fence': (2, 2, .3, spears), 'boulder': (1.2, 1.2, 0, rolling_stone), 'beam': (1.4, 1.4, .2, vent), 'slot': (1.4, 1.4, .4, slot), 'arrow': (1.2, 1.2, .4, arrow),
    'thrower': (2.6, 2.6, .8, lambda: mummy(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: mummy(True)), 'ball': (1, 1, 0, scarab),
}


def tomb_mat(a, b):
    """Long kim tu thap: cang xa cang chim vao anh duoc vang, toi dan len cao."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#F0B060'); e[1].color = rgb('#3A2418'); return m


def pyramid_bg():
    sun('key', 3.2, '#FFD9A0', (.3, .6, -.7)); sun('fill', .9, '#FFB060', (-.6, .5, -.3), .5)
    SC.world = world([(0, '#2A1A12'), (.3, '#6A4428'), (.42, '#E8B870'), (.56, '#8A5A34'), (.9, '#2A1A14')], 1.0)
    rnd = random.Random(53); walls = [tomb_mat('#C89A5A', '#A87A40'), tomb_mat('#D8AE6E', '#B88A4C'), tomb_mat('#B8864A', '#9A6E38')]; darkm = tomb_mat('#6A4428', '#4A2E1A')
    goldf = mat('goldf', '#FFC84A', .4, emit=1.4); glowf = mat('glowf', '#FFE6A0', .4, emit=2.6); bluef = mat('bluef', '#3AA8D8', .4, emit=.8)
    for row in range(15):  # tuong gach lon
        z = row * 10 + 5
        for i in range(-8, 9): box((i * 18 + (row % 2) * 9, 138 + rnd.uniform(-.8, .8), z), (17.4, 3, 9.5), rnd.choice(walls), None, .3)
    box((0, 80, 0), (260, 150, 2), tomb_mat('#B88A50', '#8A6238'), None, 0)
    box((0, 135.5, 38), (30, 1, 76), glowf, None, 0)  # cua sang o giua
    for x in (-19, 19): box((x, 134.5, 40), (8, 3, 84), darkm, None, .4)
    box((0, 134.5, 80), (50, 3, 9), darkm, None, .4); pyramidion((0, 134, 84.5), 22, 16, goldf)
    for z, n in ((96, 15), (22, 11)):  # hai dai ky hieu
        for i in range(-n, n + 1):
            if abs(i) < 3 and z < 90: continue
            box((i * 6.2, 135.8, z + rnd.uniform(-1, 1)), (rnd.uniform(2, 4), .6, rnd.uniform(2, 4)), rnd.choice((goldf, bluef, darkm)), None, .2)
    for y in (72, 96, 120):  # hai hang cot
        for s in (-1, 1):
            x = s * (40 + (y - 72) * .7); m = rnd.choice(walls)
            lathe([(.05, 0), (5.4, 0), (5.4, 3), (4.4, 4), (4.2, 118), (6.4, 126), (6.4, 132), (.05, 132)], m, None, 24).location = (x, y, 0)
            for z in (30, 60, 90): tube([(x + 4.5 * math.cos(t * math.tau / 20), y + 4.5 * math.sin(t * math.tau / 20), z) for t in range(20)], .5, goldf, None, 4, True)
            ball((x - s * 5.6, y - 2, 46), 1.4, glowf, None, (0, 0, 0), 12)
    for s in (-1, 1):  # hai tuong ngoi
        x = s * 74; box((x, 118, 9), (22, 18, 18), darkm, None, .6); box((x, 121, 30), (16, 12, 30), darkm, None, .8); ball((x, 119, 52), (7, 6, 8), darkm, None, (0, 0, 0), 20); box((x, 119, 60), (13, 8, 9), darkm, None, 1.2)
        for q in (-1, 1): box((x + q * 5, 111, 20), (4, 16, 5), darkm, None, .6)


deliver(pyramid_items, pyramid_bg, PICK_P)
