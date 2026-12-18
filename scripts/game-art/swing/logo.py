"""Logo Vuot vach: chu VUOT VACH, Ton Ngo Khong treo tren mom da o cuoi chu. blender -b --factory-startup --python logo.py -- <out> <samples>
Anh nen trong suot; cat vien va nen WebP bang: python logo.py <out> <assets/logos>"""
import sys, os
if '--' not in sys.argv:
    from PIL import Image
    im = Image.open(f'{sys.argv[1]}/logo_swing.png'); im = im.crop(im.getbbox()); im.thumbnail((960, 480), Image.LANCZOS); im.save(f'{sys.argv[2]}/swing.webp', quality=90, method=6); print('swing', im.size)
    sys.exit()
HERE = os.path.dirname(os.path.abspath(__file__)); ARG = sys.argv[sys.argv.index('--') + 1:]
sys.argv = ['x', '--', ARG[0], '100', ARG[1], 'none']
exec(compile(open(os.path.join(HERE, 'scene.py'), encoding='utf8').read(), 'scene.py', 'exec'))
FONTS = os.path.join(HERE, '../../../node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-%s-900-normal.woff2')


def text(s, subset, size, depth, m, x, y, bevel):
    # tung tap chu mot file: Đ nam o tap vietnamese, con lai o latin
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.font = bpy.data.fonts.load(os.path.abspath(FONTS % subset))
    cu.size = size; cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = 4; cu.align_x = 'LEFT'; cu.space_character = 1.06; cu.resolution_u = 24
    o = bpy.data.objects.new('t', cu); COL.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (x, y, 0)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); w = o.matrix_world.copy(); bpy.data.objects.remove(o)
    me.transform(w); me.materials.clear(); n = bpy.data.objects.new('text', me); COL.objects.link(n); me.materials.append(m); bpy.context.view_layer.update(); return n


def word(m, y, dx, depth, bevel, S=2.05, s='VƯỢT VÁCH'):
    # chu ngoai Latin-1 (Ư, Ợ) nam o tap vietnamese: chia chuoi thanh tung doan cung tap, noi tiep theo x
    runs, out, x = [], [], dx
    for ch in s:
        sub = 'latin' if ord(ch) < 256 else 'vietnamese'
        if runs and runs[-1][0] == sub: runs[-1][1] += ch
        else: runs.append([sub, ch])
    for sub, part in runs:
        o = text(part, sub, S, depth, m, x, y, bevel); out.append(o); x = max(v.co.x for v in o.data.vertices) + .1
    return out


coll('logo')
face = mat('face', '#FF8A1F', .3, col2='#FF6A13', cscale=.8, coat=1); back = mat('back', '#14285C', .45, coat=.5)
parts = word(back, .12, .07, .16, .05) + word(face, 0, 0, .2, .045)
hi = max(v.co.x for o in parts for v in o.data.vertices)
for o in parts:
    for v in o.data.vertices: v.co.x -= hi / 2
hi /= 2
grey = rock_mat('grey', '#74736F', '#969490', '#BBB6AB', ('#4E5F2C', '#7C8F45'))
x = hi - .75; rockmass(mass((x + .25, .35, 4.75), (1.35, .65, .32), 3, .6), grey)
wukong((x - .1, -.55, 2.7), -10, ((x - .45, -.3, 4.5), (x + .35, -.3, 4.52)), ((x - .3, -.4, 1.95), (x + .25, -.4, 1.9)), look=(-60, 10))
W_, H_ = 2 * hi + 1.6, 7.0; stage(0, 3.0, W_)
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, round(1920 * H_ / W_), 100
if os.environ.get('CPU'): SC.cycles.device = 'CPU'
shoot('logo_swing', True)
