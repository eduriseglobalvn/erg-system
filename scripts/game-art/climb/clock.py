"""Hinh map thap dong ho. blender -b --factory-startup --python clock.py -- <out> <ten,ten,...|all>
Dung lai banh rang, xuat anh cua factory.py (va desert.py ben duoi). San la sap go mat dong, ben duoi treo banh rang."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_C, PICK_C = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_C, 'none']
__file__ = os.path.join(HERE, 'factory.py')
exec(compile(open(__file__, encoding='utf8').read(), 'factory.py', 'exec'))

oak = mat('oak', '#B8794A', .55, bump=.35, bscale=30, col2='#8E5634', cscale=9); doak = mat('doak', '#6A3F28', .6, bump=.3, bscale=26)
copper = mat('copper', '#D98A54', .3, .9); face = mat('face', '#FFF4DC', .45, coat=.3); ink = mat('ink', '#2A2230', .5); red = mat('red', '#D9443E', .35, coat=.6)
bird = mat('bird', '#F2C14E', .5, sheen=.4); roof = mat('roof', '#7A3B4A', .5, bump=.2, bscale=20)
M.update(wood=oak, wood2=doak, rope=M['rope'], iron=copper, flame=lampm)
flagm = mat('flag', '#3E6FD8', .75, bump=.2, bscale=40, col2='#2F55B0', cscale=2, sheen=.5)


def deck(x0, x1, seed, drop=1.1):
    """San go: van go doc theo be ngang, nep dong o mep truoc, ben duoi treo mot banh rang dong."""
    rnd = random.Random(seed); w = x1 - x0; cx = (x0 + x1) / 2; x = x0
    while x < x1 - .01:
        pw = min(rnd.uniform(.26, .36), x1 - x); box((x + pw / 2, .15, -.06 - rnd.uniform(0, .015)), (pw - .025, 1.2, .12), oak if rnd.random() < .7 else doak, None, .02); x += pw
    box((cx, -.46, -.1), (w + .04, .06, .16), brass, None, .02)
    for x in (x0 + .1, cx, x1 - .1): ball((x, -.5, -.1), .04, copper)
    box((cx, .15, -.24), (w * .9, .9, .16), doak, None, .03)
    for s in (-1, 1): tube([(cx + s * w * .4, .1, -.3), (cx + s * .15, .1, -drop + .2)], .04, copper)
    g = gear((cx, .1, -drop), .34 + .03 * (seed % 3), 10 + seed % 4, .1, brass, copper); g.rotation_euler = (0, 0, rnd.uniform(0, .3))


def clock_face(c, R, hrs=(2, 8)):
    """Mat dong ho nho: vanh dong, so la vach, hai kim."""
    x, y, z = c; o = lathe([(.01, 0), (R, 0), (R, .06), (.01, .06)], face, None, 40); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (x, y, z)
    tube([(x + R * math.cos(t * math.tau / 40), y - .04, z + R * math.sin(t * math.tau / 40)) for t in range(40)], R * .09, brass, cyclic=True)
    for k in range(12): a = k * math.tau / 12; box((x + R * .8 * math.cos(a), y - .07, z + R * .8 * math.sin(a)), (R * .05, .01, R * .14 if k % 3 == 0 else R * .07), ink, None, .002, (0, a + math.pi / 2, 0))
    for h, L in zip(hrs, (.5, .75)): a = math.pi / 2 - h * math.tau / 12; tube([(x, y - .09, z), (x + R * L * math.cos(a), y - .09, z + R * L * math.sin(a))], R * .035, ink)
    ball((x, y - .1, z), R * .07, brass)


def clock_ground():
    x = -6.9; rnd = random.Random(7)
    while x < 6.89:
        pw = min(rnd.uniform(.28, .38), 6.9 - x); box((x + pw / 2, .15, -.06), (pw - .025, 1.2, .12), oak if rnd.random() < .7 else doak, None, .02); x += pw
    box((0, -.46, -.1), (13.84, .06, .16), brass, None, .02)
    for row, z in enumerate((-.42, -.98)):
        x = -6.9
        while x < 6.85: w = min(1.15, 6.9 - x); box((x + w / 2, .2, z), (w - .03, 1.0, .54), doak if (round(x * 3) + row) % 3 else roof, None, .04); x += w
    gear((-5.6, .9, 1.25), 1.2, 14, .2, brass, copper); gear((-4.2, .95, .75), .7, 10, .2, copper, brass)
    clock_face((4.6, .8, 1.5), 1.1, (10, 2)); box((4.6, .9, .7), (.4, .3, 1.4), doak, None, .04)
    lamp_post(-2.6, .5); blocks(6.1, .6, 2, 1, .42)


def tick_valve():  # van xa hoi dong: thay vent thep cua nha may
    lathe([(.02, -.05), (.3, -.05), (.3, .06), (.17, .1), (.17, .3), (.21, .3), (.21, .38), (.13, .38), (.13, .3), (.02, .3)], copper, None, 24); ball((0, 0, .34), (.12, .12, .03), ink)
    tube([(.22, -.05, .2), (.4, -.05, .2)], .035, brass); g = gear((.42, -.05, .2), .14, 8, .05, red); g.rotation_euler = (0, 0, math.pi / 2)
    for k in range(6): a = k * math.tau / 6; ball((.25 * math.cos(a), .25 * math.sin(a), .07), .03, brass)


def saw_gear():  # banh rang dong lan qua lai, vua vong va cham ban kinh 38 px
    gear((0, 0, 0), .4, 12, .14, brass, copper)


def bob():  # qua lac: dia dong treo duoi, game ve day treo
    o = lathe([(.01, -.05), (.4, -.05), (.44, 0), (.4, .05), (.01, .05)], brass, None, 40); o.rotation_euler = (math.pi / 2, 0, 0)
    tube([(.42 * math.cos(t * math.tau / 40), -.03, .42 * math.sin(t * math.tau / 40)) for t in range(40)], .03, copper, cyclic=True); ball((0, -.07, 0), .1, red)


def hands():  # hang kim dong ho dung nhon
    box((0, 0, .04), (1.1, .5, .12), doak, None, .02); box((0, -.26, .05), (1.12, .04, .08), brass, None, .01)
    for x, h in ((-.4, .44), (-.2, .56), (0, .64), (.2, .56), (.4, .44)):
        bm = bmesh.new(); pts = [(-.07, .1), (.07, .1), (.035, h * .7), (.09, h * .72), (0, h), (-.09, h * .72), (-.035, h * .7)]
        f = bm.faces.new([bm.verts.new((x + a, -.03, b)) for a, b in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, .06, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); from_bm(bm, 'hand', ink if x else red, None, False)


def cuckoo(armed):
    """Nha chim cu: mai doc, mat dong ho nho, cua mo, chim nhao ra (armed: ngam banh rang)."""
    R = empty(); R.rotation_euler = (0, 0, math.radians(30))
    box((0, 0, .6), (.8, .55, .9), oak, R, .05)
    for s in (-1, 1): box((s * .26, 0, 1.24), (.6, .64, .07), roof, R, .02, (0, s * .7, 0))
    for x in (-.32, .32): box((x, -.28, .12), (.08, .05, .24), doak, R, .01)
    def own(f):  # gan vao R moi vat ham f tao ra: toa do cua f la toa do trong R
        n0 = len(COL.objects); f()
        for o in list(COL.objects)[n0:]:
            if o.parent is None: o.parent = R
    own(lambda: clock_face((0, -.3, .78), .2, (3, 9)))
    box((0, -.29, .38), (.26, .02, .2), ink, R, .01); tube([(0, -.3, .3), (0, -.3, -.2)], .015, brass, R); ball((0, -.3, -.24), (.07, .03, .1), brass, R)
    out = -.62 if armed else -.38
    ball((0, out, .42), (.13, .15, .12), bird, R); ball((0, out - .12, .46), .07, bird, R); tube([(0, out - .17, .47), (0, out - .27, .45)], [.035, .005], red, R)
    for s in (-1, 1): ball((s * .045, out - .17, .5), .017, ink, R)
    if armed: tube([(0, -.3, .42), (0, out + .1, .42)], .02, brass, R); own(lambda: gear((0, out - .36, .44), .11, 8, .05, brass))


def clock_bg():
    sun('key', 2.6, '#FFDDA8', (.5, .6, -.62)); sun('fill', 1.0, '#A8B8FF', (-.5, .6, -.3), .5)
    SC.world = world([(0, '#4A3040'), (.3, '#9A6A58'), (.42, '#F2C48A'), (.56, '#8A7AB8'), (.9, '#2E2850')], 1.0)
    rnd = random.Random(53); wall = hall_mat('#A0785F', '#7F5E4C'); tones = [hall_mat(a, b) for a, b in (('#E8B04F', '#C98F3A'), ('#D9884F', '#B86A3A'), ('#C9A26A', '#A8844F'), ('#8F6AB0', '#6F4F90'))]; dark_t = hall_mat('#5A4250', '#46323F')
    win = mat('win', '#FFE0A0', .4, emit=2.4)
    box((0, 140, 60), (260, 2, 200), wall, None, 0); box((0, 80, 0), (260, 130, 2), hall_mat('#9A7A6A', '#7A5E52'), None, 0)
    for i in range(-5, 6):  # cua so vom cao giua cac cot gach
        x = i * 22; box((x + 11, 138.4, 60), (3, 1.4, 200), dark_t, None, 0)
        if i % 2:
            for z in (36, 84):
                box((x, 138.6, z), (9, .6, 22), win, None, 0); ball((x, 138.6, z + 11), (4.5, .3, 4.5), win, None)
                box((x, 138.3, z), (.6, .6, 22), dark_t, None, 0); box((x, 138.3, z + 2), (9, .6, .6), dark_t, None, 0)
    # mat dong ho lon phia sau, kim chi gio khac nhau
    for x, z, R, h in ((-34, 70, 30, (10, 2)), (52, 46, 22, (4, 7))):
        o = lathe([(.01, 0), (R, 0), (R, 1.2), (.01, 1.2)], hall_mat('#FFF0D0', '#E8D2A8'), None, 64); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (x, 134, z)
        tube([(x + R * math.cos(t * math.tau / 64), 133, z + R * math.sin(t * math.tau / 64)) for t in range(64)], R * .07, tones[0], None, 6, True)
        for k in range(12): a = k * math.tau / 12; box((x + R * .82 * math.cos(a), 132.6, z + R * .82 * math.sin(a)), (R * .05, .4, R * .16), dark_t, None, 0, (0, a + math.pi / 2, 0))
        for hh, L in zip(h, (.5, .78)): a = math.pi / 2 - hh * math.tau / 12; tube([(x, 132.2, z), (x + R * L * math.cos(a), 132.2, z + R * L * math.sin(a))], R * .04, dark_t, None, 6)
    for x, z, R, n, k in ((-72, 30, 20, 14, 1), (8, 100, 16, 12, 0), (84, 88, 24, 16, 2), (14, 22, 14, 11, 3), (-80, 104, 13, 10, 0), (90, 24, 12, 10, 1)): gear((x, 128 - R * .1, z), R, n, 3, tones[k], dark_t)
    for z, k, r in ((14, 1, 1.4), (118, 0, 1.2)): tube([(-120, 124, z), (120, 124, z)], r, tones[k], None, 6)
    for x in (-46, 0, 46):  # truc qua lac treo tu tran
        tube([(x, 112, 140), (x, 112, 98)], .3, dark_t, None, 4); o = lathe([(.05, -.8), (5, -.8), (5.4, 0), (5, .8), (.05, .8)], tones[0], None, 32); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (x, 112, 94)
    for _ in range(18):  # dong rang va hop go o san xa
        y = rnd.uniform(52, 92); x = rnd.uniform(-.7, .7) * y; s = rnd.uniform(2.2, 4.0)
        if rnd.random() < .5: gear((x, y, s), s, 9, 1.2, tones[rnd.randrange(4)], dark_t)
        else: box((x, y, s * .5), (s, s, s), tones[rnd.randrange(4)], None, .2, (0, 0, rnd.uniform(-.4, .4)))
    for x in (-66, -22, 22, 66):
        tube([(x, 110, 135), (x, 110, 112)], .3, dark_t, None, 4); lathe([(.05, 4), (2.5, 4), (6, 0), (5.4, -.4), (.05, .4)], dark_t, None, 20).location = (x, 110, 108); ball((x, 110, 107.5), 2.2, win, None, (0, 0, 0), 16)


clock_items = {
    'ground': (14.2, 5, .6, clock_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (deck(-1.8, 1.8, 34, 1.5), clock_face((1.1, .85, .9), .6, (1, 7)), blocks(-1.4, .6, 2, 4))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (deck(-1.5, 1.5, 55, 1.0), lamp_post(-1.05, .55))),
    'ledge-mid': (4, 4, -.2, lambda: (deck(-1.15, 1.15, 21, 1.2), gear((-.6, .8, .45), .4, 9, .14, copper, brass))),
    'ledge-small': (3, 3, -.3, lambda: deck(-.75, .75, 12, .8)),
    'ledge-crack': (3, 3, -.3, rusty),
    'summit': (6.8, 6.8, -.4, lambda: (deck(-2.4, 2.4, 88, 1.8), flag(), gear((-1.6, .9, 1.1), 1.05, 13, .2, brass, copper), gear((-.55, .95, .6), .55, 9, .2, copper, brass), clock_face((1.6, .9, 1.0), .75, (12, 3)))),
    'fence': (2, 2, .3, hands), 'saw': (1.2, 1.2, 0, saw_gear), 'beam': (1.4, 1.4, .2, tick_valve), 'log': (1.2, 1.2, 0, bob),
    'thrower': (2.6, 2.6, .8, lambda: cuckoo(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: cuckoo(True)), 'ball': (1, 1, 0, lambda: nut((0, 0, 0))),
}
deliver(clock_items, clock_bg, PICK_C)
