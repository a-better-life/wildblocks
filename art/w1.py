# w1.py: World 1, Sunny Stacks. Lush green meadow: broadleaf trees, bushes, mossy rocks, flowers.
from flora import *
from tree import *
import cards as K

W, H = 2048, 2048
CELLS = dict(
    oak1=(0, 0, 384, 512),
    oak2=(384, 0, 384, 512),
    lime1=(768, 0, 384, 512),
    lime2=(1152, 0, 384, 512),
    bush1=(1536, 0, 384, 512),
    pink=(0, 512, 192, 256),
    rose=(192, 512, 192, 256),
    leaf=(384, 512, 192, 256),
    bellf=(576, 512, 128, 192),
    fern=(768, 512, 256, 512),
    daisy=(1024, 512, 256, 256),
    daisy2=(1280, 512, 256, 256),
    clover=(1024, 768, 256, 256),
    blade=(1408, 768, 128, 256),
    tuft=(1536, 512, 512, 512),
    cloverb=(0, 896, 128, 128),
    leafs=(128, 896, 256, 128),
)
REGION = (0, 1024, 2048, 1024)
UV = cell_uv(CELLS, W, H)


def fern_card(name, base, tip, seed):
    """one real scanned fern frond"""
    s = K.Shot(seed)
    s.scan('fern', (0, -0.98, 0), math.pi / 2, 1.95, base * 1.25, curl=0.0, fold=0.10, tip=tip, wide=1.45, pick=1, res=(9, 5))
    s.shoot(name, 256, 512, half=(0.5, 1), sun=0.6, light=0.95)


def make_cards():
    g1, g2, y1, y2 = hexc('#3d8a34'), hexc('#8fc74a'), hexc('#6bab2e'), hexc('#c0dc52')
    twig = hexc('#6b4a2c')
    lit = dict(sun=1.2, light=0.8)
    half = dict(half=(0.75, 1), **lit)
    K.bough(3, ['laurel', 'lemon'], g1, g2, twig, L=0.35, sides=7).shoot('oak1', 384, 512, **half)
    K.bough(5, ['laurel', 'lemon'], g1, g2, twig, L=0.33, sides=6).shoot('oak2', 384, 512, **half)
    K.bough(8, ['nettle', 'heart'], y1, y2, twig, L=0.27, sides=6, fill=0.85).shoot('lime1', 384, 512, **half)
    K.bough(12, ['nettle', 'heart'], y1, y2, twig, L=0.25, sides=7, fill=0.80).shoot('lime2', 384, 512, **half)
    K.bough(15, ['lemon', 'sage'], hexc('#36803a'), hexc('#86bd52'), twig, L=0.23, sides=8).shoot('bush1', 384, 512, **half)
    fern_card('fern', hexc('#2f7d33'), hexc('#86c04c'), 4)
    K.head(1, hexc('#ffffff'), hexc('#fff4f6'), hexc('#ffb81a'), n=17, W=0.25, L=0.9).shoot('daisy', 256, 256, light=1.0)
    K.head(9, hexc('#fffdf4'), hexc('#ffeef4'), hexc('#ffb81a'), n=14, W=0.30, L=0.86, rings=2).shoot('daisy2', 256, 256, light=1.0)
    for n, c, t, q in (('pink', '#e23f74', '#ff93b4', 5), ('rose', '#ff7fa6', '#ffd3df', 6)):  # one petal: deep at the foot, pale and a little wavy at the rim
        s = K.Shot(q)
        s.leaf((0, -0.98, 0), math.pi / 2, 1.93, 1.36, hexc(c), 'petal', curl=0.05, fold=-0.05, tip=hexc(t), veins=0.55, res=(21, 13))
        s.shoot(n, 192, 256, half=(0.75, 1), light=1.0)
    s = K.Shot(7)
    s.scan('lemon', (0, -0.97, 0), math.pi / 2, 1.93, hexc('#4a9638'), curl=0.02, fold=0.25, tip=hexc('#8cc44c'), wide=1.18, pick=2)
    s.shoot('leaf', 192, 256, half=(0.75, 1), sun=0.8, light=0.9)
    s = K.Shot(3)  # clover from above, two of them four-leaved
    for i in range(15):
        a, q = i * 2.4, 0.74 * ((i + 0.3) / 15) ** 0.5
        n, k = (4 if i in (2, 9) else 3), s.r.uniform(0.27, 0.36)
        for j in range(n):
            s.leaf(
                (math.cos(a) * q, math.sin(a) * q, 0.3 * (1 - q) + s.r.uniform(0, 0.1)),
                a + j / n * 6.283,
                k,
                k * 0.92,
                K.shade_of(s.r, hexc('#3f9a34')),
                'heart',
                tilt=0.05,
                curl=0.2,
                fold=0.25,
                tip=K.shade_of(s.r, hexc('#7fca52')),
            )
    s.shoot('clover', 256, 256, sun=1.0, light=0.85)
    s = K.Shot(4)  # one bell of a bluebell, foot at the bottom: deep violet, pale rolled rim with three points
    for x, a, k in ((-0.20, 0.16, 0.94), (0.20, -0.16, 0.94), (0.0, 0.0, 1.0)):
        s.leaf((x * 0.6, -0.97, 0.1 * k), math.pi / 2 + a, 1.92 * k, 0.74, hexc('#4a34d0'), 'petal', curl=0.05, fold=-0.2, tip=hexc('#b9a8ff'), veins=0.6, res=(19, 9))
    s.shoot('bellf', 128, 192, half=(0.667, 1), light=1.0)
    s = K.Shot(5)
    s.leaf((0, -0.98, 0), math.pi / 2, 1.94, 0.62, hexc('#4c9a34'), 'long', fold=0.35, curl=0.02, tip=hexc('#8ccc4c'))
    s.shoot('blade', 128, 256, half=(0.5, 1), light=1.0)
    s = K.Shot(6)  # a fan of chunky grass
    for i in range(46):
        t = s.r.uniform(-1, 1)
        s.leaf(
            (t * 0.42, -1.0, s.r.uniform(-0.2, 0.2)),
            math.pi / 2 - t * 0.75 + s.r.uniform(-0.12, 0.12),
            s.r.uniform(1.0, 1.9) * (1 - 0.3 * abs(t)),
            0.15,
            K.shade_of(s.r, hexc('#3f8f2a')),
            'blade',
            curl=0.05,
            fold=0.4,
            tip=K.shade_of(s.r, hexc('#a4d94e')),
            veins=0.6,
        )
    s.shoot('tuft', 512, 512, sun=0.8, light=0.9)
    K.head(7, hexc('#ffffff'), hexc('#ffc9dc'), hexc('#fff3f6'), n=14, L=0.8, W=0.3, rings=3).shoot('cloverb', 128, 128, light=1.0)
    s = K.Shot(8)
    for a in (0.35, math.pi - 0.35):
        s.leaf((0, -0.4, 0), a, 1.0, 0.42, hexc('#4c9a34'), 'oval', curl=0.1, tip=hexc('#8ccc4c'))
    s.shoot('leafs', 256, 128, half=(1, 0.5), light=1.0)


MOSS = Tex('Moss002', 1.1)
OAK, PALE = Tex('bark_brown_02', 1.3), Tex('sakura_bark', 1.2)
ROCK, CLIFF, PLANK = Tex('rock_boulder_dry', 1.6), Tex('rock_face_03', 3.2), Tex('rough_wood', 1.1)
GRASS = hexc('#639f34')
moss = (MOSS, GRASS)


def apples(clouds, n, seed, col, size=1.0):
    """red apples that hang from the undersides of the leaf clouds, where the light still finds them"""
    r = np.random.RandomState(seed)
    out, tries = [], 0
    while len(out) < n and tries < 400:
        tries += 1
        b = clouds[r.randint(len(clouds))]
        a = r.uniform(0, 6.283)
        d = unit(V(math.cos(a), r.uniform(-0.75, 0.05), math.sin(a)))
        p = V(*b[:3]) + d * V(*b[3:]) * 1.10 + V(0, -0.08, 0)
        if any(ln((p - V(*q[:3])) / V(*q[3:])) < 1.0 for q in clouds if q is not b) or any(ln(p - q) < 0.45 for q in out):
            continue
        out.append(p)
    parts = []
    for i, p in enumerate(out):
        q = lathe([(0.0, -0.10), (0.082, -0.088), (0.128, -0.005), (0.098, 0.075), (0.0, 0.055)], 7, mat='flora', dens=0.8)
        q.paint = plain(hexc(col), vary=0.5, scale=9, extra=lambda x, c, n: (mix(c, hexc('#ffc04a'), 0.55 * sstep(0.45, 0.8, fbm(x.L + x.seed, 7, 2)) * sstep(0.0, 0.1, x.L[:, 1])), n))
        q.seed = i
        q.shade = np.full(len(q.P), 0.95, np.float32)
        q.move(*p, R=rot(r.uniform(-0.3, 0.3), a, r.uniform(-0.3, 0.3)), k=size)
        parts.append(q.set(sway=0.85, tint=0.5, piv=np.broadcast_to(p + V(0, 0.08, 0), q.P.shape).copy(), rank=0.25 + 0.6 * i / max(len(out), 1), beat=0.3))
    return parts


# leaf clouds: (x, y, z, how wide, how high, how deep). They only just touch, so the sky shines through between them
T1 = [  # wide and rolling: a high cloud left of the middle, a lower one behind it, then steps down to the rim
    (-0.28, 3.98, 0.05, 0.78, 0.56, 0.74),
    (0.72, 3.62, -0.28, 0.72, 0.50, 0.68),
    (-1.36, 2.92, 0.30, 0.80, 0.54, 0.74),
    (1.52, 2.82, 0.28, 0.76, 0.50, 0.72),
    (0.34, 2.72, 1.22, 0.78, 0.48, 0.68),
    (-0.10, 3.02, -1.22, 0.80, 0.54, 0.70),
    (-0.72, 3.40, 0.86, 0.52, 0.38, 0.48),
]
T2 = [  # tall: a crooked stack
    (0.16, 5.05, 0.04, 0.66, 0.56, 0.64),
    (-0.62, 4.46, -0.10, 0.70, 0.50, 0.66),
    (0.94, 4.12, 0.22, 0.68, 0.48, 0.64),
    (-1.20, 3.22, 0.36, 0.78, 0.52, 0.72),
    (1.16, 2.90, -0.22, 0.80, 0.52, 0.74),
    (0.14, 3.32, 1.02, 0.70, 0.46, 0.64),
    (-0.05, 3.62, -1.00, 0.74, 0.50, 0.66),
]
T3 = [  # birch: many small, light clouds on thin branches that reach up and out
    (0.16, 5.00, 0.00, 0.46, 0.44, 0.44),
    (-0.52, 4.42, 0.16, 0.44, 0.38, 0.42),
    (0.74, 4.28, -0.16, 0.46, 0.38, 0.44),
    (0.10, 3.95, 0.70, 0.44, 0.36, 0.42),
    (-0.16, 4.00, -0.74, 0.46, 0.38, 0.42),
    (-1.02, 3.52, -0.10, 0.48, 0.36, 0.44),
    (1.06, 3.30, 0.30, 0.48, 0.36, 0.44),
    (-0.46, 3.06, 0.80, 0.42, 0.32, 0.40),
    (0.58, 3.00, -0.86, 0.44, 0.32, 0.42),
]
T4 = [  # leaning, with flat roofs of leaves at three heights
    (0.10, 3.74, -0.10, 0.86, 0.40, 0.78),
    (-0.92, 3.20, 0.30, 0.70, 0.36, 0.64),
    (-1.72, 2.74, 0.05, 0.66, 0.32, 0.60),
    (1.34, 3.10, 0.18, 0.84, 0.38, 0.74),
    (0.42, 2.70, 1.14, 0.72, 0.32, 0.62),
    (0.24, 3.02, -1.18, 0.78, 0.34, 0.64),
]
T5 = [(0.03, 1.60, 0.0, 0.40, 0.32, 0.38), (-0.26, 1.20, 0.10, 0.32, 0.25, 0.30), (0.30, 1.12, -0.04, 0.32, 0.25, 0.30), (0.02, 1.00, 0.24, 0.27, 0.20, 0.25)]


def trees():
    oak, lime = [UV['oak1'], UV['oak2']], [UV['lime1'], UV['lime2']]
    c1 = skeleton(1, [(0, -0.1, 0, 0.44), (0.04, 0.55, 0.0, 0.33), (0.14, 1.20, 0.03, 0.285), (0.04, 1.80, 0.0, 0.25), (0.08, 2.35, 0.0, 0.13)], T1, reach=1.05, fork=(0.50, 0.98))
    c2 = skeleton(2, [(0, -0.1, 0, 0.42), (-0.05, 0.6, 0.0, 0.31), (-0.16, 1.5, 0.04, 0.26), (0.02, 2.5, 0.07, 0.20), (-0.03, 3.6, 0.02, 0.12), (0.02, 4.4, 0.0, 0.06)], T2, reach=0.95, fork=(0.34, 0.95))
    c3 = skeleton(5, [(0, -0.1, 0, 0.29), (0.05, 0.6, 0.0, 0.205), (0.02, 1.6, 0.03, 0.17), (0.10, 2.8, 0.0, 0.125), (0.10, 4.2, 0.0, 0.05)], T3, reach=0.70, foot=0.22, fork=(0.36, 0.93), swing=0.10)
    c4 = skeleton(8, [(0, -0.1, 0, 0.42), (0.16, 0.5, 0.0, 0.31), (0.42, 1.15, 0.05, 0.255), (0.30, 1.85, 0.05, 0.21), (-0.10, 2.45, 0.0, 0.15)], T4, reach=1.10, fork=(0.55, 0.98), roots=7)
    c5 = skeleton(9, [(0, -0.05, 0, 0.075), (0.02, 0.5, 0.0, 0.050), (0.05, 1.0, 0.0, 0.038), (0.03, 1.6, 0.0, 0.018)], T5, reach=0.20, foot=0.06, roots=4, fork=(0.42, 0.9))
    b = lambda ch, tex, col, amt=0.62: bark(ch, tex, hexc(col), moss, amt, con=1.2)
    return [
        grown('tree1', c1, T1, b(c1, OAK, '#8a6240'), [crown2(T1 + tufts(T1, 6, 3), oak, whole=len(T1), L=0.74, seed=11)], extra=apples(T1, 13, 3, '#e3202c'), note='wide apple tree'),
        grown('tree2', c2, T2, b(c2, OAK, '#7d573a'), [crown2(T2 + tufts(T2, 6, 4), oak, whole=len(T2), L=0.74, seed=23)], note='tall oak'),
        grown('tree3', c3, T3, b(c3, PALE, '#c2ab8c', 0.45), [crown2(T3 + tufts(T3, 5, 6, 0.6), lime, whole=len(T3), L=0.46, seed=35, hang=0.10, lift=0.46, droop=0.14, core=2, dens=0.80, rise=0.14, low=0.34)], tris=640, note='slim lime-green tree'),
        grown('tree4', c4, T4, b(c4, OAK, '#80593c'), [crown2(T4 + tufts(T4, 5, 7), oak, whole=len(T4), L=0.68, seed=41)], note='leaning tree with flat roofs of leaves'),
        sapling(c5, lime),
    ]


def sapling(ch, leaves):
    """a young tree tied to a stake"""
    t = trunk(ch, 150, bark(ch, PALE, hexc('#a98a68'), None, con=1.1), k=0.02, N=110, mat='flora', dens=0.9).wind(lambda P: (np.clip(P[:, 1], 0, 9) / 1.6) ** 2 * 0.6)
    post = tube([(0.17, -0.1, 0.05), (0.15, 0.6, 0.05), (0.14, 1.02, 0.05)], (0.042, 0.040, 0.036), 6, cap=(False, True), mat='flora', dens=0.9)
    post.tc = None
    post.set(paint=wood(PLANK, hexc('#b58a5a'), grain=1, end=hexc('#e2bd86')))
    tie = tube([(math.cos(a) * 0.115 + 0.095, 0.80, math.sin(a) * 0.065 + 0.025) for a in np.linspace(0, 6.283, 9)], 0.018, 4, mat='flora', paint=plain(hexc('#d8b98a'), vary=0.5, scale=30), dens=0.8)
    leaf = crown2(T5, leaves, L=0.44, seed=51, dens=0.92, sway=(0.5, 1.0), core=2)
    return Piece('sapling', [t, post, tie, leaf], note='young tree tied to a stake')


def bush(name, clouds, cells_, L, seed, dens=1.0, extra=()):
    c = crown2(clouds, cells_, L=L, seed=seed, dens=dens, floor=0.02, sway=(0.12, 0.7), low=0.18, droop=0.22, up=0.22)
    return Piece(name, [c, *extra])


B1 = [(0.02, 0.46, 0.0, 0.44, 0.36, 0.42), (0.46, 0.30, 0.10, 0.34, 0.27, 0.32), (-0.42, 0.28, 0.14, 0.34, 0.27, 0.32), (0.08, 0.24, 0.36, 0.34, 0.24, 0.28), (0.0, 0.28, -0.34, 0.36, 0.26, 0.28)]
B2 = [(-0.05, 0.36, 0.0, 0.40, 0.32, 0.38), (0.34, 0.62, -0.06, 0.32, 0.27, 0.31), (-0.42, 0.26, 0.06, 0.30, 0.24, 0.30), (0.34, 0.24, 0.24, 0.30, 0.22, 0.28)]


def bushes():
    return [
        bush('bush1', B1, [UV['bush1']], 0.34, 5),
        bush('bush2', B2, [UV['lime1'], UV['lime2']], 0.32, 9),
    ]


def rocks():
    p = stone(ROCK, hexc('#a9a69c'), moss, 0.80, bump=1.1, con=1.15)
    q = [rock(3, 420, p, (0.62, 0.44, 0.54)), rock(12, 380, p, (0.50, 0.58, 0.46), lumps=3), rock(27, 300, p, (0.72, 0.27, 0.56), lumps=5), rock(41, 300, p, (0.34, 0.25, 0.30))]
    small = rock(8, 120, p, (0.24, 0.17, 0.20)).move(0.52, 0, 0.34)
    small2 = rock(9, 110, p, (0.19, 0.13, 0.18)).move(-0.36, 0, 0.36)
    return [Piece('rock1', [q[0]], far=0.35), Piece('rock2', [q[1]], far=0.35), Piece('rock3', [q[2]], far=0.4), Piece('rock4', [q[3], small, small2], far=0.35)]


def sawn(origin, n, col=hexc('#dcae6e')):
    """paint for a fresh cut: year rings round origin"""
    n = unit(V(*n))
    a = unit(np.cross(n, V(0.3, 0.2, 0.9)))
    b = np.cross(n, a)

    def paint_(x):
        q = x.P - x.part.org - V(*origin)
        k = rings(q @ a, q @ b, col)
        return dict(col=k * (0.85 + 0.3 * fbm(x.P, 4, 2))[:, None], nrm=x.N)

    return paint_


def log_and_stump():
    c = [[(-1.15, 0.27, 0.02, 0.27), (-0.3, 0.26, -0.02, 0.255), (0.4, 0.26, 0.03, 0.25), (1.15, 0.25, 0.0, 0.245)], [(0.25, 0.36, 0.05, 0.12), (0.42, 0.62, 0.18, 0.09), (0.50, 0.84, 0.25, 0.08)]]
    f = chain_sdf(c, 0.05)
    d = lambda p: f(p) + 0.03 * (noise(p, 8) - 0.5)
    g = mesh_sdf(f, (-1.5, -0.08, -0.4), (1.5, 1.0, 0.45), 620, 110, d)
    g.paint = bark(c, OAK, hexc('#7a5638'), moss, 0.80, low=0.05)
    up = unit(V(0.10, 0.9, 0.30))
    g, c1 = saw(g, (1, 0, 0), 1.0, sawn((1, 0.25, 0), (1, 0, 0)), 1.3)
    g, c2 = saw(g, (-1, 0.05, 0), 1.0, sawn((-1, 0.27, 0.02), (1, 0, 0)), 1.3)
    g, c3 = saw(g, up, 0.79, sawn((0.45, 0.68, 0.2), up), 1.3)
    s = [[(0, -0.1, 0, 0.40), (0, 0.22, 0, 0.345), (0.01, 0.85, 0, 0.325)]]
    r = np.random.RandomState(4)
    for i in range(6):
        a = i / 6 * 6.283 + r.uniform(-0.3, 0.3)
        k = r.uniform(0.60, 0.78)
        s.append([(math.cos(a) * 0.2, 0.16, math.sin(a) * 0.2, 0.14), (math.cos(a) * 0.45, 0.03, math.sin(a) * 0.45, 0.085), (math.cos(a) * k, -0.07, math.sin(a) * k, 0.05)])
    h0 = chain_sdf(s, 0.07)
    h = lambda p: np.maximum(h0(p), -0.1 - p[..., 1])
    t = mesh_sdf(h, (-0.9, -0.14, -0.9), (0.9, 1.25, 0.9), 620, 100, lambda p: h(p) + 0.035 * (noise(p, 8) - 0.5))
    t.F = t.F[(t.P[t.F][:, :, 1] > -0.08).any(1)]
    t.paint = bark(s, OAK, hexc('#80593a'), moss, 0.62, low=0.35)
    top = unit(V(0.10, 1, 0.10))
    t, c4 = saw(t, top, 0.50, sawn((0, 0.5, 0), top), 1.4)
    return [Piece('log', [g, c1, c2, c3], far=0.4), Piece('stump', [t, c4], far=0.4)]


STEM = plain(hexc('#4f8f36'), vary=0.4, scale=20)


def flowers(name, cells_, spots, R, petals, high, note='', foot=6, **kw):
    """a clump of flowers. spots: (x, z, height, size)"""
    r = np.random.RandomState(len(name) * 7 + len(spots))
    rows, stems = rosette(UV['leaf'], foot, 0.24, 3, high=high, wide=0.40), []
    for i, (x, z, h, k) in enumerate(spots):
        a = math.atan2(z, x) if i else r.uniform(0, 6)
        d = V(math.cos(a), 0, math.sin(a))
        top = V(x, h, z) + d * 0.05
        up = unit(V(0, 1, 0.22) + d * r.uniform(0.25, 0.60) + V(*r.uniform(-1, 1, 3)) * 0.18)  # it looks up, outwards and a little at him
        stems.append(stalk((x * 0.45, -0.03, z * 0.45), top - up * 0.012, d * -0.02 + V(0, 0.03, 0), 0.0095, STEM, high))
        rows += petals(top, up, R * k, cells_[i % len(cells_)], i)
    return Piece(name, [*stems, sheet(rows)], note=note)


def poppy(c, up, R, cell, i):
    return bloom(c, up, R, cell, n=5, rise=0.62 if i % 3 else 1.0, curl=0.55, wide=1.02, seed=i + 3, high=0.5, tint=0.5)


def disc(cell, c, up, R, high, cone=0.16, tint=0.5):
    """a flat flower (a daisy): two crossed bent strips would show, so it is a shallow bowl of eight triangles"""
    c, up = V(*c), unit(V(*up))
    e1 = unit(np.cross(up, V(0.3, 0, 1)))
    e2 = np.cross(up, e1)
    x0, y0, x1, y1 = cell
    P, U, N = [c + up * R * 0.10], [((x0 + x1) / 2, (y0 + y1) / 2)], [up]
    for i in range(8):
        b = i / 8 * 2 * math.pi
        d = e1 * math.cos(b) + e2 * math.sin(b)
        P.append(c + d * R * 1.08 - up * R * cone * (1.0 if i % 2 else 0.4))
        N.append(unit(up + d * 0.45))
        U.append(((x0 + x1) / 2 + math.cos(b) * (x1 - x0) * 0.54, (y0 + y1) / 2 + math.sin(b) * (y1 - y0) * 0.54))
    q = Part(np.array(P), [(0, i + 1, (i + 1) % 8 + 1) for i in range(8)], np.array(N), uv=np.clip(np.array(U, np.float32), [x0, y0], [x1, y1]), mat='flora', tint=tint)
    q.shade = np.array([1.0] + [0.92] * 8, np.float32)
    return q.wind(lambda P: sway_of(P[:, 1], high))


def daisies():
    r = np.random.RandomState(5)
    rows, out = rosette(UV['leaf'], 7, 0.17, 11, high=0.42, wide=0.34), []
    for i, (x, z, h, k) in enumerate(((0.0, 0.0, 0.33, 1.0), (0.17, 0.07, 0.25, 0.9), (-0.14, 0.11, 0.28, 0.95), (0.05, -0.16, 0.24, 0.8), (-0.17, -0.09, 0.19, 0.75), (0.10, 0.21, 0.16, 0.82), (-0.03, 0.17, 0.21, 0.7))):
        a = math.atan2(z, x)
        d = V(math.cos(a), 0, math.sin(a))
        up = unit(V(0, 1, 0.2) + d * r.uniform(0.2, 0.55))
        out += [stalk((x * 0.4, -0.03, z * 0.4), (x, h, z), (0, 0.02, 0), 0.007, STEM, 0.42), disc(UV['daisy' if i % 2 else 'daisy2'], (x, h, z), up, 0.088 * k, 0.42)]
    return Piece('daisy', [*out, sheet(rows)])


def small_plants():
    out = [
        daisies(),
        flowers('poppy', [UV['pink'], UV['rose'], UV['pink']], [(0.0, 0.02, 0.40, 1.0), (0.20, 0.08, 0.30, 0.86), (-0.18, 0.12, 0.33, 0.92), (0.05, 0.24, 0.22, 0.80), (-0.10, -0.17, 0.27, 0.78)], 0.118, poppy, 0.5),
    ]
    r = np.random.RandomState(8)
    rows, stems = rosette(UV['leaf'], 6, 0.24, 21, wide=0.26, rise=0.75, curl=0.7), []
    for x, z, h, a in ((0, 0, 0.56, 0.3), (0.17, 0.08, 0.44, 1.2), (-0.14, 0.12, 0.40, 2.2), (0.02, -0.15, 0.34, 4.0)):
        d = V(math.cos(a), 0, math.sin(a)) * 0.05
        at = lambda t: V(x, h * t, z) + d * t * t
        stems.append(stalk((x * 0.6, -0.03, z * 0.6), at(1.0), -d * 0.3, 0.009, STEM, 0.5))
        n = int(8 + h * 14)
        for i in range(n):  # bells in a spiral round the stem, big ones below, buds at the tip
            t = 0.36 + 0.66 * i / n
            b = i * 2.39996 + a
            o = V(math.cos(b), 0, math.sin(b))
            k = 0.115 * (1.12 - 0.85 * (i / n) ** 1.3)
            el = 0.55 - 1.0 * (1 - i / n)
            g = o * math.cos(el) + V(0, math.sin(el), 0)
            path = at(t) + np.stack([o * 0.004, g * k * 0.55, g * k + V(0, -0.012, 0)])
            rows.append(dict(path=path, side=np.broadcast_to(np.cross(V(0, 1, 0), o), (3, 3)), up=np.broadcast_to(unit(V(0, 1, 0) + o * 0.5), (3, 3)), half=np.array([0.20, 0.42, 0.46]) * k * (1.15 - 0.3 * i / n), cup=0.7, cell=UV['bellf'], mid=V(x, h * t, z), soft=0.55,
                             shade=np.array([0.55, 0.85, 1.0]) * (0.72 + 0.28 * i / n), sway=np.full(3, float(sway_of(h * t, 0.5))), tint=0.35 + 0.3 * r.rand()))
    out.append(Piece('bluebell', [*stems, sheet(rows)]))
    fern = []
    r = np.random.RandomState(6)
    for i in range(9):
        a = i * 2.39996 + r.uniform(-0.2, 0.2)
        k = r.uniform(0.85, 1.1) * (0.62 if i > 5 else 0.78)
        d = V(math.cos(a), 0, math.sin(a))
        e = 1.15 if i > 5 else 0.62
        path = [d * (0.02 + k * t * math.cos(e * (1 - t * 0.6))) + V(0, k * (math.sin(e) * t * 1.35 - 0.95 * t * t * (1.25 - e * 0.5)) + 0.01, 0) for t in (0, 0.33, 0.68, 1.0)]
        q = strip(UV['fern'], path, np.cross(d, V(0, 1, 0)), [0.14 * k, 0.28 * k, 0.26 * k, 0.12 * k], fold=0.3)
        q.N = unit(q.N * 0.5 + V(0, 0.8, 0))
        q.shade = np.repeat([0.45, 0.8, 1.0, 1.0], 3).astype(np.float32)
        fern.append(q.set(tint=r.uniform(0.2, 0.8)).wind(lambda P: np.clip(ln(P * V(1, 0.5, 1)) / 0.7, 0, 1) ** 1.4))
    out.append(Piece('fern', fern))
    cl = []
    for i in range(11):
        a, q = i * 2.39996, 0.42 * ((i + 0.4) / 11) ** 0.5
        n = unit(V(math.cos(a) * 0.4, 1, math.sin(a) * 0.4))
        u = unit(np.cross(n, V(math.sin(i * 1.7), 0, math.cos(i * 1.7))))
        cl.append(
            card(UV['clover'], (math.cos(a) * q, 0.11 - 0.12 * q + 0.02 * (i % 3), math.sin(a) * q), u * 0.17, np.cross(n, u) * 0.17, n=unit(n + V(0, 0.5, 0))).set(
                sway=0.25, tint=r.uniform(0.2, 0.8), shade=np.full(4, 0.95 - 0.35 * q, np.float32)
            )
        )
    for i in range(4):
        a = i * 1.9 + 0.5
        p = V(math.cos(a) * 0.22, 0.2, math.sin(a) * 0.22)
        for q in (V(1, 0, 0), V(0, 0, 1)):
            cl.append(card(UV['cloverb'], p, q * 0.055, V(0, 0.05, 0) + q[[2, 1, 0]] * 0.02, n=V(0, 1, 0)).set(sway=0.4, shade=np.ones(4, np.float32)))
    out.append(Piece('clover', cl))
    tf = []
    for i, (a, k) in enumerate(((0.2, 0.30), (1.25, 0.27), (2.3, 0.29))):
        u = V(math.cos(a), 0, math.sin(a))
        lean = V(-math.sin(a), 0, math.cos(a)) * 0.05
        tf.append(
            card(UV['tuft'], V(0, k * 0.93, 0) + lean, u * k * 1.05, V(0, k, 0) + lean, n=unit(V(0, 1, 0) + lean * 4))
            .set(tint=0.3 + 0.2 * i, shade=np.array([0.45, 0.45, 1, 1], np.float32))
            .wind(lambda P: np.clip(P[:, 1] / 0.55, 0, 1) ** 1.5)
        )
    out.append(Piece('tuft', tf))
    return out


def mushrooms():
    cap, stem = hexc('#d9382c'), hexc('#f0e2c8')

    def cap_paint(x):
        d1, _, w = cells(x.L * V(1, 0.4, 1), 9.0, 3)
        top = sstep(0.02, 0.10, x.LN[:, 1])
        dots = sstep(0.36, 0.28, d1) * sstep(0.25, 0.45, x.LN[:, 1])
        gill = 0.75 + 0.25 * np.sin(np.arctan2(x.L[:, 0], x.L[:, 2]) * 40)
        c = mix(hexc('#ead6b4') * gill[:, None], cap * (0.75 + 0.5 * fbm(x.L, 12, 2))[:, None], top)
        return dict(col=mix(c, hexc('#fff6e6'), dots), nrm=x.N)

    out = []
    for x, z, s, a, b in ((0, 0, 1.0, 0.10, 0.0), (0.24, 0.10, 0.68, 0.18, 1.2), (-0.17, 0.18, 0.55, 0.22, 2.9)):
        R = rot(a * math.cos(b), 0, a * math.sin(b))
        st = lathe([(0.085, -0.03), (0.062, 0.05), (0.052, 0.20), (0.06, 0.27)], 7, paint=plain(stem, vary=0.35, scale=14), dens=1.2)
        cp = lathe([(0.045, 0.245), (0.15, 0.225), (0.205, 0.235), (0.20, 0.29), (0.15, 0.37), (0.075, 0.415), (0.0, 0.43)], 12, sharp=(2,), paint=cap_paint, dens=1.4)
        out += [q.move(x, 0, z, R=R, k=s) for q in (st, cp)]
    return Piece('mushrooms', out)


def fence():
    paint_ = wood(PLANK, hexc('#a97c4e'), grain=1, end=hexc('#d9b07a'), extra=lambda x, c, n: add_moss(x, c, n, *moss, sstep(0.3, 0.0, x.P[:, 1]) + sstep(0.6, 0.95, x.N[:, 1]) * 0.6, 0.75))
    out = []
    for i, x in enumerate((-0.95, 0.95)):
        p = tube([(0, -0.1, 0), (0, 0.35, 0), (0, 0.85, 0), (0, 0.98, 0)], (0.135, 0.13, 0.12, 0.085), 9, cap=(False, True))
        p.tc = None
        out.append(p.set(paint=paint_, seed=i + 1.0).move(x, 0, 0, R=rot(0.02, i * 1.3, 0.05 - 0.09 * i)))
    for i, (y, a) in enumerate(((0.34, 0.03), (0.70, -0.035))):
        q = rbox(0.17, 2.5, 0.075, 0.03, paint=paint_).set(seed=i + 5.0)
        out.append(q.move(0, y, 0.12 - 0.02 * i, R=rot(0, 0, math.pi / 2 + a)))
    return Piece('fence', out, far=0.6)


def cliff():
    return big_rock(12, 7.5, 4.6, stone(CLIFF, hexc('#a5917a'), (Tex('Moss002', 1.8), hexc('#76b53a')), 1.0, bump=1.3, con=1.1, sat=0.25, top=(0.35, 0.72), low=0.4), note='backdrop, 9 m wide')


def main():
    make_cards()
    pieces = [*trees(), *bushes(), *rocks(), *log_and_stump(), *small_plants(), mushrooms(), fence(), cliff()]
    build('w1', pieces, CELLS, W, H, REGION, (2048, 2048))


if __name__ == '__main__':
    main()
