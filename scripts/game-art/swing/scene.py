"""Canh mau game Du vach: Ton Ngo Khong leo vach da bien luc hoang hon. blender -b --factory-startup --python scene.py -- <out> <scale%> <samples> <viec,>
viec: bg (nen), cliff (vach khong nguoi), body (Ton Ngo Khong can canh), hoac ten the trong POSES. Moi lan chay mot viec: GPU 4 GB hay loi khi gop. Dung lai ham cua ../climb/scene.py. 1 don vi = 100 px game."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); ARG = sys.argv[sys.argv.index('--') + 1:]; JOBS = ARG[3].split(',')
sys.argv = ['x', '--', ARG[0], ARG[1], ARG[2], 'none']
exec(compile(open(os.path.join(HERE, '..', 'climb', 'scene.py'), encoding='utf8').read(), 'scene.py', 'exec'))
SC.view_settings.view_transform = 'Standard'
TILT = math.radians(5)
# Mau troi do tu khung hinh video (1:45, 2:00, 3:45), tu tren xuong.
SKY = [(0, '#0B1F36'), (.28, '#F8A457'), (.36, '#B69588'), (.45, '#8190A5'), (.56, '#5D8CB2'), (.75, '#36709E'), (1, '#1F5180')]


# ---------- vat lieu that ----------
def rock_mat(name, dark, mid, light, moss=None, wet=False):
    """Da that: ke toi (pointiness), van da, reu bam mat huong len."""
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links
    p = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); g = N.new('ShaderNodeNewGeometry')
    def noise_(scale, detail=8, rough=.6):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; L.new(g.outputs['Position'], n.inputs['Vector']); return n.outputs['Fac']
    def ramp(src, stops):
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = stops[0][0], rgb(stops[0][1]); e[1].position, e[1].color = stops[-1][0], rgb(stops[-1][1])
        for q, c in stops[1:-1]: e.new(q).color = rgb(c)
        L.new(src, r.inputs['Fac']); return r.outputs['Color']
    def mix(a, b, f, mode='MIX'):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; i = [k for k in x.inputs if k.type == 'RGBA']; L.new(a, i[0]); L.new(b, i[1])
        if hasattr(f, 'links'): L.new(f, x.inputs[0])
        else: x.inputs[0].default_value = f
        return next(o for o in x.outputs if o.type == 'RGBA')
    col = ramp(noise_(1.1), [(.32, dark), (.5, mid), (.7, light)])
    col = mix(col, ramp(noise_(14, 10, .75), [(.35, '#A8A8A8'), (.62, '#FFFFFF')]), .6, 'MULTIPLY')
    col = mix(col, ramp(g.outputs['Pointiness'], [(.42, '#17181C'), (.49, '#B8B8B8'), (.56, '#FFFFFF')]), .95, 'MULTIPLY')
    if moss:
        s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], s.inputs[0]); a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = 1.5; a.inputs[2].default_value = -.72; L.new(noise_(1.7, 6), a.inputs[0])
        b = N.new('ShaderNodeMath'); L.new(a.outputs[0], b.inputs[0]); L.new(s.outputs['Z'], b.inputs[1]); r = N.new('ShaderNodeMapRange'); lo = -.15 if wet else .78; r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = lo + .22; L.new(b.outputs[0], r.inputs['Value'])
        col = mix(col, ramp(noise_(22, 6), [(.35, moss[0]), (.65, moss[1])]), r.outputs[0])
    L.new(col, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .22 if wet else .82; p.inputs['Coat Weight'].default_value = .8 if wet else 0; p.inputs['Coat Roughness'].default_value = .12
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .4; bp.inputs['Distance'].default_value = .04; L.new(noise_(9, 12, .7), bp.inputs['Height']); L.new(bp.outputs[0], p.inputs['Normal'])
    return m


def rockmass(items, m, voxel=.03, rough=.016):
    """Gop nhieu tang tron canh thanh mot khoi, khe giua cac tang van ro: (tam, kich thuoc, hat giong)."""
    bm = bmesh.new()
    for c, size, seed in items:
        rnd = random.Random(seed); vs = []; rot = Matrix.Rotation(rnd.uniform(-.22, .22), 4, 'Y') @ Matrix.Rotation(rnd.uniform(-.3, .3), 4, 'Z')
        for _ in range(26):
            v = Vector([rnd.gauss(0, 1) for _ in range(3)]).normalized(); v /= (abs(v.x) ** 3.4 + abs(v.y) ** 3.4 + abs(v.z) ** 3.4) ** (1 / 3.4); v *= rnd.uniform(.93, 1.03)
            vs.append(bm.verts.new(Vector(c) + rot @ Vector((v.x * size[0] / 2, v.y * size[1] / 2, v.z * size[2] / 2))))
        h = bmesh.ops.convex_hull(bm, input=vs); bmesh.ops.delete(bm, geom=[g for g in set(h['geom_interior'] + h['geom_unused']) if isinstance(g, bmesh.types.BMVert)], context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm, 'rock', m)
    d = o.modifiers.new('r', 'REMESH'); d.mode = 'VOXEL'; d.voxel_size = voxel; d.use_smooth_shade = True
    q = o.modifiers.new('s', 'SMOOTH'); q.iterations = 2; q.factor = .5
    for k, (scale, st) in enumerate(((.5, rough * 2.4), (.12, rough))):
        t = bpy.data.textures.new('t%d' % k, 'CLOUDS'); t.noise_scale = scale; t.noise_depth = 5
        q = o.modifiers.new('d%d' % k, 'DISPLACE'); q.texture = t; q.texture_coords = 'GLOBAL'; q.strength = st
    return o


def mass(c, rad, seed, size=.8, core=1.7):
    """Mot khoi da noi: cac tang xep kin nua mat truoc cua elip, loi dac ben trong."""
    rnd = random.Random(seed); out = [(c, (rad[0] * core, rad[1] * 1.5, rad[2] * core), seed)]; z = -1.0
    while z <= 1.0:
        w = math.sqrt(max(0, 1 - z * z)); n = max(1, round(w * math.pi * rad[0] / (size * .95)))
        for i in range(n):
            a = math.pi * (i + .5 + rnd.uniform(-.25, .25)) / n; h = size * rnd.uniform(1.2, 1.7)
            k = rnd.choice((.72, .9, 1.05, 1.3)); out.append(((c[0] - rad[0] * w * math.cos(a), c[1] - rad[1] * w * math.sin(a) * .8, c[2] + rad[2] * z + rnd.uniform(-.12, .12)), (size * 1.2 * k ** .6, size * 1.15 * k ** .5, h * k), rnd.random()))
        z += size * 1.05 / rad[2]
    return out


# ---------- Ton Ngo Khong ----------
def two_bone(a, b, l1, l2, pole):
    """Diem khuyu / goi khi biet hai dau va do dai hai doan xuong."""
    a, b = Vector(a), Vector(b); d = b - a; n = min(d.length, (l1 + l2) * .999); u = d.normalized(); x = (l1 * l1 - l2 * l2 + n * n) / (2 * n)
    p = Vector(pole) - u * u.dot(Vector(pole)); return a + u * x + p.normalized() * math.sqrt(max(0, l1 * l1 - x * x)), a + u * n


from mathutils import Euler
exec(compile(open(os.path.join(HERE, 'wukong.py'), encoding='utf8').read(), 'wukong.py', 'exec'))


# ---------- canh ----------
def sea_backdrop():
    coll('bg'); sea = mat('sea', '#0E2A44', .16, bump=.5, bscale=.55); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=900); o = from_bm(bm, 'sea', sea); o.location = (0, 880, 0)
    def ridge(y, h, col, seed, haze):
        m = bpy.data.materials.new('rg'); m.use_nodes = True; p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = rgb('#1B2638'); p.inputs['Roughness'].default_value = 1; p.inputs['Emission Color'].default_value = rgb(col); p.inputs['Emission Strength'].default_value = haze
        bm = bmesh.new(); n = 260; w = y * .75; a = []
        for j in range(9):
            a.append([bm.verts.new((-w + 2 * w * i / n, y - j * h * .12, max(-1, h * (.25 + .9 * max(0, noise.fractal(Vector((i * .035 + seed, seed, 0)), .9, 2.1, 7) + .25)) * (1 - j / 8) + h * .09 * noise.noise(Vector((i * .22, j * .6, seed)))))) for i in range(n + 1)])
        for r0, r1 in zip(a, a[1:]):
            for i in range(n): bm.faces.new((r0[i], r0[i + 1], r1[i + 1], r1[i]))
        from_bm(bm, 'ridge', m)
    ridge(520, 56, '#2F4F74', 3.1, .55); ridge(380, 34, '#1B3A5B', 7.7, .5); ridge(260, 15, '#0B1F36', 12.3, .7)
    sun('key', .5, '#FFB27A', (-.8, -.5, -.22)); SC.world = world(SKY, 1); SC.camera = camera(False, (0, 0, 14), (0, 100, 37), 34); shoot('bg', True)


H = dict(a=(3.75, 5.0), b=(5.0, 5.2))


def cliff():
    grey = rock_mat('grey', '#74736F', '#969490', '#BBB6AB', ('#4E5F2C', '#7C8F45')); slick = rock_mat('slick', '#2F3920', '#465030', '#636D42', ('#3A4725', '#556335'), True); dark = mat('dark', '#0D1826', .95)
    G = mass((4.35, 1.25, 4.2), (1.35, 1.0, 1.75), 3) + mass((1.3, 1.3, 6.6), (2.0, 1.1, 1.5), 5) + mass((10.9, 1.3, 2.6), (1.75, 1.1, 2.3), 8) + mass((7.9, 1.2, 7.1), (1.0, .9, .85), 13, .62) + mass((8.3, 1.2, .2), (1.0, .9, .9), 17, .65)
    for i, (x, z, w) in enumerate([(3.75, 4.95, .7), (5.0, 5.12, .75), (9.75, 4.2, .7)]): G.append(((x, .42, z - .2), (w, .75, .46), 900 + i))
    rockmass(G, grey); rockmass(mass((.9, 1.3, 2.4), (1.75, 1.1, 2.2), 11, .85) + mass((11.9, 1.4, 6.4), (1.7, 1.1, 1.4), 12, .85), slick)
    back = []
    for i, (x, z, rx, rz) in enumerate([(2.6, 5.4, 2.6, 3.4), (12.6, 4.6, 1.9, 3.8), (5.6, 8.6, 3, 1.6)]): back += mass((x, 5, z), (rx, 1, rz), 40 + i, 1.5)
    rockmass(back, dark, .07)
    bark = mat('bark', '#6A4A32', .9, bump=1, bscale=9, col2='#3A281B', cscale=5); rope = mat('rope', '#A98B5E', .95, bump=.8, bscale=38, col2='#7C6440', cscale=12); iron = mat('iron', '#5A3A2A', .75, .6, bump=.6, bscale=18, col2='#2B2320', cscale=6)
    def branch(pts, r):
        tube(pts, r, bark)
    branch([(7.9, .5, 6.75), (7.3, .25, 6.3), (6.6, .15, 6.2), (6.0, .1, 5.85), (5.75, .1, 5.5)], [.13, .1, .075, .045, .012]); branch([(6.7, .15, 6.2), (6.3, .2, 6.5), (5.95, .25, 6.55), (5.7, .25, 6.8)], [.055, .04, .025, .006]); branch([(7.2, .2, 6.28), (7.0, .1, 5.95), (7.1, .05, 5.6)], [.05, .03, .006]); branch([(6.2, .12, 5.95), (6.35, .1, 5.65), (6.3, .05, 5.4)], [.035, .02, .005])
    # xich neo va mo neo gi sat: dau vet xac tau, do rieng cua map nay
    for i in range(22):
        z = 7.6 - i * .2; ring = [(.075 * math.cos(q), 0, .13 * math.sin(q)) for q in [k * math.tau / 10 for k in range(10)]]; a = (i % 2) * math.pi / 2 + .35; x = 10.75 + .04 * math.sin(i)
        tube([(x + c[0] * math.cos(a), -.3 + c[0] * math.sin(a), z + c[2]) for c in ring], .028, iron, cyclic=True)
    tube([(10.75, -.35, 3.3), (10.75, -.35, 1.9)], .08, iron); tube([(10.1, -.35, 2.35), (10.2, -.35, 1.95), (10.75, -.35, 1.75), (11.3, -.35, 1.95), (11.4, -.35, 2.35)], [.02, .075, .1, .075, .02], iron); tube([(10.35, -.35, 3.05), (11.15, -.35, 3.05)], .05, iron)
    leaf = mat('leaf', '#343879', .6, col2='#1D2149', cscale=5); rndl = random.Random(4)
    def bush(x, z, n, s, y=.35):
        bm = bmesh.new()
        for _ in range(n):
            d = Vector((rndl.gauss(0, 1), rndl.gauss(-.5, .6), rndl.gauss(.35, .8))).normalized() * rndl.choice((.6, 1, 1.35)); c = Vector((x, y, z)) + d * s * rndl.uniform(.1, 1); e = (d + Vector([rndl.uniform(-.5, .5) for _ in range(3)])).normalized(); w = e.cross(Vector((.3, 1, .2))).normalized() * s * .1; l = e * s * rndl.uniform(.35, .6)
            bm.faces.new([bm.verts.new(q) for q in (c, c + l * .5 + w, c + l, c + l * .5 - w)])
        from_bm(bm, 'bush', leaf)
    for x, z, n, s in ((2.35, 5.55, 420, .42), (.5, 3.9, 420, .42), (5.35, 3.5, 380, .36), (9.9, 4.65, 420, .4), (11.9, 4.9, 420, .42), (8.5, 6.6, 300, .32), (1.9, 1.2, 420, .4), (8.6, .9, 340, .34)): bush(x, z, n, s, .1)


def stage(cx=6.4, cz=3.6, width=12.8):
    sun('key', 6.0, '#FFF1DE', (.78, .62, -.70), .05); sun('rim', 1.6, '#FFB27A', (-.9, -.1, .12), .1); sun('cool', .5, '#8FB7E6', (-.5, .7, -.3), .8)
    SC.world = world(SKY, .95); SC.camera = camera(True, (cx, -30 * math.cos(TILT), cz + 30 * math.sin(TILT)), (cx, 0, cz), scale=width)


h_ = lambda k, dz=-.22: (H[k][0], -.08, H[k][1] + dz)  # co tay thap hon cho nam
POSES = {
    'main': lambda: wukong((4.1, -.5, 2.75), -6, (h_('a'), (5.1, -.45, 4.05)), ((3.75, -.25, 2.0), (4.5, -.35, 2.02)), look=(98, 4), grip=(True, False)),
    'hang': lambda: wukong((4.4, -.5, 2.95), 0, (h_('a'), h_('b')), ((3.95, -.25, 2.25), (4.85, -.25, 2.3)), look=(0, 25)),
    'swing': lambda: wukong((7.35, -.3, 3.95), -30, ((6.45, -.05, 5.98), (8.2, -.25, 4.9)), ((7.65, -.4, 3.2), (8.15, -.3, 3.4)), look=(98, 2), grip=(True, False)),
    'jump': lambda: wukong((7.1, -.4, 2.7), 24, ((7.75, -.35, 4.85), (8.65, -.3, 4.35)), ((6.35, -.55, 2.25), (6.75, -.3, 1.95)), look=(95, 6), grip=(False, False)),
    'fall': lambda: wukong((7.3, -.4, 3.8), -58, ((5.35, -.5, 4.15), (6.25, -.45, 5.35)), ((8.1, -.6, 3.45), (8.05, -.4, 4.25)), look=(-98, 4), grip=(False, False)),
}
if 'bg' in JOBS: sea_backdrop()
if 'cliff' in JOBS: coll('stage'); stage(); cliff(); shoot('cliff', True)
for n in JOBS:
    if n in POSES: coll('stage'); stage(); cliff(); coll(n); POSES[n](); shoot(n, True)
if 'body' in JOBS: coll('body'); stage(4.4, 3.3, 6.6); POSES['main'](); shoot('body', True)
