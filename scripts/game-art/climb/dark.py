"""Hinh map hang toi. blender -b --factory-startup --python dark.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Be la da xanh xam phu reu; game tu che toi, chi sang vong quanh nguoi choi.
Pha le (crystal) tam o goc toa do. Doi (saw) tam o goc toa do. Da roi (icicle) bam o goc toa do, mui chuc xuong, dai .92."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_D, PICK_D = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_D, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#4E5A78', .8, bump=.9, bscale=5, col2='#323C58', cscale=1.6), rock2=mat('rock2', '#6A7898', .8, bump=.9, bscale=5, col2='#465270', cscale=1.6),
         snow=mat('moss', '#5FA898', .85, bump=.5, bscale=40, col2='#3E7E78', cscale=2.4), flame=mat('fl', '#9FE8FF', .4, emit=3), iron=mat('iron', '#1E2434', .4, .8),
         crystal=mat('cry', '#5FE6FF', .08, coat=1, emit=1.2), wood=mat('w1', '#6E6458', .7, bump=.5, bscale=12, col2='#4A4238', cscale=4), wood2=mat('w2', '#3A342E', .7, bump=.5, bscale=12, col2='#28241F'),
         rope=mat('rope', '#B8A888', .8))
flagm = mat('flag', '#FF5A8A', .75, bump=.2, bscale=40, col2='#E0386C', cscale=2, sheen=.5)
pinkc = mat('cryp', '#E07AFF', .08, coat=1, emit=1.0); batm = mat('bat', '#3A2E4A', .7, sheen=.5, col2='#241C30', cscale=4); wing = mat('wing', '#5A4670', .6, sss=.2)
eye = mat('eye', '#FF5A3C', .3, emit=3); fang = mat('fang', '#F4F0E8', .3)


def spire(x, y, h, r, m=None, lean=0, down=False):
    """Mang da (dung tu nen) hoac thach nhu (down: treo tu z = 0 chuc xuong)."""
    s = -1 if down else 1
    tube([(x, y, -.1 * s), (x + lean * .5, y, h * .55 * s), (x + lean, y, h * s)], [r, r * .62, .012], m or M['rock2'])


def glowing(c, seed, s=1, m=None):
    """Chum pha le, mau rieng neu can."""
    if m: M['crystal'], keep = m, M['crystal']
    crystal(c, M, seed, s)
    if m: M['crystal'] = keep


def cave_ledge(x0, x1, depth, seed, taper, drips):
    ledge(x0, x1, 0, depth, M, seed, taper); rnd = random.Random(seed)
    for _ in range(drips): x = rnd.uniform(x0 + .2, x1 - .2); spire(x, -.3, rnd.uniform(.3, .6), .07, M['rock'], 0, True)


def stalagmites():  # thap va rong nhu hang rao
    for x, h, lean in ((-.4, .5, -.08), (-.14, .72, .03), (.14, .58, -.03), (.4, .46, .1)): spire(x, 0, h, .13, None, lean)
    glowing((0, -.25, 0), 4, .5)
    blob([((x, -.05, .0), (.18, .22, .06)) for x in (-.45, -.15, .15, .45)], M['snow'], .02, 5)


def falling_stone():  # thach nhu treo: goc bam tran o goc toa do, mui chuc xuong .92
    blob([((x, 0, .03), (.16, .14, .07)) for x in (-.14, 0, .14)], M['rock'], .02, 4)
    spire(0, 0, .95, .17, M['rock2'], 0, True); spire(-.15, 0, .5, .1, M['rock'], -.02, True); spire(.14, .02, .4, .09, M['rock'], .02, True)


def bat():  # doi, tam o goc toa do, canh dang rong
    ball((0, 0, 0), (.17, .14, .2), batm); ball((0, -.02, .2), (.13, .12, .12), batm)
    for s in (-1, 1):
        tube([(s * .08, -.02, .28), (s * .12, -.02, .4)], [.05, .005], batm)
        ball((s * .055, -.12, .22), .03, eye); tube([(s * .03, -.12, .12), (s * .03, -.13, .07)], [.016, .002], fang)
        bm = bmesh.new(); pts = [(s * .12, 0, .16), (s * .5, 0, .34), (s * .72, 0, .12), (s * .6, 0, -.02), (s * .45, 0, .04), (s * .34, 0, -.08), (s * .2, 0, -.06)]
        vs = [bm.verts.new(p) for p in pts]; bm.faces.new(vs if s > 0 else vs[::-1])
        o = from_bm(bm, 'wing', wing, None, False); o.modifiers.new('t', 'SOLIDIFY').thickness = .02
        tube([pts[0], pts[1], pts[2]], .018, batm)
        for p in pts[3:6:2]: tube([pts[1], p], .01, batm)


def crystal_cluster():  # pha le hoi sang, tam o goc toa do
    glowing((0, 0, -.3), 11, 1.1)
    glowing((.25, .1, -.3), 12, .6, pinkc)
    blob([((x, 0, -.32), (.22, .2, .08)) for x in (-.25, 0, .25)], M['rock'], .02, 4)


def dark_ground():
    cave_ledge(-6.9, 6.9, 1.5, 77, .02, 0)
    for x, h, r in ((-6.2, 2.0, .26), (-4.4, 1.4, .22), (4.6, 1.3, .2), (6.1, 2.3, .28), (5.3, .8, .16)): spire(x, .9, h, r)
    lantern(-3.3, .45, 0, M); glowing((3.5, .4, 0), 2, 1.3); glowing((-1.8, .6, 0), 3, .8, pinkc)


dark_items = {
    'ground': (14.2, 5, .6, dark_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (cave_ledge(-1.8, 1.8, 2.0, 34, .7, 5), spire(1.2, .85, 1.6, .24, None, .1), spire(.65, .9, .9, .16), glowing((-1.3, .5, 0), 5, .9))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (cave_ledge(-1.5, 1.5, 1.1, 55, .6, 4), lantern(-.9, .5, 0, M), spire(1.05, .8, 1.1, .2))),
    'ledge-mid': (4, 4, -.2, lambda: (cave_ledge(-1.15, 1.15, 1.3, 21, .7, 3), spire(-.75, .8, 1.1, .2, None, -.08), glowing((.6, .5, 0), 7, .6, pinkc))),
    'ledge-small': (3, 3, -.3, lambda: cave_ledge(-.75, .75, .9, 12, .6, 2)),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (cave_ledge(-2.4, 2.4, 2.2, 88, .75, 6), flag(), spire(-1.9, .85, 1.9, .26), spire(1.5, .85, 1.5, .22, None, .1), glowing((2.0, .6, 0), 8, 1.1), glowing((-1.2, .5, 0), 9, .7, pinkc))),
    'fence': (2, 2, .3, stalagmites), 'icicle': (1.2, 1.6, -.4, falling_stone), 'saw': (1.8, 1.4, 0, bat), 'crystal': (1.4, 1.4, 0, crystal_cluster),
}


def cave_mat(a, b, deep):
    """Vach hang: cang xa cang chim vao bong toi."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb(deep); e[1].color = rgb('#0A0E1C'); return m


def dark_bg():
    sun('key', 1.6, '#B8D0FF', (.4, .6, -.6)); sun('fill', .8, '#5FE6FF', (-.6, .5, -.3), .5)
    SC.world = world([(0, '#05070F'), (.3, '#0E1428'), (.45, '#1E2A4A'), (.6, '#0E1428'), (.95, '#04060C')], 1.0)
    rnd = random.Random(41); nx, nz = 200, 140; bm = bmesh.new(); vs = []
    def wall(x, z):
        p = Vector((x * .05, z * .05, 7.1)); return 138 - 30 * (1 - math.exp(-(x / 46) ** 2)) + 8 * noise.noise(p) + 3 * noise.noise(p * 3.1)
    for j in range(nz):
        z = -25 + 160 * j / (nz - 1)
        for i in range(nx): x = -110 + 220 * i / (nx - 1); vs.append(bm.verts.new((x, wall(x, z), z)))
    for j in range(nz - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + nx], vs[k + nx + 1], vs[k + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); from_bm(bm, 'cave', cave_mat('#3A4668', '#232C48', '#2A3A66'))
    box((0, 80, 0), (260, 150, 2), cave_mat('#2A3452', '#1A2038', '#1E2A4C'), None, 0)
    rockm = cave_mat('#36425F', '#222A44', '#26345C'); cryf = mat('farcry', '#5FE6FF', .2, emit=2.4); cryp = mat('farcryp', '#E07AFF', .2, emit=2)
    for _ in range(38):  # thach nhu tu tran va mang da tu nen
        x = rnd.uniform(-95, 95); y = wall(x, 60) - rnd.uniform(4, 34); h = rnd.uniform(14, 40); r = h * rnd.uniform(.1, .16)
        if rnd.random() < .6: tube([(x, y, 132), (x + rnd.uniform(-1, 1), y, 132 - h * .6), (x, y, 132 - h)], [r, r * .6, .1], rockm, None, 5)
        else: tube([(x, y, 0), (x, y, h * .5), (x + rnd.uniform(-1, 1), y, h * .9)], [r * 1.3, r * .7, .1], rockm, None, 5)
    for _ in range(22):  # pha le xa phat sang tren vach
        x = rnd.uniform(-90, 90); z = rnd.uniform(4, 120); y = wall(x, z) - 2; s = rnd.uniform(1.2, 3)
        for k in range(3): a = rnd.uniform(-.8, .8); tube([(x, y, z), (x + s * math.sin(a), y - .5, z + s * math.cos(a) * 1.6)], [s * .3, .05], cryf if rnd.random() < .7 else cryp, None, 6)


deliver(dark_items, dark_bg, PICK_D)
