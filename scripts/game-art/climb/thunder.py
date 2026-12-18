"""Hinh map giong bao. blender -b --factory-startup --python thunder.py -- <out> <ten,ten,...|all|bg>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Cot set (bolt) dung chung anh 'beam': mot cot thu loi."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_T, PICK_T = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_T, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#5E6478', .85, bump=.8, bscale=5, col2='#454A5E', cscale=1.6), rock2=mat('rock2', '#787E94', .85, bump=.8, bscale=5, col2='#585E74', cscale=1.6),
         snow=mat('grass', '#4E9A5A', .85, bump=.5, bscale=40, col2='#3A7A4A', cscale=2.2, sheen=.3), flame=mat('fl', '#9FE4FF', .4, emit=2.2))
flagm = mat('flag', '#FFC93C', .75, bump=.2, bscale=40, col2='#F0A51E', cscale=2, sheen=.5)
crys = mat('crys', '#8FD8FF', .15, coat=1, sss=.4, col2='#7A8CFF', cscale=2, emit=.5); crys2 = mat('crys2', '#C9A8FF', .15, coat=1, sss=.4, emit=.4)
spark = mat('spark', '#E8FBFF', .3, emit=4); copper = mat('copper', '#D2884A', .35, metal=1, col2='#A8643A', cscale=4); ironm = mat('iron', '#4A4E5E', .5, metal=.8)
golem = mat('golem', '#6E7690', .85, bump=1, bscale=6, col2='#545A72', cscale=2); rune = mat('rune', '#7FF0FF', .3, emit=3.5)
arrowm = mat('arrow', '#F4FBFF', .4, coat=.5); arrow2 = mat('arrow2', '#4A8CFF', .4, coat=.5)


def crystal(x, y, h, seed, m=None):
    """Cum tinh the phat sang: vai lang tru nhon xoe ra tu mot goc."""
    rnd = random.Random(seed)
    for k in range(rnd.randint(3, 5)):
        a = rnd.uniform(-.5, .5); s = h * rnd.uniform(.55, 1.0); w = s * rnd.uniform(.18, .26)
        o = lathe([(.001, 0), (w, 0), (w, s * .75), (.001, s)], m or (crys if k % 2 else crys2), None, 6)
        o.location = (x + rnd.uniform(-.1, .1) * h, y + rnd.uniform(-.1, .1) * h, -.05); o.rotation_euler = (rnd.uniform(-.25, .1), a, rnd.uniform(0, 1))


def rod(x, y, h):
    """Cot thu loi bang dong: chan da, cuon day, dau tron phat sang."""
    stone((x, y, .1), (.5, .4, .3), M['rock2'], int(x * 10) + 3)
    tube([(x, y, .1), (x, y, h)], [.06, .045], copper)
    for k in range(5): tube([(x + .1 * math.cos(t * math.tau / 12), y + .1 * math.sin(t * math.tau / 12), h * .45 + k * .07) for t in range(12)], .022, copper, cyclic=True)
    ball((x, y, h + .08), .11, spark)
    for a in (.4, 2.3, 4.1): tube([(x, y, h + .08), (x + .2 * math.cos(a), -.05, h + .2 + .1 * math.sin(a)), (x + .3 * math.cos(a + .4), -.05, h + .18)], [.015, .012, .004], spark)


def storm_ledge(x0, x1, seed, depth, taper):
    ledge(x0, x1, 0, depth, M, seed, taper)


def rod_base():  # cot set: dat cot thu loi giua vong da
    for i in range(8): a = i * math.tau / 8; stone((.32 * math.cos(a), .25 * math.sin(a), .06), (.2, .18, .2), M['rock'] if i % 2 else M['rock2'], 40 + i)
    rod(0, 0, .95); crystal(-.3, -.2, .3, 5)


def slate_boulder():  # tang da phien tron, co tinh the mo ra
    stone((0, 0, 0), (.95, .9, .9), M['rock'], 13, 26); crystal(.18, -.25, .32, 9); blob([((-.2, -.1, .38), (.22, .2, .07))], M['snow'], .02, 4)


def shards():  # hang manh tinh the nhon cam xien
    for i, x in enumerate((-.7, -.35, 0, .35, .7)): crystal(x, 0, .55 + .15 * (i % 2), 70 + i, crys if i % 2 else crys2)
    blob([((x, .05, 0), (.25, .2, .06)) for x in (-.6, 0, .6)], M['rock2'], .02, 4)


def rock_golem(armed):
    """Nguoi da khac chu ngo nghinh: than khoi da, mat chu phat sang."""
    R = empty(); R.rotation_euler = (0, 0, math.radians(42))
    box((0, 0, .06), (1.0, .8, .18), M['rock2'], R, .05)
    stone((0, .05, .55), (.9, .7, .75), golem, 5, 22).parent = R; stone((0, 0, 1.12), (.62, .55, .5), golem, 6, 22).parent = R
    for s in (-1, 1): ball((s * .14, -.26, 1.16), (.07, .03, .05), rune, R)
    tube([(-.18, -.32, .6), (0, -.36, .5), (.18, -.32, .6)], .025, rune, R)
    for s in (-1, 1): stone((s * .32, -.05, .18), (.3, .3, .3), golem, 8 + s, 14).parent = R
    stone((-.55, 0, .62), (.28, .28, .5), golem, 11, 14).parent = R
    if armed:
        stone((.56, -.05, .95), (.26, .26, .5), golem, 12, 14).parent = R; ball((.6, -.12, 1.3), .17, spark, R)
    else: stone((.55, 0, .62), (.28, .28, .5), golem, 12, 14).parent = R
    crystal(.1, .2, .35, 21)


def orb():  # qua cau dien
    ball((0, 0, 0), .15, spark)
    for a in range(6): t = a * math.tau / 6; tube([(.12 * math.cos(t), -.02, .12 * math.sin(t)), (.22 * math.cos(t + .3), -.02, .22 * math.sin(t + .3))], [.02, .003], crys)


def gust_arrow():  # mui ten bao huong gio, chi sang phai (giong storm.py, doi mau)
    def plate(pts, y, th, m):
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((px, y, pz)) for px, pz in pts]); f.normal_update(); e = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, th, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = from_bm(bm, 'arrow', m, None, False); b = o.modifiers.new('b', 'BEVEL'); b.width = .03; b.segments = 3; b.limit_method = 'ANGLE'; return o
    def shape(k): return [(-.62 * k, .15 * k), (.08 * k, .15 * k), (.08 * k, .38 * k), (.66 * k, 0), (.08 * k, -.38 * k), (.08 * k, -.15 * k), (-.62 * k, -.15 * k)]
    plate(shape(1.0), 0, .14, arrowm); plate(shape(.8), -.06, .1, arrow2)
    for z, x in ((.3, -.75), (0, -.9), (-.3, -.75)): tube([(x - .2, -.02, z), (x, -.02, z)], [.005, .035], arrowm)


def thunder_ground():
    storm_ledge(-6.9, 6.9, 77, 1.5, .02); crystal(-5.4, .8, .9, 1); crystal(4.9, .9, 1.1, 2); crystal(2.0, .9, .5, 3); rod(-3.4, .9, 1.8)
    stone((5.8, .9, .5), (1.1, .8, 1.0), M['rock2'], 5); stone((-1.4, 1.0, .3), (.8, .6, .6), M['rock'], 6); pot(1.0, .4, .9)


thunder_items = {
    'ground': (14.2, 5, .6, thunder_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (storm_ledge(-1.8, 1.8, 34, 2.0, .7), rod(.9, .8, 1.5), crystal(-1.2, .6, .6, 4))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (storm_ledge(-1.5, 1.5, 55, 1.1, .6), brazier(-.95, .55), crystal(1.0, .6, .6, 5))),
    'ledge-mid': (4, 4, -.2, lambda: (storm_ledge(-1.15, 1.15, 21, 1.3, .7), crystal(-.7, .6, .5, 6), stone((.6, .7, .2), (.5, .4, .4), M['rock2'], 9))),
    'ledge-small': (3, 3, -.3, lambda: storm_ledge(-.75, .75, 12, .9, .6)),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (storm_ledge(-2.4, 2.4, 88, 2.2, .75), flag(), rod(-1.5, .9, 2.0), crystal(1.5, .7, .9, 7), crystal(2.1, .8, .5, 8))),
    'fence': (2, 2, .3, shards), 'boulder': (1.2, 1.2, 0, slate_boulder), 'beam': (1.4, 1.4, .2, rod_base),
    'thrower': (2.6, 2.6, .8, lambda: rock_golem(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: rock_golem(True)), 'ball': (1, 1, 0, orb),
    'gust': (2.4, 1.2, 0, gust_arrow),
}


def thunder_bg():
    sun('key', 3.2, '#E8E4FF', (.6, .5, -.6), .2); sun('fill', 1.2, '#9FB8FF', (-.5, .6, -.6), .5)
    SC.world = world([(0, '#B9C4F0'), (.3, '#C4CCF2'), (.42, '#9AA6E6'), (.6, '#6A70C8'), (.9, '#3A3A8A')], 1.0)
    peaks = [(-10, 124, 60, 16), (34, 116, 48, 13), (-48, 112, 46, 14), (70, 126, 54, 15), (-78, 128, 44, 13), (12, 138, 44, 12)]
    nx, ny = 560, 380; bm = bmesh.new(); vs = []
    def height(x, y):
        p = Vector((x * .05, y * .05, 5.7)); wb = noise.noise(p * 2.4) * 3 + noise.noise(p * 7) * 1.1; h = 2.4 + 3.0 * noise.noise(p * 1.1) + max(0, (y - 70) * .06)
        for a, b, H, R in peaks:
            q = (math.hypot(x - a, (y - b) * 1.1) + wb) / R
            if q < 1.4: h = max(h, H * (1 - q / 1.4) ** 1.2 * (.88 + .12 * noise.noise(p * 5)))
        return h
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -95 + 190 * i / (nx - 1); vs.append(bm.verts.new((x, y, height(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    m = haze_mat('#4E8A5E', '#3A6E50', None, 0); nt = m.node_tree; N, L = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    g = N.new('ShaderNodeNewGeometry'); sn = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], sn.inputs[0])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .4; n.inputs['Detail'].default_value = 5; L.new(g.outputs['Position'], n.inputs['Vector']); rr = N.new('ShaderNodeValToRGB'); e = rr.color_ramp.elements; e[0].position, e[1].position = .4, .62; e[0].color = rgb('#5A5F78'); e[1].color = rgb('#8A8EA8'); L.new(n.outputs['Fac'], rr.inputs['Fac'])
    st = N.new('ShaderNodeMapRange'); st.inputs['From Min'].default_value = .5; st.inputs['From Max'].default_value = .7; L.new(sn.outputs['Z'], st.inputs['Value'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ins = [i for i in mx.inputs if i.type == 'RGBA']; L.new(rr.outputs[0], ins[0]); L.new(p.inputs['Base Color'].links[0].from_socket, ins[1]); L.new(st.outputs[0], mx.inputs[0]); L.new(next(o for o in mx.outputs if o.type == 'RGBA'), p.inputs['Base Color'])
    from_bm(bm, 'peaks', m).modifiers.new('s', 'SMOOTH').iterations = 2
    rnd = random.Random(44)
    # may giong tim xanh, day tron mup (than thien voi tre)
    for cx, cy, cz, s, c in ((-50, 132, 70, 9, '#7C7FC8'), (10, 136, 80, 10, '#8A8DD6'), (66, 134, 72, 9, '#7377C2'), (-20, 128, 96, 12, '#9C9EE0'), (40, 130, 100, 12, '#8F92DA'), (-70, 120, 50, 6, '#A9ACE6'), (76, 118, 46, 6, '#A9ACE6')):
        blob([((cx + a * s * 1.8, cy, cz + s * rnd.uniform(-.1, .3) * (1 - a * a)), (s * .45, s * .3, s * .3)) for a in [rnd.uniform(-1, 1) for _ in range(28)]], haze_mat(c, c, None, 0, .3), s * .04, 5)
    # tia set zic zac tu may xuong dinh nui
    bolt = mat('bolt', '#F4FBFF', .3, emit=8)
    def zap(x, z, bottom, r, depth):  # tung doan thang 2 diem nen chop gay khuc, re nhanh nho hon
        while z > bottom:
            nx, nz = x + rnd.choice((-1, 1)) * rnd.uniform(1.5, 3.5), z - rnd.uniform(3, 6)
            tube([(x, 120, z), (nx, 120, nz)], [r, r * .9], bolt)
            if depth and rnd.random() < .3: zap(nx, nz, nz - rnd.uniform(6, 12), r * .55, depth - 1)
            x, z = nx, nz; r *= .96
    for x, top, bottom in ((-18, 90, 40), (38, 94, 34)): zap(x, top, bottom, .75, 2)
    cl = haze_mat('#DDE2FF', '#C4CAF5', None, 0, .55)
    for cx, cy, cz, s in ((-30, 92, 12, 4), (30, 88, 10, 3.5), (-70, 98, 9, 4), (70, 96, 10, 4)):
        blob([((cx + a * s * 1.7, cy, cz + s * rnd.uniform(-.05, .3) * (1 - a * a)), (s * .42, s * .3, s * .26)) for a in [rnd.uniform(-1, 1) for _ in range(26)]], cl, s * .04, 5)


deliver(thunder_items, thunder_bg, PICK_T)
