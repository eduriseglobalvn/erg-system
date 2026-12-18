"""Hinh map hang bang. blender -b --factory-startup --python ice.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_I, PICK_I = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_I, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

icem = mat('ice', '#8FD6FF', .06, sss=.6, coat=1); sharp = mat('sharp', '#5FB8FF', .05, sss=.3, coat=1); thin = mat('thin', '#BFF3F0', .1, sss=.5, coat=1, col2='#6ECFD6', cscale=9)
M.update(rock=mat('rock', '#6F86C9', .55, bump=.6, bscale=5, col2='#4A5FA8', cscale=1.6, coat=.4), rock2=mat('rock2', '#8FA6E0', .5, bump=.6, bscale=5, col2='#6079BF', cscale=1.6, coat=.4),
         snow=mat('frost', '#DFF4FF', .12, sss=.45, coat=1, bump=.1, bscale=14, col2='#A9DDFB', cscale=2.5), ice=icem, crystal=mat('cry', '#4FE3FF', .08, coat=1, emit=.6), flame=mat('fl', '#FFB347', .4, emit=3))
flagm = mat('flag', '#FF4F9A', .75, bump=.2, bscale=40, col2='#E0337C', cscale=2, sheen=.5)
navy = mat('navy', '#2B3A6B', .45, sheen=.4); white = mat('white', '#F7FAFF', .5, sss=.3); orange = mat('orange', '#FF9A1F', .5)


def shard(a, b, r, m=None):
    """Manh bang sau canh, day o a, mui nhon o b."""
    a, b = Vector(a), Vector(b); d = b - a; bm = bmesh.new()
    bmesh.ops.create_cone(bm, segments=6, radius1=r, radius2=r * .04, depth=d.length, cap_ends=True)
    o = from_bm(bm, 'shard', m or icem, None, False); o.location = (a + b) / 2; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return o


def spire(x, y, h, seed):
    rnd = random.Random(seed)
    shard((x, y, -.1), (x + rnd.uniform(-.08, .08) * h, y, h), h * .15)
    for s in (-1, 1): q = h * rnd.uniform(.35, .6); shard((x + s * h * .13, y - .05, -.1), (x + s * h * rnd.uniform(.16, .28), y - .05, q), q * .17)


def thin_ice():
    rnd = random.Random(9); x = -.78
    while x < .7:
        w = rnd.uniform(.3, .46); stone((x + w / 2, .1, -.17), (w * 1.08, 1.0, .34), thin, rnd.random()); x += w
    for x in (-.5, -.1, .3, .55): shard((x, -.2, -.3), (x + .01, -.2, -.62 - rnd.uniform(0, .16)), .09, thin)


def spikes():
    for x, h, lean in ((-.42, .50, -.14), (-.16, .74, .05), (.12, .62, -.05), (.4, .48, .15)): shard((x, 0, -.06), (x + lean, -.02, h), .13, sharp)
    for x, h, lean in ((-.3, .34, .1), (0, .4, -.12), (.27, .32, .06)): shard((x, -.14, -.06), (x + lean, -.18, h), .09, icem)
    blob([((x, -.05, .0), (.18, .22, .07)) for x in (-.45, -.15, .15, .45)], M['snow'], .02, 5)


def penguin(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(48))
    ball((0, 0, .52), (.36, .32, .50), navy, R); ball((0, -.13, .48), (.27, .22, .40), white, R); ball((0, 0, 1.08), (.27, .26, .25), navy, R)
    for s in (-1, 1):
        ball((s * .1, -.2, 1.12), (.085, .05, .1), white, R); ball((s * .1, -.245, 1.12), (.03, .02, .04), dark, R); ball((s * .16, -.12, .04), (.13, .2, .05), orange, R)
    tube([(0, -.22, 1.03), (0, -.34, 1.01), (0, -.44, .98)], [.06, .045, .004], orange, R)
    tube([(.25 * math.cos(t * math.tau / 12), .25 * math.sin(t * math.tau / 12), .88) for t in range(12)], .06, red, R, cyclic=True)
    tube([(.12, -.2, .86), (.16, -.34, .7), (.18, -.36, .5)], [.06, .065, .05], red, R)
    up = [(-.33, 0, .78), (-.52, .02, 1.02), (-.48, .04, 1.34)] if throw else [(-.33, 0, .78), (-.46, -.06, .56), (-.44, -.14, .34)]
    tube(up, [.09, .08, .05], navy, R); tube([(.33, 0, .78), (.46, -.06, .56), (.44, -.14, .34)], [.09, .08, .05], navy, R)
    if throw: stone((-.46, .04, 1.52), (.34, .34, .34), icem, 3).parent = R


def geyser():
    lathe([(.02, -.05), (.34, -.05), (.30, .12), (.2, .26), (.22, .34), (.16, .34), (.13, .24), (.02, .2)], M['rock2']); ball((0, 0, .28), (.14, .14, .05), M['crystal'])
    for k in range(6): a = k * math.tau / 6 + .3; shard((.27 * math.cos(a), .27 * math.sin(a), .0), (.4 * math.cos(a), .4 * math.sin(a), .4), .07, M['crystal'])
    blob([((x, -.05, -.0), (.18, .24, .07)) for x in (-.3, 0, .3)], M['snow'], .02, 4)


def icicle():  # goc bam vao tran o goc toa do, mui chuc xuong
    shard((0, 0, .04), (0, 0, -.95), .16, sharp); shard((-.14, 0, .04), (-.16, 0, -.5), .1); shard((.13, .03, .04), (.16, 0, -.4), .09)
    blob([((x, 0, .04), (.14, .14, .06)) for x in (-.15, 0, .15)], M['snow'], .02, 4)


def ice_ground():
    _ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); spire(-5.8, .8, 2.2, 1); spire(-4.9, 1.0, 1.3, 2); spire(5.4, .9, 2.4, 3); spire(6.2, .6, 1.4, 4); lantern(-3.3, .45, 0, M); crystal((3.6, .4, 0), M, 2, 1.2)


ice_items = {
    'ground': (14.2, 5, .6, ice_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (_ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), spire(1.15, .85, 1.7, 5), crystal((-1.35, .5, 0), M, 4, 1.2))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (_ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), lantern(-.9, .5, 0, M), spire(1.05, .8, 1.1, 7))),
    'ledge-mid': (4, 4, -.2, lambda: (_ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), spire(-.75, .8, 1.2, 8))),
    'ledge-small': (3, 3, -.3, lambda: _ledge(-.75, .75, 0, .9, M, 12, .6)),
    'ledge-crack': (3, 3, -.3, thin_ice),
    'summit': (6.8, 6.8, -.4, lambda: (_ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), spire(-1.8, .85, 1.9, 9), spire(1.9, .85, 1.5, 10), crystal((1.2, .5, 0), M, 6, 1.1))),
    'fence': (2, 2, .3, spikes), 'thrower': (2.6, 2.6, .8, lambda: penguin(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: penguin(True)), 'ball': (1, 1, 0, lambda: stone((0, 0, 0), (.34, .34, .34), icem, 3)),
    'beam': (1.4, 1.4, .2, geyser), 'icicle': (1.2, 1.6, -.4, icicle),
}


def cave_mat(a, b):
    """Da bang cua hang: cang xa cang hoa vao anh sang xanh."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#A8ECFF'); e[1].color = rgb('#3B62C8'); return m


def ice_bg():
    sun('key', 3.2, '#BFE9FF', (.5, .6, -.62)); sun('fill', 1.2, '#7C8CFF', (-.5, .6, -.3), .5)
    SC.world = world([(0, '#0E1B4A'), (.30, '#1F3F8F'), (.42, '#59B6F0'), (.52, '#BDF3FF'), (.66, '#3F7FD6'), (.9, '#13225E')], 1.0)
    nx, ny = 320, 210; bm = bmesh.new(); vs = []
    def height(x, y):
        p = Vector((x * .05, y * .05, 3.3)); wall = abs(x) - (8 + .34 * y) - 6 * noise.noise(p * 2)
        return 2 + 2.5 * noise.noise(p * 1.3) + 1.2 * noise.noise(p * 4) + min(130, max(0, wall) * 2.4)
    for j in range(ny):
        y = 24 + 120 * j / (ny - 1)
        for i in range(nx): x = -95 + 190 * i / (nx - 1); vs.append(bm.verts.new((x, y, height(x, y))))
    for j in range(ny - 1):
        for i in range(nx - 1): k = j * nx + i; bm.faces.new((vs[k], vs[k + 1], vs[k + nx + 1], vs[k + nx]))
    from_bm(bm, 'cave', cave_mat('#6FA8E8', '#3F62B8'))
    rnd = random.Random(12); near = cave_mat('#9FD8FF', '#5C8FE0'); far = cave_mat('#7FB6F0', '#4A6FC8')
    for _ in range(80):  # mang bang moc tu nen
        y = rnd.uniform(40, 138); x = rnd.uniform(-.5, .5) * y; h = rnd.uniform(4, 20) * (.6 + y / 140); z = height(x, y) - 1
        shard((x, y, z), (x + rnd.uniform(-.08, .08) * h, y, z + h), h * .13, near if y < 85 else far)
    for _ in range(70):  # nhu bang ru tu tran
        y = rnd.uniform(48, 138); x = rnd.uniform(-.55, .55) * y; tip = 15 + y * rnd.uniform(.30, .62)
        shard((x, y, 170), (x + rnd.uniform(-2, 2), y, tip), (170 - tip) * .07, near if y < 85 else far)


deliver(ice_items, ice_bg, PICK_I)
