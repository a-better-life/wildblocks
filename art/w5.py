# w5.py: World 5, Ember Forge. Black basalt, burnt trees, glowing cracks and a friendly blacksmith's corner.
from tree import *
import cards as K

W, H = 1024, 1024
CELLS = dict(ember_a=(0, 0, 512, 512), twig1=(512, 0, 256, 512), twig2=(768, 0, 256, 512), flame1=(0, 512, 192, 256), flame2=(192, 512, 192, 256), char=(384, 512, 192, 256))
UV = cell_uv(CELLS, W, H)


def make_cards():
    s = K.Shot(51)  # dry burnt grass with glowing tips
    for i in range(38):
        t = s.r.uniform(-1, 1)
        s.leaf(
            (t * 0.42, -1.0, s.r.uniform(-0.2, 0.2)),
            math.pi / 2 - t * 0.85 + s.r.uniform(-0.14, 0.14),
            s.r.uniform(0.9, 1.9) * (1 - 0.3 * abs(t)),
            0.12,
            K.shade_of(s.r, hexc('#5a2f28')),
            'blade',
            curl=0.05,
            fold=0.4,
            tip=K.shade_of(s.r, hexc('#ff8a2a')),
            veins=0.4,
        )
    s.shoot('ember_a', 512, 512, sun=0.8, light=0.9)
    for n, c, t, q in (('flame1', '#ff7a1e', '#8e120e', 5), ('flame2', '#ffe58a', '#ff6a1c', 6)):  # petals of the fire flower
        s = K.Shot(q)
        s.leaf((0, -0.97, 0), math.pi / 2, 1.92, 0.86, hexc(c), 'long', curl=0.05, fold=0.15, tip=hexc(t), veins=0.7, res=(21, 9))
        s.shoot(n, 192, 256, half=(0.75, 1), light=1.0)
    s = K.Shot(7)
    s.scan('laurel', (0, -0.97, 0), math.pi / 2, 1.93, hexc('#4a2c2a'), curl=0.02, fold=0.25, tip=hexc('#7a3526'), wide=1.1, pick=0)
    s.shoot('char', 192, 256, half=(0.75, 1), sun=0.8, light=0.9)
    for n, q in (('twig1', 11), ('twig2', 12)):  # the last fine twigs of a burnt tree, some of them still aglow
        s = K.Shot(q)

        def grow(p, a, l, w, d):
            q = (p[0] + math.cos(a) * l, p[1] + math.sin(a) * l, 0)
            hot = d >= 4 and s.r.rand() < 0.5
            s.stem([p, q], (w, w * 0.72), hexc('#ff7a22') if hot else hexc('#3a2c2c') * s.r.uniform(0.8, 1.2), k=5)
            if d >= 5 and s.r.rand() < 0.55:  # a small leaf that has not burnt down yet
                s.leaf(q, a + s.r.uniform(-0.4, 0.4), 0.17, 0.085, hexc('#e84a14'), 'oval', tip=hexc('#ffc24a'), curl=0.1, fold=0.2, res=(7, 5))
            if d < 6:
                for k in (-1, 1):
                    if d < 2 or s.r.rand() < 0.88:
                        b = a + k * s.r.uniform(0.18, 0.50)
                        e = l * s.r.uniform(0.70, 0.90)
                        if abs(q[0] + math.cos(b) * e) < 0.44 and q[1] + math.sin(b) * e < 0.95:
                            grow(q, b, e, w * 0.70, d + 1)

        grow((0, -0.99, 0), math.pi / 2, 0.46, 0.040, 0)
        s.shoot(n, 256, 512, half=(0.5, 1), light=1.0)


BARK, ROCK, DARK, LAVA = Tex('bark_brown_02', 1.2), Tex('rock_boulder_cracked', 1.3), Tex('dark_rock', 1.8), Tex('rock_face_03', 2.6)
IRON, WOOD = Tex('rust_coarse_01', 0.7), Tex('rough_wood', 1.0)
HOT, WARM = hexc('#ffb63a'), hexc('#ff4a12')


def heat(k):
    """0..1 to the colour of glowing rock"""
    return mix(mix(hexc('#5a0f06'), WARM, sstep(0.0, 0.55, k)), HOT, sstep(0.5, 1.0, k)) * sstep(0.02, 0.35, k)[:, None]


def cracks(x, c, n, s=2.6, wide=0.05, low=1.6, seed=0, gaps=0.25):
    """a net of glowing cracks, hottest near the ground"""
    q = x.P + 0.16 * np.stack([noise(x.P + 3, 4), noise(x.P + 9, 4), noise(x.P + 5, 4)], 1)
    d1, d2, _ = cells(q + seed, s, seed)
    e = d2 - d1
    k = sstep(wide * 2.6, wide * 0.3, e) * np.clip(1.15 - x.P[:, 1] / low + (fbm(x.P, 1.6, 2) - 0.5) * 1.3, 0, 1) * sstep(gaps - 0.12, gaps + 0.12, noise(x.P + 21, s * 0.45))
    glow = heat(k)
    halo = sstep(wide * 8, 0, e) * np.clip(1.0 - x.P[:, 1] / low, 0, 1)
    c = c * (1 - 0.4 * sstep(wide * 5, wide * 2, e))[:, None] + hexc('#7a1c0a') * (halo * 0.35)[:, None]
    return dict(col=mix(c, glow, sstep(0.1, 0.5, k)), nrm=n, emi=glow + hexc('#a02408') * (halo**2 * 0.25)[:, None])


def ash(x, c, n):
    """a dusting of grey ash on top"""
    w = sstep(0.55, 0.95, x.N[:, 1] + (noise(x.P, 6) - 0.5) * 0.5) * 0.55
    return mix(c, hexc('#8a7f80'), w), n


def lavarock(tex, col, **k):
    base = stone(tex, col, None, bump=1.3, con=1.2, sat=0.2, extra=ash)

    def f(x):
        r = base(x)
        return cracks(x, r['col'], r['nrm'], **k)

    return f


def charred(name, seed, stem, limbs, tris=820, note=''):
    """a burnt tree: twisted trunk, limbs that fork and fork again, the finest twigs as cards. Fire is still alive deep in the bark.
    limbs: (how far up the trunk, which way, how long, how steep)"""
    r = np.random.RandomState(seed)
    ch = skeleton(seed, stem, [], roots=7, reach=0.90, foot=0.26)
    m = np.array(ch[0])
    H = m[-1, 1]
    tips = [(V(*m[-1][:3]), unit(V(*m[-1][:3]) - V(*m[-3][:3])), 1.0)]
    for t, a, l, e in limbs:
        p = V(*[np.interp(t * H, m[:, 1], m[:, j]) for j in range(3)])
        w = float(np.interp(t * H, m[:, 1], m[:, 3])) * 0.62
        d = V(math.cos(a), 0, math.sin(a))
        q = V(-d[2], 0, d[0])
        k = r.uniform(-0.16, 0.16) * l
        p1 = p + d * l * 0.42 + V(0, l * e * 0.22, 0) + q * k
        p2 = p + d * l * 0.74 + V(0, l * e * 0.58, 0) - q * k * 0.4
        p3 = p + d * l * 0.98 + V(0, l * e * 1.05, 0) + q * k * 0.6
        ch.append(curve([(*p, w * 1.1), (*p1, w * 0.78), (*p2, w * 0.50), (*p3, w * 0.20)], 7))
        tips.append((p3, unit(p3 - p2), l))
        for s in (-1, 1):  # each limb forks twice
            o = p1 if s < 0 else p2
            g = unit(d * 0.7 + q * s * r.uniform(0.6, 0.95) + V(0, r.uniform(0.35, 0.8), 0))
            f = l * (0.42 if s < 0 else 0.34)
            c = o + g * f * 0.5 + V(0, -0.02, 0)
            z = o + g * f + V(0, f * 0.28, 0)
            ch.append([(*o, w * 0.46), (*c, w * 0.32), (*z, w * 0.13)])
            tips.append((z, unit(z - c), l * 0.8))
    base = bark(ch, BARK, hexc('#40363a'), None, con=1.35, sat=0.1, bump=1.4)

    def paint_(x):  # embers still alive deep in the bark: thin hot lines, strongest at the foot
        q = base(x)
        c = x.Q * V(1, 0.45, 1) + 0.10 * np.stack([noise(x.Q + 3, 5), noise(x.Q + 9, 5), noise(x.Q + 5, 5)], 1)
        d1, d2, _ = cells(c + seed, 5.5, seed)
        live = sstep(0.50, 0.70, fbm(x.Q + seed, 1.3, 3) + 0.16 * sstep(1.4, 0.0, x.Q[:, 1]))
        k = sstep(0.10, 0.015, d2 - d1) * live
        halo = sstep(0.42, 0.0, d2 - d1) * live
        g = heat(np.clip(k * 0.95, 0, 1))
        return dict(col=mix(q['col'] * (1 - 0.35 * halo)[:, None], g, sstep(0.15, 0.6, k)), nrm=q['nrm'], emi=g + hexc('#a02408') * (halo**2 * 0.22)[:, None])

    t = trunk(ch, tris, paint_, k=0.045, N=112).wind(lambda P: (np.clip(P[:, 1], 0, 9) / H) ** 2 * 0.16)
    occlusion([t])
    f = t.copy().set(short=0.35, inset=0.010, twin=t)
    t.set(rank=0.62)
    rows = []
    for i, (p, d, l) in enumerate(tips):
        for j in range(2):
            g = unit(d + r.uniform(-0.45, 0.45, 3) + V(0, 0.12, 0))
            L = 0.62 * r.uniform(0.75, 1.1) * (0.7 + 0.3 * l)
            sd = unit(np.cross(g, r.uniform(-1, 1, 3)))
            path = p - g * 0.05 + (g * L)[None] * np.linspace(0, 1, 3)[:, None] + V(0, -0.05, 0) * np.array([0, 0.3, 1.0])[:, None]
            rows.append(dict(path=path, side=np.broadcast_to(sd, path.shape), up=np.broadcast_to(unit(np.cross(sd, g) + V(0, 0.4, 0)), path.shape), half=np.full(3, L * 0.25), cell=UV['twig1' if (i + j) % 2 else 'twig2'], mid=V(0, H * 0.5, 0), shade=np.array([0.7, 0.9, 1.0]),
                             sway=np.array([0.16, 0.24, 0.36]) * min(1.0, p[1] / H + 0.2), tint=0.5, rank=(0.05 if j == 0 else 0.4) + 0.5 * r.rand() * (j + 0.4), beat=0.05 + (i * 0.37) % 0.9))
    return Piece(name, [f, t, sheet(rows)], note=note)


def dead_trees():
    a = [(0, -0.1, 0, 0.36), (0.10, 0.5, 0.02, 0.235), (0.26, 1.2, 0.04, 0.19), (0.12, 1.95, 0.0, 0.15), (0.22, 2.7, 0.04, 0.095), (0.34, 3.25, 0.05, 0.04)]
    b = [(0, -0.1, 0, 0.34), (-0.12, 0.45, 0.02, 0.225), (-0.10, 1.0, 0.06, 0.18), (0.14, 1.55, 0.04, 0.13), (0.10, 2.15, 0.0, 0.05)]
    return [
        charred('burnt1', 3, a, [(0.36, 2.7, 1.15, 0.75), (0.50, 0.4, 1.25, 0.70), (0.62, 4.4, 0.95, 0.80), (0.74, 1.9, 0.85, 0.85), (0.86, 5.6, 0.62, 0.9)], note='tall, still glowing inside'),
        charred('burnt2', 8, b, [(0.40, 3.4, 1.05, 0.60), (0.56, 0.3, 1.10, 0.75), (0.74, 1.8, 0.75, 0.80), (0.80, 4.8, 0.70, 0.85)], 700, note='short and crooked'),
    ]


def basalt(name, seed, n, h, r0, spread, note='', dens=0.8, far=None):
    """six-sided columns side by side, like organ pipes, with a worn cap"""
    r = np.random.RandomState(seed)
    st = stone(DARK, hexc('#4a4450'), None, bump=1.2, con=1.25, sat=0.1, extra=ash)

    def paint_(x):
        q = st(x)
        y = x.L[:, 1]
        joint = np.abs(((y * 1.5 / max(h, 1.2) * 2 + x.seed * 0.37) % 1) - 0.5)
        c = q['col'] * (1 - 0.45 * sstep(0.03, 0.0, joint))[:, None]
        edge = sstep(0.80, 0.98, np.abs(x.tc[:, 0]))
        c = c * (1 + 0.55 * edge)[:, None]
        g = heat(np.clip(0.95 - x.P[:, 1] / 0.30 + (noise(x.P, 5) - 0.5) * 0.7, 0, 1) * sstep(0.45, 0.65, fbm(x.P, 2.1, 2)))
        return dict(col=c + g * 0.8, nrm=q['nrm'], emi=g)

    out, k = [], 0
    ring = (
        [(0, 0)]
        + [(math.cos(i / 6 * 6.283 + 0.52) * 1.74, math.sin(i / 6 * 6.283 + 0.52) * 1.74) for i in range(6)]
        + [(math.cos(i / 6 * 6.283) * 3.02, math.sin(i / 6 * 6.283) * 3.02) for i in range(6)]
        + [(math.cos(i / 6 * 6.283 + 0.52) * 3.48, math.sin(i / 6 * 6.283 + 0.52) * 3.48) for i in range(6)]
    )
    for x, z in ring:
        if k >= n:
            break
        x, z = x * r0 * 0.98 * spread[0], z * r0 * 0.98 * spread[1]
        d = math.hypot(x / spread[0], z / spread[1]) / (r0 * 3.5)
        hh = h * (1 - 0.62 * d**0.8) * r.uniform(0.78, 1.08)
        out.append(column(hh, r0, r, paint_, dens=dens).set(seed=seed + k * 0.7).move(x, -0.08, z, R=rot(z * 0.03 / r0 * 0.4, 0, -x * 0.03 / r0 * 0.4)))
        k += 1
    return Piece(name, out, far=far, note=note)


def column(h, r, rs, paint_, **kw):
    """a hexagon with a bevelled, slightly slanted top. flat sides"""
    ang = [j / 6 * 6.283 for j in range(6)]
    slant = rs.uniform(-0.10, 0.10, 2) * r * 3
    P, N, C, F = [], [], [], []
    at = lambda a, k, y: V(math.cos(a) * r * k, y + (math.cos(a) * slant[0] + math.sin(a) * slant[1]) * (y > 0.1), math.sin(a) * r * k)

    def face(pts, tc):
        n = unit(np.cross(pts[1] - pts[0], pts[2] - pts[0]))
        mid = sum(pts) / len(pts)
        s = 1 if n @ (mid - V(0, h * 0.4, 0)) > 0 else -1
        o = len(P)
        P.extend(pts), C.extend(tc), N.extend([n * s] * len(pts))
        for i in range(1, len(pts) - 1):
            F.append((o, o + i, o + i + 1) if s > 0 else (o, o + i + 1, o + i))

    for j in range(6):
        a, b = ang[j], ang[(j + 1) % 6]
        face([at(a, 1, 0), at(b, 1, 0), at(b, 1, h * 0.965), at(a, 1, h * 0.965)], [(-1, 0), (1, 0), (1, 1), (-1, 1)])
        face([at(a, 1, h * 0.965), at(b, 1, h * 0.965), at(b, 0.86, h), at(a, 0.86, h)], [(-1, 1), (1, 1), (1, 1), (-1, 1)])
    face([at(a, 0.86, h) for a in ang], [(0, 1)] * 6)
    p = Part(np.array(P), F, np.array(N), paint=paint_, **kw)
    p.ftc = np.array(C, np.float32)
    return p


def rocks():
    p = lavarock(ROCK, hexc('#5b4a50'), s=2.1, wide=0.034, low=0.8, gaps=0.42)
    a, b = rock(3, 420, p, (0.62, 0.46, 0.54)), rock(16, 380, p, (0.52, 0.58, 0.46), lumps=4)
    c, s1, s2 = rock(27, 280, p, (0.68, 0.27, 0.54), lumps=5), rock(8, 120, p, (0.25, 0.17, 0.21)).move(0.55, 0, 0.34), rock(9, 110, p, (0.19, 0.13, 0.18)).move(-0.36, 0, 0.38)
    return [Piece('lavarock1', [a], far=0.35), Piece('lavarock2', [b], far=0.35), Piece('lavarock3', [c, s1, s2], far=0.35)]


STEEL = lambda col='#5f6068', rust=0.25, **k: iron(IRON, hexc(col), rust=rust, **k)


def anvil():
    f = union(
        [
            sbox((0, 0.90, 0), (0.42, 0.095, 0.17), 0.035),
            sbox((0, 0.735, 0), (0.17, 0.12, 0.10), 0.03),
            sbox((0, 0.60, 0), (0.30, 0.055, 0.19), 0.03),
            cone((0.36, 0.915, 0), (0.72, 0.945, 0), 0.10, 0.018),
            sbox((-0.44, 0.93, 0), (0.12, 0.05, 0.13), 0.02),
        ],
        0.05,
    )
    a = mesh_sdf(f, (-0.7, 0.45, -0.3), (0.85, 1.1, 0.3), 520, 110, lambda p: f(p) + 0.004 * (noise(p, 24) - 0.5))
    a.paint = STEEL('#6a6b76', rust=0.2, extra=lambda x, c, n: (c * (1 + 0.6 * sstep(0.93, 1.0, x.N[:, 1]))[:, None], unit(x.DN * 0.6 + n * 0.4)))
    c = [[(0, -0.1, 0, 0.38), (0, 0.25, 0, 0.345), (0, 0.80, 0, 0.33)]]
    g = chain_sdf(c)
    t = mesh_sdf(lambda p: np.maximum(g(p), -0.08 - p[..., 1]), (-0.5, -0.12, -0.5), (0.5, 1.2, 0.5), 200, 70, lambda p: g(p) + 0.03 * (noise(p, 8) - 0.5))
    t.paint = bark(c, BARK, hexc('#6a4a36'), None, con=1.2)
    up = V(0, 1, 0)
    t, cap = saw(t, (0, 1, 0), 0.545, lambda x: dict(col=rings(x.P[:, 0], x.P[:, 2], hexc('#b98a56')), nrm=x.N))
    band = lathe([(0.355, 0.36), (0.372, 0.37), (0.372, 0.44), (0.355, 0.45)], 14, sharp=(1, 2), paint=STEEL('#55565e', 0.4), dens=0.7)
    return Piece('anvil', [a, t, cap, band], far=0.4, note='on a stump, with a horn to +x')


def link(seed, turned):
    """one long chain link"""
    pts = [(math.sin(a) * 0.105, 0.075 * np.sign(math.cos(a)) + math.cos(a) * 0.105, 0) for a in np.linspace(0, 6.283, 13)]
    p = tube(pts, 0.038, 6, paint=STEEL('#6b6c78', 0.3), dens=0.8)
    p.seed = seed
    return p.move(0, 0, 0, R=rot(0, 1.5708 if turned else 0, 0))


def chain():
    """hangs down from y = 2.0 to the ground side by side with the next one. Step: 0.29 per link"""
    return Piece('chain', [link(i * 0.7, i % 2).move(0, 1.86 - 0.284 * i, 0) for i in range(6)], far=0.4, note='6 links, hangs from y 2.05 to 0.26')


def gear(name='gear'):
    R_, n, d = 0.62, 10, 0.16

    def tooth(a):
        k = (a / 6.28318 * n) % 1
        return 1.0 if 0.22 < k < 0.72 else 0.80

    ang = []
    for i in range(n):
        for k in (0.06, 0.20, 0.27, 0.67, 0.74, 0.94):
            ang.append((i + k) / n * 6.28318)
    rr = [R_ * (0.80 if (j % 6) in (0, 1, 4, 5) else 1.0) for j in range(len(ang))]
    P, N, F = [], [], []

    def quad(a, b, c, e, nn=None):
        o = len(P)
        q = unit(np.cross(b - a, c - a)) if nn is None else nn
        P.extend([a, b, c, e]), N.extend([q] * 4), F.extend([(o, o + 1, o + 2), (o, o + 2, o + 3)])

    m = len(ang)
    hub, bev = 0.30, 0.02
    pt = lambda i, k, z: V(math.sin(ang[i % m]) * k, math.cos(ang[i % m]) * k, z)
    for i in range(m):
        j = i + 1
        quad(pt(i, rr[i], d / 2 - bev), pt(i, rr[i], -d / 2 + bev), pt(j, rr[j % m], -d / 2 + bev), pt(j, rr[j % m], d / 2 - bev))
        for s in (1, -1):
            a, b, c, e = pt(i, rr[i], s * (d / 2 - bev)), pt(j, rr[j % m], s * (d / 2 - bev)), pt(j, rr[j % m] - bev, s * d / 2), pt(i, rr[i] - bev, s * d / 2)
            quad(*((a, b, c, e) if s > 0 else (b, a, e, c)))
            a, b, c, e = pt(i, rr[i] - bev, s * d / 2), pt(j, rr[j % m] - bev, s * d / 2), pt(j, hub, s * d / 2), pt(i, hub, s * d / 2)
            quad(*((a, b, c, e) if s > 0 else (b, a, e, c)), nn=V(0, 0, s))
    P, F, N = np.array(P), np.array(F), np.array(N)
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    out_ = P[F].mean(1) * V(1, 1, 6)
    bad = (fn * out_).sum(1) < 0
    F[bad] = F[bad][:, ::-1]
    f0 = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    N2 = N.copy()
    for t, q in zip(F, f0):
        for v in t:
            if N2[v] @ q < 0:
                N2[v] = -N2[v]

    def face(x):
        q = STEEL('#a5733a', 0.35)(x)
        r = ln(x.L[:, :2])
        lane = sstep(0.018, 0.0, np.abs(r - 0.42)) + sstep(0.018, 0.0, np.abs(r - 0.36))
        q['col'] = q['col'] * (1 - 0.5 * np.clip(lane, 0, 1))[:, None]
        return q

    body = Part(P, F, N2, paint=face)
    hubp = lathe([(0.0, -0.14), (0.14, -0.14), (0.30, -0.10), (0.31, 0.0), (0.30, 0.10), (0.14, 0.14), (0.10, 0.14), (0.09, 0.10), (0.0, 0.10)], 12, sharp=(1, 5, 6), paint=STEEL('#7d7e8a', 0.2)).move(
        0, 0, 0, R=rot(1.5708, 0, 0)
    )
    bolts = [ico(0, 0.032).set(paint=STEEL('#c9b27a', 0.1)).move(math.sin(a) * 0.225, math.cos(a) * 0.225, 0.115) for a in np.arange(6) * 1.0472]
    return Piece(name, [q.move(0, R_, 0) for q in (body, hubp, *bolts)], far=0.5, note='stands on its teeth, spins round z')


def brazier():
    m = STEEL('#4c4a52', 0.35)
    bowl = lathe([(0.0, 0.66), (0.16, 0.67), (0.36, 0.78), (0.46, 0.95), (0.49, 1.00), (0.455, 1.01), (0.42, 0.95), (0.33, 0.90), (0.0, 0.90)], 14, sharp=(4, 5), paint=None, dens=1.0)

    def pan(x):
        q = m(x)
        y = x.L[:, 1]
        in_ = (ln(x.L[:, [0, 2]]) < 0.41) & (y > 0.88)
        q['emi'] = np.where(in_[:, None], heat(0.15 + 0.6 * noise(x.L, 14)), 0) + hexc('#ff5a14') * (0.10 * sstep(0.85, 1.0, y))[:, None]
        q['col'] = np.where(in_[:, None], heat(0.2 + 0.6 * noise(x.L, 14)), q['col'])
        return q

    bowl.paint = pan
    legs = []
    for i in range(3):
        a = i * 2.0944 + 0.5
        d = V(math.sin(a), 0, math.cos(a))
        legs.append(
            tube([d * 0.45 + V(0, 0.98, 0), d * 0.36 + V(0, 0.62, 0), d * 0.24 + V(0, 0.36, 0), d * 0.42 + V(0, 0.03, 0), d * 0.52 + V(0, 0.02, 0)], 0.034, 6, cap=(True, True), paint=m).set(tc=None)
        )
    hoop = tube([(math.sin(a) * 0.255, 0.36, math.cos(a) * 0.255) for a in np.linspace(0, 6.283, 13)], 0.022, 5, paint=m, dens=0.7)
    coals = []
    r = np.random.RandomState(4)
    for i in range(9):
        a, q = i * 2.4, 0.30 * ((i + 0.3) / 9) ** 0.5
        k = ico(0, r.uniform(0.075, 0.105)).set(seed=i * 1.1)

        def coal(x):
            v = heat(np.clip(noise(x.P, 13) * 1.3 - 0.12 + 0.4 * sstep(1.02, 0.92, x.P[:, 1]), 0, 1))
            return dict(col=hexc('#2b2326') + v, nrm=x.N, emi=v)

        coals.append(k.set(paint=coal).move(math.cos(a) * q, 0.96 + r.uniform(0, 0.03), math.sin(a) * q, R=rot(*r.uniform(0, 6, 3))))
    fl = [flame(0.62, 0.17, 0.98, 1), flame(0.40, 0.11, 0.98, 2).move(0.17, 0, 0.10), flame(0.36, 0.10, 0.98, 3).move(-0.15, 0, 0.12)]
    return Piece('brazier', [bowl, *legs, hoop, *coals, *fl], far=0.5, note='the coals and the flame glow')


def plants():
    g = []
    for i, (a, k) in enumerate(((0.2, 0.28), (1.25, 0.25), (2.3, 0.27))):
        u, l = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a)) * 0.05
        g.append(
            card(UV['ember_a'], V(0, k * 0.93, 0) + l, u * k * 1.05, V(0, k, 0) + l, n=unit(V(0, 1, 0) + l * 4))
            .set(tint=0.4 + 0.2 * i, shade=np.array([0.55, 0.55, 1, 1], np.float32))
            .wind(lambda P: np.clip(P[:, 1] / 0.55, 0, 1) ** 1.5)
        )
    rows, hearts = [], []
    for i, (x, z, k) in enumerate(((0, 0, 1.0), (0.33, 0.15, 0.72), (-0.22, 0.24, 0.55))):  # a flower of flames in a ring of charred leaves
        rows += rosette(UV['char'], 6, 0.24 * k, 5 + i, c=(x, 0, z), wide=0.42, rise=0.35, high=0.7)
        rows += bloom((x, 0.05 * k, z), (0, 1, 0.12), 0.27 * k, UV['flame1'], n=8, rise=0.50, curl=0.30, wide=0.44, seed=i, high=0.7)
        rows += bloom((x, 0.06 * k, z), (0, 1, 0.12), 0.16 * k, UV['flame2'], n=5, rise=1.05, curl=0.25, wide=0.42, seed=i + 7, high=0.7)
    return [Piece('embergrass', g), Piece('fireflower', [sheet(rows)], note='a flower of flames')]


def main():
    make_cards()
    cl = lavarock(LAVA, hexc('#574850'), s=0.8, wide=0.028, low=2.6, gaps=0.5)
    pieces = [
        *dead_trees(),
        basalt('basalt1', 4, 7, 2.6, 0.30, (1, 1), note='seven columns', far=None),
        basalt('basalt2', 9, 4, 1.3, 0.26, (1, 1), note='low step'),
        basalt('basalt3', 6, 13, 4.6, 0.52, (1.05, 0.8), note='big wall, for the edges', dens=0.45),
        *rocks(),
        anvil(),
        chain(),
        brazier(),
        gear(),
        *plants(),
        Piece('embercrystal', crystals(5, 7, 1.15, 0.16, hexc('#7a1408'), hexc('#ffa02e'), glow=0.6, emi=hexc('#ff5a14'))),
        big_rock(55, 7.0, 5.0, cl, name='embercliff', note='backdrop with glowing cracks'),
    ]
    hot = lambda c, y: c * sstep(0.10, 0.35, c[..., 0] - c[..., 2] * 1.5)[..., None] * 0.9  # only what is orange glows
    glow = dict(ember_a=lambda c, y: c * (0.8 * sstep(0.75, 0.1, y))[..., None], flame1=lambda c, y: c * (0.05 + 0.75 * sstep(0.45, 1.0, y))[..., None], flame2=lambda c, y: c * (0.20 + 0.70 * sstep(0.2, 0.9, y))[..., None], twig1=hot, twig2=hot)
    build('w5', pieces, CELLS, W, H, (0, 0, 0, 0), (2048, 2048), glow=1024, power=1.6, orm=512, flora_glow=glow)


if __name__ == '__main__':
    main()
