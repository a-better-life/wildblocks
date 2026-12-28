# shared.py: the things he plays with, the same outer size as the block versions they replace.
from flora import *
import cards as K
from PIL import Image, ImageDraw, ImageFont

W, H = 1024, 512
CELLS = dict(net=(0, 0, 512, 512), straw=(512, 0, 512, 512))
UV = cell_uv(CELLS, W, H)
FONT = f'{ROOT}/fonts/lilita-one-latin-400-normal.woff2'


def make_cards():
    s = K.Shot(71)  # goal net: knotted cord
    n = 9
    for i in range(n + 1):
        t = -0.96 + 1.92 * i / n
        s.stem([(t, y, 0.02 * math.sin(y * 9 + i)) for y in np.linspace(-0.97, 0.97, 24)], 0.022, hexc('#f4f6fb'))
        s.stem([(x, t, 0.02 * math.cos(x * 9 + i)) for x in np.linspace(-0.97, 0.97, 24)], 0.022, hexc('#e6eaf4'))
        for j in range(n + 1):
            s.ball((t, -0.96 + 1.92 * j / n, 0.02), 0.036, hexc('#ffffff'), n=5)
    s.shoot('net', 512, 512, light=1.0)
    s = K.Shot(72)  # loose straw
    for i in range(150):
        x, y = s.r.uniform(-0.55, 0.55, 2)
        s.leaf(
            (x, y, s.r.uniform(-0.1, 0.2)),
            s.r.uniform(0, 6.283) if i % 3 == 0 else s.r.uniform(-0.45, 0.45) + (math.pi if i % 2 else 0),
            s.r.uniform(0.5, 0.85),
            0.045,
            K.shade_of(s.r, hexc('#c98f3c'), 0.25),
            'blade',
            tilt=s.r.uniform(-0.1, 0.2),
            curl=0.1,
            fold=0.4,
            tip=K.shade_of(s.r, hexc('#f0cf7a')),
            veins=0.0,
            res=(6, 3),
        )
    s.shoot('straw', 512, 512, sun=0.8, light=0.9)


OAK, PLANK, IRON, STONE, LEATHER = Tex('rough_wood', 1.1), Tex('raw_plank_wall', 1.0, turn=True), Tex('rust_coarse_01', 0.7), Tex('rock_boulder_dry', 1.2), Tex('fabric_leather_01', 0.4)
HONEY, DARKW, PALE = hexc('#c98a4a'), hexc('#8a5630'), hexc('#e2b27a')
GOLD, STEEL = hexc('#ffc12e'), hexc('#7d8296')


def plank(col, grain=0, **k):
    return wood(OAK, col, grain=grain, con=1.2, end=hexc('#dcb080'), **k)


def gold(x, tint=GOLD):
    c, n = tri3(x, IRON, 0.35)
    l = c.mean(1) / IRON.mean.mean()
    c = np.asarray(tint) * (0.78 + 0.22 * l + 0.25 * sstep(0.97, 0.8, np.abs(x.LN).max(1)))[:, None]
    return dict(col=c, nrm=n, rough=np.full(len(c), 0.36, np.float32), metal=np.full(len(c), 0.22, np.float32), emi=c * 0.07)


def crate_wood(c):
    return np.minimum(np.asarray(c) * 1.75, 0.95)


def crate(name, side, frame, badge, metal=None, note=''):
    """a cube 0.98 wide: four planks a side, a strong frame with a cross bar, round-headed nails"""

    def boards(x):
        a = np.abs(x.LN).argmax(1)
        h = np.where(a == 1, x.L[:, 2], x.L[:, 1])  # planks lie flat on the sides
        i = np.floor((h + 0.46) / 0.23)
        n = tri3(x, OAK, 1.1)[1]
        q = np.where(a == 0, x.L[:, 2], x.L[:, 0])
        uv = np.stack([h + i * 0.37, q + i * 1.7], 1)
        c = OAK.read(uv, x.ppm)[0]
        c = grade(c, OAK.mean, crate_wood(side), 0.35, 1.1) * (0.86 + 0.28 * ((i * 0.618) % 1))[:, None]
        gap = np.abs(((h + 0.46) / 0.23) % 1 - 0.5)
        c = c * (1 - 0.8 * sstep(0.455, 0.485, gap))[:, None] * (0.85 + 0.3 * fbm(x.L, 3, 3))[:, None]
        r = dict(col=c, nrm=n)
        if metal:
            g = gold(x, side)
            r = dict(g, emi=g['col'] * 0.22, col=g['col'] * (1 - 0.55 * sstep(0.455, 0.485, gap))[:, None])
        return r

    f = (lambda x: gold(x, frame)) if metal else plank(frame, 0)
    fy = (lambda x: gold(x, frame)) if metal else plank(frame, 1)
    out = [rbox(0.90, 0.90, 0.90, 0.02, paint=boards).move(0, 0.475, 0)]
    k = 0
    for s in (-1, 1):
        for y in (0.075, 0.875):  # rails
            out.append(rbox(0.98, 0.15, 0.10, 0.03, paint=f).set(seed=k + 1.0).move(0, y, s * 0.44))
            out.append(rbox(0.80, 0.15, 0.10, 0.03, paint=f).set(seed=k + 2.0).move(s * 0.44, y, 0, R=rot(0, 1.5708, 0)))
            k += 2
        for z in (-0.44, 0.44):
            out.append(rbox(0.13, 0.70, 0.105, 0.03, paint=fy).set(seed=k + 3.0).move(s * 0.425, 0.475, z))
            k += 1

    def emblem(x):
        r = gold(x, badge)
        on = star2(x.L[:, 0], x.L[:, 1], 0.145) * (x.LN[:, 2] > 0.5)
        r['col'] = mix(r['col'], hexc('#fff6d8') if not metal else hexc('#ffe9a0'), on)
        return r

    for s in (0, 1):
        out.append(lathe([(0.0, 0.035), (0.17, 0.035), (0.195, 0.015), (0.195, -0.03)][::-1], 14, sharp=(1,), paint=None, dens=1.3).set(tc=None).move(0, 0, 0, R=rot(1.5708, 0, 0)))
        p = out[-1]
        p.L, p.R = p.P.copy(), np.eye(3, dtype=np.float32)
        p.paint = emblem
        p.move(0, 0.475, 0.455, R=None)
        if s:
            p.move(0, 0, 0, R=rot(0, math.pi, 0))
    return Piece(name, out, far=0.35, note=note)


def chest(kind, col, metal):
    w = wood(OAK, col, grain=0, con=1.2, sat=0.25)

    def boards(x):
        r = w(x)
        g = np.abs(((x.L[:, 1] + 5) / 0.175) % 1 - 0.5)
        r['col'] = r['col'] * (1 - 0.7 * sstep(0.45, 0.48, g) * (np.abs(x.LN[:, 1]) < 0.8))[:, None]
        return r

    m = (lambda x: gold(x)) if metal else (lambda x: dict(iron(IRON, STEEL, rust=0.15)(x)))
    dark = plain(hexc('#2c1a10'), vary=0.3)
    # the box is open on top, with a dark inside and a heap of gold
    b = [rbox(1.36, 0.68, 0.10, 0.03, paint=boards).move(0, 0.35, s * 0.44) for s in (-1, 1)] + [
        rbox(0.10, 0.68, 0.84, 0.03, paint=wood(OAK, col, grain=2, con=1.2, sat=0.25)).move(s * 0.63, 0.35, 0) for s in (-1, 1)
    ]
    b += [rbox(1.24, 0.06, 0.84, 0.01, paint=dark).move(0, 0.10, 0)]
    b += [rbox(0.15, 0.73, 1.03, 0.035, paint=m).move(s * 0.50, 0.365, 0) for s in (-1, 1)] + [rbox(1.40, 0.09, 1.0, 0.03, paint=m).move(0, 0.05, 0)]
    b += [ico(1, 0.028).set(tc=None, paint=lambda x: gold(x)).move(s * 0.50, y, 0.52) for s in (-1, 1) for y in (0.2, 0.55)]
    heap = mesh_sdf(lambda p: np.maximum(ell((0.0, 0.42, 0), (0.56, 0.24, 0.38))(p) + 0.05 * (noise(p, 11) - 0.5), 0.13 - p[..., 1]), (-0.7, 0.05, -0.5), (0.7, 0.75, 0.5), 150, 60)

    def coins(x):
        d, _, k = cells(x.L * V(1, 1.6, 1), 13, 2)
        rim = sstep(0.42, 0.36, d) * sstep(0.26, 0.32, d)
        c = GOLD * (0.45 + 0.75 * sstep(0.55, 0.35, d) + 0.35 * rim)[:, None]
        jew = (k > 0.86) * sstep(0.45, 0.40, d)
        c = mix(c, hexc('#ff4b7a'), jew)
        return dict(
            col=c,
            nrm=unit(x.N + np.stack([noise(x.P, 34) - 0.5, 0 * d, noise(x.P + 5, 34) - 0.5], 1) * 0.8),
            emi=c * 0.12,
            rough=np.full(len(c), 0.35, np.float32),
            metal=np.full(len(c), 0.4, np.float32),
        )

    heap.paint = coins
    b.append(heap)

    def half(r, x0, x1, dz=0.0, seg=8):
        """half a barrel, lying along x"""
        pts = [(math.cos(a) * r, math.sin(a) * r * 0.86) for a in np.linspace(0, math.pi, seg + 1)]
        P, N, F = [], [], []
        for z, y in pts:
            n = unit(V(0, y / 0.74, z))
            P += [V(x0, y, z), V(x1, y, z)]
            N += [n, n]
        for i in range(seg):
            a = i * 2
            F += [(a, a + 1, a + 3), (a, a + 3, a + 2)]
        for x, s in ((x0, -1), (x1, 1)):
            o = len(P)
            P += [V(x, y, z) for z, y in pts] + [V(x, 0, 0)]
            N += [V(s, 0, 0)] * (seg + 2)
            F += [(o + i, o + i + 1, o + seg + 1) if s < 0 else (o + i + 1, o + i, o + seg + 1) for i in range(seg)]
        P, N, F = np.array(P), np.array(N), np.array(F)
        fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        bad = (fn * N[F].mean(1)).sum(1) < 0
        F[bad] = F[bad][:, ::-1]
        return Part(P, F, N)

    lid = [
        half(0.50, -0.69, 0.69).set(paint=boards),
        *[half(0.535, s * 0.50 - 0.08, s * 0.50 + 0.08).set(paint=m) for s in (-1, 1)],
        rbox(1.40, 0.10, 1.02, 0.03, paint=m).move(0, 0.02, 0),
        rbox(0.30, 0.34, 0.10, 0.04, paint=gold).move(0, -0.02, 0.53),
        ico(1, 0.035).set(tc=None, paint=dark).move(0, -0.01, 0.585),
        rbox(0.03, 0.08, 0.02, 0.008, paint=dark).move(0, -0.06, 0.582),
    ]
    for p in lid:
        p.move(0, 0, 0.5)
    return [Piece(kind, b, far=0.4, note='open box with gold inside. Put the lid at (0, 0.72, -0.5)'), Piece(kind + 'lid', lid, far=0.4, note='the zero point is the hinge: turn it round x to open')]


def bridge():
    a = [rbox(2.5, 0.16, 0.44, 0.045, paint=plank(HONEY)).move(0, -0.08, 0)]
    a += [ico(0, 0.03).set(paint=iron(IRON, STEEL)).move(s * 1.08, 0.004, z) for s in (-1, 1) for z in (-0.1, 0.1)]
    c = [[(0, -0.12, 0, 0.115), (0.01, 0.4, 0, 0.10), (0, 0.82, 0, 0.095)]]
    f = chain_sdf(c)
    p = mesh_sdf(f, (-0.2, -0.3, -0.2), (0.2, 1.1, 0.2), 110, 60, lambda p: f(p) + 0.012 * noise(p, 13))
    p.paint = bark(c, Tex('bark_brown_02', 0.8), hexc('#8a5c38'), None, con=1.15)
    p, top = saw(p, (0, 1, 0), 0.80, lambda x: dict(col=rings(x.P[:, 0], x.P[:, 2], hexc('#e0b478')), nrm=x.N), 1.4)

    def twist(x):
        k = 0.5 + 0.5 * np.sin((x.tc[:, 0] * 1.0 + x.tc[:, 1] * 0.9) * 95)
        return dict(col=hexc('#d9bd84') * (0.5 + 0.55 * k)[:, None], nrm=x.N)

    coil = tube([(math.cos(t) * 0.118, 0.52 + 0.022 * t / 6.283 * 2, math.sin(t) * 0.118) for t in np.linspace(0, 6.283 * 3, 25)], 0.026, 5, paint=twist, dens=0.8)
    rope = tube([(0, 0.58 - 0.10 * math.sin(math.pi * t), t - 0.5) for t in np.linspace(0, 1, 7)], 0.030, 6, paint=twist, dens=0.8)
    big = [
        rbox(0.30, 1.42, 0.30, 0.05, paint=plank(DARKW, 1)).move(0, 0.36, 0),
        rbox(0.42, 0.20, 0.42, 0.05, paint=gold).move(0, 1.13, 0),
        rbox(0.24, 0.10, 0.24, 0.05, paint=gold).move(0, 1.26, 0),
        rbox(0.35, 0.10, 0.35, 0.03, paint=gold).move(0, 0.10, 0),
    ]
    return [
        Piece('plank', a, far=0.5, note='top is at y 0, runs across the bridge'),
        Piece('ropepost', [p, top, coil], far=0.35, note='bridge corner post'),
        Piece('rope', [rope], far=0.5, note='1 m along z, hangs a little: stretch it with scale z'),
        Piece('bridgepost', big, far=0.6, note='number bridge corner, gold cap'),
    ]


def gates():
    """grumpy but harmless stone guards"""
    out = []
    moss = (Tex('Moss002', 1.0), hexc('#639f34'))
    for k, (h, y0, col, seed) in enumerate(((1.3, 0.0, '#7486b4', 3), (1.6, -0.15, '#5d6d9c', 8))):
        body = lambda p, h=h, y0=y0: sbox((0, y0 + h / 2, 0), (0.37, h / 2, 0.29), 0.13)(p) - 0.03 * (noise(p + seed, 4) - 0.5) + 0.02 * np.abs(noise(p + seed, 7) - 0.5)
        brow = lambda p: smin(body(p), sbox((0, 1.13, 0.27), (0.30, 0.055, 0.08), 0.04, rot(0, 0, 0.0))(p), 0.05)
        f = lambda p: cut(brow, sbox((0, 0.62, 0.36), (0.17, 0.028, 0.10), 0.02), 0.03)(p)
        b = mesh_sdf(f, (-0.55, y0 - 0.1, -0.5), (0.55, y0 + h + 0.1, 0.55), 420, 80)
        b.paint = stone(STONE, hexc(col), moss, 0.72, bump=1.1, con=1.1, sat=0.1, top=(0.55, 0.95), low=0.4)
        eyes = []
        for s in (-1, 1):
            eyes.append(
                ell_mesh((0.085, 0.10, 0.05))
                .set(paint=lambda x: dict(col=np.broadcast_to(hexc('#ffffff'), (len(x.P), 3)) * 0.95, nrm=x.N, emi=np.full((len(x.P), 3), 0.10, np.float32)))
                .move(s * 0.14, 0.94, 0.30)
            )
            eyes.append(
                ell_mesh((0.045, 0.055, 0.03))
                .set(
                    paint=lambda x: dict(
                        col=mix(np.broadcast_to(hexc('#171c2e'), (len(x.P), 3)), V(1, 1, 1), sstep(0.020, 0.014, np.hypot(x.L[:, 0] + 0.012, x.L[:, 1] - 0.018)) * (x.L[:, 2] > 0)), nrm=x.N
                    )
                )
                .move(s * 0.13, 0.93, 0.338)
            )
        out.append(Piece(f'gatepost{k + 1}', [b, *eyes], far=0.45, note=('short' if k == 0 else 'tall') + ' stone guard, 0.74 wide. Four of them, 0.82 apart, make a gate'))
    return out


def ell_mesh(r):
    p = ico(1)
    r = V(*r)
    q = Part(p.P * r, p.F, unit(p.N / r))
    q.L = q.P.copy()
    return q


def letters(text, w, h, size):
    im = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, size)
    x0, y0, x1, y1 = d.textbbox((0, 0), text, font=f)
    d.text(((w - x1 - x0) / 2, (h - y1 - y0) / 2), text, fill=255, font=f)
    return np.asarray(im, np.float32) / 255


def stamp(img, u, v):
    """read a small picture: u, v from 0 to 1, v down"""
    h, w = img.shape
    x, y = np.clip(u, 0, 1) * (w - 1), np.clip(v, 0, 1) * (h - 1)
    x0, y0 = np.minimum(x.astype(int), w - 2), np.minimum(y.astype(int), h - 2)
    fx, fy = x - x0, y - y0
    return (img[y0, x0] * (1 - fx) + img[y0, x0 + 1] * fx) * (1 - fy) + (img[y0 + 1, x0] * (1 - fx) + img[y0 + 1, x0 + 1] * fx) * fy


def tnt():
    word = letters('TNT', 512, 256, 190)
    r0 = 0.163

    def stick(x):  # nine paper sticks in a bundle
        c = hexc('#e2322e') * (0.80 + 0.35 * noise(x.L * V(1, 0.3, 1) + x.seed, 14))[:, None]
        top = np.abs(x.LN[:, 1]) > 0.8
        d = ln(x.L[:, [0, 2]])
        c = mix(c, hexc('#f2cfa0') * (0.8 + 0.3 * noise(x.L, 30))[:, None], top * sstep(0.135, 0.125, d))
        return dict(col=c, nrm=x.N)

    out = []
    for i in range(9):
        x, z = (i % 3 - 1) * 0.325, (i // 3 - 1) * 0.325
        out.append(lathe([(r0, 0.0), (r0, 0.945), (0.135, 0.98), (0.0, 0.98)], 8, sharp=(2,), paint=stick, dens=0.8).set(tc=None, seed=float(i)).move(x, 0, z))

    def band(x):
        a = np.abs(x.LN).argmax(1)
        s = np.sign(np.take_along_axis(x.LN, a[:, None], 1)[:, 0])
        u = np.where(a == 0, -x.L[:, 2] * s, x.L[:, 0] * s)
        k = stamp(word, u / 0.80 + 0.5, 0.5 - x.L[:, 1] / 0.40) * (a != 1)
        c = hexc('#fff3dc') * (0.86 + 0.16 * fbm(x.L, 7, 3))[:, None]
        c = mix(c, hexc('#d6a660'), sstep(0.155, 0.165, np.abs(x.L[:, 1])) * 0.9)
        return dict(col=mix(c, hexc('#2a2230'), k), nrm=x.N)

    out.append(rbox(1.0, 0.36, 1.0, 0.05, paint=band, dens=1.4).move(0, 0.49, 0))
    fuse = tube(
        [(0, 0.96, 0), (0.0, 1.06, 0), (0.05, 1.14, 0.02), (0.12, 1.17, 0.03)], 0.022, 5, paint=lambda x: dict(col=hexc('#d9c08a') * (0.6 + 0.5 * np.abs(np.sin(x.tc[:, 1] * 120)))[:, None], nrm=x.N)
    )
    spark = ico(1, 0.045).set(tc=None, paint=lambda x: dict(col=np.broadcast_to(hexc('#ffb02e'), (len(x.P), 3)), nrm=x.N, emi=np.broadcast_to(hexc('#ff8a1e'), (len(x.P), 3)))).move(0.14, 1.18, 0.035)
    return Piece('tnt', out + [fuse, spark], far=0.3, note='1 m block')


def spring():
    def pad(x):
        c = hexc('#2f9bff') * (0.88 + 0.2 * fbm(x.L, 5, 2))[:, None]
        top = x.LN[:, 1] > 0.7
        ax, az = np.abs(x.L[:, 0]), x.L[:, 2]
        up = ((np.abs(az + 0.34 - ax * 0.9) < 0.13) & (ax < 0.42)) | ((ax < 0.10) & (az > -0.3) & (az < 0.42))
        ring_ = np.abs(np.maximum(ax, np.abs(az)) - 0.68) < 0.05
        c = mix(c, hexc('#ffffff'), (up & top) * 1.0)
        c = mix(c, hexc('#ffd23f'), (ring_ & top) * 1.0)
        return dict(col=c, nrm=x.N, rough=np.full(len(c), 0.45, np.float32))

    m = iron(IRON, hexc('#6b7690'), rust=0.1)
    out = [rbox(1.7, 0.24, 1.7, 0.08, paint=m).move(0, 0.12, 0), rbox(1.7, 0.24, 1.7, 0.10, paint=pad, dens=1.1).move(0, 0.80, 0)]
    coil = tube(
        [(math.cos(t) * 0.40, 0.24 + 0.46 * t / (6.283 * 3), math.sin(t) * 0.40) for t in np.linspace(0, 6.283 * 3, 31)], 0.062, 6, paint=iron(IRON, hexc('#d8dfec'), rust=0.0, shine=0.3), dens=0.8
    )
    return Piece('spring', out + [coil, *[ico(0, 0.05).set(paint=gold).move(x * 0.68, 0.245, z * 0.68) for x in (-1, 1) for z in (-1, 1)]], far=0.4, note='jump pad, pushes to -z like the arrow')


def cannon():
    w1, w2 = plank(DARKW, 2), plank(hexc('#a5683a'), 1)
    out = [rbox(0.26, 0.42, 2.05, 0.06, paint=w1).move(s * 0.50, 0.66, -0.10) for s in (-1, 1)] + [rbox(1.24, 0.16, 0.30, 0.04, paint=plank(DARKW, 0)).move(0, 0.62, z) for z in (-0.85, 0.0, 0.70)]
    out += [rbox(0.28, 0.62, 0.42, 0.07, paint=w2).move(s * 0.60, 1.02, 0.05) for s in (-1, 1)]
    side = rot(0, 0, 1.5708)
    m = iron(IRON, hexc('#4a5070'), rust=0.12)
    for s in (-1, 1):
        for r, z in ((0.52, 0.55), (0.40, -0.85)):

            def wheel(x, r=r):
                q = ln(x.L[:, [0, 2]])
                a = np.arctan2(x.L[:, 0], x.L[:, 2])
                c = grade(tri3(x, OAK)[0], OAK.mean, hexc('#9a6236'), 0.3, 1.2)
                spoke = sstep(0.30, 0.34, np.abs(((a / 6.283 * 8) % 1) - 0.5) * 2 * np.clip(q / r * 1.6, 0.3, 1.2))
                in_ = (q < r * 0.76) & (q > r * 0.26)
                c = c * np.where(in_, 0.30 + 0.70 * (1 - spoke), 1.0)[:, None]
                tyre = q > r * 0.93
                return dict(col=mix(c, hexc('#565c74'), tyre * 1.0), nrm=x.N)

            t = 0.09
            out.append(
                lathe([(0.0, -t * 0.7), (r * 0.76, -t * 0.7), (r * 0.78, -t), (r, -t), (r, t), (r * 0.78, t), (r * 0.76, t * 0.7), (0.0, t * 0.7)], 14, sharp=(1, 2, 3, 4, 5, 6), paint=wheel, dens=0.9)
                .set(tc=None)
                .move(s * 0.90, r, z, R=side)
            )
            out.append(lathe([(0.0, -0.135), (0.10, -0.12), (0.10, 0.12), (0.0, 0.135)], 7, sharp=(1, 2), paint=gold).move(s * 0.90, r, z, R=side))
    out += [tube([(-0.92, r, z), (0.92, r, z)], 0.055, 6, paint=m) for r, z in ((0.52, 0.55), (0.40, -0.85))]
    pr = [(0.0, -1.42), (0.12, -1.36), (0.10, -1.24), (0.40, -1.10), (0.52, -0.90), (0.53, 0.0), (0.50, 0.9), (0.62, 1.20), (0.62, 1.32), (0.46, 1.36), (0.40, 1.28), (0.40, 0.80), (0.0, 0.78)]
    navy = hexc('#39457c')

    def tube_paint(x):
        c0, n = tri3(x, IRON, 0.5)
        l = c0.mean(1) / IRON.mean.mean()
        c = navy * (0.78 + 0.28 * l)[:, None]
        q, y = ln(x.L[:, [0, 2]]), x.L[:, 1]
        inside = (y > 0.75) & (q < 0.45)
        return dict(col=mix(c, hexc('#0d1020'), inside * 1.0), nrm=n, rough=np.full(len(c), 0.38, np.float32), metal=np.full(len(c), 0.35, np.float32))

    R = rot(1.5708, 0, 0)
    barrel_ = [
        lathe(pr, 15, sharp=(9, 11), paint=tube_paint, dens=0.9),
        *[lathe([(r - 0.03, y - 0.10), (r, y - 0.09), (r, y + 0.09), (r - 0.03, y + 0.10)], 15, sharp=(1, 2), paint=gold, dens=0.8) for y, r in ((-0.72, 0.60), (0.22, 0.58), (1.22, 0.645))],
    ]
    for p in barrel_:
        p.move(0, 0, 0, R=R)
    barrel_ += [
        tube([(0, 0.52, -0.95), (0, 0.72, -0.95), (0.03, 0.84, -0.96)], 0.035, 5, paint=lambda x: dict(col=np.broadcast_to(hexc('#fff0d2'), (len(x.P), 3)) * 0.9, nrm=x.N)),
        ico(1, 0.075).set(tc=None, paint=lambda x: dict(col=np.broadcast_to(hexc('#ff9a2a'), (len(x.P), 3)), nrm=x.N, emi=np.broadcast_to(hexc('#ff7a1a'), (len(x.P), 3)))).move(0.04, 0.88, -0.96),
    ]
    T = rot(-0.44, 0, 0)
    for p in barrel_:
        p.move(0, 0, 0, R=T).move(0, 1.35, 0.1)
    return Piece('cannon', out + barrel_, far=0.35, note='shoots toward +z and up')


def goal():
    white = plain(
        hexc('#f6f7fb'),
        vary=0.14,
        scale=5,
        extra=lambda x, c, n: (mix(c, hexc('#e8433f'), sstep(0.06, 0.05, np.abs(((x.P[:, 1] + 0.12) % 0.62) - 0.31) - 0.10) * (np.abs(x.P[:, 0]) > 1.1) * (x.P[:, 2] > -0.12)), n),
    )
    r = 0.085
    out = [tube([(s * 1.25, -0.06, 0), (s * 1.25, 0.8, 0), (s * 1.25, 1.62, 0), (s * 1.18, 1.70, 0), (s * 1.08, 1.72, 0)], r, 9, paint=white) for s in (-1, 1)] + [
        tube([(-1.10, 1.72, 0), (1.10, 1.72, 0)], r, 9, paint=white)
    ]
    thinp = plain(hexc('#d5dbea'), vary=0.1)
    out += [tube([(s * 1.25, 1.62, -0.03), (s * 1.25, 1.42, -0.45), (s * 1.25, 0.05, -0.85), (s * 1.25, 0.03, -0.03)], 0.030, 5, paint=thinp, dens=0.7) for s in (-1, 1)] + [
        tube([(-1.25, 0.045, -0.85), (1.25, 0.045, -0.85)], 0.030, 5, paint=thinp, dens=0.7)
    ]
    x0, y0, x1, y1 = UV['net']
    net = []

    def sheet(a, b, c, d, u0, u1, v0, v1, n):
        f = lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v)
        q = Part(
            np.array([a, b, c, d]),
            [(0, 1, 2), (0, 2, 3)],
            np.broadcast_to(V(*n), (4, 3)).copy(),
            uv=np.array([f(u0, v1), f(u1, v1), f(u1, v0), f(u0, v0)], np.float32),
            mat='flora',
            shade=np.full(4, 0.95, np.float32),
        )
        q.sway = np.full(4, 0.0, np.float32)
        net.append(q)

    for i in range(2):  # back of the net, sagging in the middle
        a, b = -1.24 + 1.24 * i, -1.24 + 1.24 * (i + 1)
        sa, sb = (0.10 if i else 0.0), (0.0 if i else 0.10)
        sheet((a, 0.05, -0.83), (b, 0.05, -0.83), (b, 1.42 - sb * 0.4, -0.45 - sb), (a, 1.42 - sa * 0.4, -0.45 - sa), 0, 1, 0, 1, (0, 0.3, 1))
        sheet((a, 1.42 - sa * 0.4, -0.45 - sa), (b, 1.42 - sb * 0.4, -0.45 - sb), (b, 1.66, -0.02), (a, 1.66, -0.02), 0, 1, 0.55, 0.9, (0, 1, 0.3))
    for s in (-1, 1):
        sheet((s * 1.24, 0.05, -0.02), (s * 1.24, 0.05, -0.83), (s * 1.24, 1.42, -0.45), (s * 1.24, 1.64, -0.02), 0, 0.65, 0, 1, (-s, 0.3, 0.3))
    return Piece('goal', out + net, far=0.5, note='2.68 wide, opens to +z. For the home island use scale 1.5')


def ball():
    ph = (1 + math.sqrt(5)) / 2
    pts = unit(np.array([q for a in (-1, 1) for b in (-ph, ph) for q in ((0, a, b), (a, b, 0), (b, 0, a))], np.float32))

    def skin(x):
        d = unit(x.L)
        k = np.sort(d @ pts.T, 1)
        e = k[:, -1]
        nei = np.argsort(d @ pts.T, 1)
        near = pts[nei[:, -1]]
        # pentagon: distance to the plane half way to each neighbour, seen from the middle of the patch
        m = np.full(len(d), 9.0, np.float32)
        for j in range(12):
            t = pts[j] - near * (near @ pts[j])[:, None]
            l = ln(t)
            ok = (l > 0.5) & ((near @ pts[j]) > 0.2)
            q = 0.335 - (d @ pts[j] - e * (near @ pts[j])) / np.maximum(l, 1e-5)
            m = np.where(ok, np.minimum(m, q), m)
        black = sstep(-0.004, 0.006, m)
        # seams between the white patches
        seam = np.abs(k[:, -1] - k[:, -2])
        line = sstep(0.022, 0.008, seam) * (1 - black) + sstep(0.020, 0.0, np.abs(m)) * 0.9
        c0, n = tri3(x, LEATHER, 0.35)
        l = c0.mean(1) / LEATHER.mean.mean()
        c = mix(hexc('#f7f8fc'), hexc('#1c2233'), black) * (0.90 + 0.10 * l)[:, None]
        return dict(col=c * (1 - 0.45 * np.clip(line, 0, 1))[:, None], nrm=n, rough=np.full(len(c), 0.5, np.float32))

    p = ico(2, 0.46).set(tc=None, paint=skin, dens=1.3)
    return Piece('ball', [p], far=0.35, note='the zero point is its middle')


def signpost():
    p = tube([(0, -0.15, 0), (0.01, 0.5, 0), (0, 1.0, 0), (0.0, 1.52, 0)], (0.085, 0.078, 0.074, 0.06), 8, cap=(False, True), paint=plank(DARKW, 1)).set(tc=None)
    prof = [(-0.56, -0.20), (0.42, -0.21), (0.66, 0.0), (0.42, 0.21), (-0.56, 0.20), (-0.50, 0.0)]
    P, N, F = [], [], []
    for s in (1, -1):
        o = len(P)
        P += [V(x, y, s * 0.045) for x, y in prof]
        N += [V(0, 0, s)] * 6
        for t in ((0, 1, 5), (1, 3, 5), (1, 2, 3), (3, 4, 5)):
            F.append(tuple(o + i for i in (t if s > 0 else t[::-1])))
    for i in range(6):
        a, b = V(*prof[i], 0), V(*prof[(i + 1) % 6], 0)
        n = unit(np.cross(b - a, V(0, 0, 1)))
        o = len(P)
        P += [a + V(0, 0, 0.045), a - V(0, 0, 0.045), b - V(0, 0, 0.045), b + V(0, 0, 0.045)]
        N += [n] * 4
        F += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
    w = plank(PALE, 0, vary=0.0)

    def board(x):
        r = w(x)
        e = np.minimum(0.20 - np.abs(x.L[:, 1]), 0.5)
        r['col'] = r['col'] * (1 - 0.45 * sstep(0.030, 0.012, np.abs(e - 0.03)) * (np.abs(x.LN[:, 2]) > 0.8))[:, None]
        return r

    b = Part(np.array(P), F, np.array(N), paint=board, dens=1.2)
    nails = [ico(0, 0.022).set(paint=iron(IRON, STEEL)).move(0, y + 1.12, 0.125) for y in (-0.1, 0.1)]
    return Piece('signpost', [p, b.move(0.0, 1.12, 0.085, R=rot(0, 0, 0.05)), *nails], far=0.6, note='arrow board to +x, 1.2 wide: put words on its front at z 0.14')


def gems():
    out = []
    for name, c1, c2 in (('gem', '#0f8fe0', '#7ff4ff'), ('gempink', '#c01f9a', '#ff9ae8'), ('gemgold', '#e07a10', '#ffe27a')):
        a, b = hexc(c1), hexc(c2)
        lv = [(0.10, 0.215, 8, 0.5), (0.175, 0.165, 8, 0.0), (0.205, 0.075, 8, 0.5), (0.0, -0.30, 1, 0)]
        P, N, F, C = [], [], [], []

        def face(pts, k):
            n = unit(np.cross(pts[1] - pts[0], pts[2] - pts[0]))
            if n @ (sum(pts) / len(pts)) < 0:
                n, pts = -n, pts[::-1]
            o = len(P)
            P.extend(pts), N.extend([n] * len(pts)), C.extend([(k, 0)] * len(pts))
            F.extend([(o, o + i, o + i + 1) for i in range(1, len(pts) - 1)])

        ring_ = lambda i: [V(math.cos((j + lv[i][3]) / 8 * 6.283) * lv[i][0], lv[i][1], math.sin((j + lv[i][3]) / 8 * 6.283) * lv[i][0]) for j in range(8)]
        A, B, D, tip = ring_(0), ring_(1), ring_(2), V(0, -0.30, 0)
        face(A, 1.0)
        for j in range(8):
            q = (j + 1) % 8
            face([A[j], A[q], B[q]], 0.85)
            face([B[j], B[q], A[j]], 0.55 + 0.25 * (j % 2))
            face([B[q], D[j], D[q]], 0.40)
            face([B[j], B[q], D[j]], 0.62)
            face([D[j], D[q], tip], 0.25 + 0.35 * (j % 2))

        def paint_(x, a=a, b=b):
            k = np.clip(x.tc[:, 0] + (noise(x.L, 13) - 0.5) * 0.35 + 0.5 * x.L[:, 1], 0, 1)
            c = mix(a, b, k)
            return dict(col=c, nrm=x.N, emi=mix(a, b, k * 0.6) * 0.38, rough=np.full(len(c), 0.16, np.float32))

        p = Part(np.array(P), F, np.array(N), paint=paint_, dens=1.6)
        p.ftc = np.array(C, np.float32)
        out.append(Piece(name, [p.set(shade=np.ones(len(p.P), np.float32))], note='the zero point is its middle'))
    f = lambda p: heart_sdf(p)
    h = mesh_sdf(f, (-0.45, -0.42, -0.2), (0.45, 0.42, 0.2), 300, 80)

    def red(x):
        sh = sstep(0.10, 0.05, np.hypot((x.L[:, 0] + 0.16) * 1.0, (x.L[:, 1] - 0.15) * 1.4)) * (x.L[:, 2] > 0)
        c = mix(hexc('#ff2f58'), hexc('#c8123c'), sstep(0.1, -0.3, x.L[:, 1]))
        c = mix(c, hexc('#ffe0e8'), sh * 0.9)
        return dict(col=c, nrm=x.N, emi=c * 0.32, rough=np.full(len(c), 0.25, np.float32))

    h.paint, h.dens, h.shade = red, 1.4, np.ones(len(h.P), np.float32)
    out.append(Piece('heart', [h], note='the zero point is its middle, 0.7 wide'))
    return out


def heart_sdf(p):
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    a = np.stack([x, y, z * 1.6], -1)
    lobe = ell((0.155, 0.115, 0), (0.19, 0.185, 0.19))(a)
    body = cone((0.13, 0.07, 0), (0.0, -0.24, 0), 0.165, 0.035)(a)
    mid = cone((0.0, 0.03, 0), (0.0, -0.22, 0), 0.15, 0.04)(a)
    return smin(smin(lobe, body, 0.05), mid, 0.05) * 0.8


def nest():
    out = []
    r = np.random.RandomState(6)
    tw = [plank(hexc(c), 0) for c in ('#b9813f', '#8f5f2e', '#d5a45c')]
    core = lathe([(0.80, -0.03), (0.90, 0.12), (0.84, 0.28), (0.70, 0.36), (0.56, 0.30), (0.36, 0.13), (0.0, 0.10)], 14, dens=0.7)

    def weave(x):
        a, y = np.arctan2(x.L[:, 0], x.L[:, 2]), x.L[:, 1]
        k = 0.5 + 0.5 * np.sin(a * 34 + 9 * noise(x.L, 4) + y * 60)
        k2 = noise(np.stack([a * 5, y * 40, ln(x.L[:, [0, 2]]) * 26], 1), 1.0)
        return dict(col=mix(hexc('#5e3c1c'), hexc('#cf9a4e'), 0.35 * k + 0.65 * k2), nrm=unit(x.N + np.stack([np.cos(a * 34), 0.8 * (k2 - 0.5), np.sin(a * 34)], 1) * 0.35))

    core.paint = weave
    out.append(core)
    for i in range(17):  # sticks woven round the rim
        a = i * 0.74
        q = 0.74 + 0.10 * math.sin(i * 2.2)
        y = 0.13 + 0.19 * ((i * 0.618) % 1)
        s = tube(
            [(math.cos(a + t) * q * (1 + 0.05 * math.cos(t * 9)), y + 0.05 * math.sin(t * 5 + i), math.sin(a + t) * q * (1 + 0.05 * math.cos(t * 9))) for t in (-0.52, 0, 0.52)],
            (0.022, 0.034, 0.016),
            4,
            paint=tw[i % 3],
            dens=0.7,
        ).set(tc=None, seed=float(i))
        out.append(s)
    for i in range(8):  # loose straw
        a = i * 0.7854 + 0.2
        d, u = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a))
        q = card(UV['straw'], d * 0.78 + V(0, 0.27, 0), u * 0.36, d * 0.22 + V(0, 0.12 * (1 if i % 2 else -0.4), 0), n=unit(d * 0.4 + V(0, 1, 0)))
        out.append(q.set(sway=0.05, shade=np.full(4, 0.95, np.float32)))
    out.append(card(UV['straw'], (0, 0.20, 0), V(0.42, 0, 0), V(0, 0, -0.42), n=V(0, 1, 0)).set(shade=np.full(4, 0.6, np.float32)))
    eggs = []
    for i, (c, sp) in enumerate((('#fff2d6', '#6cc878'), ('#b8deff', '#2f8ff0'), ('#dcc0ff', '#8f48f0'), ('#ffdf72', '#ff7a1a'))):
        c, sp = hexc(c), hexc(sp)
        n = 11
        t = np.linspace(0, math.pi, n)
        prof = [(max(0.0, math.sin(a)) * 0.43 * (1 - 0.13 * math.cos(math.pi - a) * 1.0), 0.575 - math.cos(a) * 0.575) for a in t]

        def shell(x, c=c, sp=sp, i=i):
            d, _, w = cells(x.L * V(1, 0.9, 1), 3.4, 3 + i)
            k = sstep(0.17 + 0.17 * w + 0.02, 0.17 + 0.17 * w - 0.02, d)
            sk = sstep(0.78, 0.84, noise(x.L, 26)) * 0.35
            q = mix(np.asarray(c) * (0.92 + 0.12 * fbm(x.L, 5, 2))[:, None], sp, np.clip(k * 0.92 + sk, 0, 1))
            return dict(col=q, nrm=x.N, emi=q * (0.10 if i > 1 else 0.02), rough=np.full(len(q), 0.42, np.float32))

        p = lathe(prof, 14, paint=shell, dens=1.0).set(tc=None)
        eggs.append(Piece(f'egg{i + 1}', [p], far=0.5, note=('common', 'rare', 'epic', 'legendary')[i] + ', stands on its fat end. In the nest: y 0.12'))
    return [Piece('nest', out, far=0.5), *eggs]


def flag():
    pole = tube([(0, -0.1, 0), (0, 0.9, 0), (0, 1.82, 0)], (0.06, 0.05, 0.045), 7, cap=(False, True), paint=plain(hexc('#f4f5fa'), vary=0.12)).set(tc=None)
    knob = ico(1, 0.075).set(tc=None, paint=gold).move(0, 1.86, 0)

    def cloth(x):
        k = star2(x.L[:, 0] - 0.42, x.L[:, 1] - 1.47, 0.17)
        return dict(col=mix(hexc('#ff4141') * (0.85 + 0.25 * np.sin(x.L[:, 0] * 14) ** 2)[:, None], hexc('#ffe27a'), k), nrm=x.N)

    f = lambda u, v: (0.045 + 0.80 * u, 1.75 - 0.52 * v - 0.06 * u + 0.02 * np.sin(u * 6), 0.055 * np.sin(u * 7.5) * u)
    a = surf(lambda u, v: f(u, 1 - v), 6, 2, paint=cloth).set(tc=None)
    b = flip(a)
    for q in (a, b):
        q.wind(lambda P: np.clip(P[:, 0] / 0.8, 0, 1))
        q.P = q.P + q.N * 0.006
    return Piece('flag', [pole, knob, a, b], note='check point')


def main():
    make_cards()
    pieces = [
        crate('crate', HONEY, DARKW, GOLD, note='smash box'),
        crate('goldcrate', hexc('#ffc12e'), hexc('#ffe9a0'), hexc('#ff5a3c'), metal=True),
        *chest('chest', hexc('#a9672f'), False),
        *chest('goldchest', hexc('#7d45e8'), True),
        *bridge(),
        *gates(),
        tnt(),
        spring(),
        cannon(),
        goal(),
        ball(),
        signpost(),
        *gems(),
        *nest(),
        flag(),
    ]
    build('shared', pieces, CELLS, W, H, (0, 0, 0, 0), (2048, 2048), glow=512, power=1.5, orm=1024)


if __name__ == '__main__':
    main()
