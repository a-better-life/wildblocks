# flora.py: trunks, bark, crowns of leaf cards, and paint for rock and wood. Used by every world.
import math
import numpy as np
from kitlib import *


# ---------- trunks: thick soft branches that grow out of each other ----------
def chain_sdf(chains, k=0.09):
    """chains: lists of (x, y, z, radius). neighbours melt together"""
    fs = []
    for c in chains:
        fs += [cone(a[:3], b[:3], a[3], b[3]) for a, b in zip(c, c[1:])]
    return union(fs, k)


def bark_frame(chains, tile):
    """for a point: how far round and how far along its branch, and those two directions"""
    segs = []
    for c in chains:
        q = np.array(c, np.float32)
        ax = unit(q[-1, :3] - q[0, :3])
        ref = unit(np.cross(ax, V(0.31, 0.2, 0.93)))
        n = max(1, round(2 * math.pi * float(q[:, 3].mean()) / tile))
        s = 0.0
        for a, b in zip(q, q[1:]):
            segs.append((a, b, s, ref, n))
            s += float(ln(b[:3] - a[:3]))

    def at(P):
        best = np.full(len(P), 1e9, np.float32)
        uv, U, W = np.zeros((len(P), 2), np.float32), np.zeros((len(P), 3), np.float32), np.zeros((len(P), 3), np.float32)
        for a, b, s, ref, n in segs:
            d = b[:3] - a[:3]
            l = float(ln(d))
            t = d / l
            h = np.clip(((P - a[:3]) @ t) / l, -0.2, 1.2)
            o = P - a[:3] - h[:, None] * d
            r = ln(o)
            e = r - (a[3] + (b[3] - a[3]) * np.clip(h, 0, 1)) + np.maximum(np.abs(h - 0.5) - 0.5, 0) * l
            m = e < best
            best[m] = e[m]
            x = unit(ref - t * (ref @ t))
            y = np.cross(t, x)
            rad = o[m] / np.maximum(r[m], 1e-5)[:, None]
            uv[m, 0] = np.arctan2(o[m] @ y, o[m] @ x) / (2 * math.pi) * n * tile
            uv[m, 1] = s + h[m] * l
            U[m] = np.cross(np.broadcast_to(t, rad.shape), rad)
            W[m] = t
        return uv, U, W

    return at


def bark(chains, tex, target, moss=None, moss_amt=0.5, bump=1.0, con=1.1, sat=0.35, low=0.8, extra=None):
    """photo bark that follows every branch, moss on the feet and on top of the branches"""
    at = bark_frame(chains, tex.tile)

    def paint(x):
        q = x.Q
        uv, U, W = at(q)
        c, n = tex.read(uv, x.ppm)
        c = grade(c, tex.mean, target, sat, con)
        N = unit(x.DN + ((U @ x.R.T) * n[:, :1] + (W @ x.R.T) * n[:, 1:2]) * bump)
        big = fbm(q, 1.3, 3)
        c = c * (0.78 + 0.44 * big)[:, None]
        if moss:
            c, N = add_moss(x, c, N, *moss, sstep(0.75, 0.0, q[:, 1] / low + (big - 0.5) * 1.6) * 0.8 + sstep(0.35, 0.95, x.DN[:, 1]) * 0.7, moss_amt)
        if extra:
            c, N = extra(x, c, N)
        return dict(col=c, nrm=N)

    return paint


def add_moss(x, c, N, tex, target, want, amt):
    """soft moss that starts in the cracks. want: 0..1 where it likes to grow"""
    m, n = tri3(x, tex, 1.0, space='world')
    lum = c.mean(1)
    crack = 0.5 - 0.35 * (lum / max(lum.mean(), 1e-5) - 1)
    k = sstep(0.42, 0.60, want * amt + (fbm(x.P, 3.1, 3) - 0.5) * 0.7 + (crack - 0.5) * 0.35 + (noise(x.P, 17) - 0.5) * 0.12)
    m = grade(m, tex.mean, target, 0.3, 0.9) * (0.75 + 0.5 * fbm(x.P + 9, 2.2, 2))[:, None]
    return mix(c * (1 - 0.35 * (4 * k * (1 - k)))[:, None], m, k), unit(mix(N, n, k))


def trunk(chains, tris, paint, k=0.09, N=80, detail_amp=0.02, **kw):
    f = chain_sdf(chains, k)
    q = np.concatenate([np.array(c) for c in chains])
    pad = q[:, 3].max() + 0.06
    lo, hi = q[:, :3].min(0) - pad, q[:, :3].max(0) + pad
    lo[1] = -0.12
    g = lambda p: np.maximum(f(p), -0.1 - p[..., 1])
    d = lambda p: g(p) + detail_amp * (noise(p, 7.0) - 0.5) + detail_amp * 0.5 * (noise(p, 15.0) - 0.5)
    p = mesh_sdf(g, lo, hi, tris, N, d)
    # nobody sees the sole under the ground
    keep = (p.P[p.F][:, :, 1] > -0.09).any(1)
    p.F = p.F[keep]
    p.paint = paint
    return p.set(**kw)


# ---------- crowns ----------
def crown(blobs, n, cell_list, size, seed=1, hull=None, sway=(0.25, 1.0), low=0.48, up=0.3, floor=None, flat=0.55, spr=None, spr_n=0, tint=(0.2, 0.8), mat='flora', hull_shade=0.42, squash=1.0):
    """leaf pictures sewn over round clouds. blobs: (x, y, z, rx, ry, rz). normals come from the clouds, so the crown is lit as one soft shape"""
    r = np.random.RandomState(seed)
    B = np.array(blobs, np.float32)
    C, R = B[:, :3], B[:, 3:]
    lo, hi = (C - R).min(0), (C + R).max(0)
    mid, ext = (lo + hi) / 2, (hi - lo) / 2
    area = np.array([(a * b + b * c + a * c) for a, b, c in R])
    want = np.maximum(3, np.round(n * area / area.sum())).astype(int)

    def soft(P, i):
        a = unit((P - C[i]) / R[i])
        b = unit((P - mid) / ext)
        return unit(a * 0.62 + b * 0.38 + V(0, up, 0))

    def light(P, i):
        h = sstep(-0.95, 0.75, (P[:, 1] - mid[1]) / ext[1])
        out = np.min([ln((P - C[j]) / R[j]) for j in range(len(B))], 0)
        near = np.min([np.abs(ln((P - C[j]) / R[j]) - 1) if j != i else np.full(len(P), 9.0) for j in range(len(B))], 0) if len(B) > 1 else np.full(len(P), 9.0)
        a = unit((P - C[i]) / R[i])[:, 1] * 0.5 + 0.5
        k = (low + (1 - low) * h) * (0.62 + 0.38 * a) * (0.55 + 0.45 * sstep(0.55, 1.05, out)) * (0.68 + 0.32 * sstep(0.0, 0.45, near))
        return np.clip(k * 1.12, 0.12, 1)

    def finish(p, i):
        p.N = soft(p.P, i)
        p.shade = light(p.P, i)
        w = ln((p.P - V(0, lo[1], 0)) / np.maximum(ext * 2, 0.1))
        p.sway = np.clip(sway[0] + (sway[1] - sway[0]) * sstep(0.1, 0.95, w), 0, 1)
        return p

    out = []
    for i in range(len(B)):
        D = fib(want[i] * 3)[r.permutation(want[i] * 3)]
        got = 0
        for d in D:
            if got >= want[i]:
                break
            p = C[i] + d * R[i]
            if floor is not None and p[1] < floor + size * 0.5:
                continue
            if any(ln((p - C[j]) / R[j]) < 0.80 for j in range(len(B)) if j != i) or (d[1] < -0.8 and r.rand() < 0.6):
                continue
            got += 1
            nrm = unit(unit(d / R[i]) + r.uniform(-1, 1, 3) * flat)
            u = unit(np.cross(nrm, V(0, 1, 0) + r.uniform(-0.6, 0.6, 3)))
            v = np.cross(nrm, u)
            s = size * r.uniform(0.82, 1.18)
            q = card(cell_list[r.randint(len(cell_list))], C[i] + d * R[i] * r.uniform(0.80, 0.98), u * s, v * s * squash, mat=mat)
            # the middle of the card bulges out a little: two triangles still, but no two cards share a plane
            out.append(finish(q.set(tint=r.uniform(*tint)), i))
    for _ in range(spr_n):
        i = r.randint(len(B))
        d = unit(r.uniform(-1, 1, 3) + V(0, 0.1, 0))
        p = C[i] + d * R[i] * 0.72
        if floor is not None and d[1] < 0.1:
            continue
        if any(ln((p + d * R[i] * 0.2 - C[j]) / R[j]) < 1.0 for j in range(len(B)) if j != i):
            continue
        a = unit(d + V(0, 0.35, 0))
        s = size * r.uniform(0.8, 1.05)
        side = unit(np.cross(a, unit(r.uniform(-1, 1, 3))))
        q = card(spr[r.randint(len(spr))], p + a * s * 0.75, side * s, a * s, mat=mat)
        out.append(finish(q.set(tint=r.uniform(*tint)), i))
    if hull:  # a dark leafy heart, so you never see through the crown
        for i in range(len(B)):
            p = ico(1)
            x0, y0, x1, y1 = cell_list[i % len(cell_list)]
            cx, cy, w, h = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.2, (y1 - y0) * 0.2
            uv = np.stack([cx + p.P[:, 0] * w, cy + p.P[:, 1] * h], 1)
            q = Part(p.P * R[i] * hull + C[i], p.F, p.N, uv=uv.astype(np.float32), mat=mat, tint=0.4)
            finish(q, i)
            q.shade = q.shade * hull_shade
            out.append(q)
    return out


def bowl_card(cell, c, k, lift=0.55, sides=8, mat='flora'):
    """a leaf picture seen from above, bent up at the rim like a bowl"""
    x0, y0, x1, y1 = cell
    c = V(*c)
    P, U, N = [c], [((x0 + x1) / 2, (y0 + y1) / 2)], [V(0, 1, 0)]
    for i in range(sides):
        a = i / sides * 6.283
        d = V(math.cos(a), 0, math.sin(a))
        P.append(c + d * k * 1.08 + V(0, k * lift, 0))
        N.append(unit(V(0, 1, 0) - d * 0.3))
        U.append(((x0 + x1) / 2 + math.cos(a) * (x1 - x0) * 0.54, (y0 + y1) / 2 + math.sin(a) * (y1 - y0) * 0.54))
    q = Part(
        np.array(P),
        [(0, (i + 1) % sides + 1, i + 1) for i in range(sides)],
        np.array(N),
        uv=np.clip(np.array(U, np.float32), [x0, y0], [x1, y1]),
        mat=mat,
        shade=np.array([0.8] + [1.0] * sides, np.float32),
    )
    return q.wind(lambda P: np.clip((P[:, 1] - c[1]) / 0.4, 0, 1))


def ico(sub=1, r=1.0):
    t = (1 + 5**0.5) / 2
    P = [unit(np.array(q, np.float32)) for q in [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]]
    F = [
        (0, 11, 5),
        (0, 5, 1),
        (0, 1, 7),
        (0, 7, 10),
        (0, 10, 11),
        (1, 5, 9),
        (5, 11, 4),
        (11, 10, 2),
        (10, 7, 6),
        (7, 1, 8),
        (3, 9, 4),
        (3, 4, 2),
        (3, 2, 6),
        (3, 6, 8),
        (3, 8, 9),
        (4, 9, 5),
        (2, 4, 11),
        (6, 2, 10),
        (8, 6, 7),
        (9, 8, 1),
    ]
    for _ in range(sub):
        mid, G = {}, []

        def half(a, b):
            k = (min(a, b), max(a, b))
            if k not in mid:
                mid[k] = len(P)
                P.append(unit(P[a] + P[b]))
            return mid[k]

        for a, b, c in F:
            x, y, z = half(a, b), half(b, c), half(c, a)
            G += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        F = G
    P = np.array(P, np.float32)
    return Part(P * r, F, P)


# ---------- rock ----------
def rock_shape(seed, size=(0.5, 0.36, 0.45), lumps=4, cuts=7, round_=0.10):
    """a rounded boulder: a few melted lumps with some worn flat sides"""
    r = np.random.RandomState(seed)
    s = V(*size)
    fs = [ell((0, s[1] * 0.75, 0), s)]
    for i in range(lumps):
        a = i / lumps * 6.283 + r.uniform(-0.5, 0.5)
        k = r.uniform(0.40, 0.68)
        fs.append(ell((math.cos(a) * s[0] * 0.62, s[1] * r.uniform(0.35, 0.8), math.sin(a) * s[2] * 0.62), s * k * V(1, r.uniform(0.9, 1.25), 1)))
    f = union(fs, 0.10 * float(s.max()) / 0.5)
    planes = []
    for i in range(cuts):
        d = unit(r.uniform(-1, 1, 3) * V(1, 0.8, 1) + V(0, 0.15, 0))
        planes.append((d, float(ln(d * s)) * r.uniform(0.80, 0.98)))

    def g(p):
        o = f(p)
        for d, w in planes:
            o = -smin(-o, -((p - V(0, s[1] * 0.75, 0)) @ d - w), round_ * float(s.max()))
        return np.maximum(o, -0.06 - p[..., 1])

    return g


def rock(seed, tris, paint, size=(0.5, 0.36, 0.45), amp=0.03, scale=5.0, dens=1.0, **kw):
    f = rock_shape(seed, size, **kw)
    m = float(max(size))
    d = lambda p: f(p) + amp * m * 2 * ((fbm(p + seed, scale * 0.5 / m, 2) - 0.5) + 0.35 * np.abs(noise(p + seed, scale * 1.3 / m) - 0.5))
    lo, hi = V(-size[0], -0.12, -size[2]) * 1.7, V(size[0], size[1] * 2.2, size[2]) * 1.7
    lo[1] = -0.14
    p = mesh_sdf(d, lo, hi, tris, 70)
    p.F = p.F[(p.P[p.F][:, :, 1] > -0.05).any(1)]
    p.paint, p.dens = paint, dens
    return p


def stone(tex, target, moss=None, moss_amt=0.8, bump=1.0, con=1.1, sat=0.3, top=(0.25, 0.9), light=0.25, low=0.5, extra=None):
    """photo rock, pale on the worn edges, darker in the folds, moss on top"""

    def paint(x):
        c, n = tri3(x, tex, bump)
        c = grade(c, tex.mean, target, sat, con)
        k = fbm(x.L, 1.7, 3)
        c = c * (0.72 + 0.56 * k)[:, None] * (1 + light * sstep(-0.3, 0.9, x.N[:, 1]))[:, None]
        n = unit(n + (x.DN - x.N) * 0.8)
        if moss:
            c, n = add_moss(x, c, n, *moss, sstep(*top, x.DN[:, 1]) + low * sstep(0.35, 0.0, x.P[:, 1]), moss_amt)
        if extra:
            c, n = extra(x, c, n)
        return dict(col=c, nrm=n)

    return paint


def big_rock(seed, w, h, paint, tris=1500, n=9, depth=1.2, feet=7, dens=0.4, round_=0.38, layers=1.7, name='cliff', far=0.3, note='backdrop'):
    """a wide backdrop: tall worn columns leaning on each other, boulders at the feet"""
    r = np.random.RandomState(seed)
    fs = []
    step = w / n
    for i in range(n):
        x = -w / 2 + step * (i + 0.5) + r.uniform(-0.15, 0.15)
        k = h - abs((i + 0.5) / n * 2 - 1) ** 1.5 * h * 0.5 + r.uniform(-0.13, 0.13) * h
        fs.append(
            sbox((x, k / 2 - 0.3, r.uniform(-0.5, 0.35)), (step * 0.8, k / 2 + 0.3, depth + r.uniform(-0.2, 0.3)), round_, rot(r.uniform(-0.08, 0.08), r.uniform(-0.5, 0.5), r.uniform(-0.08, 0.08)))
        )
    for i in range(feet):
        fs.append(ell((r.uniform(-0.45, 0.45) * w, 0.15, r.uniform(0.65, 1.3) * depth), (r.uniform(0.5, 1.0), r.uniform(0.4, 0.8), r.uniform(0.5, 0.8))))
    f = union(fs, 0.28)
    g = lambda p: np.maximum(f(p) + 0.32 * (noise(p * V(1, layers, 1) + seed, 0.9) - 0.5) + 0.16 * np.abs(noise(p * V(0.7, 2.2, 0.7) + seed, 2.1) - 0.5), -0.3 - p[..., 1])
    p = mesh_sdf(g, (-w * 0.6 - 0.5, -0.5, -depth - 1.4), (w * 0.6 + 0.5, h * 1.25, depth + 1.8), tris, 90)
    p.F = p.F[(p.P[p.F][:, :, 1] > -0.25).any(1)]
    p.paint, p.dens = paint, dens
    return Piece(name, [p], far=far, note=note)


def crystals(seed, n, h, r0, dark, light, glow=0.5, spread=None, edge=0.35, emi=None, lean=0.55, sides=6, base_y=-0.12, mat='solid', **kw):
    """a bunch of six-sided crystals with flat faces, brighter inside and on the edges"""
    r = np.random.RandomState(seed)
    dark, light = np.asarray(dark), np.asarray(light)
    emi = light**1.6 if emi is None else np.asarray(emi)
    spread = r0 * 1.75 if spread is None else spread

    def paint_(x):
        y = np.clip(x.tc[:, 1] / x.part.high, 0, 1)
        f = x.tc[:, 0]  # -1..1 across one face
        v = fbm(x.L * V(2.2, 0.8, 2.2) + x.seed, 3.5 / r0 * 0.12, 3)
        streak = sstep(0.62, 0.75, noise(x.L * V(6, 0.7, 6) + x.seed * 3, 1.6 / r0 * 0.12))
        k = np.clip(0.05 + 0.62 * y + (v - 0.5) * 1.1 + streak * 0.22, 0, 1)
        c = mix(dark, light, k)
        e = sstep(0.78, 0.97, np.abs(f)) * edge
        c = mix(c, mix(light, V(1, 1, 1), 0.30), e)
        g = np.asarray(emi) * (glow * (0.25 + 0.75 * k) * (0.7 + 0.5 * e))[:, None]
        n_ = unit(x.N + (np.stack([noise(x.L + 3, 9 / r0 * 0.12), noise(x.L + 7, 9 / r0 * 0.12), noise(x.L + 11, 9 / r0 * 0.12)], 1) - 0.5) * 0.16)
        return dict(col=c, nrm=n_, emi=g, rough=np.full(len(c), 0.28, np.float32), metal=np.zeros(len(c), np.float32))

    out = []
    for i in range(n):
        a = i * 2.39996 + r.uniform(-0.3, 0.3)
        q = spread * (i / max(n - 1, 1)) ** 0.7
        k = 1.0 if i == 0 else r.uniform(0.42, 0.80) * (1 - 0.25 * i / n)
        out.append(
            crystal(h * k, r0 * (0.65 + 0.35 * k) * r.uniform(0.85, 1.15), r, paint_, sides, **kw)
            .set(seed=seed + i * 1.3, mat=mat, shade=None)
            .move(math.cos(a) * q, base_y, math.sin(a) * q, R=rot(math.sin(a) * lean * q / max(spread, 1e-3), r.uniform(0, 6), -math.cos(a) * lean * q / max(spread, 1e-3)))
        )
    return out


def crystal(h, r, rs, paint_, sides=6, tip=0.26, **kw):
    """one crystal: a slightly uneven prism with a slanted point. every face is flat"""
    P, N, C, F = [], [], [], []
    ang = [(j + rs.uniform(-0.12, 0.12)) / sides * 6.283 for j in range(sides)]
    ring = [(math.cos(a), math.sin(a)) for a in ang]
    top = V(rs.uniform(-0.25, 0.25) * r, h, rs.uniform(-0.25, 0.25) * r)
    for j in range(sides):
        a, b = ring[j], ring[(j + 1) % sides]
        y1 = h * (1 - tip) * (1 + 0.05 * math.sin(j * 2.1))
        y2 = h * (1 - tip) * (1 + 0.05 * math.sin((j + 1) % sides * 2.1))
        A, B = V(a[0] * r * 0.82, 0, a[1] * r * 0.82), V(b[0] * r * 0.82, 0, b[1] * r * 0.82)
        D, E = V(a[0] * r, y1, a[1] * r), V(b[0] * r, y2, b[1] * r)
        for tri, tc in (((A, B, E), ((-1, 0), (1, 0), (1, y2))), ((A, E, D), ((-1, 0), (1, y2), (-1, y1))), ((D, E, top), ((-1, y1), (1, y2), (0, h)))):
            nn = np.cross(tri[1] - tri[0], tri[2] - tri[0])
            s = 1 if nn @ (sum(tri) / 3 * V(1, 0, 1)) > 0 else -1
            o = len(P)
            P += list(tri)
            C += list(tc)
            N += [unit(nn) * s] * 3
            F.append((o, o + 1, o + 2) if s > 0 else (o, o + 2, o + 1))
    p = Part(np.array(P), F, np.array(N), paint=paint_, tc=None, **kw)
    p.ftc, p.high = np.array(C, np.float32), h  # face coordinates travel beside the layout, which is made automatically
    return p


def flame(h, r, y0, seed=0, hot=('#fff1a8', '#ffb02e', '#ff5a1a'), sides=9):
    """a glowing storybook flame"""
    a, b, c = (hexc(q) for q in hot)

    def fire(x):
        t = np.clip((x.L[:, 1] - y0) / h, 0, 1) + (noise(x.L + seed, 9) - 0.5) * 0.25
        k = mix(mix(a, b, sstep(0.05, 0.45, t)), c, sstep(0.45, 1.0, t))
        return dict(col=k, nrm=x.N, emi=k)

    f = lathe(
        [(0.0, y0), (r * 0.88, y0 + h * 0.1), (r, y0 + h * 0.25), (r * 0.68, y0 + h * 0.56), (r * 0.24, y0 + h * 0.86), (0.0, y0 + h)],
        sides,
        paint=fire,
        wob=lambda q: 1 + 0.18 * math.sin(q * 3 + seed),
    )
    f.sway = np.clip((f.P[:, 1] - y0) / h, 0, 1).astype(np.float32)
    return f.set(shade=np.ones(len(f.P), np.float32), seed=float(seed))


def iron(tex, target=None, bump=0.8, rust=0.35, shine=0.45, extra=None):
    """forged metal with a little rust in the low places"""
    target = hexc('#5b5a60') if target is None else target

    def paint_(x):
        c, n = tri3(x, tex, bump)
        l = c.mean(1) / tex.mean.mean()
        c1 = np.asarray(target) * (0.65 + 0.4 * l)[:, None]
        k = sstep(0.52, 0.72, fbm(x.L + x.seed, 5, 3) + 0.12 * (l - 1)) * rust
        c = mix(c1, hexc('#a5552a') * l[:, None], k) * (1 + 0.5 * sstep(0.97, 0.8, np.abs(x.LN).max(1)))[:, None]
        if extra:
            c, n = extra(x, c, n)
        return dict(col=c, nrm=n, rough=shine + 0.4 * k, metal=0.75 * (1 - k))

    return paint_


def snow_on(tex, top=(0.25, 0.75), col=None, amt=1.0):
    """fresh snow on everything that looks up. use as extra= in the other paints"""
    col = hexc('#f3f8ff') if col is None else col

    def f(x, c, n):
        s, sn = tri3(x, tex, 0.8, space='world')
        w = sstep(*top, x.N[:, 1] * 0.75 + n[:, 1] * 0.25 + (fbm(x.P, 3.3, 3) - 0.5) * 0.55) * amt
        w = sstep(0.35, 0.6, w)
        s = grade(s, tex.mean, col, 0.1, 0.35)
        return mix(c * (1 - 0.3 * 4 * w * (1 - w))[:, None], s, w), unit(mix(n, sn, w))

    return f


# ---------- wood ----------
def wood(tex, target, grain=1, bump=1.0, con=1.1, sat=0.35, end=None, vary=0.2, worn=0.25, extra=None):
    """planks and posts: the photo's grain runs along the plank. end: colour of the sawn ends"""

    def paint(x):
        c, n = tri3(x, tex, bump, grain=grain, sharp=10)
        c = grade(c, tex.mean, target, sat, con) * (1 + vary * (((x.seed * 0.731) % 1) * 2 - 1))
        c = c * (0.82 + 0.36 * fbm(x.L + x.seed, 2.3, 3))[:, None]
        if end is not None:
            k = sstep(0.75, 0.95, np.abs(x.LN[:, grain]))
            o = [(grain + 1) % 3, (grain + 2) % 3]
            c = mix(c, rings(x.L[:, o[0]], x.L[:, o[1]], end, x.seed), k)
        e = sstep(0.97, 0.80, np.abs(x.LN).max(1))  # sanded corners
        c = c * (1 + worn * e)[:, None]
        if extra:
            c, n = extra(x, c, n)
        return dict(col=c, nrm=n)

    return paint


def rings(a, b, col, seed=0.0, step=0.028):
    """the round year rings of a cut log"""
    p = np.stack([a, b, np.full_like(a, seed)], 1)
    r = np.sqrt(a * a + b * b) * (1 + 0.12 * (noise(p, 5) - 0.5)) + 0.012 * noise(p, 14)
    k = 0.5 + 0.5 * np.sin(r / step * 6.283)
    crack = sstep(0.985, 1.0, np.cos(np.arctan2(b, a) * 5 + noise(p, 6) * 2.5)) * sstep(0.03, 0.12, r)
    return np.asarray(col) * ((0.72 + 0.36 * k) * (0.9 + 0.3 * noise(p, 23)) * (1 - 0.6 * crack))[:, None]


def bumpy(x, h, amp, e=0.006):
    """tilt the light as if the surface rose by h(points) * amp metres"""
    a = unit(np.cross(x.N, V(0.31, 0.5, 0.81)))
    b = np.cross(x.N, a)
    h0 = h(x.P)
    return unit(x.N - amp / e * ((h(x.P + a * e) - h0)[:, None] * a + (h(x.P + b * e) - h0)[:, None] * b))


def star2(x, y, r, inner=0.5, soft=0.004):
    """1 inside a chunky five pointed star that points up"""
    a = np.abs((np.arctan2(x, y) + 0.6283185) % 1.256637 - 0.6283185)
    q = np.hypot(x, y)
    px, py = q * np.cos(a), q * np.sin(a)
    bx, by = r * inner * math.cos(0.6283185), r * inner * math.sin(0.6283185)
    d = ((bx - r) * py - by * (px - r)) / math.hypot(bx - r, by)
    return sstep(soft, -soft, -d)


def plain(target, bump=0.0, tex=None, vary=0.25, scale=4.0, extra=None, **more):
    """smooth painted things. a photo only adds bumps"""

    def paint(x):
        c = np.asarray(target) * (1 - vary / 2 + vary * fbm(x.L + x.seed, scale, 3))[:, None]
        n = x.N
        if tex is not None:
            n = tri3(x, tex, bump)[1]
        if extra:
            c, n = extra(x, c, n)
        r = dict(col=c, nrm=n)
        for k, v in more.items():
            r[k] = np.broadcast_to(np.asarray(v, np.float32), (len(c), 3)) if k == 'emi' else np.full(len(c), v, np.float32)
        return r

    return paint


# ---------- the leaf atlas ----------
def flora_atlas(cells_px, painted, W, H, region, glow=None):
    """cells_px: name -> (x, y, w, h) in pixels. painted parts go into region (x, y, w, h). returns colour, cut-out, bump"""
    from cards import picture

    col, al, nor = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32), np.zeros((H, W, 3), np.float32)
    nor[..., 2] = 1
    if painted:
        x, y, w, h = region
        q = paint(painted, w, h)
        col[y : y + h, x : x + w], nor[y : y + h, x : x + w], al[y : y + h, x : x + w] = q['col'], q['nor'], 1
        if glow is not None:  # trunks with veins of light
            glow[y : y + h, x : x + w] = q['emi']
        for p in painted:
            p.cuv = (p.cuv * [w, h] + [x, y]) / [W, H]
    for n, (x, y, w, h) in cells_px.items():
        c, a, b = picture(n, w, h)
        col[y : y + h, x : x + w], al[y : y + h, x : x + w], nor[y : y + h, x : x + w] = c, a, b
    return col, al, nor


def cell_uv(cells_px, W, H, inset=5):
    return {n: ((x + inset) / W, (y + inset) / H, (x + w - inset) / W, (y + h - inset) / H) for n, (x, y, w, h) in cells_px.items()}


def paint_solid(file, parts, sw, sh):
    """with QUICK=1 in the environment the stones and wood of the last build are used again (only while their shapes are the same)"""
    import os

    f = f'{WORK}/last_{file}.npz'
    if os.environ.get('QUICK') and os.path.exists(f):
        z = np.load(f)
        if z['n'].tolist() == [len(p.F) for p in parts]:
            i = 0
            for p in parts:
                p.cuv, i = z['cuv'][i : i + len(p.F)], i + len(p.F)
            return {k: z[k].astype(np.float32) for k in ('col', 'nor', 'emi', 'orm')}
    s = paint(parts, sw, sh)
    np.savez(f, n=[len(p.F) for p in parts], cuv=np.concatenate([p.cuv for p in parts]), **{k: s[k].astype(np.float16) for k in ('col', 'nor', 'emi', 'orm')})
    return s


def build(file, pieces, cells_px, W, H, region, solid_size, glow=0, flora_glow=None, rough=(0.85, 0.92), power=1.6, orm=0, q=84, extra=None):
    """paint both pictures of a world and write its file. glow: size of the glow picture of the solid parts"""
    parts = [p for x in pieces for p in x.parts if p.paint and p.twin is None]
    mats = {}
    if any(p.mat == 'flora' for x in pieces for p in x.parts):
        g = np.zeros((H, W, 3), np.float32)
        col, al, nor = flora_atlas(cells_px, [p for p in parts if p.mat == 'flora'], W, H, region, g)
        mats['flora'] = dict(map=webp(srgb(col), q, al), normal=webp(enc_normal(shrink(nor, 0.5)), 80), cut=0.5, rough=rough[0])
        if flora_glow:
            for n, k in flora_glow.items():
                x, y, w, h = cells_px[n]
                g[y : y + h, x : x + w] = k(col[y : y + h, x : x + w], np.mgrid[0:h, 0:w][0] / h)
            mats['flora'].update(glow=webp(srgb(shrink(g, 0.5)), 80), power=power)
    sw, sh = solid_size
    s = paint_solid(file, [p for p in parts if p.mat == 'solid'], sw, sh)
    mats['solid'] = dict(map=webp(srgb(s['col']), q), normal=webp(enc_normal(shrink(s['nor'], 0.5)), 84), rough=rough[1])
    if glow:
        mats['solid'].update(glow=webp(srgb(shrink(s['emi'], glow / sw)), 82), power=power)
    if orm:
        mats['solid'].update(orm=webp(shrink(s['orm'], orm / sw), 80))
    for x in pieces:
        for p in x.parts:
            if p.twin is not None:
                p.cuv = p.twin.cuv
        if isinstance(x.far, list):
            for p in x.far:
                if p.paint:  # the far trunk is the near trunk, thinned, with the same picture
                    m = [a.cuv for a in x.parts if a.paint is p.paint and len(a.F) == len(p.F)]
                    p.cuv = m[0]
    save_kit(file, pieces, mats)
