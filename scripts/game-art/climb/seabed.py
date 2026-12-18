"""Hinh map day bien. blender -b --factory-startup --python seabed.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Cot 'beam' la ong khoi nuoc nong phun bong bong; 'saw' la con sua troi."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_B, PICK_B = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_B, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#C9786E', .8, bump=.9, bscale=7, col2='#9E5A5A', cscale=1.8), rock2=mat('rock2', '#E59A7E', .8, bump=.9, bscale=7, col2='#B86E62', cscale=1.8),
         snow=mat('sand', '#F4E2B8', .9, bump=.3, bscale=40, col2='#E2C894', cscale=2), flame=mat('glow', '#9FFFF0', .4, emit=2.4), rope=mat('kelp', '#5E9E3A', .7, col2='#3F7A2A', cscale=4))
flagm = mat('flag', '#FFB21F', .75, bump=.2, bscale=40, col2='#F08A1A', cscale=2, sheen=.5)
coral = [mat('coral%d' % i, c, .55, sss=.3, bump=.3, bscale=30) for i, c in enumerate(('#FF6F7D', '#FF9F43', '#B06BE8', '#FFD23F'))]
kelp = M['rope']; bubble = mat('bubble', '#E6FBFF', .05, coat=1, emit=.25); jelly = mat('jelly', '#FF9FD8', .2, sss=.6, coat=.8, emit=.35); jelly2 = mat('jelly2', '#FFD1EE', .3, sss=.5, emit=.2)
octo = mat('octo', '#9A5BE0', .35, coat=.6, col2='#7A3FC9', cscale=3); sucker = mat('sucker', '#FFC9E8', .4); eyew = mat('eyew', '#FFFFFF', .3, coat=.6); pupil = mat('pupil', '#1C1C2A', .3, coat=.8)
urchin = mat('urchin', '#2E2A5A', .4, coat=.4); spine = mat('spine', '#5A4FB0', .35, coat=.5); ink = mat('ink', '#2A1F4A', .2, coat=1); pearl = mat('pearl', '#FFF7F0', .15, coat=1, sheen=.5)
sponge = mat('sponge', '#FFC93A', .9, bump=1.2, bscale=26, col2='#F0A020', cscale=4); shellm = mat('shell', '#FFE1D0', .4, coat=.5, col2='#FFB7A0', cscale=5)
chim = mat('chim', '#5A6478', .8, bump=.8, bscale=10, col2='#3E4658', cscale=2)


def branch_coral(x, y, h, m, seed=1):
    rnd = random.Random(seed)
    def arm(p, d, l, r, k):
        q = (p[0] + d[0] * l, p[1], p[2] + d[1] * l); tube([p, ((p[0] + q[0]) / 2 + rnd.uniform(-.03, .03), p[1], (p[2] + q[2]) / 2), q], [r, r * .85, r * .7], m); ball(q, r * .75, m)
        if k: [arm(q, (d[0] + s * .45, d[1]), l * .72, r * .75, k - 1) for s in (-1, 1)]
    arm((x, y, -.05), (0, 1), h * .45, h * .07, 2)


def fan_coral(x, y, h, m):
    bm = bmesh.new(); rows = [[bm.verts.new((x + (u - .5) * h * (.3 + .7 * k / 6), y + .03 * math.sin(u * 7), h * k / 6 * (1 - .15 * (2 * u - 1) ** 2))) for u in [i / 8 for i in range(9)]] for k in range(7)]
    for a, b in zip(rows, rows[1:]):
        for i in range(8): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    from_bm(bm, 'fan', m).modifiers.new('t', 'SOLIDIFY').thickness = .03


def kelp_strand(x, y, h, seed=1):
    rnd = random.Random(seed); pts = [(x + .12 * math.sin(k * 1.3 + seed), y, h * k / 6) for k in range(7)]
    tube(pts, [.05, .05, .045, .04, .035, .03, .006], kelp)
    for k in range(1, 6): p = pts[k]; s = 1 if k % 2 else -1; ball((p[0] + s * .12, p[1], p[2] + .05), (.14, .02, .06), kelp, rot=(0, -s * .5, 0))


def shell(x, y, s=1, m=None):
    o = lathe([(.02, 0), (.14 * s, 0), (.02, .1 * s)], m or shellm, None, 12); o.location = (x, y, -.02); o.scale = (1, .8, 1)


def reef_ledge(x0, x1, seed, depth, taper):
    ledge(x0, x1, 0, depth, M, seed, taper)
    rnd = random.Random(seed)
    for _ in range(max(1, int((x1 - x0) * 1.4))): x = rnd.uniform(x0 + .2, x1 - .2); shell(x, rnd.uniform(-.25, .3), rnd.uniform(.7, 1.1), [shellm, coral[3]][rnd.randrange(2)])


def chimney():  # ong khoi nuoc nong duoi day bien: bong bong phun len tu day
    lathe([(.02, -.05), (.36, -.05), (.3, .1), (.22, .3), (.2, .5), (.24, .56), (.15, .58), (.02, .54)], chim, None, 24)
    for z, q in ((.12, .3), (.32, .22)): tube([(q * math.cos(t * math.tau / 14), q * math.sin(t * math.tau / 14), z) for t in range(14)], .03, coral[1], cyclic=True)
    ball((0, 0, .56), (.14, .14, .03), M['flame'])
    for x, z, q in ((-.03, .68, .06), (.05, .8, .045), (-.02, .92, .035)): ball((x, -.03, z), q, bubble)
    blob([((x, -.1, 0), (.18, .22, .06)) for x in (-.32, 0, .32)], M['snow'], .02, 4)


def jellyfish():  # tam o goc toa do, vua vong va cham
    lathe([(.02, .32), (.2, .3), (.34, .18), (.38, .04), (.34, .0), (.2, .06), (.02, .06)], jelly, None, 32)
    for k in range(8): a = k * math.tau / 8; ball((.3 * math.cos(a), .3 * math.sin(a), .03), .05, jelly2)
    for k in range(7): a = k * math.tau / 7; r0 = .18; tube([(r0 * math.cos(a), r0 * math.sin(a), .04), (r0 * math.cos(a) + .04 * math.sin(k), r0 * math.sin(a), -.16), (r0 * math.cos(a) - .04, r0 * math.sin(a), -.34)], [.03, .022, .006], jelly2)
    for s in (-1, 1): ball((s * .1, -.3, .2), .04, pupil)


def urchins():  # nhim bien gai tim tren de da
    blob([((x, 0, 0), (.24, .3, .08)) for x in (-.4, 0, .4)], M['rock2'], .02, 5)
    rnd = random.Random(7)
    for x, q in ((-.36, .17), (0, .22), (.36, .16)):
        ball((x, 0, q), q, urchin)
        for _ in range(26):
            d = Vector([rnd.gauss(0, 1) for _ in range(3)]).normalized(); d.z = abs(d.z) + .1; d.normalize(); b = Vector((x, 0, q)) + d * q * .9
            tube([tuple(b), tuple(b + d * q * 1.3)], [.016, .002], spine)


def octopus(armed):
    R = empty(); R.rotation_euler = (0, 0, math.radians(40))
    blob([((x, 0, .02), (.36, .4, .08)) for x in (-.3, .3)], M['rock2'], .03, 5)
    ball((0, .1, .82), (.42, .4, .48), octo, R); ball((0, -.1, .5), (.34, .3, .24), octo, R)
    for k in range(6):
        a = math.radians(-150 + k * 60) if k < 3 else math.radians(-30 + (k - 3) * 60 + 180)
        d = (math.cos(a), math.sin(a)); p = [(d[0] * .24, d[1] * .2, .38), (d[0] * .55, d[1] * .45, .12), (d[0] * .8, d[1] * .55, .06), (d[0] * .88, d[1] * .48, .2)]
        tube(p, [.1, .08, .05, .02], octo, R)
        for q in p[1:3]: ball((q[0], q[1] - .03, q[2] - .02), .025, sucker, R)
    for s in (-1, 1): ball((s * .16, -.26, .78), .12, eyew, R); ball((s * .17, -.36, .78), .06, pupil, R)
    if armed:
        tube([(-.3, -.1, .5), (-.6, -.05, .9), (-.62, -.05, 1.3)], [.09, .06, .04], octo, R); ball((-.62, -.08, 1.38), .14, ink, R)
        ball((0, -.36, .58), (.09, .06, .07), ink, R)
    else: tube([(-.08, -.38, .6), (0, -.4, .58), (.08, -.38, .6)], .018, pupil, R)


def ink_blob():
    ball((0, 0, 0), .15, ink); ball((-.05, -.1, .05), .04, pearl)
    for a in (2.5, 3.1, 3.7): tube([(.08 * math.cos(a), 0, .08 * math.sin(a)), (.2 * math.cos(a), 0, .2 * math.sin(a)), (.3 * math.cos(a), 0, .3 * math.sin(a) + .03)], [.07, .04, .004], ink)


def sponge_ledge():  # bot bien nay: cham vao la bat cao
    ledge(-.75, .75, 0, .9, M, 12, .6)
    blob([((x, .05, .0), (.26, .38, .14)) for x in (-.5, -.17, .17, .5)], sponge, .03, 8)
    for x in (-.45, -.15, .2, .48): ball((x, -.28, .06), (.05, .03, .04), mat('pore', '#C07810', .8))


def lamp_anemone(x, y):  # hai quy phat sang thay cho bep lua
    lathe([(.02, 0), (.16, 0), (.12, .3), (.18, .38), (.02, .36)], coral[0]).location = (x, y, -.03)
    for k in range(9): a = k * math.tau / 9; tube([(x + .12 * math.cos(a), y + .12 * math.sin(a), .36), (x + .2 * math.cos(a), y + .2 * math.sin(a), .55), (x + .25 * math.cos(a), y + .25 * math.sin(a), .7)], [.03, .025, .01], coral[2]); ball((x + .25 * math.cos(a), y + .25 * math.sin(a), .7), .035, M['flame'])
    l = bpy.data.lights.new('lg', 'POINT'); l.energy = 22; l.color = (.6, 1, .95); l.shadow_soft_size = .15; put(bpy.data.objects.new('lg', l)).location = (x, y - .5, 1.0)


def seabed_crack():
    rnd = random.Random(5); x = -.78
    while x < .7:
        w = min(rnd.uniform(.28, .42), .8 - x); stone((x + w / 2, .1, -.15 - rnd.uniform(0, .05)), (w * 1.02, .95, .32), M['rock2'], rnd.random()); x += w + .015
    for a, b, c in ((-.5, -.36, .2), (-.05, -.4, .24), (.4, -.37, .2)): stone((a, .1, b), (c * 1.3, .5, c), M['rock'], rnd.random())
    for x in (-.4, .35): ball((x, -.3, .08), .04, bubble)


def seabed_ground():
    reef_ledge(-6.9, 6.9, 77, 1.5, .02)
    branch_coral(-5.6, .8, 1.6, coral[0], 1); fan_coral(-4.4, .95, 1.4, coral[2]); kelp_strand(-3.4, .9, 2.4, 2); kelp_strand(-3.0, 1.0, 1.8, 3)
    branch_coral(4.6, .8, 1.3, coral[1], 4); fan_coral(5.7, .9, 1.7, coral[0]); kelp_strand(6.4, .8, 2.2, 5); lamp_anemone(2.6, .5)
    stone((3.6, .9, .3), (.9, .7, .7), M['rock'], 6); pot(1.2, .4, .9)


seabed_items = {
    'ground': (14.2, 5, .6, seabed_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (reef_ledge(-1.8, 1.8, 34, 2.0, .7), fan_coral(1.0, .85, 1.3, coral[2]), branch_coral(1.6, .7, .9, coral[1], 2), kelp_strand(-1.3, .8, 1.4, 4))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (reef_ledge(-1.5, 1.5, 55, 1.1, .6), lamp_anemone(-.95, .55), branch_coral(1.05, .8, .9, coral[0], 5))),
    'ledge-mid': (4, 4, -.2, lambda: (reef_ledge(-1.15, 1.15, 21, 1.3, .7), kelp_strand(-.75, .8, 1.3, 6), fan_coral(.6, .85, .7, coral[3]))),
    'ledge-small': (3, 3, -.3, lambda: reef_ledge(-.75, .75, 12, .9, .6)),
    'ledge-crack': (3, 3, -.3, seabed_crack), 'ledge-bounce': (3, 3, -.3, sponge_ledge),
    'summit': (6.8, 6.8, -.4, lambda: (reef_ledge(-2.4, 2.4, 88, 2.2, .75), flag(), fan_coral(-1.7, .9, 1.7, coral[0]), branch_coral(-1.0, .85, 1.2, coral[2], 7), kelp_strand(1.5, .85, 2.0, 8), kelp_strand(2.0, .9, 1.4, 9), branch_coral(1.0, .6, .8, coral[3], 3))),
    'fence': (2, 2, .3, urchins), 'saw': (1.2, 1.2, 0, jellyfish), 'beam': (1.4, 1.4, .2, chimney), 'thrower': (2.6, 2.6, .8, lambda: octopus(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: octopus(True)), 'ball': (1, 1, 0, ink_blob),
}


def sea_mat(a, b, mix=0):
    """Cang xa cang chim vao nuoc xanh."""
    m = haze_mat(a, b, None, 0, mix); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#7FE0F0'); e[1].color = rgb('#2A6FC0'); return m


def seabed_bg():
    sun('key', 3.2, '#CFFAFF', (.3, .4, -.86), .3); sun('fill', 1.0, '#7FB8FF', (-.5, .6, -.4), .5)
    SC.world = world([(0, '#2A6FC0'), (.3, '#3F8FD8'), (.42, '#5FC0E8'), (.6, '#8FE0F2'), (.9, '#CFF8FF')], 1.0)
    rnd = random.Random(51)
    # day bien: cat phang gon song, cac khoi ran san ho tron dang tru (x, y, cao, ban kinh)
    reefs = [(-14, 118, 46, 16), (30, 110, 36, 13), (-50, 108, 34, 14), (66, 122, 42, 15), (-80, 126, 32, 13), (8, 134, 30, 12), (-34, 132, 26, 11)]
    nx, ny = 600, 400; bm = bmesh.new(); vs = []
    def height(x, y):
        p = Vector((x * .05, y * .05, 5.1)); wb = noise.noise(p * 2.2) * 3 + noise.noise(p * 6) * 1.2; h = 1.6 + .6 * math.sin(x * .3 + y * .1) * noise.noise(p * .7) + 2 * noise.noise(p * 1.1) + max(0, (y - 80) * .04)
        for a, b, H, R in reefs:
            q = (math.hypot(x - a, (y - b) * 1.1) + wb) / R
            if q < 1.5: h = max(h, H * (max(0, min(1, (1.1 - q) / .35)) ** .7) * (.85 + .15 * noise.noise(p * 4)))
        return h
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -95 + 190 * i / (nx - 1); vs.append(bm.verts.new((x, y, height(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    # cat o cho phang, vach ran san ho tim hong o cho doc (theo phap tuyen)
    m = sea_mat('#F0DDB0', '#D8BE88'); nt = m.node_tree; N, L = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    g = N.new('ShaderNodeNewGeometry'); sn = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sn.inputs[0]); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, .5, .3); L.new(g.outputs['Position'], mp.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 5; L.new(mp.outputs[0], n.inputs['Vector']); rr = N.new('ShaderNodeValToRGB'); e = rr.color_ramp.elements; e[0].position, e[1].position = .4, .62; e[0].color = rgb('#8A6FA8'); e[1].color = rgb('#D98A9A'); L.new(n.outputs['Fac'], rr.inputs['Fac'])
    st = N.new('ShaderNodeMapRange'); st.inputs['From Min'].default_value = .45; st.inputs['From Max'].default_value = .7; L.new(sn.outputs['Z'], st.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ins = [i for i in mx.inputs if i.type == 'RGBA']; L.new(rr.outputs[0], ins[0]); L.new(p.inputs['Base Color'].links[0].from_socket, ins[1]); L.new(st.outputs[0], mx.inputs[0]); L.new(next(o for o in mx.outputs if o.type == 'RGBA'), p.inputs['Base Color'])
    from_bm(bm, 'seafloor', m).modifiers.new('s', 'SMOOTH').iterations = 2
    # san ho: vai khuon (cum tron, cum cao, nhanh), dat lai nhieu lan len cho khong qua doc va len dinh ran
    shapes = []
    for a, b in (('#FF7F8A', '#E05F6F'), ('#B07FE8', '#8F5FC9'), ('#FFB04F', '#F0902F'), ('#FFD86A', '#E8B040'), ('#6FD8C0', '#4AB8A0')):
        mm = sea_mat(a, b)
        o = blob([((rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), rnd.uniform(0, .4)), (rnd.uniform(.3, .55),) * 3) for _ in range(10)], mm, .07, 3); o.location = (0, -60, -60); shapes.append(o)
        o = blob([((rnd.uniform(-.15, .15), rnd.uniform(-.15, .15), z * .3), (.18, .18, .25)) for z in range(6) for _ in range(2)], mm, .06, 3); o.location = (0, -60, -60); shapes.append(o)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); meshes = [bpy.data.meshes.new_from_object(o.evaluated_get(dg)) for o in shapes]
    for o in shapes: bpy.data.objects.remove(o)
    for _ in range(5000):
        y = 26 + 112 * rnd.random() ** .8; x = rnd.uniform(-.85, .85) * y; h = height(x, y); slope = abs(height(x + .6, y) - h) + abs(height(x, y + .6) - h)
        if slope > 1.3 or (h < 5 and rnd.random() < .6): continue  # cat trong bot, san ho day tren ran
        o = bpy.data.objects.new('c', rnd.choice(meshes)); COL.objects.link(o); s = rnd.uniform(.9, 1.8) * (1 if h < 12 else .8); o.location = (x, y, h + s * .1); o.scale = (s, s, s * rnd.uniform(.8, 1.3)); o.rotation_euler = (0, 0, rnd.uniform(0, 6))
    # rong bien xa, mong va cao, moc sau cac ran; vai bong bot
    kelpb = sea_mat('#4F9F4A', '#3A7F38')
    for _ in range(70):
        y = rnd.uniform(95, 140); x = rnd.uniform(-.8, .8) * y; z0 = height(x, y) - .5; h = rnd.uniform(18, 40); ph = rnd.uniform(0, 6)
        tube([(x + 1.6 * math.sin(k * .9 + ph), y, z0 + h * k / 6) for k in range(7)], [.7, .65, .6, .5, .4, .3, .05], kelpb, None, 6)
    for _ in range(50): ball((rnd.uniform(-80, 80), rnd.uniform(50, 110), rnd.uniform(5, 80)), rnd.uniform(.25, .7), bubble, None, (0, 0, 0), 12)


deliver(seabed_items, seabed_bg, PICK_B)
