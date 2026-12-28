# w2.py: World 2, Splash Cove. Warm sand, palms, corals and pirate leftovers.
from flora import *
from tree import *
import cards as K

W, H = 2048, 1536
CELLS = dict(wing1=(0, 0, 256, 1024), wing2=(256, 0, 256, 1024), wing_old=(512, 0, 128, 512), beach=(640, 0, 512, 512), fan=(1152, 0, 512, 512), weed=(1664, 0, 256, 512), sea_a=(640, 512, 384, 256))
REGION = (1024, 512, 1024, 1024)
UV = cell_uv(CELLS, W, H)
FULL2 = (2048, 2048)


def make_cards():
    g = dict(half=(0.25, 1), sun=1.0, light=0.85)
    K.wing(3, hexc('#2f7c38'), hexc('#9ab94a'), hexc('#a8a058')).shoot('wing1', 256, 1024, **g)
    K.wing(4, hexc('#2b7440'), hexc('#84ad46'), hexc('#9a9a50'), n=25).shoot('wing2', 256, 1024, **g)
    K.wing(5, hexc('#a07a48'), hexc('#c9a566'), hexc('#8a6a3e'), n=20, old=True).shoot('wing_old', 128, 512, **g)
    s = K.Shot(6)
    for i in range(52):
        t = s.r.uniform(-1, 1)
        s.leaf(
            (t * 0.38, -1.0, s.r.uniform(-0.2, 0.2)),
            math.pi / 2 - t * 0.85 + s.r.uniform(-0.12, 0.12),
            s.r.uniform(1.0, 1.95) * (1 - 0.25 * abs(t)),
            0.085,
            K.shade_of(s.r, hexc('#86a83e')),
            'blade',
            curl=0.05,
            fold=0.4,
            tip=K.shade_of(s.r, hexc('#e6d98a')),
            veins=0.4,
        )
    s.shoot('beach', 512, 512, sun=0.8, light=0.9)
    s = K.Shot(9)  # a sea fan: branches that split again and again
    col, tip = hexc('#b04ad0'), hexc('#ff9ae0')

    def grow(p, a, l, r, d):
        q = (p[0] + math.cos(a) * l, p[1] + math.sin(a) * l, p[2])
        c = col + (tip - col) * min(1, d / 7)
        s.stem([p, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2] + 0.01), q], (r, r * 0.9, r * 0.8), c)
        s.ball(q, r * 0.85, c, n=5)
        if d < 7:
            for k in (-1, 1):
                grow(q, a + k * s.r.uniform(0.20, 0.38), l * s.r.uniform(0.74, 0.86), r * 0.78, d + 1)

    for a in (-0.75, -0.25, 0.25, 0.75):
        grow((0, -0.98, 0), math.pi / 2 + a * 0.8, 0.35, 0.055, 1)
    s.shoot('fan', 512, 512, light=1.0)
    s = K.Shot(2)  # wavy seaweed
    for x, h in ((-0.24, 1.6), (0.0, 1.93), (0.22, 1.45), (-0.1, 1.2), (0.12, 1.7)):
        ph = s.r.uniform(0, 6)
        for j in range(16):
            t = j / 16
            c = hexc('#2f8f5a') + (hexc('#9fdc6a') - hexc('#2f8f5a')) * t
            s.leaf((x + 0.07 * math.sin(t * 8 + ph), -1 + h * t, 0.05 * j / 16), math.pi / 2 + 0.55 * math.cos(t * 8 + ph), h / 9, 0.17 * (1 - 0.5 * t), c, 'long', curl=0.1, fold=0.3, veins=0.5)
    s.shoot('weed', 256, 512, half=(0.5, 1), light=1.0)
    s = K.Shot(12)  # flat round leaves of a beach creeper
    for i in range(26):
        a, q = i * 2.4, 0.74 * ((i + 0.3) / 26) ** 0.5
        s.leaf((math.cos(a) * q, math.sin(a) * q * 0.6, 0.2 * (1 - q)), a + s.r.uniform(-1, 1), 0.3, 0.27, K.shade_of(s.r, hexc('#4a9a48')), 'round', curl=0.2, fold=0.2, tip=hexc('#9cd06a'))
    for i in range(5):
        a = i * 1.3 + 0.4
        for j in range(5):
            s.leaf((math.cos(a) * 0.55, math.sin(a) * 0.32, 0.35), j * 1.257 + a, 0.13, 0.13, hexc('#ff8fc4'), 'petal', tip=hexc('#ffd0e8'), veins=0.2)
        s.ball((math.cos(a) * 0.55, math.sin(a) * 0.32, 0.37), 0.035, hexc('#fff0a0'), n=5)
    s.shoot('sea_a', 384, 256, half=(1, 0.667), sun=0.8, light=0.9)


PALM, DRY, ROCK = Tex('palm_tree_bark', 1.0), Tex('rough_wood', 1.0), Tex('rock_boulder_dry', 1.5)
SAND, CLIFF, IRON, WEAVE = Tex('coast_sand_01', 0.9), Tex('rock_face_03', 3.0), Tex('rust_coarse_01', 0.7), Tex('thatch_roof_angled', 0.5)
TAN = hexc('#b39a76')
wet = (Tex('Moss002', 0.8), hexc('#5f8f3f'))


def palm_top(top, axis, seed, n, L, old=6):
    """the crown of a palm: young fronds stand up in the middle, older ones arch over, the oldest hang down brown and dry"""
    r = np.random.RandomState(seed)
    P, F, N, U, C, PV, RK, BT = [], [], [], [], [], [], [], []
    k = 0
    lean = (unit(V(*axis)) - V(0, 1, 0)) * 0.5
    for i in range(n + old):
        dry = i >= n
        t = min(i / max(n - 1, 1), 1)  # 0 youngest, 1 oldest green one
        a = i * 2.39996 + r.uniform(-0.16, 0.16)
        d0 = V(math.cos(a), 0, math.sin(a))
        ang = r.uniform(-1.25, -0.95) if dry else math.radians(78 - 92 * t**0.85) + r.uniform(-0.07, 0.07)
        l = L * (r.uniform(0.66, 0.92) if dry else (0.80 + 0.26 * math.sin(math.pi * min(1, t * 0.9 + 0.12))) * r.uniform(0.93, 1.06))
        sag, segs = (0.5, 4) if dry else (1.15 + 0.45 * t, 6)
        p = top + d0 * 0.07 + V(0, -0.16 if dry else -0.10 * t, 0)
        path = [p]
        for q in range(segs):
            u = (q + 0.5) / segs
            ang = max(ang - sag / segs * (0.45 + 1.25 * u), -1.45)
            p = p + (d0 * math.cos(ang) + V(0, math.sin(ang), 0) + lean * (1 - u)) * (l / segs)
            path.append(p)
        path = np.array(path)
        T = unit(np.gradient(path, axis=0))
        s = np.linspace(0, 1, segs + 1)
        x0, y0, x1, y1 = UV['wing_old'] if dry else UV['wing1' if r.rand() < 0.6 else 'wing2']
        twist, w = r.uniform(-0.25, 0.25), l * 0.27 * (0.55 if dry else 1.0)
        rank = 0.25 + 0.5 * r.rand() if dry else 0.06 if i % 3 == 0 else 0.30 + 0.55 * r.rand()
        across = unit(np.cross(V(0, 1, 0), d0))  # does not turn over when a frond hangs straight down
        for side in (-1, 1):
            sd = across * side
            up = unit(np.cross(T, sd) * side)
            up = up * np.sign(up @ V(0, 1, 0) + (up @ d0) * 0.8 + 1e-6)[:, None]
            dip = 0.30 + 0.55 * s + (0.35 if dry else 0.0) + twist * side  # the leaflets hang down on both sides of the rib
            out = sd * np.cos(dip)[:, None] - up * np.sin(dip)[:, None]
            wide = w * np.interp(s, [0, 0.12, 1.0], [0.55, 1.0, 1.0])[:, None]
            Q = np.stack([path - out * wide * 0.085, path + out * wide], 1).reshape(-1, 3)
            ball = unit(Q - (top + V(0, -0.35, 0)))
            N.append(unit(np.repeat(unit(up * 0.88 + sd * 0.45), 2, 0) * 0.62 + ball * 0.42 + V(0, 0.18, 0)))
            P.append(Q)
            U.append(np.stack([np.tile([x0, x1], segs + 1), np.repeat(y1 + (y0 - y1) * s, 2)], 1))
            F += [f for q in range(segs) for f in ((k + q * 2, k + q * 2 + 1, k + q * 2 + 3), (k + q * 2, k + q * 2 + 3, k + q * 2 + 2))]
            k += len(Q)
            m = np.repeat(s, 2)
            shade = (0.60 if dry else 1.0 - 0.46 * t) * (0.30 + 0.70 * sstep(0.02, 0.42, m)) * np.tile([0.92, 1.0], segs + 1)
            tint = 0.6 if dry else np.clip(0.30 + 0.35 * (1 - t) + r.uniform(-0.12, 0.12), 0, 1)
            C.append(np.stack([0.42 + 0.58 * m**1.3, shade, np.full(len(Q), tint)], 1))
            PV.append(np.broadcast_to(path[0], Q.shape))
            RK.append(np.full(len(Q), rank))
            BT.append(np.full(len(Q), 0.02 + 0.96 * ((i * 0.618) % 1)))
    C = np.concatenate(C).astype(np.float32)
    e = Part(np.concatenate(P), F, np.concatenate(N), uv=np.concatenate(U).astype(np.float32), mat='flora', shade=np.clip(C[:, 1], 0.1, 1))
    e.sway, e.tint, e.still = C[:, 0], C[:, 2], True
    e.piv, e.rank, e.beat = [np.concatenate(q).astype(np.float32) for q in (PV, RK, BT)]
    return e


def palm(name, seed, stems, note=''):
    """stems: for each trunk its points (x, y, z, radius), how many fronds and how long they are"""
    out = []
    along = lambda p: p[..., 1] * 4.6 + 0.5 * noise(p, 1.7)

    def scars(x, c, n):  # stepped rings, like a real palm: each one is the scar of an old frond, dark in the groove and pale on the lip
        c = mix(c * (0.42 + 0.72 * sstep(0.0, 0.30, along(x.Q) % 1))[:, None], hexc('#8f9a72'), 0.22 * sstep(0.55, 0.8, fbm(x.Q, 2.0, 2)))
        return c * (0.72 + 0.34 * sstep(0.0, 0.5, x.Q[:, 1]))[:, None], n

    for j, (pts, n, L) in enumerate(stems):
        line = curve(pts, 9)
        f = chain_sdf([line], 0.02)
        t = tube([q[:3] for q in line], [q[3] for q in line], 9, mat='flora', dens=1.1).set(tc=None)
        t.detail = lambda p, f=f: f(p) - 0.022 * (1 - (along(p) % 1)) ** 2 + 0.010 * noise(p, 14)
        t.paint = bark([line], PALM, hexc('#a58f72'), None, con=1.1, sat=0.2, extra=scars)
        H = line[-1][1]
        t.wind(lambda P: (np.clip(P[:, 1], 0, 9) / H) ** 2 * 0.42)
        top, ax = V(*line[-1][:3]), unit(V(*line[-1][:3]) - V(*line[-3][:3]))
        occlusion([t])
        t.shade = np.clip(t.shade * (0.42 + 0.58 * sstep(0.25, 1.25, H - t.P[:, 1])), 0.12, 1).astype(np.float32)
        hs = [cone(top - ax * 0.22, top + ax * 0.16, line[-1][3] * 1.05, line[-1][3] * 0.95)]  # the heart: brown fibres and the thick green feet of the fronds
        r = np.random.RandomState(seed + j)
        for i in range(8):
            a, e = i * 2.39996, 0.95 - 0.13 * i
            d = V(math.cos(a), 0, math.sin(a))
            q = top + ax * (0.10 - 0.035 * i)
            hs.append(cone(q + d * 0.05, q + (d * math.cos(e) + V(0, math.sin(e), 0)) * 0.34, 0.055, 0.024))
        hf = union(hs, 0.03)
        heart = mesh_sdf(hf, top - 0.62, top + 0.62, 150, 60, lambda p, hf=hf: hf(p) + 0.012 * noise(p * V(1, 0.3, 1), 30))
        heart.paint = plain(hexc('#8b9a4a'), vary=0.5, scale=9, extra=lambda x, c, n, top=top: (mix(c, hexc('#7a5634'), sstep(0.24, 0.12, ln(x.P - top)) * 0.9), n))
        heart.set(mat='flora', sway=0.42, dens=0.7, shade=np.full(len(heart.P), 0.62, np.float32))
        nuts = []
        for i in range(6):
            a, green = i * 1.15 + 0.4, i % 3 != 0
            q = ico(1, 0.105 + 0.02 * r.rand())
            q.tc, q.mat, q.dens, q.seed = None, 'flora', 0.8, i
            q.P = q.P * V(1, 1.18, 1)
            q.L = q.P.copy()
            q.paint = plain(hexc('#9aa83c') if green else hexc('#8a5a32'), vary=0.5, scale=8, tex=DRY, bump=0.5 if green else 1.0)
            q.move(*(top + V(math.cos(a) * 0.21, -0.26 - 0.08 * (i % 2), math.sin(a) * 0.21)))
            nuts.append(q.set(sway=0.42, shade=np.clip(0.62 + 0.3 * q.N[:, 1], 0.3, 0.9).astype(np.float32)))
        out += [t, heart, *nuts, palm_top(top + ax * 0.06, ax, seed + j * 7, n, L)]
    return Piece(name, out, note=note)


def palms():
    foot = lambda x, z, r: [(x, -0.1, z, r * 1.75), (x, 0.16, z, r * 1.22)]
    return [
        palm('palm1', 5, [([*foot(0, 0, 0.17), (0.10, 1.0, 0.02, 0.165), (0.45, 2.3, 0.05, 0.145), (0.98, 3.45, 0.05, 0.125), (1.30, 4.00, 0.04, 0.115)], 20, 1.85)], note='tall, bends to +x'),
        palm('palm2', 13, [([*foot(0, 0, 0.18), (-0.16, 0.8, 0.05, 0.17), (-0.55, 1.75, 0.12, 0.15), (-0.72, 2.75, 0.14, 0.13), (-0.70, 3.25, 0.14, 0.12)], 19, 1.75)], note='short, with a swing in its trunk'),
        palm('palm3', 21, [([*foot(-0.10, 0, 0.16), (-0.30, 1.0, 0.0, 0.150), (-0.62, 2.4, 0.0, 0.130), (-0.80, 3.70, 0.0, 0.108)], 17, 1.7), ([*foot(0.14, 0.10, 0.14), (0.34, 0.7, 0.16, 0.135), (0.64, 1.5, 0.24, 0.118), (0.84, 2.25, 0.26, 0.105)], 14, 1.35)], note='two of them from one foot'),
    ]


def plants():
    g = []
    for i, (a, k) in enumerate(((0.1, 0.40), (1.15, 0.36), (2.2, 0.38))):
        u, l = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a)) * 0.05
        g.append(
            card(UV['beach'], V(0, k * 0.93, 0) + l, u * k * 0.95, V(0, k, 0) + l, n=unit(V(0, 1, 0) + l * 4))
            .set(tint=0.3 + 0.2 * i, shade=np.array([0.45, 0.45, 1, 1], np.float32))
            .wind(lambda P: np.clip(P[:, 1] / 0.75, 0, 1) ** 1.5)
        )
    creep = [
        card(UV['sea_a'], (0, 0.09, 0), V(0.52, 0, 0), V(0, 0.05, -0.36), n=V(0, 1, 0.15)).set(sway=0.15, shade=np.full(4, 0.95, np.float32)),
        card(UV['sea_a'], (0.16, 0.16, 0.05), V(0.2, 0.04, 0.28), V(-0.22, 0.03, 0.18), n=V(0, 1, 0.15)).set(sway=0.25, tint=0.8, shade=np.full(4, 1.0, np.float32)),
    ]
    weed = []
    for i in range(3):
        a = i * 1.05
        k = 0.5
        weed.append(
            card(UV['weed'], V(0, k * 0.95, 0), V(math.cos(a), 0, math.sin(a)) * k * 0.5, V(0, k, 0), n=unit(V(0, 1, 0.5)))
            .set(tint=0.3 * i, shade=np.array([0.5, 0.5, 1, 1], np.float32))
            .wind(lambda P: np.clip(P[:, 1], 0, 1))
        )
    return [Piece('beachgrass', g), Piece('creeper', creep, note='flat beach plant with pink flowers'), Piece('seaweed', weed)]


def driftwood():
    c = [
        [(-1.0, 0.10, 0.12, 0.05), (-0.62, 0.16, 0.0, 0.12), (-0.1, 0.15, -0.05, 0.15), (0.45, 0.20, 0.02, 0.13), (0.85, 0.34, 0.08, 0.075), (1.08, 0.48, 0.05, 0.035)],
        [(0.2, 0.18, 0.0, 0.10), (0.42, 0.42, -0.16, 0.065), (0.50, 0.66, -0.20, 0.03)],
        [(-0.35, 0.16, 0.0, 0.10), (-0.55, 0.32, 0.2, 0.06), (-0.62, 0.36, 0.42, 0.028)],
    ]
    f = chain_sdf(c, 0.06)
    p = mesh_sdf(f, (-1.2, -0.1, -0.5), (1.3, 0.85, 0.65), 460, 100, lambda p: f(p) + 0.035 * np.abs(noise(p * V(1, 3, 3), 5) - 0.5))
    p.paint = bark(c, DRY, hexc('#cdbfa8'), None, con=1.25, sat=0.2)
    return Piece('driftwood', [p], far=0.4)


def scallop(col, tip):
    def fn(u, v):
        a = (u - 0.5) * 2.5
        r = v * (1 + 0.07 * np.cos(a * 2)) * 0.17
        z = 0.055 * np.sin(np.pi * np.clip(v, 0, 1) ** 0.8) * np.cos(a * 0.5) + 0.006 * np.sin(u * 2 * np.pi * 8) * v
        return np.sin(a) * r, z + 0.004, r * np.cos(a) - 0.08

    p = surf(lambda u, v: fn(1 - u, v), 16, 4, dens=1.6)
    p.paint = lambda x: dict(col=mix(col, tip, sstep(0.2, 0.9, 0.5 + 0.5 * np.sin(x.tc[:, 1] * 160))) * (0.8 + 0.35 * np.cos(x.tc[:, 0] / x.part.tc[:, 0].max() * 2 * np.pi * 8))[:, None], nrm=x.N)
    return p


def shells():
    a = scallop(hexc('#ff9f86'), hexc('#ffe6d2')).move(-0.16, 0.01, 0.06, R=rot(0.15, 0.4, 0.1), k=1.1)
    b = scallop(hexc('#f7d9b0'), hexc('#fff6e6')).move(0.17, 0.0, 0.14, R=rot(0.1, -0.9, -0.1), k=0.8)

    def spiral(u, v):  # a sea snail: a tube that winds up to a point
        t = u * 3.2 * 2 * np.pi
        k = np.exp(-0.17 * t)
        q = v * 2 * np.pi
        R_, r = 0.105 * k, 0.082 * k
        y = 0.20 * (1 - k) + 0.01
        return (R_ + r * np.cos(q)) * np.cos(t), y + r * np.sin(q) * 1.15, (R_ + r * np.cos(q)) * np.sin(t)

    c = surf(lambda u, v: spiral(u, 1 - v), 26, 7, dens=1.3)
    c.paint = lambda x: dict(col=mix(hexc('#e9b98a'), hexc('#fff1dc'), sstep(0.3, 0.7, 0.5 + 0.5 * np.sin(x.tc[:, 0] * 90 + noise(x.P, 20) * 3))), nrm=x.N)
    c.move(0.03, 0.085, -0.14, R=rot(1.2, 0.5, 0.0))
    return Piece('shells', [a, b, c])


def starfish():
    fs = [cone((0, 0.035, 0), (math.sin(i * 1.2566) * 0.26, 0.018, math.cos(i * 1.2566) * 0.26), 0.075, 0.028) for i in range(5)]
    f0 = union(fs, 0.035)
    f = lambda p: np.maximum(f0(p * V(1, 1.0, 1)), -p[..., 1] - 0.005)
    p = mesh_sdf(f, (-0.33, -0.05, -0.33), (0.33, 0.15, 0.33), 190, 70, lambda p: f(p) - 0.006 * sstep(0.35, 0.2, cells(p * V(1, 0.3, 1), 26)[0]))

    def paint_(x):
        d = cells(x.Q * V(1, 0.3, 1), 26)[0]
        return dict(col=mix(hexc('#f0742e') * (0.8 + 0.4 * noise(x.Q, 12))[:, None], hexc('#ffd9a0'), sstep(0.32, 0.2, d) * 0.85), nrm=x.DN)

    p.paint, p.dens = paint_, 1.5
    return Piece('starfish', [p.move(0, 0, 0, R=rot(0, 0.3, 0))])


def polyp(c1, c2, s=30, amp=0.012):
    """living coral skin: tiny pale cups on a strong colour, paler at the tips"""

    def paint_(x):
        d, _, _ = cells(x.L, s)
        c = np.asarray(c1) * (0.72 + 0.5 * fbm(x.L, 3, 3))[:, None]
        c = mix(c, c2, np.clip(sstep(0.42, 0.2, d) * 0.7 + sstep(0.35, 1.0, x.L[:, 1]) * 0.55, 0, 1))
        return dict(col=c, nrm=x.DN)

    return paint_


def corals():
    r = np.random.RandomState(3)
    ch = []
    for i in range(7):  # stag horn
        a = i / 7 * 6.283 + r.uniform(-0.3, 0.3)
        d = V(math.cos(a), 0, math.sin(a))
        k = r.uniform(0.85, 1.2) * (1 if i else 1.2)
        b = d * 0.16 * k + V(0, 0.30 * k, 0)
        t = d * 0.30 * k + V(0, 0.62 * k, 0)
        ch.append([(0, 0, 0, 0.13), (*b, 0.075), (*t, 0.055)])
        for s in (-1, 1):
            e = V(-d[2], 0, d[0]) * s
            ch.append([(*b, 0.065), (*(b + e * 0.15 + V(0, 0.18, 0) + d * 0.05), 0.045)])
    f = chain_sdf(ch, 0.05)
    a = mesh_sdf(f, (-0.6, -0.08, -0.6), (0.6, 0.95, 0.6), 760, 90, lambda p: f(p) - 0.012 * sstep(0.42, 0.2, cells(p, 26)[0]))
    a.paint = polyp(hexc('#ff5f8a'), hexc('#ffd3df'), 26)
    dome = union([ell((0, 0.12, 0), (0.44, 0.34, 0.40)), ell((0.30, 0.08, 0.16), (0.26, 0.24, 0.26))], 0.08)
    fold = lambda p: np.abs(np.sin((noise(p, 5.5) + 0.35 * noise(p, 11)) * 15))
    b = mesh_sdf(dome, (-0.6, -0.05, -0.6), (0.7, 0.6, 0.6), 260, 70, lambda p: dome(p) - 0.022 * fold(p))
    b.paint = lambda x: dict(col=mix(hexc('#3f9a7a'), hexc('#d8f08a'), fold(x.Q) ** 0.8) * (0.8 + 0.35 * noise(x.Q, 4))[:, None], nrm=x.DN)
    b.F = b.F[(b.P[b.F][:, :, 1] > -0.02).any(1)]
    fan = []
    for i, (an, k, z) in enumerate(((0.15, 0.50, 0.0), (0.95, 0.40, 0.08), (-0.7, 0.36, 0.05))):
        fan.append(
            card(UV['fan'], (0.05 * i, k * 0.98, z), V(math.cos(an), 0, math.sin(an)) * k, V(0, k, 0.05), n=unit(V(0, 0.55, 1)))
            .set(tint=0.3 + 0.2 * i, shade=np.array([0.6, 0.6, 1, 1], np.float32))
            .wind(lambda P: np.clip(P[:, 1], 0, 1) * 0.6)
        )
    tubes = []
    for i, (x, z, h, rr) in enumerate(((0, 0, 0.72, 0.12), (0.22, 0.08, 0.50, 0.105), (-0.20, 0.06, 0.56, 0.10), (0.06, 0.22, 0.36, 0.095), (0.03, -0.2, 0.44, 0.09))):
        lean = rot(z * 0.8, 0, -x * 0.9)
        t = lathe([(rr * 0.75, -0.05), (rr * 0.95, h * 0.4), (rr * 1.18, h * 0.93), (rr * 1.08, h), (rr * 0.72, h * 0.97), (rr * 0.55, h * 0.6), (0.0, h * 0.55)], 10, dens=0.9)
        t.seed = i
        t.paint = lambda x: dict(
            col=mix(
                mix(hexc('#f0701a'), hexc('#ffc24a'), sstep(0.1, 0.85, x.L[:, 1])) * (0.8 + 0.35 * np.sin(x.tc[:, 0] * 75) ** 2)[:, None],
                hexc('#7a3216'),
                sstep(0.62, 0.42, ln(x.L[:, [0, 2]]) / 0.11) * sstep(0.25, 0.3, x.L[:, 1]),
            ),
            nrm=x.N,
        )
        tubes.append(t.move(x, 0, z, R=lean))
    return [
        Piece('coral1', [a], far=0.35, note='stag horn, pink'),
        Piece('coral2', [b], far=0.4, note='brain coral'),
        Piece('coral3', fan, note='sea fan, purple'),
        Piece('coral4', tubes, far=0.4, note='tube sponge, orange'),
    ]


def sea_rocks():
    def shore(x, c, n):  # dark and wet at the feet, pale crust above it
        h = x.P[:, 1] + (noise(x.P, 4) - 0.5) * 0.12
        d = cells(x.P, 17)[0]
        c = c * (1 - 0.45 * sstep(0.22, 0.08, h))[:, None]
        k = sstep(0.24, 0.14, d) * sstep(0.10, 0.18, h) * sstep(0.42, 0.28, h) * sstep(0.5, 0.62, noise(x.P, 2.3))
        return mix(c, hexc('#f1e6d2'), k * 0.8), n

    p = stone(ROCK, TAN, wet, 0.62, bump=1.2, con=1.2, sat=0.35, top=(0.8, 1.3), low=1.0, extra=shore)
    a, b, c = rock(5, 420, p, (0.60, 0.46, 0.52)), rock(16, 380, p, (0.46, 0.70, 0.42), lumps=3), rock(31, 280, p, (0.66, 0.24, 0.50), lumps=5)
    s1, s2 = rock(7, 130, p, (0.26, 0.19, 0.22)).move(0.50, 0, 0.30), rock(10, 110, p, (0.18, 0.13, 0.17)).move(-0.42, 0, 0.32)
    return [Piece('searock1', [a], far=0.35), Piece('searock2', [b], far=0.35), Piece('searock3', [c, s1, s2], far=0.35)]


def barrel():
    pr = [(0.30, 0.0), (0.315, 0.02), (0.355, 0.20), (0.385, 0.42), (0.355, 0.64), (0.315, 0.82), (0.30, 0.84), (0.265, 0.84), (0.262, 0.80), (0.0, 0.80)]
    stave = 2 * math.pi * 0.385 * 0.7 / 14

    def paint_(x):
        c, n = tri3(x, DRY, 1.1, grain=1, sharp=4)
        c = grade(c, DRY.mean, hexc('#a5673a'), 0.3, 1.45)
        side = x.LN[:, 1] < 0.7
        a = np.arctan2(x.L[:, 0], x.L[:, 2]) / 6.2832 * 14
        gap = np.where(side, np.abs(a - np.round(a)), np.abs(x.L[:, 0] * 9 - np.round(x.L[:, 0] * 9)))
        who = np.where(side, np.floor(a + 0.5), np.floor(x.L[:, 0] * 9) + 40)
        c = c * (0.8 + 0.4 * noise(np.stack([who * 1.7, who * 0 + 0.5, who * 0.3], 1)))[:, None] * (1 - 0.75 * sstep(0.055, 0.02, gap))[:, None]
        y = x.L[:, 1]
        hoop = np.max([sstep(0.040, 0.034, np.abs(y - q)) for q in (0.07, 0.26, 0.58, 0.77)], 0) * side
        m = grade(tri3(x, IRON)[0], IRON.mean, hexc('#6b6560'), 0.5, 0.9)
        return dict(col=mix(c, m, hoop), nrm=n)

    p = lathe(pr, 18, sharp=(1, 6, 7, 8), paint=paint_, dens=1.1)
    hoops = [
        lathe(
            [(r0, y - 0.036), (r0 + 0.018, y - 0.034), (r0 + 0.018, y + 0.034), (r0, y + 0.036)],
            18,
            sharp=(1, 2),
            dens=1.0,
            paint=lambda x: dict(col=grade(tri3(x, IRON)[0], IRON.mean, hexc('#77716b'), 0.5, 0.9), nrm=tri3(x, IRON, 0.6)[1]),
        )
        for y, r0 in ((0.07, 0.325), (0.26, 0.362), (0.58, 0.362), (0.77, 0.325))
    ]
    return Piece('barrel', [p, *hoops], far=0.4)


def crab_trap():
    paint_ = wood(DRY, hexc('#b58a58'), grain=0, con=1.2, end=hexc('#dcb887'))
    out = []
    n = 8
    for i in range(n):  # slats over a round top
        a = math.pi * i / (n - 1)
        out.append(rbox(1.0, 0.03, 0.075, 0.012, paint=paint_).set(seed=i + 1.0).move(0, 0.12 + math.sin(a) * 0.36, math.cos(a) * 0.33, R=rot(math.pi / 2 - a, 0, 0)))
    for x in (-0.42, 0, 0.42):
        path = [(x, 0.05, 0.31), *[(x, 0.12 + math.sin(a) * 0.335, math.cos(a) * 0.305) for a in np.linspace(0, math.pi, 7)], (x, 0.05, -0.31)]
        out.append(tube(path, 0.024, 5, paint=wood(DRY, hexc('#8a6236'), grain=0)).set(tc=None))
    for z in (-0.28, 0.28):
        out.append(rbox(1.0, 0.06, 0.07, 0.015, paint=paint_).set(seed=z + 12.0).move(0, 0.03, z))
    rope = tube([(math.cos(t) * (0.16 + 0.004 * t), 0.045 + 0.018 * t / 6.28, math.sin(t) * (0.16 + 0.004 * t)) for t in np.linspace(0, 15.5, 26)], 0.024, 5, dens=0.8)
    rope.paint = lambda x: dict(col=hexc('#dcc08a') * (0.62 + 0.5 * np.abs(np.sin((x.tc[:, 0] * 1.0 + x.tc[:, 1]) * 80)))[:, None], nrm=x.N)
    return Piece('crabtrap', out + [rope.move(0.30, 0, 0.62)], far=0.5)


def umbrella():
    n = 24

    def prof(u, v):
        a, v = -u * 2 * np.pi, np.maximum(v, 0)
        r = 1.42 * v * (1 - 0.035 * (1 - np.cos(a * 8)) * v)
        y = 0.62 * (1 - v**1.8) - 0.05 * v**6 - 0.03 * (1 - np.cos(a * 8)) * v
        return np.sin(a) * r, y, np.cos(a) * r

    def cloth(x):
        a = (np.arctan2(x.L[:, 0], x.L[:, 2]) / 6.2832 * 8) % 1
        k = sstep(0.485, 0.515, a) * sstep(1.0, 0.985, a) + sstep(0.015, 0.0, a)
        c = mix(hexc('#ff4b3e'), hexc('#fff4e2'), k) * (0.92 + 0.12 * noise(x.L, 30))[:, None]
        seam = np.minimum(np.abs(a - 0.5), np.minimum(a, 1 - a))
        return dict(col=c * (1 - 0.25 * sstep(0.02, 0.0, seam))[:, None], nrm=x.N)

    top = surf(prof, n, 4, paint=cloth, dens=0.9).set(tc=None)
    under = flip(top).set(dens=0.6)
    under.P = under.P - V(0, 0.012, 0)
    pole = tube([(0, -0.15, 0), (0, 2.55, 0)], 0.045, 8, paint=wood(DRY, hexc('#e2c08e'), grain=1), dens=0.8).set(tc=None)
    knob = ico(1, 0.075)
    knob.tc, knob.paint, knob.dens = None, plain(hexc('#ffd23f')), 0.6
    R = rot(0.16, 0.0, -0.16)
    q = [top.move(0, 1.9, 0), under.move(0, 1.9, 0), pole, knob.move(0, 2.55, 0)]
    for p in q:
        p.move(0, 0, 0, R=R)
    return Piece('umbrella', q, far=0.5)


def torch():
    bamboo = lambda x: dict(col=mix(hexc('#c9a24e'), hexc('#8a6a2c'), sstep(0.05, 0.0, np.abs((x.P[:, 1] * 2.6) % 1 - 0.5))) * (0.8 + 0.4 * noise(x.P * V(9, 1, 9), 4))[:, None], nrm=x.N)
    pole = tube([(0, -0.1, 0), (0, 0.6, 0), (0.0, 1.35, 0)], (0.062, 0.055, 0.052), 8, paint=bamboo)
    cup = lathe([(0.055, 1.22), (0.10, 1.34), (0.175, 1.62), (0.185, 1.66), (0.15, 1.66), (0.13, 1.58), (0.0, 1.57)], 10, sharp=(3, 4), dens=1.2)

    def weave(x):
        a, y = np.arctan2(x.L[:, 0], x.L[:, 2]) * 10 / 3.1416, x.L[:, 1] * 30
        k = 0.5 + 0.5 * np.sin(a * 3.1416 + np.floor(y) * 3.1416)
        c = hexc('#c08a48') * (0.55 + 0.6 * k * (0.6 + 0.4 * np.sin((y % 1) * 3.1416)))[:, None]
        return dict(col=mix(c, hexc('#3a2618'), (ln(x.L[:, [0, 2]]) < 0.145) * (x.L[:, 1] > 1.5)), nrm=x.N)

    cup.paint = weave
    band = lathe([(0.088, 1.27), (0.115, 1.29), (0.115, 1.33), (0.098, 1.345)], 10, paint=plain(hexc('#e23f3a')), dens=0.6)

    def fire(x):
        t = np.clip((x.L[:, 1] - 1.6) / 0.52, 0, 1) + (noise(x.L, 9) - 0.5) * 0.25
        c = mix(mix(hexc('#fff1a8'), hexc('#ffb02e'), sstep(0.05, 0.45, t)), hexc('#ff5a1a'), sstep(0.45, 1.0, t))
        return dict(col=c, nrm=x.N, emi=c)

    f1 = lathe([(0.0, 1.56), (0.11, 1.62), (0.125, 1.70), (0.085, 1.88), (0.03, 2.05), (0.0, 2.13)], 9, paint=fire, wob=lambda a: 1 + 0.18 * math.sin(a * 3))
    f2 = lathe([(0.0, 1.58), (0.06, 1.62), (0.07, 1.70), (0.03, 1.86), (0.0, 1.95)], 7, paint=fire).move(0.075, 0, 0.05)
    for f in (f1, f2):
        f.sway = np.clip((f.P[:, 1] - 1.6) / 0.5, 0, 1).astype(np.float32)
        f.shade = np.ones(len(f.P), np.float32)
    return Piece('torch', [pole, cup, band, f1, f2], far=0.5, note='the flame glows')


def backdrop():
    p = stone(
        CLIFF,
        hexc('#d0b186'),
        (Tex('Moss002', 1.8), hexc('#7fb544')),
        0.95,
        bump=1.3,
        con=1.15,
        sat=0.3,
        top=(0.45, 0.8),
        low=0.0,
        extra=lambda x, c, n: (c * (1 - 0.4 * sstep(0.55, 0.1, x.P[:, 1] + 0.3 * noise(x.P, 1.5)))[:, None], n),
    )
    return big_rock(21, 5.0, 6.0, p, tris=1200, n=5, depth=1.3, feet=6, name='seastack', note='backdrop, a tall rock in the sea')


def main():
    make_cards()
    pieces = [
        *palms(),
        *plants(),
        driftwood(),
        shells(),
        starfish(),
        *corals(),
        *sea_rocks(),
        barrel(),
        crab_trap(),
        umbrella(),
        torch(),
        backdrop(),
    ]
    build('w2', pieces, CELLS, W, H, REGION, FULL2, glow=512)


if __name__ == '__main__':
    main()
