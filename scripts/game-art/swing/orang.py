"""Duoi uoi leo vach, tu dung toan bo: khoi co the, long dai, ban tay ban chan. Goi bang exec() tu scene.py.
Quay lung ve may quay (may o phia -y, vach o phia +y). 1 don vi = 100 px game."""
UPPER, FORE, THIGH, SHIN = .62, .62, .42, .42; SHOULDER = Vector((.36, 0, .98)); HIP_ = Vector((.2, 0, .06))


def skin_dark():
    m = mat('hide', '#4A3A34', .62, bump=.5, bscale=22, col2='#2E2421', cscale=6); return m


def under(): return mat('under', '#4A1C0A', .95, col2='#2A0F06', cscale=4)


def fur_mat(name, root, red):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); h = N.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'
    hi = N.new('ShaderNodeHairInfo'); rp = N.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position, e[0].color = 0, rgb(root); e[1].position, e[1].color = 1, rgb(red); mid = e.new(.35); mid.color = rgb('#7E2F0D'); L.new(hi.outputs['Intercept'], rp.inputs['Fac']); L.new(rp.outputs[0], h.inputs['Color'])
    for k, v in (('Roughness', .38), ('Radial Roughness', .5), ('Random Color', .25), ('Random Roughness', .2), ('Coat', .1)):
        if k in h.inputs: h.inputs[k].default_value = v
    L.new(h.outputs[0], out.inputs['Surface']); return m


def blob(items, m, voxel=.03, bump=.03):
    """Gop nhieu qua bau duc thanh mot khoi lien: (tam, (rx, ry, rz)[, ma tran quay])."""
    bm = bmesh.new()
    for it in items:
        T = Matrix.Translation(it[0]) @ (it[2].to_4x4() if len(it) > 2 else Matrix()) @ Matrix.Diagonal((*it[1], 1)); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1, matrix=T)
    o = from_bm(bm, 'blob', m); d = o.modifiers.new('r', 'REMESH'); d.mode = 'VOXEL'; d.voxel_size = voxel; d.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.iterations = 9; q.factor = .5
    t = bpy.data.textures.new('b', 'CLOUDS'); t.noise_scale = .3; q = o.modifiers.new('d', 'DISPLACE'); q.texture = t; q.texture_coords = 'GLOBAL'; q.strength = bump; return o


def fur(o, n, length, flow, m, lift=.5, seed=1, where=None, wild=.16, thick=.0034):
    """Long dai: moi soi moc nghieng theo flow(diem) roi ru xuong. length: so, hoac ham cua diem."""
    import bisect
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); M4 = o.matrix_world; rnd = random.Random(seed); tri = []; cum = []; a = 0
    for t in me.loop_triangles:
        if where and not where(M4 @ (sum((me.vertices[k].co for k in t.vertices), Vector()) / 3)): continue
        a += t.area; tri.append(t); cum.append(a)
    K = 8; pos, rad = [], []; made = 0
    for _ in range(n):
        t = tri[min(len(tri) - 1, bisect.bisect(cum, rnd.random() * a))]; u, v = sorted((rnd.random(), rnd.random())); w = (u, v - u, 1 - v); vs = [me.vertices[k] for k in t.vertices]
        q = M4 @ sum((x.co * k for x, k in zip(vs, w)), Vector()); nr = sum((x.normal * k for x, k in zip(vs, w)), Vector()).normalized(); clump = Vector([noise.noise(q * 5.5 + Vector((k * 9, 0, seed))) for k in range(3)]) * .75
        f = flow(q) + clump; f = (f - nr * min(0, f.dot(nr))).normalized(); ln = (length(q) if callable(length) else length) * rnd.uniform(.55, 1.15); jit = Vector([rnd.gauss(0, wild) for _ in range(3)])
        for k in range(K):
            s = k / (K - 1); pos += q[:]; rad.append(thick * (1 - .85 * s)); q = q + (nr * lift * (1 - s) ** 1.5 + f * (.55 + .6 * s) + jit * s + Vector((0, 0, -.25 * s))).normalized() * ln / (K - 1)
        made += 1
    hc = bpy.data.hair_curves.new('fur'); hc.add_curves([K] * made); hc.points.foreach_set('position', pos); hc.points.foreach_set('radius', rad); hc.materials.append(m); COL.objects.link(bpy.data.objects.new('fur', hc)); ev.to_mesh_clear()


def along(a, b, n, ra, rb, belly=0):
    a, b = Vector(a), Vector(b); return [(a.lerp(b, i / n), (ra + (rb - ra) * i / n + belly * math.sin(math.pi * i / n),) * 3) for i in range(n + 1)]


def hand(w, d, side, grip, m, foot=False):
    """Ban tay: mu tay huong ra may quay, ngon om vao vach. w: co tay, d: huong ban tay, side: +1 ngon cai ben phai."""
    d = Vector(d).normalized(); wall = Vector((0, 1, 0)); x = d.cross(wall).normalized() * -1; x = x if x.x > 0 or abs(x.x) < 1e-3 else x; L_ = .25 if not foot else .27
    R = Matrix((x, wall, d)).transposed(); G = [(w - d * .04, (.072, .062, .09), R), (w + d * .1, (.095, .05, .13), R), (w + d * L_ * .78, (.108, .042, .07), R)]
    def finger(p, r0, r1):
        n = 7
        for (a, b), k in zip(zip(p, p[1:]), range(3)):
            for i in range(n): q = (k + i / n) / 3; e = r0 + (r1 - r0) * q + .004 * abs(math.cos(q * math.pi * 3)); G.append((a.lerp(b, i / n), (e,) * 3))
        G.append((p[-1], (r1,) * 3))
    for i in range(4):
        b = w + d * (L_ * (.80 + .05 * math.sin((i + .6) * .9))) + x * (-.08 + i * .053); sp = x * (-.5 + i / 3) * (.1 if grip else .45); ln = (.25, .28, .27, .22)[i if side > 0 else 3 - i]
        finger([b, b + (d * .85 + sp - wall * .1) * ln * .42, b + (d * 1.05 + sp + wall * .3) * ln * .72, b + (d * .80 + sp + wall * .9) * ln] if grip else [b, b + (d + sp) * ln * .36, b + (d + sp + wall * .1) * ln * .7, b + (d + sp + wall * .28) * ln], .033, .022)
    t = w + d * .06 + x * side * .07; finger([t, t + (x * side * .6 + d * .5) * .08, t + (x * side * .75 + d * .85) * .14, t + (x * side * (.6 if grip else .85) + d * 1.0 + wall * .25) * .2], .034, .02); blob(G, m, .011, .004)


def arm(sh, w, side, grip, M_, seed):
    """Tay: vai -> khuyu -> co tay, khuyu chia ra ngoai va ra sau."""
    el, w = two_bone(sh, w, UPPER, FORE, (side * .9, -.45, -.35)); sh = Vector(sh); h = (w - el).normalized()
    o = blob(along(sh, el, 7, .165, .115, .02) + along(el, w, 7, .12, .075, .025), M_['under'])
    up, lo = (sh - el).normalized(), (el - w).normalized(); flow = lambda p: (lo if (p - w).length < (p - sh).length else up) * .9 + Vector((0, 0, -.55))
    fur(o, 30000, lambda p: .12 + .13 * min(1, (p - w).length / .5), flow, M_['fur'], .5, seed, lambda p: (p - w).dot(lo) > -.01); hand(w, h, -side, grip, M_['hide'])


def leg(hip, an, side, M_, seed):
    kn, an = two_bone(hip, an, THIGH, SHIN, (side * 1.0, .35, .15)); hip = Vector(hip); o = blob(along(hip, kn, 6, .18, .12, .02) + along(kn, an, 6, .12, .072, .02), M_['under']); d = (an - kn).normalized(); up = (hip - kn).normalized()
    fur(o, 20000, lambda p: .10 + .10 * min(1, (p - an).length / .4), lambda p: d * .7 + Vector((0, 0, -.6)), M_['fur'], .45, seed, lambda p: (p - an).dot(d) < .01); hand(an, (d + Vector((side * .18, .1, 0))).normalized(), -side, False, M_['hide'], True)


def trunk(F, look, M_, seed=5):
    """Lung rong, mong tron, dau tron gan nhu khong co co. look: do, quay dau sang phai / ngua len."""
    P_ = lambda x, y, z: F @ Vector((x, y, z)); R = F.to_3x3()
    prof = [(-.10, .17, .19), (0, .245, .25), (.14, .28, .29), (.3, .29, .30), (.48, .315, .29), (.68, .355, .28), (.86, .355, .26), (.98, .28, .22), (1.1, .18, .18)]; G = []
    for (z0, x0, y0), (z1, x1, y1) in zip(prof, prof[1:]):
        for i in range(4): t = i / 4; G.append((P_(0, -.02, z0 + (z1 - z0) * t), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .13), R))
    for e in (-1, 1): G += [(P_(e * .27, 0, .92), (.19, .2, .18), R), (P_(e * .15, -.1, .02), (.18, .2, .18), R)]
    o = blob(G, M_['under'])
    down = R @ Vector((0, 0, -1)); part = lambda p: R @ Vector(((F.inverted() @ p).x * .25, 0, 0))
    fur(o, 95000, lambda p: .20 + .12 * max(0, min(1, 1 - (F.inverted() @ p).z)), lambda p: down * .7 + part(p) + Vector((0, 0, -.5)), M_['fur'], .42, seed)
    # dau: quay ngang thi thay mat nghieng, mom va quanh mat sang mau
    H_ = Matrix.Translation(P_(0, -.04, 1.27)) @ (R @ Euler((math.radians(look[1]), 0, math.radians(-look[0]))).to_matrix()).to_4x4() @ Matrix.Scale(1.14, 4); Q = lambda x, y, z: H_ @ Vector((x, y, z)); RH = H_.to_3x3().normalized(); hl = H_.inverted(); k_ = 1.14; E_ = lambda *v: tuple(q * k_ for q in v)
    o = blob([(Q(0, -.02, .13), E_(.215, .225, .22), RH), (Q(0, .02, .02), E_(.205, .2, .18), RH), (Q(0, -.02, .24), E_(.15, .17, .14), RH)], M_['under'])
    back = RH @ Vector((0, -.6, -.7)); bare = lambda p: (p.y > .10 and (p.x / .155) ** 2 + ((p.z - .05) / .20) ** 2 < 1)
    fur(o, 42000, lambda p: .11 + .13 * max(0, min(1, (.16 - (hl @ p).z) / .3)), lambda p: back + RH @ Vector(((hl @ p).x * 2.0, 0, .9 * max(0, (hl @ p).z - .2))), M_['fur'], .5, seed + 1, lambda p: not bare(hl @ p), .18)
    blob([(Q(0, .135, .05), E_(.155, .10, .19), RH), (Q(0, .165, .175), E_(.13, .075, .038), RH), (Q(0, .2, .07), E_(.05, .07, .07), RH)], M_['face'], .016, .004)
    blob([(Q(0, .215, -.03), E_(.135, .12, .115), RH), (Q(0, .28, -.005), E_(.115, .095, .078), RH), (Q(0, .255, -.085), E_(.10, .095, .055), RH)], M_['muzzle'], .012, .003)
    tube([Q(.110 * math.sin(t), .250 + .108 * math.cos(t), -.052 + .022 * abs(math.sin(t)) ** 2) for t in [-1.5 + i * .3 for i in range(11)]], .0055, M_['line'])  # mieng cuoi nhe
    for s in (-1, 1):
        blob([(Q(s * .072, .186, .115), E_(.052, .038, .045), RH)], M_['muzzle'], .010, .001); ball(Q(s * .074, .203, .115), .034, M_['eye']); ball(Q(s * .086, .228, .128), .006, M_['glint']); blob([(Q(s * .225, -.0, .10), E_(.022, .045, .06), RH)], M_['face'], .012, .002); ball(Q(s * .026, .356, .026), .009, M_['line'])


def materials(): return dict(hide=skin_dark(), under=under(), fur=fur_mat('furm', '#32110A', '#C05A1C'), eye=mat('eye', '#24100A', .05, coat=1), glint=mat('glint', '#FFFFFF', .3, emit=1.5), line=mat('line', '#2A1712', .7), face=mat('face', '#6E5044', .6, bump=.4, bscale=24, col2='#54392F', cscale=5), muzzle=mat('muzzle', '#C39C80', .55, bump=.3, bscale=26, col2='#A37C64', cscale=4))


def orang(pelvis, tilt, hands, feet, look=(0, 8), grip=(True, True)):
    F = Matrix.Translation(pelvis) @ Matrix.Rotation(math.radians(tilt), 4, 'Y'); M_ = materials(); trunk(F, look, M_)
    for k, s in enumerate((-1, 1)):
        sh = F @ Vector((s * SHOULDER.x, SHOULDER.y, SHOULDER.z)); sh += (Vector(hands[k]) - sh).normalized() * .07; arm(sh, hands[k], s, grip[k], M_, 20 + k); leg(F @ Vector((s * HIP_.x, HIP_.y, HIP_.z)), feet[k], s, M_, 30 + k)
