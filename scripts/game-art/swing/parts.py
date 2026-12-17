"""Cac phan cua Ton Ngo Khong de game tu gap tay chan: blender -b --factory-startup --python parts.py -- <out> <scale%> <samples> <trunk|heads-0|heads-1|arms-grip|arms-half|arms-open|legs|streamers>
Tay va chan duoi thang dung de game uon doc theo xuong. Kem <viec>.json: vi tri khop, tinh bang pixel cua anh. Anh rong 6.4 don vi (1 don vi = 100 px game)."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); exec(compile(open(os.path.join(HERE, 'scene.py'), encoding='utf8').read(), 'scene.py', 'exec'))
job = JOBS[0]; WIDE = 6.4; CENTER = .62; J = {}
coll('stage'); stage(0, CENTER, WIDE); coll('wukong'); M_ = materials()
W, H = r.resolution_x * r.resolution_percentage / 100, r.resolution_y * r.resolution_percentage / 100; S = W / WIDE
px = lambda p: [round(W / 2 + p[0] * S, 1), round(H / 2 - ((p[2] - CENTER) * math.cos(TILT) + p[1] * math.sin(TILT)) * S, 1)]
TURNS = (-115, -85, -55, -28, 0, 28, 55, 85, 115)  # goc quay dau; ngoanh thi bot ngua
if job == 'trunk':
    trunk(Matrix(), M_); J = dict(scale=S, shoulder=[px((s * SHOULDER.x, 0, SHOULDER.z)) for s in (-1, 1)], hip=[px((s * HIP_.x, 0, HIP_.z)) for s in (-1, 1)], neck=px(HEAD), knot=px(KNOT), tail=px(TAIL))
elif job.startswith('heads'):
    part = TURNS[:5] if job[-1] == '0' else TURNS[5:]; at = [Vector(((i - 2) * 1.28, 0, -.8)) for i in range(len(part))]
    for p, a in zip(at, part): head(Matrix.Translation(p), (a, 4 + 14 * max(0, 1 - abs(a) / 60)), M_)
    J = dict(scale=S, turns=part, neck=[px(p + Vector(HEAD)) for p in at])
elif job.startswith('arms'):
    for s in (-1, 1): arm((s, 0, 0), (s, -.02, 5), s, {'grip': True, 'half': 'half', 'open': False}[job[5:]], M_, 21 + s)
    J = dict(scale=S, x=[px((s, 0, 0))[0] for s in (-1, 1)], root=px((0, 0, 0))[1], mid=px((0, 0, UPPER))[1], end=px((0, 0, UPPER + FORE))[1])
elif job == 'streamers':
    at = [Vector((-1.6, 0, 1.3)), Vector((0, 0, 1.3)), Vector((1.6, 0, -.1))]; streamers(at, M_); J = dict(scale=S, at=[px(p) for p in at])
else:
    for s in (-1, 1): leg((s, 0, 1.2), (s, -.02, -5), s, M_, 31 + s)
    J = dict(scale=S, x=[px((s, 0, 0))[0] for s in (-1, 1)], root=px((0, 0, 1.2))[1], mid=px((0, 0, 1.2 - THIGH))[1], end=px((0, 0, 1.2 - THIGH - SHIN))[1])
if os.environ.get('CPU'): SC.cycles.device = 'CPU'  # khi GPU 4 GB loi mai
json.dump(J, open(os.path.join(OUT, job + '.json'), 'w')); shoot(job, True)
