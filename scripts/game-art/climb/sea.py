"""Hinh map day bien. blender -b --factory-startup --python sea.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_B, PICK_B = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_B, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

glow = mat('glow', '#7FFFE6', .3, emit=2.2)
M.update(rock=mat('rock', '#5E6FB0', .8, bump=.8, bscale=6, col2='#3F4F8F', cscale=1.6), rock2=mat('rock2', '#7C8CC8', .8, bump=.8, bscale=6, col2='#5565A8', cscale=1.6),
         snow=mat('sand', '#F6E3B0', .85, bump=.3, bscale=40, col2='#E6C88A', cscale=2.5), flame=mat('fl', '#8FFFE0', .4, emit=3), iron=mat('iron', '#2A3A5A', .5, .6),
         wood=mat('w1', '#8A6A4A', .8, bump=.6, bscale=12, col2='#5F7A5A', cscale=3), wood2=mat('w2', '#5A4636', .8, bump=.6, bscale=12, col2='#3F5A48', cscale=3), rope=mat('rope', '#7FA88A', .9, bump=.5, bscale=40))
flagm = mat('flag', '#FFD23F', .75, bump=.2, bscale=40, col2='#F2B01F', cscale=2, sheen=.5)
corals = [mat('coral%d' % i, a, .55, sss=.3, bump=.4, bscale=40, col2=b, cscale=6) for i, (a, b) in enumerate((('#FF6F8F', '#E8486F'), ('#FFA23F', '#F2801F'), ('#C86FE8', '#A04FD0')))]
kelpm = mat('kelp', '#3FAF6A', .5, coat=.5, col2='#2A8A5A', cscale=4); shellm = mat('shell', '#E8483F', .3, coat=.7, col2='#C8302F', cscale=5); white = mat('white', '#FFFFFF', .2, coat=1)
urchin = mat('urchin', '#3A2A5A', .35, coat=.6); tip = mat('tip', '#C86FFF', .3, emit=.8); jelly = mat('jelly', '#FF8FD8', .2, sss=.6, coat=1, emit=.5); jelly2 = mat('jelly2', '#B86FFF', .25, emit=1.2)
sting = mat('sting', '#FFF36A', .3, emit=3); bubble = mat('bubble', '#BFF3FF', .05, coat=1, emit=.45); shine = mat('shine', '#FFFFFF', .2, emit=1.5); pearl = mat('pearl', '#FFF3F8', .12, coat=1)
ember = glow  # mieng phun cua vent() sang mau nuoc


def coral(x, y, h, seed, k=0):
    rnd = random.Random(seed)
    def grow(p, d, ln, r, depth):
        q = p + d * ln; tube([tuple(p), tuple((p + q) / 2 + Vector((rnd.uniform(-.03, .03), 0, 0))), tuple(q)], [r, r * .85, r * .7], corals[k])
        if depth == 0: ball(tuple(q), r * .95, corals[k]); return
        for s in (-1, 1): grow(q, (d + Vector((s * rnd.uniform(.4, .8), rnd.uniform(-.25, .25), rnd.uniform(.1, .5)))).normalized(), ln * .72, r * .72, depth - 1)
    grow(Vector((x, y, -.05)), Vector((0, 0, 1)), h * .36, h * .075, 3)


def kelp(x, y, h, seed):
    rnd = random.Random(seed)
    for j in range(3):
        ph = rnd.uniform(0, 6); hh = h * rnd.uniform(.7, 1); n = 7; pts = [(x + (j - 1) * .12 + .1 * math.sin(ph + i * 1.3) * (i / n), y + .04 * j, -.05 + hh * i / n) for i in range(n + 1)]
        tube(pts, [.035] * n + [.006], kelpm)
        for i in range(1, n): s = 1 if i % 2 else -1; ball((pts[i][0] + s * .09, pts[i][1], pts[i][2]), (.1, .02, .045), kelpm, None, (0, -s * .5, 0))


def star(x, y):
    for k in range(5): a = k * math.tau / 5 + .3; tube([(x, y, .02), (x + .13 * math.cos(a), y + .13 * math.sin(a), .015)], [.05, .012], corals[1])


def jelly_lamp(x, y):  # sua phat sang trong long den
    lantern(x, y, 0, M)


def spiky(c, r, n, ln, seed, m=urchin):
    rnd = random.Random(seed); ball(c, r, m)
    for _ in range(n):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), abs(rnd.gauss(0, 1)) - .25)).normalized(); p = Vector(c)
        tube([tuple(p + d * r * .8), tuple(p + d * (r + ln))], [.03, .003], m); ball(tuple(p + d * (r + ln)), .014, tip)


def urchins():  # ba con nhim bien: thap va rong nhu hang rao
    for i, (x, r) in enumerate(((-.3, .15), (.02, .19), (.32, .14))): spiky((x, -.02 * i, r * .9), r, 34, r * 1.35, i)
    blob([((x, -.02, .0), (.2, .24, .05)) for x in (-.45, -.15, .15, .45)], M['snow'], .02, 6)


def jellyfish():  # tam o goc toa do, vua vong va cham ban kinh 38 px
    lathe([(.02, .3), (.14, .28), (.27, .18), (.33, .04), (.31, -.03), (.2, -.0), (.02, .02)], jelly, None, 32)
    for k in range(7): a = k * math.tau / 7; ball((.2 * math.cos(a), .2 * math.sin(a) - .05, .1), (.045, .03, .045), jelly2)
    for k in range(7):
        x = -.24 + .08 * k; ph = k * 1.7; ln = .3 + .08 * (k % 3)
        tube([(x, 0, .0), (x + .04 * math.sin(ph), 0, -ln * .35), (x - .04 * math.sin(ph), 0, -ln * .7), (x + .03 * math.sin(ph), 0, -ln)], [.03, .024, .018, .004], jelly2 if k % 2 else jelly)
        ball((x + .03 * math.sin(ph), -.02, -ln), .035, sting)
    for s in (-1, 1): ball((s * .1, -.28, .12), (.035, .02, .045), dark); tube([(s * .04, -.3, .17), (s * .17, -.29, .22)], .014, dark)


def crab(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(30))
    ball((0, 0, .34), (.46, .34, .25), shellm, R); ball((0, -.1, .28), (.36, .26, .18), M['snow'], R)
    for s in (-1, 1):
        tube([(s * .14, -.2, .5), (s * .16, -.24, .74)], .03, shellm, R); ball((s * .16, -.25, .8), .085, white, R); ball((s * .16, -.325, .8), .04, dark, R)
        for k in range(3): tube([(s * .36, .16 - .16 * k, .3), (s * .64, .2 - .2 * k, .38), (s * .72, .22 - .22 * k, .0)], [.06, .05, .02], shellm, R)
    tube([(-.12, -.33, .3), (0, -.36, .26), (.12, -.33, .3)], .016, dark, R)
    def claw(arm, open_to):
        tube(arm, .065, shellm, R); c = Vector(arm[-1]); ball(tuple(c), (.15, .1, .13), shellm, R)
        for s in (-1, 1): tube([tuple(c + Vector((s * .08, 0, .05))), tuple(c + Vector((s * open_to, 0, .2))), tuple(c + Vector((s * open_to * .4, 0, .3)))], [.05, .04, .008], shellm, R)
    claw([(.4, -.15, .36), (.6, -.3, .34), (.66, -.36, .5)], .1)
    claw([(-.4, -.1, .4), (-.58, 0, .8), (-.5, .04, 1.14)] if throw else [(-.4, -.15, .36), (-.6, -.3, .34), (-.66, -.36, .5)], .13 if throw else .1)
    if throw:
        before = set(COL.objects); spiky((-.5, .04, 1.5), .1, 22, .09, 4)
        for o in set(COL.objects) - before: o.parent = R


def bubbles_tile():  # mot nhip cot bong bong cao 2 don vi, lap lai theo chieu doc
    rnd = random.Random(8)
    for i in range(24):
        x = rnd.uniform(-.3, .3); z = -1 + (i + rnd.uniform(0, .8)) / 12; q = rnd.choice((.04, .06, .08, .12)); q = min(q, .42 - abs(x))
        for dz in (-2, 0, 2): ball((x, 0, z + dz), q, bubble); ball((x - q * .35, -q * .9, z + dz + q * .35), q * .22, shine)


def sea_ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); kelp(-5.8, .9, 2.4, 1); coral(-4.8, .8, 1.2, 2, 0); kelp(5.6, .9, 2.6, 3); coral(4.6, .8, 1.4, 4, 2); coral(6.3, .6, .9, 5, 1); jelly_lamp(-3.3, .45)
    star(-2.0, .2); star(2.4, .3); lathe([(.02, 0), (.3, 0), (.34, .1), (.3, .34), (.2, .5), (.24, .56), (.2, .58), (.02, .5)], corals[1]).location = (3.5, .6, -.03)


sea_items = {
    'ground': (14.2, 5, .6, sea_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), kelp(1.1, .85, 1.9, 2), coral(-1.3, .6, .9, 4, 1), star(-.4, .2))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), jelly_lamp(-.9, .5), coral(1.05, .7, 1.0, 3, 0))),
    'ledge-mid': (4, 4, -.2, lambda: (ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), coral(-.75, .7, 1.0, 5, 2), star(.6, .2))),
    'ledge-small': (3, 3, -.3, lambda: ledge(-.75, .75, 0, .9, M, 12, .6)),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), kelp(-1.9, .85, 2.0, 6), coral(1.5, .7, 1.3, 6, 0), coral(2.1, .8, .8, 7, 1), star(.9, .2))),
    'fence': (2, 2, .3, urchins), 'saw': (1.4, 1.4, 0, jellyfish), 'beam': (1.4, 1.4, .2, vent),
    'thrower': (2.6, 2.6, .8, lambda: crab(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: crab(True)), 'ball': (1, 1, 0, lambda: spiky((0, 0, 0), .1, 26, .09, 4)),
    'bubbles': (1, 2, 0, bubbles_tile),
}


def deep_mat(a, b):
    """Day bien: cang xa cang chim vao mau nuoc, sang dan len phia mat bien."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#2A6FC0'); e[1].color = rgb('#7FE0F2'); return m


def sea_bg():
    sun('key', 3.4, '#BFF3FF', (.3, .5, -.8)); sun('fill', 1.0, '#6F9FFF', (-.5, .6, -.3), .5)
    SC.world = world([(0, '#0E2F6A'), (.3, '#1F5FA8'), (.45, '#3F9AD8'), (.62, '#7FDCEF'), (.9, '#DFFBFF')], 1.0)
    rnd = random.Random(52); nx, ny = 240, 160; bm = bmesh.new(); vs = []
    def floor(x, y): p = Vector((x * .04, y * .04, 2.2)); return 3 * noise.noise(p) + 1.2 * noise.noise(p * 3) + max(0, abs(x) - 55) * .5
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -110 + 220 * i / (nx - 1); vs.append(bm.verts.new((x, y, floor(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    from_bm(bm, 'floor', deep_mat('#D8C898', '#A8A888'))
    woodm = deep_mat('#7A5A40', '#4F4A3A'); darkw = deep_mat('#4A3A30', '#33302A'); sail = deep_mat('#C8C0A0', '#9A9A88')
    S = empty(); S.location = (-18, 112, 9); S.rotation_euler = (.1, -.22, .35)  # tau dam nghieng tren day
    ball((0, 0, 0), (30, 8, 9), woodm, S, seg=32); box((0, 0, 4), (52, 14, 9), woodm, S, .8); box((-20, 0, 12), (16, 13, 9), darkw, S, .6); box((24, 0, 9.5), (9, 11, 4), darkw, S, .5)
    for x, h in ((-6, 44), (12, 34)):
        tube([(x, 0, 6), (x, 0, 6 + h)], .9, darkw, S, 6); tube([(x - 9, 0, 6 + h * .7), (x + 9, 0, 6 + h * .7)], .6, darkw, S, 6)
        bm = bmesh.new(); rows = [[bm.verts.new((x - 8 + 16 * u / 6, .6 * math.sin(u + v), 6 + h * .7 - v * h * .09 * (1 if (u * 3 + v) % 5 else .5))) for u in range(7)] for v in range(5)]
        for a, b in zip(rows, rows[1:]):
            for u in range(6):
                if (u + len(rows)) % 4 or a is rows[0]: bm.faces.new((a[u], a[u + 1], b[u + 1], b[u]))
        from_bm(bm, 'sail', sail, S)
    for k in range(-3, 4): ball((k * 6, -7.6, 3), (1.1, .5, 1.1), darkw, S, seg=12)
    kelps = [deep_mat('#3FA86A', '#2A805A'), deep_mat('#5FC07A', '#3F9A6A')]
    for _ in range(60):
        y = rnd.uniform(46, 136); x = rnd.uniform(-.75, .75) * y; h = rnd.uniform(14, 44) * (.5 + y / 200); ph = rnd.uniform(0, 6); z = floor(x, y) - 1
        if abs(x + 18) < 30 and y > 96: continue
        tube([(x + 1.6 * math.sin(ph + i * 1.1), y, z + h * i / 6) for i in range(7)], [.7 + y * .004] * 6 + [.1], rnd.choice(kelps), None, 5)
    tones = [deep_mat(a, b) for a, b in (('#FF7F9A', '#E0587A'), ('#FFAF5A', '#F28A3A'), ('#C87FE8', '#A05FD0'), ('#6F86C8', '#4F62A8'))]
    for _ in range(34):
        y = rnd.uniform(44, 130); x = rnd.uniform(-.8, .8) * y; s = rnd.uniform(3, 8); z = floor(x, y)
        blob([((x + rnd.uniform(-1, 1) * s, y + rnd.uniform(-.3, .3) * s, z + rnd.uniform(0, .8) * s), (s * rnd.uniform(.3, .55),) * 3) for _ in range(6)], rnd.choice(tones), s * .09, 4)
    ray = haze_mat('#DFFBFF', '#BFF3FF', None, 0, 1.6)
    for x in (-70, -34, 6, 44, 82): tube([(x + 26, 139, 130), (x, 139, 20)], [5, 9], ray, None, 6)
    fish = deep_mat('#3F5FA8', '#2F4F90')
    for cx, cz in ((-44, 70), (38, 84), (60, 46)):
        for _ in range(9): x = cx + rnd.uniform(-9, 9); z = cz + rnd.uniform(-5, 5); ball((x, 120, z), (1.6, .5, .7), fish, None, (0, 0, 0), 12); ball((x - 1.9, 120, z), (.6, .3, .8), fish, None, (0, 0, 0), 8)


deliver(sea_items, sea_bg, PICK_B)
