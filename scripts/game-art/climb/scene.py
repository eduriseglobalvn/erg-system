"""Canh mau 'Dang leo'. blender -b --factory-startup --python scene.py -- <out> <scale%> <samples> <layers,>
1 don vi = 100 px cua khung 1280x720. Lop: bg, terrain, chars, hero."""
import bpy, bmesh, sys, math, random, os
from mathutils import Vector, noise, Matrix
A = sys.argv[sys.argv.index('--') + 1:]
OUT, PCT, SPP, LAYERS = os.path.abspath(A[0]), int(A[1]), int(A[2]), A[3].split(',')
os.makedirs(OUT, exist_ok=True)
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene


def rgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)


# ---------- vat lieu ----------
def mat(name, col, rough=.6, metal=0, sss=0, bump=0, bscale=8, col2=None, cscale=3, coat=0, emit=0, snow=None, sheen=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    p = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = rgb(col)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Sheen Weight'].default_value = sheen
    if sss:
        p.inputs['Subsurface Weight'].default_value = sss
        p.inputs['Subsurface Radius'].default_value = (.5, .7, 1)
        p.inputs['Subsurface Scale'].default_value = .12
    if emit:
        p.inputs['Emission Color'].default_value = rgb(col)
        p.inputs['Emission Strength'].default_value = emit
    tc = N.new('ShaderNodeTexCoord')
    last = None
    if col2:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = cscale; n.inputs['Detail'].default_value = 6
        L.new(tc.outputs['Object'], n.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position = .36; r.color_ramp.elements[1].position = .64
        r.color_ramp.elements[0].color = rgb(col2); r.color_ramp.elements[1].color = rgb(col)
        L.new(n.outputs['Fac'], r.inputs['Fac']); last = r.outputs['Color']
        L.new(last, p.inputs['Base Color'])
    if snow is not None:  # tuyet dong tren mat huong len
        g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], s.inputs[0])
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 4
        L.new(g.outputs['Position'], n.inputs['Vector'])
        a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .9; a.inputs[2].default_value = -.45
        L.new(n.outputs['Fac'], a.inputs[0])
        b = N.new('ShaderNodeMath'); L.new(a.outputs[0], b.inputs[0]); L.new(s.outputs['Z'], b.inputs[1])
        r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = snow; r.inputs['From Max'].default_value = snow + .12
        L.new(b.outputs[0], r.inputs['Value'])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        ins = [i for i in mx.inputs if i.type == 'RGBA']
        ins[0].default_value = rgb(col); ins[1].default_value = rgb('#F4F8FF')
        if last: L.new(last, ins[0])
        L.new(r.outputs[0], mx.inputs[0])
        L.new(next(o for o in mx.outputs if o.type == 'RGBA'), p.inputs['Base Color'])
    if bump:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 8
        L.new(tc.outputs['Object'], n.inputs['Vector'])
        b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .05
        L.new(n.outputs['Fac'], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
    return m


# ---------- hinh khoi ----------
COL = None


def put(ob, m=None, parent=None, smooth=True):
    COL.objects.link(ob)
    if m: ob.data.materials.append(m)
    if parent: ob.parent = parent
    if smooth and ob.type == 'MESH':
        for f in ob.data.polygons: f.use_smooth = True
    return ob


def from_bm(bm, name, m, parent=None, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return put(bpy.data.objects.new(name, me), m, parent, smooth)


def ball(c, r, m, parent=None, rot=(0, 0, 0), seg=40):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    o = from_bm(bm, 'ball', m, parent)
    o.location = c; o.scale = r if hasattr(r, '__len__') else (r, r, r); o.rotation_euler = rot
    return o


def tube(pts, radii, m, parent=None, res=8, cyclic=False):
    cu = bpy.data.curves.new('tube', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = res
    cu.use_fill_caps = True; cu.resolution_u = 12
    s = cu.splines.new('NURBS'); s.points.add(len(pts) - 1)
    if not hasattr(radii, '__len__'): radii = [radii] * len(pts)
    for p, c, r in zip(s.points, pts, radii): p.co = (*c, 1); p.radius = r
    s.order_u = min(4, len(pts)); s.use_endpoint_u = not cyclic; s.use_cyclic_u = cyclic; s.use_smooth = True
    return put(bpy.data.objects.new('tube', cu), m, parent)


def box(c, size, m, parent=None, bevel=.03, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = from_bm(bm, 'box', m, parent, False); o.location = c; o.rotation_euler = rot
    b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.harden_normals = True
    return o


def lathe(profile, m, parent=None, seg=48):
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(t * math.tau / seg), r * math.sin(t * math.tau / seg), z)) for t in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(rings[-1]); bm.faces.new(rings[0][::-1])
    o = from_bm(bm, 'lathe', m, parent)
    return o


def stone(c, size, m, seed, n=20):
    """Tang da duc: bao loi cua cac diem ngau nhien gan mat hop + vat canh."""
    rnd = random.Random(seed); bm = bmesh.new()
    for _ in range(n):
        v = Vector([rnd.uniform(-1, 1) for _ in range(3)])
        k = max(abs(x) for x in v); v /= k
        v = v * rnd.uniform(.86, 1.0)
        if v.length > 1.45: v *= 1.45 / v.length
        bm.verts.new((v.x * size[0] / 2, v.y * size[1] / 2, v.z * size[2] / 2))
    r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[g for g in set(r['geom_interior'] + r['geom_unused']) if isinstance(g, bmesh.types.BMVert)], context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = from_bm(bm, 'stone', m, None, False); o.location = c
    b = o.modifiers.new('b', 'BEVEL'); b.width = .035; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = .2; b.harden_normals = True
    return o


def blob(parts, m, voxel=.035, smooth=10):
    """Gop nhieu elip thanh mot khoi mem (tuyet, may)."""
    bm = bmesh.new()
    for c, r in parts:
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*r, 1)))
    o = from_bm(bm, 'blob', m)
    d = o.modifiers.new('r', 'REMESH'); d.mode = 'VOXEL'; d.voxel_size = voxel; d.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5
    return o


def empty(loc=(0, 0, 0)):
    e = bpy.data.objects.new('rig', None); COL.objects.link(e); return e


# ---------- hiep si ----------
def knight(tint, tint2, pose, at, scale, turn=48):
    R = empty()
    # ph: pha chuyen dong, tz/ty: huong duoi khan, tip: ngon chum long, bob/sq: nhun va nen nguoi
    D = dict(ph=0, tz=.10 if pose == 'run' else .38, ty=1, tip=0, bob=0, sq=1) | (pose if isinstance(pose, dict) else {})
    steel = mat('steel', '#F1F5FC', .27, .82, bump=.06, bscale=14)
    steel2 = mat('steel2', '#B4BFD4', .36, .8, bump=.08, bscale=14)
    gold = mat('gold', '#FFB92E', .26, 1)
    cloth = mat('cloth', tint, .78, bump=.25, bscale=70, col2=tint2, cscale=2.4, sheen=.5)
    scarf = mat('scarf', '#FFC22E', .8, bump=.3, bscale=60, col2='#F79A1C', cscale=2, sheen=.6)
    leather = mat('leather', '#8A4F2B', .5, bump=.35, bscale=26, col2='#6B3A1E', coat=.2)
    dark = mat('visor', '#0B1226', .16, coat=1)
    eye = mat('eye', '#BFF3FF', .3, emit=2.6)
    wood = mat('wood', '#B97A43', .6, bump=.3, bscale=18, col2='#8E5528')
    H = Vector((0, 0, 1.36)); r = .56
    # mu
    ball(H, (r, r, r * .97), steel, R, seg=64)
    bm = bmesh.new(); prev = None; cen = None
    def on(x, z, k): return (x, -math.sqrt(max(0, (r + k) ** 2 - x * x - (z - H.z) ** 2)), z)
    cen = bm.verts.new(on(0, 1.29, .012))
    for q in range(1, 9):
        ring = [bm.verts.new(on(.43 * q / 8 * math.cos(i * math.tau / 48), 1.29 + (.25 * math.sin(i * math.tau / 48) - .02 * math.cos(2 * i * math.tau / 48)) * q / 8, .012 - .012 * (q / 8) ** 4)) for i in range(48)]
        for i in range(48):
            if prev: bm.faces.new((prev[i], prev[(i + 1) % 48], ring[(i + 1) % 48], ring[i]))
            else: bm.faces.new((cen, ring[(i + 1) % 48], ring[i]))
        prev = ring
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); from_bm(bm, 'visor', dark, R)
    rim = []
    for i in range(28):
        t = i * math.tau / 28; x = .435 * math.cos(t); z = 1.29 + .255 * math.sin(t) - .02 * math.cos(2 * t)
        rim.append((x, -math.sqrt(max(.0, (r + .005) ** 2 - x * x - (z - H.z) ** 2)), z))
    tube(rim, .042, gold, R, cyclic=True)
    for s in (-1, 1):
        ball((s * .15, -.552, 1.30), (.062, .025, .112), eye, R, rot=(0, 0, s * .27))
        ball((s * r * .985, .02, 1.34), (.05, .13, .13), gold, R)
        ball((s * r * 1.04, .02, 1.34), (.04, .06, .06), steel2, R)
    tube([(0, -(r + .012) * math.cos(a), H.z + (r * .97 + .012) * math.sin(a)) for a in [math.radians(x) for x in range(34, 176, 12)]],
         [.05] * 12, gold, R)
    # chum long: nhieu soi bung ra sau
    ball((0, .02, H.z + .57), (.085, .085, .07), gold, R)
    rnd = random.Random(3)
    for k in range(13):
        sx = (k - 6) / 6; up = .50 - .20 * abs(sx) + rnd.uniform(-.04, .04); back = .62 + rnd.uniform(-.08, .1)
        tube([(0, .02, H.z + .58), (sx * .07, .05, H.z + .62 + up * .7), (sx * .15, .28, H.z + .64 + up), (sx * .20, .28 + back * .6, H.z + .50 + up * .75), (sx * .2, .30 + back, H.z + .22 + up * .5 + D['tip'] + .05 * math.sin(D['ph'] + k * .4))],
             [.035, .075, .098, .075, .006], cloth, R)
    # than
    lathe([(.02, .30), (.36, .32), (.385, .36), (.35, .48), (.30, .62), (.27, .76), (.22, .88), (.1, .92)], cloth, R)
    for i in range(9):  # gau ao
        a = i * math.tau / 9; ball((.35 * math.cos(a), .35 * math.sin(a), .345), (.10, .10, .07), cloth, R)
    tube([(.338 * math.cos(t * math.tau / 16), .338 * math.sin(t * math.tau / 16), .545) for t in range(16)], .042, leather, R, cyclic=True)
    box((0, -.36, .545), (.15, .05, .12), gold, R, .02)
    ball((0, -.17, .76), (.2, .13, .15), steel, R)
    # khan
    for dz, rr, w in ((.905, .255, .088), (.965, .225, .07)):
        tube([(rr * math.cos(t * math.tau / 12), rr * math.sin(t * math.tau / 12) * 1.02, dz + .02 * math.sin(t * 2.2)) for t in range(12)], w, scarf, R, cyclic=True)
    for side, ln, ph in ((.10, 1.0, 0), (-.06, .78, 1.3)):
        bm = bmesh.new(); rows = []
        for i in range(15):
            u = i / 14; y = .22 + u * ln * D['ty']; z = .95 + .13 * math.sin(u * 5.2 + ph - D['ph']) * (0.3 + u) + D['tz'] * u
            w = .085 + .05 * u
            rows.append([bm.verts.new((side + k * w + .05 * math.sin(u * 4 + ph), y, z + k * .05)) for k in (-1, 0, 1)])
        for a, b in zip(rows, rows[1:]):
            for k in (0, 1): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
        o = from_bm(bm, 'tail', scarf, R)
        o.modifiers.new('t', 'SOLIDIFY').thickness = .035
        q = o.modifiers.new('s', 'SUBSURF'); q.render_levels = 2
    # cuon day leo nui deo cheo lung
    for k in range(3):
        tube([((.17 + k * .0) * math.cos(t * math.tau / 12) + .02, .36 + k * .045, .64 + .19 * math.sin(t * math.tau / 12)) for t in range(12)], .027, wood, R, cyclic=True)
    P = pose if isinstance(pose, dict) else {
        'run': dict(lk=(.17, -.33, .40), lf=(.17, -.50, .13), lr=-.3, rk=(-.16, .10, .20), rf=(-.16, .46, .30), rr=1.0,
                    le=(.44, .24, .62), lh=(.40, .36, .84), re=(-.50, -.22, .56), rh=(-.50, -.46, .50), lean=.14, pick=(1.2, 0, -.15)),
        'jump': dict(lk=(.19, -.36, .34), lf=(.18, -.26, .06), lr=.35, rk=(-.18, -.10, .16), rf=(-.18, .26, .02), rr=.95,
                     le=(.52, .06, .96), lh=(.62, -.10, 1.20), re=(-.52, -.14, .92), rh=(-.80, -.16, 1.02), lean=.05, pick=(-.1, -.6, .2)),
    }[pose]
    for s, k, f, rx in ((1, P['lk'], P['lf'], P['lr']), (-1, P['rk'], P['rf'], P['rr'])):
        tube([(s * .15, 0, .40), k, k, f], [.125, .12, .11, .10], steel2, R)
        ball(k, .115, steel, R)
        F = empty(); F.parent = R; F.location = f; F.rotation_euler = (rx, 0, 0)
        ball((0, 0, .03), (.125, .13, .14), leather, F); ball((0, -.11, -.035), (.13, .20, .085), leather, F)
        tube([(.125 * math.cos(t * math.tau / 10), .13 * math.sin(t * math.tau / 10), .115) for t in range(10)], .04, scarf, F, cyclic=True)
        ball((0, -.06, -.095), (.125, .22, .028), dark, F)
    for s, e, h in ((1, P['le'], P['lh']), (-1, P['re'], P['rh'])):
        tube([(s * .27, 0, .80), e, e, h], [.10, .09, .085, .085], cloth, R)
        ball((s * .325, 0, .815), (.175, .175, .155), steel, R)
        tube([(s * .325 + .165 * math.cos(t * math.tau / 12), .165 * math.sin(t * math.tau / 12), .775) for t in range(12)], .022, gold, R, cyclic=True)
        ball(h, .125, leather, R)
    # riu leo nui
    K = empty(); K.parent = R; K.location = P['rh']; K.rotation_euler = P['pick']
    tube([(0, 0, -.28), (0, 0, .1), (0, 0, .55)], .036, wood, K)
    tube([(0, 0, .42), (0, 0, .62)], .055, gold, K)
    tube([(0, -.40, .42), (0, -.22, .54), (0, 0, .56), (0, .17, .55), (0, .26, .53)], [.008, .05, .065, .055, .05], steel, K)
    R.rotation_euler = (P['lean'], 0, math.radians(turn)); R.scale = (scale / D['sq'] ** .5, scale / D['sq'] ** .5, scale * D['sq']); R.location = (at[0], at[1], at[2] + D['bob'] * scale)
    return R


# ---------- dia hinh ----------
def pine(at, h, m, trunk, seed):
    rnd = random.Random(seed); E = empty()
    tube([(0, 0, -.1), (0, 0, h * .5)], [h * .06, h * .035], trunk, E)
    n = 6
    for k in range(n):
        u = k / (n - 1); z = h * (.16 + .68 * u); rad = h * (.30 - .23 * u); hh = h * (.30 - .06 * u); sp = 11
        bm = bmesh.new(); top = bm.verts.new((0, 0, z + hh)); ph = rnd.uniform(0, 6)
        def ring(f, lift, jag):
            vs = []
            for i in range(sp * 2):
                a = ph + i * math.pi / sp; q = rad * f * (1 + (jag if i % 2 == 0 else -jag) + rnd.uniform(-.04, .04))
                vs.append(bm.verts.new((q * math.cos(a), q * math.sin(a), z + hh * lift - (h * .022 if i % 2 == 0 else 0) * f)))
            return vs
        rs = [ring(.32, .62, .02), ring(.68, .24, .08), ring(1.0, 0, .16), ring(.72, .04, .1), ring(.15, .22, 0)]
        c = len(rs[0])
        for i in range(c): bm.faces.new((top, rs[0][i], rs[0][(i + 1) % c]))
        for a, b in zip(rs, rs[1:]):
            for i in range(c): bm.faces.new((a[i], b[i], b[(i + 1) % c], a[(i + 1) % c]))
        o = from_bm(bm, 'tier', m, E); o.modifiers.new('s', 'SUBSURF').render_levels = 2
    E.location = at; E.rotation_euler = (rnd.uniform(-.05, .05), rnd.uniform(-.05, .05), rnd.uniform(0, 6))
    return E


def ledge(x0, x1, top, depth, M, seed, taper=.5):
    """Be da: tuyet day tren mat, da tang xep duoi, bang nhu ria."""
    rnd = random.Random(seed); w = x1 - x0; z = top - .12; row = 0; total = 0
    while total < depth:
        rh = rnd.uniform(.55, .85); u = total / depth; inset = taper * w * .5 * (u ** 1.5); x = x0 + inset + .05; e = x1 - inset - .05
        while x < e - .1:
            bw = min(rnd.uniform(.6, 1.15), e - x)
            if e - x - bw < .35: bw = e - x
            d = 1.5 - .5 * u + rnd.uniform(-.15, .15)
            stone((x + bw / 2, .25 + rnd.uniform(-.06, .06), z - rh / 2), (bw * 1.22, d, rh * 1.28), M['rock'] if rnd.random() < .7 else M['rock2'], rnd.random())
            x += bw
        z -= rh; total += rh * .95; row += 1
    stone(((x0 + x1) / 2, .35, top - .12 - depth * .42), (w * .8 * (1 - taper * .35), .9, depth * .8), M['rock2'], seed, 40)
    parts = [((x0 + w * (i + .5) / 9, .28, top - .13), (w / 9 * .95, .86, .13)) for i in range(9)]
    x = x0 - .02
    while x < x1 + .02:
        q = rnd.choice([.11, .14, .18, .24, .34]) * rnd.uniform(.85, 1.15)
        parts.append(((x, -.47 + rnd.uniform(-.04, .04), top - .13 - q * .42), (.10 + q * .55, .15, q)))
        x += (.10 + q * .55) * rnd.uniform(.75, 1.15)
    for xe in (x0, x1): parts += [((xe, .1 + .25 * i, top - .17), (.17, .25, .16)) for i in range(-2, 4)]
    for _ in range(int(w * 1.6)): parts.append(((rnd.uniform(x0 + .2, x1 - .2), rnd.uniform(.65, 1.0), top - .03), (rnd.uniform(.2, .45), .22, rnd.uniform(.08, .2))))
    blob(parts, M['snow'], .03, 16)
    x = x0 + .1
    while x < x1 - .1:
        ln = rnd.uniform(.12, .42)
        tube([(x, -.50, top - .26), (x, -.50, top - .28 - ln * .5), (x, -.50, top - .3 - ln)], [.042, .028, .002], M['ice'])
        x += rnd.uniform(.09, .42)


def bridge(x0, x1, top, M, seed):
    rnd = random.Random(seed); n = round((x1 - x0) / .28); w = (x1 - x0) / n
    for i in range(n):
        box((x0 + w * (i + .5), .1 + rnd.uniform(-.05, .05), top - .07 + rnd.uniform(-.012, .012)), (w * .9, 1.0, .12), M['wood'], None, .025, (rnd.uniform(-.02, .02), rnd.uniform(-.03, .03), rnd.uniform(-.03, .03)))
    for y in (-.28, .45): box(((x0 + x1) / 2, y, top - .19), (x1 - x0 - .1, .13, .13), M['wood2'], None, .03)
    for x in (x0 + .12, x1 - .12):
        box((x, .52, top + .05), (.13, .13, .62), M['wood2'], None, .03)
        blob([((x, .52, top + .38), (.1, .1, .06))], M['snow'], .02, 3)
        tube([(x, .52, top + .3), (x + (.06 if x < (x0 + x1) / 2 else -.06), .5, top + 1.4), (x, .6, top + 7)], .022, M['rope'])
    tube([(x0 + .12, .52, top + .27), ((x0 + x1) / 2, .5, top + .12), (x1 - .12, .52, top + .27)], .026, M['rope'])
    blob([((x0 + (x1 - x0) * t, .22 + rnd.uniform(-.1, .2), top - .005), (rnd.uniform(.12, .26), rnd.uniform(.12, .25), .045)) for t in (.12, .3, .34, .68, .88)], M['snow'], .018, 5)


def crystal(c, M, seed, s=1):
    rnd = random.Random(seed)
    for k in range(6):
        h = rnd.uniform(.22, .62) * s; r = h * .2; bm = bmesh.new()
        bmesh.ops.create_cone(bm, segments=6, radius1=r * .75, radius2=r, depth=h * .7, cap_ends=True)
        t = bm.verts.new((0, 0, h * .62)); up = [v for v in bm.verts if v.co.z > h * .3 and v is not t]
        up.sort(key=lambda v: math.atan2(v.co.y, v.co.x))
        for i in range(6): bm.faces.new((up[i], up[(i + 1) % 6], t))
        o = from_bm(bm, 'cry', M['crystal'], None, False)
        o.location = (c[0] + rnd.uniform(-.2, .2) * s, c[1] + rnd.uniform(-.12, .12), c[2] + h * .25); o.rotation_euler = (rnd.uniform(-.45, .3), rnd.uniform(-.5, .5), rnd.uniform(0, 6))
        b = o.modifiers.new('b', 'BEVEL'); b.width = .008; b.segments = 2
    l = bpy.data.lights.new('cg', 'POINT'); l.energy = 14 * s; l.color = (.25, .75, 1); l.shadow_soft_size = .15
    o = put(bpy.data.objects.new('cg', l)); o.location = (c[0], c[1] - .35, c[2] + .35)


def lantern(x, y, top, M):
    tube([(x, y, top - .1), (x, y, top + .75), (x + .02, y, top + 1.12), (x + .2, y - .02, top + 1.2), (x + .34, y - .03, top + 1.12)], [.05, .045, .04, .035, .03], M['wood2'])
    c = (x + .34, y - .03, top + .90)
    ball(c, (.085, .085, .11), M['flame'])
    for dz, r in ((.13, .12), (-.13, .105)): box((c[0], c[1], c[2] + dz), (r * 1.7, r * 1.7, .045), M['iron'], None, .015)
    for a in range(4): q = a * math.pi / 2 + .785; tube([(c[0] + .115 * math.cos(q), c[1] + .115 * math.sin(q), c[2] - .12), (c[0] + .115 * math.cos(q), c[1] + .115 * math.sin(q), c[2] + .12)], .011, M['iron'])
    blob([((c[0], c[1], c[2] + .18), (.12, .12, .05))], M['snow'], .02, 3)
    l = bpy.data.lights.new('lg', 'POINT'); l.energy = 32; l.color = (1, .55, .18); l.shadow_soft_size = .12
    o = put(bpy.data.objects.new('lg', l)); o.location = (c[0], c[1] - .2, c[2])


# ---------- phong nen ----------
def backdrop():
    def ridged(p, o=6): return noise.ridged_multi_fractal(p, .95, 2.1, o, 1.0, 2.0)
    # (x, y, cao, ban kinh)
    peaks = [(22, 104, 52, 44), (-40, 118, 42, 40), (62, 124, 36, 38), (-10, 136, 30, 32), (-74, 110, 30, 32), (92, 104, 30, 30), (-6, 84, 13, 22), (48, 78, 17, 22), (-46, 78, 15, 22)]
    nx, ny = 640, 420; bm = bmesh.new(); vs = []
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx):
            x = -95 + 190 * i / (nx - 1); h = 0; p = Vector((x * .045, y * .045, 1.7))
            wx = x + 5 * noise.noise(p * 1.7); wy = y + 5 * noise.noise(p * 1.7 + Vector((9, 4, 2)))
            rg = ridged(Vector((wx * .05, wy * .05, .3)))
            for a, b, H, R in peaks:
                d = math.hypot(wx - a, (wy - b) * 1.05) / R
                if d < 1: h = max(h, H * (1 - d) ** 1.25 * (.72 + .24 * rg))
            vs.append(bm.verts.new((x, y, h + .7 * noise.noise(p * 5) + .95 * (ridged(p * 5, 5) - 1) * min(1, h / 8))))
    for j in range(ny - 1):
        for i in range(nx - 1):
            k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    m = haze_mat('#6A76A8', '#535D90', '#FFFFFF', .56)
    from_bm(bm, 'mount', m)
    cl = haze_mat('#FFFFFF', '#FFFFFF', None, 0, .55)
    rnd = random.Random(11)
    for row, (y, z, n, s) in enumerate([(100, 11, 10, 11), (80, 9, 10, 9), (60, 7.2, 10, 6.6), (42, 6.2, 10, 4.6)]):
        for k in range(n):
            cx = -y * .85 + y * 1.7 * (k + rnd.uniform(.1, .9)) / n; parts = []
            for _ in range(44):
                a = rnd.uniform(-1, 1); r = s * rnd.choice([.1, .14, .18, .24, .36]) * rnd.uniform(.9, 1.2) * (1.15 - .5 * abs(a))
                parts.append(((cx + a * s * 1.35, y + rnd.uniform(-1, 1) * s * .3, z + s * rnd.uniform(-.1, .42) * (1 - a * a * .7)), (r * 1.25, r, r * .85)))
            blob(parts, cl, s * .028, 5)


def haze_mat(col, col2, snow, thr, base_mix=0):
    m = mat('hz', col, .85, col2=col2, cscale=.12, snow=None)
    nt = m.node_tree; N, L = nt.nodes, nt.links
    p = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    if snow:
        g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], s.inputs[0])
        pz = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], pz.inputs[0])
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .35; n.inputs['Detail'].default_value = 8; L.new(g.outputs['Position'], n.inputs['Vector'])
        e = N.new('ShaderNodeMath'); e.operation = 'MULTIPLY_ADD'; e.inputs[1].default_value = .12; e.inputs[2].default_value = -.06; L.new(n.outputs['Fac'], e.inputs[0])
        a = N.new('ShaderNodeMath'); L.new(e.outputs[0], a.inputs[0]); L.new(s.outputs['Z'], a.inputs[1])
        hh = N.new('ShaderNodeMath'); hh.operation = 'MULTIPLY_ADD'; hh.inputs[1].default_value = .004; L.new(pz.outputs['Z'], hh.inputs[0]); L.new(a.outputs[0], hh.inputs[2])
        r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = thr; r.inputs['From Max'].default_value = thr + .07; L.new(hh.outputs[0], r.inputs['Value'])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ins = [i for i in mx.inputs if i.type == 'RGBA']
        src = p.inputs['Base Color'].links[0].from_socket; L.new(src, ins[0]); ins[1].default_value = rgb(snow); L.new(r.outputs[0], mx.inputs[0])
        L.new(next(o for o in mx.outputs if o.type == 'RGBA'), p.inputs['Base Color'])
    cam = N.new('ShaderNodeCameraData'); r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 25; r.inputs['From Max'].default_value = 175
    r.inputs['To Min'].default_value = base_mix * .4; r.inputs['To Max'].default_value = .80; L.new(cam.outputs['View Distance'], r.inputs['Value'])
    gp = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(gp.outputs['Position'], sp.inputs[0])
    ramp = N.new('ShaderNodeValToRGB'); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value = 55; L.new(sp.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs[0], ramp.inputs['Fac'])
    ramp.color_ramp.elements[0].color = rgb('#FFD2B8'); ramp.color_ramp.elements[1].color = rgb('#A9C3F2')
    em = N.new('ShaderNodeEmission'); L.new(ramp.outputs['Color'], em.inputs['Color'])
    ms = N.new('ShaderNodeMixShader'); L.new(r.outputs[0], ms.inputs[0]); L.new(p.outputs[0], ms.inputs[1]); L.new(em.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], out.inputs['Surface'])
    return m


# ---------- dung canh ----------
def coll(name):
    global COL
    COL = bpy.data.collections.new(name); SC.collection.children.link(COL); return COL


def sun(name, energy, col, d, angle=.06):
    l = bpy.data.lights.new(name, 'SUN'); l.energy = energy; l.color = rgb(col)[:3]; l.angle = angle
    o = put(bpy.data.objects.new(name, l)); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); return o


def camera(ortho, loc, target, lens=50, scale=12.8):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); SC.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    c.clip_end = 600
    if ortho: c.type = 'ORTHO'; c.ortho_scale = scale
    else: c.lens = lens
    return o


def world(stops, strength):
    w = bpy.data.worlds.new('w'); w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; N.clear()
    g = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Generated'], s.inputs[0])
    r = N.new('ShaderNodeValToRGB'); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -.3; mr.inputs['From Max'].default_value = .7
    L.new(s.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs[0], r.inputs['Fac'])
    e = r.color_ramp.elements
    e[0].position, e[0].color = stops[0][0], rgb(stops[0][1]); e[1].position, e[1].color = stops[-1][0], rgb(stops[-1][1])
    for p, c in stops[1:-1]: e.new(p).color = rgb(c)
    b = N.new('ShaderNodeBackground'); b.inputs['Strength'].default_value = strength; o = N.new('ShaderNodeOutputWorld')
    L.new(r.outputs[0], b.inputs[0]); L.new(b.outputs[0], o.inputs[0]); return w


r = SC.render
r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, PCT
r.image_settings.file_format = 'PNG'; r.threads_mode = 'FIXED'; r.threads = 12
SC.cycles.samples = SPP; SC.cycles.use_denoising = True; SC.cycles.max_bounces = 6; SC.cycles.use_adaptive_sampling = True
dev = 'CPU'
try:
    if os.environ.get('CYCLES_CPU'): raise RuntimeError('CYCLES_CPU set')  # GTX 1650 doi khi loi "Illegal address" CUDA va hong ca tien trinh
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try: pr.compute_device_type = t
        except TypeError: continue
        pr.get_devices()
        if any(d.type == t for d in pr.devices):
            for d in pr.devices: d.use = d.type == t
            SC.cycles.device = 'GPU'; dev = t; break
except Exception as ex: print('gpu', ex)
print('DEVICE', dev)
vt = [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items]
for v in ('Khronos PBR Neutral', 'Standard'):
    try: SC.view_settings.view_transform = v; break
    except TypeError: pass
print('VIEW', SC.view_settings.view_transform)


def shoot(name, transparent):
    r.film_transparent = transparent; r.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    r.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('SAVED', name)


if 'bg' in LAYERS:
    c = coll('bg'); backdrop()
    L1 = sun('key', 5.2, '#FFB070', (.86, .42, -.36)); L2 = sun('fill', .7, '#8FB4FF', (-.5, .6, -.6), .5)
    SC.world = world([(0, '#FFC9A0'), (.31, '#FFD3B0'), (.40, '#F7C3C4'), (.56, '#A9C1F0'), (.85, '#4E8BDD')], .95)
    SC.camera = camera(False, (0, 0, 15), (0, 100, 24), 34)
    shoot('bg', False)
    for o in list(c.objects): bpy.data.objects.remove(o)

if {'terrain', 'chars', 'hero'} & set(LAYERS):
    lights = coll('lights')
    sun('key', 3.5, '#FFDDB5', (.62, .62, -.62), .08); sun('rim', 3.2, '#FFA868', (-.75, -.75, -.25), .1); sun('cool', .8, '#8DB6FF', (-.6, .5, -.2), .6)
    SC.world = world([(0, '#8C9CCB'), (.3, '#FFD0AE'), (.5, '#BBD2FA'), (1, '#8DB9F2')], .72)
    t = math.radians(9); SC.camera = camera(True, (6.4, -30 * math.cos(t), 3.6 + 30 * math.sin(t)), (6.4, 0, 3.6))
    sun('front', .9, '#FFF1E0', (-.35, .8, -.35), .5)
    chars = coll('chars')
    hero = knight('#1677F2', '#0A52C4', 'run', (9.95, -.05, 3.49), .90)
    knight('#F58A1F', '#D9640E', 'run', (2.45, -.05, 1.41), .74)
    knight('#8B5CF6', '#6436D6', 'jump', (6.75, -.05, 2.98), .74)
    if 'terrain' in LAYERS:
        ter = coll('terrain')
        M = dict(rock=mat('rock', '#A3A9C4', .8, bump=.7, bscale=5, col2='#757FA3', cscale=1.6, snow=.66), rock2=mat('rock2', '#B9B6CB', .8, bump=.7, bscale=5, col2='#8B8DAE', cscale=1.6, snow=.66),
                 snow=mat('snow', '#F7FAFF', .55, sss=.35, bump=.12, bscale=9), ice=mat('ice', '#BFE6FF', .08, sss=.5, coat=1), wood=mat('w1', '#C08548', .65, bump=.5, bscale=12, col2='#8F5A2C', cscale=4),
                 wood2=mat('w2', '#7E4C29', .7, bump=.5, bscale=12, col2='#5D361B'), rope=mat('rope', '#D9B987', .9, bump=.5, bscale=40), crystal=mat('cry', '#4FC9FF', .08, coat=1, emit=.5), flame=mat('fl', '#FFB347', .4, emit=3), iron=mat('iron', '#2B3350', .4, .8))
        needles = mat('pine', '#2F8A5E', .8, col2='#1F6A4C', cscale=6, snow=.70, bump=.3, bscale=30); trunk = M['wood2']
        ledge(-.6, 4.6, 1.4, 1.6, M, 21, .05); ledge(8.4, 12.0, 3.48, 2.3, M, 34, .7); ledge(.9, 4.1, 5.6, 1.1, M, 55, .6)
        bridge(5.4, 7.6, 2.42, M, 3); bridge(5.2, 7.4, 4.58, M, 5)
        for (x, y, z, h) in ((.35, .7, 1.35, 2.1), (1.15, .95, 1.35, 1.5), (3.95, .85, 1.35, 1.25), (11.45, .8, 3.42, 1.9), (10.85, 1.0, 3.42, 1.25), (1.35, .75, 5.5, .95), (3.75, .8, 5.5, .8)): pine((x, y, z), h, needles, trunk, int(x * 100))
        crystal((4.25, -.15, 1.4), M, 2, 1.25); crystal((8.75, .5, 3.45), M, 4, 1.35)
        lantern(3.05, .45, 1.4, M); lantern(8.95 + .25, .65, 3.45, M)
        for i, (x, z, s) in enumerate([(1.75, 1.42, .3), (11.75, 3.5, .28), (2.6, 5.62, .24)]): stone((x, .15, z), (s * 1.4, s, s), M['rock2'], 90 + i)
        for o in chars.objects: o.visible_camera = False
        shoot('terrain', True)
        ter.hide_render = True
        for o in chars.objects: o.visible_camera = True
    if 'chars' in LAYERS: shoot('chars', True)
    if 'hero' in LAYERS:
        for o in chars.objects:
            q = o
            while q.parent: q = q.parent
            o.hide_render = q is not hero
        SC.camera = camera(True, (10.0, -30 * math.cos(t), 4.4 + 30 * math.sin(t)), (10.0, 0, 4.4), scale=2.9)
        r.resolution_x = r.resolution_y = 1200
        shoot('hero', True)

if 'icons' in LAYERS:
    coll('ic'); sun('key', 4, '#FFF0DC', (.5, .75, -.6), .1); sun('rim', 3, '#FFA868', (-.8, -.5, -.2), .1)
    SC.world = world([(0, '#8C9CCB'), (.3, '#FFD0AE'), (.5, '#D6E3FB'), (1, '#8DB9F2')], .9)
    r.resolution_x = r.resolution_y = 256; r.resolution_percentage = 100; r.film_transparent = True
    SC.camera = camera(True, (0, -10, .6), (0, 0, 0), scale=2.5)
    gold = mat('g', '#FFB92E', .25, 1); steel = mat('s', '#F1F5FC', .25, .82); blue = mat('b', '#1677F2', .22, .2, coat=1); rope = mat('r', '#E0B070', .8, bump=.5, bscale=20); gray = mat('off', '#5C6684', .6, .2)
    def outline(k):
        half = [(0, 1.02), (.45, .92), (.86, .80), (.86, .1), (.72, -.42), (.38, -.82), (0, -1.06)]
        return [(x * k, z * k) for x, z in half] + [(-x * k, z * k) for x, z in half[-2:0:-1]]
    def plate(k, y, m, th):
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z)) for x, z in outline(k)]); f.normal_update()
        e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, th, 0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm, 'p', m, None, False)
        b = o.modifiers.new('b', 'BEVEL'); b.width = .09; b.segments = 5; b.limit_method = 'ANGLE'; b.harden_normals = True; return o
    def star(m):
        bm = bmesh.new(); c = bm.verts.new((0, -.36, .04)); v = [bm.verts.new((q * math.sin(i * math.pi / 5), -.2, .04 + q * math.cos(i * math.pi / 5))) for i, q in enumerate([.46, .2] * 5)]
        for i in range(10): bm.faces.new((c, v[i], v[(i + 1) % 10]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return from_bm(bm, 'st', m, None, False)
    A1 = [plate(1.04, 0, gold, .3), plate(.84, -.16, blue, .3), star(steel)]
    shoot('shield', True)
    for o, m in zip(A1, (gray, mat('o2', '#3B4564', .7), mat('o3', '#5C6684', .7))): o.data.materials[0] = m
    shoot('shield-off', True)
    for o in A1: o.hide_render = True
    tube([(0, 0, .72), (0, 0, .2), (0, 0, -.55)], .12, steel)
    for a in (0, math.pi, -math.pi / 2):
        cx, cy = math.cos(a), math.sin(a)
        tube([(0, 0, -.35), (cx * .12, cy * .12, -.9), (cx * .72, cy * .72, -.9), (cx * .86, cy * .86, -.2), (cx * .80, cy * .80, .02)], [.11, .12, .11, .08, .01], steel)
    tube([(.2 * math.cos(t * math.tau / 10), 0, .88 + .2 * math.sin(t * math.tau / 10)) for t in range(10)], .06, gold, cyclic=True)
    tube([(0, 0, .3), (0, 0, .5)], .17, gold)
    tube([(0, -.02, .72), (.3, -.1, .95), (.75, 0, .7), (.6, .1, .3), (.95, .1, .45), (1.1, 0, 1.2)], .06, rope)
    shoot('hook', True)
