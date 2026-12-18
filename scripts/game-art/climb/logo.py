"""Logo tro choi. blender -b --factory-startup --python logo.py -- <out> <climb,hack> <samples>
Anh nen trong suot; cat vien va nen WebP bang: python logo.py <out> <assets/logos>"""
import sys, os
if '--' not in sys.argv:
    from PIL import Image
    for n in ('climb', 'hack'):
        if not os.path.exists(f'{sys.argv[1]}/logo_{n}.png'): continue
        im = Image.open(f'{sys.argv[1]}/logo_{n}.png'); im = im.crop(im.getbbox()); im.thumbnail((960, 480), Image.LANCZOS); im.save(f'{sys.argv[2]}/{n}.webp', quality=90, method=6); print(n, im.size)
    sys.exit()
HERE = os.path.dirname(os.path.abspath(__file__)); ARG = sys.argv[sys.argv.index('--') + 1:]; MINE = ARG[1].split(',')
sys.argv = ['x', '--', ARG[0], ARG[2], 'none', 'none']
exec(compile(open(os.path.join(HERE, 'sprites.py'), encoding='utf8').read().replace("'100', '64', 'none'", "'100', '%s', 'none'" % ARG[2]).split("if 'knight' in GROUPS")[0].replace('__file__', repr(os.path.join(HERE, 'sprites.py'))), 'sprites.py', 'exec'))
FONTS = os.path.join(HERE, '../../../node_modules/@fontsource')


def text(s, font, size, depth, m, y=0, offset=0, bevel=.035, spacing=1):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.font = bpy.data.fonts.load(os.path.abspath(os.path.join(FONTS, font)))
    cu.size = size; cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = 4; cu.offset = offset; cu.align_x = 'CENTER'; cu.space_character = spacing; cu.resolution_u = 24
    o = bpy.data.objects.new('t', cu); COL.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); w = o.matrix_world.copy(); bpy.data.objects.remove(o)
    me.transform(w); me.materials.clear(); n = bpy.data.objects.new('text', me); COL.objects.link(n); me.materials.append(m); bpy.context.view_layer.update(); return n


def view(w, h, cz, tilt):
    t = math.radians(tilt); r.resolution_x, r.resolution_y, r.resolution_percentage = round(w * PX), round(h * PX), 100
    if SC.camera: bpy.data.objects.remove(SC.camera)
    SC.camera = camera(True, (0, -30 * math.cos(t), cz + 30 * math.sin(t)), (0, 0, cz), scale=max(w, h))


if 'climb' in MINE:
    studio(); view(8.8, 5.4, 1.75, 12); c = coll('logo')
    snow = mat('snow', '#F7FAFF', .55, sss=.35, bump=.12, bscale=9); wood = mat('w2', '#7E4C29', .7, bump=.5, bscale=12, col2='#5D361B')
    rock = mat('rock', '#8D97C4', .8, bump=.7, bscale=3, col2='#5F6CA3', cscale=1.2, snow=None)
    white = mat('cap', '#FFFFFF', .6, sss=.2, bump=.1, bscale=8); flag = mat('flag', '#FF4A3D', .7, col2='#D92B2B', cscale=2, sheen=.5); gold = mat('gold', '#FFB92E', .26, 1)
    face = mat('face', '#FF8A1F', .3, col2='#FF6A13', cscale=.8, coat=1); back = mat('back', '#14285C', .45, coat=.5)
    # nui phia sau
    for x, w, h, s in ((-.1, 3.1, 3.3, 4), (-2.0, 2.5, 2.35, 9), (1.75, 2.5, 2.5, 15)):
        rnd = random.Random(s); n, K = 14, 7; bm = bmesh.new(); tip = bm.verts.new((x, 1.6, h)); rows = []
        ridge = [1.14 if i % 2 else .80 for i in range(n)]; cut = [rnd.choice((2, 3, 4)) if i % 2 else 2 for i in range(n)]
        for k in range(1, K + 1):
            u = k / K; rows.append([bm.verts.new((x + math.cos(a) * w * .58 * u * (1 + (ridge[i] - 1) * min(1, u * 2.2)) + rnd.uniform(-.05, .05), 1.6 + math.sin(a) * .9 * u, h * (1 - u) + (ridge[i] - .95) * .5 * u + rnd.uniform(-.06, .06))) for i, a in enumerate([i * math.tau / n + s for i in range(n)])])
        for i in range(n):
            j = (i + 1) % n; bm.faces.new((tip, rows[0][i], rows[0][j])).material_index = 1
            for k, (a, b) in enumerate(zip(rows, rows[1:])): bm.faces.new((a[i], b[i], b[j], a[j])).material_index = 1 if k < cut[i] - 1 else 0
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = from_bm(bm, 'peak', rock, None, False); o.data.materials.append(white); b = o.modifiers.new('b', 'BEVEL'); b.width = .03; b.segments = 2
    tube([(-.1, 1.5, 3.1), (-.1, 1.5, 4.15)], .05, wood); ball((-.1, 1.5, 4.18), .085, gold)
    bm = bmesh.new(); rows = [[bm.verts.new((-.06 + u * 1.0 / 14, 1.5 + .08 * math.sin(u * .75), 4.1 - k * .55 / 6 - .05 * math.sin(u * .5))) for k in range(7)] for u in range(15)]
    for a, b in zip(rows, rows[1:]):
        for k in range(6): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    from_bm(bm, 'flag', flag).modifiers.new('t', 'SOLIDIFY').thickness = .03
    F = 'be-vietnam-pro/files/be-vietnam-pro-latin-900-normal.woff2'
    text('LEO NÚI', F, 2.05, .16, back, .12, .07, .05, 1.06); T = text('LEO NÚI', F, 2.05, .2, face, 0, 0, .045, 1.06)
    # tuyet dong tren mep tren cua chu
    parts = []; rnd = random.Random(3); lo = min(v.co.x for v in T.data.vertices); hi = max(v.co.x for v in T.data.vertices); x = lo + .08
    while x < hi - .05:
        ok, p, nrm, _ = T.ray_cast((x, -.02, 6), (0, 0, -1))
        if ok and nrm.z > .6 and p.z > 1.0: parts.append(((p.x, -.02, p.z + .015), (.12, .25, .075 + rnd.uniform(0, .035))))
        x += .07
    blob(parts, snow, .025, 8)
    ends = T.ray_cast((hi - .2, -.02, 6), (0, 0, -1))[1]
    knight('#1677F2', '#0A52C4', air_pose('rise', 0), (hi - .22, -.1, ends.z + .02), .62)
    shoot('logo_climb', True); wipe(c)

if 'hack' in MINE:
    studio(); view(8.4, 3.4, .9, 8); c = coll('logo')
    SC.world = world([(0, '#0B1A14'), (.5, '#2C5C48'), (1, '#0F2A20')], .6)
    neon = mat('neon', '#35F08A', .25, coat=1, emit=.55); dark = mat('dark', '#06140E', .35, .4, coat=.6); white = mat('white', '#F2FFF8', .3, coat=1, emit=.25); red = mat('red', '#FF4F6D', .3, emit=.9); amber = mat('amber', '#FFC93C', .3, emit=.9)
    F = 'be-vietnam-pro/files/be-vietnam-pro-latin-900-normal.woff2'
    box((0, .75, .92), (7.5, .4, 2.75), dark, None, .16); box((0, .55, 2.06), (7.3, .12, .3), mat('bar', '#12382A', .5), None, .05)
    for x, m in ((-3.45, red), (-3.2, amber), (-2.95, neon)): ball((x, .45, 2.06), .075, m)
    text('>', F, 1.45, .12, neon, 0, 0, .03).location = (-3.0, .2, .35)
    text('ERG', F, 1.45, .14, white, 0, 0, .035, 1.02).location = (-1.35, .2, .35)
    text('HACK', F, 1.45, .14, neon, 0, 0, .035, 1.02).location = (1.75, .2, .35)
    box((3.1, .25, .12), (.5, .2, .1), neon, None, .02)
    shoot('logo_hack', True); wipe(c)
