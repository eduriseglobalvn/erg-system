"""Cac phan cua duoi uoi de game tu gap tay chan: blender -b --factory-startup --python parts.py -- <out> <scale%> <samples> <trunk-l|trunk-c|trunk-r|arms-grip|arms-open|legs>
Tay va chan duoi thang dung de game uon doc theo xuong. Kem <viec>.json: vi tri khop, tinh bang pixel cua anh. Anh rong 6.4 don vi (1 don vi = 100 px game)."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); exec(compile(open(os.path.join(HERE, 'scene.py'), encoding='utf8').read(), 'scene.py', 'exec'))
job = JOBS[0]; WIDE = 6.4; CENTER = .62; J = {}
coll('stage'); stage(0, CENTER, WIDE); coll('orang'); M_ = materials()
W, H = r.resolution_x * r.resolution_percentage / 100, r.resolution_y * r.resolution_percentage / 100; S = W / WIDE
px = lambda p: [round(W / 2 + p[0] * S, 1), round(H / 2 - ((p[2] - CENTER) * math.cos(TILT) + p[1] * math.sin(TILT)) * S, 1)]
if job.startswith('trunk'):
    trunk(Matrix(), {'l': (-98, 4), 'c': (0, 30), 'r': (98, 4)}[job[-1]], M_); J = dict(scale=S, shoulder=[px((s * SHOULDER.x, 0, SHOULDER.z)) for s in (-1, 1)], hip=[px((s * HIP_.x, 0, HIP_.z)) for s in (-1, 1)])
elif job.startswith('arms'):
    for s in (-1, 1): arm((s, 0, 0), (s, -.02, 5), s, job == 'arms-grip', M_, 21 + s)
    J = dict(scale=S, x=[px((s, 0, 0))[0] for s in (-1, 1)], root=px((0, 0, 0))[1], mid=px((0, 0, UPPER))[1], end=px((0, 0, UPPER + FORE))[1])
else:
    for s in (-1, 1): leg((s, 0, 1.2), (s, -.02, -5), s, M_, 31 + s)
    J = dict(scale=S, x=[px((s, 0, 0))[0] for s in (-1, 1)], root=px((0, 0, 1.2))[1], mid=px((0, 0, 1.2 - THIGH))[1], end=px((0, 0, 1.2 - THIGH - SHIN))[1])
if os.environ.get('CPU'): SC.cycles.device = 'CPU'  # khi GPU 4 GB loi mai
json.dump(J, open(os.path.join(OUT, job + '.json'), 'w')); shoot(job, True)
