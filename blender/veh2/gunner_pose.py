# The Technical's gunner: one of the game's own soldiers (tex/marine/skint.js), re-posed with his hands on the gun's spade grips.
# Two-bone IK on each arm, linear-blend skinning with the kit's own weights (2 bones a vertex). Output: Blender axes, metres.
import json, base64, struct, math, sys
import numpy as np
SITE = '/home/claude/q/site'; KIT = sys.argv[1] if len(sys.argv) > 1 else 'loaderM'
s = open(SITE + '/tex/marine/skint.js').read().split('||{},', 1)[-1]; D = json.loads(s[s.index('{'):s.rindex('}') + 1])
K = D[KIT]; BN = [b[0] for b in K['bones']]; PAR = [b[1] for b in K['bones']]; HEAD = np.array([b[2] for b in K['bones']], float)
bi = {n: i for i, n in enumerate(BN)}
def rot_align(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = float(np.dot(a, b))
    if c > 1 - 1e-9: return np.eye(3)
    if c < -1 + 1e-9:
        ax = np.cross(a, [1, 0, 0]); ax = ax if np.linalg.norm(ax) > 1e-6 else np.cross(a, [0, 1, 0]); ax /= np.linalg.norm(ax)
        return 2 * np.outer(ax, ax) - np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + vx + vx @ vx / (1 + c)
# every bone's world transform x -> R x + t (identity unless posed)
R = [np.eye(3) for _ in BN]; T = [np.zeros(3) for _ in BN]
def pose_arm(side, target, pole):
    a, f, h = bi['arm.' + side], bi['fore.' + side], bi['hand.' + side]
    S, E, H = HEAD[a], HEAD[f], HEAD[h]; L1 = np.linalg.norm(E - S); L2 = np.linalg.norm(H - E)
    tgt = np.array(target, float); d = min(np.linalg.norm(tgt - S), (L1 + L2) * .999); u = (tgt - S) / np.linalg.norm(tgt - S)
    al = math.acos(max(-1, min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))))
    p = np.array(pole, float); p = p - p.dot(u) * u; p /= np.linalg.norm(p)
    E2 = S + L1 * (math.cos(al) * u + math.sin(al) * p); H2 = S + d * u
    Ra = rot_align(E - S, E2 - S); W = rot_align(Ra @ (H - E), H2 - E2) @ Ra
    R[a] = Ra; T[a] = S - Ra @ S                       # about the shoulder
    for b in (f, h): R[b] = W; T[b] = E2 - W @ E       # the forearm and hand follow
# game axes: x forward, y up, z right. Hands on the grips in front of the chest
ch = HEAD[bi['arm.R']]
GRIP = dict(x=.40, y=ch[1] - .17, z=.11)
pose_arm('R', (GRIP['x'], GRIP['y'], GRIP['z']), (0, -1, .7))
pose_arm('L', (GRIP['x'], GRIP['y'], -GRIP['z']), (0, -1, -.7))
def part(name):
    ref = K['parts'][name]; kit = ref if isinstance(ref, str) else KIT; d = D[kit]['parts'][name]
    P = np.frombuffer(base64.b64decode(d['p']), '<i2').reshape(-1, 3) / 1000.0
    N = np.frombuffer(base64.b64decode(d['nm']), 'i1').reshape(-1, 3) / 127.0
    U = np.frombuffer(base64.b64decode(d['uv']), '<u2').reshape(-1, 2) / 65535.0
    SI = np.frombuffer(base64.b64decode(d['si']), 'u1').reshape(-1, 2); SW = np.frombuffer(base64.b64decode(d['sw']), 'u1') / 255.0
    out = np.zeros_like(P); on = np.zeros_like(N)
    for k in range(2):
        w = SW if k == 0 else 1 - SW
        for b in np.unique(SI[:, k]):
            m = SI[:, k] == b; out[m] += w[m, None] * (P[m] @ R[b].T + T[b]); on[m] += w[m, None] * (N[m] @ R[b].T)
    on /= np.linalg.norm(on, axis=1, keepdims=True) + 1e-9
    # -> Blender (X = x, Y = -z, Z = y)
    V = np.stack([out[:, 0], -out[:, 2], out[:, 1]], 1); NB = np.stack([on[:, 0], -on[:, 2], on[:, 1]], 1)
    return {'tex': D[kit]['tex'] + '_' + name, 'V': np.round(V, 4).ravel().tolist(), 'N': np.round(NB, 3).ravel().tolist(), 'UV': np.round(U, 5).ravel().tolist()}
out = {'kit': KIT, 'grip': [GRIP['x'], -GRIP['z'], GRIP['y']], 'parts': {n: part(n) for n in ('body', 'helmet')}}
json.dump(out, open('/home/claude/tech3/gunner.json', 'w'), separators=(',', ':'))
print('gunner', KIT, {n: len(p['V']) // 9 for n, p in out['parts'].items()}, 'tris; textures', [p['tex'] for p in out['parts'].values()])
