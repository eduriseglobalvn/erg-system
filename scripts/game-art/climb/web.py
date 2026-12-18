"""Hinh map hang nhen. blender -b --factory-startup --python web.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Be to nhen (ledge-web) phu to trang day, soi vat qua mep va ru xuong: dinh chan.
Con nhen (spider) co tam o goc toa do, vua vong va cham ban kinh 30 px; day to cua no la anh rope."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_N, PICK_N = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_N, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

silk = mat('silk', '#F7F4FF', .4, sss=.3, emit=.2)
M.update(rock=mat('rock', '#5E5280', .8, bump=.9, bscale=5, col2='#3C3260', cscale=1.6), rock2=mat('rock2', '#7A6CA0', .8, bump=.9, bscale=5, col2='#4E4276', cscale=1.6),
         snow=mat('lichen', '#4FA89A', .8, bump=.5, bscale=40, col2='#357F80', cscale=2.4), flame=mat('fl', '#B8FF6A', .4, emit=3.5), iron=mat('iron', '#2A2238', .4, .8),
         wood=mat('w1', '#8A6A78', .7, bump=.5, bscale=12, col2='#5E4658', cscale=4), wood2=mat('w2', '#4A3848', .7, bump=.5, bscale=12, col2='#33263A'), rope=silk)
sticky = dict(M, snow=mat('webtop', '#FBFAFF', .3, sss=.3, emit=.25))
flagm = mat('flag', '#C6F03A', .75, bump=.2, bscale=40, col2='#9AD01F', cscale=2, sheen=.5)
shell = mat('shell', '#3A2A5A', .2, coat=1, col2='#241A40', cscale=5); shell2 = mat('shell2', '#6A3FA0', .3, coat=.6); glow = mat('glow', '#FF3A4A', .3, emit=3)
venom = mat('venom', '#9AFF4A', .3, emit=2.5); furm = mat('fur', '#6A4A9A', .8, bump=.6, bscale=50, col2='#4A3078', cscale=4, sheen=.7); furm2 = mat('fur2', '#8A64C0', .8, sheen=.7)
white = mat('white', '#FFFFFF', .2, coat=1); hot = mat('hot', '#FF5A3A', .25, coat=.8, col2='#E8283C', cscale=5); leg = mat('leg', '#C8A8FF', .4, coat=.4); amber = mat('amber', '#FFB03A', .25, coat=.8, col2='#F07A1F', cscale=4); bone = mat('bone', '#D8CCF4', .6, bump=.5, bscale=14, col2='#A898D8', cscale=4); eggm = mat('egg', '#E8FFD0', .35, sss=.4, emit=.5)


def strands(x0, x1, n, seed, z=-.3):
    """To ru duoi mep truoc cua be."""
    rnd = random.Random(seed)
    for _ in range(n):
        x = rnd.uniform(x0, x1); ln = rnd.uniform(.3, .9); tube([(x, -.47, z), (x + rnd.uniform(-.05, .05), -.48, z - ln * .5), (x + rnd.uniform(-.08, .08), -.47, z - ln)], [.016, .012, .004], silk)


def cobweb(c, R, seed, a0=0, a1=math.tau, spokes=10, rings=4, t=.011, m=None):
    """Mang nhen dung trong mat phang xz, quat tu goc a0 den a1."""
    rnd = random.Random(seed); m = m or silk; cx, cy, cz = c; full = a1 - a0 > 6; n = spokes if full else spokes - 1
    angs = [a0 + (a1 - a0) * (i + rnd.uniform(-.18, .18)) / n for i in range(spokes)]
    for a in angs: tube([(cx, cy, cz), (cx + R * math.cos(a), cy, cz + R * math.sin(a))], t, m)
    for k in range(1, rings + 1):
        q = R * k / (rings + .3); pts = [(cx + q * math.cos(a), cy, cz + q * math.sin(a)) for a in angs]
        for p, p2 in zip(pts, pts[1:] + (pts[:1] if full else [])): tube([p, ((p[0] + p2[0]) * .47 + cx * .06, cy, (p[2] + p2[2]) * .47 + cz * .06), p2], t * .8, m)


def spire(x, y, h, r, m, lean=0):
    tube([(x, y, -.1), (x + lean * .5, y, h * .55), (x + lean, y, h)], [r, r * .62, .012], m)


def eggs(x, y, n, seed, s=1):
    rnd = random.Random(seed)
    for _ in range(n): q = rnd.uniform(.07, .12) * s; ball((x + rnd.uniform(-.2, .2) * s, y + rnd.uniform(-.1, .1), q * .8), q, eggm)


def glow_lamp(x, y):
    lantern(x, y, 0, M)


def webbed():  # be to nhen: mat trang, soi day vat qua mep truoc, mang ru ben duoi
    _ledge(-1.15, 1.15, 0, 1.3, sticky, 21, .7)
    for i in range(9): x = -1.04 + i * .26; tube([(x, .5, .02), (x + .05, 0, .04), (x + .02, -.47, -.0), (x - .03, -.52, -.42 - .14 * (i % 3))], [.035, .035, .03, .006], silk)
    for y in (-.2, .15, .5): tube([(-1.12, y, .03), (0, y + .06, .05), (1.12, y, .03)], .022, silk)
    cobweb((-.5, -.53, -.12), .62, 3, math.pi * 1.05, math.pi * 1.95, 7, 3, .014); cobweb((.55, -.53, -.12), .56, 5, math.pi * 1.05, math.pi * 1.95, 7, 3, .014)
    for x, z in ((-.9, -.5), (.1, -.62), (.95, -.46)): ball((x, -.53, z), .045, silk)


def spider():  # treo dau chuc xuong
    ball((0, 0, .04), (.23, .2, .21), hot); ball((0, -.16, -.13), (.15, .13, .13), shell2); ball((0, -.2, .08), (.07, .02, .1), white)
    for s in (-1, 1):
        ball((s * .06, -.28, -.12), .045, venom); ball((s * .13, -.24, -.07), .028, venom); tube([(s * .04, -.26, -.22), (s * .03, -.28, -.3)], [.025, .003], white)
        for k in range(4): tube([(s * .12, -.06, -.02), (s * (.3 + .04 * k), -.08, .2 - k * .11), (s * (.42 + .03 * k), -.1, .02 - k * .13)], [.04, .035, .01], leg)
    tube([(0, 0, .2), (0, 0, .58)], .014, silk)


def roller():  # bo cuon tron lan: tam o goc toa do, vua vong va cham ban kinh 38 px
    ball((0, 0, 0), .36, amber)
    for k in range(7): a = k * math.tau / 7; tube([(.08 * math.cos(a), -.33, .08 * math.sin(a)), (.24 * math.cos(a + .25), -.27, .24 * math.sin(a + .25)), (.35 * math.cos(a + .5), -.1, .35 * math.sin(a + .5))], .028, shell)
    for k in range(10): a = k * math.tau / 10; tube([(.33 * math.cos(a), -.05, .33 * math.sin(a)), (.42 * math.cos(a), -.06, .42 * math.sin(a))], [.04, .004], white)
    ball((0, -.34, 0), (.08, .03, .08), shell)


def cocoons():  # mang da nhon quan to: thap va rong nhu hang rao
    for x, h, lean in ((-.4, .5, -.1), (-.14, .7, .04), (.14, .6, -.04), (.4, .48, .12)): spire(x, 0, h, .12, bone, lean); ball((x + lean, 0, h), .035, hot)
    for a, b in (((-.45, .34), (-.1, .5)), ((-.1, .36), (.16, .44)), ((.16, .3), (.46, .36)), ((-.4, .14), (.42, .16))): tube([(a[0], -.1, a[1]), ((a[0] + b[0]) / 2, -.12, (a[1] + b[1]) / 2 - .05), (b[0], -.1, b[1])], .014, silk)
    eggs(0, -.2, 5, 2, .7)


def venom_vent():
    lathe([(.02, -.05), (.34, -.05), (.30, .12), (.2, .26), (.22, .34), (.16, .34), (.13, .24), (.02, .2)], M['rock2']); ball((0, 0, .28), (.14, .14, .05), venom)
    tube([(.255 * math.cos(t * math.tau / 14), .255 * math.sin(t * math.tau / 14), .18) for t in range(14)], .025, silk, cyclic=True)
    for s in (-1, 1): ball((s * .3, -.2, .02), .06, venom)


def tarantula(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(42))
    ball((0, .12, .44), (.4, .42, .38), furm, R); ball((0, -.16, .66), (.3, .27, .28), furm2, R); ball((0, .3, .62), (.1, .04, .14), glow, R)
    for s in (-1, 1):
        ball((s * .11, -.38, .74), .08, white, R); ball((s * .11, -.445, .74), .038, dark, R); ball((s * .24, -.3, .84), .04, glow, R); tube([(s * .03, -.42, .86), (s * .2, -.4, .9)], .018, dark, R)
        tube([(s * .06, -.4, .56), (s * .05, -.44, .44)], [.035, .004], white, R)
        for k in range(3): tube([(s * .25, .05 + k * .12, .45), (s * .62, .02 + k * .14, .72), (s * .74, -.04 + k * .16, .02)], [.07, .055, .03], furm, R)
    up = [(-.26, -.1, .62), (-.52, -.04, .96), (-.46, 0, 1.3)] if throw else [(-.26, -.1, .62), (-.52, -.2, .46), (-.44, -.3, .08)]
    tube(up, [.075, .06, .04], furm, R); tube([(.26, -.1, .62), (.52, -.2, .46), (.44, -.3, .08)], [.075, .06, .04], furm, R)
    if throw: ball((-.46, 0, 1.46), .16, silk, R)


def silk_ball():
    ball((0, 0, 0), .16, silk)
    for a in (.3, 1.4, 2.5): tube([(.165 * math.cos(t * math.tau / 16) * math.cos(a), .165 * math.cos(t * math.tau / 16) * math.sin(a), .165 * math.sin(t * math.tau / 16)) for t in range(16)], .012, eggm, cyclic=True)


def cave_ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); glow_lamp(-3.3, .45); strands(-6.6, 6.6, 26, 9)
    for x, h, r in ((-6.2, 2.0, .26), (-4.4, 1.5, .22), (4.6, 1.3, .2), (6.1, 2.3, .28), (5.3, .8, .16)): spire(x, .9, h, r, M['rock2'])
    cobweb((-5.3, .9, 1.25), 1.0, 4); cobweb((5.45, .9, 1.35), .8, 6); eggs(3.5, .4, 6, 1, 1.2); eggs(-1.8, .6, 4, 3)


web_items = {
    'ground': (14.2, 5, .6, cave_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), spire(1.2, .85, 1.7, .24, M['rock2'], .1), spire(.6, .9, 1.0, .16, M['rock2']), cobweb((.95, .8, 1.0), .75, 2), eggs(-1.3, .5, 4, 5), strands(-1.6, 1.6, 6, 1))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), glow_lamp(-.9, .5), spire(1.05, .8, 1.1, .2, M['rock2']), strands(-1.3, 1.3, 5, 2))),
    'ledge-mid': (4, 4, -.2, lambda: (ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), spire(-.75, .8, 1.1, .2, M['rock2'], -.08), eggs(.6, .5, 3, 7), strands(-1.0, 1.0, 4, 3))),
    'ledge-small': (3, 3, -.3, lambda: (ledge(-.75, .75, 0, .9, M, 12, .6), strands(-.6, .6, 3, 4))),
    'ledge-web': (4, 4, -.2, webbed),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), spire(-1.9, .85, 1.9, .26, M['rock2']), spire(1.5, .85, 1.5, .22, M['rock2'], .1), spire(2.1, .85, .9, .16, M['rock2']), cobweb((1.8, .8, 1.0), .7, 8), eggs(.9, .4, 5, 2), strands(-2.2, 2.2, 8, 5))),
    'fence': (2, 2, .3, cocoons), 'boulder': (1.2, 1.2, 0, roller), 'beam': (1.4, 1.4, .2, venom_vent), 'spider': (1.4, 1.4, 0, spider),
    'thrower': (2.6, 2.6, .8, lambda: tarantula(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: tarantula(True)), 'ball': (1, 1, 0, silk_ball),
}


def cave_mat(a, b):
    """Vach hang: cang xa cang chim vao bong tim."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#7A5FB8'); e[1].color = rgb('#241A40'); return m


def web_bg():
    sun('key', 2.4, '#D8C8FF', (.4, .6, -.6)); sun('fill', 1.0, '#7FE0A0', (-.6, .5, -.3), .5)
    SC.world = world([(0, '#140F26'), (.3, '#2A2148'), (.45, '#5A4690'), (.6, '#2A2148'), (.95, '#0E0A1C')], 1.0)
    rnd = random.Random(31); nx, nz = 200, 140; bm = bmesh.new(); vs = []
    def wall(x, z):  # vach hang: lom o giua, khep lai hai ben
        p = Vector((x * .05, z * .05, 3.3)); return 138 - 30 * (1 - math.exp(-(x / 46) ** 2)) + 8 * noise.noise(p) + 3 * noise.noise(p * 3.1)
    for j in range(nz):
        z = -25 + 160 * j / (nz - 1)
        for i in range(nx): x = -110 + 220 * i / (nx - 1); vs.append(bm.verts.new((x, wall(x, z), z)))
    for j in range(nz - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + nx], vs[k + nx + 1], vs[k + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); from_bm(bm, 'cave', cave_mat('#6A5A98', '#40346A'))
    box((0, 80, 0), (260, 150, 2), cave_mat('#4A3E72', '#2E2550'), None, 0)
    rockm = cave_mat('#5A4C88', '#3A2E62'); webm = mat('farweb', '#D8D0FF', .5, emit=.9); eggf = mat('faregg', '#C8FF9A', .4, emit=2.2)
    for _ in range(34):  # thach nhu tu tran va mang da tu nen
        x = rnd.uniform(-95, 95); y = wall(x, 60) - rnd.uniform(4, 34); h = rnd.uniform(14, 40); r = h * rnd.uniform(.1, .16)
        if rnd.random() < .6: tube([(x, y, 132), (x + rnd.uniform(-1, 1), y, 132 - h * .6), (x, y, 132 - h)], [r, r * .6, .1], rockm, None, 5)
        else: tube([(x, y, 0), (x, y, h * .5), (x + rnd.uniform(-1, 1), y, h * .9)], [r * 1.3, r * .7, .1], rockm, None, 5)
    cobweb((6, 120, 64), 46, 2, spokes=14, rings=7, t=.3, m=webm)
    for cx, cz, R, sd in ((-66, 96, 20, 5), (72, 88, 22, 7), (-58, 30, 16, 9), (64, 26, 15, 11)): cobweb((cx, 118, cz), R, sd, spokes=9, rings=4, t=.2, m=webm)
    for _ in range(16):  # bao trung phat sang treo tren soi to
        x = rnd.uniform(-85, 85); z = rnd.uniform(40, 104); y = rnd.uniform(96, 116); s = rnd.uniform(1.4, 2.6)
        tube([(x, y, 132), (x, y, z + s)], .12, webm, None, 4); ball((x, y, z), (s * .8, s * .8, s), eggf, None, (0, 0, 0), 16)


deliver(web_items, web_bg, PICK_N)
