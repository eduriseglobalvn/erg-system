"""Hinh map thac nuoc. blender -b --factory-startup --python waterfall.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Cot nuoc (stream) dung chung anh 'beam': mot vung da co mach nuoc."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_W, PICK_W = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_W, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#7F8C86', .85, bump=.8, bscale=5, col2='#5A6A66', cscale=1.6), rock2=mat('rock2', '#9AA79A', .85, bump=.8, bscale=5, col2='#6D7F72', cscale=1.6),
         snow=mat('moss', '#6CC24A', .85, bump=.5, bscale=40, col2='#4A9E3A', cscale=2.2, sheen=.3), flame=mat('fl', '#BFF4FF', .4, emit=1.6))
flagm = mat('flag', '#FF5C5C', .75, bump=.2, bscale=40, col2='#E03A4A', cscale=2, sheen=.5)
water = mat('water', '#6FD3FF', .06, coat=1, col2='#3FA6E6', cscale=3, emit=.12); foam = mat('foam', '#F4FCFF', .45, sss=.3)
fernm = mat('fern', '#3FAE5A', .7, bump=.3, bscale=20, col2='#2A8A48', cscale=3); bark = mat('bark', '#7A5236', .85, bump=.8, bscale=9, col2='#5A3A24', cscale=3)
ringm = mat('cut', '#E2B679', .7, bump=.2, bscale=20); ringd = mat('cut2', '#B98246', .7)
frog = mat('frog', '#4CC26A', .35, coat=.6, col2='#2F9A50', cscale=3); belly = mat('belly', '#F4E7A8', .5, sss=.2); eyew = mat('eyew', '#FFFFFF', .3, coat=.6); pupil = mat('pupil', '#1C1C2A', .3, coat=.8)
lily = mat('lily', '#FF8FB8', .6, sheen=.4)


def fern(x, y, h, seed=1):
    rnd = random.Random(seed)
    for k in range(7):
        a = math.radians(-70 + k * 23 + rnd.uniform(-6, 6)); s = h * rnd.uniform(.8, 1.1)
        tube([(x, y, -.05), (x + s * .45 * math.sin(a), y - .05, s * .7), (x + s * .95 * math.sin(a), y - .1, s * .55 * math.cos(a) + .1)], [.06 * h, .045 * h, .006], fernm)


def pool(x, y, w):
    blob([((x + w * u, y + .05 * math.sin(u * 7), -.04), (w * .3, .3, .03)) for u in (-.35, 0, .35)], water, .02, 8)
    for u in (-.45, .45): stone((x + w * u, y - .15, -.02), (.22, .2, .14), M['rock2'], int(x * 10 + u * 7))


def falls(x, y, top, w=.3):
    """Dai nuoc doc nho chay tu mep sau xuong."""
    tube([(x, y, top), (x, y - .12, top - .1), (x, y - .16, .02)], [w * .5, w * .55, w * .62], water)
    blob([((x + d, y - .25, .02), (.14, .14, .08)) for d in (-.14, 0, .14)], foam, .02, 5)


def mossy_ledge(x0, x1, seed, depth, taper):
    ledge(x0, x1, 0, depth, M, seed, taper)


def log_end():  # khuc go troi: tam o goc toa do, lan theo chieu troi
    def disc(q, y, m, d): o = lathe([(.01, 0), (q, 0), (q, d), (.01, d)], m); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0)
    disc(.36, .3, bark, .55); disc(.31, -.2, ringm, .07)
    for q in (.24, .16, .08): tube([(q * math.cos(t * math.tau / 18), -.272, q * math.sin(t * math.tau / 18) * .97) for t in range(18)], .011, ringd, cyclic=True)
    for a in (.6, 2.2, 4.0): blob([((.34 * math.cos(a), -.1, .34 * math.sin(a)), (.12, .2, .1))], M['snow'], .02, 4)
    tube([(.2, -.3, .25), (.38, -.36, .42), (.42, -.42, .52)], [.02, .015, .002], fernm)


def geyser():  # vung da quanh mach nuoc: nuoc phun len tu day
    for i in range(10): a = i * math.tau / 10; stone((.3 * math.cos(a), .25 * math.sin(a), .08), (.2, .2, .26), M['rock'] if i % 2 else M['rock2'], 60 + i)
    ball((0, 0, .17), (.24, .2, .05), water)
    for i, (x, h) in enumerate(((-.08, .14), (.06, .2), (0, .26))): tube([(x, -.03, .18), (x * 1.1, -.04, .18 + h * .6), (x * 1.6, -.05, .18 + h)], [.05, .04, .01], foam if i == 2 else water)
    blob([((x, -.14, 0), (.17, .2, .06)) for x in (-.32, 0, .32)], M['snow'], .02, 4)


def toad(armed):
    R = empty(); R.rotation_euler = (0, 0, math.radians(40))
    box((0, 0, .06), (1.0, .8, .18), M['rock2'], R, .05); blob([((0, 0, .17), (.5, .4, .06))], M['snow'], .02, 4)
    ball((0, .05, .58), (.48, .42, .38), frog, R); ball((0, -.18, .5), (.36, .22, .28), belly, R)
    for s in (-1, 1):
        ball((s * .24, -.1, .95), .16, frog, R); ball((s * .24, -.22, .99), .1, eyew, R); ball((s * .25, -.3, 1.0), .055, pupil, R)
        tube([(s * .36, -.05, .4), (s * .5, -.26, .26), (s * .44, -.42, .22)], [.09, .07, .06], frog, R); ball((s * .44, -.46, .22), (.1, .08, .03), frog, R)
        tube([(s * .4, .25, .38), (s * .62, .2, .24), (s * .6, -.05, .2)], [.12, .1, .07], frog, R)
    if armed:
        ball((0, -.36, .66), (.26, .14, .16), mat('mouth', '#C2405A', .5), R); ball((0, -.5, .72), .15, water, R)
    else: tube([(-.2, -.38, .66), (0, -.42, .64), (.2, -.38, .66)], .02, pupil, R)
    ball((.3, .1, 1.08), (.12, .12, .04), lily, R)


def droplet():
    ball((0, 0, -.02), .15, water); tube([(0, 0, .08), (0, 0, .2), (0, 0, .3)], [.13, .07, .004], water); ball((-.05, -.12, .03), .04, foam)


def waterfall_ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); pool(-3.6, .5, 1.6); falls(-3.6, 1.0, 1.4); stone((-3.6, 1.1, .8), (1.4, .6, 1.6), M['rock'], 3)
    fern(-5.6, .7, 1.1, 1); fern(5.4, .8, 1.3, 2); fern(2.2, .9, .8, 3); stone((4.3, .9, .4), (1.0, .8, .9), M['rock2'], 5); pot(1.0, .4, .9)
    for x in (-2.5, -4.7): ball((x, .35, -.02), (.16, .16, .02), lily)


waterfall_items = {
    'ground': (14.2, 5, .6, waterfall_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (mossy_ledge(-1.8, 1.8, 34, 2.0, .7), stone((.9, .9, .6), (1.0, .6, 1.3), M['rock'], 4), falls(.9, .6, 1.1, .26), pool(.6, .25, .8), fern(-1.3, .6, .7, 4))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (mossy_ledge(-1.5, 1.5, 55, 1.1, .6), brazier(-.95, .55), fern(1.0, .6, .8, 5))),
    'ledge-mid': (4, 4, -.2, lambda: (mossy_ledge(-1.15, 1.15, 21, 1.3, .7), fern(-.7, .6, .6, 6), stone((.6, .7, .2), (.5, .4, .4), M['rock2'], 9))),
    'ledge-small': (3, 3, -.3, lambda: mossy_ledge(-.75, .75, 12, .9, .6)),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (mossy_ledge(-2.4, 2.4, 88, 2.2, .75), flag(), stone((-1.5, 1.0, .9), (1.4, .8, 1.9), M['rock'], 8), falls(-1.5, .6, 1.7, .32), pool(-1.4, .2, 1.0), fern(1.5, .7, 1.0, 7), fern(2.1, .8, .7, 8))),
    'boulder': (1.2, 1.2, 0, log_end), 'beam': (1.4, 1.4, .2, geyser), 'thrower': (2.6, 2.6, .8, lambda: toad(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: toad(True)), 'ball': (1, 1, 0, droplet),
}


def waterfall_bg():
    sun('key', 4.0, '#FFF2D0', (.7, .5, -.5), .2); sun('fill', 1.0, '#BFE8FF', (-.5, .6, -.6), .5)
    SC.world = world([(0, '#CFF3E6'), (.3, '#DDF7EE'), (.42, '#BFEAF7'), (.6, '#7FC8F0'), (.9, '#3A8AD8')], 1.0)
    # khe nui rung ram: cac khoi vach dung (x, y, cao, ban kinh), thac do tu dinh vach xuong ho
    towers = [(-8, 120, 58, 15), (30, 112, 46, 12), (-44, 110, 44, 13), (64, 124, 50, 14), (-74, 126, 40, 13), (12, 136, 40, 11), (-26, 132, 34, 10)]
    nx, ny = 600, 400; bm = bmesh.new(); vs = []
    def height(x, y):
        p = Vector((x * .05, y * .05, 3.3)); wb = noise.noise(p * 2.4) * 3 + noise.noise(p * 7) * 1.1; h = 2.6 + 2.8 * noise.noise(p * 1.1) + max(0, (y - 70) * .05)
        for a, b, H, R in towers:
            q = (math.hypot(x - a, (y - b) * 1.1) + wb) / R
            if q < 1.5: h = max(h, H * (max(0, min(1, (1.08 - q) / .22)) ** .45) * (.9 + .1 * noise.noise(p * 5)))
        return h
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -95 + 190 * i / (nx - 1); vs.append(bm.verts.new((x, y, height(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    # mat dat: co xanh o cho phang, da xam reu o vach dung (theo phap tuyen)
    m = haze_mat('#5FB050', '#3F8F46', None, 0); nt = m.node_tree; N, L = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    g = N.new('ShaderNodeNewGeometry'); sn = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sn.inputs[0]); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, .5, .2); L.new(g.outputs['Position'], mp.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.4; n.inputs['Detail'].default_value = 5; L.new(mp.outputs[0], n.inputs['Vector']); rr = N.new('ShaderNodeValToRGB'); e = rr.color_ramp.elements; e[0].position, e[1].position = .4, .62; e[0].color = rgb('#5E7468'); e[1].color = rgb('#A2B2A4'); L.new(n.outputs['Fac'], rr.inputs['Fac'])
    st = N.new('ShaderNodeMapRange'); st.inputs['From Min'].default_value = .4; st.inputs['From Max'].default_value = .62; L.new(sn.outputs['Z'], st.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ins = [i for i in mx.inputs if i.type == 'RGBA']; L.new(rr.outputs[0], ins[0]); L.new(p.inputs['Base Color'].links[0].from_socket, ins[1]); L.new(st.outputs[0], mx.inputs[0]); L.new(next(o for o in mx.outputs if o.type == 'RGBA'), p.inputs['Base Color'])
    from_bm(bm, 'gorge', m).modifiers.new('s', 'SMOOTH').iterations = 2
    # cay rung nhiet doi: vai khuon tan cay tron, dat lai nhieu lan tren cho khong qua doc
    rnd = random.Random(31); shapes = []
    for a, b in (('#3FA24E', '#2A7E40'), ('#68BE48', '#46963C'), ('#2F8A4A', '#1F6A3A'), ('#8CCB4E', '#5EA23E')):
        for _ in range(2):
            o = blob([((rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), rnd.uniform(-.1, .5)), (rnd.uniform(.35, .6),) * 3) for _ in range(12)], haze_mat(a, b, None, 0), .07, 3); o.location = (0, -60, -60); shapes.append(o)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); meshes = [bpy.data.meshes.new_from_object(o.evaluated_get(dg)) for o in shapes]
    for o in shapes: bpy.data.objects.remove(o)
    for _ in range(6000):
        y = 26 + 112 * rnd.random() ** .8; x = rnd.uniform(-.85, .85) * y; h = height(x, y); slope = abs(height(x + .6, y) - h) + abs(height(x, y + .6) - h)
        if slope > 1.1: continue
        o = bpy.data.objects.new('t', rnd.choice(meshes)); COL.objects.link(o); s = rnd.uniform(1.0, 2.0) * (1 if h < 14 else .75); o.location = (x, y, h + s * .25); o.scale = (s, s, s * rnd.uniform(.8, 1.25)); o.rotation_euler = (0, 0, rnd.uniform(0, 6))
    # thac nuoc bam mat vach: di theo mat dat tu dinh xuong, chan thac co ho bot trang
    falls = [haze_mat(a, b, None, 0, .25) for a, b in (('#FFFFFF', '#DDF3FF'), ('#CFEFFF', '#A8DDF5'))]; cl = haze_mat('#FFFFFF', '#FFFFFF', None, 0, .55)
    for cx, by, top, W in ((-8, 104, 54, 5.2), (30, 99, 42, 3.4), (-44, 97, 40, 3.0), (64, 110, 44, 2.4)):
        k = round(W / .55)  # nhieu soi mong sat nhau: doc nhu mot man nuoc co vet, khong nhu ong
        for s_ in range(k):
            dx = -W / 2 + W * (s_ + .5) / k; w = rnd.uniform(.3, .42); ph = rnd.uniform(0, 6); pts = []
            for z in range(int(top - rnd.uniform(0, 2)), 4, -2):
                y = by - 14
                while y < by + 20 and height(cx + dx, y) < z: y += .5
                pts.append((cx + dx + .12 * math.sin(z * .5 + ph), y - .5 - w, z))
            tube(pts, [w] * len(pts), falls[s_ % 2])
        y0 = by - 14
        while height(cx, y0) > 8: y0 -= 1
        blob([((cx + a * 4, y0 - 2, 5 + abs(a)), (2.6, 2, 1.6)) for a in (-1.2, -.4, .4, 1.2)], cl, .35, 4)
    for cx, cy, cz, s in ((-56, 132, 60, 7), (24, 134, 66, 6), (78, 132, 58, 8), (-20, 90, 12, 4), (40, 86, 10, 3.5), (-70, 96, 9, 4)):
        blob([((cx + a * s * 1.7, cy, cz + s * rnd.uniform(-.05, .3) * (1 - a * a)), (s * .42, s * .3, s * .26)) for a in [rnd.uniform(-1, 1) for _ in range(26)]], cl, s * .04, 5)


deliver(waterfall_items, waterfall_bg, PICK_W)
