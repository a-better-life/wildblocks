# tree.py: grows broadleaf trees the way real ones look. A trunk that flares into roots, main branches you can follow with your eye,
# and a crown made of separate leaf clouds with sky between them. Every cloud is sewn from bent pictures of leafy branch ends (cards.bough).
import math
import numpy as np
from flora import *

DOWN = V(0, -1, 0)


def curve(pts, n):
    """a smooth line through a few points (x, y, z, radius)"""
    q = np.array(pts, np.float32)
    if len(q) < 3:
        t = np.linspace(0, 1, n)[:, None]
        return (q[0] + (q[-1] - q[0]) * t).tolist()
    p = np.concatenate([[2 * q[0] - q[1]], q, [2 * q[-1] - q[-2]]])
    out = []
    for f in np.linspace(0, len(q) - 1 - 1e-6, n):
        i, t = int(f), f % 1
        a, b, c, d = p[i : i + 4]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    out = np.array(out)
    out[:, 3] = np.maximum(out[:, 3], 0.02)
    return out.tolist()


def skeleton(seed, stem, clouds, roots=6, reach=0.95, foot=0.30, arms=None, fork=(0.42, 0.95), swing=0.18):
    """stem: a few points (x, y, z, radius) of the trunk. Every cloud gets a branch that grows out of the trunk and up into it.
    arms: for each cloud how far up the trunk its branch starts (0..1), or None to work it out"""
    r = np.random.RandomState(seed)
    main = curve(stem, 11)
    m = np.array(main)
    out = [main]
    low = float(np.interp(0.25, m[:, 1], m[:, 3]))
    for i in range(roots):  # roots start as ribs on the trunk and run out over the ground
        a = i / roots * 6.283 + r.uniform(-0.35, 0.35)
        k = reach * r.uniform(0.72, 1.1)
        b = a + r.uniform(-0.4, 0.4)
        c, s = math.cos(a), math.sin(a)
        out.append(
            curve(
                [
                    (c * low * 0.55, foot * r.uniform(1.6, 2.3), s * low * 0.55, low * 0.42),
                    (c * low * 1.15, foot * 0.62, s * low * 1.15, low * 0.44),
                    (c * k * 0.60, 0.05, s * k * 0.60, low * 0.27),
                    (math.cos(b) * k, -0.09, math.sin(b) * k, low * 0.12),
                ],
                6,
            )
        )
    H = m[-1, 1]
    for i, b in enumerate(clouds):
        C, R = V(*b[:3]), V(*b[3:6])
        side = math.hypot(C[0] - np.interp(C[1] * 0.7, m[:, 1], m[:, 0]), C[2])
        t = arms[i] if arms and arms[i] is not None else float(np.clip((C[1] - R[1] * 0.6 - side * 0.85) / H, *fork))
        y0 = t * H
        p0 = V(*[np.interp(y0, m[:, 1], m[:, j]) for j in range(3)])
        r0 = float(np.interp(y0, m[:, 1], m[:, 3]))
        end = C + V(0, -R[1] * 0.12, 0)
        d = end - p0
        w = V(-d[2], 0, d[0]) * r.uniform(-swing, swing)
        k = r0 * r.uniform(0.62, 0.74) if side > 0.25 else r0 * 0.9
        mid1 = p0 + d * V(0.34, 0.26, 0.34) + w
        mid2 = p0 + d * V(0.70, 0.62, 0.70) + w * 0.5
        out.append(curve([(*p0, k * 1.15), (*mid1, k * 0.82), (*mid2, k * 0.55), (*end, k * 0.24)], 7))
        for j in range(2):  # two thinner ones that split off and reach the rim of the cloud
            a = math.atan2(d[2], d[0]) + (1.0 if j else -1.0) * r.uniform(0.7, 1.3)
            tip = C + V(math.cos(a) * R[0], -0.10 * R[1], math.sin(a) * R[2]) * 0.62
            q = mid2 if j else mid1 * 0.4 + mid2 * 0.6
            out.append([(*q, k * 0.44), (*((q + tip) / 2 + V(0, -0.06, 0)), k * 0.32), (*tip, k * 0.14)])
    return out


def tufts(clouds, n, seed, size=0.46):
    """small bunches on the rims of the big clouds, so that no cloud looks like a ball or a cap"""
    r = np.random.RandomState(seed)
    B = np.array(clouds, np.float32)
    mid = B[:, :3].mean(0)
    out, tries = [], 0
    while len(out) < n and tries < 300:
        tries += 1
        b = B[r.randint(len(B))]
        a = r.uniform(0, 6.283)
        d = unit(V(math.cos(a), r.uniform(-0.75, 0.45), math.sin(a)))
        p = b[:3] + d * b[3:6] * r.uniform(0.92, 1.10)
        if ln((p - mid) * V(1, 0, 1)) < ln((b[:3] - mid) * V(1, 0, 1)) * 0.8:
            continue
        k = size * r.uniform(0.8, 1.2)
        if (ln((B[:, :3] - p) / B[:, 3:6]) < 0.86).any() or any(ln(p - q[:3]) < 0.7 for q in out):
            continue
        out.append((*p, b[3] * k, b[4] * k * 1.1, b[5] * k))
    return [tuple(float(v) for v in q) for q in out]


def far_apart(P, r):
    """an order in which any first part of the list is spread out evenly"""
    n = len(P)
    if n < 2:
        return np.arange(n)
    order, d = [int(r.randint(n))], np.full(n, 1e9, np.float32)
    for _ in range(n - 1):
        d = np.minimum(d, ((P - P[order[-1]]) ** 2).sum(1))
        d[order[-1]] = -1
        order.append(int(np.argmax(d)))
    return np.array(order)


_SKY = fib(44)


def open_sky(P, N, clouds, skip=None, fat=0.86):
    """how much sky light reaches these points past the leaf clouds, 0..1. skip: the cloud each point belongs to"""
    B = np.array(clouds, np.float32)
    out = np.zeros(len(P), np.float32)
    w = np.maximum(_SKY[:, 1] * 0.75 + 0.35, 0) * np.maximum((N @ _SKY.T) * 0.6 + 0.5, 0)  # more light from above
    see = np.ones((len(P), len(_SKY)), np.float32)
    for i in range(len(B)):
        o = (P[:, None] - B[i, :3]) / (B[i, 3:6] * fat)
        d = _SKY[None] / (B[i, 3:6] * fat)
        a, b, c = (d * d).sum(-1), (o * d).sum(-1), (o * o).sum(-1) - 1
        q = b * b - a * c
        inside = c < 0
        t = (-b - np.sqrt(np.maximum(q, 0))) / a
        far = (-b + np.sqrt(np.maximum(q, 0))) / a
        hit = (q > 0) & ((t > 0.02) & ~inside)
        # inside a cloud: the more leaves on the way out, the darker
        thick = np.where(inside, np.clip(far / float(B[i, 3:6].mean()), 0, 1.4), 0)
        own = 1 - 0.55 * np.clip(thick, 0, 1)
        s = np.where(hit, 0.22, own)
        see *= s
    out = (see * w).sum(1) / np.maximum(w.sum(1), 1e-6)
    return out


def crown2(clouds, cells_, L=0.86, dens=1.0, seed=1, asp=0.75, tint=(0.25, 0.75), sway=(0.35, 1.0), droop=0.20, hang=0.30, lift=0.50, rise=0.0, floor=None, low=0.16, core=3, whole=99, segs=2, up=0.10, tops=None, spread=1.0, gain=1.0, face=0.30):
    """clouds: (x, y, z, rx, ry, rz). One Part with every leaf card of the crown.
    Each card hangs on its stem end: that is where it turns in the wind, and where it goes when it is far away"""
    r = np.random.RandomState(seed)
    B = np.array(clouds, np.float32)
    lo, hi = (B[:, :3] - B[:, 3:6]).min(0), (B[:, :3] + B[:, 3:6]).max(0)
    mid, ext = (lo + hi) / 2, (hi - lo) / 2
    root, grow, wide, own, size, dark = [], [], [], [], [], []
    for i, b in enumerate(B):
        C, R = b[:3], b[3:6]
        area = 4.19 * ((R[0] * R[1]) ** 1.6 / 3 + (R[1] * R[2]) ** 1.6 / 3 + (R[0] * R[2]) ** 1.6 / 3) ** (1 / 1.6) * 3 / 1.0
        n = max(8, int(round(area * dens * 5.4 / (L / 0.86) ** 2)))
        for d in fib(n):
            d = unit(d + r.uniform(-0.16, 0.16, 3))
            if d[1] < -0.55 and r.rand() < 0.75:
                continue
            S = C + d * R
            if ((S - B[:, :3]) ** 2 / (B[:, 3:6] * 0.78) ** 2).sum(1)[np.arange(len(B)) != i].min(initial=9) < 1:
                continue  # hidden inside the neighbour
            if floor is not None and S[1] < floor:
                continue
            out = unit(d / R)
            # the card lies on the cloud like a roof tile: away from the middle of the tree, a bit downhill, a bit wild. Its tip lifts off
            away = unit((C - V(mid[0], C[1], mid[2])) * V(1, 0, 1) + V(d[0], 0, d[2]) * 0.8 + 1e-4)
            want = away * 0.75 + DOWN * (hang - rise) * 1.6 + r.uniform(-1, 1, 3) * 0.75
            td = want - out * (want @ out)
            td = unit(td) if ln(td) > 0.15 else unit(np.cross(out, r.uniform(-1, 1, 3)))
            k = lift * (r.uniform(0.6, 1.35) if r.rand() > 0.14 else r.uniform(1.6, 2.4)) * spread  # a few stand out and make the outline leafy
            g = unit(td * 0.80 + out * k)
            g[1] = min(g[1], 0.55 + rise)  # nothing sticks straight up out of the top
            g = unit(g)
            l = L * r.uniform(0.82, 1.16) * (0.78 + 0.22 * min(1.0, float(R.mean()) / 0.75))
            root.append(C + d * R * r.uniform(0.74, 0.92) - g * l * 0.42)
            grow.append(g)
            u = unit(np.cross(g, out + r.uniform(-1, 1, 3) * face))
            wide.append(u)
            own.append(i)
            size.append(l)
            dark.append(1.0)
        for q in range(core if i < whole else 0):  # big dark ones in the heart, so nobody looks through a cloud
            a = q * 2.1 + r.uniform(0, 1)
            g = unit(V(math.cos(a), r.uniform(-0.25, 0.25), math.sin(a)))
            l = float(R.mean()) * 1.55
            root.append(C - g * l * 0.5 + V(0, 0.05, 0))
            grow.append(g)
            wide.append(unit(np.cross(g, V(0, 1, 0) + r.uniform(-0.7, 0.7, 3))))
            own.append(i)
            size.append(l)
            dark.append(-0.45 * q)  # one always stays, the others go in the middle distance
    root, grow, wide, own, size, dark = [np.array(a, np.float32) for a in (root, grow, wide, own, size, dark)]
    own = own.astype(int)
    n, m = len(root), segs + 1
    s = np.linspace(0, 1, m, dtype=np.float32)
    mid_ = root[:, None] + grow[:, None] * (size[:, None] * s)[..., None] + DOWN * (size[:, None] * droop * s**2)[..., None]
    half = (size * asp * 0.5)[:, None, None] * wide[:, None]
    P = np.stack([mid_ - half, mid_ + half], 2).reshape(-1, 3)
    who = np.repeat(own, m * 2)
    cell = np.array(cells_, np.float32)[r.randint(len(cells_), size=n)]
    flipu = r.rand(n) < 0.5
    x0, x1 = np.where(flipu, cell[:, 2], cell[:, 0]), np.where(flipu, cell[:, 0], cell[:, 2])
    uv = np.stack([np.stack([x0, x1], 1)[:, None].repeat(m, 1), (cell[:, 3:4] + (cell[:, 1:2] - cell[:, 3:4]) * s)[..., None].repeat(2, 2)], -1).reshape(-1, 2)
    F = np.concatenate([np.array([(k * 2, k * 2 + 1, k * 2 + 3), (k * 2, k * 2 + 3, k * 2 + 2)]) for k in range(segs)])
    F = (F[None] + (np.arange(n) * m * 2)[:, None, None]).reshape(-1, 3)
    # light: the round shape of the cloud, a little of the whole crown, a little of the card itself
    a = unit((P - B[who, :3]) / B[who, 3:6])
    b = unit((P - mid) / ext)
    cn = np.cross(wide, unit(grow + DOWN * droop))
    cn *= np.sign((cn * (root + grow * size[:, None] * 0.5 - B[own, :3])).sum(1, keepdims=True) + 1e-6)
    N = unit(a * 0.62 + b * 0.30 + np.repeat(cn, m * 2, 0) * 0.26 + V(0, up, 0))
    deep = ln((P - B[who, :3]) / B[who, 3:6])
    sky = open_sky(P, N, clouds)
    along = np.tile(np.repeat(s, 2), n)
    k = sky * (0.45 + 0.55 * sstep(0.50, 1.05, deep)) * (0.62 + 0.38 * sstep(0.0, 0.75, along)) * (0.40 + 0.60 * sstep(-0.75, 0.60, a[:, 1]))
    k = k / np.percentile(k, 95)
    shade = np.clip(low + (1 - low) * sstep(0.06, 0.98, k) * gain, 0.08, 1)
    shade = np.where(np.repeat(dark, m * 2) > 0, shade, np.minimum(shade, low * 0.95))
    # which cards go first when it is far away: each cloud keeps an even cover
    rank = np.zeros(n, np.float32)
    for i in range(len(B)):
        q = np.flatnonzero((own == i) & (dark > 0))
        if len(q):
            rank[q[far_apart(root[q] + grow[q] * size[q, None] * 0.6, r)]] = (np.arange(len(q)) + r.uniform(0.3, 0.7, len(q))) / len(q)
    rank = np.where(dark > 0, 0.02 + 0.98 * rank, -dark)
    ct = r.uniform(*tint, len(B)) * 0.6 + 0.2
    w = np.clip(sway[0] + (sway[1] - sway[0]) * sstep(0.15, 1.0, ln((P - V(mid[0], lo[1], mid[2])) / (ext * V(1, 2, 1)))), 0, 1)
    e = Part(P, F, N, uv=uv, mat='flora', shade=shade.astype(np.float32))
    e.sway = w.astype(np.float32)
    e.tint = np.clip(np.repeat(ct[own] + r.uniform(-0.18, 0.18, n), m * 2), 0, 1).astype(np.float32)
    e.piv = np.repeat(root + grow * size[:, None] * 0.18, m * 2, 0).astype(np.float32)
    e.rank = np.repeat(rank, m * 2).astype(np.float32)
    e.beat = np.repeat((own * 0.381966) % 1, m * 2).astype(np.float32)
    return e


def grown(name, chains, clouds, paint_, leaves, tris=760, light=0.24, H=None, extra=(), note='', k=0.075, N=104, dens=1.0, bend=0.5):
    """trunk, its light twin and the crown: one piece"""
    H = H or max(b[1] + b[4] for b in clouds)
    t = trunk(chains, tris, paint_, k=k, N=N, mat='flora', dens=dens).wind(lambda P: (np.clip(P[:, 1], 0, 9) / H) ** 2 * bend)
    occlusion([t])
    s = open_sky(t.P, t.N, clouds, fat=0.92)
    t.shade = np.clip(t.shade * (0.34 + 0.66 * sstep(0.12, 0.75, s)), 0.12, 1).astype(np.float32)
    f = t.copy().set(short=light, inset=0.012, twin=t)
    t.set(rank=0.62)
    return Piece(name, [f, t, *leaves, *extra], note=note)


def sheet(rows):
    """many bent strips (k points x 3 columns) in one Part. rows: dicts with path, side, half, up, cell, ..."""
    P, N, U, F, C, PV, RK, BT = [], [], [], [], [], [], [], []
    o = 0
    for q in rows:
        path, side, up, half = q['path'], q['side'], q['up'], q['half']
        m = len(path)
        s = np.linspace(0, 1, m)
        cup = q.get('cup', 0.0)
        Q = np.stack([path - side * half[:, None] - up * (cup * half)[:, None], path, path + side * half[:, None] - up * (cup * half)[:, None]], 1).reshape(-1, 3)
        x0, y0, x1, y1 = q['cell']
        nn = np.stack([unit(up - side * cup * 1.2), up, unit(up + side * cup * 1.2)], 1).reshape(-1, 3)
        P.append(Q), N.append(unit(nn * (1 - q.get('soft', 0.4)) + unit(Q - q['mid']) * q.get('soft', 0.4)))
        yy = y1 + (y0 - y1) * s if not q.get('hangs') else y0 + (y1 - y0) * s
        U.append(np.stack([np.tile([x0, (x0 + x1) / 2, x1], m), np.repeat(yy, 3)], 1))
        for i in range(m - 1):
            for j in range(2):
                a, b, c, d = o + i * 3 + j, o + i * 3 + j + 1, o + (i + 1) * 3 + j + 1, o + (i + 1) * 3 + j
                F += [(a, b, c), (a, c, d)]
        o += len(Q)
        C.append(np.stack([np.repeat(q['sway'], 3), np.repeat(q['shade'], 3), np.full(len(Q), q['tint'])], 1))
        PV.append(np.broadcast_to(path[0], Q.shape)), RK.append(np.full(len(Q), q.setdefault('rank', 0.0))), BT.append(np.full(len(Q), q.get('beat', 0.0)))
    C = np.concatenate(C).astype(np.float32)
    e = Part(np.concatenate(P), F, np.concatenate(N), uv=np.concatenate(U).astype(np.float32), mat='flora', shade=np.clip(C[:, 1], 0.1, 1))
    e.sway, e.tint, e.still = C[:, 0], C[:, 2], True
    if max(q['rank'] for q in rows) > 0:
        e.piv, e.rank, e.beat = [np.concatenate(v).astype(np.float32) for v in (PV, RK, BT)]
    return e


# ---------- flowers with real petals ----------
def sway_of(y, high, base=0.0):
    return np.clip(base + np.maximum(y, 0) / high, 0, 1) ** 1.3


def bloom(c, up, R, cell, n=5, rise=0.55, curl=0.5, wide=0.62, seed=0, rings=1, high=0.5, tint=0.5, glow=1.0, segs=2, inner=0.62):
    """petals that grow out of one point, bent like a bowl. rise: how steep they stand, curl: how far their tips roll out"""
    r = np.random.RandomState(seed)
    c, up = V(*c), unit(V(*up))
    e1 = unit(np.cross(up, V(0.31, 0.12, 0.94)))
    e2 = np.cross(up, e1)
    s, out = np.linspace(0, 1, segs + 1), []
    turn = r.uniform(0, 6)
    for ring in range(rings):
        k, st = (1 - inner * 0.0) if ring == 0 else inner**ring, rise + 0.38 * ring
        for i in range(n):
            a = turn + ring * math.pi / n + (i + r.uniform(-0.07, 0.07)) / n * 2 * math.pi
            d = e1 * math.cos(a) + e2 * math.sin(a)
            l = R * k * r.uniform(0.92, 1.08)
            h = st * r.uniform(0.85, 1.15)
            path = c + d * (l * s * math.cos(h))[:, None] + up * (l * (s * math.sin(h) - curl * 0.5 * s**2) + 0.004 * (i % 2) + 0.01 * ring)[:, None]
            T = unit(np.gradient(path, axis=0))
            side = np.broadcast_to(np.cross(up, d), path.shape)
            nn = unit(np.cross(T, side))
            nn = nn * np.sign(nn @ up + 1e-6)[:, None]
            out.append(dict(path=path, side=side, up=unit(nn + up * 0.5), half=np.full(segs + 1, l * wide * 0.5), cup=0.22, cell=cell, mid=c - up * R, soft=0.25, shade=(0.55 + 0.45 * s) * (1.0 if ring == 0 else 0.95) * glow, sway=sway_of(path[:, 1], high), tint=np.clip(tint + r.uniform(-0.1, 0.1), 0, 1)))
    return out


def stalk(a, b, bend, r, paint_, high=0.5, sides=3, dens=0.5):
    """a thin bent stem from the ground to the flower"""
    a, b = V(*a), V(*b)
    q = tube([a, (a + b) / 2 + V(*bend), b], (r * 1.25, r, r * 0.8), sides, mat='flora', paint=paint_, dens=dens)
    q.shade = np.clip(0.42 + q.P[:, 1] / max(b[1], 0.05) * 0.5, 0.3, 0.95).astype(np.float32)
    return q.wind(lambda P: sway_of(P[:, 1], high))


def rosette(cell, n, R, seed, c=(0, 0, 0), rise=0.55, wide=0.36, high=0.6, curl=0.9, tint=0.4, low=0.30):
    """leaves round the foot of a plant: this is what makes it grow out of the ground"""
    r = np.random.RandomState(seed)
    s, out = np.linspace(0, 1, 3), []
    for i in range(n):
        a = i * 2.39996 + r.uniform(-0.3, 0.3)
        d = V(math.cos(a), 0, math.sin(a))
        l, h = R * r.uniform(0.75, 1.15), rise * r.uniform(0.7, 1.35)
        path = V(*c) + d * (0.015 + l * s * math.cos(h))[:, None] + V(0, 1, 0) * (l * (s * math.sin(h) - curl * 0.5 * s**2) + 0.012)[:, None]
        side = np.broadcast_to(np.cross(V(0, 1, 0), d), path.shape)
        out.append(dict(path=path, side=side, up=np.broadcast_to(unit(V(0, 1, 0) + d * 0.35), path.shape), half=np.full(3, l * wide * 0.5), cup=0.3, cell=cell, mid=V(*c) - V(0, 0.2, 0), soft=0.2, shade=low + (1 - low) * s, sway=sway_of(path[:, 1], high) * 0.6, tint=np.clip(tint + r.uniform(-0.2, 0.2), 0, 1)))
    return out
