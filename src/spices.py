"""Makes the whole-spice models for Garam Masala and Chaat Masala (3d/garam.bin, 3d/chat.bin).
Run from the website folder: python src/spices.py   (needs numpy and scipy)"""
import gzip, json, struct
import numpy as np
from scipy.spatial import ConvexHull
pi, tau = np.pi, 2 * np.pi

def lin(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def ramp(t, a, b): t = np.clip(t, 0, 1)[..., None]; return lin(a) * (1 - t) + lin(b) * t
def bump(p, f, s=0):  # smooth repeatable noise, about -1..1
    x, y, z = (p[..., i] * f for i in range(3))
    return (np.sin(x * 1.7 + 2.1 * np.sin(y * 1.3 + s) + s) + np.sin(y * 2.3 + 1.7 * np.sin(z * 1.9 + s * 2) + 1.3 * s) + np.sin(z * 2.9 + 1.9 * np.sin(x * 1.1 - s) + 2.7 * s)) / 3

def grid(P, C, wrap=True):
    """P: rows x cols x 3 points; wrap joins the last column to the first."""
    r, c, _ = P.shape; f = []
    for i in range(r - 1):
        for j in range(c if wrap else c - 1):
            a, b = i * c + j, i * c + (j + 1) % c; f += [(a, a + c, b), (b, a + c, b + c)]
    return P.reshape(-1, 3), C.reshape(-1, 3), np.array(f)
def smooth(p, f):
    n = np.zeros_like(p); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def solid(part):
    """smooth normals, and faces turned outwards for a closed shape"""
    p, c, f = part; v = np.einsum('ij,ij->i', p[f[:, 0]], np.cross(p[f[:, 1]], p[f[:, 2]])).sum()
    if v < 0: f = f[:, ::-1]
    return p, c, f, smooth(p, f)
def join(parts):
    p, c, f, n, o = [], [], [], [], 0
    for a, b, d, e in parts: p.append(a); c.append(b); f.append(d + o); n.append(e); o += len(a)
    return np.vstack(p), np.clip(np.vstack(c), 0, 1), np.vstack(f), np.vstack(n)
def ball(r, at, col, nu=12, nv=9):
    v, u = np.meshgrid(np.linspace(0, pi, nv), np.arange(nu) / nu * tau, indexing='ij')
    q = np.stack([np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)], -1)
    return solid_at(q * np.array(r), at, col(q) if callable(col) else np.broadcast_to(lin(col), q.shape).copy())
def solid_at(P, at, C): p, c, f, n = solid(grid(P, C)); return p + np.array(at), c, f, n
def roty(p, a): c, s = np.cos(a), np.sin(a); return np.stack([p[..., 0] * c + p[..., 2] * s, p[..., 1], -p[..., 0] * s + p[..., 2] * c], -1)

def anise():
    parts = []
    for k in range(8):
        L = .56 + .07 * np.sin(k * 2.4); t, a = np.meshgrid(np.linspace(0, 1, 20), np.arange(22) / 22 * tau, indexing='ij')
        w = .125 * np.sin(pi * np.clip(t * .93 + .05, 0, 1)) ** .75; w[0] = w[-1] = .002
        slit = np.exp(-((a - pi / 2) / .42) ** 2) * np.sin(pi * np.clip(t * 1.08, 0, 1)) ** .6
        x = .05 + L * t; y = w * 1.15 * np.sin(a) * (1 - .95 * slit) + .10 * t ** 3 - .01; z = w * .82 * np.cos(a)
        P = np.stack([x, y, z], -1); P += (bump(P, 22, k)[..., None] * .006) * np.sin(pi * t)[..., None]
        C = ramp(.5 + .5 * bump(P, 16, k + 3), '#4a1f10', '#7d3c1c') * (1 - slit[..., None] * .95) + ramp(slit, '#7d3c1c', '#c07a3c') * slit[..., None] * .95
        p, c, f, n = solid(grid(P, C)); ang = k / 8 * tau + .06 * np.sin(k * 5)
        parts.append((roty(p, ang), c, f, roty(n, ang)))
        p, c, f, n = ball((.075, .045, .036), (.05 + L * .47, .052, 0), lambda q: ramp(q[..., 1], '#5a2610', '#c4803f'), 10, 7)
        parts.append((roty(p, ang), c, f, roty(n, ang)))
    parts.append(ball((.075, .05, .075), (0, 0, 0), '#4a2212', 12, 7))
    return join(parts)

def cinnamon():
    rho, d, th, H = .115, .119, .017, .86; m = 40; ph = np.linspace(0, tau * 1.42, m); r = rho * (1 - .46 * ph / ph[-1])
    R = np.stack([d + r * np.cos(ph - pi / 2), r * np.sin(ph - pi / 2)], -1); mid = np.vstack([(R * [-1, 1])[::-1], R])
    tg = np.gradient(mid, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); nr = np.stack([tg[:, 1], -tg[:, 0]], -1)
    sec = np.vstack([mid + nr * th, (mid - nr * th)[::-1]]); inner = np.r_[np.zeros(len(mid)), np.ones(len(mid))]
    y = np.linspace(-H, H, 16); P = np.zeros((16, len(sec), 3)); P[..., 0] = sec[:, 0]; P[..., 2] = sec[:, 1]; P[..., 1] = y[:, None]
    P[..., 0] += .03 * (y[:, None] / H) ** 2; e = np.array([P[0], P[-1]]); jag = .018 * np.sin(np.arange(len(sec)) * .9) + .012 * np.sin(np.arange(len(sec)) * 2.3); P[0, :, 1] += jag; P[-1, :, 1] -= jag
    s = np.arange(len(sec)); st = .5 + .28 * np.sin(s * 1.9) + .2 * np.sin(s * .63 + 1) + .22 * np.sin(y[:, None] * 5 + s * .4) * np.sin(y[:, None] * 11 + s)
    P[..., [0, 2]] += nr_full(nr)[None] * (.004 * np.sin(s * 1.9) + .004 * np.sin(y[:, None] * 14 + s * .7))[..., None]
    C = ramp(st, '#6b2f13', '#b0622d') * (1 - .45 * inner[None, :, None]); p, c, f, n = solid(grid(P, C)); parts = [(p, c, f, n)]
    k = len(mid)
    for row, up in ((P[0], -1), (P[-1], 1)):
        a, b = row[:k], row[k:][::-1]; q = np.vstack([a, b]); F = np.array([t for i in range(k - 1) for t in ((i, i + 1, k + i), (i + 1, k + i + 1, k + i))])
        g = np.cross(q[F[0, 1]] - q[F[0, 0]], q[F[0, 2]] - q[F[0, 0]])
        if g[1] * up < 0: F = F[:, ::-1]
        parts.append((q, np.tile(lin('#c88448'), (2 * k, 1)), F, np.tile([0., up, 0.], (2 * k, 1))))
    return join(parts)
def nr_full(nr): return np.vstack([nr, -nr[::-1]])

def spindle(H, R, lobes, depth, ridges, rd, col, bend=0, pw=.7, rows=26, cols=48, seed=0):
    t, a = np.meshgrid(np.linspace(0, 1, rows), np.arange(cols) / cols * tau, indexing='ij'); env = np.sin(pi * t) ** pw; env[0] = env[-1] = .004
    rg = np.cos(ridges * a); r = R * env * (1 + depth * np.cos(lobes * a) + rd * rg * env)
    P = np.stack([r * np.cos(a) + bend * (2 * t - 1) ** 2, (2 * t - 1) * H, r * np.sin(a)], -1); P += bump(P, 14, seed)[..., None] * R * .05 * env[..., None]
    return solid(grid(P, col(t, a, rg, P)))
def cardamom():
    b = spindle(.44, .165, 3, .13, 21, .035, lambda t, a, g, P: ramp(.5 + .35 * g + .25 * bump(P, 9), '#6f7d38', '#b5bd78') * (1 - .55 * np.clip((np.abs(2 * t - 1) - .8) / .2, 0, 1)[..., None]) + lin('#a98a52') * .5 * np.clip((np.abs(2 * t - 1) - .8) / .2, 0, 1)[..., None], .02, .72, 28, 63)
    return join([b, ball((.022, .06, .022), (.02, .46, 0), '#8a6a3a', 8, 6)])
def clove():
    t, a = np.meshgrid(np.linspace(0, 1, 16), np.arange(16) / 16 * tau, indexing='ij'); r = (.046 + .034 * t ** 1.6) * (1 + .09 * np.cos(4 * a)); r[0] = .004; r[1] *= .8; r[-1] = .01
    P = np.stack([r * np.cos(a), -.46 + .58 * t, r * np.sin(a)], -1); P += bump(P, 40)[..., None] * .005
    parts = [solid(grid(P, ramp(.5 + .5 * bump(P, 18), '#2f150a', '#5d3018')))]
    for k in range(4):
        u, a = np.meshgrid(np.linspace(0, 1, 9), np.arange(10) / 10 * tau, indexing='ij'); w = .062 * (1 - u) ** .75; w[0] = .03; w[-1] = .002
        P = np.stack([.035 + .15 * u ** .85, .08 + .13 * u ** 1.5, 0 * u], -1) + np.stack([-.35 * w * np.sin(a) * .5, w * .45 * np.sin(a), w * np.cos(a)], -1)
        p, c, f, n = solid(grid(P, ramp(u, '#3a1b0d', '#6b3a1d'))); g = k * pi / 2 + pi / 4; parts.append((roty(p, g), c, f, roty(n, g)))
    parts.append(ball((.088, .085, .088), (0, .18, 0), lambda q: ramp(.5 + .5 * q[..., 1], '#5a3218', '#9a6535'), 14, 10))
    return join(parts)

def mint():
    v, u = np.meshgrid(np.linspace(0, 1, 66), np.linspace(-1, 1, 19), indexing='ij'); saw = (v * 13) % 1
    w = .33 * np.sin(pi * np.clip(v, 0, 1) ** .82) ** .8 * (1 + .10 * (1 - saw) * np.abs(u) ** 6); w[0] = .008; w[-1] = .003
    rib = np.exp(-(u / .07) ** 2); q = (v - np.abs(u) * .17) * 8; vein = np.exp(-(((q % 1) - .5) / .13) ** 2) * (1 - rib) * (np.abs(u) < .93)
    x = u * w; y = (v - .5) * 1.12; z = .16 * (np.abs(u) * w / .33) ** 1.3 - .30 * (v - .5) ** 2 - .022 * vein - .03 * rib + .016 * np.sin(q * tau) * np.abs(u)
    P = np.stack([x, y, z], -1); C = ramp(.45 + .3 * bump(P, 9), '#1f4d1c', '#3f7d2e'); C = C * (1 - .55 * np.maximum(vein, rib)[..., None]) + lin('#8fb765') * .55 * np.maximum(vein, rib)[..., None]
    p, c, f = grid(P, C, False); n = smooth(p, f)
    if n[:, 2].mean() < 0: f = f[:, ::-1]; n = -n
    stem = np.linspace(0, 1, 7); s, a = np.meshgrid(stem, np.arange(7) / 7 * tau, indexing='ij'); r = .013 * (1 - .2 * s); r[-1] = .002
    S = np.stack([r * np.cos(a), -.55 - .2 * s, -.105 - .03 * s + r * np.sin(a)], -1)
    return join([(p, c, f, n), (p - n * .008, c * .8 + lin('#6f9a55') * .25, f[:, ::-1], -n), solid(grid(S, np.broadcast_to(lin('#6d9440'), S.shape).copy()))])
def mango():
    t, a = np.meshgrid(np.linspace(0, 1, 40), np.arange(26) / 26 * tau, indexing='ij'); env = np.sin(pi * np.clip(t, 0, 1)) ** .42; env[0] = env[-1] = .01
    w = .20 * env * (1 + .14 * np.sin(t * 9 + 1) + .08 * np.sin(t * 21)); h = .036 * env; ca, sa = np.cos(a), np.sin(a)
    X = np.sign(ca) * np.abs(ca) ** .8 * w; Y = np.sign(sa) * np.abs(sa) ** .8 * h; tw = .9 * (t - .5); s = (t - .5) * 1.5
    cup = .9 * X ** 2 / .2 + .035 * np.sin(t * 13 + X * 9)
    P = np.stack([X * np.cos(tw) - (Y + cup) * np.sin(tw) + .10 * np.sin(t * 3), .62 * np.sin(s), X * np.sin(tw) + (Y + cup) * np.cos(tw) + .42 * (np.cos(s) - .8)], -1); P += bump(P, 11, 2)[..., None] * .010 * env[..., None]
    ed = np.abs(ca) ** 5; C = ramp(.5 + .5 * bump(P, 8, 1), '#c98a3e', '#ecc583') * (1 - .55 * ed[..., None]) + lin('#8a4f1e') * .55 * ed[..., None]
    return join([solid(grid(P, C))])
def salt():
    r = np.random.default_rng(7); q = r.normal(size=(26, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); q *= np.array([.23, .28, .20]) * r.uniform(.82, 1.08, (26, 1)); h = ConvexHull(q); p, c, n = [], [], []
    for s, e in zip(h.simplices, h.equations):
        t = q[s]; g = np.cross(t[1] - t[0], t[2] - t[0]); t = t if g @ e[:3] > 0 else t[::-1]; p.append(t); n.append(np.tile(e[:3], (3, 1))); c.append(ramp(r.uniform(0, 1, 3) * .5 + r.uniform(0, .5), '#c9675f', '#f7c9bd'))
    p = np.vstack(p); return p, np.vstack(c), np.arange(len(p)).reshape(-1, 3), np.vstack(n)
def cumin():
    b = spindle(.33, .072, 2, .10, 9, .13, lambda t, a, g, P: ramp(.5 + .5 * g, '#5f4020', '#c49a5c') * (1 - .3 * np.abs(2 * t - 1) ** 4)[..., None], .05, .62, 20, 54)
    return join([b, ball((.007, .05, .007), (.05, .355, 0), '#8a6a3a', 6, 5)])

def pack(name, kinds):
    B, head = b'', {}
    def planar(a, two):
        out = b''
        for k in range(a.shape[1]):
            d = np.diff(a[:, k].astype(np.int64), prepend=0) & (0xffff if two else 0xff)
            out += (d & 255).astype(np.uint8).tobytes() + ((d >> 8).astype(np.uint8).tobytes() if two else b'')
        return out
    for key, (p, c, f, n) in kinds.items():
        assert len(p) < 65536 and np.isfinite(p).all() and np.isfinite(n).all(); s = float(np.abs(p).max()); h = head[key] = {'n': len(p), 'c': int(f.size), 's': round(s, 5)}
        for tag, a, two in (('p', np.round(p / s * 32767), 1), ('m', np.round(np.clip(n, -1, 1) * 127), 0), ('k', np.round(np.sqrt(c) * 255), 0), ('i', f.reshape(-1, 1), 1)):
            h[tag] = len(B); B += planar(a, two)
    j = json.dumps(head, separators=(',', ':')).encode(); z = gzip.compress(struct.pack('<I', len(j)) + j + B, 9, mtime=0); open(f'3d/{name}.bin', 'wb').write(z)
    print(name, len(z), {k: (v['n'], v['c'] // 3, v['s']) for k, v in head.items()})
pack('garam', {'anise': anise(), 'cinnamon': cinnamon(), 'cardamom': cardamom(), 'clove': clove()})
pack('chat', {'mint': mint(), 'mango': mango(), 'salt': salt(), 'cumin': cumin()})
