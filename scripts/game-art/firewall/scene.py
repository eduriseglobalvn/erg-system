"""Sample scene of the hacking game. blender -b --factory-startup --python scene.py -- <out.png> <scale%> <samples> [phone|door]"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

OUT, PCT, SPP, VIEW = (sys.argv[sys.argv.index('--') + 1:] + [None])[:4]
OUT = os.path.abspath(OUT)
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene


def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def mat(col, rough=.5, metal=0, emit=0, coat=0, grain=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True
    nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = rgb(col)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    if emit:
        p.inputs['Emission Color'].default_value = rgb(col); p.inputs['Emission Strength'].default_value = emit
    if grain:  # worn paint: the roughness and the surface vary a little
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; n.inputs['Detail'].default_value = 7
        tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = grain; b.inputs['Distance'].default_value = .03
        nt.links.new(n.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])
        r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough - .18; r.inputs['To Max'].default_value = rough + .18
        nt.links.new(n.outputs[0], r.inputs['Value']); nt.links.new(r.outputs[0], p.inputs['Roughness'])
    return m


def link(me, m, loc=(0, 0, 0), rot=0, bevel=0, smooth=False):
    o = bpy.data.objects.new('o', me); SC.collection.objects.link(o)
    me.materials.append(m); o.location = loc; o.rotation_euler = (0, 0, rot)
    if smooth:
        for f in me.polygons: f.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    return o


def solid(make, m, **kw):
    bm = bmesh.new(); make(bm); me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free()
    return link(me, m, **kw)


def box(c, s, m, rot=0, bevel=.05):
    def make(bm):
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector(a * b for a, b in zip(v.co, s))
    return solid(make, m, loc=c, rot=rot, bevel=bevel)


def prism(c, r, h, m, n=6, top=None, rot=0, bevel=.06):
    return solid(lambda bm: bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if top is None else top, depth=h), m, loc=(c[0], c[1], c[2] + h / 2), rot=rot, bevel=bevel, smooth=n > 12)


def ball(c, s, m):
    o = solid(lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=1), m, loc=c, smooth=True)
    o.scale = s if hasattr(s, '__len__') else (s,) * 3
    return o


def tube(pts, r, m):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for p, c in zip(s.bezier_points, pts): p.co = c; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('t', cu); SC.collection.objects.link(o); cu.materials.append(m)
    return o


NAVY, SLATE, STEEL = mat('#2A5478', .55, .05, grain=.25), mat('#3F7FA3', .5, .05, grain=.3), mat('#9DB4C0', .35, .7, grain=.2)
CREAM, DARK = mat('#F3E7CF', .5, 0, coat=.2, grain=.15), mat('#10273B', .35, .1)
TEAL, AMBER, RED = mat('#1FD6B4', .4, 0, 2.6), mat('#FF9A1F', .4, 0, 2.4), mat('#FF2A12', .4, 0, 2.6)
GLASS = mat('#0B2233', .08, 0, coat=1)


def gate(c, ang, r, state, s=1):
    """One door of a machine: closed behind a shield (its owner knows that question) or broken open."""
    x, y = c[0] + math.cos(ang) * r, c[1] + math.sin(ang) * r
    z = c[2]
    box((x, y, z + .55 * s), (.22 * s, 1.0 * s, 1.1 * s), STEEL, ang, .06 * s)
    off = .13 * s
    x2, y2 = x + math.cos(ang) * off, y + math.sin(ang) * off
    glow = TEAL if state else RED
    if state:
        box((x2, y2, z + .5 * s), (.08 * s, .74 * s, .84 * s), DARK, ang, .03)
        for k in (-.2, 0, .2):
            box((x2 + math.cos(ang) * .05, y2 + math.sin(ang) * .05, z + (.5 + k) * s), (.04, .56 * s, .06 * s), glow, ang, .01)
    else:
        box((x2, y2, z + .5 * s), (.06 * s, .74 * s, .84 * s), glow, ang, .02)
        for k in range(5):
            a = ang + random.uniform(-.5, .5); d = random.uniform(.35, .8) * s
            box((x + math.cos(a) * d, y + math.sin(a) * d, z + .07), (.2 * s, .14 * s, .12 * s), STEEL, random.uniform(0, 3), .03)


def base(x, y, roof, s=1, broken=(), height=1.9, z=0):
    """The machine of one student: a six-sided plate, a tower with a dish, doors on the sides the camera sees."""
    prism((x, y, z), 2.3 * s, .38, NAVY, rot=math.pi / 6)
    prism((x, y, z + .38), 2.0 * s, .12, SLATE, rot=math.pi / 6)
    top = z + .5
    prism((x, y, top), 1.12 * s, height * s, CREAM, rot=math.pi / 6, bevel=.1)
    for k in range(3):
        prism((x, y, top + (.5 + k * .42) * s), 1.16 * s, .07 * s, SLATE, rot=math.pi / 6, bevel=.02)
    prism((x, y, top + height * s), 1.25 * s, .2 * s, roof, rot=math.pi / 6)
    prism((x, y, top + (height + .2) * s), 1.0 * s, .5 * s, roof, top=.45 * s, rot=math.pi / 6)
    ball((x, y, top + (height + .86) * s), .2 * s, TEAL if not broken else AMBER)
    for i, a in enumerate((-math.pi / 2, -math.pi / 6, -5 * math.pi / 6)):
        gate((x, y, top), a, 1.14 * s, i not in broken, s)
    for a in (math.pi / 6, 5 * math.pi / 6):
        box((x + math.cos(a) * 1.5 * s, y + math.sin(a) * 1.5 * s, top + .4 * s), (.5 * s, .5 * s, .8 * s), SLATE, a)
    return (x, y, top)


# ground: a board of plates with gaps the light runs in
solid(lambda bm: bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=300), DARK, loc=(0, 0, -.5))
for i in range(-20, 21):
    for j in range(-9, 30):
        if random.random() < .9:
            h = random.choice((.18, .22, .3, .42))
            box((i * 1.55, j * 1.55, -.5 + h / 2), (1.42, 1.42, h), SLATE if random.random() < .22 else NAVY, 0, .06)
            if random.random() < .16:
                g = random.choice((TEAL, TEAL, AMBER))
                box((i * 1.55, j * 1.55, -.5 + h + .01), (random.choice((.5, 1.0)), .07, .04), g, random.choice((0, math.pi / 2)), .01)

ROOFS = [mat(c, .42, .05, coat=.35, grain=.12) for c in ('#E4572E', '#2E86AB', '#F2B134', '#7FB069', '#C8553D')]
me = base(-1.6, -3.2, ROOFS[0], 1.15, broken=(1,))
foes = [base(-8.6, 1.0, ROOFS[1], .95), base(6.6, -2.2, ROOFS[2], .95, broken=(0,)), base(9.6, 5.2, ROOFS[3], .9), base(-9.4, 8.2, ROOFS[4], .85)]

# the school's main server, the goal of the last two minutes
X, Y = .6, 8.4
for k, (r, h) in enumerate(((3.6, .5), (3.0, .5), (2.3, 3.4), (1.7, 1.3))):
    prism((X, Y, sum(v for _, v in ((3.6, .5), (3.0, .5), (2.3, 3.4), (1.7, 1.3))[:k])), r, h, (NAVY, SLATE, CREAM, STEEL)[k], n=8, rot=math.pi / 8, bevel=.1)
for k in range(4):
    prism((X, Y, 1.55 + k * .72), 2.36, .16, AMBER, n=8, rot=math.pi / 8, bevel=.02)
ball((X, Y, 6.6), 1.0, GLASS)
for t in (0, 1.1, 2.2):
    bpy.ops.mesh.primitive_torus_add(major_radius=1.35, minor_radius=.06, location=(X, Y, 6.6), rotation=(1.2, t, .3), major_segments=72)
    bpy.context.object.data.materials.append(AMBER)

# cables between the machines, with packets on their way
CABLE = mat('#14283A', .45, .3)
for (x, y, z), busy in zip(foes + [(X, Y - 2.6, .5)], (0, 1, 0, 0, 0)):
    a = Vector((me[0], me[1], .35)); b = Vector((x, y, .35)); d = (b - a).normalized()
    a += d * 2.5; b -= d * 2.1; mid = (a + b) / 2 + Vector((0, 0, .25))
    tube([a, mid, b], .2, CABLE)
    tube([a + Vector((0, 0, .17)), mid + Vector((0, 0, .17)), b + Vector((0, 0, .17))], .05, AMBER if busy else TEAL)
    for t in (.25, .6, .85):
        p = a.lerp(b, t); ball((p.x, p.y, p.z + .42), .13, AMBER if busy else TEAL)

# the student's bot, bringing data home from the broken door
before = {o.name for o in SC.objects}
B = Vector((0, 0, 0))
SHELL, TRIM = mat('#F7F3EA', .28, 0, coat=.8), ROOFS[0]
ball(B, (.78, .72, .68), SHELL)
ball(B + Vector((-.16, -.34, .06)), (.6, .46, .42), GLASS)
for dx in (-.38, .02):
    ball(B + Vector((dx, -.76, .1)), (.1, .05, .15), TEAL)
for s in (-1, 1):
    ball(B + Vector((s * .82, .02, .02)), (.16, .26, .26), TRIM)
    tube([B + Vector((s * .66, -.1, -.4)), B + Vector((s * .78, -.35, -.72)), B + Vector((s * .46, -.5, -.95))], .08, STEEL)
prism(B + Vector((0, .05, .62)), .1, .3, STEEL, n=20, bevel=.02); ball(B + Vector((0, .05, 1.0)), .12, RED)
ball(B + Vector((0, .12, -.92)), (.42, .36, .4), SHELL)  # a small body, floating on a jet
prism(B + Vector((0, .12, -1.5)), .12, .22, STEEL, n=20, top=.22, bevel=.02); ball(B + Vector((0, .12, -1.62)), (.16, .16, .26), AMBER)
CRATE = B + Vector((0, -.72, -1.0))  # the data it carries: a framed cube with a bright core
box(CRATE, (.5, .5, .5), TEAL, .3, .06)
for x in (-1, 1):
    for y in (-1, 1):
        c, n = math.cos(.3), math.sin(.3); x1, y1 = x * .28, y * .28
        box(CRATE + Vector((x1 * c - y1 * n, x1 * n + y1 * c, 0)), (.1, .1, .66), DARK, .3, .02)
for k in (-1, 1):
    for d, size in (((0, -.28), (.66, .1, .1)), ((0, .28), (.66, .1, .1)), ((-.28, 0), (.1, .66, .1)), ((.28, 0), (.1, .66, .1))):
        c, n = math.cos(.3), math.sin(.3)
        box(CRATE + Vector((d[0] * c - d[1] * n, d[0] * n + d[1] * c, k * .28)), size, DARK, .3, .02)
for k in range(5):
    ball(B + Vector((.55 + k * .42, .3 + k * .12, -.35 - k * .05)), .17 - k * .028, TEAL)

rig = bpy.data.objects.new('bot', None); SC.collection.objects.link(rig)
for o in [o for o in SC.objects if o.name not in before and o is not rig]: o.parent = rig
rig.location = (2.75, -6.4, 3.0); rig.scale = (1.5,) * 3; rig.rotation_euler = (0, .1, -.22)


def area(loc, size, power, col, target=(0, 0, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = rgb(col)[:3]
    o = bpy.data.objects.new('l', l); SC.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


area((-14, -14, 16), 6, 9000, '#FFE2BD')
area((16, 4, 13), 9, 3600, '#8FD0FF')
area((0, 22, 14), 10, 4200, '#FFB184', (0, 8, 2))
w = bpy.data.worlds.new('w'); SC.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = rgb('#274A66'); bg.inputs[1].default_value = 1.1

cam = bpy.data.cameras.new('c'); 
at, aim, cam.lens, cam.shift_y = {
    None: ((1.0, -25, 17), (.3, 1.4, 2.5), 34, -.035),
    'phone': ((-.6, -24, 22), (-.6, .6, 1), 30, -.04),
    'door': ((7.6, -15, 7.5), (8.9, -2.2, 1.6), 36, 0),
}[VIEW]
co = bpy.data.objects.new('c', cam); SC.collection.objects.link(co); SC.camera = co
co.location = at; co.rotation_euler = (Vector(aim) - co.location).to_track_quat('-Z', 'Y').to_euler()

R = SC.render
R.engine = 'CYCLES'; R.resolution_x, R.resolution_y, R.resolution_percentage = *((900, 1948) if VIEW == 'phone' else (1600, 900)), int(PCT)
SC.cycles.samples = int(SPP); SC.cycles.use_denoising = True; SC.cycles.max_bounces = 6
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    SC.cycles.device = 'GPU'
except Exception as e:
    print('CPU:', e)
SC.view_settings.view_transform = 'AgX'
SC.view_settings.look = next((l.identifier for l in type(SC.view_settings).bl_rna.properties['look'].enum_items if 'Medium High' in l.name), SC.view_settings.look)
R.image_settings.file_format = 'PNG'; R.filepath = OUT
bpy.context.view_layer.update()
for name, (x, y, z), top in [('me', me, 3.2)] + [(f'foe{i}', f, 3.0) for i, f in enumerate(foes)] + [('server', (X, Y, 0), 8.2)]:  # where the name tags go, in % of the picture
    p, q = (world_to_camera_view(SC, co, Vector((x, y, h))) for h in (z + top, 0))
    print('TAG', name, round(p.x * 100, 1), round(100 - p.y * 100, 1), 'foot', round(100 - q.y * 100, 1))
bpy.ops.render.render(write_still=True)
