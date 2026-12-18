"""Hinh map thac nuoc. blender -b --factory-startup --python waterfall.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Be reu uot (ledge-moss) la be tron: mat bong, co vung nuoc va giot nuoc ro."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_W, PICK_W = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_W, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

water = mat('water', '#58C4F2', .08, coat=1, emit=.35); foam = mat('foam', '#F2FCFF', .3, emit=.5)
M.update(rock=mat('rock', '#8C8474', .85, bump=.8, bscale=5, col2='#5F6A58', cscale=1.6), rock2=mat('rock2', '#A69C86', .85, bump=.8, bscale=5, col2='#74806A', cscale=1.6),
         snow=mat('grass', '#7BCB4E', .85, bump=.5, bscale=46, col2='#4FA83F', cscale=2.2, sheen=.3), flame=mat('fl', '#D8FF7A', .4, emit=3), iron=mat('iron', '#3A2E22', .5, .5))
wet = dict(M, snow=mat('wetmoss', '#2F9E6A', .06, coat=1, bump=.3, bscale=30, col2='#1F7F6E', cscale=3), ice=water)
flagm = mat('flag', '#FF8A1F', .75, bump=.2, bscale=40, col2='#E86A10', cscale=2, sheen=.5)
leaf = mat('leaf', '#3FAE4A', .6, col2='#2A8A3E', cscale=5, sheen=.3); vine = mat('vine', '#3E7A34', .7, bump=.3, bscale=30); petal = mat('petal', '#FF4F8A', .5, sheen=.4)
thorn = mat('thorn', '#B3243F', .25, coat=.8); bark = mat('bark', '#6B4A30', .85, bump=.9, bscale=16, col2='#4A3220', cscale=5); cut = mat('cut', '#E0B070', .7, col2='#C8904F', cscale=9)
frogm = mat('frog', '#FF8A2A', .25, coat=.7, col2='#E8482B', cscale=4); belly = mat('belly', '#F2E6A0', .4, coat=.4); white = mat('white', '#FFFFFF', .2, coat=1); husk = mat('husk', '#7A4E2A', .9, bump=.8, bscale=40, col2='#5A361C', cscale=6)
podm = mat('pod', '#B8C83A', .5, bump=.3, bscale=20, col2='#8FA02A', cscale=5)


def fern(x, y, h, seed, n=9):
    rnd = random.Random(seed)
    for k in range(n):
        a = math.pi * (k + .5) / n + rnd.uniform(-.1, .1); L = h * rnd.uniform(.8, 1.1); dx, dy = math.cos(a), rnd.uniform(-.3, .3)
        tube([(x, y, -.03), (x + dx * L * .35, y + dy * L * .3, L * .55), (x + dx * L * .75, y + dy * L * .6, L * .6), (x + dx * L, y + dy * L * .8, L * .3)], [h * .05, h * .075, h * .06, .004], leaf)


def bloom(x, y, z=.0):
    tube([(x, y, z - .02), (x, y, z + .14)], .012, vine)
    for k in range(5): a = k * math.tau / 5; ball((x + .05 * math.cos(a), y, z + .16 + .05 * math.sin(a)), (.04, .02, .04), petal)
    ball((x, y - .02, z + .16), .025, belly)


def vines(x0, x1, n, seed, z=-.3):
    rnd = random.Random(seed)
    for _ in range(n):
        x = rnd.uniform(x0, x1); ln = rnd.uniform(.3, .9); tube([(x, -.44, z), (x + rnd.uniform(-.06, .06), -.46, z - ln * .5), (x + rnd.uniform(-.1, .1), -.44, z - ln)], [.028, .022, .006], vine)
        ball((x, -.46, z - ln), (.05, .02, .07), leaf)


def glow_lamp(x, y):  # long den dom dom treo tren coc tre
    lantern(x, y, 0, M)


def mossy():  # be reu uot: mat xanh bong, vung nuoc, nuoc nho giot
    _ledge(-1.15, 1.15, 0, 1.3, wet, 21, .7)
    for x, w in ((-.6, .3), (.1, .4), (.75, .22)): ball((x, -.05, .0), (w, .3, .018), water)
    fern(-.95, .7, .5, 2, 6)


def thorns():  # bui gai do thap va rong nhu hang rao
    rnd = random.Random(6); blob([((x, 0, .1), (.2, .2, .13)) for x in (-.36, -.12, .12, .36)], leaf, .025, 5)
    for i in range(16):
        a = rnd.uniform(-1.0, 1.0); x = -.44 + .88 * i / 15; y = -.06 - .06 * (i % 2)
        tube([(x, y, .12), (x + math.sin(a) * .16, y - .03, .12 + math.cos(a) * .26), (x + math.sin(a) * .26, y - .05, .12 + math.cos(a) * .46)], [.055, .04, .003], thorn)


def rolling_log():  # khuc go lan nhin tu dau: tam o goc toa do, ban kinh vua vong va cham 38 px
    o = lathe([(.01, -.3), (.36, -.3), (.385, -.25), (.385, .25), (.36, .3), (.01, .3)], bark, None, 28); o.rotation_euler = (math.pi / 2, 0, 0)
    o = lathe([(.01, .3), (.33, .3), (.33, .33), (.01, .33)], cut, None, 28); o.rotation_euler = (math.pi / 2, 0, 0)
    for q in (.09, .18, .26): tube([(q * math.cos(t * math.tau / 20), -.335, q * math.sin(t * math.tau / 20)) for t in range(20)], .011, bark, cyclic=True)
    tube([(.25, -.1, .25), (.36, -.12, .4), (.42, -.12, .5)], [.08, .06, .04], bark); ball((.42, -.14, .5), (.05, .02, .05), cut)
    tube([(-.3, -.1, -.2), (-.42, -.12, -.3)], [.07, .05], bark); blob([((-.2, -.25, .3), (.14, .1, .07)), ((-.05, -.25, .36), (.12, .1, .05))], M['snow'], .02, 4)


def pod():  # qua gai treo tren day leo: cuong o goc toa do, chuc xuong 0.92
    tube([(0, 0, .08), (.02, 0, -.1), (0, 0, -.22)], .03, vine); ball((0, 0, -.56), (.19, .19, .36), podm)
    for j in range(7):
        z = -.56 + .3 * math.cos((j + .5) * math.pi / 7); q = .19 * math.sin((j + .5) * math.pi / 7)
        for k in range(8): a = k * math.tau / 8 + j * .4; d = Vector((math.cos(a), math.sin(a), (z + .56) * .6)).normalized(); p = Vector((q * math.cos(a), q * math.sin(a), z)); tube([tuple(p), tuple(p + d * .12)], [.035, .003], thorn)
    for s in (-1, 1): ball((s * .09, 0, -.2), (.1, .02, .05), leaf, None, (0, s * .5, 0))


def spout():  # mieng da phun nuoc
    lathe([(.02, -.05), (.34, -.05), (.30, .12), (.2, .26), (.22, .34), (.16, .34), (.13, .24), (.02, .2)], M['rock2']); ball((0, 0, .28), (.14, .14, .05), water)
    blob([((.3 * math.cos(a), .3 * math.sin(a), .0), (.13, .13, .07)) for a in (.4, 2.0, 3.3, 4.6, 5.6)], M['snow'], .02, 4); bloom(-.3, -.2); bloom(.34, -.15)


def frog(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(42))
    ball((0, 0, .42), (.42, .38, .38), frogm, R); ball((0, -.13, .36), (.33, .28, .29), belly, R)
    for s in (-1, 1):
        ball((s * .2, -.1, .8), .14, frogm, R); ball((s * .2, -.19, .82), .095, white, R); ball((s * .2, -.275, .82), .045, dark, R)
        ball((s * .38, .08, .15), (.2, .27, .15), frogm, R); ball((s * .34, -.3, .04), (.14, .17, .05), frogm, R); ball((s * .1, -.38, .62), (.02, .015, .015), dark, R)
    tube([(-.26, -.32, .56), (0, -.4, .5), (.26, -.32, .56)], .018, dark, R)
    up = [(-.36, 0, .5), (-.54, .02, .85), (-.48, .04, 1.2)] if throw else [(-.36, 0, .5), (-.5, -.1, .32), (-.42, -.22, .14)]
    tube(up, [.075, .06, .05], frogm, R); ball(up[-1], .08, frogm, R); tube([(.36, 0, .5), (.5, -.1, .32), (.42, -.22, .14)], [.075, .06, .05], frogm, R); ball((.42, -.22, .14), .08, frogm, R)
    if throw: ball((-.48, .04, 1.4), .17, husk, R)


def stream_tile():  # mot nhip thac cao 2 don vi, lap lai theo chieu doc: soi nuoc thang dung, bot nuoc lap o ca hai nhip ke
    rnd = random.Random(3)
    for i in range(15):
        x = -.5 + i / 14 + rnd.uniform(-.02, .02); y = rnd.uniform(-.05, .05); tube([(x, y, -3), (x, y, 0), (x, y, 3)], rnd.uniform(.055, .1), foam if i % 3 == 1 else water)
    for _ in range(12):
        x = rnd.uniform(-.5, .5); z = rnd.uniform(-1, 1); q = rnd.uniform(.03, .05)
        for dz in (-2, 0, 2): ball((x, -.14, z + dz), (q, q, q * 4), foam)


def jungle_ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); palm(-5.6, .9, 2.4, 4); fern(-4.6, .8, .8, 1); palm(5.4, .9, 2.6, 8); fern(6.3, .6, .7, 2); fern(4.3, .8, .9, 3); glow_lamp(-3.3, .45)
    for x in (-2.2, -1.5, 2.6, 3.4): bloom(x, .3)
    stone((3.0, .7, .2), (.9, .7, .55), M['rock2'], 9)


waterfall_items = {
    'ground': (14.2, 5, .6, jungle_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), palm(1.0, .85, 1.9, 2), fern(-1.35, .6, .6, 4), bloom(-.6, .3), vines(-1.6, 1.6, 6, 1))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), glow_lamp(-.9, .5), fern(1.05, .7, .7, 3), vines(-1.3, 1.3, 5, 2))),
    'ledge-mid': (4, 4, -.2, lambda: (ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), fern(-.75, .7, .7, 5), bloom(.6, .3), vines(-1.0, 1.0, 4, 3))),
    'ledge-small': (3, 3, -.3, lambda: (ledge(-.75, .75, 0, .9, M, 12, .6), vines(-.6, .6, 3, 4))),
    'ledge-moss': (4, 4, -.2, mossy),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), palm(-1.9, .85, 2.0, 6), fern(1.5, .7, .9, 6), fern(2.1, .8, .6, 7), bloom(1.0, .3), vines(-2.2, 2.2, 8, 5))),
    'fence': (2, 2, .3, thorns), 'boulder': (1.2, 1.2, 0, rolling_log), 'icicle': (1.2, 1.6, -.4, pod), 'beam': (1.4, 1.4, .2, spout),
    'thrower': (2.6, 2.6, .8, lambda: frog(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: frog(True)), 'ball': (1, 1, 0, lambda: ball((0, 0, 0), .17, husk)),
    'stream': (1.3, 2, 0, stream_tile),
}


def jungle_mat(a, b):
    """Vach rung: cang xa cang chim vao hoi nuoc xanh nhat."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#D6F5E6'); e[1].color = rgb('#7FC8D8'); return m


def waterfall_bg():
    sun('key', 4.2, '#FFF0C8', (.6, .55, -.55)); sun('fill', 1.0, '#9FE0D0', (-.5, .6, -.4), .5)
    SC.world = world([(0, '#2F6F6A'), (.3, '#7FCFC0'), (.42, '#DFF7E6'), (.6, '#8FD6E8'), (.9, '#3F9AD0')], 1.0)
    rnd = random.Random(23); nx, nz = 200, 140; bm = bmesh.new(); vs = []
    def wall(x, z):  # vach da lom vao o giua, noi thac do
        p = Vector((x * .05, z * .05, 1.7)); return 136 - 10 * math.exp(-(x / 30) ** 2) * 0 - 26 * (1 - math.exp(-(x / 34) ** 2)) + 7 * noise.noise(p) + 2.5 * noise.noise(p * 3.1) - .12 * z
    for j in range(nz):
        z = -25 + 150 * j / (nz - 1)
        for i in range(nx): x = -110 + 220 * i / (nx - 1); vs.append(bm.verts.new((x, wall(x, z), z)))
    for j in range(nz - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + nx], vs[k + nx + 1], vs[k + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); from_bm(bm, 'cliff', jungle_mat('#7F8F7A', '#56705C'))
    fall = jungle_mat('#EAFBFF', '#9FE0F7'); fall2 = jungle_mat('#BFEFFF', '#7FD0F2')
    for i in range(34):  # thac chinh
        x = -15 + 30 * i / 33 + rnd.uniform(-.4, .4); y = wall(x, 60) - 3 - rnd.uniform(0, 2); tube([(x, y - 6, 4), (x, y - 2, 50), (x, y + 6, 126)], rnd.uniform(.9, 1.7), fall if i % 3 else fall2, None, 6)
    for cx, w, top in ((-52, 5, 70), (58, 4, 84)):  # hai thac nho ben vach
        for i in range(8): x = cx + w * (i / 7 - .5) * 2; tube([(x, wall(x, 40) - 3, 6), (x, wall(x, 40) - 2, top)], rnd.uniform(.5, .9), fall2, None, 6)
    box((0, 80, 1.5), (260, 150, 1), jungle_mat('#5FC0D8', '#3F9FC0'), None, 0)
    mist = haze_mat('#FFFFFF', '#EAFBFF', None, 0, .6)
    for _ in range(16): cx = rnd.uniform(-26, 26); blob([((cx + rnd.uniform(-5, 5), 100 + rnd.uniform(-8, 8), 3 + rnd.uniform(0, 5)), (rnd.uniform(2.5, 4.5),) * 3) for _ in range(5)], mist, .5, 4)
    green = [jungle_mat(a, b) for a, b in (('#4FB05A', '#2F8A4A'), ('#6FC86A', '#3F9A52'), ('#3F9A6A', '#2A7A58'))]; rockm = jungle_mat('#8A8672', '#62705A')
    for _ in range(46):  # tang cay bam tren vach va hai ben
        x = rnd.choice((-1, 1)) * rnd.uniform(20, 100); z = rnd.uniform(4, 118); y = wall(x, z) - 4; s = rnd.uniform(5, 10)
        blob([((x + rnd.uniform(-1, 1) * s, y + rnd.uniform(-.3, .3) * s, z + rnd.uniform(-.5, .5) * s), (s * rnd.uniform(.4, .7),) * 3) for _ in range(7)], rnd.choice(green), s * .08, 4)
        for k in range(3): vx = x + rnd.uniform(-1, 1) * s; tube([(vx, y - 2, z), (vx + rnd.uniform(-1, 1), y - 2.5, z - s * rnd.uniform(1, 2.4))], .22, green[2], None, 4)
    for x, y, h, w in ((-66, 70, 30, 16), (-84, 92, 52, 20), (70, 74, 26, 15), (88, 96, 46, 20), (-40, 96, 12, 10), (36, 92, 9, 9)):  # mom da gan
        stone((x, y, h / 2), (w, w * .8, h), rockm, rnd.random(), 30)
        blob([((x + rnd.uniform(-.5, .5) * w, y - 2, h + rnd.uniform(0, 3)), (w * rnd.uniform(.25, .4),) * 3) for _ in range(8)], rnd.choice(green), w * .05, 4)


deliver(waterfall_items, waterfall_bg, PICK_W)
