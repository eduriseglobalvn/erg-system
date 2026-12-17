"""Ca vach da cua game Du vach, theo map.json, cat thanh tam chong len nhau theo chieu cao. Moi lan chay mot viec, vi GPU 4 GB hay loi khi gop:
blender -b --factory-startup --python world.py -- <out> <scale%> <samples> <tile0..|mask0..> <file nguoi .blend>
   hoac: ... -- <out> <scale%> <samples> chunk <ten doan> <tile|mask>   (doan trong chunks/)
tile: hinh that. mask: trang = bam duoc, do = da tron. Moi khoi da dung rieng theo toa do the gioi, nen cac tam khop nhau."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); exec(compile(open(os.path.join(HERE, 'scene.py'), encoding='utf8').read(), 'scene.py', 'exec'))
job = JOBS[0]; CHUNK = job == 'chunk'; C = math.cos(TILT)
if CHUNK:  # mot doan 24x16 cua vach vo han, z tinh tu chan doan, camera thang (khong nghieng) de z*100 = px
    NAME = ARG[4]; MASK = ARG[5] == 'mask'; MAP = json.load(open(os.path.join(HERE, 'chunks', NAME + '.json')))
    SEAM = [(x, z) for z in ((15.52,) if NAME == 'base' else (.48, 15.52)) for x in (5, 12, 19)]  # cho bam noi giua 2 doan, doan nao cung co
    MAP['rocks'] = MAP['rocks'] + [{'x': x, 'z': z, 'rx': .35, 'rz': .35} for x, z in SEAM]
    lo, hi = -1e9, 1e9
else:
    MAP = json.load(open(os.path.join(HERE, 'map.json'))); MASK = job.startswith('mask'); K = int(job[4:])
    TW, TH = MAP['width'], MAP['width'] * 9 / 16; CZ = (TH * (K + .5) - 1.5) / C  # tam 0 bat dau 1.5 duoi mat nuoc; chia C vi may quay nghieng
    # bong do tu khoi o phia tren, nen lay du 7 don vi ben tren
    lo, hi = CZ - TH / 2 / C - 1.2, CZ + TH / 2 / C + 7
near = lambda a, b: a < hi and b > lo


def flat(name, col):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = col; o = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], o.inputs[0]); return m


coll('stage')
if CHUNK: stage(12, 8, 24); SC.camera = camera(True, (12, -30, 8), (12, 0, 8), scale=24); r.resolution_x, r.resolution_y = 2400, 1600
else: stage(TW / 2, CZ, TW)
if MASK:
    grey = bark = iron = wood = flat('g', (1, 1, 1, 1)); slick = flat('s', (1, 0, 0, 1)); dark = leaf = None; r.filter_size = .01; SC.cycles.use_denoising = False
else:
    grey = rock_mat('grey', '#74736F', '#969490', '#BBB6AB', ('#4E5F2C', '#7C8F45')); slick = rock_mat('slick', '#2F3920', '#465030', '#636D42', ('#3A4725', '#556335'), True); dark = mat('dark', '#0D1826', .95); leaf = mat('leaf', '#343879', .6, col2='#1D2149', cscale=5)
    bark = mat('bark', '#6A4A32', .9, bump=1, bscale=9, col2='#3A281B', cscale=5); iron = mat('iron', '#5A3A2A', .75, .6, bump=.6, bscale=18, col2='#2B2320', cscale=6); wood = mat('wood', '#7A634A', .92, bump=1, bscale=14, col2='#453626', cscale=7)
for kind, m, size, base in (('rocks', grey, .95, 100), ('slick', slick, 1.0, 300)):
    for i, q in enumerate(MAP[kind]):
        if not near(q['z'] - q['rz'] - .8, q['z'] + q['rz'] + .8): continue
        f = min(1, max(q['rx'], q['rz']) / 1.4) if CHUNK else 1  # da nho thi tang nho theo, khong phinh to hon ban kinh
        G = mass((q['x'], 1.25, q['z']), (q['rx'], 1.05, q['rz']), base + i, size * max(f, .45), 1.35); rs = random.Random(base * 7 + i)
        for _ in range(5):  # vai tang lon chen ngang cho do deu
            t = rs.uniform(0, math.tau); k = rs.uniform(.35, .85); w = rs.uniform(1.15, 1.75) * f; G.append(((q['x'] + q['rx'] * k * math.cos(t), rs.uniform(.45, .7), q['z'] + q['rz'] * k * math.sin(t)), (w, 1.1, w * rs.uniform(.8, 1.3)), rs.random()))
        rockmass(G, m)
if dark:
    for i, q in enumerate(MAP['dark']):
        if near(q['z'] - q['rz'] - 2, q['z'] + q['rz'] + 2): rockmass(mass((q['x'], 5, q['z']), (q['rx'], 1, q['rz']), 500 + i, 1.5), dark, .07)
for i, p in enumerate(MAP['branches']):
    if not near(min(q[1] for q in p) - 1, max(q[1] for q in p) + 1): continue
    P = [(x, -.05 + .1 * (k == 0), z) for k, (x, z) in enumerate(p)]; tube(P, [.14, .11, .085, .06, .02], bark); rnd = random.Random(60 + i)
    for k in (1, 2, 3):
        a = Vector(P[k]); d = (Vector(P[k + 1]) - a).normalized(); u = Vector((-d.z, 0, d.x)) * rnd.choice((-1, 1)); tube([a, a + (d + u) * .3, a + d * .75 + u * .42, a + d * .95 + u * .8], [.05, .035, .02, .005], bark)
for c in MAP['chains']:
    if not near(c['to'] - 2, c['from']): continue
    for i in range(int((c['from'] - c['to']) / .2)):
        z = c['from'] - i * .2; a = (i % 2) * math.pi / 2 + .35; x = c['x'] + .04 * math.sin(i); ring = [(.075 * math.cos(q), 0, .13 * math.sin(q)) for q in [k * math.tau / 10 for k in range(10)]]
        tube([(x + q[0] * math.cos(a), -.3 + q[0] * math.sin(a), z + q[2]) for q in ring], .03, iron, cyclic=True)
    if c['anchor']:
        x, z = c['x'], c['to']; tube([(x, -.35, z + .1), (x, -.35, z - 1.3)], .08, iron); tube([(x - .65, -.35, z - .85), (x - .55, -.35, z - 1.25), (x, -.35, z - 1.45), (x + .55, -.35, z - 1.25), (x + .65, -.35, z - .85)], [.02, .075, .1, .075, .02], iron); tube([(x - .4, -.35, z - .15), (x + .4, -.35, z - .15)], .05, iron)
for p in MAP['masts']:  # cot buom gay gac ngang vach, co vong day
    if not near(min(q[1] for q in p) - 1, max(q[1] for q in p) + 1): continue
    a, b = [Vector((x, -.12, z)) for x, z in p]; tube([a, a.lerp(b, .35) + Vector((0, 0, .03)), a.lerp(b, .7), b], [.17, .18, .16, .13], wood); lash = wood if MASK else mat('lash', '#A98B5E', .95, bump=.8, bscale=38, col2='#7C6440', cscale=12)
    for k in (.12, .5, .83):
        c = a.lerp(b, k); d = (b - a).normalized(); u = d.cross(Vector((0, 1, 0)))
        for j in range(4): tube([c + d * j * .055 + (u * math.cos(t) + Vector((0, 1, 0)) * math.sin(t)) * .195 for t in [w * math.tau / 10 for w in range(10)]], .024, lash, cyclic=True)
if leaf:
    rb = random.Random(4)
    for i, q in enumerate(MAP['rocks'] + MAP['slick']):
        for s in (-1, 1):
            x, z, k = q['x'] + s * q['rx'] * rb.uniform(.75, 1.0), q['z'] + q['rz'] * rb.uniform(-.8, .5), rb.uniform(.3, .42); keep = rb.random() < .62; seed = rb.random()
            if not keep or not near(z - 1, z + 1): continue
            rndl = random.Random(seed); bm = bmesh.new()
            for _ in range(380):
                d = Vector((rndl.gauss(0, 1), rndl.gauss(-.5, .6), rndl.gauss(.35, .8))).normalized() * rndl.choice((.6, 1, 1.35)); c = Vector((x, .1, z)) + d * k * rndl.uniform(.1, 1); e = (d + Vector([rndl.uniform(-.5, .5) for _ in range(3)])).normalized(); w = e.cross(Vector((.3, 1, .2))).normalized() * k * .1; l = e * k * rndl.uniform(.35, .6)
                bm.faces.new([bm.verts.new(v) for v in (c, c + l * .5 + w, c + l, c + l * .5 - w)])
            from_bm(bm, 'bush', leaf)
x, z = MAP['rests'][-1]  # co tren dinh, vach vo han thi khong co
if not CHUNK and near(z, z + 4):
    tube([(x + 1.2, .3, z + .6), (x + 1.2, .3, z + 3.4)], .05, wood)
    if not MASK:
        bm = bmesh.new(); n = 14; rows = [[bm.verts.new((x + 1.24 + 1.25 * i / n, .3 + .12 * math.sin(i * .75), z + 3.35 - h * .75 - .05 * math.sin(i * .6))) for i in range(n + 1)] for h in (0, .5, 1)]
        for a, b in zip(rows, rows[1:]):
            for i in range(n): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        from_bm(bm, 'flag', mat('flag', '#C8452F', .9, col2='#A5331F', cscale=2))
shoot(f"{NAME}-{'mask' if MASK else 'tile'}" if CHUNK else job, True)
