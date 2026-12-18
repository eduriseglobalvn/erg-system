"""Hinh map rung. blender -b --factory-startup --python forest.py -- <out> <ten,ten,...|all>
Dung lai do trang tri va phan xuat anh cua desert.py."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_F, PICK_F = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_F, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#9AA08C', .85, bump=.7, bscale=5, col2='#6F7A66', cscale=1.6), rock2=mat('rock2', '#B3B49A', .85, bump=.7, bscale=5, col2='#7F9068', cscale=1.6),
         snow=mat('grass', '#86CC4B', .85, bump=.5, bscale=46, col2='#5FAE3A', cscale=2.2, sheen=.3), ice=mat('moss', '#4E9A3C', .8, bump=.3, bscale=20))
leafs = [mat('leaf%d' % i, a, .7, bump=.5, bscale=14, col2=b, cscale=3) for i, (a, b) in enumerate((('#4FAE45', '#2F8A3C'), ('#6BC04A', '#3F9A3E'), ('#3B9A4C', '#237540')))]
bark = mat('bark', '#8B5E3C', .85, bump=.8, bscale=9, col2='#64402A', cscale=3); cap = mat('cap', '#E5383B', .35, coat=.5); dot = mat('dot', '#FFF6E6', .6); stemm = mat('stem', '#F3E3C3', .7, sss=.2)
vine = mat('vine', '#5B7F3A', .7, bump=.3, bscale=20, col2='#7A4A63', cscale=2.5); thorn = mat('thorn', '#F2E2B8', .4); rose = mat('rose', '#E8336D', .5, sheen=.5)
fur = mat('fur', '#9A5B34', .85, bump=.5, bscale=50, col2='#7C4526', cscale=3, sheen=.6); skin = mat('skin', '#F2C08E', .6, sss=.2); coco = mat('coco', '#7A4A2B', .85, bump=.8, bscale=40, col2='#5A331C', cscale=4)
water = mat('water', '#4FC3F7', .08, coat=1, emit=.15); dry = [mat('dry%d' % i, a, .8, col2=b, cscale=5) for i, (a, b) in enumerate((('#D98A34', '#B5651F'), ('#C9602B', '#9C431C'), ('#E3B04A', '#C4862C')))]
flagm = mat('flag', '#FF9F1C', .75, bump=.2, bscale=40, col2='#F2800D', cscale=2, sheen=.5)


def blades(x0, x1, n, seed, y=-.44, h=.17):
    """Bui co o mep truoc cua be."""
    rnd = random.Random(seed); bm = bmesh.new()
    for _ in range(n):
        x = rnd.uniform(x0, x1); yy = y + rnd.uniform(0, 1.2); q = h * rnd.uniform(.5, 1.2); lean = rnd.uniform(-.09, .09); w = .016; rows = []
        for u in (0, .5, 1): rows.append([bm.verts.new((x + lean * u * u + s * w * (1 - u * .95), yy, -.06 + (q + .06) * u)) for s in (-1, 1)])
        for a, b in zip(rows, rows[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
    from_bm(bm, 'blades', leafs[1])


def green_ledge(w, depth, seed, taper):
    _ledge(-w, w, 0, depth, M, seed, taper); blades(-w, w, int(w * 55), seed)


def tree(x, y, h, seed):
    rnd = random.Random(seed)
    tube([(x, y, -.1), (x + h * .03, y, h * .3), (x - h * .02, y, h * .6)], [h * .075, h * .05, h * .04], bark)
    for s in (-1, 1): tube([(x, y, h * .38), (x + s * h * .12, y, h * .5), (x + s * h * .2, y, h * .62)], [h * .035, h * .028, h * .02], bark)
    for k, (dx, dz, q) in enumerate(((0, .80, .27), (-.22, .66, .2), (.23, .68, .2), (-.1, .62, .18), (.12, .6, .17))):
        parts = []
        for _ in range(26):
            v = Vector([rnd.gauss(0, 1) for _ in range(3)]).normalized() * q * .72; parts.append(((x + (dx + v.x) * h, y + v.y * h * .8 + (.04 if k else 0), (dz + v.z * .8) * h), (q * h * .42,) * 3))
        blob(parts, leafs[(k + seed) % 3], h * .022, 3)


def fern(x, y, s, seed):
    rnd = random.Random(seed)
    for k in range(8):
        a = k * math.tau / 8 + rnd.uniform(-.2, .2); d = Vector((math.cos(a), math.sin(a) * .7, 0)); side = Vector((-d.y, d.x, 0)).normalized(); bm = bmesh.new(); rows = []
        for i in range(11):
            u = i / 10; c = Vector((x, y, -.02)) + d * s * .55 * u + Vector((0, 0, s * (.75 * u - .62 * u * u))); w = s * .10 * math.sin(math.pi * min(1, u * .9 + .1)) * (1 if i % 2 else .55)
            rows.append([bm.verts.new(c - side * w), bm.verts.new(c + Vector((0, 0, .01))), bm.verts.new(c + side * w)])
        for p, q in zip(rows, rows[1:]):
            for j in (0, 1): bm.faces.new((p[j], p[j + 1], q[j + 1], q[j]))
        from_bm(bm, 'fern', leafs[k % 2]).modifiers.new('t', 'SOLIDIFY').thickness = .012


def mushroom(x, y, s):
    o = lathe([(.02, 0), (.10, 0), (.075, .14), (.07, .26), (.02, .27)], stemm); o.location = (x, y, -.03); o.scale = (s,) * 3
    o = lathe([(.02, .20), (.2, .20), (.235, .24), (.2, .34), (.11, .41), (.01, .43)], cap); o.location = (x, y, -.03); o.scale = (s,) * 3
    for a, z, q in ((-1.6, .30, .036), (-.7, .33, .03), (-2.5, .33, .028), (-1.2, .385, .024)): rr = .215 if z < .32 else .19 if z < .36 else .135; ball((x + s * rr * math.cos(a), y + s * rr * math.sin(a), s * z - .03), s * q, dot)


def tiki(x, y):
    tube([(x, y, -.1), (x, y, .5), (x, y, 1.0)], .055, M['wood']); lathe([(.02, 0), (.09, 0), (.15, .2), (.16, .26), (.12, .26), (.02, .2)], M['wood2']).location = (x, y, .92)
    for z in (.95, 1.05): tube([(x + .12 * math.cos(t * math.tau / 10), y + .12 * math.sin(t * math.tau / 10), z) for t in range(10)], .022, M['rope'], cyclic=True)
    for i, (dx, h, w) in enumerate([(0, .40, .10), (-.07, .26, .07), (.08, .28, .07)]): tube([(x + dx, y, 1.12), (x + dx * 1.2, y, 1.12 + h * .35), (x + dx * .7 + .02, y, 1.12 + h * .75), (x + dx * .6, y, 1.12 + h)], [w * .7, w, w * .5, .004], M['flame'] if i else ember)


def thorns():
    rnd = random.Random(4); paths = []
    for k, (cx, rx, rz) in enumerate(((-.3, .24, .44), (.02, .26, .56), (.32, .22, .42))): paths.append([(cx + rx * math.cos(t) , .06 * math.sin(t * 2 + k) - .03 * k, .02 + rz * max(0, math.sin(t)) + .04 * math.sin(3 * t + k)) for t in [math.pi * i / 8 for i in range(9)]])
    paths.append([(-.52 + i * .13, -.12 + .05 * math.sin(i * 1.7), .16 + .09 * math.sin(i * 1.9)) for i in range(9)])
    for p in paths:
        tube(p, [.05] * 9, vine)
        for i in range(len(p) - 1):
            for u in (.25, .75):
                c = Vector(p[i]).lerp(Vector(p[i + 1]), u); d = Vector((rnd.uniform(-1, 1), rnd.uniform(-.9, -.1), rnd.uniform(-.2, 1))).normalized(); tube([tuple(c), tuple(c + d * .07), tuple(c + d * .15)], [.028, .018, .002], thorn)
    for x, z in ((-.3, .46), (.07, .59), (.34, .42)):
        for k in range(6): a = k * math.tau / 6; ball((x + .05 * math.cos(a), -.08, z + .05 * math.sin(a)), (.042, .03, .042), rose)
        ball((x, -.11, z), .03, gold)
    blob([((x, -.05, .0), (.18, .22, .07)) for x in (-.45, -.15, .15, .45)], M['snow'], .02, 5); blades(-.55, .55, 30, 3, -.25, .14)


def monkey(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(48))
    tube([(0, .28, .2), (.1, .62, .16), (.12, .84, .42), (.08, .74, .74), (.06, .56, .74)], [.06, .055, .05, .045, .035], fur, R)
    ball((0, .02, .44), (.33, .29, .40), fur, R); ball((0, -.17, .42), (.23, .16, .29), skin, R)
    for s in (-1, 1):
        tube([(s * .2, 0, .2), (s * .36, -.2, .3), (s * .32, -.32, .06)], [.12, .11, .07], fur, R); ball((s * .32, -.40, .045), (.10, .16, .06), skin, R)
    H = .98; ball((0, 0, H), (.34, .31, .31), fur, R)
    for s in (-1, 1): ball((s * .35, .02, H + .02), (.11, .06, .12), fur, R); ball((s * .355, -.03, H + .02), (.07, .04, .08), skin, R)
    for s in (-1, 1): ball((s * .11, -.23, H + .05), (.13, .10, .13), skin, R); ball((s * .105, -.325, H + .06), (.042, .025, .055), dark, R); tube([(s * .19, -.31, H + .2), (s * .11, -.345, H + .19), (s * .05, -.345, H + .14)], .02, dark, R)
    ball((0, -.25, H - .11), (.19, .14, .12), skin, R)
    for s in (-1, 1): ball((s * .035, -.385, H - .06), .014, dark, R)
    tube([(-.09, -.365, H - .13), (0, -.385, H - .17), (.09, -.365, H - .13)], .014, dark, R)
    for k in range(5): tube([((k - 2) * .03, 0, H + .28), ((k - 2) * .05, -.03, H + .37), ((k - 2) * .09, -.08, H + .42)], [.03, .022, .003], fur, R)
    up = [(-.28, 0, .66), (-.52, .04, .92), (-.46, .04, 1.30)] if throw else [(-.28, 0, .64), (-.48, -.1, .46), (-.40, -.36, .50)]
    tube(up, [.09, .08, .065], fur, R); ball(up[-1], .085, skin, R)
    tube([(.28, 0, .64), (.46, -.12, .48), (.38, -.36, .44)], [.09, .08, .065], fur, R); ball((.38, -.36, .44), .085, skin, R)
    if throw: ball((-.44, .02, 1.48), .165, coco, R)


def coconut():
    ball((0, 0, 0), (.17, .17, .18), coco)
    for a in (-.6, .6, 1.57 * 2): ball((.05 * math.sin(a), -.16, .05 * math.cos(a) + .02), (.026, .018, .03), dark)


def spring():
    for i in range(9): a = i * math.tau / 9; stone((.27 * math.cos(a), .24 * math.sin(a), .09), (.2, .2, .26), M['rock'] if i % 2 else M['rock2'], 40 + i)
    ball((0, 0, .17), (.2, .18, .05), water)
    for i, (x, h) in enumerate(((-.07, .12), (.06, .16), (0, .2))): tube([(x, -.03, .18), (x * 1.1, -.04, .18 + h * .6), (x * 1.5, -.05, .18 + h)], [.05, .04, .01], water)
    blob([((x, -.12, -.0), (.17, .2, .06)) for x in (-.3, 0, .3)], M['snow'], .02, 4)


def log():  # khuc go gai nhin tu dau; tam o goc toa do
    ringm = mat('cut', '#E2B679', .7, bump=.2, bscale=20); ringd = mat('cut2', '#B98246', .7)
    def disc(q, y, m, d): o = lathe([(.01, 0), (q, 0), (q, d), (.01, d)], m); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0)
    disc(.34, .3, bark, .55); disc(.295, -.2, ringm, .07)
    for q in (.23, .15, .07): tube([(q * math.cos(t * math.tau / 18), -.272, q * math.sin(t * math.tau / 18) * .97) for t in range(18)], .011, ringd, cyclic=True)
    for k in range(10): a = k * math.tau / 10; tube([(.32 * math.cos(a), -.05, .32 * math.sin(a)), (.39 * math.cos(a), -.06, .39 * math.sin(a)), (.46 * math.cos(a), -.07, .46 * math.sin(a))], [.05, .03, .002], steelm)
    tube([(.335 * math.cos(t * math.tau / 18), -.16, .335 * math.sin(t * math.tau / 18)) for t in range(18)], .028, M['iron'], cyclic=True)


steelm = mat('st', '#E3E9F5', .25, .85)


def dry_ledge():
    rnd = random.Random(8)
    for k in range(6): z = -.1 - .06 * (k % 3); tube([(-.78 + rnd.uniform(0, .1), -.3 + k * .13, z), (0, -.3 + k * .13, z + rnd.uniform(-.05, .05)), (.78 - rnd.uniform(0, .1), -.3 + k * .13, z)], [.035, .045, .03], bark)
    for k in range(5): x = -.6 + k * .3; tube([(x, -.36, -.06), (x + .06, 0, -.1), (x, .4, -.06)], .03, bark)
    for k in range(95):
        x, y = rnd.uniform(-.8, .8), rnd.uniform(-.48, .45); low = k > 70; z = rnd.uniform(-.24, -.12) if low else -.02 + rnd.uniform(-.05, .02)
        bm = bmesh.new(); q = rnd.uniform(.11, .17); pts = [(0, -1.2), (.5, -.6), (.62, 0), (.4, .6), (0, 1.15), (-.4, .6), (-.62, 0), (-.5, -.6)]
        c = bm.verts.new((0, 0, -q * .16)); vs = [bm.verts.new((a * q, b * q, 0)) for a, b in pts]
        for i in range(8): bm.faces.new((c, vs[i], vs[(i + 1) % 8]))
        o = from_bm(bm, 'dl', dry[k % 3], None, False); o.location = (x, -.5 if low else y, z); o.rotation_euler = (rnd.uniform(.9, 1.6) if low else rnd.uniform(-.45, .45), rnd.uniform(-.4, .4), rnd.uniform(0, 6)); o.modifiers.new('t', 'SOLIDIFY').thickness = .012


def forest_ground():
    green_ledge(6.9, 1.5, 77, .02); tree(-5.6, .9, 2.7, 1); tree(5.4, 1.0, 2.9, 5); fern(-4.4, .4, 1.0, 2); fern(6.2, .2, .9, 3); tiki(-3.3, .5); mushroom(3.5, .2, 1.1); mushroom(3.9, .35, .75); mushroom(-4.9, -.1, .8); stone((4.5, .4, .1), (.6, .5, .5), M['rock2'], 7)


forest_items = {
    'ground': (14.2, 5.4, .7, forest_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (green_ledge(1.8, 2.0, 34, .7), tree(1.05, .9, 1.9, 2), mushroom(-1.4, .3, .9), fern(-.95, .6, .6, 4))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (green_ledge(1.5, 1.1, 55, .6), tiki(-1.0, .55), fern(1.05, .4, .85, 6))),
    'ledge-mid': (4, 4, -.2, lambda: (green_ledge(1.15, 1.3, 21, .7), column(-.75, .8, .9), mushroom(-.35, .5, .6))),
    'ledge-small': (3, 3, -.3, lambda: green_ledge(.75, .9, 12, .6)),
    'ledge-crack': (3, 3, -.3, dry_ledge),
    'summit': (6.8, 6.8, -.4, lambda: (green_ledge(2.4, 2.2, 88, .75), flag(), tree(-1.7, .95, 2.1, 3), column(1.3, .8, 1.5), column(2.05, .85, .9), fern(1.65, .3, .6, 8), mushroom(-.9, .2, .8))),
    'fence': (2, 2, .3, thorns), 'thrower': (2.6, 2.6, .8, lambda: monkey(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: monkey(True)), 'ball': (1, 1, 0, coconut), 'beam': (1.4, 1.4, .2, spring), 'log': (1.2, 1.2, 0, log),
}


def forest_bg():
    sun('key', 4.6, '#FFE6B0', (.86, .42, -.42)); sun('fill', .8, '#A8E0FF', (-.5, .6, -.6), .5)
    SC.world = world([(0, '#E9F5C8'), (.31, '#EAF6CF'), (.40, '#D6F0D8'), (.56, '#9EDCE8'), (.85, '#49AEE0')], .95)
    # nui da voi dung dung: (x, y, cao, ban kinh)
    towers = [(24, 106, 50, 12), (41, 118, 38, 13), (-40, 112, 44, 13), (-60, 122, 34, 14), (74, 112, 36, 12), (-2, 134, 32, 10), (-22, 128, 26, 9), (58, 92, 20, 8)]
    nx, ny = 640, 420; bm = bmesh.new(); vs = []
    def height(x, y):
        p = Vector((x * .05, y * .05, 7.1)); wb = noise.noise(p * 2.4) * 3 + noise.noise(p * 7) * 1.1; h = 3.2 + 3.4 * noise.noise(p * 1.1) + max(0, (y - 70) * .05)
        for a, b, H, R in towers:
            q = (math.hypot(x - a, (y - b) * 1.1) + wb) / R
            if q < 1.5: h = max(h, H * (max(0, min(1, (1.12 - q) / .34)) ** .55) * (.86 + .14 * noise.noise(p * 5) + .10 * (1 - min(1, q)) ))
        return h
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -95 + 190 * i / (nx - 1); vs.append(bm.verts.new((x, y, height(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    m = haze_mat('#7DBE5A', '#4F9A4A', None, 0); nt = m.node_tree; N, L = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    g = N.new('ShaderNodeNewGeometry'); sn = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sn.inputs[0]); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, .5, .12); L.new(g.outputs['Position'], mp.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.1; n.inputs['Detail'].default_value = 5; L.new(mp.outputs[0], n.inputs['Vector']); rr = N.new('ShaderNodeValToRGB'); e = rr.color_ramp.elements; e[0].position, e[1].position = .38, .62; e[0].color = rgb('#7E9A6C'); e[1].color = rgb('#CFC9A8'); L.new(n.outputs['Fac'], rr.inputs['Fac'])
    st = N.new('ShaderNodeMapRange'); st.inputs['From Min'].default_value = .35; st.inputs['From Max'].default_value = .6; L.new(sn.outputs['Z'], st.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ins = [i for i in mx.inputs if i.type == 'RGBA']; L.new(rr.outputs[0], ins[0]); L.new(p.inputs['Base Color'].links[0].from_socket, ins[1]); L.new(st.outputs[0], mx.inputs[0]); L.new(next(o for o in mx.outputs if o.type == 'RGBA'), p.inputs['Base Color'])
    from_bm(bm, 'hills', m).modifiers.new('s', 'SMOOTH').iterations = 2
    # tan cay: vai khuon, dat lai nhieu lan
    rnd = random.Random(6); shapes = []
    for k, (a, b) in enumerate((('#5FB548', '#3F8F3E'), ('#86C94F', '#559F40'), ('#3F9650', '#2C7843'), ('#A6CF55', '#6FA83F'))):
        for _ in range(2):
            o = blob([((rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), rnd.uniform(-.1, .5)), (rnd.uniform(.35, .6),) * 3) for _ in range(12)], haze_mat(a, b, None, 0), .07, 3); o.location = (0, -60, -60); shapes.append(o)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); meshes = [bpy.data.meshes.new_from_object(o.evaluated_get(dg)) for o in shapes]
    for o in shapes: bpy.data.objects.remove(o)
    for _ in range(5200):
        y = 26 + 112 * rnd.random() ** .8; x = rnd.uniform(-.85, .85) * y; h = height(x, y); slope = abs(height(x + .6, y) - h) + abs(height(x, y + .6) - h)
        if slope > 1.3: continue
        o = bpy.data.objects.new('t', rnd.choice(meshes)); COL.objects.link(o); s = rnd.uniform(1.0, 1.9) * (1 if h < 14 else .75); o.location = (x, y, h + s * .25); o.scale = (s, s, s * rnd.uniform(.8, 1.25)); o.rotation_euler = (0, 0, rnd.uniform(0, 6))
    # thac nuoc tren nui giua-phai
    fall = haze_mat('#FFFFFF', '#E8F7FF', None, 0, .25); parts = []
    for dx, w in ((-1.2, .8), (0, 1.1), (1.1, .7)):
        pts = []
        for z in range(44, 6, -3):
            y = 80
            while y < 112 and height(22 + dx, y) < z: y += .5
            pts.append((22 + dx + .2 * math.sin(z), y - .5, z))
        tube(pts, [w] * len(pts), fall)
    cl = haze_mat('#FFFFFF', '#FFFFFF', None, 0, .55)
    for cx, cy, cz, s in ((-50, 130, 64, 7), (6, 130, 70, 6), (60, 130, 60, 8), (22, 88, 8, 3.2), (-30, 96, 9, 4), (4, 110, 10, 5), (60, 84, 8, 3)):
        blob([((cx + a * s * 1.7, cy, cz + s * rnd.uniform(-.05, .3) * (1 - a * a)), (s * .42, s * .3, s * .26)) for a in [rnd.uniform(-1, 1) for _ in range(26)]], cl, s * .04, 5)


deliver(forest_items, forest_bg, PICK_F)
