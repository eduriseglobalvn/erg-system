"""Hinh map sa mac. blender -b --factory-startup --python desert.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh cua sprites.py; ten anh trung voi map tuyet de game chi doi thu muc."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUTDIR, PICK = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUTDIR, 'none']
__file__ = os.path.join(HERE, 'sprites.py')
exec(compile(open(__file__, encoding='utf8').read(), 'sprites.py', 'exec'))

studio()
M = dict(rock=mat('rock', '#DD9455', .85, bump=.7, bscale=5, col2='#B9683A', cscale=1.6), rock2=mat('rock2', '#EBB377', .85, bump=.7, bscale=5, col2='#C98149', cscale=1.6),
         snow=mat('sand', '#FBDD9B', .8, sss=.1, bump=.25, bscale=34, col2='#F3C877', cscale=2), ice=None, wood=mat('w1', '#C08548', .65, bump=.5, bscale=12, col2='#8F5A2C', cscale=4),
         wood2=mat('w2', '#7E4C29', .7, bump=.5, bscale=12, col2='#5D361B'), rope=mat('rope', '#D9B987', .9, bump=.5, bscale=40), iron=mat('iron', '#3A2A33', .4, .8), flame=mat('fl', '#F08000', .6, emit=.35))
green = mat('cactus', '#4FA867', .6, bump=.15, bscale=30, col2='#37875A', cscale=3); spike = mat('spike', '#FFF3D0', .5); pink = mat('flower', '#FF5C8A', .6, sheen=.4)
gold = mat('gold', '#FFB92E', .26, 1); blue = mat('lapis', '#1C56C9', .3, coat=.6); red = mat('red', '#E8283C', .28, coat=1); dark = mat('dark', '#2A1620', .7); ember = mat('ember', '#E23C00', .6, emit=.3)
palmleaf = mat('palm', '#5DAF4A', .6, col2='#3C8A3E', cscale=4, bump=.2, bscale=20); flagm = mat('flag', '#1FA6A0', .75, bump=.2, bscale=40, col2='#157F86', cscale=2, sheen=.5)
clay = mat('clay', '#C8643A', .7, bump=.2, bscale=20, col2='#A84C2A'); _ledge, _tube = ledge, tube


def ledge(*a, **k):  # bang nhu ria cua map tuyet khong co o day
    global tube
    tube = lambda *x, **y: None
    _ledge(*a, **k); tube = _tube


def ribbed(pts, rad, spines=True, seed=1):
    """Than xuong rong nhieu mui chay theo duong trong mat phang xz."""
    P = [Vector(p) for p in pts]; n = 9; rnd = random.Random(seed)
    tube([tuple(p) for p in P], [rad * .84] * len(P), green)
    for k in range(n):
        a = k * math.tau / n; line = []
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = Vector((0, 1, 0)); v = t.cross(u)
            f = .55 if i == len(P) - 1 else 1
            line.append(p + (u * math.sin(a) + v * math.cos(a)) * rad * .74 * f)
        tube([tuple(q) for q in line], [rad * .36] * (len(P) - 1) + [rad * .28], green)
        if spines and math.sin(a) < .35:
            for i in range(len(P) - 1):
                for w in (.2, .7):
                    q = line[i].lerp(line[i + 1], w); d = (q - P[i].lerp(P[i + 1], w)).normalized()
                    for j in (-.35, .35): tube([tuple(q + d * rad * .2), tuple(q + (d + Vector((j, 0, .25))).normalized() * rad * 1.0)], [.011, .002], spike)
    ball(tuple(P[-1]), rad * .84, green)


def saguaro(x, y, h, seed=1, flip=1):
    r = h * .105
    ribbed([(x, y, -.1), (x, y, h * .35), (x, y, h * .7), (x, y, h * .93)], r, False, seed)
    for s, z, up in ((flip, .34, .40), (-flip, .5, .26)):
        ribbed([(x + s * r * .6, y, h * z), (x + s * h * .2, y, h * z), (x + s * h * .24, y, h * (z + .1)), (x + s * h * .24, y, h * (z + up))], r * .66, False, seed + 1)
    for i in range(5): ball((x + r * .55 * math.cos(i * 1.26), y + r * .55 * math.sin(i * 1.26), h * 1.0), (r * .34, r * .34, r * .24), pink)


def palm(x, y, h, seed):
    rnd = random.Random(seed); top = Vector((x + h * .14, y, h))
    tube([(x, y, -.1), (x + h * .02, y, h * .4), (x + h * .07, y, h * .75), tuple(top)], [h * .055, h * .045, h * .038, h * .034], M['wood'])
    for k in range(1, 9): u = k / 9; tube([(x + h * .14 * u ** 1.8 + h * .046 * math.cos(t * math.tau / 8), y + h * .046 * math.sin(t * math.tau / 8), h * u) for t in range(8)], h * .012, M['wood2'], cyclic=True)
    for k in range(9):
        a = k * math.tau / 9 + rnd.uniform(-.15, .15); d = Vector((math.cos(a), math.sin(a) * .8, 0)); L = h * rnd.uniform(.46, .56); bm = bmesh.new(); rows = []
        for i in range(13):
            u = i / 12; c = top + d * L * u + Vector((0, 0, h * (.30 * u - .52 * u * u))); w = h * .085 * math.sin(math.pi * min(1, u * .92 + .08)) * (1 if i % 2 else .66); side = Vector((-d.y, d.x, 0)).normalized()
            rows.append([bm.verts.new(c - side * w - Vector((0, 0, w * .5))), bm.verts.new(c), bm.verts.new(c + side * w - Vector((0, 0, w * .5)))])
        for p, q in zip(rows, rows[1:]):
            for j in (0, 1): bm.faces.new((p[j], p[j + 1], q[j + 1], q[j]))
        o = from_bm(bm, 'leaf', palmleaf); o.modifiers.new('t', 'SOLIDIFY').thickness = .02
    for k in range(3): ball(tuple(top + Vector((.06 * math.cos(k * 2.1), -.07, -.05 + .02 * k))), h * .045, M['wood2'])


def pot(x, y, s):
    o = lathe([(.02, 0), (.16, .0), (.27, .16), (.28, .30), (.17, .44), (.15, .5), (.2, .55), (.17, .56), (.12, .5), (.02, .45)], clay); o.location = (x, y, -.03); o.scale = (s, s, s)
    for z in (.2, .3): q = tube([(.285 * math.cos(t * math.tau / 14), .285 * math.sin(t * math.tau / 14), z) for t in range(14)], .018, blue, cyclic=True); q.location = (x, y, -.03); q.scale = (s, s, s)


def brazier(x, y):
    for a in range(3): q = a * math.tau / 3 - .5; tube([(x + .24 * math.cos(q), y + .24 * math.sin(q), -.05), (x + .06 * math.cos(q), y + .06 * math.sin(q), .55), (x + .18 * math.cos(q), y + .18 * math.sin(q), .95)], .03, M['iron'])
    lathe([(.02, 0), (.14, .02), (.26, .2), (.28, .24), (.24, .24), (.02, .16)], gold).location = (x, y, .82)
    for i, (dx, h, w) in enumerate([(0, .42, .12), (-.1, .28, .09), (.11, .3, .085)]): tube([(x + dx, y, 1.0), (x + dx * 1.2, y, 1.0 + h * .35), (x + dx * .7 + .03, y, 1.0 + h * .75), (x + dx * .6, y, 1.0 + h)], [w * .7, w, w * .5, .004], M['flame'] if i else ember)
    l = bpy.data.lights.new('lg', 'POINT'); l.energy = 26; l.color = (1, .5, .15); l.shadow_soft_size = .12; put(bpy.data.objects.new('lg', l)).location = (x + .1, y - .5, 1.9)


def flag():
    tube([(0, .3, -.1), (0, .3, 1), (0, .3, 2.1)], .05, M['wood2']); ball((0, .3, 2.14), .09, gold)
    bm = bmesh.new(); rows = [[bm.verts.new((.04 + u * .075, .3 + .09 * math.sin(u * .75), 2.0 - k * .103 - .05 * math.sin(u * .5))) for k in range(7)] for u in range(15)]
    for a, b in zip(rows, rows[1:]):
        for k in range(6): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    o = from_bm(bm, 'flag', flagm); o.modifiers.new('t', 'SOLIDIFY').thickness = .03; o.modifiers.new('s', 'SUBSURF').render_levels = 2


def column(x, y, h):
    box((x, y, .08), (.5, .5, .2), M['rock2'], None, .03)
    for i in range(int(h / .34)): lathe([(.01, 0), (.18, 0), (.19, .03), (.19, .29), (.18, .32), (.01, .32)], M['rock2'] if i % 2 else M['rock']).location = (x + .015 * (i % 3), y, .18 + i * .34)


def cactus_fence():  # thap va rong nhu rao cua map tuyet
    for i, (x, h) in enumerate(((-.4, .46), (0, .66), (.38, .5))): ribbed([(x, 0, -.08), (x, 0, h * .4), (x, 0, h * .8), (x, 0, h * .88)], .15, True, i); ball((x, -.03, h + .04), (.07, .07, .05), pink)
    blob([((x, -.02, .0), (.2, .24, .06)) for x in (-.45, -.15, .15, .45)], M['snow'], .02, 6)


def boulder():
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=.40)
    for v in bm.verts: v.co *= 1 + .16 * noise.noise(v.co * 4.5) - .05 * abs(noise.noise(v.co * 11))
    o = from_bm(bm, 'boulder', M['rock'], None, False); b = o.modifiers.new('b', 'BEVEL'); b.width = .01; b.segments = 2
    for k, (a, w) in enumerate(((.5, .24), (2.4, .2), (4.3, .22))): stone((.2 * math.cos(a), -.30, .2 * math.sin(a)), (w, .12, w * .8), M['rock2'], 30 + k)


def vent():
    lathe([(.02, -.05), (.34, -.05), (.30, .12), (.2, .26), (.22, .34), (.16, .34), (.13, .24), (.02, .2)], M['rock2']); ball((0, 0, .28), (.14, .14, .05), ember)
    tube([(.255 * math.cos(t * math.tau / 14), .255 * math.sin(t * math.tau / 14), .18) for t in range(14)], .03, gold, cyclic=True)
    blob([((x, -.05, -.0), (.18, .24, .07)) for x in (-.3, 0, .3)], M['snow'], .02, 4)


def cobra(fire):
    R = empty(); R.rotation_euler = (0, 0, math.radians(38))
    box((0, 0, .06), (.95, .8, .18), M['rock2'], R, .04)
    for z, q in ((.24, .34), (.42, .27)): tube([(q * math.cos(t * math.tau / 14), q * math.sin(t * math.tau / 14), z) for t in range(14)], .115, gold, R, cyclic=True)
    tube([(0, .12, .45), (0, .2, .75), (0, .08, 1.05), (0, -.08, 1.36)], [.13, .13, .125, .12], gold, R)
    ball((0, .07, 1.06), (.36, .07, .40), blue, R, rot=(.28, 0, 0)); ball((0, .02, 1.05), (.29, .07, .34), gold, R, rot=(.28, 0, 0))
    for k in range(4): box((0, -.045 - .045 * k + .08, .84 + .14 * k), (.22 + .03 * k, .04, .05), blue, R, .015, (.28, 0, 0))
    ball((0, -.17, 1.50), (.19, .25, .14), gold, R); ball((0, -.2, 1.34), (.14, .2, .05), gold, R, rot=(.35, 0, 0))
    ball((0, -.3, 1.42), (.12, .1, .06), dark, R)
    for s in (-1, 1): ball((s * .13, -.27, 1.56), (.045, .05, .045), ember if fire else red, R); tube([(s * .07, -.38, 1.46), (s * .07, -.39, 1.36)], [.022, .003], spike, R)
    if fire: ball((0, -.48, 1.42), .13, ember, R)


def fireball():
    ball((0, 0, 0), .15, ember); ball((0, -.06, 0), .115, mat('core', '#FFC93A', .4, emit=.4))
    for a in (2.4, 3.1, 3.8): tube([(.08 * math.cos(a), 0, .08 * math.sin(a)), (.2 * math.cos(a), 0, .2 * math.sin(a) + .02), (.34 * math.cos(a), 0, .34 * math.sin(a) + .06)], [.09, .06, .004], ember)


def crack():
    rnd = random.Random(5); x = -.78
    while x < .7:
        w = min(rnd.uniform(.28, .42), .8 - x); stone((x + w / 2, .1, -.15 - rnd.uniform(0, .05)), (w * 1.02, .95, .32), M['rock2'], rnd.random()); x += w + .015
    for a, b, c in ((-.5, -.36, .2), (-.05, -.4, .24), (.4, -.37, .2)): stone((a, .1, b), (c * 1.3, .5, c), M['rock'], rnd.random())
    blob([((x, .12, .01), (.15, .4, .035)) for x in (-.6, -.36, .02, .3, .58)], M['snow'], .02, 5)


def ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); saguaro(-5.8, .8, 2.1, 1); palm(-4.7, 1.0, 2.3, 4); palm(5.2, .9, 2.5, 8); saguaro(6.2, .6, 1.5, 5, -1); brazier(-3.3, .5); pot(3.5, .3, 1.1); pot(3.95, .5, .8)


items = {
    'ground': (14.2, 5, .6, ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), palm(1.0, .85, 1.9, 2), pot(-1.4, .5, .8))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), brazier(-.95, .55), saguaro(1.05, .8, 1.15, 3))),
    'ledge-mid': (4, 4, -.2, lambda: (ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), column(-.75, .8, 1.1))),
    'ledge-small': (3, 3, -.3, lambda: ledge(-.75, .75, 0, .9, M, 12, .6)),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), palm(-1.9, .85, 1.9, 6), column(1.35, .8, 1.5), column(2.0, .85, .9), pot(1.0, .3, .8))),
    'fence': (2, 2, .3, cactus_fence), 'boulder': (1.2, 1.2, 0, boulder), 'beam': (1.4, 1.4, .2, vent), 'thrower': (2.6, 2.6, .8, lambda: cobra(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: cobra(True)), 'ball': (1, 1, 0, fireball),
}


def desert_bg():
    sun('key', 5.0, '#FFC27A', (.86, .42, -.42)); sun('fill', .7, '#9AC4FF', (-.5, .6, -.6), .5)
    SC.world = world([(0, '#FFD9A0'), (.31, '#FFE2B4'), (.40, '#FBD9A8'), (.56, '#9FD8E8'), (.85, '#3FA3D8')], .95)
    nx, ny = 640, 420; bm = bmesh.new(); vs = []
    mesas = [(26, 108, 44, 17), (40, 116, 33, 22), (-44, 120, 38, 18), (-66, 112, 26, 20), (78, 112, 30, 18), (2, 134, 24, 16)]
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx):
            x = -95 + 190 * i / (nx - 1); p = Vector((x * .05, y * .05, 4.2)); wb = noise.noise(p * 2.2) * 4 + noise.noise(p * 6) * 1.4
            d = math.sin(y * .16 + x * .05 + wb * .35); h = 2.5 + 4.2 * (1.06 - math.sqrt(d * d + .03)) + 1.8 * noise.noise(p * 1.3); m = 0
            for a, b, H, R in mesas:
                q = (math.hypot(x - a, (y - b) * 1.1) + wb) / R
                for lo, hi, f in ((.98, 1.16, .34), (.72, .80, .72), (.48, .54, 1.0)): m = max(m, H * f * max(0, min(1, (hi - q) / (hi - lo))) ** .7)
            m += .5 * noise.noise(p * 9) if m > 1 else 0
            vs.append(bm.verts.new((x, y, max(h, m))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    m = haze_mat('#F2B56B', '#E79A52', None, 0); nt = m.node_tree; N, L = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0]); sn = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sn.inputs[0])
    w = N.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; w.inputs[1].default_value = 1.15; L.new(s.outputs['Z'], w.inputs[0]); sine = N.new('ShaderNodeMath'); sine.operation = 'SINE'; L.new(w.outputs[0], sine.inputs[0])
    rr = N.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].color = rgb('#B5542E'); rr.color_ramp.elements[1].color = rgb('#E58B4E'); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; L.new(sine.outputs[0], mr.inputs['Value']); L.new(mr.outputs[0], rr.inputs['Fac'])
    st = N.new('ShaderNodeMapRange'); st.inputs['From Min'].default_value = .62; st.inputs['From Max'].default_value = .8; L.new(sn.outputs['Z'], st.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ins = [i for i in mx.inputs if i.type == 'RGBA']; L.new(rr.outputs[0], ins[0]); L.new(p.inputs['Base Color'].links[0].from_socket, ins[1]); hi = N.new('ShaderNodeMapRange'); hi.inputs['From Min'].default_value = 8; hi.inputs['From Max'].default_value = 11; hi.inputs['To Min'].default_value = 1; hi.inputs['To Max'].default_value = 0; L.new(s.outputs['Z'], hi.inputs['Value']); mm = N.new('ShaderNodeMath'); mm.operation = 'MAXIMUM'; L.new(st.outputs[0], mm.inputs[0]); L.new(hi.outputs[0], mm.inputs[1]); L.new(mm.outputs[0], mx.inputs[0]); L.new(next(o for o in mx.outputs if o.type == 'RGBA'), p.inputs['Base Color'])
    from_bm(bm, 'desert', m).modifiers.new('s', 'SMOOTH').iterations = 3
    py = haze_mat('#F0B873', '#DC9550', None, 0)
    for x, y, s in ((-14, 82, 21), (-30, 92, 15), (-3, 92, 11)):
        for k in range(16): u = k / 16; box((x, y, 1 + s * .62 * (u + 1 / 32)), (s * (1 - u), s * (1 - u), s * .62 / 16), py, None, .04, (0, 0, .62))
    cl = haze_mat('#FFFFFF', '#FFFFFF', None, 0, .55); rnd = random.Random(4)
    for cx, cz, s in ((-52, 62, 7), (16, 70, 6), (58, 58, 8), (-12, 54, 4.5)):
        blob([((cx + a * s * 1.7, 130, cz + s * rnd.uniform(-.05, .3) * (1 - a * a)), (s * .42, s * .3, s * .26)) for a in [rnd.uniform(-1, 1) for _ in range(26)]], cl, s * .04, 5)


def deliver(items, background, pick):
    global tube
    want = list(items) + ['bridge', 'rope', 'bg'] if pick == 'all' else pick.split(',')
    for n, (w, h, cz, f) in items.items():
        if n not in want: continue
        c = coll(n); f(); frame(w, h, cz); shoot('prop_' + n, True)
        for o in list(c.objects): bpy.data.objects.remove(o)
    if 'bridge' in want:
        c = coll('bridge')
        def tube(pts, radii, m, parent=None, res=8, cyclic=False):  # bo day treo: game tu ve day dai tuy y
            if pts[-1][2] < 2: return _tube(pts, radii, m, parent, res, cyclic)
        bridge(-1.1, 1.1, 0, M, 3); tube = _tube; frame(3, 2, 0); shoot('prop_bridge', True)
        for o in list(c.objects): bpy.data.objects.remove(o)
    if 'rope' in want:
        c = coll('rope'); _tube([(0, 0, -2), (0, 0, 0), (0, 0, 2)], .024, M['rope']); frame(.2, 2, 0); shoot('prop_rope', True)
        for o in list(c.objects): bpy.data.objects.remove(o)
    if 'bg' in want:
        for o in list(SC.objects): bpy.data.objects.remove(o)
        coll('bg'); background()
        r.resolution_x, r.resolution_y, r.resolution_percentage = 1600, 1250, 100; SC.camera = camera(False, (0, 0, 15), (0, 100, 33), 34); shoot('bg_tall', False)


if PICK != 'none': deliver(items, desert_bg, PICK)
