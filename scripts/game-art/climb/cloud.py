"""Hinh map dao may. blender -b --factory-startup --python cloud.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_C, PICK_C = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_C, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#A79BD0', .8, bump=.7, bscale=5, col2='#7A6CB0', cscale=1.6), rock2=mat('rock2', '#C3B8E6', .8, bump=.7, bscale=5, col2='#9488C8', cscale=1.6),
         snow=mat('grass', '#8FE39A', .85, bump=.5, bscale=46, col2='#5CCB8E', cscale=2.2, sheen=.3), flame=mat('fl', '#FFE066', .4, emit=3))
flagm = mat('flag', '#FF5C8A', .75, bump=.2, bscale=40, col2='#E63E73', cscale=2, sheen=.5)
puff = mat('puff', '#FFFFFF', .9, sss=.5, col2='#DCEBFF', cscale=1.2); pinkpuff = mat('pinkpuff', '#FF9CC8', .8, sss=.4, col2='#FF7AB0', cscale=1.5); skinm = mat('membrane', '#FFD9EA', .45, sss=.3, coat=.4)
candy = [mat('candy%d' % i, a, .8, sss=.3, col2=b, cscale=2) for i, (a, b) in enumerate((('#FFB3D1', '#FF8FBC'), ('#FFFFFF', '#E3EEFF'), ('#FFD98A', '#FFC25C')))]
trunk = mat('trunk', '#B58A6A', .8, bump=.5, bscale=12, col2='#8E6548', cscale=3); storm = mat('storm', '#4A4F6E', .9, sss=.2, col2='#353955', cscale=1.4); bolt = mat('bolt', '#FFE23A', .3, emit=3)
feather = mat('feather', '#3B4A8C', .6, sheen=.6, bump=.3, bscale=30, col2='#27336B', cscale=3); feather2 = mat('feather2', '#6FA8FF', .6, sheen=.5); beakm = mat('beak', '#FF7A1F', .4, coat=.5); eyem = mat('eye', '#FF3B3B', .3, emit=1.5)
hail = mat('hail', '#BDEBFF', .08, sss=.5, coat=1); sunm = mat('sunstone', '#FFD23F', .2, coat=1, emit=1.2); cheek = mat('cheek', '#FF9AB5', .6)


def island(x0, x1, depth, seed):
    """Dao bay: day thon nhon, re cay ru xuong."""
    rnd = random.Random(seed); ledge(x0, x1, 0, depth, M, seed, .92)
    for _ in range(int((x1 - x0) * 1.6)):
        x = rnd.uniform(x0 + .2, x1 - .2); ln = rnd.uniform(.3, .8); tube([(x, -.42, -.28), (x + rnd.uniform(-.05, .05), -.44, -.28 - ln * .5), (x + rnd.uniform(-.1, .1), -.42, -.28 - ln)], [.025, .018, .004], trunk)


def candy_tree(x, y, h, seed):
    rnd = random.Random(seed); tube([(x, y, -.1), (x + h * .03, y, h * .35), (x - h * .02, y, h * .62)], [h * .06, h * .045, h * .035], trunk)
    parts = [((x + v.x * h * .22, y + v.y * h * .16, h * .78 + v.z * h * .16), (h * .15,) * 3) for v in [Vector([rnd.gauss(0, 1) for _ in range(3)]).normalized() for _ in range(18)]]
    blob(parts, candy[seed % 3], h * .03, 6)


def flowers(x0, x1, n, seed):
    rnd = random.Random(seed)
    for _ in range(n):
        x, y = rnd.uniform(x0, x1), rnd.uniform(-.3, .5); tube([(x, y, -.02), (x, y, .09)], .008, M['snow']); ball((x, y, .1), (.035, .035, .025), candy[rnd.randrange(3)])


def star_lamp(x, y):
    tube([(x, y, -.1), (x, y, .7), (x + .03, y, 1.15)], [.045, .04, .03], trunk)
    bm = bmesh.new(); c0 = bm.verts.new((0, -.06, 0)); c1 = bm.verts.new((0, .06, 0)); v = [bm.verts.new((q * math.sin(i * math.pi / 5), 0, q * math.cos(i * math.pi / 5))) for i, q in enumerate([.2, .09] * 5)]
    for i in range(10): bm.faces.new((c0, v[i], v[(i + 1) % 10])); bm.faces.new((c1, v[(i + 1) % 10], v[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); from_bm(bm, 'star', M['flame'], None, False).location = (x + .03, y, 1.3)
    l = bpy.data.lights.new('lg', 'POINT'); l.energy = 26; l.color = (1, .85, .3); l.shadow_soft_size = .12; put(bpy.data.objects.new('lg', l)).location = (x + .03, y - .3, 1.3)


def cloud_ledge(m, rise=0):
    """Dam may de dung: mat tren phang, rong dung 1.5 don vi."""
    rnd = random.Random(4); parts = [((-.62 + .155 * i, .1 + rnd.uniform(-.1, .1), -.2 + rise * (1 - abs(i - 4) / 4)), (.2, .42, .2)) for i in range(9)]
    parts += [((x, .05 + rnd.uniform(-.15, .2), -.38 - rnd.uniform(0, .1)), (rnd.uniform(.16, .26), .3, rnd.uniform(.14, .2))) for x in (-.5, -.22, .05, .3, .52)]
    parts += [((s * .7, .1, -.24), (.17, .3, .15)) for s in (-1, 1)]
    return blob(parts, m, .028, 8)


def springy():  # may nay nhu mat trong: vanh vang, mat cang
    cloud_ledge(pinkpuff).location = (0, 0, -.12)
    tube([(.74 * math.cos(t * math.tau / 20), .1 + .44 * math.sin(t * math.tau / 20), -.1) for t in range(20)], .05, gold, cyclic=True)
    o = lathe([(.01, .03), (.4, .02), (.66, -.04), (.72, -.1), (.01, -.1)], skinm); o.scale = (1, .6, 1); o.location = (0, .1, 0)
    for a in range(5): q = a * math.tau / 5 + .3; ball((.5 * math.cos(q), .1 + .3 * math.sin(q) - .02, -.0), (.05, .04, .012), candy[1])


def thunder():  # may giong thap va rong nhu hang rao
    blob([((x, 0, .3 + .06 * math.sin(x * 9)), (.2, .22, .17)) for x in (-.4, -.2, 0, .2, .4)] + [((x, -.05, .42), (.16, .18, .13)) for x in (-.25, .05, .28)], storm, .025, 6)
    for x, flip in ((-.3, 1), (.02, -1), (.32, 1)):
        pts = [(x, -.2, .24), (x + flip * .08, -.2, .12), (x - flip * .02, -.2, .11), (x + flip * .07, -.2, -.04)]
        for a, b in zip(pts, pts[1:]): tube([a, b], [.035, .02], bolt)
    for x, z in ((-.5, .52), (-.1, .6), (.3, .58), (.52, .44)): tube([(x, -.1, z), (x * 1.25, -.12, z + .12)], [.03, .003], bolt)


def bird():  # chim du nhin sang phai, canh giang
    ball((0, 0, 0), (.3, .2, .2), feather); ball((.02, -.04, -.06), (.24, .17, .13), feather2); ball((.27, 0, .1), .15, feather)
    tube([(.38, 0, .1), (.5, 0, .07), (.58, 0, .02)], [.07, .05, .004], beakm)
    for s in (-1, 1): ball((.33, s * .1, .15), .04, eyem); tube([(.26, s * .13, .24), (.4, s * .12, .17)], .018, dark)
    for k in range(3): tube([(.2, 0, .22), (.12 - k * .06, 0, .32 + k * .02), (.02 - k * .09, 0, .4 - k * .03)], [.04, .03, .003], feather)
    for s, lift in ((-1, .16), (1, .34)):
        for k in range(5):
            u = k / 4; tip = (-.1 - .14 * u, s * (.3 + .2 * (1 - u)), lift + .16 * (1 - u) - .1 * u)
            tube([(.08 - .08 * u, s * .12, .08), ((.08 - .08 * u + tip[0]) / 2, s * .28, lift * .8 + .1), tip], [.06, .055, .004], feather if k % 2 else feather2)
    for k in (-1, 0, 1): tube([(-.24, 0, 0), (-.42, k * .08, -.02 + .03 * abs(k)), (-.56, k * .14, -.04)], [.06, .045, .004], feather)
    for o in COL.objects: o.location *= .8; o.scale *= .8  # vua voi vong va cham ban kinh 38 px


def spirit(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(48))
    o = blob([((0, 0, .45), (.42, .36, .4)), ((-.3, .05, .3), (.26, .24, .24)), ((.3, .05, .3), (.26, .24, .24)), ((0, .1, .82), (.28, .26, .24)), ((-.2, .05, .7), (.2, .2, .2)), ((.22, .05, .68), (.2, .2, .2)), ((0, .25, .25), (.3, .25, .2))], puff, .03, 6); o.parent = R
    for s in (-1, 1):
        ball((s * .14, -.33, .56), (.05, .03, .07), dark, R); ball((s * .26, -.28, .44), (.07, .03, .045), cheek, R); tube([(s * .22, -.32, .7), (s * .13, -.35, .67), (s * .06, -.35, .63)], .018, dark, R)
    tube([(-.06, -.36, .43), (0, -.37, .4), (.06, -.36, .43)], .014, dark, R)
    up = (-.5, .02, 1.22) if throw else (-.5, -.12, .5)
    ball(up, .13, puff, R); ball((.5, -.12, .46), .13, puff, R)
    if throw: stone((-.5, .02, 1.48), (.36, .36, .36), hail, 3).parent = R


def sunstone():
    lathe([(.02, -.05), (.3, -.05), (.26, .08), (.14, .16), (.16, .2), (.02, .2)], gold)
    for a, b, r in (((0, 0, .16), (0, 0, .56), .1), ((-.1, 0, .16), (-.2, 0, .36), .06), ((.1, 0, .16), (.2, 0, .38), .06)):
        d = Vector(b) - Vector(a); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=6, radius1=r, radius2=r * .05, depth=d.length, cap_ends=True)
        o = from_bm(bm, 'ray', sunm, None, False); o.location = (Vector(a) + Vector(b)) / 2; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    blob([((x, -.05, -.0), (.18, .24, .07)) for x in (-.3, 0, .3)], M['snow'], .02, 4)


def cloud_ground():
    island(-6.9, 6.9, 1.5, 77); candy_tree(-5.7, .9, 2.4, 1); candy_tree(-4.8, 1.0, 1.5, 2); candy_tree(5.4, .9, 2.6, 3); candy_tree(6.2, .6, 1.5, 4); star_lamp(-3.3, .5); column(3.6, .8, 1.1); column(4.2, .85, .6); flowers(-6.5, 6.5, 60, 5)


cloud_items = {
    'ground': (14.2, 5, .6, cloud_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (island(-1.8, 1.8, 2.0, 34), candy_tree(1.05, .85, 1.9, 2), column(-1.35, .7, .6), flowers(-1.7, 1.7, 16, 3))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (island(-1.5, 1.5, 1.1, 55), star_lamp(-.95, .55), candy_tree(1.05, .8, 1.2, 3), flowers(-1.4, 1.4, 12, 4))),
    'ledge-mid': (4, 4, -.2, lambda: (island(-1.15, 1.15, 1.3, 21), candy_tree(-.75, .8, 1.25, 1), flowers(-1.05, 1.05, 10, 6))),
    'ledge-small': (3, 3, -.3, lambda: (island(-.75, .75, .9, 12), flowers(-.65, .65, 6, 7))),
    'ledge-crack': (3, 3, -.3, lambda: cloud_ledge(puff)),
    'ledge-bounce': (3, 3, -.3, springy),
    'summit': (6.8, 6.8, -.4, lambda: (island(-2.4, 2.4, 2.2, 88), flag(), candy_tree(-1.8, .85, 2.0, 2), column(1.35, .8, 1.5), column(2.0, .85, .9), flowers(-2.3, 2.3, 24, 8))),
    'fence': (2, 2, .3, thunder), 'saw': (1.4, 1.4, 0, bird), 'beam': (1.4, 1.4, .2, sunstone), 'thrower': (2.6, 2.6, .8, lambda: spirit(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: spirit(True)), 'ball': (1, 1, 0, lambda: stone((0, 0, 0), (.34, .34, .34), hail, 3)),
}


def cloud_bg():
    sun('key', 4.8, '#FFF0D0', (.7, .5, -.5)); sun('fill', 1.0, '#BFD8FF', (-.5, .6, -.6), .5)
    SC.world = world([(0, '#FFE9D6'), (.3, '#FFF1E0'), (.42, '#BFE6FF'), (.6, '#5FB0F2'), (.9, '#2A62C8')], 1.0)
    rnd = random.Random(31); cl = haze_mat('#FFFFFF', '#F2F7FF', None, 0, .45); rockm = haze_mat('#A99BD2', '#8274B8', None, 0); grassm = haze_mat('#93E29B', '#62C98C', None, 0)
    def cumulus(cx, cy, cz, s, n=30, tall=.42):
        parts = []
        for _ in range(n):
            a = rnd.uniform(-1, 1); q = s * rnd.choice([.14, .18, .24, .34]) * rnd.uniform(.9, 1.2) * (1.15 - .5 * abs(a))
            parts.append(((cx + a * s * 1.35, cy + rnd.uniform(-1, 1) * s * .3, cz + s * rnd.uniform(-.1, tall) * (1 - a * a * .7)), (q * 1.25, q, q * .85)))
        blob(parts, cl, s * .04, 5)
    for y, z, n, s in ((120, 4, 8, 13), (92, 2, 8, 10), (66, 1, 8, 7.5), (44, 1, 8, 5)):  # bien may duoi chan
        for k in range(n): cumulus(-y * .85 + y * 1.7 * (k + rnd.uniform(.1, .9)) / n, y, z, s)
    for cx, cy, cz, s in ((-52, 132, 46, 12), (44, 134, 62, 14), (-10, 136, 88, 11), (66, 136, 104, 10), (-58, 136, 112, 12)): cumulus(cx, cy, cz, s, 34, .9)
    def far_island(x, y, z, r):
        o = lathe([(.05, -r * 1.5), (r * .22, -r * 1.1), (r * .5, -r * .55), (r * .85, -r * .16), (r, 0), (.05, 0)], rockm, None, 14); o.location = (x, y, z); o.scale = (1, .7, 1)
        for v in o.data.vertices: v.co *= 1 + .14 * noise.noise(v.co * (2.2 / r) + Vector((x, 0, 0)))
        o = lathe([(.05, .0), (r * 1.04, -.02 * r), (r * .96, .1 * r), (r * .5, .2 * r), (.05, .24 * r)], grassm, None, 20); o.location = (x, y, z); o.scale = (1, .7, 1)
        for k in range(int(r * .9)): q = rnd.uniform(.14, .22) * r; ball((x + rnd.uniform(-.7, .7) * r, y - r * .2, z + .14 * r + q * .8), q, haze_mat(*rnd.choice((('#FFB3D1', '#FF8FBC'), ('#FFFFFF', '#E3EEFF'), ('#FFD98A', '#FFC25C'))), None, 0))
        cumulus(x, y - r, z - r * 1.3, r * .5, 14)
    for x, y, z, r in ((-46, 104, 24, 11), (34, 110, 34, 14), (72, 122, 20, 9), (-8, 126, 52, 9), (-70, 128, 66, 8), (58, 132, 80, 7)): far_island(x, y, z, r)


deliver(cloud_items, cloud_bg, PICK_C)
