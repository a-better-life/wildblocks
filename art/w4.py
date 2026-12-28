# w4.py: World 4, Frosty Peaks. Heavy snow, blue ice, one warm lantern.
from tree import *
import cards as K

W, H = 2048, 1536
CELLS = dict(fir_a=(0, 0, 512, 512), fir_b=(512, 0, 512, 512), frost_a=(1024, 0, 384, 512), icegrass=(1536, 0, 512, 512))
REGION = (1024, 512, 1024, 1024)
UV = cell_uv(CELLS, W, H)


def fir(seed, snow):
    """a fir branch from above, root at the bottom: thick needles, a pillow of snow along the middle"""
    s = K.Shot(seed)
    r = s.r
    base, tip = hexc('#2a7f62'), hexc('#7fcfa8')
    twigs = [((0, -0.98), math.pi / 2, 1.9, 0.0)]
    for i in range(11):
        t = 0.10 + 0.80 * i / 10
        side = -1 if i % 2 else 1
        l = 0.98 * (1 - 0.72 * t) * (0.75 + 0.35 * min(1, t * 5)) * r.uniform(0.92, 1.08)
        twigs.append(((0, -0.98 + 1.9 * t), math.pi / 2 - side * (1.12 - 0.35 * t), l, 0.02))
    for (x, y), a, l, z in twigs:
        d = (math.cos(a), math.sin(a))
        s.stem([(x, y, z), (x + d[0] * l, y + d[1] * l, z)], (0.022, 0.008), hexc('#6b4a34'))
        n = int(26 * l) + 6
        for j in range(n):
            u = j / n
            for side in (-1, 1):
                b = a - side * r.uniform(0.5, 0.95)
                k = 0.20 * (1 - 0.45 * u) * r.uniform(0.85, 1.15)
                s.leaf(
                    (x + d[0] * l * u, y + d[1] * l * u, z + r.uniform(-0.02, 0.03)),
                    b,
                    k,
                    0.034,
                    K.shade_of(r, base, 0.25),
                    'blade',
                    tilt=r.uniform(-0.2, 0.3),
                    curl=0.1,
                    fold=0.3,
                    tip=K.shade_of(r, tip),
                    veins=0.0,
                    res=(4, 3),
                )
            if r.rand() < snow and u < 0.93:
                q = (0.075 + 0.045 * r.rand()) * (1 - 0.5 * u) * (1.25 if l > 1.5 else 1.0)
                s.ball((x + d[0] * l * u + r.uniform(-0.02, 0.02), y + d[1] * l * u + r.uniform(-0.02, 0.02), z + 0.06), q, np.array([0.90, 0.94, 1.0]) * r.uniform(0.94, 1.0), (1.15, 1.15, 0.55), n=6)
    return s


def make_cards():
    fir(3, 0.42).shoot('fir_a', sun=0.9, light=0.85)
    fir(8, 0.16).shoot('fir_b', sun=0.9, light=0.85)
    K.bough(41, ['lemon', 'sage'], hexc('#8fb6da'), hexc('#fbfeff'), hexc('#6b5a5c'), L=0.24, sides=8).shoot('frost_a', 384, 512, half=(0.75, 1), sun=1.0, light=0.9)
    s = K.Shot(42)
    for i in range(40):
        t = s.r.uniform(-1, 1)
        s.leaf(
            (t * 0.42, -1.0, s.r.uniform(-0.2, 0.2)),
            math.pi / 2 - t * 0.8 + s.r.uniform(-0.12, 0.12),
            s.r.uniform(0.9, 1.9) * (1 - 0.3 * abs(t)),
            0.12,
            K.shade_of(s.r, hexc('#6f9fc4')),
            'blade',
            curl=0.05,
            fold=0.4,
            tip=K.shade_of(s.r, hexc('#f4fbff'), 0.05),
            veins=0.5,
        )
    s.shoot('icegrass', 512, 512, sun=0.8, light=0.9)


SNOW, BARK, ROCK, CLIFF = Tex('snow_02', 1.4), Tex('pine_bark', 1.1), Tex('rock_boulder_dry', 1.5), Tex('rock_face_03', 3.0)
WOOD, IRON, KNIT = Tex('rough_wood', 1.0), Tex('rust_coarse_01', 0.7), Tex('thatch_roof_angled', 0.35)
WHITE = hexc('#f2f7ff')


def pine(name, h, rad, seed, levels, note=''):
    """a storybook pine: roof upon roof of snowy branches round a fat trunk"""
    ch = [[(0, -0.1, 0, 0.34), (0, 0.3, 0, 0.24), (0, h * 0.5, 0, 0.17), (0, h * 0.93, 0, 0.05)]]
    r = np.random.RandomState(seed)
    for i in range(5):
        a = i * 1.257 + r.uniform(-0.3, 0.3)
        ch.append([(math.cos(a) * 0.14, 0.22, math.sin(a) * 0.14, 0.13), (math.cos(a) * 0.52, -0.05, math.sin(a) * 0.52, 0.05)])
    skirt = lambda x, c, n: snow_on(SNOW, (0.1, 0.6))(x, *(mix(c, WHITE, sstep(0.26, 0.05, x.P[:, 1] + 0.12 * noise(x.P, 5))), n))
    t = trunk(ch, 220, bark(ch, BARK, hexc('#7a5238'), con=1.15, extra=skirt), mat='flora', N=90).wind(lambda P: (np.clip(P[:, 1], 0, 9) / h) ** 2 * 0.35)

    def tiers(levels, dens, seed, wide=1.0):
        r = np.random.RandomState(seed)
        out = []
        for l in range(levels):
            f = l / levels
            y0 = h * (0.155 + 0.80 * f**0.94)
            R_ = rad * (1 - f) ** 0.88 + 0.16
            n = max(5, int(round((9.5 * (1 - f) ** 0.62 + 2.6) * dens)))
            some = r.permutation(n)
            for i in range(n):
                a = (i + 0.5 * (l % 2) + r.uniform(-0.16, 0.16)) / n * 6.283
                L = R_ * r.uniform(0.92, 1.08)
                d, side = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a))
                el = r.uniform(-0.02, 0.10) + f * 0.35
                path = [V(0, y0 + r.uniform(-0.03, 0.03) * h, 0) + d * (L * t_ * math.cos(el) + 0.04) + V(0, L * t_ * math.sin(el) - 0.42 * L * t_ * t_, 0) for t_ in (0, 0.5, 1.0)]
                w = np.array([0.30, 0.50, 0.36]) * max(0.34, L) * wide
                q = strip(UV['fir_a' if r.rand() < 0.65 else 'fir_b'], path, side, w, fold=0.5)
                out_ = unit(q.P * V(1, 0, 1) + d * 0.05)
                q.N = unit(out_ * 0.60 + V(0, 0.72, 0) + q.N * 0.30 * np.sign(q.N[:, 1:2] + 1e-6)).astype(np.float32)
                g = np.repeat([0.0, 0.5, 1.0], 3)
                q.shade = np.clip((0.55 + 0.45 * g) * (0.80 + 0.20 * f), 0, 1).astype(np.float32)
                q.sway = np.clip((0.15 + 0.85 * g) * (0.35 + 0.65 * f), 0, 1).astype(np.float32)
                q.piv = np.broadcast_to(path[0] + (path[1] - path[0]) * 0.3, q.P.shape).copy()
                out.append(q.set(tint=r.uniform(0.2, 0.7), rank=0.05 + 0.93 * (some[i] + r.rand()) / n, beat=(l * 0.381966 + i * 0.13) % 1))
        return out

    core = lathe([(rad * 0.60, h * 0.17), (rad * 0.33, h * 0.42), (rad * 0.08, h * 0.70), (0.0, h * 0.90)], 7, mat='flora', dens=0.3, paint=plain(hexc('#1d5a48'), vary=0.6, scale=6))
    core.set(shade=np.full(len(core.P), 0.5, np.float32), sway=0.1)  # a dark green heart, so no sky shows through
    capn = []
    for i in range(12):  # the tip: short branches that point up and hide the end of the trunk
        a, low_ = i / 7 * 6.283 + (i > 6) * 0.4, 0.07 * (i > 6)
        d = V(math.cos(a), 0, math.sin(a))
        L = 0.42
        q = strip(
            UV['fir_a'],
            [V(0, h * (0.86 - low_), 0), V(0, h * (0.86 - low_) + L * 0.55, 0) + d * (0.10 + low_), V(0, h * (0.86 - low_) + L * 1.15, 0) + d * (0.06 + low_ * 2.2)],
            np.cross(d, V(0, 1, 0)),
            (0.13, 0.15, 0.06),
            normal=unit(d + V(0, 0.8, 0)),
        )
        capn.append(q.set(sway=0.9, shade=np.full(len(q.P), 0.95, np.float32)))
    occlusion([t])
    f = t.copy().set(short=0.4, inset=0.01, twin=t)
    t.set(rank=0.62)
    return Piece(name, [f, core, *tiers(levels, 1.0, seed), *capn, t], note=note)


def ice():
    kw = dict(edge=0.45)
    a = Piece('ice1', crystals(3, 7, 1.45, 0.18, hexc('#2f7fc8'), hexc('#bfeeff'), glow=0.16, emi=hexc('#5fc8ff'), **kw), note='tall ice crystals')
    b = Piece('ice2', crystals(12, 6, 0.8, 0.14, hexc('#3f8fd0'), hexc('#d0f4ff'), glow=0.16, emi=hexc('#5fc8ff'), **kw))
    c = Piece('ice3', crystals(5, 11, 2.7, 0.34, hexc('#1f6fc0'), hexc('#b0e8ff'), glow=0.14, emi=hexc('#5fc8ff'), lean=0.75, **kw), note='big, for the edges')
    return [a, b, c]


def rocks():
    s = snow_on(SNOW, (0.18, 0.62))
    p = stone(ROCK, hexc('#7f93b4'), None, bump=1.2, con=1.15, sat=0.15, extra=s)

    def capped(seed, tris, size, **k):
        """a rock with a real pillow of snow on it"""
        f = rock_shape(seed, size, **k)
        m = float(max(size))
        base = lambda p: f(p) + 0.03 * m * 2 * (fbm(p + seed, 2.5 / m, 2) - 0.5)
        up = V(0, 0.10 * m, 0)
        snow = lambda p: smin(base(p - up), base(p - up * 1.6), 0.05) + 0.05 * m + 0.9 * np.maximum(size[1] * 0.95 - p[..., 1] + 0.10 * (noise(p, 3.2 / m * 0.5) - 0.5), 0)
        g = lambda p: np.maximum(smin(base(p), snow(p), 0.03), -0.06 - p[..., 1])
        q = mesh_sdf(g, V(-1.8 * size[0], -0.14, -1.8 * size[2]), V(1.8 * size[0], size[1] * 2.6, 1.8 * size[2]), tris, 70)
        q.F = q.F[(q.P[q.F][:, :, 1] > -0.05).any(1)]
        q.paint = p
        return q

    a, b, c = capped(3, 420, (0.62, 0.44, 0.54)), capped(17, 380, (0.56, 0.52, 0.46), lumps=4), capped(27, 300, (0.66, 0.28, 0.54), lumps=5)
    s1, s2 = capped(8, 130, (0.26, 0.19, 0.22)).move(0.55, 0, 0.34), capped(9, 110, (0.20, 0.14, 0.19)).move(-0.38, 0, 0.38)
    return [Piece('snowrock1', [a], far=0.35), Piece('snowrock2', [b], far=0.35), Piece('snowrock3', [c, s1, s2], far=0.35)]


def snowman():
    snow = plain(WHITE, vary=0.10, scale=5, tex=SNOW, bump=0.8)
    out = []
    f = union([ell((0, 0.42, 0), (0.52, 0.47, 0.50)), ell((0, 1.02, 0), (0.37, 0.35, 0.36)), ell((0, 1.48, 0.02), (0.27, 0.26, 0.26)), ell((0, 0.02, 0), (0.62, 0.10, 0.60))], 0.05)
    out.append(mesh_sdf(lambda p: np.maximum(f(p), -0.05 - p[..., 1]), (-0.8, -0.1, -0.8), (0.8, 1.9, 0.8), 460, 80, lambda p: f(p) + 0.02 * (fbm(p, 6, 2) - 0.5)).set(paint=snow))
    coal = plain(hexc('#2a2a33'), vary=0.5, scale=20)
    for x, y, z, r in (
        (-0.09, 1.55, 0.255, 0.032),
        (0.09, 1.55, 0.255, 0.032),
        (0, 1.16, 0.345, 0.034),
        (0, 1.02, 0.365, 0.034),
        (0, 0.88, 0.352, 0.034),
        *[(math.sin(a) * 0.105, 1.46 - math.cos(a) * 0.055, 0.275, 0.018) for a in (-1.0, -0.5, 0, 0.5, 1.0)],
    ):
        q = ico(0, r).set(paint=coal)
        out.append(q.move(x, y, z))
    out.append(
        tube(
            [(0, 1.49, 0.25), (0, 1.485, 0.37), (0.005, 1.475, 0.50)],
            (0.048, 0.034, 0.006),
            7,
            paint=lambda x: dict(col=hexc('#ff8a24') * (0.75 + 0.35 * sstep(0.3, 0.7, noise(x.P * V(1, 1, 9), 9)))[:, None], nrm=x.N),
        )
    )
    twig = wood(WOOD, hexc('#6f4c34'), grain=1)
    for s in (-1, 1):
        c = V(s * 0.33, 1.08, 0.02)
        out.append(tube([c, c + V(s * 0.24, 0.12, 0.05), c + V(s * 0.46, 0.34, 0.08)], (0.030, 0.024, 0.014), 5, paint=twig).set(tc=None))
        out.append(tube([c + V(s * 0.34, 0.21, 0.06), c + V(s * 0.50, 0.22, 0.12)], (0.018, 0.010), 4, paint=twig).set(tc=None))

    def knit(a, b):
        def f(x):
            u, v = x.tc[:, 0] * 46, x.tc[:, 1] * 46
            k = 0.55 + 0.45 * np.abs(np.sin(u * 1.57 + np.abs((v % 2) - 1) * 0.9))
            st = sstep(0.45, 0.55, (x.tc[:, 1] * 5.2) % 1)
            return dict(col=mix(a, b, st) * k[:, None], nrm=x.N)

        return f

    red, cream = hexc('#d8283a'), hexc('#fff2dc')
    out.append(tube([(math.sin(a) * 0.235, 1.275 + 0.012 * math.sin(a * 2), math.cos(a) * 0.235) for a in np.linspace(0, 6.283, 13)], 0.062, 6, paint=knit(red, cream)))
    for i, (x, l) in enumerate(((0.10, 0.46), (0.02, 0.36))):
        out.append(
            rbox(0.115, l, 0.035, 0.015, paint=lambda x: dict(col=mix(red, cream, sstep(0.45, 0.55, (x.L[:, 1] * 7) % 1)) * (0.6 + 0.4 * np.abs(np.sin(x.L[:, 0] * 90)))[:, None], nrm=x.N)).move(
                x + 0.02, 1.23 - l / 2, 0.325 + 0.02 * i, R=rot(-0.10, 0.1, 0.15 - 0.3 * i)
            )
        )
    hat = plain(hexc('#33405f'), vary=0.25, scale=6, tex=IRON, bump=0.3)
    R = rot(-0.08, 0, -0.14)
    out.append(
        lathe([(0.0, -0.01), (0.33, -0.015), (0.345, 0.012), (0.33, 0.035), (0.215, 0.04), (0.205, 0.32), (0.19, 0.345), (0.0, 0.35)], 14, sharp=(1, 4, 5), paint=hat).move(0.015, 1.68, 0.0, R=R)
    )
    out.append(lathe([(0.222, 0.045), (0.224, 0.12), (0.21, 0.122)], 14, paint=plain(red, vary=0.2), dens=0.7).move(0.015, 1.68, 0.0, R=R))
    out.append(lathe([(0.20, 0.335), (0.17, 0.385), (0.08, 0.41), (0.0, 0.412)], 12, paint=snow, dens=0.8).move(0.015, 1.68, 0.0, R=R))
    return Piece('snowman', out, far=0.4)


def sled():
    w = wood(WOOD, hexc('#b87a42'), grain=2, con=1.2, end=hexc('#dcb887'))
    red = wood(WOOD, hexc('#c23a2f'), grain=2, con=0.9, worn=0.5)
    out = [rbox(0.135, 0.045, 1.35, 0.016, paint=red if i in (0, 4) else w).set(seed=i + 1.0).move((i - 2) * 0.145, 0.33, -0.02 + 0.03 * (abs(i - 2) == 1)) for i in range(5)]
    for z in (-0.42, 0.40):
        out.append(rbox(0.72, 0.05, 0.075, 0.016, paint=wood(WOOD, hexc('#8a5a34'), grain=0)).move(0, 0.285, z))
        for s in (-1, 1):
            out.append(rbox(0.06, 0.26, 0.07, 0.016, paint=wood(WOOD, hexc('#8a5a34'), grain=1)).move(s * 0.30, 0.16, z))
    m = iron(IRON, hexc('#6f7787'), rust=0.25)
    for s in (-1, 1):
        path = [(s * 0.30, 0.03, -0.80), (s * 0.30, 0.025, 0.45), (s * 0.30, 0.06, 0.66), (s * 0.30, 0.19, 0.83), (s * 0.29, 0.36, 0.85), (s * 0.27, 0.44, 0.74), (s * 0.27, 0.40, 0.66)]
        out.append(tube(path, 0.030, 6, cap=(True, True), paint=m).set(tc=None))
    rope = tube(
        [(-0.28, 0.42, 0.80), (-0.16, 0.20, 1.02), (0.0, 0.06, 1.14), (0.16, 0.20, 1.02), (0.28, 0.42, 0.80)],
        0.016,
        5,
        paint=lambda x: dict(col=hexc('#e8d2a0') * (0.6 + 0.5 * np.abs(np.sin((x.tc[:, 0] + x.tc[:, 1]) * 90)))[:, None], nrm=x.N),
        dens=0.8,
    )
    pile = mesh_sdf(
        lambda p: np.maximum(union([ell((-0.08, 0.36, -0.30), (0.30, 0.10, 0.30)), ell((0.12, 0.36, 0.02), (0.22, 0.07, 0.24))], 0.06)(p), 0.35 - p[..., 1]),
        (-0.5, 0.3, -0.75),
        (0.5, 0.55, 0.4),
        90,
        60,
    )
    pile.paint = plain(WHITE, vary=0.1, tex=SNOW, bump=0.8)
    return Piece('sled', out + [rope, pile], far=0.5)


def lantern():
    m = iron(IRON, hexc('#4a5468'), rust=0.3, extra=snow_on(SNOW, (0.45, 0.8)))

    def glass(x):
        y = x.L[:, 1]
        a = np.abs(((np.arctan2(x.L[:, 0], x.L[:, 2]) / 6.2832 * 6) % 1) - 0.5) * 2
        bar = np.maximum(sstep(0.80, 0.88, a), sstep(0.028, 0.018, np.abs(y - 1.93)))
        c = mix(hexc('#ffb347'), hexc('#fff0b8'), sstep(0.30, 0.0, np.abs(y - 1.90) + 0.12 * a))
        return dict(col=mix(c, hexc('#39404f'), bar), nrm=x.N, emi=c * (1 - bar)[:, None] * 0.95)

    post = lathe([(0.24, -0.08), (0.24, 0.07), (0.15, 0.13), (0.085, 0.24), (0.065, 0.36), (0.055, 1.50), (0.095, 1.57), (0.06, 1.63), (0.12, 1.70)], 10, sharp=(1,), paint=m)
    g = lathe([(0.125, 1.70), (0.20, 2.10)], 6, paint=glass, dens=1.6)
    g.shade = np.ones(len(g.P), np.float32)
    roof = lathe([(0.27, 2.09), (0.28, 2.12), (0.16, 2.24), (0.05, 2.32), (0.0, 2.33)], 6, sharp=(1,), paint=m)
    bot = lathe([(0.10, 1.68), (0.155, 1.69), (0.155, 1.725), (0.12, 1.73)], 6, sharp=(1, 2), paint=m)
    f = union([ell((0, 2.24, 0), (0.29, 0.10, 0.29)), ell((0.01, 2.34, 0), (0.15, 0.10, 0.15))], 0.06)
    cap = mesh_sdf(lambda p: np.maximum(f(p) + 0.03 * (noise(p, 9) - 0.5), 2.145 - p[..., 1]), (-0.4, 2.05, -0.4), (0.4, 2.55, 0.4), 120, 50)
    cap.paint = plain(WHITE, vary=0.1, tex=SNOW, bump=0.8)
    foot = mesh_sdf(lambda p: np.maximum(ell((0.03, 0.0, 0.02), (0.42, 0.14, 0.38))(p) + 0.05 * (noise(p, 5) - 0.5), -0.05 - p[..., 1]), (-0.6, -0.1, -0.6), (0.6, 0.25, 0.6), 100, 50)
    foot.paint = cap.paint
    return Piece('lantern', [post, g, roof, bot, cap, foot], far=0.45, note='lamp post, the glass glows')


def plants():
    b = [(0, 0.42, 0, 0.42, 0.34, 0.40), (0.42, 0.29, 0.10, 0.32, 0.26, 0.30), (-0.40, 0.27, 0.14, 0.32, 0.25, 0.29), (0.05, 0.25, 0.34, 0.32, 0.23, 0.27)]
    near = [crown2(b, [UV['frost_a']], L=0.36, seed=5, floor=0.02, sway=(0.1, 0.6), low=0.36, droop=0.2, up=0.22, tint=(0.1, 0.4))]
    r = np.random.RandomState(4)
    for i in range(11):  # red berries, in twos and threes
        c = b[i % 4]
        a = i * 2.39996
        q = V(*c[:3]) + unit(V(math.cos(a), r.uniform(0.0, 0.9), math.sin(a))) * V(*c[3:]) * 0.99
        for k in range(2):
            e = ico(0, 0.030).set(tc=None, mat='flora', paint=plain(hexc('#e8203c'), vary=0.2), dens=0.7).move(*(q + r.uniform(-0.045, 0.045, 3)))
            near.append(e.set(sway=0.4, shade=np.full(len(e.P), 0.95, np.float32), rank=0.35 + 0.05 * i, piv=np.broadcast_to(q, e.P.shape).copy()))
    g = []
    for i, (a, k) in enumerate(((0.2, 0.28), (1.25, 0.25), (2.3, 0.27))):
        u, l = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a)) * 0.05
        g.append(
            card(UV['icegrass'], V(0, k * 0.93, 0) + l, u * k * 1.05, V(0, k, 0) + l, n=unit(V(0, 1, 0) + l * 4))
            .set(tint=0.2 + 0.1 * i, shade=np.array([0.55, 0.55, 1, 1], np.float32))
            .wind(lambda P: np.clip(P[:, 1] / 0.55, 0, 1) ** 1.5)
        )
    return [Piece('frostbush', near), Piece('icegrass', g)]


def main():
    make_cards()
    cliffp = stone(CLIFF, hexc('#8296bd'), None, bump=1.3, con=1.1, sat=0.15, extra=snow_on(Tex('snow_02', 2.4), (0.12, 0.5)))
    pieces = [
        pine('pine1', 5.2, 1.65, 3, 15, note='tall'),
        pine('pine2', 4.1, 1.45, 8, 13),
        pine('pine3', 2.7, 1.10, 14, 10, note='small'),
        *ice(),
        *rocks(),
        snowman(),
        sled(),
        lantern(),
        *plants(),
        big_rock(44, 7.0, 5.2, cliffp, n=8, name='icecliff', note='backdrop'),
    ]
    build('w4', pieces, CELLS, W, H, REGION, (2048, 2048), glow=512, power=1.8, orm=512)


if __name__ == '__main__':
    main()
