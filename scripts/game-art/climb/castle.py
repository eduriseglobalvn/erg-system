"""Hinh map lau dai ma. blender -b --factory-startup --python castle.py -- <out> <ten,ten,...|all>
Dung lai be gach (bricks) va phan xuat anh cua pyramid.py, doi sang da xam tim. Be ma (ledge-ghost) la phien sang xanh co vat ao ru xuong, khong co gach.
Con ma (ghost) va den chum (log) co tam o goc toa do; day treo den chum la anh rope."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_C, PICK_C = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_C, 'none']
__file__ = os.path.join(HERE, 'pyramid.py')
exec(compile(open(__file__, encoding='utf8').read(), 'pyramid.py', 'exec'))

M.update(rock=mat('rock', '#6A6E98', .8, bump=.5, bscale=9, col2='#4A4E78', cscale=2.5), rock2=mat('rock2', '#868AB4', .8, bump=.5, bscale=9, col2='#5E628E', cscale=2.5), flame=mat('fl', '#FFD27A', .4, emit=3.5),
         iron=mat('iron', '#22203A', .4, .8), wood=mat('w1', '#A88070', .7, bump=.5, bscale=12, col2='#7A5850', cscale=4), wood2=mat('w2', '#6E5058', .7, bump=.5, bscale=12, col2='#4E3640'), rope=mat('chain', '#5A5878', .35, .9))
lime = mat('slab', '#B8BADC', .7, bump=.3, bscale=20, col2='#9A9CC4', cscale=3); red = mat('red', '#C8284A', .5, sheen=.4); blue = mat('violet', '#7A4AD8', .4, coat=.4)
flagm = mat('flag', '#7A4AD8', .75, bump=.2, bscale=40, col2='#5A2EB0', cscale=2, sheen=.5)
ghostm = mat('ghost', '#F2FDFF', .35, sss=.4, emit=.7); ecto = mat('ecto', '#8FF0E0', .3, emit=1.4); pump = mat('pump', '#FF8A1F', .4, coat=.4, col2='#E8640F', cscale=4); face = mat('face', '#FFE36A', .3, emit=4)
cloak = mat('cloak', '#7A54C8', .7, sheen=.6, col2='#5A3AA0', cscale=4); candle = mat('candle', '#F4ECD8', .5, sss=.3); deadm = mat('dead', '#4A4058', .85, bump=.7, bscale=14, col2='#332A40', cscale=3); stemm = mat('stemm', '#5A8A3A', .6)


def gravestone(x, y, h, lean=0):
    R = empty(); R.location = (x, y, 0); R.rotation_euler = (0, lean, 0)
    box((0, 0, h * .4), (.44, .14, h * .8), M['rock2'], R, .03); o = lathe([(.01, -.07), (.22, -.07), (.22, .07), (.01, .07)], M['rock2'], R, 24); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, 0, h * .8)
    box((0, -.08, h * .62), (.05, .02, .3), M['rock'], R, .005); box((0, -.08, h * .68), (.2, .02, .05), M['rock'], R, .005)


def pumpkin(c, s, parent=None, lit=True):
    x, y, z = c; ball(c, (.3 * s, .28 * s, .24 * s), pump, parent)
    for k in range(8): a = k * math.tau / 8; ball((x + .17 * s * math.cos(a), y + .16 * s * math.sin(a), z), (.15 * s, .15 * s, .23 * s), pump, parent)
    tube([(x, y, z + .2 * s), (x + .03 * s, y, z + .32 * s)], .035 * s, stemm, parent)
    if lit:
        for q in (-1, 1): ball((x + q * .11 * s, y - .29 * s, z + .05 * s), (.055 * s, .02, .055 * s), face, parent)
        ball((x, y - .29 * s, z - .08 * s), (.13 * s, .02, .035 * s), face, parent)


def dead_tree(x, y, h):
    tube([(x, y, -.1), (x + h * .05, y, h * .35), (x - h * .04, y, h * .7), (x + h * .06, y, h)], [h * .07, h * .05, h * .035, h * .008], deadm)
    for z, s, ln in ((.42, 1, .4), (.58, -1, .34), (.76, 1, .22)): tube([(x, y, h * z), (x + s * h * ln * .55, y, h * (z + ln * .12)), (x + s * h * ln, y, h * (z + ln * .55))], [h * .035, h * .024, h * .005], deadm)


def candelabra(x, y):
    lantern(x, y, 0, M)


def banner(x, y, h):
    tube([(x, y, -.05), (x, y, h)], .03, M['wood2']); tube([(x, y, h - .06), (x + .5, y, h - .06)], .02, M['wood2']); box((x + .27, y - .01, h - .42), (.4, .02, .7), red, None, .01); pyramidion((x + .27, y - .03, h - .5), .1, .14, gold)


def spectral():  # be ma: phien sang xanh, ben duoi ru xuong nhu vat ao ma, co mat
    box((0, .15, -.07), (2.3, 1.2, .14), ecto, None, .05)
    blob([((x, .1, -.14 - d * .5), (.22, .42, d)) for x, d in ((-.95, .3), (-.55, .5), (-.15, .36), (.25, .56), (.65, .34), (1.0, .26))], ghostm, .03, 8)
    for s in (-1, 1): ball((s * .22, -.36, -.34), (.07, .03, .1), dark)
    ball((0, -.36, -.52), (.06, .03, .05), dark)


def ghost():  # tam o goc toa do, vua vong va cham ban kinh 34 px; nhin hoi sang phai
    R = empty(); R.rotation_euler = (0, 0, math.radians(25))
    blob([((0, 0, .1), (.3, .28, .3)), ((0, 0, -.12), (.3, .28, .26))] + [((.2 * math.cos(k * math.tau / 5), .18 * math.sin(k * math.tau / 5), -.34), (.12, .12, .13)) for k in range(5)], ghostm, .03, 6).parent = R
    for s in (-1, 1): ball((s * .11, -.26, .14), (.05, .03, .08), dark, R); ball((s * .34, -.06, .0), (.1, .08, .07), ghostm, R); ball((s * .2, -.24, .02), (.045, .02, .03), red, R)
    ball((0, -.28, -.04), (.055, .03, .07), dark, R)


def chandelier():  # tam o goc toa do, vua vong va cham ban kinh 38 px
    tube([(.34 * math.cos(t * math.tau / 24), .34 * math.sin(t * math.tau / 24), -.12) for t in range(24)], .035, gold, cyclic=True); ball((0, 0, -.02), .08, gold); ball((0, 0, -.24), (.06, .06, .1), gold)
    tube([(0, 0, 0), (0, 0, .42)], .03, gold)
    for k in range(6):
        a = k * math.tau / 6 + .3; x, y = .34 * math.cos(a), .34 * math.sin(a); tube([(0, 0, -.02), (x * .5, y * .5, -.2), (x, y, -.12)], .018, gold)
        tube([(x, y, -.12), (x, y, .08)], .04, candle); ball((x, y, .15), (.04, .04, .07), M['flame'])


def iron_fence():  # hang rao sat nhon: thap va rong nhu hang rao cua cac map khac
    box((0, 0, .03), (1.04, .3, .1), M['rock2'], None, .03)
    for i, x in enumerate((-.44, -.22, 0, .22, .44)): h = (.48, .66, .56, .7, .46)[i]; tube([(x, 0, .0), (x, 0, h)], .028, steelm); pyramidion((x, 0, h), .07, .16, gold)
    for z in (.2, .38): box((0, 0, z), (1.0, .04, .05), steelm, None, .01)


def jack(throw):  # bu nhin dau bi ngo
    R = empty(); R.rotation_euler = (0, 0, math.radians(40))
    lathe([(.02, 0), (.38, 0), (.34, .1), (.22, .66), (.02, .72)], cloak, R, 24); tube([(.2 * math.cos(t * math.tau / 14), .2 * math.sin(t * math.tau / 14), .7) for t in range(14)], .05, red, R, cyclic=True)
    pumpkin((0, 0, 1.0), 1, R)
    up = [(-.22, 0, .6), (-.5, .02, .92), (-.46, .04, 1.3)] if throw else [(-.22, 0, .6), (-.46, -.12, .5), (-.56, -.34, .56)]
    tube(up, [.08, .07, .06], cloak, R); ball(up[-1], .08, candle, R); tube([(.22, 0, .6), (.44, -.12, .48), (.54, -.34, .46)], [.08, .07, .06], cloak, R); ball((.54, -.34, .46), .08, candle, R)
    if throw: pumpkin((-.46, .04, 1.5), .55, R)


def cauldron():  # vac phun lua ma
    lathe([(.02, -.05), (.2, -.05), (.32, .06), (.34, .2), (.28, .3), (.32, .34), (.26, .34), (.24, .3), (.02, .28)], M['rock2']); ball((0, 0, .3), (.24, .24, .05), ecto)
    for x, r in ((-.1, .05), (.08, .07)): ball((x, -.05, .34), r, ecto)
    for s in (-1, 1): ball((s * .26, -.15, -.02), .06, M['rock2'])
    tube([(.33 * math.cos(t * math.tau / 16), .33 * math.sin(t * math.tau / 16), .34) for t in range(16)], .025, gold, cyclic=True)


def boards():  # van san muc: dung len la gay
    rnd = random.Random(7)
    for i in range(6): box((-.66 + i * .265, .1 + rnd.uniform(-.05, .05), -.07 + rnd.uniform(-.02, .02)), (.24, 1.0, .1), M['wood'] if i % 2 else M['wood2'], None, .02, (rnd.uniform(-.04, .04), 0, rnd.uniform(-.06, .06)))
    for y in (-.3, .45): box((0, y, -.17), (1.5, .1, .1), M['wood2'], None, .02)
    for x in (-.5, .3): tube([(x, -.36, -.2), (x + .04, -.38, -.4), (x, -.37, -.6)], [.012, .01, .003], ghostm)


def castle_ground():
    box((0, .15, -.07), (13.8, 1.2, .14), lime, None, .02); box((0, -.46, -.08), (13.84, .05, .1), gold, None, .01)
    for i in range(27): box((-6.6 + i * .5, -.49, -.08), (.1, .02, .05), blue if i % 2 else red, None, .005)
    for row, z in enumerate((-.42, -.98)):
        x = -6.9
        while x < 6.85: w = min(1.15, 6.9 - x); box((x + w / 2, .2, z), (w - .03, 1.0, .54), M['rock'] if (round(x * 3) + row) % 3 else M['rock2'], None, .04); x += w
    dead_tree(-5.7, .9, 2.4); dead_tree(5.6, .9, 2.6); gravestone(-4.5, .7, .9, .08); gravestone(-3.9, .8, .7, -.1); gravestone(4.4, .7, .8, -.06); candelabra(-3.0, .45); pumpkin((3.5, .4, .22), 1); pumpkin((4.0, .2, .14), .6); banner(6.3, .7, 1.7)


castle_items = {
    'ground': (14.2, 5.4, .7, castle_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (bricks(-1.8, 1.8, 2.0, 34, .7), dead_tree(1.15, .85, 1.8), gravestone(-1.35, .6, .8, .08), pumpkin((-.6, .4, .16), .7))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (bricks(-1.5, 1.5, 1.1, 55, .6), candelabra(-.9, .5), banner(.8, .8, 1.5))),
    'ledge-mid': (4, 4, -.2, lambda: (bricks(-1.15, 1.15, 1.3, 21, .7), gravestone(-.75, .7, .9, -.08), pumpkin((.7, .4, .13), .55))),
    'ledge-small': (3, 3, -.3, lambda: bricks(-.75, .75, .9, 12, .6)),
    'ledge-ghost': (4, 4, -.2, spectral),
    'ledge-crack': (3, 3, -.3, boards),
    'summit': (6.8, 6.8, -.4, lambda: (bricks(-2.4, 2.4, 2.2, 88, .75), flag(), dead_tree(-1.85, .85, 2.0), banner(1.3, .8, 1.8), gravestone(2.1, .7, .8, .08), pumpkin((.9, .35, .18), .8))),
    'fence': (2, 2, .3, iron_fence), 'log': (1.4, 1.4, 0, chandelier), 'ghost': (1.4, 1.4, 0, ghost), 'beam': (1.4, 1.4, .2, cauldron),
    'thrower': (2.6, 2.6, .8, lambda: jack(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: jack(True)), 'ball': (1, 1, 0, lambda: pumpkin((0, 0, 0), .55)),
}


def night_mat(a, b):
    """Sanh lau dai: cang xa cang chim vao anh trang xanh tim."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#6A6AC8'); e[1].color = rgb('#1A1838'); return m


def castle_bg():
    sun('key', 2.4, '#B8C8FF', (.3, .6, -.7)); sun('fill', .9, '#8F7FE0', (-.6, .5, -.3), .5)
    SC.world = world([(0, '#14122A'), (.3, '#2A2A58'), (.42, '#6A6AB0'), (.56, '#2F2F60'), (.9, '#0E0C20')], 1.0)
    rnd = random.Random(67); walls = [night_mat('#5A5E90', '#3E4270'), night_mat('#6A6EA0', '#4A4E80'), night_mat('#4E5282', '#363A64')]; darkm = night_mat('#2A2A4E', '#1A1A36')
    moonm = mat('moonm', '#BFD8FF', .4, emit=2.2); glowf = mat('glowf', '#FFD27A', .4, emit=4); clothm = night_mat('#A8284A', '#7A1F3A'); bright = mat('bright', '#FFFFF0', .4, emit=6)
    for row in range(15):  # tuong da lon
        z = row * 10 + 5
        for i in range(-8, 9): box((i * 18 + (row % 2) * 9, 138 + rnd.uniform(-.8, .8), z), (17.4, 3, 9.5), rnd.choice(walls), None, .3)
    box((0, 80, 0), (260, 150, 2), night_mat('#3E4270', '#2A2E54'), None, 0)
    for x, w, h, zc in ((0, 26, 70, 56), (-52, 15, 52, 52), (52, 15, 52, 52), (-92, 13, 44, 50), (92, 13, 44, 50)):  # cua so nhon, trang chieu vao
        box((x, 135.8, zc), (w, 1, h), moonm, None, 0); o = lathe([(.05, 0), (w / 2, 0), (w / 2, 1), (.05, 1)], moonm, None, 32); o.rotation_euler = (math.pi / 2, 0, 0); o.scale = (1, 1, 1.5); o.location = (x, 136.3, zc + h / 2)
        box((x, 135, zc + h * .1), (.9, 1, h * 1.3), darkm, None, 0)
        for dz in (-.25, .15): box((x, 135, zc + h * dz), (w, 1, .9), darkm, None, 0)
        for s in (-1, 1): box((x + s * (w / 2 + 1.2), 134.6, zc + h * .08), (2.4, 2, h * 1.2), darkm, None, .3)
    ball((5, 135, 76), 5.5, bright, None, (0, 0, 0), 24)
    for y in (72, 96, 120):  # hai hang cot
        for s in (-1, 1):
            x = s * (40 + (y - 72) * .7)
            lathe([(.05, 0), (5.6, 0), (5.6, 4), (4.2, 6), (4.2, 116), (6.6, 126), (6.6, 132), (.05, 132)], rnd.choice(walls), None, 24).location = (x, y, 0)
            ball((x - s * 5.6, y - 2, 44), 1.3, glowf, None, (0, 0, 0), 12); box((x - s * 5.2, y - 1, 41), (1.6, 1.6, 3), darkm, None, .2)
    for x in (-26, 26, -74, 74):  # co ru
        box((x, 133, 98), (9, .6, 30), clothm, None, .2); pyramidion((x, 132.6, 80), 4.5, -1, clothm)
    for x, z in ((-20, 104), (24, 110)):  # den chum xa
        tube([(x, 112, 132), (x, 112, z + 4)], .3, darkm, None, 4); tube([(x + 7 * math.cos(t * math.tau / 20), 112 + 3 * math.sin(t * math.tau / 20), z) for t in range(20)], .6, darkm, None, 4, True)
        for k in range(6): a = k * math.tau / 6; ball((x + 7 * math.cos(a), 112 + 3 * math.sin(a), z + 2), .9, glowf, None, (0, 0, 0), 10)
    for _ in range(12):  # doi bay
        y = rnd.uniform(70, 125); x = rnd.uniform(-.7, .7) * y; z = rnd.uniform(40, 110); s = rnd.uniform(1.2, 2.4); ball((x, y, z), (s * .5, s * .4, s * .5), darkm, None, (0, 0, 0), 10)
        for q in (-1, 1): box((x + q * s * 1.1, y, z + s * .3), (s * 1.6, .2, s * .7), darkm, None, .1, (0, -q * .5, 0))


deliver(castle_items, castle_bg, PICK_C)
