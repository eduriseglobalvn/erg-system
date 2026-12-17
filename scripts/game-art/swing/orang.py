"""Duoi uoi leo vach, tu dung toan bo: khoi co the, long dai, ban tay ban chan. Goi bang exec() tu scene.py.
Quay lung ve may quay (may o phia -y, vach o phia +y). 1 don vi = 100 px game."""
UPPER, FORE, THIGH, SHIN = .62, .62, .42, .42; SHOULDER = Vector((.36, 0, .98)); HIP_ = Vector((.2, 0, .06))


def skin_dark():
    m = mat('hide', '#7A5646', .5, bump=.22, bscale=20, col2='#5C3F34', cscale=5); return m


def under(): return mat('under', '#6E2E10', .95, col2='#53200B', cscale=3)


def fur_mat(name, root, red):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); h = N.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'
    hi = N.new('ShaderNodeHairInfo'); rp = N.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position, e[0].color = 0, rgb(root); e[1].position, e[1].color = 1, rgb(red); mid = e.new(.4); mid.color = rgb('#A03C10'); L.new(hi.outputs['Intercept'], rp.inputs['Fac']); L.new(rp.outputs[0], h.inputs['Color'])
    for k, v in (('Roughness', .34), ('Radial Roughness', .62), ('Random Color', .12), ('Random Roughness', .15), ('Coat', .05)):
        if k in h.inputs: h.inputs[k].default_value = v
    L.new(h.outputs[0], out.inputs['Surface']); return m


def blob(items, m, voxel=.03, bump=.012, smooth=9):
    """Gop nhieu qua bau duc thanh mot khoi lien: (tam, (rx, ry, rz)[, ma tran quay])."""
    bm = bmesh.new()
    for it in items:
        T = Matrix.Translation(it[0]) @ (it[2].to_4x4() if len(it) > 2 else Matrix()) @ Matrix.Diagonal((*it[1], 1)); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1, matrix=T)
    o = from_bm(bm, 'blob', m); d = o.modifiers.new('r', 'REMESH'); d.mode = 'VOXEL'; d.voxel_size = voxel; d.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.iterations = smooth; q.factor = .5
    t = bpy.data.textures.new('b', 'CLOUDS'); t.noise_scale = .3; q = o.modifiers.new('d', 'DISPLACE'); q.texture = t; q.texture_coords = 'GLOBAL'; q.strength = bump; return o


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


def hand(w, d, side, grip, m, foot=False):
    """Ban tay: mu tay huong ra may quay, ngon om vao vach. w: co tay, d: huong ban tay, side: +1 ngon cai ben phai."""
    d = Vector(d).normalized(); wall = Vector((0, 1, 0)); x = d.cross(wall).normalized() * -1; x = x if x.x > 0 or abs(x.x) < 1e-3 else x; L_ = .25 if not foot else .27
    R = Matrix((x, wall, d)).transposed(); G = [(w - d * .04, (.078, .068, .09), R), (w + d * .1, (.105, .064, .13), R), (w + d * L_ * .76, (.118, .056, .075), R)]
    def finger(p, r0, r1):
        n = 7
        for (a, b), k in zip(zip(p, p[1:]), range(3)):
            for i in range(n): q = (k + i / n) / 3; e = r0 + (r1 - r0) * q + .004 * abs(math.cos(q * math.pi * 3)); G.append((a.lerp(b, i / n), (e,) * 3))
        G.append((p[-1], (r1,) * 3))
    for i in range(4):
        b = w + d * (L_ * (.80 + .05 * math.sin((i + .6) * .9))) + x * (-.089 + i * .059); sp = x * (-.5 + i / 3) * ({True: .1, False: .4}.get(grip, .25)); ln = (.205, .235, .225, .18)[i if side > 0 else 3 - i]
        finger([b, b + (d * .85 + sp - wall * .1) * ln * .42, b + (d * 1.05 + sp + wall * .3) * ln * .72, b + (d * .80 + sp + wall * .9) * ln] if grip is True else [b, b + (d * .95 + sp - wall * .05) * ln * .39, b + (d * 1.03 + sp + wall * .2) * ln * .71, b + (d * .92 + sp + wall * .6) * ln] if grip else [b, b + (d + sp) * ln * .36, b + (d + sp + wall * .1) * ln * .7, b + (d + sp + wall * .28) * ln], .041, .033)
    t = w + d * .06 + x * side * .07; finger([t, t + (x * side * .6 + d * .5) * .08, t + (x * side * .75 + d * .85) * .14, t + (x * side * (.6 if grip else .85) + d * 1.0 + wall * .25) * .2], .042, .032); blob(G, m, .011, .002, 7)


def arm(sh, w, side, grip, M_, seed):
    """Tay: vai -> khuyu -> co tay, khuyu chia ra ngoai va ra sau."""
    el, w = two_bone(sh, w, UPPER, FORE, (side * .9, -.45, -.35)); sh = Vector(sh); h = (w - el).normalized()
    o = blob(along(sh, el, 8, .15, .13) + along(el, w, 8, .13, .076, .008), M_['under'], smooth=30)
    up, lo = (sh - el).normalized(), (el - w).normalized(); flow = lambda p: (lo if (p - w).length < (p - sh).length else up) * .9 + Vector((0, 0, -.55))
    fur(o, 70000, lambda p: .10 + .12 * min(1, (p - w).length / .5), flow, M_['fur'], .38, seed, lambda p: (p - w).dot(lo) > -.01); hand(w, h, -side, grip, M_['hide'])


def leg(hip, an, side, M_, seed):
    kn, an = two_bone(hip, an, THIGH, SHIN, (side * 1.0, .35, .15)); hip = Vector(hip); o = blob(along(hip, kn, 8, .172, .128) + along(kn, an, 8, .128, .08, .006), M_['under'], smooth=24); d = (an - kn).normalized(); up = (hip - kn).normalized()
    fur(o, 50000, lambda p: .09 + .10 * min(1, (p - an).length / .4), lambda p: d * .7 + Vector((0, 0, -.6)), M_['fur'], .36, seed, lambda p: (p - an).dot(d) < .01); hand(an, (d + Vector((side * .18, .1, 0))).normalized(), -side, False, M_['hide'], True)


def trunk(F, M_, seed=5):
    """Lung tron deu, vai xuoi, mong tron. Dau la phan rieng."""
    P_ = lambda x, y, z: F @ Vector((x, y, z)); R = F.to_3x3()
    prof = [(-.10, .19, .2), (0, .265, .26), (.14, .30, .29), (.3, .30, .30), (.48, .305, .295), (.68, .34, .29), (.82, .35, .28), (.94, .30, .24), (1.06, .21, .19), (1.16, .14, .15)]; G = []
    for (z0, x0, y0), (z1, x1, y1) in zip(prof, prof[1:]):
        for i in range(5): t = i / 5; G.append((P_(0, -.02, z0 + (z1 - z0) * t), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .13), R))
    for e in (-1, 1): G += [(P_(e * .2, 0, .86), (.2, .21, .2), R), (P_(e * .11, -.04, .05), (.19, .2, .2), R)]
    o = blob(G, M_['under'], smooth=40); inv = F.inverted()
    fur(o, 190000, lambda p: .17 + .09 * max(0, min(1, 1 - (inv @ p).z)), lambda p: R @ Vector(((inv @ p).x * .35, 0, -.8)) + Vector((0, 0, -.45)), M_['fur'], .34, seed)


HEAD = (0, -.06, 1.13)  # cho dau gan vao co, trong he cua than


def head(F, look, M_, seed=6):
    """Dau tron cua con non: ngoanh thi thay mat to, quanh mat va mom sang mau, tai nho. look: do, quay sang phai / ngua len."""
    R = F.to_3x3(); k_ = 1.2; H_ = Matrix.Translation(F @ Vector(HEAD)) @ (R @ Euler((math.radians(look[1]), 0, math.radians(-look[0]))).to_matrix()).to_4x4() @ Matrix.Translation((0, 0, .15)) @ Matrix.Scale(k_, 4)
    Q = lambda x, y, z: H_ @ Vector((x, y, z)); RH = H_.to_3x3().normalized(); hl = H_.inverted(); E_ = lambda *v: tuple(q * k_ for q in v); S_ = lambda a: RH @ Euler(a).to_matrix()
    o = blob([(Q(0, -.02, .12), E_(.222, .225, .215), RH), (Q(0, .02, .02), E_(.212, .2, .17), RH), (Q(0, -.02, .2), E_(.17, .18, .16), RH)], M_['under'], smooth=20)
    bare = lambda p: p.y > .08 and (p.x / .168) ** 2 + ((p.z - .05) / .205) ** 2 < 1
    ear = lambda p: (abs(p.x) - .22) ** 2 + (p.y - .03) ** 2 + (p.z - .07) ** 2 < .03 ** 2
    def flow(p): q = hl @ p; f = q - Vector((0, .2, .19)); return RH @ (f.normalized() + Vector((q.x * .8, -.15, -.45)))
    fur(o, 90000, lambda p: .10 + .10 * max(0, min(1, (.18 - (hl @ p).z) / .35)), flow, M_['fur'], .42, seed, lambda p: not bare(hl @ p) and not ear(hl @ p), .08)
    top = lambda p: (hl @ p).x ** 2 * 3 + ((hl @ p).y - .04) ** 2 < .012 and (hl @ p).z > .2
    fur(o, 1100, lambda p: .15, lambda p: RH @ Vector(((hl @ p).x * 9, -.9, .75)), M_['fur'], .55, seed + 3, top, .2, .0028)
    blob([(Q(0, .128, .05), E_(.168, .10, .2), RH), (Q(0, .155, .185), E_(.135, .07, .04), RH)], M_['face'], .016, .002, 12)
    for s in (-1, 1): blob([(Q(s * .076, .178, .115), E_(.068, .042, .062), RH)], M_['muzzle'], .010, .001)
    blob([(Q(0, .205, -.03), E_(.140, .115, .112), RH), (Q(0, .262, -.012), E_(.118, .09, .078), RH), (Q(0, .242, -.082), E_(.102, .09, .052), RH), (Q(0, .2, .06), E_(.045, .06, .07), RH)], M_['muzzle'], .012, .002, 10)
    tube([Q(.112 * math.sin(t), .232 + .112 * math.cos(t), -.06 + .034 * abs(math.sin(t)) ** 2) for t in [-1.5 + i * .2 for i in range(16)]], .0055, M_['line'])  # mieng cuoi
    for s in (-1, 1):
        ball(Q(s * .078, .196, .117), .046, M_['eye']); ball(Q(s * .078 + s * .016, .231, .136), .009, M_['glint']); ball(Q(s * .078 - s * .008, .236, .104), .0045, M_['glint'])
        blob([(Q(s * .078, .188, .148), E_(.05, .05, .024), S_((.35, 0, 0)))], M_['face'], .009, .001)  # mi tren
        blob([(Q(s * .262, .0, .08), E_(.024, .05, .064), S_((0, 0, s * .45)))], M_['face'], .010, .001); blob([(Q(s * .283, -.004, .08), E_(.010, .028, .04), S_((0, 0, s * .45)))], M_['muzzle'], .008, .001); ball(Q(s * .027, .338, .02), .0095, M_['line'])


def materials(): return dict(hide=skin_dark(), under=under(), fur=fur_mat('furm', '#571A07', '#DE6E26'), eye=mat('eye', '#24100A', .05, coat=1), glint=mat('glint', '#FFFFFF', .3, emit=1.5), line=mat('line', '#2A1712', .7), face=mat('face', '#9A6D58', .5, bump=.15, bscale=20, col2='#845944', cscale=4), muzzle=mat('muzzle', '#EBC3A2', .48, bump=.12, bscale=20, col2='#DCAE8C', cscale=3))


def orang(pelvis, tilt, hands, feet, look=(0, 8), grip=(True, True)):
    F = Matrix.Translation(pelvis) @ Matrix.Rotation(math.radians(tilt), 4, 'Y'); M_ = materials(); trunk(F, M_); head(F, look, M_)
    for k, s in enumerate((-1, 1)):
        sh = F @ Vector((s * SHOULDER.x, SHOULDER.y, SHOULDER.z)); sh += (Vector(hands[k]) - sh).normalized() * .07; arm(sh, hands[k], s, grip[k], M_, 20 + k); leg(F @ Vector((s * HIP_.x, HIP_.y, HIP_.z)), feet[k], s, M_, 30 + k)
