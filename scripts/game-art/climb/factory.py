"""Hinh map nha may do choi. blender -b --factory-startup --python factory.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. San thep la be dung: mep truoc soc vang den, rong dung bang vung va cham."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_T, PICK_T = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_T, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

steel = mat('steel', '#C9D3E3', .35, .7, bump=.15, bscale=40, col2='#A9B6CC', cscale=6); dsteel = mat('dsteel', '#56617E', .45, .7, bump=.2, bscale=30); yellow = mat('yellow', '#FFC61A', .4, coat=.5); black = mat('black', '#23283A', .5)
toy = [mat('toy%d' % i, c, .3, coat=.7) for i, c in enumerate(('#E8383B', '#2F7BE8', '#3DBE5A', '#FFB81F', '#8E5BE0'))]
rubber = mat('rubber', '#2B3044', .7, bump=.3, bscale=60); brass = mat('brass', '#F2B544', .3, .9); rustm = mat('rust', '#9A5A3A', .7, .4, bump=.6, bscale=24, col2='#C97A3F', cscale=7)
lampm = mat('lamp', '#FFD98A', .4, emit=3); eyeg = mat('eyeg', '#7CFFB0', .3, emit=2.5); white = mat('white', '#F4F6FB', .4, coat=.4)
M.update(wood=steel, wood2=dsteel, rope=mat('chain', '#8E99B5', .4, .8), iron=dsteel, flame=lampm)
flagm = mat('flag', '#2FBF71', .75, bump=.2, bscale=40, col2='#1F9A58', cscale=2, sheen=.5)
_bridge = bridge


def bridge(*a):  # san nang khong co tuyet dong tren mat
    global blob
    keep = blob; blob = lambda *x, **y: None; _bridge(*a); blob = keep


def gear(c, R, teeth, th, m, hub=None):
    """Banh rang nhin tu phia truoc, truc doc theo y."""
    bm = bmesh.new(); pts = []
    for i in range(teeth): a = i * math.tau / teeth; d = math.tau / teeth; pts += [(R * .82, a), (R * .84, a + d * .16), (R, a + d * .28), (R, a + d * .56), (R * .84, a + d * .68)]
    f = bm.faces.new([bm.verts.new((q * math.cos(a), -th / 2, q * math.sin(a))) for q, a in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, th, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = from_bm(bm, 'gear', m, None, False); o.location = c; b = o.modifiers.new('b', 'BEVEL'); b.width = R * .03; b.segments = 2; b.limit_method = 'ANGLE'
    for q, dy, mm in ((R * .5, .02, hub or dsteel), (R * .2, .05, brass)): d = lathe([(.01, 0), (q, 0), (q * .92, R * .08), (.01, R * .09)], mm, None, 24); d.rotation_euler = (math.pi / 2, 0, 0); d.location = (c[0], c[1] - th / 2 - dy + .02, c[2])
    return o


def stripes(x0, x1, y, z, h):
    n = max(2, round((x1 - x0) / .3)); w = (x1 - x0) / n
    for i in range(n): box((x0 + w * (i + .5), y, z), (w, .05, h), yellow if i % 2 else black, None, .004)


def walkway(x0, x1, seed, drop=1.1):
    """San thep: mat sang phang, mep truoc soc canh bao, gian do thon xuong mot binh mau."""
    rnd = random.Random(seed); w = x1 - x0; cx = (x0 + x1) / 2
    box((cx, .15, -.06), (w, 1.2, .12), steel, None, .015); stripes(x0, x1, -.46, -.07, .14)
    for i in range(round(w / .24)): box((x0 + .12 + i * .24, .15, .004), (.03, 1.1, .012), white, None, .003)
    box((cx, .15, -.22), (w * .94, .8, .2), dsteel, None, .03)
    for x in (x0 + .12, x1 - .12): ball((x, -.3, -.22), .04, brass)
    a, b = rnd.sample(range(5), 2)
    tube([(x0 + .2, -.2, -.42), (cx, -.2, -.42), (x1 - .2, -.2, -.42)], .085, toy[a])
    for x in (x0 + .2, cx - w * .2, cx + w * .2, x1 - .2): tube([(x - .03, -.2, -.42), (x + .03, -.2, -.42)], .115, dsteel)
    for s in (-1, 1): tube([(cx + s * w * .42, .1, -.3), (cx + s * .12, .1, -drop)], .045, dsteel)
    lathe([(.02, -.3), (.2, -.3), (.26, -.2), (.26, .16), (.2, .26), (.02, .26)], toy[b]).location = (cx, .1, -drop)
    tube([(.27 * math.cos(t * math.tau / 16) + cx, .1 + .27 * math.sin(t * math.tau / 16), -drop) for t in range(16)], .025, brass, cyclic=True)


def blocks(x, y, n, seed, s=.34):
    """Chong khoi go do choi."""
    rnd = random.Random(seed)
    for i in range(n): box((x + rnd.uniform(-.04, .04), y, s * (i + .5)), (s, s, s), toy[(seed + i) % 5], None, .03, (0, 0, rnd.uniform(-.3, .3)))


def lamp_post(x, y):
    tube([(x, y, -.05), (x, y, .9), (x + .1, y, 1.15), (x + .3, y, 1.18)], [.045, .04, .035, .03], dsteel)
    lathe([(.02, .1), (.08, .1), (.2, -.04), (.17, -.05), (.02, -.03)], toy[3]).location = (x + .32, y, 1.1); ball((x + .32, y, 1.04), .075, lampm)
    l = bpy.data.lights.new('lg', 'POINT'); l.energy = 28; l.color = (1, .8, .4); l.shadow_soft_size = .12; put(bpy.data.objects.new('lg', l)).location = (x + .32, y - .3, .95)


def conveyor():  # bang chuyen: than cao su phang, game ve lop mui ten chay o tren
    box((0, 0, -.12), (3.0, 1.0, .24), rubber, None, .01)
    box((0, .05, -.36), (2.8, .8, .2), dsteel, None, .03); stripes(-1.4, 1.4, -.37, -.36, .1)
    for x in (-1.3, 1.3): d = lathe([(.01, 0), (.12, 0), (.11, .05), (.01, .06)], brass, None, 24); d.rotation_euler = (math.pi / 2, 0, 0); d.location = (x, -.4, -.36)
    box((.75, .05, -.66), (.6, .6, .42), toy[0], None, .05); gear((.75, -.3, -.66), .2, 9, .08, brass); tube([(-.6, .1, -.44), (-.6, .1, -.9)], .07, toy[1]); tube([(-.63, .1, -.9), (-.57, .1, -.9)], .11, dsteel)
    for s in (-1, 1): tube([(s * 1.2, .1, -.44), (s * .9, .1, -1.0)], .04, dsteel)


def belt_tile():  # mot nhip cua bang chuyen, lap lai moi 0.6 don vi; mui ten chi sang phai
    box((0, 0, -.12), (1.2, 1.0, .24), rubber, None, .0)
    for s in (-1, 1): box((0, -.51, -.12 + s * .045), (.2, .03, .05), yellow, None, .008, (0, s * .5, 0))
    box((-.2, 0, .0), (.04, 1.0, .02), dsteel, None, .004)


def rusty():  # tam ton gi mong treo tren hai thanh manh: dung len la sap
    rnd = random.Random(5); x = -.75
    while x < .74:
        w = min(rnd.uniform(.32, .46), .75 - x); box((x + w / 2, .1, -.03 - rnd.uniform(0, .025)), (w - .02, 1.0, .05), rustm, None, .008, (0, rnd.uniform(-.04, .04), 0)); x += w
    for x in (-.55, .55): tube([(x, .1, -.06), (x * .9, .1, -.5), (x * .5, .1, -.8)], [.03, .025, .008], rustm)
    stripes(-.75, .75, -.41, -.05, .05)


def piston():  # dau bua dap: tam o goc toa do, vua vong va cham ban kinh 38 px
    lathe([(.02, -.38), (.36, -.38), (.38, -.34), (.38, -.26), (.3, -.22), (.3, .1), (.24, .18), (.1, .2), (.1, .5), (.02, .5)], toy[0], None, 32)
    for z in (-.3,): tube([(.385 * math.cos(t * math.tau / 24), .385 * math.sin(t * math.tau / 24), z) for t in range(24)], .03, dsteel, cyclic=True)
    for k in range(8): a = k * math.tau / 8; box((.3 * math.cos(a), .3 * math.sin(a), -.06), (.12, .03, .26), yellow if k % 2 else black, None, .004, (0, 0, a + math.pi / 2))
    tube([(.105 * math.cos(t * math.tau / 16), .105 * math.sin(t * math.tau / 16), .3) for t in range(16)], .025, brass, cyclic=True)


def spikes():  # day mui khoan thep tren de soc vang den
    box((0, 0, .04), (1.1, .5, .12), dsteel, None, .02); stripes(-.55, .55, -.26, .04, .1)
    for i, (x, h) in enumerate(((-.4, .44), (-.2, .56), (0, .64), (.2, .56), (.4, .44))):
        lathe([(.02, .1), (.1, .1), (.085, .2), (.01, h)], steel, None, 12).location = (x, 0, 0)
        for z in (.2, .3): tube([(x + (.1 - z * .14) * math.cos(t * math.tau / 10), (.1 - z * .14) * math.sin(t * math.tau / 10), z) for t in range(10)], .012, toy[0], cyclic=True)


def robot(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(48))
    box((0, 0, .5), (.62, .5, .56), toy[1], R, .06); box((0, -.26, .5), (.34, .03, .26), white, R, .02); box((0, 0, 1.02), (.5, .44, .38), toy[3], R, .06)
    for s in (-1, 1):
        ball((s * .11, -.23, 1.05), (.07, .03, .07), eyeg, R); box((s * .15, 0, .12), (.2, .34, .24), dsteel, R, .04); tube([(s * .27, 0, 1.02), (s * .31, 0, 1.02)], .07, dsteel, R)
        ball((s * .09, -.28, .56 - .0), .03, toy[0 if s < 0 else 2], R)
    box((0, -.23, .92), (.2, .02, .04), black, R, .005); tube([(0, 0, 1.2), (0, 0, 1.4)], .02, dsteel, R); ball((0, 0, 1.43), .05, toy[0], R)
    tube([(0, .25, .5), (0, .42, .5)], .03, brass, R); tube([(.1 * math.cos(t * math.tau / 10), .44, .5 + .12 * math.sin(t * math.tau / 10)) for t in range(10)], .03, brass, R, cyclic=True)
    up = [(-.33, 0, .66), (-.52, .02, .92), (-.5, .04, 1.3)] if throw else [(-.33, 0, .64), (-.5, -.1, .46), (-.44, -.34, .46)]
    tube(up, .06, dsteel, R); ball(up[-1], .09, toy[0], R); tube([(.33, 0, .64), (.5, -.1, .46), (.44, -.34, .44)], .06, dsteel, R); ball((.44, -.34, .44), .09, toy[0], R)
    if throw: nut().parent = R; COL.objects[-1].parent = R


def nut(at=(-.5, .04, 1.5)):
    o = lathe([(.07, -.06), (.17, -.06), (.17, .06), (.07, .06)], brass, None, 6); o.rotation_euler = (math.pi / 2, 0, .3); o.location = at
    for f in o.data.polygons: f.use_smooth = False
    ball(at, (.075, .09, .075), black); return o


def vent():  # ong xa hoi nuoc co van do
    lathe([(.02, -.05), (.3, -.05), (.3, .06), (.17, .1), (.17, .3), (.21, .3), (.21, .38), (.13, .38), (.13, .3), (.02, .3)], steel, None, 24); ball((0, 0, .34), (.12, .12, .03), black)
    tube([(.22, -.05, .2), (.4, -.05, .2)], .035, dsteel); g = gear((.42, -.05, .2), .14, 8, .05, toy[0]); g.rotation_euler = (0, 0, math.pi / 2)
    for k in range(6): a = k * math.tau / 6; ball((.25 * math.cos(a), .25 * math.sin(a), .07), .03, brass)


def factory_ground():
    box((0, .15, -.06), (13.8, 1.2, .12), steel, None, .015); stripes(-6.9, 6.9, -.46, -.07, .14)
    for i in range(57): box((-6.72 + i * .24, .15, .004), (.03, 1.1, .012), white, None, .003)
    for row, z in enumerate((-.42, -.98)):
        x = -6.9
        while x < 6.85: w = min(1.15, 6.9 - x); box((x + w / 2, .2, z), (w - .03, 1.0, .54), dsteel if (round(x * 3) + row) % 3 else toy[(round(x) + row) % 5], None, .04); x += w
    gear((-5.6, .9, 1.25), 1.2, 14, .2, toy[3], toy[0]); gear((-4.2, .95, .75), .7, 10, .2, toy[1], toy[3]); blocks(4.6, .6, 3, 1, .5); blocks(5.25, .7, 2, 3, .5); blocks(6.0, .5, 4, 2, .44)
    lamp_post(-3.0, .5); lathe([(.02, 0), (.5, 0), (.55, .1), (.55, 1.0), (.4, 1.25), (.02, 1.3)], toy[2]).location = (3.3, .8, 0); tube([(3.3, .8, 1.25), (3.3, .8, 1.7), (3.8, .8, 1.9)], .1, steel)


factory_items = {
    'ground': (14.2, 5, .6, factory_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (walkway(-1.8, 1.8, 34, 1.5), gear((1.1, .85, .85), .8, 11, .18, toy[3], toy[1]), blocks(-1.4, .6, 2, 4))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (walkway(-1.5, 1.5, 55, 1.0), lamp_post(-1.05, .55), blocks(1.1, .7, 3, 1))),
    'ledge-mid': (4, 4, -.2, lambda: (walkway(-1.15, 1.15, 21, 1.2), blocks(-.8, .7, 2, 2), blocks(-.4, .75, 1, 5))),
    'ledge-small': (3, 3, -.3, lambda: walkway(-.75, .75, 12, .8)),
    'ledge-crack': (3, 3, -.3, rusty),
    'ledge-belt': (4, 2, -.4, conveyor), 'belt': (.6, .5, -.13, belt_tile),
    'summit': (6.8, 6.8, -.4, lambda: (walkway(-2.4, 2.4, 88, 1.8), flag(), gear((-1.6, .9, 1.1), 1.05, 13, .2, toy[0], toy[3]), gear((-.55, .95, .6), .55, 9, .2, toy[1], toy[3]), blocks(1.4, .7, 4, 3, .4), blocks(2.0, .6, 2, 1, .4))),
    'fence': (2, 2, .3, spikes), 'saw': (1.2, 1.2, 0, piston), 'beam': (1.4, 1.4, .2, vent), 'thrower': (2.6, 2.6, .8, lambda: robot(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: robot(True)), 'ball': (1, 1, 0, lambda: nut((0, 0, 0))),
}


def hall_mat(a, b):
    """Xuong may: cang xa cang chim vao anh den vang."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#FFC98A'); e[1].color = rgb('#5C7FC9'); return m


def factory_bg():
    sun('key', 3.0, '#FFE2B0', (.5, .6, -.62)); sun('fill', 1.0, '#9FC0FF', (-.5, .6, -.3), .5)
    SC.world = world([(0, '#6A4A5A'), (.3, '#C98A6A'), (.42, '#FFCF94'), (.56, '#7F9AD6'), (.9, '#2F3F7A'), ], 1.0)
    rnd = random.Random(41); wall = hall_mat('#7F8FBF', '#66769F'); tones = [hall_mat(a, b) for a, b in (('#E8504F', '#C93A3F'), ('#4F8FE8', '#3A70C9'), ('#55C870', '#3FA85A'), ('#FFC23F', '#F2A01F'), ('#9A6BE8', '#7A4FC9'))]; dark_t = hall_mat('#4A557A', '#3A4466')
    win = mat('win', '#FFE09A', .4, emit=2.2)
    box((0, 140, 60), (260, 2, 200), wall, None, 0); box((0, 80, 0), (260, 130, 2), hall_mat('#8E86A8', '#6F6890'), None, 0)
    for i in range(-5, 6):
        for z in (30, 62, 94):
            if (i + z) % 3: box((i * 22, 138.6, z), (11, .6, 17), win, None, 0); box((i * 22, 138.4, z), (.8, .8, 17), dark_t, None, 0); box((i * 22, 138.4, z), (11, .8, .8), dark_t, None, 0)
    for x, z, R, n, k in ((-52, 40, 26, 16, 3), (-18, 62, 17, 12, 0), (42, 34, 30, 18, 1), (76, 70, 19, 12, 4), (10, 98, 15, 11, 2), (-70, 96, 20, 13, 1)): gear((x, 132 - R * .1, z), R, n, 3, tones[k], dark_t)
    for z, k, r in ((16, 0, 2.4), (52, 2, 1.8), (84, 3, 2.2), (112, 1, 1.6)):
        tube([(-120, 124, z), (0, 124, z + rnd.uniform(-1, 1)), (120, 124, z)], r, tones[k], None, 6)
        for x in range(-90, 100, 30): tube([(x - .8, 124, z), (x + .8, 124, z)], r * 1.35, dark_t, None, 6)
    for x, k, r in ((-86, 4, 2.6), (-30, 1, 2.0), (26, 0, 2.4), (64, 2, 2.0), (96, 3, 2.6)): tube([(x, 118, -2), (x, 118, 130)], r, tones[k], None, 6)
    for x, y, h, R, k in ((-62, 96, 22, 7, 2), (-40, 100, 15, 5, 4), (56, 94, 26, 8, 0), (22, 104, 13, 5, 3), (86, 102, 18, 6, 1)):
        o = lathe([(.05, 0), (R, 0), (R, h * .8), (R * .6, h), (.05, h * 1.02)], tones[k], None, 24); o.location = (x, y, 0)
        for z in (.2, .5): tube([(x + R * 1.03 * math.cos(t * math.tau / 20), y + R * 1.03 * math.sin(t * math.tau / 20), h * z) for t in range(20)], R * .07, dark_t, None, 4, True)
        tube([(x, y, h), (x, y, h + R), (x + R * 1.6, y, h + R * 1.6), (x + R * 1.6, y + 20, h + R * 1.6)], R * .22, dark_t, None, 6)
    for _ in range(26):
        y = rnd.uniform(52, 92); x = rnd.uniform(-.7, .7) * y; s = rnd.uniform(2.2, 4.2)
        for i in range(rnd.randint(1, 3)): box((x + rnd.uniform(-.3, .3), y, 1 + s * (i + .5)), (s, s, s), tones[rnd.randrange(5)], None, .2, (0, 0, rnd.uniform(-.4, .4)))
    for x in (-66, -22, 22, 66):
        tube([(x, 110, 135), (x, 110, 112)], .3, dark_t, None, 4); lathe([(.05, 4), (2.5, 4), (6, 0), (5.4, -.4), (.05, .4)], dark_t, None, 20).location = (x, 110, 108); ball((x, 110, 107.5), 2.2, win, None, (0, 0, 0), 16)


deliver(factory_items, factory_bg, PICK_T)
