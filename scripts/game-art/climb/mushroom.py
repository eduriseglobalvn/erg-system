"""Hinh map rung nam. blender -b --factory-startup --python mushroom.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Mu nam la be dung: mat tren phang, rong dung bang vung va cham."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_M, PICK_M = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_M, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#6B5A8E', .85, bump=.7, bscale=5, col2='#463A6B', cscale=1.6), rock2=mat('rock2', '#8674AE', .85, bump=.7, bscale=5, col2='#5C4C8A', cscale=1.6),
         snow=mat('moss', '#3FB88A', .85, bump=.5, bscale=46, col2='#2A8F7A', cscale=2.2, sheen=.3), flame=mat('fl', '#7CFFE0', .4, emit=3))
flagm = mat('flag', '#FFD23F', .75, bump=.2, bscale=40, col2='#F2B01F', cscale=2, sheen=.5)
stemm = mat('stem', '#F1E4CF', .7, sss=.3, bump=.25, bscale=18, col2='#D9C6A8', cscale=4); gill = mat('gill', '#FFE9C2', .6, sss=.4, emit=.35); rim = mat('rim', '#C8F7FF', .4, emit=.5)
caps = [mat('cap%d' % i, a, .45, coat=.5, sss=.2, bump=.12, bscale=10, col2=b, cscale=2.5) for i, (a, b) in enumerate((('#3D6FE0', '#2A4FB8'), ('#7A4FE0', '#5A34B8'), ('#2FA7C9', '#1F7FA8')))]
glow = [mat('glow%d' % i, c, .3, emit=2.6) for i, c in enumerate(('#7CFFE0', '#FF8DF0', '#FFF27A'))]
old = mat('old', '#C98A4A', .85, bump=.6, bscale=16, col2='#8E5A2E', cscale=5); oldgill = mat('oldgill', '#7A4A2A', .9); pinkcap = mat('pinkcap', '#FF5FA8', .3, coat=.8, sss=.3, col2='#FF3D8E', cscale=2); cream = mat('cream', '#FFF6E6', .5, sss=.3)
puffm = mat('puffball', '#D9E87A', .7, sss=.3, bump=.4, bscale=22, col2='#A8C24A', cscale=5); wart = mat('wart', '#8A4FD0', .5, emit=.4); spine = mat('spine', '#C9FF5A', .35, emit=.6); toxic = mat('toxic', '#6B2FA8', .4, coat=.6, col2='#4A1F80', cscale=4)
amber = mat('amber', '#FFB02E', .35, coat=.6, col2='#F2861F', cscale=3); redcap = mat('redcap', '#F2552E', .35, coat=.6, col2='#D93A1F', cscale=3); seedm = mat('seed', '#7CFFE0', .3, emit=2.2)


def clod(x, z, s, seed):
    """Cuc dat reu ma chan nam bam vao."""
    rnd = random.Random(seed)
    for k in range(4): stone((x + rnd.uniform(-.3, .3) * s, .1 + rnd.uniform(-.1, .1), z - rnd.uniform(0, .3) * s), (s * rnd.uniform(.5, .8), s * .7, s * rnd.uniform(.4, .6)), M['rock'] if k % 2 else M['rock2'], seed + k)
    blob([((x + dx * s, .05, z + .16 * s), (.3 * s, .34 * s, .1 * s)) for dx in (-.3, 0, .3)], M['snow'], .025, 5)


def spots(R, squash, m, seed, n):
    rnd = random.Random(seed)
    for _ in range(n):
        a = rnd.uniform(0, math.tau); q = R * rnd.uniform(.1, .82); s = rnd.uniform(.05, .11) * min(1.4, .6 + R * .5)
        ball((q * math.cos(a), q * math.sin(a) * squash, .0), (s, s * squash, .014), m)


def cap(R, capm, stem=1.3, seed=1, lean=.15, glowm=None, under=gill, dots=None):
    """Nam khong lo: mu ban kinh R, mat tren phang o z = 0, chan cong xuong mot cuc dat."""
    sq = min(1, .62 / R + .34); o = lathe([(.02, 0), (R * .93, 0), (R * 1.0, -.05), (R * 1.05, -.14), (R * 1.02, -.24), (R * .9, -.3), (R * .5, -.27), (.12, -.2), (.02, -.2)], capm); o.scale = (1, sq, 1)
    o = lathe([(.1, -.21), (R * .5, -.28), (R * .9, -.31), (R * .97, -.27)], under, None, 48); o.scale = (1, sq, 1)
    tube([(R * .95 * math.cos(t * math.tau / 28), R * .95 * sq * math.sin(t * math.tau / 28), -.012) for t in range(28)], .022, rim, cyclic=True)
    if dots is not False: spots(R, sq, glowm or glow[seed % 3], seed, dots or int(4 + R * 6))
    w = .1 + R * .11; tube([(0, .05, -.18), (lean * .3, .05, -.2 - stem * .4), (lean, .05, -.2 - stem * .8), (lean * 1.1, .05, -.2 - stem)], [w, w * .9, w * 1.05, w * 1.3], stemm)
    tube([(lean * .2 + (w * 1.25) * math.cos(t * math.tau / 14), .05 + (w * 1.25) * math.sin(t * math.tau / 14), -.2 - stem * .3 + .03 * math.sin(t * 2.6)) for t in range(14)], .035, stemm, cyclic=True)
    clod(lean * 1.1, -.25 - stem, .5 + R * .35, seed)
    l = bpy.data.lights.new('ug', 'POINT'); l.energy = 10 + 14 * R; l.color = (.5, 1, .9); l.shadow_soft_size = .2; put(bpy.data.objects.new('ug', l)).location = (0, -R * sq - .2, -.6)


def shroom(x, y, s, capm, glowm=None, tall=1):
    """Nam nho de trang tri, dung tren mat be."""
    o = lathe([(.02, 0), (.09, 0), (.065, .14 * tall), (.06, .3 * tall), (.02, .31 * tall)], stemm); o.location = (x, y, -.02); o.scale = (s,) * 3
    o = lathe([(.02, .24 * tall), (.21, .24 * tall), (.24, .28 * tall), (.2, .37 * tall), (.11, .44 * tall), (.01, .46 * tall)], capm); o.location = (x, y, -.02); o.scale = (s,) * 3
    if glowm:
        for a, z, q in ((-1.6, .31, .034), (-.7, .35, .03), (-2.5, .35, .028), (-1.2, .40, .024)): rr = .22 if z < .33 else .19 if z < .38 else .13; ball((x + s * rr * math.cos(a), y + s * rr * math.sin(a), s * z * tall - .02), s * q, glowm)


def lantern_shroom(x, y):  # nam den: than cao, mu phat sang
    tube([(x, y, -.05), (x + .04, y, .5), (x - .02, y, .95)], [.05, .04, .035], stemm)
    o = lathe([(.02, 0), (.2, 0), (.24, .06), (.2, .2), (.1, .28), (.01, .3)], glow[0]); o.location = (x - .02, y, .92)
    l = bpy.data.lights.new('lg', 'POINT'); l.energy = 30; l.color = (.45, 1, .85); l.shadow_soft_size = .12; put(bpy.data.objects.new('lg', l)).location = (x, y - .3, 1.0)


def withered():  # mu nam kho, mong, nut: dung len la gay
    o = lathe([(.02, 0), (.7, 0), (.76, -.04), (.8, -.1), (.72, -.16), (.3, -.13), (.02, -.12)], old); o.scale = (1, .72, 1)
    o = lathe([(.1, -.125), (.45, -.15), (.72, -.165)], oldgill, None, 48); o.scale = (1, .72, 1)
    rnd = random.Random(5)
    for k in range(7): a = rnd.uniform(-2.8, -.3); tube([(.74 * math.cos(a), .74 * .72 * math.sin(a), -.02), (.5 * math.cos(a + .12), .5 * .72 * math.sin(a + .12), .004), (.25 * math.cos(a - .1), .25 * .72 * math.sin(a - .1), .004)], [.03, .018, .004], oldgill)
    for x in (-.55, -.2, .15, .5): tube([(x, -.5, -.12), (x + .02, -.52, -.24), (x - .02, -.5, -.36 - .08 * abs(x))], [.05, .035, .004], old)
    tube([(0, .05, -.1), (.05, .05, -.5), (-.04, .05, -.9), (0, .05, -1.2)], [.07, .06, .05, .012], stemm)


def bouncer():  # nam nay: mu hong phong cang nhu dem, khoang trang
    o = lathe([(.02, 0), (.3, -.01), (.55, -.07), (.7, -.18), (.76, -.32), (.7, -.44), (.4, -.47), (.02, -.44)], pinkcap); o.scale = (1, .75, 1)
    for k in range(7): a = k * math.tau / 7 - 1.2; ball((.52 * math.cos(a), .52 * .75 * math.sin(a), -.085), (.1, .08, .03), cream)
    ball((0, 0, .0), (.16, .12, .02), cream)
    tube([(0, .05, -.4), (0, .05, -.62), (0, .05, -.82)], [.3, .34, .3], cream)
    for z in (-.56, -.7): tube([(.33 * math.cos(t * math.tau / 16), .05 + .33 * math.sin(t * math.tau / 16), z) for t in range(16)], .03, pinkcap, cyclic=True)
    clod(0, -.9, .7, 6)


def puffball():  # nam phun bao tu: tron, san sui, mieng o dinh
    lathe([(.02, -.05), (.16, -.05), (.2, .08), (.38, .2), (.44, .4), (.38, .6), (.2, .72), (.13, .74), (.1, .7), (.02, .68)], puffm)
    rnd = random.Random(3)
    for _ in range(26): a = rnd.uniform(0, math.tau); z = rnd.uniform(.18, .64); q = .44 * math.sin(math.pi * (z - .05) / .72) ** .6; ball((q * math.cos(a), q * math.sin(a), z), rnd.uniform(.03, .055), wart)
    ball((0, 0, .72), (.11, .11, .03), dark)
    for a in (-.5, 0, .5): tube([(.05 * math.sin(a), -.02, .74), (.16 * math.sin(a), -.03, .86 + .04 * math.cos(a))], [.03, .004], spine)
    blob([((x, -.05, .0), (.18, .22, .07)) for x in (-.25, 0, .25)], M['snow'], .02, 4)


def toxic_patch():  # cum nam gai doc, thap va rong nhu hang rao
    for i, (x, h) in enumerate(((-.36, .4), (0, .56), (.34, .44))):
        tube([(x, 0, -.05), (x, 0, h * .6)], .07, stemm); o = lathe([(.02, 0), (.2, 0), (.22, .05), (.12, .2), (.01, .26)], toxic); o.location = (x, 0, h * .55)
        for k in range(9): a = k * math.tau / 9; d = Vector((math.cos(a), math.sin(a) * .8, .55)).normalized(); c = Vector((x + .13 * math.cos(a), .13 * math.sin(a), h * .55 + .12)); tube([tuple(c), tuple(c + d * .17)], [.03, .003], spine)
        tube([(x, 0, h * .55 + .22), (x, 0, h * .55 + .42)], [.035, .003], spine)
    blob([((x, -.05, .0), (.18, .22, .07)) for x in (-.45, -.15, .15, .45)], M['snow'], .02, 5)


def walker(throw):  # nam biet di: mu nhon mau ho phach, mat cau co
    R = empty(); R.rotation_euler = (0, 0, math.radians(48))
    lathe([(.02, .02), (.24, .02), (.3, .2), (.27, .5), (.2, .66), (.02, .68)], stemm, R)
    lathe([(.02, .6), (.5, .6), (.55, .66), (.42, .82), (.22, 1.04), (.08, 1.24), (.01, 1.3)], amber, R)
    for a, z in ((-1.9, .86), (-1.0, .94), (-2.7, .78), (-.3, .76), (-1.5, .72)): q = .52 if z < .74 else .47 if z < .8 else .4 if z < .9 else .32; ball((q * math.cos(a), q * math.sin(a), z), (.06, .06, .04), glow[0], R)
    for s in (-1, 1):
        ball((s * .11, -.26, .42), (.045, .03, .06), dark, R); tube([(s * .2, -.24, .56), (s * .1, -.28, .52), (s * .04, -.28, .48)], .02, dark, R); ball((s * .14, -.05, .03), (.12, .17, .06), toxic, R)
    tube([(-.07, -.28, .3), (0, -.29, .27), (.07, -.28, .3)], .014, dark, R)
    up = [(-.26, 0, .44), (-.46, .02, .7), (-.44, .04, 1.2)] if throw else [(-.26, 0, .42), (-.44, -.1, .32), (-.4, -.3, .36)]
    tube(up, [.06, .055, .05], stemm, R); tube([(.26, 0, .42), (.44, -.1, .32), (.4, -.3, .34)], [.06, .055, .05], stemm, R)
    if throw: ball((-.44, .04, 1.4), .15, seedm, R)


def seed():
    ball((0, 0, 0), .15, seedm)
    for a in (2.6, 3.14, 3.7): tube([(.1 * math.cos(a), 0, .1 * math.sin(a)), (.3 * math.cos(a), 0, .3 * math.sin(a))], [.06, .004], glow[2])


def bulb():  # hoa phun sang
    lathe([(.02, -.05), (.16, -.05), (.3, .1), (.3, .22), (.2, .32), (.24, .4), (.2, .4), (.14, .32), (.02, .28)], caps[1]); ball((0, 0, .34), (.15, .15, .04), glow[0])
    for k in range(6): a = k * math.tau / 6; tube([(.22 * math.cos(a), .22 * math.sin(a), .34), (.34 * math.cos(a), .34 * math.sin(a), .44), (.4 * math.cos(a), .4 * math.sin(a), .36)], [.06, .05, .004], caps[2])
    blob([((x, -.05, -.0), (.18, .24, .07)) for x in (-.3, 0, .3)], M['snow'], .02, 4)


def mushroom_ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02)
    for x, y, s, k, t in ((-5.9, .8, 4.2, 0, 1.6), (-5.0, 1.0, 2.6, 1, 1.4), (5.3, .9, 4.6, 2, 1.7), (6.2, .7, 2.8, 0, 1.3), (4.4, .5, 1.4, 1, 1)): shroom(x, y, s, caps[k], glow[k], t)
    lantern_shroom(-3.3, .5); shroom(3.4, .3, 1.2, redcap, cream); shroom(-4.3, .1, .9, caps[2], glow[2])
    for x in (-6.4, -2.2, 1.5, 2.6, 5.6): ball((x, -.2, .05), (.05, .05, .04), glow[int(abs(x) * 3) % 3])


mushroom_items = {
    'ground': (14.2, 5, .6, mushroom_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (cap(1.8, caps[0], 1.6, 3, .3), shroom(1.1, .45, 1.9, caps[1], glow[1], 1.5), shroom(-1.3, .4, 1.1, redcap, cream))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (cap(1.5, caps[1], 1.0, 5, -.25), lantern_shroom(-.9, .4), shroom(1.0, .4, 1.3, caps[2], glow[2], 1.3))),
    'ledge-mid': (4, 4, -.2, lambda: (cap(1.15, caps[2], 1.2, 2, .2), shroom(-.7, .35, 1.2, caps[0], glow[0], 1.3))),
    'ledge-small': (3, 3, -.3, lambda: cap(.75, caps[0], .8, 4, -.12)),
    'ledge-crack': (3, 3, -.3, withered),
    'ledge-bounce': (3, 3, -.3, bouncer),
    'summit': (6.8, 6.8, -.4, lambda: (cap(2.4, caps[1], 1.8, 7, .2), flag(), shroom(-1.8, .5, 2.4, caps[0], glow[0], 1.6), shroom(1.5, .5, 1.8, caps[2], glow[2], 1.4), shroom(2.0, .3, 1.0, redcap, cream), lantern_shroom(1.0, .5))),
    'fence': (2, 2, .3, toxic_patch), 'spore': (2, 2, .3, puffball), 'beam': (1.4, 1.4, .2, bulb), 'thrower': (2.6, 2.6, .8, lambda: walker(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: walker(True)), 'ball': (1, 1, 0, seed),
}


def night_mat(a, b):
    """Rung dem: cang xa cang chim vao suong xanh."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#2FA8A0'); e[1].color = rgb('#3A2F8A'); return m


def mushroom_bg():
    sun('key', 1.6, '#9FD8FF', (.5, .6, -.62)); sun('fill', .8, '#B58CFF', (-.5, .6, -.3), .5)
    SC.world = world([(0, '#123A4A'), (.3, '#1F6F78'), (.42, '#3FB8A8'), (.56, '#3A4FA8'), (.9, '#1A1650')], 1.0)
    nx, ny = 320, 210; bm = bmesh.new(); vs = []
    def height(x, y): p = Vector((x * .05, y * .05, 5.3)); return 3 + 3.5 * noise.noise(p * 1.2) + 1.2 * noise.noise(p * 4)
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -95 + 190 * i / (nx - 1); vs.append(bm.verts.new((x, y, height(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    from_bm(bm, 'floor', night_mat('#2F8F7A', '#1F5F6A'))
    rnd = random.Random(17); stem = night_mat('#CFC6E0', '#9A8FC0'); tones = [night_mat(a, b) for a, b in (('#3D6FE0', '#2A4FB8'), ('#7A4FE0', '#5A34B8'), ('#2FA7C9', '#1F7FA8'), ('#D94F9A', '#A8347A'))]
    lights = [mat('bgl%d' % i, c, .3, emit=3) for i, c in enumerate(('#7CFFE0', '#FF8DF0', '#FFF27A'))]
    def giant(x, y, h, R, k):
        z = height(x, y) - 1; lean = rnd.uniform(-.12, .12) * h
        tube([(x, y, z), (x + lean * .4, y, z + h * .5), (x + lean, y, z + h)], [R * .2, R * .13, R * .11], stem, None, 6)
        o = lathe([(.05, 0), (R * .6, .02 * R), (R * .95, -.12 * R), (R, -.3 * R), (R * .8, -.34 * R), (.05, -.2 * R)], tones[k % 4], None, 28); o.location = (x + lean, y, z + h + .3 * R)
        for _ in range(int(5 + R * .5)):
            a = rnd.uniform(-2.9, -.25); q = R * rnd.uniform(.3, .92); s = R * rnd.uniform(.05, .1); ball((x + lean + q * math.cos(a), y + q * math.sin(a), z + h + .3 * R - .32 * R * (q / R) ** 2 + .02 * R), (s, s, s * .5), lights[k % 3], None, (0, 0, 0), 12)
    for x, y, h, R, k in ((-58, 108, 44, 22, 0), (38, 114, 62, 28, 1), (-12, 126, 78, 24, 2), (72, 104, 34, 17, 3), (-80, 124, 60, 20, 1), (12, 92, 20, 10, 3), (-34, 84, 15, 8, 2), (54, 80, 13, 7, 0), (-66, 76, 11, 6, 3), (88, 128, 84, 22, 0), (-40, 134, 100, 26, 3)): giant(x, y, h, R, k)
    for _ in range(60):
        y = rnd.uniform(40, 110); x = rnd.uniform(-.7, .7) * y; h = rnd.uniform(1.2, 3.5); z = height(x, y) - .2; k = rnd.randrange(4)
        tube([(x, y, z), (x, y, z + h)], h * .09, stem, None, 4); o = lathe([(.05, 0), (h * .5, -.1 * h), (h * .55, -.3 * h), (.05, -.2 * h)], tones[k], None, 12); o.location = (x, y, z + h + .25 * h)
    for _ in range(90): y = rnd.uniform(36, 130); ball((rnd.uniform(-.75, .75) * y, y, rnd.uniform(4, 16 + y * .7)), rnd.uniform(.12, .3) * (.5 + y / 90), lights[rnd.randrange(3)], None, (0, 0, 0), 8)


deliver(mushroom_items, mushroom_bg, PICK_M)
