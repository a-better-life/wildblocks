# classroom.py: the round room inside the Treehouse School, seen from one place. The light is worked out in Blender and painted in.
# camera: at (0.35, 1.75, 6.4), looks at (0.35, 1.62, 0), 36 degrees tall. Left third: the teacher. Right two thirds: the board.
import sys
from flora import *
import cards as K

CAM = V(0.35, 1.75, 6.4)
CX, CZ, R0 = 0.35, 0.4, 4.3  # the round wall
HWALL = 3.25
WIN = (-0.72, 2.24, 0.84)  # window: angle on the wall, height, radius
W, H = 1280, 512
CELLS = dict(pot_a=(0, 0, 512, 512), pot_b=(512, 0, 512, 512), pot_l=(1024, 0, 256, 512))
UV = cell_uv(CELLS, W, H)
OAK, PLANKS, BARK, CLOTH, IRON = Tex('rough_wood', 1.2), Tex('oak_wood_planks', 1.8, turn=True), Tex('bark_brown_02', 1.2), Tex('fabric_leather_01', 0.5), Tex('rust_coarse_01', 0.8)
HONEY, DARK, CREAM = hexc('#c98d50'), hexc('#7a4a28'), hexc('#fff0d6')


def make_cards():
    K.clump(81, hexc('#3f9440'), hexc('#9fdc63'), n=36, L=0.62, W=0.36, spread=0.62).shoot('pot_a', sun=1.0, light=0.9)
    s = K.Shot(82)  # a trailing plant
    for i in range(9):
        x, h, ph = s.r.uniform(-0.7, 0.7), s.r.uniform(1.0, 1.85), s.r.uniform(0, 6)
        s.stem([(x * (0.4 + 0.6 * t) + 0.05 * math.sin(t * 6 + ph), 0.95 - h * t, 0) for t in np.linspace(0, 1, 8)], 0.012, hexc('#5f8f3f'))
        for j in range(11):
            t = (j + 0.5) / 11
            s.leaf(
                (x * (0.4 + 0.6 * t) + 0.05 * math.sin(t * 6 + ph), 0.95 - h * t, 0.05),
                -math.pi / 2 + (0.9 if j % 2 else -0.9) + s.r.uniform(-0.2, 0.2),
                0.24,
                0.20,
                K.shade_of(s.r, hexc('#4a9c48')),
                'heart',
                curl=0.2,
                fold=0.25,
                tip=K.shade_of(s.r, hexc('#a8e070')),
            )
    s.shoot('pot_b', 512, 512, sun=0.8, light=0.95)
    s = K.Shot(83)  # one broad glossy leaf
    s.stem([(0, -0.99, 0), (0, -0.70, 0)], 0.022, hexc('#6fae4a'))
    s.leaf((0, -0.74, 0), math.pi / 2, 1.70, 0.86, hexc('#2f8a3c'), 'oval', fold=0.22, curl=0.05, tip=hexc('#8fd45a'), res=(15, 9))
    s.shoot('pot_l', 256, 512, half=(0.5, 1), sun=0.9, light=0.95)


def onwall(a, y, r=R0):
    """a point on the round wall. angle 0 is straight ahead, minus is left"""
    return V(CX + math.sin(a) * r, y, CZ - math.cos(a) * r)


def plank_paint(col, wide, along='tc', worn=0.2):
    """long boards side by side: tc.x across the boards, tc.y along them"""

    def f(x):
        u, v = x.tc[:, 0], x.tc[:, 1]
        i = np.floor(u / wide)
        c, n = OAK.read(np.stack([u + i * 0.37, v + i * 1.73], 1), x.ppm)
        q = np.minimum(grade(c, OAK.mean, col, 0.35, 0.90), np.asarray(col) * 1.7) * (0.80 + 0.40 * ((i * 0.618) % 1))[:, None]
        g = np.abs((u / wide) % 1 - 0.5)
        end = np.abs(((v + i * 0.83) / 2.3) % 1 - 0.5)
        k = np.maximum(sstep(0.470, 0.492, g), sstep(0.4965, 0.499, end))
        q = q * (1 - 0.75 * k)[:, None] * (0.86 + 0.28 * fbm(x.P, 1.1, 3))[:, None]
        nail = sstep(0.018, 0.012, np.hypot((g - 0.33) * wide, (0.485 - end) * 2.3))
        return dict(col=q * (1 - 0.6 * nail)[:, None], nrm=x.N)

    return f


def shell():
    out = []
    n = 34

    def wall(y0, y1, r, a0=-1.95, a1=1.95, n=n):
        f = lambda u, v: (CX + np.sin(a0 + (a1 - a0) * u) * r, y0 + (y1 - y0) * v, CZ - np.cos(a0 + (a1 - a0) * u) * r)
        return surf(f, n, 1)

    def inward(p):
        c = V(CX, 0, CZ) - p.P.mean(0)
        return p if (p.N * unit((V(CX, 0, CZ) - p.P) * V(1, 0, 1))).sum(1).mean() > 0 else flip(p)

    boards = plank_paint(HONEY, 0.24)

    def upper(x):
        r = boards(x)
        return r

    # the wall with a real round hole for the window
    a0, a1, y0, y1 = -1.95, 1.95, 1.02, HWALL
    wa, wy, wr = WIN
    P, C, F = [], [], []
    ring_ = [(wa + math.cos(t) * wr / R0, wy + math.sin(t) * wr) for t in np.linspace(0, 2 * math.pi, 33)[:-1]]
    xs = np.linspace(a0, a1, 41)

    def add(a, y):
        P.append(onwall(a, y))
        C.append(((a - a0) * R0, y))
        return len(P) - 1

    box_a = (wa - 0.25, wa + 0.25)
    col = [a for a in xs if a < box_a[0] - 0.02] + [box_a[0], box_a[1]] + [a for a in xs if a > box_a[1] + 0.02]
    lo, hi = [add(a, y0) for a in col], [add(a, y1) for a in col]
    for i in range(len(col) - 1):
        if col[i] == box_a[0]:
            continue
        F += [(lo[i], lo[i + 1], hi[i + 1]), (lo[i], hi[i + 1], hi[i])]
    rim = [add(a, y) for a, y in ring_]
    edge = []  # square round the hole, walked the same way as the hole
    for t in np.linspace(0, 2 * math.pi, 33)[:-1]:
        c, s = math.cos(t), math.sin(t)
        k = 1 / max(abs(c), abs(s))
        edge.append(add(wa + 0.25 * c * k, (y0 + y1) / 2 + (y1 - y0) / 2 * s * k))
    for i in range(32):
        j = (i + 1) % 32
        F += [(rim[i], edge[i], edge[j]), (rim[i], edge[j], rim[j])]
    P, C, F = np.array(P), np.array(C, np.float32), np.array(F)
    N = unit((V(CX, 0, CZ) - P) * V(1, 0, 1))
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    bad = (fn * N[F[:, 0]]).sum(1) < 0
    F[bad] = F[bad][:, ::-1]
    out.append(Part(P, F, N, tc=C, paint=upper, dens=0.85))
    low = inward(wall(0, 1.02, R0 - 0.03))
    low.paint, low.dens = plank_paint(hexc('#9a6236'), 0.17), 0.8
    out.append(low)
    log_ = lambda y, r, a0=-1.95, a1=1.95: tube(
        [onwall(a, y, R0 - 0.04) for a in np.linspace(a0, a1, 30)],
        r,
        8,
        dens=0.6,
        paint=lambda x: dict(col=grade(charted(x, OAK)[0], OAK.mean, DARK * 1.5, 0.3, 1.2) * (0.85 + 0.3 * noise(x.P, 2.5))[:, None], nrm=x.N),
    )
    out += [log_(1.03, 0.065), log_(HWALL, 0.13), log_(0.05, 0.07)]
    # floor
    fl = Part(
        np.array([V(-5, 0, -4.2), V(5.6, 0, -4.2), V(5.6, 0, 5.2), V(-5, 0, 5.2)]),
        [(0, 2, 1), (0, 3, 2)],
        np.broadcast_to(V(0, 1, 0), (4, 3)).copy(),
        tc=np.array([(-5, 4.2), (5.6, 4.2), (5.6, -5.2), (-5, -5.2)], np.float32)[:, ::-1],
    )
    fl.paint, fl.dens = plank_paint(hexc('#b9803f'), 0.30), 0.85
    out.append(fl)
    # roof: a cone of boards, and round beams that meet in the middle
    ap = V(CX, 5.7, CZ)
    cone_ = surf(lambda u, v: (CX + np.sin(-1.95 + 3.9 * u) * (R0 + 0.15) * (1 - v * 0.8), HWALL + 0.05 + (5.45 - HWALL) * v, CZ - np.cos(-1.95 + 3.9 * u) * (R0 + 0.15) * (1 - v * 0.8)), 24, 2)
    if (cone_.N[:, 1]).mean() > 0:
        cone_ = flip(cone_)
    cone_.paint, cone_.dens = plank_paint(hexc('#8f5c32'), 0.26), 0.45
    out.append(cone_)
    for a in np.linspace(-1.75, 1.75, 8):
        p0, p1 = onwall(a, HWALL + 0.02, R0 - 0.05), V(CX, 5.25, CZ) + (onwall(a, 0, 0.7) - V(CX, 0, CZ)) * V(1, 0, 1)
        out.append(tube([p0, (p0 + p1) / 2 + V(0, -0.05, 0), p1], (0.125, 0.115, 0.10), 8, dens=0.55, paint=lambda x: dict(col=grade(charted(x, BARK)[0], BARK.mean, DARK * 1.25, 0.3, 1.1), nrm=x.N)))
        q0 = onwall(a, 0.0, R0 - 0.02)
        if abs(a - WIN[0]) > 0.25:
            out.append(tube([q0, onwall(a, HWALL, R0 - 0.02)], 0.11, 8, dens=0.55, paint=lambda x: dict(col=grade(charted(x, BARK)[0], BARK.mean, DARK * 1.25, 0.3, 1.1), nrm=x.N)))
    return out


def window():
    a, y, r = WIN
    c = onwall(a, y, R0)
    n = unit(V(CX, 0, CZ) - c * V(1, 0, 1))  # into the room
    u, up = np.cross(V(0, 1, 0), n), V(0, 1, 0)
    pt = lambda t, k, d=0.0: c + u * math.cos(t) * k + up * math.sin(t) * k + n * d
    fr = plank_like(DARK * 1.7)
    ring_ = tube([pt(t, r + 0.03, 0.05) for t in np.linspace(0, 6.28319, 29)], 0.10, 8, paint=fr, dens=0.9)
    inner = tube([pt(t, r - 0.07, 0.0) for t in np.linspace(0, 6.28319, 25)], 0.045, 6, paint=fr, dens=0.8)
    bars = [tube([c + d * -r * 0.98, c + d * r * 0.98], 0.032, 6, paint=fr, dens=0.8) for d in (u, up)]
    sill = rbox(1.5, 0.07, 0.30, 0.03, paint=wood(OAK, DARK * 1.7, grain=0)).move(*(c + V(0, -r - 0.09, 0) + n * 0.14), R=np.stack([u, up, n], 1))
    out = [ring_, inner, *bars, sill]
    # the view: sky, sun and out-of-focus leaves
    s = 26
    P = np.array([pt(0, 0, -0.25)] + [pt(t, r * 1.35, -0.25) for t in np.linspace(0, 6.28319, s + 1)[:-1]])
    pane = Part(P, [(0, i + 1, (i + 1) % s + 1) for i in range(s)], np.broadcast_to(n, P.shape).copy(), dens=0.6)
    fn = np.cross(P[1] - P[0], P[2] - P[0])
    if fn @ n < 0:
        pane = flip(pane).set(N=np.broadcast_to(n, P.shape).copy())

    def view(x):
        q = x.P - c
        a, b = (q @ u) / r, (q @ up) / r
        sky = mix(hexc('#fff6d8'), hexc('#8fd0ff'), sstep(-0.6, 1.1, b))
        p = np.stack([a, b, 0 * a], 1)
        g = sstep(0.44, 0.60, 0.6 * fbm(p + 3, 1.6, 2) + 0.4 * noise(p + 8, 4.5) + 0.22 * (np.abs(a) - 0.55) - 0.30 * (b + 0.15))
        leaf = mix(hexc('#4f9a3a'), hexc('#d6f07a'), noise(p + 1, 5))
        d, _, w = cells(p, 5, 2)
        bokeh = sstep(0.34, 0.26, d) * (w > 0.55) * 0.35
        col = mix(mix(sky, leaf, g), V(1, 1, 0.9), bokeh)
        return dict(col=col, nrm=x.N, emi=col * 1.15)

    pane.paint, pane.glass = view, True
    return out + [pane]


def plank_like(col):
    return lambda x: dict(col=grade(charted(x, OAK)[0], OAK.mean, col, 0.3, 1.15) * (0.85 + 0.3 * noise(x.P, 3))[:, None], nrm=x.N)


SPINES = ['#d8433a', '#2f7fd0', '#f0b429', '#3f9a5a', '#8a55c8', '#e87a3a', '#f3e3c0', '#2a9a9a', '#d85a90', '#5a6a9a']


def book(w, h, d, seed):
    c = hexc(SPINES[seed % len(SPINES)])
    k = (seed * 0.618) % 1

    def f(x):
        y = x.L[:, 1] / h
        front = x.LN[:, 2] > 0.5
        page = np.abs(x.LN[:, 1]) > 0.6
        q = c * (0.82 + 0.3 * noise(x.L + seed, 9))[:, None]
        band = (np.abs(y - 0.30) < 0.035) | (np.abs(y + 0.32) < 0.035) | ((np.abs(y - 0.05) < 0.10 + 0.08 * k) & (np.abs(x.L[:, 0]) < w * 0.22) & (k > 0.4))
        q = mix(q, hexc('#ffe6a0'), (band & front) * 0.85)
        return dict(col=mix(q, hexc('#f4e8cc'), page * 0.9), nrm=x.N)

    return rbox(w, h, d, min(0.012, w * 0.25), paint=f).set(seed=float(seed))


def shelf_run(a0, a1, y0, rows, depth, seed, r=R0 - 0.08, h=0.44, gaps=0.12, side=True):
    """a bookcase that follows the round wall"""
    rs = np.random.RandomState(seed)
    out = []
    wd = wood(OAK, hexc('#a86c38'), grain=0, end=hexc('#d9aa70'))
    n = max(2, int(round((a1 - a0) * r / 0.62)))
    ang = np.linspace(a0, a1, n + 1)
    for k in range(rows + 1):
        y = y0 + k * h
        for i in range(n):
            am = (ang[i] + ang[i + 1]) / 2
            L = 2 * r * math.sin((ang[i + 1] - ang[i]) / 2) + 0.03
            out.append(rbox(L, 0.045, depth, 0.012, paint=wd).set(seed=seed + i + k * 7.0).move(*onwall(am, y, r - depth / 2), R=rot(0, -am, 0)))
    for i in range(n + 1):
        out.append(
            rbox(0.045, rows * h + 0.03, depth, 0.012, paint=wood(OAK, hexc('#a86c38'), grain=1)).set(seed=seed + i * 3.0).move(*onwall(ang[i], y0 + rows * h / 2, r - depth / 2), R=rot(0, -ang[i], 0))
        )
    b = seed * 10
    for k in range(rows):
        for i in range(n):
            a = ang[i] + 0.035 / r * 1.4
            end = ang[i + 1] - 0.035 / r * 1.4
            y = y0 + k * h + 0.024
            while a < end - 0.04 / r:
                w = rs.uniform(0.045, 0.085)
                if (a + w / r) > end:
                    break
                if rs.rand() < gaps:
                    a += rs.uniform(0.04, 0.10) / r
                    continue
                bh = rs.uniform(0.24, h - 0.09)
                lean = 0.12 if rs.rand() < 0.08 else 0.0
                b += 1
                am = a + w / r / 2
                out.append(book(w, bh, depth * 0.72, b).move(*onwall(am, y + bh / 2, r - depth * 0.52), R=rot(0, -am, 0) @ rot(0, 0, lean)))
                a += (w + 0.004) / r
    return out


def rug():
    def f(x):
        q = x.P - V(-1.35, 0, 1.0)
        d = ln(q[:, [0, 2]]) / 1.55
        a = np.arctan2(q[:, 0], q[:, 2])
        c = np.zeros((len(d), 3), np.float32) + hexc('#fff0d2')
        for lo, hi, h in ((0.0, 0.30, '#ffd04a'), (0.36, 0.52, '#ff7a5a'), (0.58, 0.74, '#3fa8a0'), (0.80, 0.93, '#3f6fc0')):
            c = mix(c, hexc(h), sstep(lo - 0.012, lo + 0.012, d) * sstep(hi + 0.012, hi - 0.012, d))
        star = star2(q[:, 0], -q[:, 2], 0.40)
        c = mix(c, hexc('#fff6df'), star)
        w = 0.80 + 0.22 * np.sin(d * 1.55 * 210) * np.sin(a * 160) + 0.12 * (noise(x.P, 60) - 0.5)
        return dict(col=c * w[:, None], nrm=x.N)

    p = lathe([(1.56, 0.0), (1.56, 0.02), (1.53, 0.032), (0.0, 0.034)], 40, paint=f, dens=1.1).set(tc=None)
    return p.move(-1.35, 0.002, 1.0)


def desk():
    w = wood(OAK, hexc('#b5763a'), grain=0, end=hexc('#dcb27a'))
    v = wood(OAK, hexc('#94592c'), grain=1)
    out = [rbox(1.75, 0.075, 0.80, 0.025, paint=w).move(0, 0.80, 0), rbox(1.60, 0.14, 0.68, 0.02, paint=wood(OAK, hexc('#94592c'), grain=0)).move(0, 0.70, 0)]
    for s in (-1, 1):
        out += [rbox(0.42, 0.62, 0.66, 0.02, paint=v).set(seed=s + 3.0).move(s * 0.58, 0.34, 0), rbox(0.46, 0.06, 0.70, 0.02, paint=v).move(s * 0.58, 0.03, 0)]
        for k in range(3):
            out.append(rbox(0.35, 0.165, 0.03, 0.012, paint=wood(OAK, hexc('#c98d50'), grain=0)).set(seed=k + s * 5.0).move(s * 0.58, 0.155 + 0.19 * k, 0.335))
            out.append(ico(0, 0.022).set(paint=brass).move(s * 0.58, 0.155 + 0.19 * k, 0.36))
    out += [
        book(0.24, 0.055, 0.17, 3).move(0.05, 0.866, 0.05, R=rot(0, 0.3, 0)),
        book(0.22, 0.045, 0.16, 7).move(0.06, 0.916, 0.05, R=rot(0, -0.2, 0)),
        book(0.20, 0.05, 0.15, 11).move(0.05, 0.965, 0.05, R=rot(0, 0.1, 0)),
    ]
    # an apple, of course
    ap = lathe([(0.0, -0.045), (0.035, -0.045), (0.055, -0.01), (0.05, 0.03), (0.022, 0.042), (0.0, 0.03)], 8, paint=plain(hexc('#e8323a'), vary=0.4, scale=18)).set(tc=None).move(0.05, 1.036, 0.05)
    cup = lathe([(0.0, 0.0), (0.045, 0.0), (0.05, 0.11), (0.042, 0.11), (0.038, 0.03), (0.0, 0.03)], 10, sharp=(1, 2, 3), paint=plain(hexc('#3fa8a0'))).move(0.42, 0.84, 0.16)
    out += [ap, cup] + [
        tube([V(0.42, 0.86, 0.16), V(0.42 + dx, 1.06, 0.16 + dz)], 0.008, 5, paint=plain(hexc(c)), dens=0.6)
        for dx, dz, c in ((0.03, 0.02, '#ffc02e'), (-0.035, 0.01, '#e8483a'), (0.0, -0.03, '#3f8fe0'))
    ]
    return out


def brass(x):
    c, n = tri3(x, IRON, 0.25)
    l = c.mean(1) / IRON.mean.mean()
    f = 0.55 + 0.75 * sstep(-0.2, 0.9, x.N[:, 1]) + 0.35 * sstep(0.80, 0.97, x.N @ unit(V(-0.5, 0.45, 0.75)))
    return dict(col=hexc('#e0a030') * ((0.80 + 0.2 * l) * f)[:, None], nrm=n)


def bell():
    out = [
        lathe([(0.0, 0.03), (0.11, 0.02), (0.13, 0.0), (0.135, 0.012), (0.118, 0.045), (0.085, 0.11), (0.07, 0.17), (0.04, 0.205), (0.0, 0.21)], 14, paint=brass),
        lathe([(0.018, 0.20), (0.022, 0.25), (0.034, 0.30), (0.030, 0.36), (0.0, 0.385)], 8, paint=wood(OAK, hexc('#6a3a20'), grain=1)).set(tc=None),
    ]
    return out


def globe():
    def earth(x):
        d = unit(x.L)
        land = sstep(0.50, 0.54, fbm(d + 4, 1.9, 4) + 0.03 * np.abs(d[:, 1]))
        c = mix(hexc('#3f8fd8') * (0.85 + 0.25 * noise(d, 4))[:, None], mix(hexc('#5fae4a'), hexc('#e8c878'), sstep(0.45, 0.7, noise(d + 9, 3))), land)
        c = mix(c, hexc('#f6fbff'), sstep(0.84, 0.90, np.abs(d[:, 1]) + 0.08 * (noise(d, 6) - 0.5)))
        a = np.arctan2(d[:, 0], d[:, 2])
        line = np.maximum(sstep(0.990, 0.998, np.cos(a * 12)), sstep(0.988, 0.998, np.cos(np.arcsin(np.clip(d[:, 1], -1, 1)) * 12)))
        return dict(col=c * (1 - 0.18 * line)[:, None], nrm=x.N)

    out = [ico(2, 0.20).set(tc=None, paint=earth, dens=1.4).move(0, 0, 0, R=rot(0, 0, -0.4)).move(0, 0.36, 0)]
    out.append(tube([(math.sin(a) * 0.235, 0.36 + math.cos(a) * 0.235, 0) for a in np.linspace(0.4, 0.4 + math.pi, 12)], 0.013, 5, paint=brass))
    out += [lathe([(0.0, 0.0), (0.13, 0.0), (0.13, 0.025), (0.06, 0.045), (0.022, 0.07), (0.022, 0.13), (0.0, 0.14)], 12, sharp=(1, 2), paint=wood(OAK, hexc('#7a4526'), grain=1)).set(tc=None)]
    return out


def abacus():
    w = wood(OAK, hexc('#a5642f'), grain=1)
    out = [rbox(0.04, 0.46, 0.07, 0.012, paint=w).move(s * 0.29, 0.25, 0) for s in (-1, 1)] + [
        rbox(0.66, 0.04, 0.09, 0.012, paint=wood(OAK, hexc('#a5642f'), grain=0)).move(0, y, 0) for y in (0.02, 0.48)
    ]
    cols = ['#e8483a', '#ffb52e', '#3fa85a', '#2f8fe0', '#9a5ce0']
    for k in range(5):
        y = 0.095 + 0.08 * k
        out.append(tube([(-0.28, y, 0), (0.28, y, 0)], 0.006, 4, paint=brass, dens=0.5))
        n = 10
        split = [7, 3, 5, 8, 4][k]
        for j in range(n):
            x = -0.255 + 0.036 * j + (0.0 if j < split else 0.15)
            b = lathe([(0.0, -0.017), (0.033, 0.0), (0.0, 0.017)], 6, paint=plain(hexc(cols[k]), vary=0.1), dens=0.8)
            out.append(b.move(x, y, 0, R=rot(0, 0, 1.5708)))
    return out


def pot(r, h, col, cards_, seed, tall=0.5, cell_='pot_a', n=9):
    """a clay pot with a leafy ball or a trailing plant"""
    p = lathe(
        [(0.0, 0.0), (r * 0.70, 0.0), (r * 0.95, h * 0.80), (r * 1.10, h * 0.80), (r * 1.12, h), (r * 0.98, h), (r * 0.92, h * 0.86), (0.0, h * 0.86)],
        14,
        sharp=(1, 2, 3, 4, 5),
        paint=plain(hexc(col), vary=0.35, scale=7, tex=CLOTH, bump=0.4),
    )
    soil = lathe([(r * 0.94, h * 0.87), (0.0, h * 0.93)], 10, paint=plain(hexc('#3a2618'), vary=0.8, scale=30), dens=0.5)
    leaves = crown([(0, h + tall * 0.55, 0, r * 1.45, tall * 0.62, r * 1.45)], n, [UV[cell_]], r * 1.15, seed, hull=0.55, low=0.62, sway=(0.1, 0.6)) if cards_ else []
    return [p, soil], leaves


def broad(c, seed, n=17, size=0.62):
    """a house plant: broad leaves on long stalks that bow outward"""
    r, out = np.random.RandomState(seed), []
    for i in range(n):
        a, k = i * 2.39996, size * r.uniform(0.80, 1.12) * (1.0 if i > n * 0.4 else 1.12)
        e = 1.30 - 0.85 * (i / n)
        d, p, path = V(math.cos(a), 0, math.sin(a)), V(math.cos(a), 0, math.sin(a)) * 0.03, []
        for t in range(5):
            path.append(c + p)
            p = p + (d * math.cos(e) + V(0, math.sin(e), 0)) * k / 4
            e -= 0.42 + 0.10 * t
        q = strip(UV['pot_l'], path, np.cross(d, V(0, 1, 0)), np.array([0.05, 0.13, 0.17, 0.13, 0.03]) * size / 0.55, fold=0.30)
        q.shade = np.repeat([0.45, 0.70, 0.92, 1.0, 1.0], 3).astype(np.float32) * r.uniform(0.82, 1.0)
        out.append(q.set(tint=0.5).wind(lambda P: np.clip((P[:, 1] - c[1]) / 0.8, 0, 1)))
    return out


def trailing(c, r, seed, n=5):
    out = []
    for i in range(n):
        a = i / n * 6.283 + seed
        d = V(math.cos(a), 0, math.sin(a))
        q = card(UV['pot_b'], c + d * r * 1.15 + V(0, -0.20, 0), V(-d[2], 0, d[0]) * r * 1.5, V(0, r * 1.9, 0) - d * 0.05, n=unit(d + V(0, 0.4, 0)))
        out.append(q.set(sway=np.array([1, 1, 0.1, 0.1], np.float32), shade=np.array([1, 1, 0.75, 0.75], np.float32), tint=0.5))
    return out


def lamp_hang(c, drop):
    """a round paper lamp on a cord"""

    def paper(x):
        y = x.L[:, 1]
        k = 0.86 + 0.14 * np.cos(y * 95)
        q = mix(hexc('#ffb84a'), hexc('#fff0c0'), sstep(0.30, 0.0, np.abs(y)))
        return dict(col=q * k[:, None], nrm=x.N, emi=q * k[:, None] * 0.95)

    s = lathe([(0.07, -0.21), (0.19, -0.15), (0.25, 0.0), (0.19, 0.15), (0.07, 0.21)], 14, paint=paper).move(*c)
    rings_ = [lathe([(0.055, y - 0.015), (0.080, y), (0.055, y + 0.015)], 10, paint=wood(OAK, hexc('#6a3a20'))).set(tc=None).move(*c) for y in (-0.21, 0.21)]
    cord = tube([V(*c) + V(0, 0.2, 0), V(*c) + V(0, drop, 0)], 0.010, 4, paint=plain(hexc('#5a3a28')), dens=0.4)
    return [s, *rings_, cord]


def easel(x0, y0, w, h, z):
    """a strong stand with a big green board"""
    wd = lambda s: wood(OAK, hexc('#b87a40'), grain=s, end=hexc('#dcb27a'))
    out = []

    def slate(x):
        c = hexc('#2f6650') * (0.80 + 0.36 * fbm(x.L * V(1, 0.5, 1), 1.6, 4))[:, None]
        return dict(col=c, nrm=x.N)

    out.append(rbox(w, h, 0.05, 0.01, paint=slate, dens=0.7).move(x0, y0, z))
    f = 0.13
    out += [rbox(w + 2 * f, f, 0.11, 0.03, paint=wd(0)).set(seed=1.0 + s).move(x0, y0 + s * (h / 2 + f / 2), z) for s in (-1, 1)]
    out += [rbox(f, h + 0.02, 0.11, 0.03, paint=wd(1)).set(seed=4.0 + s).move(x0 + s * (w / 2 + f / 2), y0, z) for s in (-1, 1)]
    out += [ico(1, 0.045).set(tc=None, paint=brass).move(x0 + a * (w / 2 + f / 2), y0 + b * (h / 2 + f / 2), z + 0.055) for a in (-1, 1) for b in (-1, 1)]
    top = y0 + h / 2
    for s in (-1, 1):
        x = x0 + s * w * 0.30
        out.append(rbox(0.12, top + 0.42, 0.10, 0.03, paint=wd(1)).set(seed=8.0 + s).move(x + s * 0.10, (top + 0.42) / 2 - 0.01, z - 0.10, R=rot(0.03, 0, s * 0.05)))
        out.append(tube([V(x, top * 0.8, z - 0.18), V(x, 0.0, z - 0.95)], 0.05, 7, paint=wd(1), dens=0.7).set(tc=None))
    ly = y0 - h / 2 - f
    out.append(rbox(w * 0.92, 0.045, 0.20, 0.015, paint=wd(0)).move(x0, ly - 0.02, z + 0.10))
    for i, c in enumerate(('#ffffff', '#ffd23f', '#ff8fb0', '#8fd0ff')):
        out.append(tube([(x0 - 0.55 + i * 0.17, ly + 0.022, z + 0.12), (x0 - 0.45 + i * 0.17, ly + 0.022, z + 0.13)], 0.014, 5, cap=(True, True), paint=plain(hexc(c), vary=0.1)).set(tc=None))
    out.append(
        rbox(0.24, 0.075, 0.09, 0.015, paint=lambda x: dict(col=mix(np.broadcast_to(hexc('#d8a860'), (len(x.P), 3)), hexc('#5a6a78'), (x.L[:, 1] < -0.005) * 1.0), nrm=x.N)).move(
            x0 + 0.75, ly + 0.04, z + 0.12
        )
    )
    return out


def stars():
    """paper stars on a string: every star is folded, so the light catches its ridges"""
    A, B = V(-3.55, 3.95, -1.15), V(4.1, 3.90, -1.45)
    at = lambda t: A + (B - A) * t + V(0, -0.55 * math.sin(math.pi * t) - 0.05 * math.sin(math.pi * 3 * t), 0)
    out = [tube([at(t) for t in np.linspace(0, 1, 20)], 0.009, 4, paint=plain(hexc('#e8d8b0')), dens=0.35)]
    col = ['#ffcf3f', '#ff7a8f', '#5fc8e8', '#ffffff', '#a0dc6a', '#ffa04a', '#c09af0']
    r = np.random.RandomState(4)
    for i in range(13):
        t = 0.045 + 0.91 * i / 12
        p = at(t)
        l = [0.20, 0.42, 0.28][i % 3] + r.uniform(-0.03, 0.03)
        k = [0.17, 0.13, 0.15][i % 3]
        out.append(tube([p, p + V(0, -l + k * 0.8, 0)], 0.005, 3, paint=plain(hexc('#e8d8b0')), dens=0.3))
        c = p + V(0, -l - k * 0.2, 0)
        P, F, N = [], [], []
        pts = [(math.sin(j * 0.62832) * k * (1 if j % 2 == 0 else 0.45), math.cos(j * 0.62832) * k * (1 if j % 2 == 0 else 0.45), 0) for j in range(10)]
        for s in (1, -1):
            for j in range(10):
                a, b, m = V(*pts[j]), V(*pts[(j + 1) % 10]), V(0, 0, s * k * 0.28)
                n = np.cross(b - a, m - a)
                q = [a, b, m] if n[2] * s > 0 else [b, a, m]
                n = unit(n) * (1 if n[2] * s > 0 else -1)
                o = len(P)
                P += q
                N += [n] * 3
                F.append((o, o + 1, o + 2))
        q = Part(np.array(P), F, np.array(N), paint=plain(hexc(col[i % 7]), vary=0.12, emi=hexc(col[i % 7]) * 0.34), dens=0.9)
        out.append(q.move(*c, R=rot(0, r.uniform(-0.5, 0.5), r.uniform(-0.2, 0.2))))
    for p in out:
        p.wind(lambda P: np.clip((4.0 - P[:, 1]) / 0.9, 0, 1) * 0.6)
    return out


def bunting_and_maps():
    """things pinned on the wall: a sun, a times chart, a drawing"""
    out = []

    def paper(kind):
        def f(x):
            u, v = x.L[:, 0], x.L[:, 1]
            c = hexc('#fff3da') * (0.92 + 0.1 * noise(x.L, 9))[:, None]
            if kind == 0:  # a number square with coloured tiles
                i, j = np.floor((u + 0.30) / 0.06), np.floor((v + 0.30) / 0.06)
                on = (np.abs(u) < 0.29) & (np.abs(v) < 0.29)
                k = ((i * 3 + j * 5) % 7).astype(int) % 5
                pal = np.stack([hexc(q) for q in ('#ffb52e', '#6fc8e8', '#ff8fa0', '#a0dc7a', '#c8a8f0')])
                edge = np.minimum(np.abs(((u + 0.30) / 0.06) % 1 - 0.5), 1), np.abs(((v + 0.30) / 0.06) % 1 - 0.5)
                g = sstep(0.46, 0.40, np.maximum(*edge)) * on
                c = mix(c, pal[k], g * 0.85)
            else:  # a drawing of a sun and a hill
                d = np.hypot(u - 0.10, v - 0.10)
                ray = sstep(0.4, 0.6, 0.5 + 0.5 * np.cos(np.arctan2(u - 0.10, v - 0.10) * 9)) * sstep(0.20, 0.18, d) * sstep(0.115, 0.13, d)
                c = mix(c, hexc('#9fdcff'), (np.abs(u) < 0.27) * (np.abs(v) < 0.20) * 0.9)
                c = mix(c, hexc('#ffc02e'), np.maximum(sstep(0.105, 0.095, d), ray) * (np.abs(v) < 0.20))
                c = mix(c, hexc('#6fc04a'), sstep(0.0, 0.01, -0.06 + 0.05 * np.sin(u * 9) - v) * (np.abs(u) < 0.27) * (np.abs(v) < 0.20))
            return dict(col=c, nrm=x.N)

        return f

    for a, y, w, h, k, tl in ((-1.12, 1.95, 0.66, 0.66, 0, 0.03), (-0.36, 2.72, 0.60, 0.46, 1, -0.05)):
        out.append(rbox(w, h, 0.02, 0.004, paint=paper(k), dens=1.2).move(*onwall(a, y, R0 - 0.045), R=rot(0, -a, 0) @ rot(0, 0, tl)))
        out.append(ico(0, 0.028).set(paint=plain(hexc('#e8483a'))).move(*onwall(a, y + h / 2 - 0.05, R0 - 0.07)))
    return out


# ---------- light ----------
def bake_light(parts, col, emi, size, spp):
    """Cycles walks the light round the finished room: sun and sky through the window, the paper lamp, soft light from the open front"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = 'CYCLES', spp, False
    sc.cycles.max_bounces, sc.cycles.diffuse_bounces, sc.cycles.sample_clamp_indirect = 6, 5, 4.0
    B = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
    off, v, t, uv, nr = 0, [], [], [], []
    for p in parts:
        if getattr(p, 'glass', False):
            continue  # the painted view must not stand in the way of the sun
        v.append(B(p.P)), t.append(p.F + off), uv.append(p.cuv), nr.append(B(p.N)[p.F])
        off += len(p.P)
    v, t, uv, nr = np.concatenate(v), np.concatenate(t), np.concatenate(uv), np.concatenate(nr)
    o = to_blender(v, t, np.stack([uv[..., 0], 1 - uv[..., 1]], -1).reshape(-1, 2))
    o.data.normals_split_custom_set(nr.reshape(-1, 3).tolist())

    def image(a, name):
        h, w = a.shape[:2]
        im = bpy.data.images.new(name, w, h, float_buffer=True)
        im.colorspace_settings.name = 'Non-Color'
        im.pixels.foreach_set(np.dstack([a, np.ones((h, w), np.float32)])[::-1].astype(np.float32).ravel())
        return im

    m = bpy.data.materials.new('m')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes.new, nt.links.new
    out, d, e, ad, i1, i2 = N('ShaderNodeOutputMaterial'), N('ShaderNodeBsdfDiffuse'), N('ShaderNodeEmission'), N('ShaderNodeAddShader'), N('ShaderNodeTexImage'), N('ShaderNodeTexImage')
    i1.image, i2.image = image(shrink(col, 0.5), 'c'), image(shrink(emi, 0.5), 'e')
    e.inputs[1].default_value = 2.2
    L(i1.outputs[0], d.inputs[0]), L(i2.outputs[0], e.inputs[0]), L(d.outputs[0], ad.inputs[0]), L(e.outputs[0], ad.inputs[1]), L(ad.outputs[0], out.inputs[0])
    o.data.materials.append(m)
    target = bpy.data.images.new('light', size, size, float_buffer=True)
    node = N('ShaderNodeTexImage')
    node.image = target
    nt.nodes.active = node
    # a lid and side walls that only stop light
    dark = bpy.data.materials.new('d')
    dark.use_nodes = True
    dark.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.35, 0.22, 0.12, 1)
    for loc, sz in (((CX, -CZ, 6.6), (14, 14, 0.1)), ((CX - 6.0, -1.5, 3), (0.1, 12, 8)), ((CX + 6.0, -1.5, 3), (0.1, 12, 8))):
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
        q = bpy.context.object
        q.scale = sz
        q.data.materials.append(dark)
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value, w.node_tree.nodes['Background'].inputs[1].default_value = (1.0, 0.93, 0.84, 1), 0.85

    def light(kind, loc, energy, color, to=None, **k):
        l = bpy.data.lights.new('l', kind)
        l.energy, l.color = energy, color
        for a, b in k.items():
            setattr(l, a, b)
        q = bpy.data.objects.new('l', l)
        q.location = loc
        if to is not None:
            from mathutils import Vector

            q.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(q)

    G = lambda p: (float(p[0]), float(-p[2]), float(p[1]))
    c = onwall(WIN[0], WIN[1], R0 + 0.18)
    aim = V(-0.55, 0.0, 1.5)
    light('SPOT', G(c + (c - aim) * 1.6), 34000, (1.0, 0.86, 0.62), to=G(aim), spot_size=0.62, spot_blend=0.05, shadow_soft_size=0.06)
    light('AREA', G(onwall(WIN[0], WIN[1], R0 + 0.02)), 95, (0.86, 0.94, 1.0), to=G(V(-0.5, 0.8, 1.0)), shape='DISK', size=1.45)
    light('POINT', G(LAMP), 26, (1.0, 0.70, 0.36), shadow_soft_size=0.24)
    light('AREA', G(V(1.5, 4.4, 5.5)), 130, (1.0, 0.93, 0.82), to=G(V(0.6, 1.2, -1.5)), shape='RECTANGLE', size=5.0, size_y=2.0)
    for q in bpy.context.selected_objects:
        q.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    sc.render.bake.margin = 0
    log('light bake starts', size, spp)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True)
    a = np.empty(size * size * 4, np.float32)
    target.pixels.foreach_get(a)
    log('light baked')
    return a.reshape(size, size, 4)[::-1, :, :3].copy()


EXPOSE = 1.75
LAMP = V(-2.75, 3.05, -0.75)


def smooth_light(l, have, own):
    """take the grain out without letting light run over the edge of a patch"""
    l = np.minimum(l, cv2.medianBlur(l.astype(np.float32), 5) * 2.5 + 0.02)
    for s in (1.2, 1.6):
        w = have.astype(np.float32)
        a, b = cv2.GaussianBlur(l * w[..., None], (0, 0), s), cv2.GaussianBlur(w, (0, 0), s)
        l = np.where(have[..., None], a / np.maximum(b, 1e-4)[..., None], l)
    return l


def film(c):
    """bright spots roll off softly, like on film"""
    c = c * 1.05
    return np.where(c > 0.62, 0.62 + 0.38 * (1 - np.exp(-(c - 0.62) / 0.38)), c)


def unseen(p):
    """throw away what the camera can never see, even if it moves a little"""
    cams = [CAM + V(x, y, z) for x in (-1.6, 0, 1.6) for y in (-0.7, 0.9) for z in (-2.5, 0.8)]
    c = p.P[p.F].mean(1)
    n = np.cross(p.P[p.F[:, 1]] - p.P[p.F[:, 0]], p.P[p.F[:, 2]] - p.P[p.F[:, 0]])
    ok = np.any([((q - c) * n).sum(1) > 0 for q in cams], 0) & (c[:, 2] < 5.4)
    p.F = p.F[ok]
    if getattr(p, 'cuv', None) is not None:
        p.cuv = p.cuv[ok]
    return p


def main():
    make_cards()
    top = 0.024 + 1.0
    lowa = (-1.12, -0.28)
    ph = lambda a, y: onwall(a, y, R0 - 0.27)
    at = dict(bell=V(-2.72, 0.838, -0.72), globe=ph(-1.02, 1.045), abacus=ph(-0.42, 1.045), desk=V(-2.30, 0, -0.85), stars=V(0, 0, 0))
    potA, leafA = pot(0.25, 0.36, '#d8743f', False, 3)[0], broad(V(0, 0.33, 0), 3)
    potB, leafB = pot(0.13, 0.17, '#e8d8c0', True, 5, 0.24, n=14)
    potC, _ = pot(0.14, 0.17, '#5aa8a8', False, 7)
    c0, c1 = V(2.92, 0, 0.62), ph(-0.70, 1.045)
    hang = V(-3.05, 3.02, 0.35)
    for p in potA + leafA:
        p.move(*c0)
    for p in potB + leafB:
        p.move(*c1)
    for p in potC:
        p.move(*(hang + V(0, -0.02, 0)))
    trail = trailing(hang + V(0, 0.12, 0), 0.15, 0.4)
    cords = [tube([hang + V(math.cos(a) * 0.15, 0.14, math.sin(a) * 0.15), hang + V(0, 0.75, 0)], 0.006, 3, paint=plain(hexc('#e8d8b0')), dens=0.3) for a in (0.3, 2.4, 4.5)]
    room = [
        *shell(),
        *window(),
        *shelf_run(*lowa, 0.10, 2, 0.34, 3),
        *shelf_run(-1.70, -1.34, 0.10, 6, 0.34, 5),
        rug(),
        *bunting_and_maps(),
        *lamp_hang(LAMP, 1.9),
        *potA,
        *potB,
        *potC,
        *cords,
        *[book(0.30 - 0.03 * i, 0.06, 0.21, 20 + i).move(2.18, 0.03 + 0.062 * i, 1.15, R=rot(0, 0.3 * i - 0.3, 0)) for i in range(4)],
    ]
    board = easel(1.55, 2.12, 4.35, 2.55, -1.2)
    groups = dict(
        room=room,
        board=board,
        desk=[p.move(0, 0, 0, R=rot(0, 0.42, 0)) for p in desk()],
        globe=[p.move(0, 0, 0, R=rot(0, 0.9, 0), k=1.05) for p in globe()],
        abacus=[p.move(0, 0, 0, R=rot(0, 0.42, 0)) for p in abacus()],
        bell=[p.move(0, 0, 0, k=0.95) for p in bell()],
        stars=stars(),
    )
    for n, ps in groups.items():
        for p in ps:
            if n in at:
                p.move(*at[n])
    parts = [p for ps in groups.values() for p in ps]
    log(len(parts), 'parts', sum(len(p.F) for p in parts), 'triangles')
    for p in groups['room'] + groups['board'] + groups['desk']:
        unseen(p)
    parts = [p for p in parts if len(p.F)]
    s = paint(parts, 2048, 2048, 4)
    N = 768
    l = bake_light(parts, s['col'], s['emi'], N, 56 if '--fast' not in sys.argv else 12) if '--relight' not in sys.argv else np.load(f'{WORK}/room_light.npy')
    np.save(f'{WORK}/room_light.npy', l)
    have = cv2.resize(s['have'].astype(np.uint8), (N, N), interpolation=cv2.INTER_NEAREST) > 0
    warm = l.sum(2) > 0
    log('light', np.percentile(l[have & warm], [5, 50, 95]).round(3))
    l = bleed(smooth_light(l, have & (l.sum(2) > 0), None), have & (l.sum(2) > 0))
    l = cv2.resize(l, (2048, 2048), interpolation=cv2.INTER_CUBIC)
    img = film(s['col'] * np.maximum(l * EXPOSE, 0.02) + s['emi'] * 0.9)
    fc, fa, _ = flora_atlas(CELLS, [], W, H, None)
    mats = dict(solid=dict(map=webp(srgb(img), 86), rough=1.0, unlit=True), flora=dict(map=webp(srgb(film(fc * V(0.98, 0.88, 0.72))), 84, fa), cut=0.5, unlit=True))
    g = Glb()
    ids = {k: g.material(k, m) for k, m in mats.items()}
    table = []
    groups['plants'] = leafA + leafB + trail
    for n, ps in groups.items():
        for p in ps:
            p.shade = np.ones(len(p.P), np.float32) if p.uv is None else p.shade
            p.tint = np.full(len(p.P), 0.5, np.float32)
            p.P = p.P - at.get(n, V(0, 0, 0))
        ps = [p for p in ps if len(p.F)]
        tr, size, lo = add_piece(g, n, ps, ids, extras=dict(at=[round(float(q), 3) for q in at.get(n, V(0, 0, 0))]))
        table.append(
            dict(
                name=n,
                tris=tr,
                far=None,
                size=size,
                base=lo[1],
                mats=sorted({p.mat for p in ps}),
                note=dict(
                    room='walls, floor, roof, window, bookcases, books, rug, pictures, paper lamp',
                    board='stand with the big board: surface x -0.62 to 3.73, y 0.85 to 3.39 at z -1.17',
                    plants='leaves only',
                    stars='paper stars on a string',
                ).get(n, 'sits at ' + str([round(float(q), 2) for q in at.get(n, V(0, 0, 0))])),
            )
        )
    path = f'{ROOT}/assets/kit/classroom.glb'
    b = g.save(path)
    json.dump(dict(file='classroom', bytes=b, pieces=table, used=sorted(USED)), open(f'{WORK}/tables/classroom.json', 'w'))
    for r in table:
        print(r['name'], r['tris'], r['size'])
    log('classroom', round(b / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
