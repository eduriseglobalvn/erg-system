"""Ton Ngo Khong cua rieng minh, nhin tu sau lung: long vang nau, kim co co long tri, khan do, ao vang, vay da ho, quan do, ung den, gay sat sau lung.
Hinh tuong lay tu Tay Du Ky, tu dung toan bo, khong theo phim hay game nao. Goi bang exec() tu scene.py.
Quay lung ve may quay (may o phia -y, vach o phia +y). 1 don vi = 100 px game."""
UPPER, FORE, THIGH, SHIN = .62, .62, .42, .42; SHOULDER = Vector((.36, 0, .98)); HIP_ = Vector((.2, 0, .06))


def fur_mat(name, root, red):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); h = N.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'
    hi = N.new('ShaderNodeHairInfo'); rp = N.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position, e[0].color = 0, rgb(root); e[1].position, e[1].color = 1, rgb(red); mid = e.new(.4); mid.color = rgb('#A8481A'); L.new(hi.outputs['Intercept'], rp.inputs['Fac']); L.new(rp.outputs[0], h.inputs['Color'])
    for k, v in (('Roughness', .34), ('Radial Roughness', .62), ('Random Color', .12), ('Random Roughness', .15), ('Coat', .05)):
        if k in h.inputs: h.inputs[k].default_value = v
    L.new(h.outputs[0], out.inputs['Surface']); return m


def blob(items, m, voxel=.03, bump=.012, smooth=9, grain=.3):
    """Gop nhieu qua bau duc thanh mot khoi lien: (tam, (rx, ry, rz)[, ma tran quay])."""
    bm = bmesh.new()
    for it in items:
        T = Matrix.Translation(it[0]) @ (it[2].to_4x4() if len(it) > 2 else Matrix()) @ Matrix.Diagonal((*it[1], 1)); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1, matrix=T)
    o = from_bm(bm, 'blob', m); d = o.modifiers.new('r', 'REMESH'); d.mode = 'VOXEL'; d.voxel_size = voxel; d.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.iterations = smooth; q.factor = .5
    t = bpy.data.textures.new('b', 'CLOUDS'); t.noise_scale = grain; q = o.modifiers.new('d', 'DISPLACE'); q.texture = t; q.texture_coords = 'GLOBAL'; q.strength = bump; return o


def fur(o, n, length, flow, m, lift=.5, seed=1, where=None, wild=.07, thick=.0026):
    """Long dai: moi soi moc nghieng theo flow(diem) roi ru xuong. length: so, hoac ham cua diem."""
    import bisect
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); M4 = o.matrix_world; rnd = random.Random(seed); tri = []; cum = []; a = 0
    for t in me.loop_triangles:
        if where and not where(M4 @ (sum((me.vertices[k].co for k in t.vertices), Vector()) / 3)): continue
        a += t.area; tri.append(t); cum.append(a)
    K = 8; pos, rad = [], []; made = 0
    for _ in range(n):
        t = tri[min(len(tri) - 1, bisect.bisect(cum, rnd.random() * a))]; u, v = sorted((rnd.random(), rnd.random())); w = (u, v - u, 1 - v); vs = [me.vertices[k] for k in t.vertices]
        q = M4 @ sum((x.co * k for x, k in zip(vs, w)), Vector()); nr = sum((x.normal * k for x, k in zip(vs, w)), Vector()).normalized(); clump = Vector([noise.noise(q * 3.2 + Vector((k * 9, 0, seed))) for k in range(3)]) * .42
        f = flow(q) + clump; f = (f - nr * min(0, f.dot(nr))).normalized(); ln = (length(q) if callable(length) else length) * rnd.uniform(.7, 1.1); jit = Vector([rnd.gauss(0, wild) for _ in range(3)])
        for k in range(K):
            s = k / (K - 1); pos += q[:]; rad.append(thick * (1 - .85 * s)); q = q + (nr * lift * (1 - s) ** 1.5 + f * (.55 + .6 * s) + jit * s + Vector((0, 0, -.25 * s))).normalized() * ln / (K - 1)
        made += 1
    hc = bpy.data.hair_curves.new('fur'); hc.add_curves([K] * made); hc.points.foreach_set('position', pos); hc.points.foreach_set('radius', rad); hc.materials.append(m); COL.objects.link(bpy.data.objects.new('fur', hc)); ev.to_mesh_clear()


def along(a, b, n, ra, rb, belly=0):
    a, b = Vector(a), Vector(b); return [(a.lerp(b, i / n), (ra + (rb - ra) * i / n + belly * math.sin(math.pi * i / n),) * 3) for i in range(n + 1)]


def frame(d):
    """He truc co z doc theo d, y huong vao vach."""
    z = Vector(d).normalized(); x = Vector((0, 1, 0)).cross(z); x = x.normalized() if x.length > 1e-3 else Vector((1, 0, 0)); return Matrix((x, z.cross(x), z)).transposed()


def loft(rows, R, m, thick=.014, seg=96, sub=5):
    """Vai: noi cac vong (tam, rx, ry, do sau nep, so nep, lech) thanh ong, nep gap chay doc."""
    f = []
    for a, b in zip(rows, rows[1:]):
        for i in range(sub):
            t = i / sub; t = t * t * (3 - 2 * t); f.append((Vector(a[0]).lerp(Vector(b[0]), i / sub), *[a[k] + (b[k] - a[k]) * t for k in (1, 2, 3)], a[4], a[5] + (b[5] - a[5]) * i / sub))
    f.append((Vector(rows[-1][0]), *rows[-1][1:])); bm = bmesh.new(); rings = []
    for c, rx, ry, amp, n, ph in f:
        ring = []
        for k in range(seg):
            t = math.tau * k / seg; e = 1 + amp * (math.sin(n * t + ph) + .5 * math.sin((2 * n + 1) * t + ph * 1.7)); ring.append(bm.verts.new(c + R @ Vector((rx * e * math.cos(t), ry * e * math.sin(t), 0))))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm, 'loft', m); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; q.offset = 0; q = o.modifiers.new('s', 'SMOOTH'); q.iterations = 2; return o


def tiger():
    m = mat('tiger', '#E8923A', .8, sheen=.4); N, L = m.node_tree.nodes, m.node_tree.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); g = N.new('ShaderNodeNewGeometry'); w = N.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 2.3; w.inputs['Distortion'].default_value = 7; w.inputs['Detail'].default_value = 2; w.inputs['Detail Scale'].default_value = 1.3
    c = N.new('ShaderNodeValToRGB'); e = c.color_ramp.elements; e[0].position, e[0].color = .20, rgb('#2A1710'); e[1].position, e[1].color = .30, rgb('#EE9C40'); e.new(.8).color = rgb('#F6BE6A'); L.new(g.outputs['Position'], w.inputs['Vector']); L.new(w.outputs['Fac'], c.inputs['Fac']); L.new(c.outputs[0], p.inputs['Base Color']); return m


def hand(w, d, side, grip, M_):
    """Ban tay thon: mu tay huong ra may quay, ngon om vao vach. side: +1 ngon cai ben phai."""
    d = Vector(d).normalized(); wall = Vector((0, 1, 0)); x = d.cross(wall).normalized() * -1; x = x if x.x > 0 or abs(x.x) < 1e-3 else x
    R = Matrix((x, wall, d)).transposed(); G = [(w - d * .05, (.05, .045, .08), R), (w + d * .06, (.072, .048, .085), R), (w + d * .135, (.086, .044, .06), R)]
    def finger(p, r0, r1):
        n = 8
        for (a, b), k in zip(zip(p, p[1:]), range(3)):
            for i in range(n): q = (k + i / n) / 3; G.append((a.lerp(b, i / n), (r0 + (r1 - r0) * q + .0025 * abs(math.cos(q * math.pi * 3)),) * 3))
        G.append((p[-1], (r1,) * 3))
    for i in range(4):
        u = i if side > 0 else 3 - i; b = w + d * (.165 + (.0, .014, .012, -.006)[u]) + x * (-.066 + i * .044); ln = (.165, .19, .18, .14)[u]; sp = x * (-.5 + i / 3) * ({True: .14, False: .5}.get(grip, .3))
        p = {True: ((.9, -.12, .42), (1.05, .25, .72), (.82, .85, 1)), 'half': ((.97, -.05, .4), (1.03, .18, .72), (.95, .55, 1)), False: ((1, 0, .37), (1, .06, .71), (1, .22, 1))}[grip]
        finger([b] + [b + (d * f + wall * g + sp) * ln * k for f, g, k in p], .0285, .0215)
    t = w + d * .03 + x * side * .05; o = .95 if not grip else .7; finger([t, t + (x * side * .75 + d * .5) * .07, t + (x * side * o + d * .85) * .115, t + (x * side * o * .95 + d * 1.0 + wall * .3) * .16], .030, .0225); blob(G, M_['skin'], .008, .001, 5)


def arm(sh, w, side, grip, M_, seed):
    """Tay ao rong toi khuyu, cang tay thon phu long, bao co tay vien vang."""
    el, w = two_bone(sh, w, UPPER, FORE, (side * .9, -.45, -.35)); sh = Vector(sh); u = (el - sh).normalized(); h = (w - el).normalized(); U, F_ = frame(u), frame(h); P = lambda t: sh + u * UPPER * t; Q = lambda t: el + h * FORE * t
    loft([(P(-.16), .07, .07, 0, 5, 0), (P(-.06), .125, .12, .02, 5, .3), (P(.2), .14, .13, .03, 5, .8), (P(.5), .122, .115, .075, 5, 1.7), (P(.78), .136, .126, .08, 5, 2.6), (P(.95), .156, .14, .06, 5, 3.2)], U, M_['robe'])
    loft([(P(.89), .150, .135, .06, 5, 3.0), (P(.97), .160, .144, .06, 5, 3.28)], U, M_['red'], .026); tube([P(.975) + U @ Vector((.162 * math.cos(t), .146 * math.sin(t), 0)) for t in [k * math.tau / 24 for k in range(24)]], .0085, M_['gold'], cyclic=True)
    o = blob(along(P(.7), el, 5, .085, .083) + along(el, w, 9, .083, .05, .012), M_['under'], .02, .004, 20); fur(o, 46000, lambda p: .075, lambda p: h * .9 + Vector((0, 0, -.1)), M_['fur'], .3, seed, lambda p: (p - w).dot(h) < -.285)
    loft([(Q(.56), .083, .078, 0, 5, 0), (Q(.75), .078, .073, 0, 5, 0), (Q(.95), .068, .063, 0, 5, 0)], F_, M_['leather'], .018)
    for t, e in ((.56, .089), (.755, .085), (.95, .074)): tube([Q(t) + F_ @ Vector((e * math.cos(a), e * .94 * math.sin(a), 0)) for a in [k * math.tau / 24 for k in range(24)]], .0125, M_['gold'], cyclic=True)
    hand(w, h, -side, grip, M_)


def leg(hip, an, side, M_, seed):
    """Quan phong bo o bap chan, ung den mui nhon, de trang."""
    kn, an = two_bone(hip, an, THIGH, SHIN, (side * 1.0, .35, .15)); hip = Vector(hip); u = (kn - hip).normalized(); h = (an - kn).normalized(); U, S_ = frame(u), frame(h); P = lambda t: hip + u * THIGH * t; Q = lambda t: kn + h * SHIN * t
    loft([(P(-.1), .12, .12, 0, 6, 0), (P(.15), .155, .15, .03, 6, .4), (P(.6), .15, .145, .045, 6, 1.0), (P(1), .145, .14, .05, 6, 1.5), (Q(.3), .145, .135, .055, 6, 2.0), (Q(.52), .115, .11, .07, 6, 2.5), (Q(.6), .085, .082, .05, 6, 2.7)], U if u.dot(h) > .98 else S_, M_['pants'])
    loft([(Q(.54), .097, .094, 0, 6, 0), (Q(.8), .084, .084, 0, 6, 0), (Q(1.02), .078, .085, 0, 6, 0)], S_, M_['boot'], .02); loft([(Q(.52), .104, .10, 0, 6, 0), (Q(.62), .101, .098, 0, 6, 0)], S_, M_['gold'], .022)
    w_ = Vector((0, 1, 0)); x = S_ @ Vector((1, 0, 0)); f = (h * .9 + w_ * .45 + Vector((side * .12, 0, 0))).normalized(); B = frame(f); blob([(an, (.079, .083, .08), B), (an + f * .09, (.082, .08, .10), B), (an + f * .19, (.079, .066, .09), B), (an + f * .275, (.056, .046, .06), B)], M_['boot'], .012, .0005, 22)
    back = Vector((0, -1, 0)); back = (back - f * back.dot(f)).normalized(); ball(an + f * .115 + back * .066, (.058, .03, .15), M_['sole'], rot=Matrix((f.cross(back) * -1, back, f)).transposed().to_euler())


def trunk(F, M_, seed=5):
    """Ao vang vai gon, dai lung do, vay da ho xoe, khan do quanh co, gay sat deo cheo."""
    P_ = lambda x, y, z: F @ Vector((x, y, z)); R = F.to_3x3(); row = lambda z, rx, ry, a=0, n=7, p=0: (P_(0, 0, z), rx, ry, a, n, p)
    prof = [(.2, .235, .2), (.34, .235, .2), (.5, .285, .22), (.66, .335, .235), (.80, .36, .23), (.92, .31, .2), (1.04, .19, .16), (1.12, .12, .12)]; G = []
    for (z0, x0, y0), (z1, x1, y1) in zip(prof, prof[1:]):
        for i in range(5): t = i / 5; G.append((P_(0, 0, z0 + (z1 - z0) * t), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .1), R))
    for e in (-1, 1): G += [(P_(e * (.14 + .03 * i), 0, .93 - .006 * i), (.15 - .006 * i, .18 - .01 * i, .13 - .004 * i), R) for i in range(7)]
    blob(G, M_['robe'], .018, .022, 26, .22)
    loft([row(.30, .27, .235, .015, 7, 0), row(.12, .315, .28, .035, 7, .5), row(-.1, .355, .32, .06, 7, 1.1), row(-.27, .385, .345, .075, 7, 1.5)], R, M_['tiger'], .022); loft([row(-.255, .383, .343, .075, 7, 1.46), row(-.285, .39, .35, .075, 7, 1.54)], R, M_['trim'], .03)
    loft([row(.24, .278, .243, .012, 9, 0), row(.31, .272, .238, .012, 9, .3), row(.38, .262, .228, .012, 9, .6)], R, M_['red'], .03)
    for z, rx, ry in ((.385, .272, .238),): tube([P_(rx * math.cos(t), ry * math.sin(t), z) for t in [k * math.tau / 32 for k in range(32)]], .011, M_['gold'], cyclic=True)
    a, b = Vector((-.40, -.30, .10)), Vector((.60, -.34, 1.50)); g = (b - a).normalized(); L_ = (b - a).length; at = lambda t: F @ (a + g * L_ * t); tube([at(0), at(.33), at(.66), at(1)], .032, M_['staff'])
    for t0, t1 in ((-.02, .13), (.87, 1.02)): tube([at(t0), at((t0 + t1) / 2), at(t1)], .042, M_['gold']); [tube([at(t), at(t + .012)], .05, M_['gold']) for t in (t0, t1 - .012)]
    loft([row(.97, .20, .18, .05, 5, 0), row(1.02, .245, .22, .06, 5, .4), row(1.08, .235, .215, .07, 5, .9), row(1.13, .18, .17, .05, 5, 1.2)], R, M_['red'], .035); loft([row(1.0, .225, .205, .07, 4, 2), row(1.05, .262, .238, .07, 4, 2.5), row(1.1, .22, .2, .06, 4, 3)], R, M_['red'], .03)
    blob([(P_(0, -.235, 1.02), (.06, .05, .05), R), (P_(.035, -.24, .99), (.04, .04, .05), R)], M_['red'], .012, .004, 4)


HEAD = (0, -.04, 1.13)  # cho dau gan vao co, trong he cua than
KNOT = (0, -.24, 1.0)  # nut khan: hai duoi khan bay tu day
TAIL = (0, -.30, .22)


def head(F, look, M_, seed=6):
    """Dau khi: mat trai dao sang mau, vien do quanh mat, mat vang, ma xu long, tai to, kim co. look: do, quay sang phai / ngua len."""
    R = F.to_3x3(); k_ = 1.16; H_ = Matrix.Translation(F @ Vector(HEAD)) @ (R @ Euler((math.radians(look[1]), 0, math.radians(-look[0]))).to_matrix()).to_4x4() @ Matrix.Translation((0, 0, .15)) @ Matrix.Scale(k_, 4)
    Q = lambda x, y, z: H_ @ Vector((x, y, z)); RH = H_.to_3x3().normalized(); hl = H_.inverted(); E_ = lambda *v: tuple(q * k_ for q in v); S_ = lambda a: RH @ Euler(a).to_matrix()
    o = blob([(Q(0, -.02, .12), E_(.205, .215, .205), RH), (Q(0, .02, .01), E_(.185, .18, .16), RH), (Q(0, -.02, .19), E_(.16, .17, .16), RH)], M_['under'], smooth=20)
    bare = lambda p: p.y > .08 and (p.x / .15) ** 2 + ((p.z - .05) / .185) ** 2 < 1
    ear = lambda p: (abs(p.x) - .205) ** 2 + (p.y - .03) ** 2 + (p.z - .07) ** 2 < .03 ** 2
    def flow(p): q = hl @ p; f = q - Vector((0, .2, .19)); return RH @ (f.normalized() + Vector((q.x * (.8 + 5 * max(0, .06 - q.z)), -.15, -.35)))
    cheek = lambda q: max(0, 1 - ((q.z + .03) / .13) ** 2) * max(0, min(1, (q.y + .06) / .12))
    fur(o, 90000, lambda p: .075 + .085 * cheek(hl @ p) + .05 * max(0, min(1, (.12 - (hl @ p).z) / .3)), flow, M_['fur'], .42, seed, lambda p: not bare(hl @ p) and not ear(hl @ p), .07)
    blob([(Q(0, .118, .05), E_(.152, .095, .182), RH)], M_['face'], .014, .001, 10)
    for s in (-1, 1): blob([(Q(s * .07, .168, .108), E_(.066, .04, .056), S_((0, s * .35, 0))), (Q(s * .105, .15, .135), E_(.045, .035, .035), S_((0, s * .6, 0)))], M_['rouge'], .009, .001)
    blob([(Q(0, .172, -.04), E_(.112, .09, .09), RH), (Q(0, .205, -.03), E_(.088, .072, .062), RH), (Q(0, .185, -.085), E_(.08, .072, .042), RH), (Q(0, .175, .05), E_(.034, .055, .075), RH)], M_['face'], .011, .001, 9)
    tube([Q(.088 * math.sin(t), .188 + .092 * math.cos(t), -.066 + .03 * abs(math.sin(t)) ** 2) for t in [-1.4 + i * .2 for i in range(15)]], .005, M_['line'])
    for s in (-1, 1):
        ball(Q(s * .072, .183, .108), E_(.037, .03, .037), M_['white']); ball(Q(s * .076, .200, .108), .0265, M_['iris']); ball(Q(s * .079, .2125, .108), .0165, M_['eye']); ball(Q(s * .087, .226, .119), .0055, M_['glint'])
        blob([(Q(s * .076, .188, .142), E_(.046, .036, .013), S_((.3, s * -.38, 0)))], M_['line'], .007, .0005, 3)  # mi mat xech
        blob([(Q(s * .245, .0, .09), E_(.024, .058, .075), S_((0, 0, s * .45)))], M_['rouge'], .010, .001); blob([(Q(s * .264, -.006, .09), E_(.012, .042, .057), S_((0, 0, s * .45)))], M_['face'], .008, .001); ball(Q(s * .02, .276, -.012), .0075, M_['line'])
    ring = [Q(.230 * math.cos(t), .238 * math.sin(t) - .015, .205 + .03 * math.sin(t)) for t in [k * math.tau / 40 for k in range(40)]]; tube(ring, .0185, M_['gold'], cyclic=True)  # kim co
    for s in (-1, 1): tube([Q(s * .012, .238, .235), Q(s * .03, .24, .275), Q(s * .062, .232, .285), Q(s * .07, .232, .258), Q(s * .05, .238, .25)], [.015, .014, .012, .01, .008], M_['gold']); ball(Q(s * .075, .195, .232), .02, M_['red'])


def streamers(at, M_):
    """Cac dai bay: duoi khan, duoi khi, long tri. Moi dai treo thang tu at[i] xuong; long tri goc o duoi."""
    c = at[0]; bm = bmesh.new(); n = 60; rows = []
    for i in range(n + 1):
        t = i / n; w = (.055 + .055 * min(1, t * 3)) * (1 - .12 * t); z = c.z - 1.25 * t; rows.append([bm.verts.new((c.x + w * u, c.y + .03 * math.sin(t * 13 + u * 1.5) + .012 * math.sin(u * 5 + t * 5), z - (.09 * abs(u) if i == n else 0))) for u in [-1 + k / 6 for k in range(13)]])
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        for k in range(12): f = bm.faces.new((a[k], a[k + 1], b[k + 1], b[k])); f.material_index = 1 if n * .86 < i < n * .91 else 0
    o = from_bm(bm, 'scarf', M_['red']); o.data.materials.append(M_['gold']); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .012
    c = at[1]; o = blob(along(c, c + Vector((0, 0, -1.35)), 90, .036, .03), M_['under'], .012, .002, 6); fur(o, 42000, lambda p: .07 + .07 * max(0, (c.z - 1.15 - p.z) / .2), lambda p: Vector((0, 0, -1)), M_['fur'], .38, 77)
    c = at[2]; bm = bmesh.new(); n = 150; rows = []; tube([c, c + Vector((0, 0, .7)), c + Vector((0, 0, 1.5))], [.011, .008, .003], M_['line'])
    for i in range(n + 1):
        t = i / n; w = .058 * min(1, t * 7) * (1 - t) ** .55 + .002; z = c.z + 1.5 * t; rows.append([bm.verts.new((c.x + w * u, c.y + .015 * abs(u), z - .05 * abs(u) + (.007 * (i % 2) * abs(u)))) for u in (-1, -.5, 0, .5, 1)])
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        for k in range(4): f = bm.faces.new((a[k], a[k + 1], b[k + 1], b[k])); f.material_index = 1 if i % 15 < 4 else 0
    o = from_bm(bm, 'feather', M_['plume']); o.data.materials.append(M_['line']); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .004


def materials():
    cloth = lambda n, a, b: mat(n, a, .72, bump=.04, bscale=60, col2=b, cscale=3, sheen=.08)
    return dict(under=mat('under', '#7A3414', .95, col2='#5C240E', cscale=3), fur=fur_mat('furm', '#5E200C', '#F0883A'), skin=mat('skin', '#E0A47E', .5, bump=.06, bscale=24, col2='#CF8E68', cscale=5), face=mat('face', '#F3C6A2', .5, col2='#EBB48E', cscale=3), rouge=mat('rouge', '#D9604A', .55, col2='#C84C3C', cscale=4),
        robe=cloth('robe', '#F0B428', '#E09C1C'), red=cloth('red', '#B01010', '#8C0A0A'), pants=cloth('pants', '#7E1414', '#640E0E'), boot=mat('boot', '#24222A', .45, col2='#1A181E'), sole=mat('sole', '#CDBB9C', .75), leather=mat('leather', '#4A1410', .5, bump=.2, bscale=30), gold=mat('gold', '#FFC23A', .24, .95), staff=mat('staff', '#9C1B1B', .28, .2, coat=.8), trim=mat('trim', '#F7E3BC', .9, bump=.8, bscale=40),
        tiger=tiger(), plume=mat('plume', '#C8541E', .6, col2='#E88A2C', cscale=6), white=mat('white', '#FFF3DC', .2, coat=1), iris=mat('iris', '#F2A51E', .15, coat=1, emit=.15), eye=mat('eye', '#1A0D08', .05, coat=1), glint=mat('glint', '#FFFFFF', .3, emit=1.5), line=mat('line', '#3A1C12', .7))


def wukong(pelvis, tilt, hands, feet, look=(0, 8), grip=(True, True)):
    F = Matrix.Translation(pelvis) @ Matrix.Rotation(math.radians(tilt), 4, 'Y'); M_ = materials(); trunk(F, M_); head(F, look, M_)
    for k, s in enumerate((-1, 1)):
        sh = F @ Vector((s * SHOULDER.x, SHOULDER.y, SHOULDER.z)); sh += (Vector(hands[k]) - sh).normalized() * .07; arm(sh, hands[k], s, grip[k], M_, 20 + k); leg(F @ Vector((s * HIP_.x, HIP_.y, HIP_.z)), feet[k], s, M_, 30 + k)
