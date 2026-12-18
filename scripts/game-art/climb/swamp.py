"""Hinh map dam lay. blender -b --factory-startup --python swamp.py -- <out> <ten,ten,...|all>
Dung lai khoi dung hinh va phan xuat anh cua desert.py. Be lun (ledge-sink) la be la sung noi tren mot tang bun mong, khong co da do ben duoi.
Bong bong bun (mud) dung tren mat be o goc toa do: game phong no to dan tu day roi cho no."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_S, PICK_S = sys.argv[sys.argv.index('--') + 1:][:2]
sys.argv = ['x', '--', OUT_S, 'none']
__file__ = os.path.join(HERE, 'desert.py')
exec(compile(open(__file__, encoding='utf8').read(), 'desert.py', 'exec'))

M.update(rock=mat('rock', '#6E6248', .85, bump=.8, bscale=5, col2='#4A4634', cscale=1.6), rock2=mat('rock2', '#8A7C58', .85, bump=.8, bscale=5, col2='#5E5A40', cscale=1.6),
         snow=mat('moss', '#7A9A3A', .85, bump=.5, bscale=46, col2='#56782E', cscale=2.2, sheen=.3), flame=mat('fl', '#E6FF7A', .4, emit=3.5), iron=mat('iron', '#33301F', .5, .5),
         wood=mat('w1', '#7A6240', .75, bump=.6, bscale=12, col2='#55432A', cscale=4), wood2=mat('w2', '#4E3E28', .8, bump=.6, bscale=12, col2='#352A1A'), rope=mat('rope', '#8FA04A', .9, bump=.5, bscale=40))
flagm = mat('flag', '#FF5C8A', .75, bump=.2, bscale=40, col2='#E83A6A', cscale=2, sheen=.5)
mudm = mat('mud', '#8A6238', .12, coat=1, col2='#6A4626', cscale=5); mud2 = mat('mud2', '#B08A50', .15, coat=1); pad = mat('pad', '#8FE04A', .35, coat=.5, col2='#5FC03A', cscale=6); pad2 = mat('pad2', '#4FA83A', .5)
lotus = mat('lotus', '#FF7AB0', .4, sss=.3, sheen=.4); yolk = mat('yolk', '#FFD23F', .4); barkm = mat('bark', '#5A4A34', .85, bump=.9, bscale=14, col2='#3E3222', cscale=4); hang = mat('hang', '#8FAA5A', .8, col2='#6A8A42', cscale=6)
reed = mat('reed', '#6FA03A', .6); tail = mat('tail', '#6A3E1F', .8, bump=.4, bscale=40); toadm = mat('toad', '#6FA83A', .3, coat=.6, col2='#3F7A2E', cscale=5); belly = mat('belly', '#E8E0A0', .4, coat=.4)
white = mat('white', '#FFFFFF', .2, coat=1); wart = mat('wart', '#C8E05A', .4); thorn = mat('thorn', '#D83A4A', .25, coat=.8); vine = mat('vine', '#4E6A2A', .7, bump=.3, bscale=30)
shellm = mat('shellm', '#C89A4A', .3, coat=.7, col2='#9A6A2A', cscale=5); wing = mat('wing', '#DFF7FF', .1, coat=1, emit=.3); bug = mat('bug', '#3AC8D8', .2, coat=1, col2='#1F8AA8', cscale=6); gas = mat('gas', '#B8FF6A', .3, emit=2.5)


def lily(x, y, r, z=.0, flower=False):
    o = lathe([(.01, 0), (r, .0), (r * 1.04, .025), (r, .04), (.01, .03)], pad, None, 32); o.location = (x, y, z); o.scale = (1, .8, 1)
    tube([(x, y - .02, z + .04), (x + r * .9, y - .1, z + .045)], .012, pad2)
    if flower:
        for k in range(7): a = k * math.tau / 7; ball((x + .07 * math.cos(a), y + .05 * math.sin(a), z + .1), (.06, .035, .06), lotus, None, (.5 * math.sin(a), -.5 * math.cos(a), 0))
        ball((x, y, z + .12), .04, yolk)


def cattails(x, y, n, seed, h=.9):
    rnd = random.Random(seed)
    for _ in range(n):
        xx = x + rnd.uniform(-.2, .2); q = h * rnd.uniform(.7, 1.1); lean = rnd.uniform(-.1, .1)
        tube([(xx, y, -.05), (xx + lean * .5, y, q * .6), (xx + lean, y, q)], .016, reed); tube([(xx + lean * .8, y, q * .74), (xx + lean, y, q * .98)], .045, tail)
        tube([(xx + .05, y, -.05), (xx + .12 + lean, y, q * .5), (xx + .3 + lean, y, q * .62)], [.03, .024, .003], reed)


def mangrove(x, y, h, seed):
    """Cay duoc: re cong nhu chan nhen, tan thap, reu ru."""
    rnd = random.Random(seed)
    tube([(x, y, h * .22), (x + h * .04, y, h * .5), (x - h * .03, y, h * .78)], [h * .07, h * .055, h * .04], barkm)
    for k in range(5): a = -1 + k * .5; tube([(x, y, h * .3), (x + math.sin(a) * h * .18, y - .05 * (k % 2), h * .2), (x + math.sin(a) * h * .3, y, -.08)], [h * .035, h * .03, h * .02], barkm)
    for s in (-1, 1): tube([(x, y, h * .6), (x + s * h * .2, y, h * .72), (x + s * h * .34, y, h * .7)], [h * .035, h * .025, h * .015], barkm)
    parts = [((x + rnd.uniform(-.38, .38) * h, y + rnd.uniform(-.1, .1), h * rnd.uniform(.74, .96)), (h * rnd.uniform(.12, .2),) * 3) for _ in range(14)]
    blob(parts, M['snow'], h * .03, 4)
    for _ in range(9): xx = x + rnd.uniform(-.4, .4) * h; ln = h * rnd.uniform(.15, .4); tube([(xx, y - .12, h * .74), (xx + rnd.uniform(-.03, .03), y - .12, h * .74 - ln)], [.03, .006], hang)


def firefly_lamp(x, y):
    lantern(x, y, 0, M)


def raft():  # be lun: la sung lon phu kin, mot tang bun mong nho giot ben duoi
    blob([((-1.05 + i * .3, .15, -.1), (.22, .5, .08)) for i in range(8)] + [((x, -.3, -.2 - d), (.1, .1, d)) for x, d in ((-.8, .1), (-.3, .16), (.25, .1), (.7, .18))], mudm, .03, 8)
    for x, y, r, f in ((-.78, .0, .36, False), (-.1, -.12, .42, True), (.68, .02, .4, False), (-.42, .42, .34, False), (.3, .44, .36, True), (.95, .4, .2, False)): lily(x, y, r, 0 if y < .3 else .01, f)
    for x in (-1.0, -.55, .0, .5, 1.02): tube([(x, -.36, -.12), (x + .03, -.4, -.3), (x, -.38, -.52)], [.03, .02, .004], hang)


def bubble():  # bong bong bun: day o goc toa do, vom cao .55
    lathe([(.01, 0), (.56, 0), (.54, .04), (.44, .06)] + [(.42 * math.cos(t * math.pi / 24), .06 + .5 * math.sin(t * math.pi / 24)) for t in range(1, 12)] + [(.01, .56)], mudm, None, 40).scale = (1, .75, 1)
    ball((-.14, -.27, .36), (.09, .03, .12), mud2, None, (0, -.5, 0)); ball((.2, -.25, .2), (.04, .02, .05), mud2)
    for x, r in ((-.5, .07), (.5, .09)): lathe([(.01, 0)] + [(r * math.cos(t * math.pi / 12), r * math.sin(t * math.pi / 12)) for t in range(0, 6)] + [(.01, r)], mudm, None, 20).location = (x, -.1, .03)


def toad(throw):
    R = empty(); R.rotation_euler = (0, 0, math.radians(42))
    ball((0, 0, .42), (.46, .4, .38), toadm, R); ball((0, -.14, .34), (.36, .3, .28), belly, R)
    for s in (-1, 1):
        ball((s * .22, -.1, .8), .15, toadm, R); ball((s * .22, -.2, .82), .1, white, R); ball((s * .22, -.29, .82), (.06, .03, .025), dark, R)
        ball((s * .42, .08, .15), (.2, .27, .15), toadm, R); ball((s * .36, -.3, .04), (.15, .18, .05), toadm, R)
    for x, y, z in ((-.3, .2, .7), (.1, .3, .72), (.34, .1, .62), (-.1, .34, .56), (.26, .3, .46)): ball((x, y, z), .05, wart, R)
    tube([(-.3, -.33, .56), (0, -.42, .48), (.3, -.33, .56)], .02, dark, R)
    up = [(-.4, 0, .5), (-.58, .02, .85), (-.5, .04, 1.2)] if throw else [(-.4, 0, .5), (-.54, -.1, .32), (-.44, -.22, .14)]
    tube(up, [.08, .065, .055], toadm, R); ball(up[-1], .085, toadm, R); tube([(.4, 0, .5), (.54, -.1, .32), (.44, -.22, .14)], [.08, .065, .055], toadm, R); ball((.44, -.22, .14), .085, toadm, R)
    if throw: ball((-.5, .04, 1.4), .17, mudm, R)


def brambles():  # bui gai do quan re: thap va rong nhu hang rao
    rnd = random.Random(8)
    for k, (cx, rx, rz) in enumerate(((-.3, .24, .46), (.04, .26, .6), (.32, .2, .44))): tube([(cx + rx * math.cos(t), -.03 * k, .02 + rz * max(0, math.sin(t))) for t in [math.pi * i / 8 for i in range(9)]], .05, vine)
    for i in range(18):
        a = rnd.uniform(-1.1, 1.1); x = -.46 + .92 * i / 17; z = rnd.uniform(.1, .45)
        tube([(x, -.08, z), (x + math.sin(a) * .1, -.12, z + math.cos(a) * .12), (x + math.sin(a) * .2, -.14, z + math.cos(a) * .24)], [.04, .03, .003], thorn)
    blob([((x, -.05, .0), (.18, .22, .06)) for x in (-.45, -.15, .15, .45)], M['snow'], .02, 5)


def snail_shell():  # vo oc lan: tam o goc toa do, vua vong va cham ban kinh 38 px
    ball((0, 0, 0), (.37, .3, .37), shellm)
    tube([(q * math.cos(a), -.3 + q * .25, q * math.sin(a)) for q, a in [(.03 + .012 * i * 1.0, i * .42) for i in range(28)]], .028, barkm)
    for k in range(8): a = k * math.tau / 8; ball((.36 * math.cos(a), -.05, .36 * math.sin(a)), .05, yolk)


def dragonfly():  # tam o goc toa do
    tube([(0, 0, .3), (0, 0, .05), (0, 0, -.38)], [.07, .08, .03], bug); ball((0, -.02, .34), .1, bug)
    for s in (-1, 1):
        ball((s * .07, -.08, .37), .06, thorn)
        for z, ln, a in ((.16, .44, .2), (.04, .4, -.2)): ball((s * (.08 + ln * .5), 0, z + a * ln * .5), (ln * .52, .012, .09), wing, None, (0, -s * a, 0))
    for z in (-.08, -.18, -.28): tube([(.05 * math.cos(t * math.tau / 10), .05 * math.sin(t * math.tau / 10), z) for t in range(10)], .014, yolk, cyclic=True)


def gas_vent():  # mieng bun phun khi
    lathe([(.02, -.05), (.36, -.05), (.3, .08), (.2, .22), (.2, .3), (.14, .3), (.12, .2), (.02, .18)], mudm); ball((0, 0, .26), (.13, .13, .05), gas)
    for x, r in ((-.32, .07), (.3, .09)): ball((x, -.12, r * .5), r, mudm)
    blob([((.3 * math.cos(a), .3 * math.sin(a), .0), (.13, .13, .06)) for a in (.4, 2.0, 3.3, 4.6, 5.6)], M['snow'], .02, 4)


def swamp_ground():
    ledge(-6.9, 6.9, 0, 1.5, M, 77, .02); mangrove(-5.6, .9, 2.6, 1); mangrove(5.5, .9, 2.8, 5); cattails(-4.3, .7, 5, 2); cattails(4.2, .7, 4, 3, 1.1); cattails(6.5, .5, 3, 4, .7); firefly_lamp(-3.3, .45)
    for x, r, f in ((-2.2, .3, True), (-1.5, .22, False), (2.6, .32, False), (3.3, .24, True)): lily(x, .2, r, .01, f)


swamp_items = {
    'ground': (14.2, 5.4, .7, swamp_ground),
    'ledge-wide': (5.2, 5, -.1, lambda: (ledge(-1.8, 1.8, 0, 2.0, M, 34, .7), mangrove(1.05, .9, 1.9, 2), cattails(-1.35, .6, 4, 4, .8), lily(-.5, .2, .24, .01, True))),
    'ledge-lamp': (4.6, 4, -.1, lambda: (ledge(-1.5, 1.5, 0, 1.1, M, 55, .6), firefly_lamp(-.9, .5), cattails(1.05, .7, 5, 3, .9))),
    'ledge-mid': (4, 4, -.2, lambda: (ledge(-1.15, 1.15, 0, 1.3, M, 21, .7), cattails(-.75, .7, 4, 5, .9), lily(.6, .25, .2, .01))),
    'ledge-small': (3, 3, -.3, lambda: ledge(-.75, .75, 0, .9, M, 12, .6)),
    'ledge-sink': (4, 4, -.2, raft),
    'ledge-crack': (3, 3, -.3, crack),
    'summit': (6.8, 6.8, -.4, lambda: (ledge(-2.4, 2.4, 0, 2.2, M, 88, .75), flag(), mangrove(-1.75, .95, 2.1, 6), cattails(1.5, .7, 5, 6, 1.1), cattails(2.1, .8, 3, 7, .7), lily(.9, .25, .26, .01, True))),
    'fence': (2, 2, .3, brambles), 'boulder': (1.2, 1.2, 0, snail_shell), 'saw': (1.4, 1.4, 0, dragonfly), 'beam': (1.4, 1.4, .2, gas_vent), 'mud': (2, 2, .3, bubble),
    'thrower': (2.6, 2.6, .8, lambda: toad(False)), 'thrower-armed': (2.6, 2.6, .8, lambda: toad(True)), 'ball': (1, 1, 0, lambda: (ball((0, 0, 0), .17, mudm), ball((-.05, -.13, .06), (.05, .02, .06), mud2))),
}


def fog_mat(a, b):
    """Dam lay: cang xa cang chim vao suong xanh vang."""
    m = haze_mat(a, b, None, 0); em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs['Color'].links[0].from_node.color_ramp.elements
    e[0].color = rgb('#B8C88A'); e[1].color = rgb('#4A6A5A'); return m


def swamp_bg():
    sun('key', 3.0, '#F0F0B0', (.4, .6, -.5)); sun('fill', 1.0, '#8FD0A0', (-.5, .6, -.4), .5)
    SC.world = world([(0, '#3A4A2E'), (.3, '#7A8A52'), (.42, '#D8D89A'), (.56, '#8AA878'), (.9, '#3A5A4E')], 1.0)
    rnd = random.Random(47); trunk = fog_mat('#5A4E38', '#3E3626'); leafm = [fog_mat(a, b) for a, b in (('#5A7A3A', '#3E5E2E'), ('#6F8F42', '#4A6A32'), ('#4A6A3E', '#33503A'))]
    box((0, 80, 1.2), (260, 150, 1), fog_mat('#5A7048', '#3E5238'), None, 0)
    ball((34, 150, 78), 15, mat('moon', '#F7F7D0', .5, emit=1.6), None, (0, 0, 0), 32)
    for _ in range(26):  # cay duoc xa: than cong, re choai, tan det
        y = rnd.uniform(60, 132); x = rnd.choice((-1, 1)) * rnd.uniform(.12, .85) * y; h = rnd.uniform(26, 62) * (.6 + y / 220); r = h * .035; lean = rnd.uniform(-.15, .15) * h
        tube([(x, y, 0), (x + lean * .4, y, h * .5), (x + lean, y, h * .82)], [r * 1.5, r, r * .7], trunk, None, 5)
        for k in range(4): a = -1 + k * .66; tube([(x + lean * .15, y, h * .2), (x + math.sin(a) * h * .14, y - 1, h * .12), (x + math.sin(a) * h * .24, y - 1, 0)], r * .5, trunk, None, 4)
        blob([((x + lean + rnd.uniform(-.3, .3) * h, y + rnd.uniform(-2, 2), h * rnd.uniform(.78, .98)), (h * rnd.uniform(.1, .17), h * .1, h * rnd.uniform(.06, .1))) for _ in range(9)], rnd.choice(leafm), h * .02, 3)
        for _ in range(5): xx = x + lean + rnd.uniform(-.3, .3) * h; tube([(xx, y - 1, h * .8), (xx, y - 1, h * rnd.uniform(.5, .7))], [r * .35, r * .1], leafm[1], None, 3)
    padf = fog_mat('#7FB84A', '#5A9A3E')
    for _ in range(60): y = rnd.uniform(40, 120); x = rnd.uniform(-.9, .9) * y; s = rnd.uniform(1.2, 2.6); ball((x, y, 1.8), (s, s, .12), padf, None, (0, 0, 0), 12)
    mist = fog_mat('#C8D8A0', '#A8C090')
    for _ in range(14): cx = rnd.uniform(-80, 80); y = rnd.uniform(70, 120); blob([((cx + rnd.uniform(-12, 12), y, 2.5 + rnd.uniform(0, 2)), (rnd.uniform(6, 10), 3, rnd.uniform(.8, 1.4))) for _ in range(5)], mist, .5, 6)
    fly = mat('fly', '#E6FF7A', .4, emit=5)
    for _ in range(40): y = rnd.uniform(50, 110); ball((rnd.uniform(-.8, .8) * y, y, rnd.uniform(6, 60)), rnd.uniform(.25, .5), fly, None, (0, 0, 0), 8)


deliver(swamp_items, swamp_bg, PICK_S)
