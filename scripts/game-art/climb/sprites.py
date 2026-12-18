"""Hinh roi cho ban choi thu. blender -b --factory-startup --python sprites.py -- <out> <nhom,>   nhom: knight, props, bg
1 don vi = 100 px game; anh xuat o 1.5x. Chan nhan vat / mat be o goc toa do, pack.py cat vien va ghi vi tri."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); ARG = sys.argv[sys.argv.index('--') + 1:]; GROUPS = ARG[1].split(',')
sys.argv = ['x', '--', ARG[0], '100', '64', 'none']
exec(compile(open(os.path.join(HERE, 'scene.py'), encoding='utf8').read(), 'scene.py', 'exec'))
PX = 150


def studio():
    coll('lights')
    sun('key', 3.5, '#FFDDB5', (.62, .62, -.62), .08); sun('rim', 3.2, '#FFA868', (-.75, -.75, -.25), .1); sun('cool', .8, '#8DB6FF', (-.6, .5, -.2), .6); sun('front', .9, '#FFF1E0', (-.35, .8, -.35), .5)
    SC.world = world([(0, '#8C9CCB'), (.3, '#FFD0AE'), (.5, '#BBD2FA'), (1, '#8DB9F2')], .72)


def frame(w, h, cz):
    """Khung w x h don vi, tam o (0, cz)."""
    t = math.radians(9); r.resolution_x, r.resolution_y, r.resolution_percentage = round(w * PX), round(h * PX), 100
    if SC.camera: bpy.data.objects.remove(SC.camera)
    SC.camera = camera(True, (0, -30 * math.cos(t), cz + 30 * math.sin(t)), (0, 0, cz), scale=max(w, h))


def wipe(c):
    for o in list(c.objects): bpy.data.objects.remove(o)
    bpy.data.orphans_purge(do_recursive=True)


def run_pose(f):
    c, s = math.cos(f), math.sin(f)
    def leg(x, c, s):
        up = max(0, -s); foot = (x, -.48 * c - .02, .13 + .30 * up)
        hip = (x * .9, 0, .40); return (x, (hip[1] + foot[1]) / 2 - .13 - .12 * up, (hip[2] + foot[2]) / 2 + .05 + .06 * up), foot, .35 - .62 * c + .25 * up
    lk, lf, lr = leg(.17, c, s); rk, rf, rr = leg(-.17, -c, -s)
    return dict(ph=f, tz=.10, tip=.02 * s, bob=.09 * abs(c), lk=lk, lf=lf, lr=lr, rk=rk, rf=rf, rr=rr,
                le=(.48, .14 + .20 * c, .60), lh=(.42, .40 * c - .06, .64 + .12 * abs(c)), re=(-.50, .12 - .20 * c, .58), rh=(-.48, -.36 * c - .16, .56 + .10 * abs(c)), lean=.14, pick=(1.1 + .25 * c, 0, -.15))


def idle_pose(f):
    s = math.sin(f); a = dict(lk=(.18, -.10, .27), lf=(.19, -.05, .13), lr=0, rk=(-.18, -.08, .27), rf=(-.20, .06, .13), rr=0)
    return a | dict(ph=f, tz=-.50, ty=.42, tip=.015 * s, sq=1 + .014 * s, le=(.47, .04, .60), lh=(.46, -.16, .42 + .015 * s), re=(-.48, .02, .60), rh=(-.50, -.24, .46 + .015 * s), lean=.02, pick=(.35, -.25, 0))


def air_pose(kind, f):
    if kind == 'rise':
        return dict(ph=f, bob=.16, tz=-.75, ty=.62, tip=-.16, sq=1.04, lk=(.18, -.34, .40), lf=(.18, -.22, .12), lr=.45, rk=(-.17, .04, .20), rf=(-.17, .30, -.02), rr=1.0,
                    le=(.50, .10, .66), lh=(.56, .26, .50), re=(-.54, -.06, .98), rh=(-.66, -.22, 1.22), lean=.08, pick=(-.1, -.5, .2))
    if kind == 'apex':
        return dict(ph=f, tz=.05, ty=.9, tip=.02, lk=(.18, -.36, .34), lf=(.18, -.26, .06), lr=.35, rk=(-.18, -.14, .20), rf=(-.18, .20, .06), rr=.8,
                    le=(.54, .04, .80), lh=(.70, -.06, .86), re=(-.54, -.04, .84), rh=(-.74, -.18, .98), lean=.05, pick=(.1, -.6, .2))
    if kind == 'fall':
        return dict(ph=f, bob=.16, tz=.80, ty=.62, tip=.30, sq=1.02, lk=(.19, -.16, .18), lf=(.21, -.08, -.10), lr=.15, rk=(-.18, -.02, .18), rf=(-.21, .10, -.06), rr=.5,
                    le=(.54, .06, .98), lh=(.70, .02, 1.22), re=(-.54, .02, .96), rh=(-.74, -.10, 1.16), lean=-.02, pick=(-.2, -.6, .2))
    return dict(ph=f, tz=.30, ty=.7, tip=-.14, sq=.84, lk=(.27, -.26, .26), lf=(.25, -.06, .13), lr=0, rk=(-.27, -.22, .26), rf=(-.26, .10, .13), rr=0,
                le=(.56, .10, .56), lh=(.64, -.10, .40), re=(-.56, .06, .56), rh=(-.64, -.16, .40), lean=.16, pick=(.9, 0, -.1))


if 'knight' in GROUPS:
    studio(); frame(2.1, 2.3, .95)
    seq = [('run%02d' % i, run_pose(i * math.tau / 12)) for i in range(12)] + [('idle%02d' % i, idle_pose(i * math.tau / 8)) for i in range(8)]
    seq += [('rise%02d' % i, air_pose('rise', i * math.pi)) for i in range(2)] + [('apex00', air_pose('apex', 0))] + [('fall%02d' % i, air_pose('fall', i * math.pi)) for i in range(2)] + [('land00', air_pose('land', 0))]
    if len(ARG) > 2: seq = [x for x in seq if x[0] in ARG[2].split(',')]
    for n, p in seq:
        c = coll('k'); knight('#1677F2', '#0A52C4', p, (0, -.05, 0), .74); shoot('knight_' + n, True); wipe(c)

if 'props' in GROUPS:
    studio()
    M = dict(rock=mat('rock', '#A3A9C4', .8, bump=.7, bscale=5, col2='#757FA3', cscale=1.6, snow=.66), rock2=mat('rock2', '#B9B6CB', .8, bump=.7, bscale=5, col2='#8B8DAE', cscale=1.6, snow=.66),
             snow=mat('snow', '#F7FAFF', .55, sss=.35, bump=.12, bscale=9), ice=mat('ice', '#BFE6FF', .08, sss=.5, coat=1), wood=mat('w1', '#C08548', .65, bump=.5, bscale=12, col2='#8F5A2C', cscale=4),
             wood2=mat('w2', '#7E4C29', .7, bump=.5, bscale=12, col2='#5D361B'), rope=mat('rope', '#D9B987', .9, bump=.5, bscale=40), crystal=mat('cry', '#4FC9FF', .08, coat=1, emit=.5), flame=mat('fl', '#FFB347', .4, emit=3), iron=mat('iron', '#2B3350', .4, .8))
    leaf = mat('pine', '#2F8A5E', .8, col2='#1F6A4C', cscale=6, snow=.70, bump=.3, bscale=30); T = M['wood2']
    flagm = mat('flag', '#FF6B4A', .75, bump=.2, bscale=40, col2='#E8482B', cscale=2, sheen=.5); goldm = mat('gold', '#FFB92E', .26, 1)
    def P(x, h, y=.8): pine((x, y, -.06), h, leaf, T, int(abs(x) * 97) + 3)
    def flag():
        tube([(0, .3, -.1), (0, .3, 1), (0, .3, 2.1)], .05, T); ball((0, .3, 2.14), .09, goldm)
        bm = bmesh.new(); rows = [[bm.verts.new((.04 + u * 1.05 / 14, .3 + .09 * math.sin(u * .75), 2.0 - k * .62 / 6 - .05 * math.sin(u * .5) - (.0 if u < 14 or k != 3 else 0))) for k in range(7)] for u in range(15)]
        for a, b in zip(rows, rows[1:]):
            for k in range(6): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
        o = from_bm(bm, 'flag', flagm); o.modifiers.new('t', 'SOLIDIFY').thickness = .03; o.modifiers.new('s', 'SUBSURF').render_levels = 2
    def ground():
        ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); P(-5.9, 2.3); P(-5.1, 1.5, 1.0); P(5.5, 2.1); P(4.7, 1.3, 1.0); P(6.2, 1.5, .6); lantern(-3.3, .45, 0, M); crystal((3.6, .4, 0), M, 2, 1.2)
    # ---------- vat can map tuyet, may ban da, tim ----------
    red = mat('red', '#E8283C', .28, coat=1); steel = mat('st', '#E3E9F5', .25, .85); coal = mat('coal', '#1B2033', .5); carrot = mat('car', '#FF7A1A', .6); lens = mat('lens', '#FF2A3D', .2, emit=1.6)
    def rig(turn=0):
        R = empty(); R.rotation_euler = (0, 0, math.radians(turn)); return R
    def fence():
        for i, x in enumerate((-.42, -.14, .14, .42)):
            lean = (-.16, .1, -.08, .16)[i]; tube([(x, .1, .0), (x + lean * .5, .05, .34), (x + lean * .8, 0, .60), (x + lean, -.02, .80)], [.085, .08, .07, .004], M['wood'])
        for z, t in ((.2, .05), (.42, -.06)): box((0, -.04, z), (1.2, .07, .1), M['wood2'], None, .025, (0, t, 0))
        for x in (-.5, -.25, 0, .25, .5): tube([(x, -.05, .42), (x, -.16, .43), (x, -.3, .46)], [.05, .035, .003], steel)
        blob([((x, -.06, .0), (.16, .24, .09)) for x in (-.5, -.25, 0, .25, .5)], M['snow'], .02, 5)
    def snowman(throw):
        R = rig(52)
        for z, q in ((.38, .46), (.95, .33)): ball((0, 0, z), (q, q, q * .94), M['snow'], R)
        for s in (-1, 1):
            ball((s * .12, -.30, 1.03), (.04, .03, .05), coal, R); tube([(s * .19, -.28, 1.16), (s * .12, -.33, 1.14), (s * .05, -.33, 1.09)], .02, coal, R)
        tube([(0, -.30, .96), (0, -.45, .95), (0, -.62, .93)], [.06, .045, .004], carrot, R)
        for z in (.3, .52): ball((0, -.445 + abs(z - .38) * .12, z), .045, coal, R)
        tube([(.27 * math.cos(t * math.tau / 12), .27 * math.sin(t * math.tau / 12), .70) for t in range(12)], .075, red, R, cyclic=True)
        tube([(.16, -.24, .68), (.2, -.40, .52), (.22, -.44, .32)], [.07, .075, .06], red, R)
        lathe([(.02, 0), (.36, 0), (.36, .04), (.24, .05), (.22, .34), (.02, .35)], M['iron'], R).location = (0, 0, 1.2)
        tube([(.235 * math.cos(t * math.tau / 12), .235 * math.sin(t * math.tau / 12), 1.28) for t in range(12)], .035, red, R, cyclic=True)
        up = [(-.28, 0, .74), (-.52, .06, 1.02), (-.50, .10, 1.38)] if throw else [(-.28, 0, .72), (-.52, -.1, .60), (-.60, -.36, .72)]
        tube(up, [.045, .04, .03], M['wood2'], R); tube([(.28, 0, .72), (.5, -.05, .62), (.66, -.16, .42)], [.045, .04, .03], M['wood2'], R)
        if throw: ball((-.50, .08, 1.5), .16, M['snow'], R)
    def saw():
        bm = bmesh.new(); n = 14; pts = []
        for i in range(n): a = i * math.tau / n; pts += [(.31, a), (.43, a + .10), (.33, a + .34)]
        f = bm.faces.new([bm.verts.new((q * math.cos(a), -.03, q * math.sin(a))) for q, a in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, .06, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = from_bm(bm, 'saw', steel, None, False); b = o.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 2; b.limit_method = 'ANGLE'
        for q, y, m in ((.2, -.05, red), (.1, -.09, goldm)): lathe([(.01, 0), (q, 0), (q * .9, .04), (.01, .045)], m).rotation_euler = (math.pi / 2, 0, 0); COL.objects[-1].location = (0, y, 0)
    def emitter():
        box((0, 0, .1), (.56, .5, .26), M['iron'], None, .06); lathe([(.02, .2), (.2, .2), (.17, .34), (.11, .36), (.02, .36)], steel); ball((0, 0, .36), (.1, .1, .06), lens)
        for s in (-1, 1): ball((s * .18, -.26, .1), .035, lens)
        blob([((s * .25, .02, -.0), (.16, .26, .08)) for s in (-1, 0, 1)], M['snow'], .02, 4)
    def catapult():
        for y in (-.28, .28):
            box((0, y, .24), (1.5, .12, .14), M['wood'], None, .03)
            tube([(-.28, y, .24), (0, y, .95)], .06, M['wood2']); tube([(.30, y, .24), (0, y, .95)], .06, M['wood2'])
        tube([(0, -.36, .92), (0, .36, .92)], .06, M['iron'])
        for x in (-.58, .58):
            for y in (-.4, .4):
                w = lathe([(.01, -.05), (.21, -.05), (.21, .05), (.01, .05)], M['wood2']); w.location = (x, y, .2); w.rotation_euler = (math.pi / 2, 0, 0); ball((x, y - .05, .2), .06, M['iron'])
    def arm():  # truc quay o goc toa do, gau o dau trai
        tube([(.5, 0, 0), (0, 0, 0), (-1.0, 0, 0)], [.085, .075, .055], M['wood']); stone((.55, 0, -.05), (.34, .34, .36), M['rock'], 5)
        lathe([(.02, -.06), (.2, -.02), (.3, .12), (.26, .12), (.16, .02), (.02, 0)], M['iron']).location = (-1.08, 0, .04)
    def heart():
        bm = bmesh.new(); n = 64; half = []
        def ring(q, side):
            y = side * .30 * math.sqrt(max(0, 1 - q ** 2.4))
            return [bm.verts.new((q * .46 * math.sin(a) ** 3, y, q * .0288 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) + .04)) for a in [(i + .5) * math.tau / n for i in range(n)]]
        rs = [ring(q / 12, -1) for q in range(1, 12)] + [ring(1, 0)] + [ring(q / 12, 1) for q in range(11, 0, -1)]
        for a, b in zip(rs, rs[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(rs[0]); bm.faces.new(rs[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = from_bm(bm, 'heart', red); o.modifiers.new('s', 'SMOOTH').iterations = 4
    def ice():
        rnd = random.Random(9); x = -.78
        while x < .7:
            w = rnd.uniform(.3, .46); stone((x + w / 2, .1, -.17), (w * 1.08, 1.0, .34), M['ice'], rnd.random()); x += w
        for x in (-.5, -.1, .3, .55): tube([(x, -.2, -.3), (x, -.2, -.44), (x + .01, -.2, -.62 - rnd.uniform(0, .16))], [.1, .07, .003], M['ice'])
        blob([((x, .05, .0), (.17, .5, .06)) for x in (-.62, -.42, -.2, .05, .3, .52)], M['snow'], .02, 8)
    def snow_load():  # dong tuyet bam duoi mep truoc cua be: rong 0.52, treo tu -.16 den -.6 duoi mat be
        blob([((-.12, -.5, -.26), (.15, .15, .1)), ((.1, -.5, -.25), (.16, .15, .1)), ((0, -.5, -.36), (.2, .16, .12)), ((-.04, -.5, -.48), (.13, .13, .1))], M['snow'], .02, 6)
        for x, ln in ((-.14, .1), (.12, .13)): tube([(x, -.5, -.42), (x, -.5, -.46 - ln * .5), (x, -.5, -.48 - ln)], [.035, .024, .002], M['ice'])
    items = {
        'snow-load': (1.2, 1.2, -.35, snow_load),
        'fence': (2, 2, .3, fence), 'thrower': (2.6, 2.6, .8, lambda: snowman(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: snowman(True)), 'ball': (1, 1, 0, lambda: ball((0, 0, 0), .17, M['snow'])),
        'saw': (1.2, 1.2, 0, saw), 'beam': (1.4, 1.4, .2, emitter), 'catapult': (2.4, 2.4, .5, catapult), 'catapult-arm': (3, 3, 0, arm), 'heart': (1.4, 1.4, 0, heart), 'ledge-crack': (3, 3, -.3, ice),
        'ground': (14.2, 5, .6, ground),
        'ledge-wide': (5.2, 5, -.1, lambda: (ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), P(1.25, 1.8), P(.65, 1.2, 1.0), crystal((-1.35, .5, 0), M, 4, 1.2))),
        'ledge-lamp': (4.6, 4, -.1, lambda: (ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), lantern(-.9, .5, 0, M), P(1.05, 1.1))),
        'ledge-mid': (4, 4, -.2, lambda: (ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), P(-.75, 1.2))),
        'ledge-small': (3, 3, -.3, lambda: ledge(-.75, .75, 0, .9, M, 12, .6)),
        'summit': (6.8, 6.8, -.4, lambda: (ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), P(-1.8, 1.7), P(1.9, 1.4), crystal((1.2, .5, 0), M, 6, 1.1))),
    }
    only = ARG[2].split(',') if len(ARG) > 2 else items
    for n, (w, h, cz, f) in items.items():
        if n not in only: continue
        c = coll(n); f(); frame(w, h, cz); shoot('prop_' + n, True); wipe_c = c
        for o in list(c.objects): bpy.data.objects.remove(o)
    if 'bridge' in only or only is items:
        c = coll('bridge'); _tube = tube
        def tube(pts, radii, m, parent=None, res=8, cyclic=False):  # bo day treo: game tu ve day dai tuy y
            if pts[-1][2] < 2: return _tube(pts, radii, m, parent, res, cyclic)
        bridge(-1.1, 1.1, 0, M, 3); tube = _tube; frame(3, 2, 0); shoot('prop_bridge', True)
        for o in list(c.objects): bpy.data.objects.remove(o)
        c = coll('rope'); _tube([(0, 0, -2), (0, 0, 0), (0, 0, 2)], .024, M['rope']); frame(.2, 2, 0); shoot('prop_rope', True)

if 'bg' in GROUPS:
    c = coll('bg'); backdrop(); sun('key', 5.2, '#FFB070', (.86, .42, -.36)); sun('fill', .7, '#8FB4FF', (-.5, .6, -.6), .5)
    SC.world = world([(0, '#FFC9A0'), (.31, '#FFD3B0'), (.40, '#F7C3C4'), (.56, '#A9C1F0'), (.85, '#4E8BDD')], .95)
    # Khung cao hon man hinh de nen troi cham khi leo.
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1600, 1250, 100; SC.camera = camera(False, (0, 0, 15), (0, 100, 33), 34); shoot('bg_tall', False)
