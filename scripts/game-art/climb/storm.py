"""Hinh map bao cat. blender -b --factory-startup --python storm.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_S, PICK_S = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_S, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#B8693F', .85, bump=.8, bscale=5, col2='#8A452B', cscale=1.6), rock2=mat('rock2', '#CF8A54', .85, bump=.8, bscale=5, col2='#A35F38', cscale=1.6),
         snow=mat('sand', '#F0BD72', .85, sss=.1, bump=.35, bscale=30, col2='#DB9C50', cscale=2), flame=mat('fl', '#FFC24A', .5, emit=2.2))
flagm = mat('flag', '#7B3FA0', .75, bump=.2, bscale=40, col2='#5C2A80', cscale=2, sheen=.5)
bone = mat('bone', '#F3E6C8', .55, bump=.2, bscale=30, col2='#D9C49A', cscale=4); rust = mat('rust', '#7A3B26', .6, .6, bump=.5, bscale=30, col2='#B5562B', cscale=6)
dead = mat('dead', '#6B4A38', .85, bump=.7, bscale=14, col2='#4A3024', cscale=3); twig = mat('twig', '#C79A52', .8, col2='#8E6532', cscale=7); rag = mat('rag', '#B5433A', .8, bump=.3, bscale=40, col2='#8E2F2C', cscale=3, sheen=.4)
shell = mat('shell', '#5B2E55', .3, coat=.8, bump=.15, bscale=20, col2='#3D1D3F', cscale=4); belly = mat('belly', '#E8873A', .4, coat=.4); venom = mat('venom', '#B6FF3A', .3, emit=2.4)
arrowm = mat('arrow', '#FFF4DC', .4, coat=.5); arrow2 = mat('arrow2', '#F0701E', .4, coat=.5)


def broken(x, y, h, seed):
    """Cot gay: cac khuc lech nhau, khuc tren cung vo xien."""
    rnd = random.Random(seed); box((x, y, .06), (.5, .5, .18), M['rock2'], None, .03); n = max(1, int(h / .34))
    for i in range(n): lathe([(.01, 0), (.18, 0), (.19, .03), (.19, .29), (.18, .32), (.01, .32)], M['rock2'] if i % 2 else M['rock']).location = (x + rnd.uniform(-.03, .03), y, .15 + i * .34)
    stone((x + .03, y, .15 + n * .34 + .06), (.36, .36, .22), M['rock'], seed).rotation_euler = (.25, .3, 0)


def arch(x, y, w, h):
    """Cong da nua sup: mot cot con dung, thanh ngang gac xien."""
    broken(x - w / 2, y, h, 3); broken(x + w / 2, y, h * .55, 4)
    box((x + .05, y, h * .82 + .2), (w * 1.25, .42, .26), M['rock2'], None, .04, (0, math.atan2(h * .45, w), 0))


def dead_tree(x, y, h, seed):
    rnd = random.Random(seed)
    tube([(x, y, -.1), (x + h * .05, y, h * .35), (x - h * .04, y, h * .7), (x + h * .06, y, h)], [h * .07, h * .05, h * .035, h * .008], dead)
    for z, s, ln in ((.42, 1, .4), (.58, -1, .34), (.76, 1, .22)):
        tip = (x + s * h * ln, y, h * (z + ln * .55)); mid = (x + s * h * ln * .55, y, h * (z + ln * .12))
        tube([(x, y, h * z), mid, tip], [h * .035, h * .024, h * .005], dead); tube([mid, (mid[0] + s * h * .1, y, mid[2] + h * .16)], [h * .018, h * .004], dead)


def drift(x0, x1, y=-.2, seed=1):
    """Cat bi gio don thanh dong lech ve mot phia."""
    rnd = random.Random(seed); blob([((x0 + (x1 - x0) * u, y + rnd.uniform(-.1, .2), .0), (.2 + .25 * u, .3, .05 + .13 * u * u)) for u in [i / 7 for i in range(8)]], M['snow'], .025, 8)


def banner(x, y, h):
    tube([(x, y, -.1), (x, y, h)], .04, dead); tube([(x - .28, y, h - .08), (x + .28, y, h - .08)], .03, dead)
    bm = bmesh.new(); rows = [[bm.verts.new((x - .24 + k * .08, y - .03 + .05 * math.sin(u * .9 + k), h - .1 - u * .07 - (.12 * ((k * 7 + 3) % 4) / 3 if u == 9 else 0))) for k in range(7)] for u in range(10)]
    for a, b in zip(rows, rows[1:]):
        for k in range(6): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    from_bm(bm, 'banner', rag).modifiers.new('t', 'SOLIDIFY').thickness = .02


def stakes():  # coc sat gi va xuong nhon cam xien trong cat
    for i, (x, h, lean) in enumerate(((-.44, .46, -.2), (-.2, .66, -.05), (.04, .58, .1), (.26, .7, .02), (.46, .44, .22))):
        tube([(x, 0, -.08), (x + lean * .5, -.01, h * .55), (x + lean, -.02, h)], [.07, .055, .004], rust if i % 2 else bone)
    for x, h, lean in ((-.32, .36, .12), (.14, .4, -.14), (.36, .3, .1)): tube([(x, -.16, -.06), (x + lean * .5, -.17, h * .55), (x + lean, -.18, h)], [.055, .04, .003], bone)
    box((0, -.06, .2), (1.15, .06, .09), dead, None, .02, (0, .07, 0))
    blob([((x, -.05, .0), (.18, .24, .07)) for x in (-.45, -.15, .15, .45)], M['snow'], .02, 6)


def tumbleweed():
    rnd = random.Random(2)
    for _ in range(85):
        a = Vector([rnd.gauss(0, 1) for _ in range(3)]).normalized(); b = a.cross(Vector([rnd.gauss(0, 1) for _ in range(3)])).normalized(); q = rnd.uniform(.26, .4); span = rnd.uniform(1.2, 2.6)
        tube([tuple((a * math.cos(t) + b * math.sin(t)) * q * (1 + .08 * math.sin(5 * t))) for t in [span * i / 6 for i in range(7)]], [.004] + [rnd.uniform(.012, .02)] * 5 + [.004], twig if rnd.random() < .7 else dead)
    ball((0, 0, 0), .2, dead)


def scorpion(strike):
    R = empty(); R.rotation_euler = (0, 0, math.radians(48))
    for i, (y, q) in enumerate(((-.2, .23), (0, .27), (.22, .25), (.42, .2))): ball((0, y, .3 + .02 * i), (q * 1.05, q * .9, q * .62), shell, R); ball((0, y, .22 + .02 * i), (q * .9, q * .8, q * .4), belly, R)
    ball((0, -.42, .3), (.2, .17, .14), shell, R)
    for s in (-1, 1):
        ball((s * .09, -.56, .36), .045, venom, R)
        for k in range(3): y = -.1 + k * .2; tube([(s * .2, y, .28), (s * .46, y + .04 * (k - 1), .46), (s * .62, y + .08 * (k - 1), .0)], [.05, .045, .02], shell, R)
        tube([(s * .16, -.44, .28), (s * .4, -.6, .34), (s * .36, -.84, .44)], [.07, .06, .06], shell, R)
        ball((s * .34, -.94, .47), (.13, .17, .1), shell, R); tube([(s * .4, -1.0, .47), (s * .38, -1.14, .5)], [.05, .004], belly, R); tube([(s * .27, -1.0, .47), (s * .3, -1.13, .47)], [.04, .004], belly, R)
    tail = [(0, .5, .36), (0, .78, .6), (0, .86, 1.0), (0, .62, 1.38), (0, .22, 1.5)] if strike else [(0, .5, .36), (0, .8, .56), (0, .9, .9), (0, .74, 1.2), (0, .44, 1.3)]
    tube(tail, [.15, .13, .115, .1, .09], shell, R)
    for p in tail[1:]: ball(p, (.14, .12, .12), shell, R)
    tip = tail[-1]; ball(tip, .13, belly, R); tube([tip, (0, tip[1] - .16, tip[2] - .06), (0, tip[1] - .26, tip[2] - .2)], [.07, .05, .004], bone, R)
    if strike: ball((0, tip[1] - .3, tip[2] - .26), .13, venom, R)


def glob():
    ball((0, 0, 0), .15, venom)
    for a in (2.5, 3.1, 3.7): tube([(.08 * math.cos(a), 0, .08 * math.sin(a)), (.2 * math.cos(a), 0, .2 * math.sin(a)), (.32 * math.cos(a), 0, .32 * math.sin(a) + .03)], [.08, .05, .004], venom)


def urn():  # chum vo vui nua trong cat, mieng phun cat
    lathe([(.02, -.06), (.2, -.06), (.3, .08), (.3, .2), (.2, .32), (.19, .36), (.24, .4), (.2, .41), (.14, .34), (.02, .3)], clay)
    for z in (.1, .2): tube([(.31 * math.cos(t * math.tau / 14), .31 * math.sin(t * math.tau / 14), z) for t in range(14)], .02, rust, cyclic=True)
    ball((0, 0, .36), (.15, .15, .04), dark)
    blob([((x, -.08, -.0), (.2, .24, .08)) for x in (-.32, 0, .3)], M['snow'], .02, 5)


def gust_arrow():  # mui ten bao huong gio, chi sang phai
    def plate(pts, y, th, m):
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((px, y, pz)) for px, pz in pts]); f.normal_update(); e = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, th, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = from_bm(bm, 'arrow', m, None, False); b = o.modifiers.new('b', 'BEVEL'); b.width = .03; b.segments = 3; b.limit_method = 'ANGLE'; return o
    def shape(k): return [(-.62 * k, .15 * k), (.08 * k, .15 * k), (.08 * k, .38 * k), (.66 * k, 0), (.08 * k, -.38 * k), (.08 * k, -.15 * k), (-.62 * k, -.15 * k)]
    plate(shape(1.0), 0, .14, arrowm); plate(shape(.8), -.06, .1, arrow2)
    for z, x in ((.3, -.75), (0, -.9), (-.3, -.75)): tube([(x - .2, -.02, z), (x, -.02, z)], [.005, .035], arrowm)


def storm_ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); arch(-5.4, .8, 1.3, 1.7); dead_tree(5.6, .8, 2.2, 3); broken(4.5, .9, 1.1, 8); broken(-3.6, .9, .7, 9); brazier(-2.9, .45); pot(3.3, .3, 1.0)
    drift(-6.5, -4.4, 0, 1); drift(2.4, 4.2, 0, 2); banner(6.3, .5, 1.5)


storm_items = {
    'ground': (14.2, 5, .6, storm_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), arch(.95, .85, 1.0, 1.5), drift(-1.7, -.5, .3, 3), pot(-1.35, .55, .8))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), brazier(-.95, .55), dead_tree(1.05, .8, 1.25, 5))),
    'ledge-mid': (4, 4, -.2, lambda: (ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), broken(-.75, .8, .8, 6), drift(.1, 1.05, .4, 4))),
    'ledge-small': (3, 3, -.3, lambda: ledge(-.75, .75, 0, .9, M, 12, .6)),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), arch(-1.6, .85, 1.2, 1.9), broken(1.4, .8, 1.2, 7), broken(2.05, .85, .5, 2), banner(.9, .6, 1.3), drift(1.2, 2.3, .2, 6))),
    'fence': (2, 2, .3, stakes), 'boulder': (1.2, 1.2, 0, tumbleweed), 'beam': (1.4, 1.4, .2, urn), 'thrower': (2.6, 2.6, .8, lambda: scorpion(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: scorpion(True)), 'ball': (1, 1, 0, glob),
    'gust': (2.4, 1.2, 0, gust_arrow),
}


def dust_mat(a, b, mix=0):
    """Vat cang xa cang chim vao bui cam."""
    m = haze_mat(a, b, None, 0, mix); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#F3B56C'); e[1].color = rgb('#E0894A'); return m


def storm_bg():
    sun('key', 4.2, '#FFC27A', (.86, .42, -.42), .2); sun('fill', .9, '#FFD9A8', (-.5, .6, -.6), .5)
    SC.world = world([(0, '#F3BE78'), (.3, '#F6C683'), (.42, '#F2B36A'), (.56, '#DD8A4A'), (.85, '#9C4E2C')], 1.0)
    nx, ny = 480, 320; bm = bmesh.new(); vs = []
    def height(x, y):
        p = Vector((x * .05, y * .05, 2.6)); wb = noise.noise(p * 2.2) * 4 + noise.noise(p * 6) * 1.4; d = math.sin(y * .16 + x * .05 + wb * .35)
        return 2.5 + 4.6 * (1.06 - math.sqrt(d * d + .03)) + 2.2 * noise.noise(p * 1.3)
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -95 + 190 * i / (nx - 1); vs.append(bm.verts.new((x, y, height(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    from_bm(bm, 'dunes', dust_mat('#F7C987', '#E9A85E')).modifiers.new('s', 'SMOOTH').iterations = 3
    st = dust_mat('#A85C3C', '#7E3F2C'); rnd = random.Random(21)
    def pillar(x, y, h, r, lean=0):
        z = height(x, y) - 2; n = max(2, int(h / (r * 1.6)))
        for i in range(n): o = lathe([(.05, 0), (r, 0), (r * 1.04, r * .15), (r * 1.04, r * 1.45), (r, r * 1.6), (.05, r * 1.6)], st, None, 20); o.location = (x + lean * i * r * 1.6, y, z + i * r * 1.6)
        o = stone((x + lean * n * r * 1.6, y, z + n * r * 1.6 + r * .4), (r * 2.6, r * 2.6, r * 1.1), st, int(x)); o.rotation_euler = (.1, lean * 3 + .12, 0)
        return z + n * r * 1.6
    tops = {x: pillar(x, y, h, r, lean) for x, y, h, r, lean in ((-52, 104, 26, 2.3, 0), (-36, 104, 26, 2.3, 0), (-20, 106, 15, 2.3, .05), (30, 112, 34, 2.6, 0), (48, 112, 34, 2.6, 0), (66, 114, 20, 2.6, -.05), (4, 128, 30, 2.4, 0), (-78, 122, 22, 2.6, .06), (88, 126, 26, 2.6, 0))}
    for x0, x1, y in ((-52, -36, 104), (30, 48, 112)): box(((x0 + x1) / 2, y, tops[x0] + 3.2), (x1 - x0 + 9, 5, 3.4), st, None, .2)
    box((-8, 84, height(-8, 84) + 1), (18, 4, 3), st, None, .2, (0, .3, .25))  # thanh ngang da do, nua vui trong cat
    for k in range(18): u = k / 18; box((14, 136, 1 + 34 * .62 * (u + 1 / 36)), (34 * (1 - u), 34 * (1 - u), 34 * .62 / 18), st, None, .04, (0, 0, .5))
    ball((-34, 139, 66), 6, mat('sun', '#FFE7B0', .5, emit=2.5))
    cl = dust_mat('#F8CB8C', '#EFAF68', .75)
    for cx, cy, cz, s in ((-50, 96, 12, 9), (40, 100, 20, 11), (-6, 118, 30, 12), (64, 124, 44, 13), (-58, 128, 54, 14), (20, 134, 74, 15), (-30, 136, 98, 16), (58, 138, 110, 15)):
        blob([((cx + a * s * 3.2, cy, cz + s * rnd.uniform(-.08, .12)), (s * .9, s * .3, s * rnd.uniform(.07, .14))) for a in [rnd.uniform(-1, 1) for _ in range(22)]], cl, s * .05, 6)


deliver(storm_items, storm_bg, PICK_S)
