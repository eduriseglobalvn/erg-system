"""Hinh map thap dong ho. blender -b --factory-startup --python clock.py -- <out> <ten,ten,...|all>
Dung lai banh rang, cot den, ong xa hoi va dai oc cua factory.py. Be banh rang (ledge-belt) la mot dia tron nam ngang: game ve them
vanh rang chay (belt) o mep truoc va banh rang dan dong quay (cog) ben duoi."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_K, PICK_K = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_K, 'none']
__file__ = os.path.join(HERE, 'factory.py')
exec(compile(open(__file__, encoding='utf8').read(), 'factory.py', 'exec'))

walnut = mat('walnut', '#8A5A3A', .55, bump=.5, bscale=14, col2='#6A4028', cscale=5, coat=.3); ebony = mat('ebony', '#3A2A26', .5, bump=.4, bscale=14, col2='#2A1E1C', cscale=4, coat=.3)
copper = mat('copper', '#D9794A', .3, .9); enamel = mat('enamel', '#FBF3DC', .25, coat=.8); ink = mat('ink', '#2A2030', .4); ruby = mat('ruby', '#D8283F', .15, coat=1)
teal = mat('teal', '#2FA8A0', .3, coat=.6, col2='#1F8A88', cscale=4); cream = mat('cream', '#FFE9B8', .4, coat=.4)
M.update(wood=walnut, wood2=ebony, rope=brass, iron=ebony)
flagm = mat('flag', '#C8283F', .75, bump=.2, bscale=40, col2='#A01F33', cscale=2, sheen=.5)


def shelf(x0, x1, seed, drop=1.1):
    """Ke go: mat phang sang, nep dong o mep truoc, gia do thon xuong mot qua lac dong."""
    rnd = random.Random(seed); w = x1 - x0; cx = (x0 + x1) / 2
    box((cx, .15, -.06), (w, 1.2, .12), walnut, None, .015); box((cx, -.46, -.07), (w + .04, .05, .15), brass, None, .01)
    for i in range(1, round(w / .5)): box((x0 + i * w / round(w / .5), .15, .003), (.02, 1.16, .01), ebony, None, .002)
    box((cx, .15, -.24), (w * .92, .8, .22), ebony, None, .03)
    for x in (x0 + .14, x1 - .14): ball((x, -.49, -.07), .04, copper)
    gear((cx - w * .22, -.2, -.42), min(.42, w * .2), 10, .08, brass, copper); gear((cx + w * .12, -.25, -.5), min(.3, w * .15), 8, .08, copper, brass)
    for s in (-1, 1): tube([(cx + s * w * .42, .1, -.34), (cx + s * .1, .1, -drop)], .04, ebony)
    lathe([(.02, -.26), (.16, -.2), (.24, 0), (.16, .2), (.02, .26)], brass, None, 24).location = (cx, .1, -drop)


def books(x, y, n, seed):
    rnd = random.Random(seed); z = 0
    for i in range(n): h = rnd.uniform(.1, .16); box((x + rnd.uniform(-.04, .04), y, z + h / 2), (.5, .36, h), (ruby, teal, cream, copper)[(seed + i) % 4], None, .02, (0, 0, rnd.uniform(-.2, .2))); z += h


def bell(x, y, z=0):
    lathe([(.02, .5), (.1, .5), (.16, .4), (.2, .16), (.3, .02), (.3, -.02), (.02, 0)], brass, None, 24).location = (x, y, z); ball((x, y, z + .56), .06, copper); ball((x, y, z + .02), .07, ebony)


def turntable():  # dia banh rang nam ngang: mat tren phang rong dung 3 don vi, mep truoc o y = -.05 de vanh rang cua game phu dung len
    o = lathe([(.02, 0), (1.5, 0), (1.5, -.26), (1.1, -.3), (.5, -.42), (.3, -.7), (.02, -.7)], brass, None, 64); o.scale = (1, .5, 1); o.location = (0, .7, 0)
    for q, m in ((1.42, copper), (1.0, ebony), (.5, copper)): t = tube([(q * math.cos(a * math.tau / 40), .5 * q * math.sin(a * math.tau / 40), .0) for a in range(40)], .022, m, cyclic=True); t.location = (0, .7, 0)
    for a in range(6): q = a * math.tau / 6 + .3; ball((.75 * math.cos(q), .7 + .37 * math.sin(q), .0), (.09, .06, .015), ebony)
    tube([(0, .7, -.6), (0, .7, -1.5)], .07, ebony); lathe([(.02, -.2), (.16, -.14), (.22, 0), (.16, .14), (.02, .2)], copper, None, 24).location = (0, .7, -1.5)
    box((0, .7, -.86), (.5, .12, .12), ebony, None, .03)


def rim_tile():  # mot nhip vanh rang cua dia, lap lai moi 0.6 don vi
    box((0, 0, -.13), (1.2, .1, .26), ebony, None, 0); box((-.15, -.08, -.13), (.3, .12, .2), brass, None, .02); box((-.15, -.15, -.13), (.12, .03, .08), copper, None, .01)


def cog():  # banh rang dan dong, tam o goc toa do, ban kinh 0.52 = COG.radius
    gear((0, 0, 0), .52, 10, .12, copper, brass)
    for a in range(5): q = a * math.tau / 5; ball((.28 * math.cos(q), -.09, .28 * math.sin(q)), .05, ebony)
    box((.34, -.1, 0), (.1, .03, .05), ruby, None, .01)


def dial_piece():  # manh mat dong ho bang men mong: dung len la vo
    box((0, .1, -.035), (1.5, 1.0, .07), enamel, None, .012); box((0, -.4, -.04), (1.52, .03, .09), brass, None, .008)
    for i in range(7): x = -.66 + i * .22; box((x, -.42, -.04), (.03, .02, .07 if i % 3 else .09), ink, None, .002)
    for pts in (((-.4, -.3), (-.25, .1), (-.35, .5)), ((.2, -.4), (.3, 0), (.15, .2), (.3, .55)), ((-.25, .1), (.05, .15))):
        for a, b in zip(pts, pts[1:]): tube([(a[0], a[1] + .1, .003), (b[0], b[1] + .1, .003)], .012, ink)
    for x in (-.5, .5): tube([(x, .1, -.07), (x * .8, .1, -.4)], [.025, .006], brass)


def hands():  # kim dong ho nhon chia len: thap va rong nhu hang rao
    box((0, 0, .04), (1.05, .4, .1), ebony, None, .02); box((0, -.21, .04), (1.07, .03, .12), brass, None, .008)
    for x, h, lean in ((-.4, .46, -.12), (-.18, .66, .04), (.06, .58, -.05), (.3, .7, .06), (.46, .44, .14)):
        tube([(x, 0, .08), (x + lean * .5, 0, h * .55), (x + lean, 0, h)], [.03, .05, .003], ink); ball((x + lean * .45, -.01, h * .5), (.07, .02, .09), ink); ball((x, -.02, .1), .045, brass)


def bob():  # qua lac: tam o goc toa do, vua vong va cham ban kinh 38 px
    o = lathe([(.02, .08), (.3, .06), (.38, 0), (.3, -.06), (.02, -.08)], brass, None, 40); o.rotation_euler = (math.pi / 2, 0, 0)
    t = tube([(.3 * math.cos(a * math.tau / 30), -.07, .3 * math.sin(a * math.tau / 30)) for a in range(30)], .02, copper, cyclic=True)
    for k in range(8): a = k * math.tau / 8; tube([(.12 * math.cos(a), -.08, .12 * math.sin(a)), (.24 * math.cos(a), -.08, .24 * math.sin(a))], [.03, .004], ruby)
    ball((0, -.08, 0), (.1, .04, .1), ruby); tube([(0, 0, .3), (0, 0, .56)], .035, brass)


def cuckoo(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(42))
    ball((0, 0, .46), (.34, .3, .38), teal, R); ball((0, -.14, .4), (.24, .2, .26), cream, R); ball((0, -.04, .92), .25, teal, R)
    for s in (-1, 1):
        ball((s * .1, -.24, .96), .075, white, R); ball((s * .1, -.3, .96), .035, ink, R); tube([(s * .02, -.27, 1.06), (s * .2, -.25, 1.1)], .016, ink, R)
        tube([(s * .1, -.02, .12), (s * .1, -.04, -.02)], .03, copper, R); ball((s * .1, -.1, .0), (.08, .14, .03), copper, R)
    tube([(0, -.26, .9), (0, -.4, .86), (0, -.46, .84)], [.07, .05, .004], copper, R)
    for k in (-1, 0, 1): tube([(0, .2, .5), (k * .1, .44, .62), (k * .16, .6, .74)], [.07, .06, .01], ruby, R)
    tube([(0, 0, 1.14), (0, 0, 1.3)], .018, brass, R); ball((0, 0, 1.32), .045, ruby, R)
    tube([(.3, .05, .5), (.46, .05, .5)], .025, brass, R); tube([(.48, .05 + .1 * math.cos(t * math.tau / 10), .5 + .1 * math.sin(t * math.tau / 10)) for t in range(10)], .025, brass, R, cyclic=True)
    up = [(-.3, 0, .6), (-.5, .02, .9), (-.48, .04, 1.24)] if throw else [(-.32, 0, .6), (-.42, -.04, .38), (-.36, -.08, .2)]
    tube(up, [.11, .09, .05], teal, R); tube([(.32, 0, .6), (.42, -.04, .38), (.36, -.08, .2)], [.11, .09, .05], teal, R)
    if throw:
        before = set(COL.objects); nut((-.48, .04, 1.42))
        for o in set(COL.objects) - before: o.parent = R


def clock_ground():
    box((0, .15, -.06), (13.8, 1.2, .12), walnut, None, .015); box((0, -.46, -.07), (13.84, .05, .15), brass, None, .01)
    for i in range(1, 28): box((-6.9 + i * .493, .15, .003), (.02, 1.16, .01), ebony, None, .002)
    for row, z in enumerate((-.42, -.98)):
        x = -6.9
        while x < 6.85: w = min(1.15, 6.9 - x); box((x + w / 2, .2, z), (w - .03, 1.0, .54), ebony if (round(x * 3) + row) % 3 else walnut, None, .04); ball((x + w / 2, -.31, z), .05, brass); x += w
    gear((-5.6, .9, 1.25), 1.2, 14, .2, brass, copper); gear((-4.2, .95, .75), .7, 10, .2, copper, brass); lamp_post(-3.0, .5); books(4.4, .6, 4, 1); books(5.0, .7, 2, 3); bell(5.9, .6)
    box((3.3, .8, .75), (.8, .5, 1.5), walnut, None, .05); o = lathe([(.02, 0), (.3, 0), (.3, .04), (.02, .04)], enamel, None, 24); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (3.3, .54, 1.1)
    for a, ln in ((.5, .2), (2.2, .14)): tube([(3.3, .5, 1.1), (3.3 + ln * math.cos(a), .5, 1.1 + ln * math.sin(a))], .018, ink)


clock_items = {
    'ground': (14.2, 5, .6, clock_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (shelf(-1.8, 1.8, 34, 1.5), gear((1.1, .85, .85), .8, 11, .18, brass, copper), books(-1.4, .6, 3, 4))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (shelf(-1.5, 1.5, 55, 1.0), lamp_post(-1.05, .55), bell(1.1, .7))),
    'ledge-mid': (4, 4, -.2, lambda: (shelf(-1.15, 1.15, 21, 1.2), books(-.8, .7, 3, 2))),
    'ledge-small': (3, 3, -.3, lambda: shelf(-.75, .75, 12, .8)),
    'ledge-crack': (3, 3, -.3, dial_piece),
    'ledge-belt': (4, 4, -.4, turntable), 'belt': (.6, .5, -.13, rim_tile), 'cog': (1.3, 1.3, 0, cog),
    'summit': (6.8, 6.8, -.4, lambda: (shelf(-2.4, 2.4, 88, 1.8), flag(), gear((-1.6, .9, 1.1), 1.05, 13, .2, brass, copper), gear((-.55, .95, .6), .55, 9, .2, copper, brass), bell(1.4, .7), books(2.0, .6, 3, 1))),
    'fence': (2, 2, .3, hands), 'log': (1.4, 1.4, 0, bob), 'beam': (1.4, 1.4, .2, vent), 'thrower': (2.6, 2.6, .8, lambda: cuckoo(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: cuckoo(True)), 'ball': (1, 1, 0, lambda: nut((0, 0, 0))),
}


def amber_mat(a, b):
    """Long thap: cang xa cang chim vao anh den vang, toi dan len cao."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#FFC98A'); e[1].color = rgb('#6A4A5A'); return m


def clock_bg():
    sun('key', 3.0, '#FFE2B0', (.5, .6, -.62)); sun('fill', 1.0, '#C8A0FF', (-.5, .6, -.3), .5)
    SC.world = world([(0, '#4A2F2A'), (.3, '#B8784A'), (.42, '#FFD08A'), (.56, '#A8785A'), (.9, '#3A2A3A')], 1.0)
    rnd = random.Random(71); wall = amber_mat('#A8805A', '#8A6648'); brassm = amber_mat('#E8B84A', '#C8962F'); copperm = amber_mat('#D8845A', '#B8663F'); darkm = amber_mat('#5A4036', '#40302A'); face = amber_mat('#FBF0D0', '#E8D8B0')
    win = mat('win', '#FFE09A', .4, emit=2.2)
    box((0, 140, 60), (260, 2, 220), wall, None, 0); box((0, 80, 0), (260, 130, 2), amber_mat('#8A6A50', '#6A5040'), None, 0)
    for x in range(-100, 101, 25): box((x, 138.6, 60), (2.4, 1, 220), darkm, None, 0)
    for z in (22, 100): box((0, 138, z), (260, 1.4, 3), darkm, None, 0)
    o = lathe([(.05, 0), (34, 0), (36, 1), (36, 3), (.05, 3)], face, None, 64); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (4, 138, 62)  # mat dong ho lon
    for k in range(12):
        a = k * math.tau / 12; q = 30; box((4 + q * math.sin(a), 133.6, 62 + q * math.cos(a)), (1.6, .8, 6 if k % 3 == 0 else 3.4), darkm, None, .1, (0, a, 0))
    tube([(4 + 36.5 * math.cos(t * math.tau / 48), 134, 62 + 36.5 * math.sin(t * math.tau / 48)) for t in range(48)], 1.6, brassm, None, 6, True)
    for a, ln, w in ((.9, 26, 1.5), (-1.0, 18, 2.0)): tube([(4, 133, 62), (4 + ln * math.sin(a), 133, 62 + ln * math.cos(a))], [w, w * .3], darkm, None, 6)
    ball((4, 132.6, 62), 2.6, brassm, None, (0, 0, 0), 16)
    for x, z, R, n, m in ((-62, 36, 24, 16, brassm), (-34, 14, 13, 10, copperm), (66, 30, 26, 16, copperm), (88, 74, 17, 12, brassm), (-80, 92, 19, 13, copperm), (52, 104, 13, 10, brassm)): gear((x, 130 - R * .1, z), R, n, 3, m, darkm)
    tube([(-40, 124, 122), (-40, 124, 40)], .8, brassm, None, 6); o = lathe([(.05, 1.4), (7, 1), (9, 0), (7, -1), (.05, -1.4)], brassm, None, 32); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (-40, 124, 36)  # con lac lon
    for x in (-96, 96):
        for z in (40, 84): box((x, 137, z), (9, .8, 20), win, None, 0); box((x, 136.6, z), (.8, .8, 20), darkm, None, 0)
    for _ in range(18):
        y = rnd.uniform(54, 96); x = rnd.choice((-1, 1)) * rnd.uniform(.25, .75) * y; s = rnd.uniform(2.4, 4.4)
        if rnd.random() < .5: gear((x, y, 1 + s), s, rnd.randint(8, 12), s * .3, rnd.choice((brassm, copperm)), darkm)
        else: box((x, y, 1 + s * .6), (s * 1.6, s, s * 1.2), darkm, None, .2, (0, 0, rnd.uniform(-.4, .4)))
    for x in (-66, -22, 22, 66):
        tube([(x, 110, 135), (x, 110, 112)], .3, darkm, None, 4); lathe([(.05, 4), (2.5, 4), (6, 0), (5.4, -.4), (.05, .4)], darkm, None, 20).location = (x, 110, 108); ball((x, 110, 107.5), 2.2, win, None, (0, 0, 0), 16)


deliver(clock_items, clock_bg, PICK_K)
