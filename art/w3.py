# w3.py: World 3, Glow Grove. A soft purple night with mushrooms as big as houses.
from tree import *
import cards as K

W, H = 2048, 1536
CELLS = dict(
    teal1=(0, 0, 384, 512),
    plum1=(384, 0, 384, 512),
    lilyp=(768, 0, 128, 192),
    lilyq=(896, 0, 128, 192),
    gleaf2=(768, 192, 192, 256),
    moss=(1024, 0, 384, 512),
    gfern=(1408, 0, 256, 512),
    gtuft=(0, 512, 512, 512),
    gleaf=(1664, 256, 256, 256),
    teal2=(512, 512, 384, 512),
)
REGION = (1024, 512, 1024, 1024)
UV = cell_uv(CELLS, W, H)


def make_cards():
    tw, half = hexc('#4a3b52'), dict(half=(0.75, 1), sun=1.2, light=0.8)
    K.bough(31, ['laurel', 'lemon'], hexc('#1c7a70'), hexc('#5fdcb4'), tw, L=0.34, sides=7).shoot('teal1', 384, 512, **half)
    K.bough(33, ['laurel', 'sage'], hexc('#1f7a78'), hexc('#4fccb0'), tw, L=0.31, sides=7).shoot('teal2', 384, 512, **half)
    K.bough(32, ['nettle', 'heart'], hexc('#553a9c'), hexc('#c09af4'), tw, L=0.32, sides=6).shoot('plum1', 384, 512, **half)
    for n, c, t, q in (('lilyp', '#6a58f0', '#9ff4ff', 5), ('lilyq', '#3fa8f0', '#d8fff8', 6)):  # petals of the glowing lily
        s = K.Shot(q)
        s.leaf((0, -0.97, 0), math.pi / 2, 1.92, 1.02, hexc(c), 'petal', curl=0.05, fold=0.1, tip=hexc(t), veins=0.8, res=(21, 11))
        s.shoot(n, 128, 192, half=(0.667, 1), light=1.0)
    s = K.Shot(7)
    s.scan('lemon', (0, -0.97, 0), math.pi / 2, 1.93, hexc('#23857c'), curl=0.02, fold=0.25, tip=hexc('#7ff0cc'), wide=1.18, pick=2)
    s.shoot('gleaf2', 192, 256, half=(0.75, 1), sun=0.8, light=0.9)
    s = K.Shot(3)  # beard moss: soft strands that hang down
    for i in range(46):
        x = s.r.uniform(-0.62, 0.62)
        h = s.r.uniform(0.8, 1.9) * (1 - 0.35 * abs(x))
        ph = s.r.uniform(0, 6)
        for j in range(9):
            t = j / 9
            s.leaf(
                (x + 0.05 * math.sin(t * 7 + ph), 0.97 - h * t, s.r.uniform(-0.1, 0.1)),
                -math.pi / 2 + 0.35 * math.cos(t * 7 + ph) + s.r.uniform(-0.25, 0.25),
                h / 6,
                0.075 * (1 - 0.4 * t),
                K.shade_of(s.r, hexc('#3f9a78')),
                'long',
                curl=0.05,
                fold=0.2,
                tip=K.shade_of(s.r, hexc('#9fe8b0')),
                veins=0.3,
                res=(6, 5),
            )
    s.shoot('moss', 384, 512, half=(0.75, 1), light=1.0)
    s = K.Shot(34)
    s.scan('fern', (0, -0.98, 0), math.pi / 2, 1.95, hexc('#1f9490') * 1.25, curl=0.0, fold=0.10, tip=hexc('#8ffae0'), wide=1.45, pick=1, res=(9, 5))
    s.shoot('gfern', 256, 512, half=(0.5, 1), sun=0.6, light=0.95)
    s = K.Shot(36)
    for i in range(44):
        t = s.r.uniform(-1, 1)
        s.leaf(
            (t * 0.42, -1.0, s.r.uniform(-0.2, 0.2)),
            math.pi / 2 - t * 0.8 + s.r.uniform(-0.12, 0.12),
            s.r.uniform(1.0, 1.9) * (1 - 0.3 * abs(t)),
            0.14,
            K.shade_of(s.r, hexc('#1f7f78')),
            'blade',
            curl=0.05,
            fold=0.4,
            tip=K.shade_of(s.r, hexc('#74f0c8')),
            veins=0.6,
        )
    s.shoot('gtuft', 512, 512, sun=0.8, light=0.9)
    s = K.Shot(37)
    for j in range(5):
        s.leaf((0, -0.2, 0.05 * j), math.pi / 2 + (j - 2) * 0.62, 1.05 - 0.12 * abs(j - 2), 0.5, K.shade_of(s.r, hexc('#2a8f86')), 'oval', curl=0.15, tip=hexc('#8ff5d0'))
    s.shoot('gleaf', 256, 256, light=1.0)


BARK, MOSS, ROCK, CLIFF = Tex('bark_willow_02', 1.3), Tex('Moss002', 1.0), Tex('rock_boulder_dry', 1.5), Tex('rock_face_03', 3.0)
IRON, WOOD = Tex('rust_coarse_01', 0.7), Tex('rough_wood', 1.0)
TEAL, PLUM = hexc('#2f9a80'), hexc('#6f5f9f')
moss = (MOSS, TEAL)


def giant(name, h, rad, bend, cap, dot, gill, seed, high=0.42, kids=(), note=''):
    """a mushroom you could live in: fat bent stem, spotted cap, glowing gills"""
    out = []

    def one(h, rad, bend, x0, z0, fat, seed, tris):
        pts = [(bend * (t**1.6), h * t, 0, fat * (1.35 - 0.75 * t**0.55 + 0.18 * t**3)) for t in np.linspace(0, 1, 6)]
        pts[0] = (0, -0.1, 0, fat * 1.35)
        ch = [pts]
        r = np.random.RandomState(seed)
        for i in range(5):
            a = i * 1.257 + r.uniform(-0.3, 0.3)
            ch.append([(math.cos(a) * fat * 0.5, 0.22, math.sin(a) * fat * 0.5, fat * 0.55), (math.cos(a) * fat * 1.7, -0.06, math.sin(a) * fat * 1.7, fat * 0.2)])
        f = chain_sdf(ch, 0.10)

        def stem(x):
            q = x.Q
            a = np.arctan2(q[:, 2], q[:, 0] - bend * np.clip(q[:, 1] / h, 0, 1) ** 1.6)
            fib_ = 0.5 + 0.5 * np.sin(a * 13 + noise(q, 2.5) * 5)
            y = np.clip(q[:, 1] / h, 0, 1)
            c = mix(hexc('#cdbfe0'), hexc('#fff2e2'), sstep(0.2, 0.9, y)) * (0.70 + 0.36 * fib_ * (0.6 + 0.4 * noise(q, 7)))[:, None]
            n = unit(x.DN + np.stack([-np.sin(a), 0 * a, np.cos(a)], 1) * (0.28 * np.cos(a * 13 + noise(q, 2.5) * 5))[:, None])
            c, n = add_moss(x, c, n, *moss, sstep(0.9, 0.0, q[:, 1] / 0.55 + (fbm(q, 2, 2) - 0.5)), 0.85)
            return dict(col=c, nrm=n, emi=np.asarray(gill) * (0.38 * sstep(0.62, 1.0, y) * (0.5 + 0.5 * fib_))[:, None])

        s = mesh_sdf(
            lambda p: np.maximum(f(p), -0.1 - p[..., 1]),
            (-fat * 2.4 - 0.1 + min(bend, 0), -0.15, -fat * 2.4 - 0.1),
            (fat * 2.4 + 0.1 + max(bend, 0), h * 1.15, fat * 2.4 + 0.1),
            tris,
            80,
            lambda p: f(p) + 0.03 * (noise(p, 6) - 0.5),
        )
        s.paint = stem
        lift = high * rad
        dome = lambda v: lift * (1 - np.clip(v, 0, 1) ** 2.3)
        wob = lambda a, v: 1 + 0.045 * np.sin(a * 3 + seed) * v + 0.03 * np.sin(a * 5 + seed * 2) * v

        def over(u, v):
            a, v = -u * 6.28318, np.maximum(v, 0)
            q = rad * v * wob(a, v)
            return np.sin(a) * q, dome(v) - 0.10 * rad * sstep(0.86, 1.0, v), np.cos(a) * q

        def below(u, v):  # from the rim back in to the stem
            a, v = u * 6.28318, np.maximum(v, 0)
            k = 1 - v * 0.86
            q = rad * k * 0.985 * wob(-a, k)
            return -np.sin(-a) * q * -1, -0.10 * rad + 0.02 + 0.16 * rad * np.sin(v * 1.5), np.cos(a) * q

        def skin(x):
            q = x.L / rad
            d, d2, who = cells(q * V(1, 0.35, 1) + seed, 3.4, seed)
            rr = ln(q[:, [0, 2]])
            c = mix(np.asarray(cap) * 1.05, np.asarray(cap) * 0.55, sstep(0.25, 1.0, rr)) * (0.72 + 0.5 * fbm(q, 4, 3))[:, None]
            size = 0.20 + 0.22 * who
            k = sstep(size + 0.05, size - 0.02, d) * sstep(0.97, 0.88, rr)
            ring_ = sstep(size + 0.12, size + 0.05, d) * (1 - k)
            streak = 0.5 + 0.5 * np.sin(np.arctan2(q[:, 0], q[:, 2]) * 46)
            c = c * (1 - 0.18 * sstep(0.75, 1.0, rr) * streak)[:, None] * (1 - 0.3 * ring_)[:, None]
            x0, n_ = x.P, tri3(x, ROCK, 0.45)[1]

            def lump(p):
                w = (p - x0) @ x.R + x.L
                g, _, wh = cells(w / rad * V(1, 0.35, 1) + seed, 3.4, seed)
                return sstep(0.20 + 0.22 * wh + 0.06, 0.20 + 0.22 * wh - 0.04, g)

            n_ = unit(n_ + (bumpy(x, lump, 0.035 * rad, 0.012 * rad) - x.N))
            e = np.asarray(dot) * (k * 0.62)[:, None] + np.asarray(cap) * (0.06 + 0.22 * sstep(0.85, 1.0, rr))[:, None]
            return dict(col=mix(c, dot, k), nrm=n_, emi=e)

        def gills(x):
            q = x.L / rad
            a, rr = np.arctan2(q[:, 0], q[:, 2]), ln(q[:, [0, 2]])
            g = 0.5 + 0.5 * np.sin(a * 58)
            c = mix(np.asarray(gill) * 0.35, np.asarray(gill), g) * (0.6 + 0.4 * sstep(1.0, 0.5, rr))[:, None]
            t = np.stack([np.cos(a), 0 * a, -np.sin(a)], 1)
            return dict(col=c, nrm=unit(x.N + t * (0.7 * np.cos(a * 58))[:, None]), emi=c * (0.55 + 0.75 * sstep(1.0, 0.35, rr))[:, None])

        top = V(pts[-1][0], pts[-1][1] - 0.02, 0)
        tilt = rot(0.06, 0, -0.16 * np.sign(bend or 1))
        n = 26 if rad > 1 else 16
        a = surf(over, n, 7 if rad > 1 else 5, paint=skin, dens=0.85).set(tc=None)
        b = surf(below, n, 3, paint=gills, dens=0.85).set(tc=None)
        if (b.N[:, 1] > 0).mean() > 0.5:
            b = flip(b).set(paint=gills)
        for p in (a, b):
            p.move(*top, R=tilt)
        return [q.move(x0, 0, z0) for q in (s, a, b)]

    out += one(h, rad, bend, 0, 0, 0.30 + h * 0.028, seed, 420)
    for i, (x, z, k, b) in enumerate(kids):
        out += one(h * k, rad * k * 1.05, b, x, z, (0.30 + h * 0.028) * k * 1.15, seed + i + 1, 200)
    for p in out:
        p.wind(lambda P: (np.clip(P[:, 1], 0, 9) / h) ** 2 * 0.12)
    return Piece(name, out, far=0.32, note=note)


def twisted(name, seed, h, blobs, cells_, note=''):
    """two or three trunks wound round each other, arms with hanging moss"""
    r = np.random.RandomState(seed)
    ch = []
    for i in range(3):
        a0 = i * 2.094
        ch.append(
            [
                (
                    math.cos(a0 + t * 4.2) * (0.21 * (1 - 0.35 * t) + 0.32 * max(0, 0.22 - t)) + 0.18 * math.sin(t * 3),
                    h * 0.72 * t - 0.08,
                    math.sin(a0 + t * 4.2) * (0.21 * (1 - 0.35 * t) + 0.32 * max(0, 0.22 - t)),
                    0.20 - 0.075 * t,
                )
                for t in np.linspace(0, 1, 9)
            ]
        )
        a = a0 + 0.4
        ch.append([(math.cos(a) * 0.28, 0.16, math.sin(a) * 0.28, 0.15), (math.cos(a) * 0.62, 0.05, math.sin(a) * 0.62, 0.10), (math.cos(a + 0.3) * 0.95, -0.06, math.sin(a + 0.3) * 0.95, 0.045)])
    top = V(0.18 * math.sin(3), h * 0.68, 0)
    for b in blobs:
        e = V(*b[:3])
        m = (top + e) / 2 + V(0, -0.12, 0) + r.uniform(-0.12, 0.12, 3)
        ch.append([(*top, 0.14), (*m, 0.10), (*e, 0.05)])
    paint_ = bark(ch, BARK, hexc('#7a6390'), moss, 0.72, con=1.2, low=0.9)
    hang = []
    for i in range(16):  # moss hangs from the rims of the clouds
        b = blobs[i % len(blobs)]
        a = i * 2.39996
        k = r.uniform(0.50, 0.80)
        q = V(b[0] + math.cos(a) * b[3] * 0.80, b[1] - b[4] * 0.42, b[2] + math.sin(a) * b[5] * 0.80)
        q = card(UV['moss'], q - V(0, k * 0.62, 0), V(math.sin(a), 0, -math.cos(a)) * k * 0.52, V(0, k, 0), n=unit(V(math.cos(a), 0.45, math.sin(a))))
        q.sway, q.shade = np.array([1, 1, 0.45, 0.45], np.float32), np.array([0.95, 0.95, 0.42, 0.42], np.float32)
        q.piv, q.still = np.broadcast_to(q.P[2:].mean(0), (4, 3)).copy(), True
        hang.append(q.set(rank=0.12 + 0.05 * i, beat=(i % len(blobs) * 0.381966) % 1))
    leaves = crown2(blobs + tufts(blobs, 5, seed), cells_, whole=len(blobs), L=0.70, seed=seed, tint=(0.2, 0.8))
    return grown(name, ch, blobs, paint_, [leaves], tris=720, light=0.30, extra=hang, note=note, k=0.06, N=100, bend=0.4)


def glow_plants():
    r = np.random.RandomState(5)
    fern = []
    for i in range(8):
        a = i * 2.39996
        k = r.uniform(0.85, 1.1) * 0.78
        d, e = V(math.cos(a), 0, math.sin(a)), (1.15 if i > 4 else 0.7)
        path = [d * (0.02 + k * t * math.cos(e * (1 - t * 0.6))) + V(0, k * (math.sin(e) * t * 1.35 - 0.95 * t * t * (1.25 - e * 0.5)) + 0.01, 0) for t in (0, 0.33, 0.68, 1.0)]
        q = strip(UV['gfern'], path, np.cross(d, V(0, 1, 0)), [0.15 * k, 0.30 * k, 0.28 * k, 0.13 * k], fold=0.3)
        q.N = unit(q.N * 0.5 + V(0, 0.8, 0))
        q.shade = np.repeat([0.45, 0.8, 1.0, 1.0], 3).astype(np.float32)
        fern.append(q.set(tint=r.uniform(0.2, 0.8)).wind(lambda P: np.clip(ln(P * V(1, 0.5, 1)) / 0.7, 0, 1) ** 1.4))
    bulbs = []
    for i in range(6):
        a = i * 2.39996 + 0.3
        h, q = r.uniform(0.35, 0.78), 0.10 + 0.05 * i
        e = V(math.cos(a) * q * 1.9, h, math.sin(a) * q * 1.9)
        s = tube(
            [(math.cos(a) * 0.05, -0.03, math.sin(a) * 0.05), e * V(0.45, 0.62, 0.45), e, e + V(math.cos(a) * 0.05, -0.02, math.sin(a) * 0.05)],
            (0.026, 0.02, 0.014, 0.012),
            4,
            paint=plain(hexc('#3f8f86')),
            dens=0.8,
        )
        k = 0.075 + 0.055 * h
        b = lathe([(0.0, -k * 1.35), (k * 0.62, -k * 1.05), (k, -k * 0.2), (k * 0.75, k * 0.6), (0.0, k * 0.95)], 8)
        b.seed = i
        c1, c2 = (hexc('#18b8e6'), hexc('#a8f8ff')) if i % 2 else (hexc('#f03fc0'), hexc('#ffc0f0'))
        b.paint = (lambda c1, c2, k: lambda x: (lambda c: dict(col=c, nrm=x.N, emi=c * 0.6))(mix(c1, c2, sstep(k * 0.6, -k * 1.2, x.L[:, 1])) * (0.8 + 0.3 * noise(x.L, 30))[:, None]))(c1, c2, k)
        b.move(*(e + V(math.cos(a) * 0.05, -k * 0.7, math.sin(a) * 0.05))).set(shade=np.ones(len(b.P), np.float32))
        bulbs += [q_.wind(lambda P: np.clip(P[:, 1] / 0.8, 0, 1) ** 1.4) for q_ in (s, b)]
    rows, lily = rosette(UV['gleaf2'], 6, 0.24, 13, high=0.4, wide=0.42), []
    for i, (x, z, h, k) in enumerate(((0, 0, 0.34, 1.0), (0.22, 0.09, 0.24, 0.8), (-0.18, 0.15, 0.20, 0.72))):
        a = math.atan2(z, x) if i else 0.6
        d = V(math.cos(a), 0, math.sin(a))
        up, top = unit(V(0, 1, 0.3) + d * 0.35), (x, h, z)
        lily.append(stalk((x * 0.4, -0.03, z * 0.4), top, (0, 0.02, 0), 0.010, plain(hexc('#3f8f86')), 0.4))
        rows += bloom(top, up, 0.165 * k, UV['lilyp'], n=6, rise=0.45, curl=0.6, wide=0.62, seed=i, high=0.4, glow=1.0)
        rows += bloom(top, up, 0.110 * k, UV['lilyq'], n=5, rise=0.95, curl=0.4, wide=0.62, seed=i + 5, high=0.4, glow=1.0)
        heart = ico(0, 0.026 * k).set(tc=None, mat='flora', paint=plain(hexc('#fff3a0'), emi=hexc('#fff0a0') * 0.9), dens=0.6).move(*(V(*top) + up * 0.03))
        lily.append(heart.set(shade=np.ones(len(heart.P), np.float32)).wind(lambda P: sway_of(P[:, 1], 0.4)))
    lily.append(sheet(rows))
    tf = []
    for i, (a, k) in enumerate(((0.2, 0.30), (1.25, 0.27), (2.3, 0.29))):
        u, l = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a)) * 0.05
        tf.append(
            card(UV['gtuft'], V(0, k * 0.93, 0) + l, u * k * 1.05, V(0, k, 0) + l, n=unit(V(0, 1, 0) + l * 4))
            .set(tint=0.3 + 0.2 * i, shade=np.array([0.45, 0.45, 1, 1], np.float32))
            .wind(lambda P: np.clip(P[:, 1] / 0.55, 0, 1) ** 1.5)
        )
    return [Piece('glowfern', fern), Piece('glowbulb', bulbs, note='hanging bells of light'), Piece('glowlily', lily), Piece('glowtuft', tf)]


def jar_parts(y=0.0):
    pr = [(0.0, 0.0), (0.13, 0.0), (0.165, 0.03), (0.17, 0.10), (0.17, 0.30), (0.14, 0.37), (0.115, 0.39), (0.115, 0.43)]

    def glass(x):
        q = x.L - V(0, y, 0)
        an = np.arctan2(q[:, 0], q[:, 2])
        d = np.full(len(q), 9.0, np.float32)
        for i in range(13):  # fireflies: warm points with a soft halo
            da = (an - i * 2.39996 + math.pi) % (2 * math.pi) - math.pi
            d = np.minimum(d, np.hypot(da * 0.17, q[:, 1] - 0.06 - 0.25 * ((i * 0.618) % 1)))
        fly, halo = sstep(0.020, 0.011, d), sstep(0.085, 0.0, d)
        c = mix(hexc('#234f5f'), hexc('#6fbf9f'), sstep(0.0, 0.3, q[:, 1]) * 0.35 + halo * 0.4)
        shine = sstep(0.93, 1.0, np.cos(np.arctan2(q[:, 0], q[:, 2]) - 0.7)) * 0.6
        c = mix(c, V(1, 1, 1), shine)
        g = hexc('#ffe97a')
        return dict(col=mix(c, g, fly), nrm=x.N, emi=g * (fly * 1.3 + halo**2 * 0.55 + 0.04)[:, None])

    j = lathe(pr, 12, sharp=(1,), paint=glass, dens=1.6)
    m = iron(IRON, hexc('#9a8a6a'), rust=0.2)
    lid = lathe([(0.125, 0.41), (0.135, 0.41), (0.135, 0.475), (0.10, 0.49), (0.0, 0.495)], 12, sharp=(1, 2), paint=m)
    ring_ = tube([(math.cos(a) * 0.13, 0.44 + math.sin(a) * 0.17, 0) for a in np.linspace(0, math.pi, 8)], 0.010, 4, paint=m, dens=0.6)
    return [q.move(0, y, 0) for q in (j, lid, ring_)]


def jars():
    w = wood(WOOD, hexc('#7f6a86'), grain=1, end=hexc('#b9a0b8'), extra=lambda x, c, n: add_moss(x, c, n, *moss, sstep(0.45, 0.0, x.P[:, 1]), 0.8))
    c = [[(0, -0.1, 0, 0.12), (0.02, 0.7, 0, 0.09), (-0.02, 1.5, 0, 0.08), (0.05, 1.95, 0, 0.075), (0.30, 2.12, 0, 0.055), (0.50, 2.02, 0, 0.04), (0.55, 1.90, 0, 0.032)]]
    f = chain_sdf(c, 0.03)
    p = mesh_sdf(f, (-0.3, -0.15, -0.3), (0.8, 2.4, 0.3), 260, 110, lambda p: f(p) + 0.02 * noise(p, 9))
    p.paint = bark(c, BARK, hexc('#7a6390'), moss, 0.8, low=0.5)
    return [
        Piece('jar', jar_parts(), note='fireflies in a jar, stands on the ground'),
        Piece('jarpost', [p, *[q.move(0.55, 1.26, 0) for q in jar_parts()]], far=0.45, note='the same jar on a crooked post'),
    ]


def roots():
    r = np.random.RandomState(8)
    ch = []
    for i, (x0, x1, h, z) in enumerate(((-1.35, 1.25, 0.78, 0.0), (-0.9, 0.7, 0.42, 0.34), (-0.5, 1.45, 0.36, -0.30), (-1.2, 0.1, 0.30, 0.5))):
        ch.append(
            [
                (
                    x0 + (x1 - x0) * t,
                    h * math.sin(math.pi * min(1, t * 1.02)) ** 0.8 - 0.10 + 0.05 * math.sin(t * 9 + i),
                    z * (1 - t * 0.5) + 0.12 * math.sin(t * 5 + i),
                    (0.17 if i == 0 else 0.10) * (1 - 0.35 * t),
                )
                for t in np.linspace(0, 1, 8)
            ]
        )
    f = chain_sdf(ch, 0.06)
    p = mesh_sdf(lambda p: np.maximum(f(p), -0.1 - p[..., 1]), (-1.7, -0.2, -0.7), (1.8, 1.1, 0.8), 640, 110, lambda p: f(p) + 0.03 * np.abs(noise(p, 6) - 0.5))
    p.F = p.F[(p.P[p.F][:, :, 1] > -0.08).any(1)]
    p.paint = bark(ch, BARK, hexc('#74608a'), moss, 0.95, low=0.5)
    return Piece('roots', [p], far=0.4)


def rocks():
    p = stone(ROCK, hexc('#6f6898'), moss, 0.85, bump=1.2, con=1.15, sat=0.2)
    a, b = rock(3, 400, p, (0.60, 0.44, 0.54)), rock(12, 360, p, (0.48, 0.58, 0.44), lumps=3)
    c, s1, s2 = rock(27, 260, p, (0.62, 0.27, 0.50), lumps=5), rock(8, 120, p, (0.24, 0.17, 0.20)).move(0.52, 0, 0.34), rock(9, 110, p, (0.19, 0.13, 0.18)).move(-0.36, 0, 0.36)
    return [Piece('groverock1', [a], far=0.35), Piece('groverock2', [b], far=0.35), Piece('groverock3', [c, s1, s2], far=0.35)]


def main():
    make_cards()
    b1 = [(-0.15, 3.92, 0.0, 0.74, 0.50, 0.72), (0.78, 3.50, -0.20, 0.62, 0.42, 0.60), (-1.12, 3.24, 0.30, 0.70, 0.44, 0.66), (1.26, 2.92, 0.30, 0.66, 0.42, 0.62), (0.10, 2.92, -1.02, 0.66, 0.42, 0.60), (0.30, 2.74, 1.02, 0.58, 0.36, 0.52)]
    b2 = [(-0.45, 3.56, 0.0, 0.70, 0.48, 0.68), (0.55, 3.18, -0.25, 0.58, 0.40, 0.56), (1.10, 2.66, 0.30, 0.64, 0.40, 0.60), (-1.20, 2.86, 0.20, 0.54, 0.36, 0.52), (-0.10, 2.50, 0.92, 0.56, 0.35, 0.52)]
    big = stone(CLIFF, hexc('#6a5f96'), (Tex('Moss002', 1.8), hexc('#2f9a80')), 1.0, bump=1.3, con=1.1, sat=0.2, top=(0.35, 0.72), low=0.4)
    pieces = [
        giant('mush1', 3.1, 1.75, 0.35, hexc('#e0457a'), hexc('#ffe2f0'), hexc('#ff9ac8'), 3, note='wide, pink'),
        giant('mush2', 2.3, 1.25, -0.25, hexc('#1f9fb0'), hexc('#d8fff4'), hexc('#6ff5e0'), 7, kids=((0.95, 0.35, 0.55, 0.15), (-0.75, 0.55, 0.38, -0.1)), note='teal family of three'),
        giant('mush3', 4.2, 1.35, 0.55, hexc('#7a4fd8'), hexc('#ffe9a8'), hexc('#c9a0ff'), 11, high=0.75, note='tall violet bell'),
        twisted('twist1', 4, 4.2, b1, [UV['teal1'], UV['teal2']]),
        twisted('twist2', 9, 3.7, b2, [UV['plum1']], note='purple leaves'),
        *glow_plants(),
        *jars(),
        roots(),
        *rocks(),
        Piece('glowcrystal1', crystals(3, 7, 1.35, 0.17, hexc('#1f2f9f'), hexc('#3fd8ff'), glow=0.5)),
        Piece('glowcrystal2', crystals(8, 6, 0.8, 0.13, hexc('#5a1a9a'), hexc('#ff62e0'), glow=0.5)),
        big_rock(33, 7.0, 4.6, big, name='grovecliff', note='backdrop'),
    ]
    glow = lambda k, lo, tint_=(1, 1, 1): lambda c, y: c * (k * sstep(1.0, 0.0, y) + lo)[..., None] * np.array(tint_, np.float32)
    build(
        'w3',
        pieces,
        CELLS,
        W,
        H,
        REGION,
        (2048, 2048),
        glow=1024,
        power=1.8,
        flora_glow=dict(gfern=glow(0.45, 0.05), lilyp=glow(0.22, 0.14), lilyq=glow(0.26, 0.18), gleaf2=glow(0.10, 0.02), gtuft=glow(0.35, 0.0), gleaf=glow(0.12, 0.05), moss=lambda c, y: c * (0.28 * sstep(0.3, 1.0, y))[..., None]),
    )


if __name__ == '__main__':
    main()
