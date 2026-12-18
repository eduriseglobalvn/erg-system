"""Hinh map giong bao. blender -b --factory-startup --python thunder.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Tia set (bolt) cao dung 5.6 don vi = BOLT.length, chan o goc toa do."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_H, PICK_H = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_H, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#4A4F72', .7, bump=.9, bscale=5, col2='#2F3352', cscale=1.6), rock2=mat('rock2', '#62688F', .7, bump=.9, bscale=5, col2='#3F4468', cscale=1.6),
         snow=mat('turf', '#5F7A8F', .5, bump=.5, bscale=40, col2='#3F5A78', cscale=2.4, coat=.6), flame=mat('fl', '#FFE36A', .4, emit=3.5), iron=mat('iron', '#23263A', .4, .8),
         wood2=mat('w2', '#3A2E3A', .7, bump=.5, bscale=12, col2='#2A2030'))
flagm = mat('flag', '#FFD23F', .75, bump=.2, bscale=40, col2='#F2A01F', cscale=2, sheen=.5)
obsid = mat('obsid', '#2A2440', .12, coat=1); edge = mat('edge', '#B89CFF', .2, emit=1.4); spark = mat('spark', '#FFF36A', .3, emit=4); core = mat('core', '#FFFFFF', .3, emit=8)
copper = mat('copper', '#E08A4A', .3, .9); steelm = mat('steelm', '#AEB8D0', .3, .85); deadm = mat('dead', '#3F3440', .85, bump=.7, bscale=14, col2='#2A2230', cscale=3)
plume = mat('plume', '#4A4A6A', .6, sheen=.6, bump=.4, bscale=30, col2='#33334F', cscale=4); plume2 = mat('plume2', '#8A8AB0', .6, sheen=.5); beakm = mat('beak', '#FFB03A', .4, coat=.5)


def shard(a, b, r, m):
    a, b = Vector(a), Vector(b); d = b - a; bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=5, radius1=r, radius2=r * .04, depth=d.length, cap_ends=True)
    o = from_bm(bm, 'shard', m, None, False); o.location = (a + b) / 2; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o


def zigzag(a, b, n, sway, r, m, seed):
    """Duong gap khuc tu a den b, lech ngang toi da sway."""
    rnd = random.Random(seed); a, b = Vector(a), Vector(b); pts = [a] + [a.lerp(b, i / n) + Vector((rnd.uniform(.5, 1) * sway * (1 if i % 2 else -1), 0, 0)) for i in range(1, n)] + [b]
    for p, q in zip(pts, pts[1:]): tube([tuple(p), tuple(q)], r, m); ball(tuple(q), r, m)
    return pts


def snag(x, y, h, seed):  # cay chay trui
    rnd = random.Random(seed); tube([(x, y, -.1), (x + h * .05, y, h * .35), (x - h * .04, y, h * .7), (x + h * .06, y, h)], [h * .07, h * .05, h * .035, h * .008], deadm)
    for z, s, ln in ((.42, 1, .4), (.58, -1, .34), (.76, 1, .22)):
        tip = (x + s * h * ln, y, h * (z + ln * .55)); mid = (x + s * h * ln * .55, y, h * (z + ln * .12)); tube([(x, y, h * z), mid, tip], [h * .035, h * .024, h * .005], deadm)


def rod(x, y, h):  # cot thu loi
    tube([(x, y, -.05), (x, y, h)], .03, steelm); ball((x, y, h + .05), .07, copper); lathe([(.02, 0), (.14, 0), (.1, .08), (.02, .1)], M['iron']).location = (x, y, -.02)
    for z in (.3, .5): tube([(x + .06 * math.cos(t * math.tau / 10), y + .06 * math.sin(t * math.tau / 10), h * z) for t in range(10)], .015, copper, cyclic=True)


def puddles(xs):
    for x, w in xs: ball((x, -.1, .0), (w, .22, .012), mat('puddle', '#9FB8E8', .03, coat=1))


def storm_lamp(x, y):
    lantern(x, y, 0, M)


def spikes():  # da den nhon vien tim: thap va rong nhu hang rao
    for x, h, lean in ((-.42, .5, -.14), (-.16, .72, .05), (.12, .62, -.05), (.4, .48, .15)): shard((x, 0, -.06), (x + lean, -.02, h), .13, obsid); shard((x + .02, -.1, -.06), (x + lean, -.1, h * .9), .05, edge)
    for x, h, lean in ((-.3, .34, .1), (0, .4, -.12), (.27, .32, .06)): shard((x, -.16, -.06), (x + lean, -.2, h), .09, obsid)


def coil():  # cuon day phong dien len troi
    lathe([(.02, -.05), (.3, -.05), (.3, .04), (.14, .08), (.1, .3), (.02, .3)], M['iron'], None, 24)
    for z in (.1, .16, .22, .28): tube([(.125 * math.cos(t * math.tau / 14), .125 * math.sin(t * math.tau / 14), z) for t in range(14)], .026, copper, cyclic=True)
    ball((0, 0, .36), (.13, .13, .07), spark)
    for s in (-1, 1): tube([(s * .2, -.2, .0), (s * .24, -.22, .12)], .02, steelm); ball((s * .24, -.22, .14), .035, spark)


def owl(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(40))
    ball((0, 0, .5), (.36, .32, .48), plume, R); ball((0, -.14, .42), (.25, .2, .32), plume2, R); ball((0, 0, 1.0), (.33, .3, .27), plume, R)
    for s in (-1, 1):
        ball((s * .13, -.24, 1.02), (.11, .05, .11), spark, R); ball((s * .13, -.285, 1.02), (.04, .02, .05), dark, R); tube([(s * .03, -.3, 1.14), (s * .25, -.27, 1.2)], .02, dark, R)
        tube([(s * .2, 0, 1.2), (s * .3, 0, 1.4)], [.08, .01], plume, R); ball((s * .14, -.1, .04), (.1, .16, .05), beakm, R)
    tube([(0, -.3, .98), (0, -.37, .93), (0, -.33, .88)], [.05, .035, .004], beakm, R)
    up = [(-.3, 0, .7), (-.52, .02, 1.0), (-.5, .04, 1.32)] if throw else [(-.32, 0, .7), (-.44, -.02, .4), (-.36, -.04, .14)]
    tube(up, [.12, .1, .05], plume, R); tube([(.32, 0, .7), (.44, -.02, .4), (.36, -.04, .14)], [.12, .1, .05], plume, R)
    if throw: orb((-.5, .04, 1.5), R)


def orb(c=(0, 0, 0), parent=None):  # qua cau dien
    ball(c, .12, spark, parent); ball((c[0], c[1] - .07, c[2]), .07, core, parent)
    for a in (.4, 1.9, 3.3, 4.8): tube([(c[0] + .1 * math.cos(a), c[1], c[2] + .1 * math.sin(a)), (c[0] + .2 * math.cos(a + .3), c[1], c[2] + .2 * math.sin(a + .3))], [.03, .004], edge, parent)


def bolt():  # tia set danh thang xuong goc toa do
    pts = zigzag((0, 0, 0), (.1, 0, 5.75), 11, .26, .085, spark, 5); zigzag((0, -.09, 0), (.1, -.09, 5.75), 11, .26, .035, core, 5)
    for i, s in ((3, 1), (6, -1), (8, 1)): p = pts[i]; zigzag(tuple(p), (p.x + s * .55, 0, p.z - .9), 4, .1, .04, spark, i)
    for a in (-1.1, -.5, .5, 1.1): tube([(0, -.05, .05), (.4 * math.sin(a), -.05, .1 + .3 * math.cos(a))], [.05, .004], core)


def thunder_ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); snag(-5.7, .9, 2.3, 1); rod(-4.6, .8, 1.5); snag(5.5, .9, 2.5, 3); rod(6.3, .6, 1.2); storm_lamp(-3.3, .45); puddles(((-1.6, .5), (2.2, .7), (4.0, .4)))
    for x, h in ((3.2, .9), (3.6, .5)): shard((x, .7, -.05), (x + .1, .7, h), h * .3, obsid)


thunder_items = {
    'ground': (14.2, 5, .6, thunder_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), snag(1.2, .85, 1.8, 2), rod(-1.4, .7, 1.0), puddles(((-.3, .5),)))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), storm_lamp(-.9, .5), shard((1.1, .7, -.05), (1.2, .7, .8), .22, obsid), puddles(((.3, .4),)))),
    'ledge-mid': (4, 4, -.2, lambda: (ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), rod(-.8, .7, 1.1), puddles(((.4, .35),)))),
    'ledge-small': (3, 3, -.3, lambda: ledge(-.75, .75, 0, .9, M, 12, .6)),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), snag(-1.9, .85, 2.0, 6), rod(1.5, .7, 1.5), shard((2.1, .8, -.05), (2.2, .8, .9), .25, obsid), puddles(((.8, .5),)))),
    'fence': (2, 2, .3, spikes), 'beam': (1.4, 1.4, .2, coil), 'thrower': (2.6, 2.6, .8, lambda: owl(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: owl(True)), 'ball': (1, 1, 0, orb),
    'bolt': (1.8, 6.2, 2.9, bolt),
}


def gloom_mat(a, b):
    """Nui trong giong: cang xa cang chim vao may xam tim."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#8A8FC0'); e[1].color = rgb('#3A3F6A'); return m


def thunder_bg():
    sun('key', 2.6, '#C8D0FF', (.5, .6, -.6)); sun('fill', 1.0, '#8F7FE0', (-.6, .5, -.3), .5)
    SC.world = world([(0, '#2A2F55'), (.3, '#4A4F80'), (.42, '#B8B0D8'), (.5, '#6A6FA0'), (.7, '#2F3358'), (.95, '#1A1C38')], 1.0)
    rnd = random.Random(61); nx, ny = 320, 210; bm = bmesh.new(); vs = []
    peaks = [(18, 110, 60, 36), (-44, 118, 50, 34), (66, 122, 44, 32), (-12, 134, 36, 28), (-80, 110, 38, 30), (94, 106, 36, 28), (-6, 84, 16, 20), (48, 78, 20, 20), (-46, 78, 18, 20)]
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx):
            x = -95 + 190 * i / (nx - 1); p = Vector((x * .045, y * .045, 5.1)); h = 0; rg = noise.ridged_multi_fractal(Vector((x * .06, y * .06, .7)), .95, 2.1, 5, 1.0, 2.0)
            for a, b, H, R in peaks:
                d = math.hypot(x - a, (y - b) * 1.05) / R
                if d < 1: h = max(h, H * (1 - d) ** .9 * (.7 + .26 * rg))
            vs.append(bm.verts.new((x, y, h + .8 * noise.noise(p * 5))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    from_bm(bm, 'crags', gloom_mat('#5A5F8A', '#3A3F66'))
    cl = [gloom_mat('#5A5F88', '#3F4368'), gloom_mat('#6F74A0', '#4A4F78'), gloom_mat('#44486E', '#2F3254')]
    for y, z, n, s in ((134, 96, 7, 16), (120, 80, 7, 14), (104, 104, 6, 15), (90, 66, 5, 9)):  # tran may giong
        for k in range(n):
            cx = -y * .8 + y * 1.6 * (k + rnd.uniform(.1, .9)) / n; parts = []
            for _ in range(30):
                a = rnd.uniform(-1, 1); q = s * rnd.choice([.2, .26, .34, .44]) * (1.15 - .5 * abs(a)); parts.append(((cx + a * s * 1.5, y + rnd.uniform(-1, 1) * s * .3, z - s * rnd.uniform(-.1, .4) * (1 - a * a * .7)), (q * 1.3, q, q * .8)))
            blob(parts, rnd.choice(cl), s * .05, 5)
    flash = mat('flash', '#FFF8C8', .3, emit=5)
    for x, top, low, seed in ((-48, 84, 44, 1), (30, 78, 52, 2), (78, 70, 34, 3)):  # set danh xa
        pts = zigzag((x, 128, low), (x + rnd.uniform(-6, 6), 128, top), 7, 3.2, .55, flash, seed); p = pts[3]; zigzag(tuple(p), (p.x + 9, 128, p.z - 10), 4, 1.5, .3, flash, seed + 9)


deliver(thunder_items, thunder_bg, PICK_H)
