"""Hinh map nui lua. blender -b --factory-startup --python volcano.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Be la da bazan sam phu tro, mat truoc co mach dung nham sang.
Dung nham (lava) la mot dai rong bang nen dat: mat dung nham o goc toa do, game keo no dang len va to tiep mau day anh o ben duoi.
Giot dung nham (icicle) bam o goc toa do, giot nang chuc xuong, dai .92."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_V, PICK_V = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_V, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

hot = mat('hot', '#FF7A1A', .5, emit=1.2); core = mat('corev', '#FFD84A', .4, emit=2); ember = mat('ember', '#FF4A12', .5, emit=.9)  # ember: lua cua vent(), brazier(), fireball()
M.update(rock=mat('rock', '#5E4852', .85, bump=.9, bscale=5, col2='#3A2A34', cscale=1.6), rock2=mat('rock2', '#806670', .85, bump=.9, bscale=5, col2='#523E48', cscale=1.6),
         snow=mat('ash', '#CDB4A4', .9, bump=.4, bscale=30, col2='#9C8478', cscale=2.5), flame=mat('fl', '#FFB03A', .4, emit=4), iron=mat('iron', '#2A1E24', .4, .8),
         wood=mat('w1', '#6E4E48', .7, bump=.5, bscale=12, col2='#46302E', cscale=4), wood2=mat('w2', '#3E2A2A', .7, bump=.5, bscale=12, col2='#2A1C1E'), rope=mat('chain', '#8A7068', .4, .8))
flagm = mat('flag', '#FFD23F', .75, bump=.2, bscale=40, col2='#F2A81F', cscale=2, sheen=.5)
obsid = mat('obsid', '#3A2C48', .15, coat=1, col2='#5A3E70', cscale=5); charm = mat('char', '#3A2C30', .9, bump=.7, bscale=14, col2='#241A1E', cscale=3)


def veins(x0, x1, n, seed):
    """Mach dung nham sang tren hang da tren cung cua mat truoc."""
    rnd = random.Random(seed)
    for _ in range(n):
        x = rnd.uniform(x0, x1); z = -.24 - rnd.uniform(0, .12); pts = [(x, -.56, z)]
        for k in range(3): x += rnd.uniform(-.13, .13); z -= rnd.uniform(.09, .16); pts.append((x, -.56, z))
        tube(pts, [.032, .028, .022, .006], hot)


def shard(x, y, h, r, lean=0, m=None):
    tube([(x, y, -.1), (x + lean * .5, y, h * .55), (x + lean, y, h)], [r, r * .62, .012], m or obsid)


def pool(x, y, s):  # vung dung nham nho
    ball((x, y, .0), (.3 * s, .2 * s, .035), hot); ball((x + .05 * s, y - .02, .015), (.16 * s, .1 * s, .03), core)


def burnt(x, y, h):  # cay chay tro than, dau canh con do
    tube([(x, y, -.1), (x + h * .05, y, h * .35), (x - h * .04, y, h * .7), (x + h * .06, y, h)], [h * .07, h * .05, h * .035, h * .008], charm)
    for z, s, ln in ((.42, 1, .4), (.58, -1, .34), (.76, 1, .22)):
        tip = (x + s * h * ln, y, h * (z + ln * .55)); tube([(x, y, h * z), (x + s * h * ln * .55, y, h * (z + ln * .12)), tip], [h * .035, h * .024, h * .005], charm); ball(tip, h * .022, hot)


def rocky(x0, x1, depth, seed, taper, n):
    ledge(x0, x1, 0, depth, M, seed, taper); veins(x0 + .3, x1 - .3, n, seed)


def spikes():  # hang da nhon den, chan ngam dung nham: thap va rong nhu hang rao
    for x, h, lean in ((-.4, .5, -.1), (-.14, .7, .04), (.14, .6, -.04), (.4, .48, .12)): shard(x, 0, h, .13, lean); ball((x + lean, 0, h), .04, hot)
    blob([((x, -.05, .0), (.18, .22, .06)) for x in (-.45, -.15, .15, .45)], hot, .02, 5)


def golem(throw):  # nguoi da dung nham
    R = empty(); R.rotation_euler = (0, 0, math.radians(40))
    ball((0, 0, .5), (.38, .32, .46), M['rock'], R); ball((0, 0, 1.08), (.28, .26, .25), M['rock2'], R)
    for s in (-1, 1):
        ball((s * .1, -.235, 1.12), .05, core, R); ball((s * .15, -.02, .07), (.15, .2, .09), M['rock'], R); tube([(s * .15, 0, 1.26), (s * .22, 0, 1.36), (s * .3, 0, 1.5)], [.07, .05, .005], obsid, R)
    ball((0, -.25, .98), (.1, .03, .035), hot, R)
    for pts in ([(-.14, -.3, .74), (-.04, -.34, .56), (-.1, -.31, .36)], [(.12, -.3, .7), (.06, -.34, .5), (.16, -.28, .3)], [(-.04, -.34, .56), (.06, -.34, .5)]): tube(pts, .028, hot, R)
    up = [(-.3, 0, .78), (-.54, .02, 1.02), (-.5, .04, 1.34)] if throw else [(-.3, 0, .76), (-.52, -.14, .62), (-.6, -.36, .6)]
    tube(up, [.1, .09, .08], M['rock'], R); ball(up[-1], .12, M['rock2'], R); low = [(.3, 0, .76), (.5, -.14, .6), (.58, -.36, .54)]; tube(low, [.1, .09, .08], M['rock'], R); ball(low[-1], .12, M['rock2'], R)
    if throw: ball((-.5, .04, 1.58), .17, ember, R); ball((-.5, -.04, 1.58), .12, core, R)


def drip():  # giot dung nham treo: mau da bam o tren, co thon, giot nang o duoi
    blob([((x, 0, .03), (.16, .14, .07)) for x in (-.14, 0, .14)], M['rock'], .02, 4)
    tube([(0, 0, .0), (0, 0, -.28), (0, 0, -.5)], [.1, .055, .1], ember)
    ball((0, 0, -.66), (.25, .23, .26), ember); ball((0, -.1, -.7), (.16, .12, .17), core)
    for k, (a, z) in enumerate(((.5, -.52), (2.6, -.56), (3.6, -.8), (5.6, -.82))): stone((.2 * math.cos(a), -.14, z), (.17, .1, .14), M['rock'], 40 + k)


def lava_mat():
    """Dung nham tu phat sang: vang o mat, do sam dan xuong day, loang lo theo nhieu."""
    m = mat('lava', '#FF5A12', .6); nt = m.node_tree; N, L = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.4; n.inputs['Detail'].default_value = 5; L.new(g.outputs['Position'], n.inputs['Vector'])
    a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = 1.1; L.new(n.outputs['Fac'], a.inputs[0]); L.new(s.outputs['Z'], a.inputs[2])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -2.2; mr.inputs['From Max'].default_value = .6; L.new(a.outputs[0], mr.inputs['Value'])
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = 0, rgb('#8E1406'); e[1].position, e[1].color = 1, rgb('#FFD84A')
    for pos, c in ((.45, '#D8300A'), (.72, '#FF7A1A')): e.new(pos).color = rgb(c)
    L.new(mr.outputs[0], r.inputs['Fac']); L.new(r.outputs[0], p.inputs['Base Color']); L.new(r.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .55
    return m


def lava():  # mat dung nham o z = 0
    rnd = random.Random(21); lm = lava_mat()
    box((0, .3, -1.7), (13.8, 1.4, 3.4), lm, None, 0)
    blob([((-6.7 + i * .45 + rnd.uniform(-.1, .1), rnd.uniform(-.2, .7), -.02), (rnd.uniform(.3, .55), .34, rnd.uniform(.05, .1))) for i in range(31)], hot, .04, 6)
    x = -6.6
    while x < 6.4:  # mang vo nguoi troi tren mat
        w = rnd.uniform(.35, .8); stone((x + w / 2, rnd.uniform(-.25, .5), .03), (w, rnd.uniform(.3, .5), .1), charm, rnd.random()); x += w + rnd.uniform(.5, 1.3)
    for _ in range(14): x = rnd.uniform(-6.6, 6.6); q = rnd.uniform(.06, .13); ball((x, -.36, .03), (q, q, q * .8), core)
    for _ in range(18):  # bot sang chim trong than dung nham
        q = rnd.uniform(.05, .14); ball((rnd.uniform(-6.7, 6.7), -.4, rnd.uniform(-2.2, -.3)), (q * 1.6, .04, q), hot)


def volcano_ground():
    rocky(-6.9, 6.9, 1.5, 77, .02, 16); burnt(-5.8, .9, 2.3); burnt(5.5, .9, 2.5); shard(-4.8, .9, 1.4, .24, -.1); shard(-4.3, .8, .8, .16); shard(6.3, .7, 1.5, .24, .1); brazier(-3.3, .5); pool(3.5, .2, 1.2); pool(-1.8, .5, .8)


volcano_items = {
    'ground': (14.2, 5.4, .7, volcano_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (rocky(-1.8, 1.8, 2.0, 34, .7, 5), burnt(1.15, .85, 1.8), shard(-1.35, .7, .9, .18, -.08), pool(-.5, .3, .7))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (rocky(-1.5, 1.5, 1.1, 55, .6, 4), brazier(-.95, .55), shard(1.05, .8, 1.1, .2, .08))),
    'ledge-mid': (4, 4, -.2, lambda: (rocky(-1.15, 1.15, 1.3, 21, .7, 3), shard(-.75, .8, 1.1, .2, -.08), pool(.6, .3, .6))),
    'ledge-small': (3, 3, -.3, lambda: rocky(-.75, .75, .9, 12, .6, 2)),
    'ledge-crack': (3, 3, -.3, lambda: (crack(), veins(-.55, .55, 3, 8))),
    'summit': (6.8, 6.8, -.4, lambda: (rocky(-2.4, 2.4, 2.2, 88, .75, 7), flag(), burnt(-1.85, .85, 2.0), shard(1.5, .85, 1.5, .24, .1), shard(2.05, .8, .9, .16), pool(.9, .3, .8))),
    'fence': (2, 2, .3, spikes), 'beam': (1.4, 1.4, .2, vent), 'icicle': (1.2, 1.6, -.4, drip), 'lava': (14.2, 4.2, -1.5, lava),
    'thrower': (2.6, 2.6, .8, lambda: golem(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: golem(True)), 'ball': (1, 1, 0, fireball),
}


def fire_mat(a, b, mix=0):
    """Suon nui: gan mat dat hat anh lua cam, len cao chim vao khoi tim sam."""
    m = haze_mat(a, b, None, 0, mix); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#FF7A30'); e[1].color = rgb('#3A1420'); return m


def volcano_bg():
    sun('key', 2.6, '#FFB070', (.3, .6, -.7)); sun('fill', 1.4, '#FF5A2A', (-.6, .5, .25), .5)
    SC.world = world([(0, '#1A0A10'), (.3, '#5A1A14'), (.42, '#FF8A3A'), (.52, '#C0441E'), (.7, '#3A1420'), (.95, '#14080E')], 1.0)
    cones = [(0, 128, 74, 62), (-72, 122, 50, 40), (76, 126, 56, 44), (-32, 100, 20, 22), (42, 96, 16, 20)]
    def height(x, y):
        p = Vector((x * .05, y * .05, 2.2)); h = 2 + 2.2 * noise.noise(p * 1.3) + .9 * noise.noise(p * 4)
        for a, b, H, R in cones:
            d = (math.hypot(x - a, y - b) + 5 * noise.noise(p * 2.4)) / R
            if d < 1: h = max(h, H * (1 - max(d, .16)) ** 1.25 - max(0, .16 - d) * H * .5)
        return h
    nx, ny = 320, 210; bm = bmesh.new(); vs = []
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -95 + 190 * i / (nx - 1); vs.append(bm.verts.new((x, y, height(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    from_bm(bm, 'volcano', fire_mat('#5A404A', '#33242C'))
    flow = mat('flow', '#FF4A00', .4, emit=.7); glowf = mat('glowf', '#FFB020', .4, emit=1.1); rnd = random.Random(17)
    box((0, 84, 1.5), (200, 120, .4), flow, None, 0)  # ho dung nham lo ra o cho dat trung
    for (a, b, H, R), angs in zip(cones, ((-2.0, -1.55, -1.1), (-1.7, -1.2), (-1.9, -1.4), (-1.6,), (-1.5,))):  # dong dung nham chay xuong suon
        ball((a, b, height(a, b) + 1), (R * .15, R * .15, R * .03), glowf, None, (0, 0, 0), 16)
        for ang in angs:
            pts = []
            for k in range(9): q = R * (.12 + .95 * k / 8); wob = ang + .12 * math.sin(k * 1.7 + ang * 5); x = a + q * math.cos(wob); y = b + q * math.sin(wob); pts.append((x, y, height(x, y) + .5))
            tube(pts, [R * .018 + R * .028 * k / 8 for k in range(9)], flow, None, 4)
    smoke = fire_mat('#4A343C', '#2A1C22', .3)
    for (a, b, H, R), s in zip(cones[:3], (13, 8, 9)):  # cot khoi
        top = height(a, b); blob([((a + rnd.uniform(-1, 1) * s * (.4 + u), b, top + 4 + u * s * 4.5), (s * (.5 + u * .5), s * .4, s * (.4 + u * .3))) for u in [i / 9 for i in range(10)] for _ in range(2)], smoke, s * .1, 5)
    for _ in range(70):  # tan lua bay
        y = rnd.uniform(60, 125); q = rnd.uniform(.25, .6); ball((rnd.uniform(-.6, .6) * y, y, rnd.uniform(6, 95)), q, glowf, None, (0, 0, 0), 8)


deliver(volcano_items, volcano_bg, PICK_V)
