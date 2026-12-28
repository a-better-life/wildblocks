# w6.py: World 6, Starfall Station. A toy space base on a purple moon.
from alien import *
import cards as K

W, H = 2048, 1024
CELLS = dict(petal1=(0, 0, 384, 512), petal2=(384, 0, 384, 512), thread=(768, 0, 128, 512), seed=(896, 0, 128, 128), moon=(896, 128, 128, 192), startuft=(0, 512, 512, 512), spore=(512, 512, 512, 512))
REGION = (1024, 0, 1024, 1024)
UV = cell_uv(CELLS, W, H)


def make_cards():
    h = hexc
    petal('petal1', [h('#3c1080'), h('#9a2299'), h('#d9449c'), h('#ffb9dc')], h('#ffc4ee'), 3)
    petal('petal2', [h('#101a6a'), h('#3034b8'), h('#5a66e4'), h('#a9d8ff')], h('#8ff2ff'), 8)
    petal('moon', [h('#1f58d8'), h('#2f9cf4'), h('#7fe0ff'), h('#f0ffff')], h('#d8ffff'), 12, w=512, h=768, wide=0.40)
    threads('thread', h('#b89cff'), h('#8ff6ff'), 2)
    seedstar('seed', h('#2f78ee'), h('#a6dcff'), 4)
    s = K.Shot(63)
    for i in range(40):
        t = s.r.uniform(-1, 1)
        s.leaf(
            (t * 0.42, -1.0, s.r.uniform(-0.2, 0.2)),
            math.pi / 2 - t * 0.8 + s.r.uniform(-0.12, 0.12),
            s.r.uniform(0.9, 1.9) * (1 - 0.3 * abs(t)),
            0.13,
            K.shade_of(s.r, hexc('#6a3fc0')),
            'blade',
            curl=0.05,
            fold=0.4,
            tip=K.shade_of(s.r, hexc('#ff9af0')),
            veins=0.5,
        )
    s.shoot('startuft', 512, 512, sun=0.8, light=0.9)
    s = K.Shot(64)  # spiral moon plant: curled leaves with star dots
    for q in range(3):
        for i in range(7):
            a = (i + 0.5 * (q % 2)) / 7 * 6.283
            k = 0.95 - 0.26 * q
            s.leaf(
                (math.cos(a) * 0.05, math.sin(a) * 0.05, 0.1 * q),
                a,
                k,
                0.42 * k,
                K.shade_of(s.r, [hexc('#2f6fd8'), hexc('#3fa8f0'), hexc('#8fe8ff')][q], 0.08, 0.04),
                'oval',
                tilt=0.15 + 0.2 * q,
                curl=0.4,
                fold=0.3,
                tip=[hexc('#7fc8ff'), hexc('#b0f0ff'), hexc('#ffffff')][q],
                veins=0.6,
            )
    for i in range(16):
        a, q = i * 2.4, 0.25 + 0.6 * ((i + 0.5) / 16) ** 0.6
        s.ball((math.cos(a) * q, math.sin(a) * q, 0.35 - 0.3 * q), 0.03, hexc('#fff6b0'), n=5)
    s.shoot('spore', 512, 512, light=1.0)


ROCK, CLIFF, BARK, PAINT, IRON = Tex('rock_boulder_dry', 1.5), Tex('rock_face_03', 3.0), Tex('bark_willow_02', 1.2), Tex('blue_metal_plate', 1.6), Tex('rust_coarse_01', 0.7)
VIOLET = hexc('#7f6fd0')
CYAN, PINK, GOLD = hexc('#4fe8ff'), hexc('#ff6ad8'), hexc('#ffd24a')


def hull(col, extra=None, shine=0.42, metal=0.15, vary=0.18):
    """painted space metal: soft scuffs, pale worn edges"""

    def paint_(x):
        c0, n = tri3(x, PAINT, 0.35)
        l = c0.mean(1) / PAINT.mean.mean()
        c = np.asarray(col) * (0.86 + vary * (fbm(x.L + x.seed, 3, 3) - 0.5) + 0.10 * (l - 1))[:, None]
        c = c * (1 + 0.25 * sstep(0.97, 0.80, np.abs(x.LN).max(1)))[:, None]
        scuff = sstep(0.68, 0.78, fbm(x.L + x.seed + 5, 9, 3))
        c = mix(c, c * 0.62, scuff * 0.6)
        r = dict(col=c, nrm=n, rough=np.full(len(c), shine, np.float32) + 0.2 * scuff, metal=np.full(len(c), metal, np.float32), emi=np.zeros((len(c), 3), np.float32))
        return extra(x, r) if extra else r

    return paint_


WHITE, NAVY, STEEL, ORANGE = hexc('#e9e6f4'), hexc('#39407a'), hexc('#8d92b8'), hexc('#ff8a3c')


def lamp_paint(c, k=1.0):
    return lambda x: dict(col=np.broadcast_to(c, (len(x.P), 3)), nrm=x.N, emi=np.asarray(c) * (k * (0.75 + 0.35 * noise(x.L, 9)))[:, None], rough=np.full(len(x.P), 0.4, np.float32))


def bolts(pts, r=0.028, col=STEEL):
    return [ico(0, r).set(paint=hull(col)).move(*p) for p in pts]


def panels():
    def vents(x, r):
        a = (np.abs(x.L[:, 0]) < 0.30) & (x.L[:, 1] < -0.10) & (x.L[:, 1] > -0.40) & (x.L[:, 2] > 0)
        k = a * sstep(0.25, 0.35, (x.L[:, 1] * 14) % 1)
        r['col'] = r['col'] * (1 - 0.75 * k)[:, None]
        s = sstep(0.045, 0.040, np.abs(x.L[:, 1] + 0.50 - 0.0)) * (x.L[:, 2] > 0) * ((x.L[:, 0] * 6 + x.L[:, 1] * 6) % 1 > 0.5)
        r['col'] = mix(r['col'], ORANGE, s)
        return r

    a = [
        rbox(1.24, 1.24, 0.12, 0.04, paint=hull(NAVY)).move(0, 0.62, 0),
        rbox(1.08, 1.08, 0.12, 0.035, paint=hull(WHITE, vents)).move(0, 0.62, 0.05),
        rbox(0.62, 0.10, 0.05, 0.02, paint=lamp_paint(CYAN)).move(0, 0.94, 0.115),
        *bolts([(x, y, 0.115) for x in (-0.46, 0.46) for y in (0.16, 1.08)]),
    ]
    b = [
        rbox(1.0, 0.86, 0.86, 0.09, paint=hull(WHITE)).move(0, 0.45, 0),
        *[rbox(1.06, 0.13, 0.92, 0.04, paint=hull(NAVY)).move(0, y, 0) for y in (0.09, 0.81)],
        rbox(0.42, 0.34, 0.05, 0.02, paint=hull(NAVY)).move(-0.16, 0.47, 0.435),
        rbox(0.34, 0.26, 0.04, 0.015, paint=lamp_paint(hexc('#5fffb0'), 0.8)).move(-0.16, 0.47, 0.45),
        *[ico(0, 0.045).set(paint=lamp_paint(c)).move(0.24, y, 0.435) for c, y in ((PINK, 0.58), (GOLD, 0.47), (CYAN, 0.36))],
        *[rbox(0.05, 0.07, 0.30, 0.02, paint=hull(STEEL)).move(s * 0.53, 0.5, 0) for s in (-1, 1)],
    ]
    return [Piece('panel1', a, far=0.4, note='wall panel with a light'), Piece('panel2', b, far=0.4, note='space box, stands on the ground')]


def pipes():
    def bands(x, r):
        k = sstep(0.09, 0.08, np.abs(x.tc[:, 1] - x.part.tc[:, 1].max() * 0.5)) if x.part.tc is not None else 0
        r['col'] = mix(r['col'], ORANGE, k * np.ones(len(x.P)))
        return r

    ring_ = lambda y, R: lathe([(0.165, -0.05), (0.225, -0.045), (0.225, 0.045), (0.165, 0.05)], 12, sharp=(1, 2), paint=hull(STEEL, metal=0.5), dens=0.8).move(*y, R=R)
    side = rot(0, 0, 1.5708)
    a = [
        tube([(-1.0, 0.24, 0), (1.0, 0.24, 0)], 0.17, 12, cap=(True, True), paint=hull(VIOLET * 1.1, bands)),
        *[ring_((x, 0.24, 0), side) for x in (-0.95, 0.0, 0.95)],
        *[rbox(0.16, 0.12, 0.42, 0.03, paint=hull(NAVY)).move(x, 0.05, 0) for x in (-0.5, 0.5)],
    ]
    b = [
        tube([(0, -0.05, 0), (0, 0.62, 0), (0.06, 0.86, 0), (0.24, 1.04, 0), (0.48, 1.10, 0), (1.0, 1.10, 0)], 0.17, 12, cap=(False, True), paint=hull(VIOLET * 1.1)),
        ring_((0, 0.06, 0), None),
        ring_((0, 0.58, 0), None),
        ring_((0.94, 1.10, 0), side),
    ]
    wheel = tube([(math.cos(a) * 0.17, 0, math.sin(a) * 0.17) for a in np.linspace(0, 6.283, 11)], 0.03, 5, paint=hull(hexc('#ff4b5c')), dens=0.8)
    up = rot(1.5708, 0, 0)
    b += [
        wheel.move(0, 0.32, 0.30, R=up),
        tube([(0, 0.32, 0.12), (0, 0.32, 0.32)], 0.035, 6, cap=(False, True), paint=hull(STEEL)),
        *[rbox(0.32, 0.035, 0.03, 0.01, paint=hull(hexc('#ff4b5c'))).move(0, 0.32, 0.30, R=rot(0, 0, a)) for a in (0.4, 1.97)],
    ]
    glow = [lathe([(0.172, -0.05), (0.180, 0), (0.172, 0.05)], 12, paint=lamp_paint(CYAN), dens=0.8).move(x, 0.24, 0, R=side) for x in (-0.5, 0.5)]
    return [Piece('pipe1', a + glow, far=0.4, note='lies on the ground, 2 m, ends fit together'), Piece('pipe2', b, far=0.4, note='comes out of the ground, with a wheel')]


def dish():
    def ribs(x, r):
        a, q = np.arctan2(x.L[:, 0], x.L[:, 2]), ln(x.L[:, [0, 2]])
        line = sstep(0.985, 0.995, np.cos(a * 8)) + sstep(0.018, 0.010, np.abs(q - 0.55))
        r['col'] = r['col'] * (1 - 0.35 * np.clip(line, 0, 1) * (x.LN[:, 1] > 0))[:, None]
        r['col'] = mix(r['col'], ORANGE, sstep(0.92, 0.94, q))
        return r

    pr = [(0.0, 0.0), (0.35, 0.05), (0.70, 0.20), (0.98, 0.42), (1.0, 0.45), (0.97, 0.45), (0.68, 0.24), (0.34, 0.10), (0.0, 0.05)]
    bowl = lathe(pr, 20, sharp=(4, 5), paint=hull(WHITE, ribs), dens=0.8)
    arm = [tube([(math.cos(a) * 0.62, 0.20, math.sin(a) * 0.62), (0, 0.80, 0)], 0.018, 4, paint=hull(STEEL), dens=0.6) for a in (0.5, 2.6, 4.7)]
    eye = [lathe([(0, 0.70), (0.085, 0.72), (0.085, 0.84), (0.05, 0.90), (0, 0.90)], 10, sharp=(1, 2), paint=hull(NAVY)), ico(1, 0.06).set(tc=None, paint=lamp_paint(PINK)).move(0, 0.69, 0)]
    R = rot(0.85, 0, 0) @ rot(0, 0.2, 0)
    head = [q.move(0, 1.55, 0.05, R=R) for q in (bowl, *arm, *eye)]
    base = [
        lathe([(0.46, -0.05), (0.46, 0.10), (0.38, 0.17), (0.20, 0.22), (0.15, 0.9), (0.15, 1.20), (0.22, 1.24), (0.22, 1.36), (0.0, 1.38)], 12, sharp=(1, 6, 7), paint=hull(NAVY)),
        rbox(0.14, 0.50, 0.14, 0.03, paint=hull(STEEL)).move(-0.18, 1.45, -0.02),
        rbox(0.14, 0.50, 0.14, 0.03, paint=hull(STEEL)).move(0.18, 1.45, -0.02),
    ]
    return Piece('dish', head + base, far=0.4, note='looks up and to +z')


def antenna():
    m = hull(STEEL, metal=0.5)
    out = [lathe([(0.30, -0.05), (0.30, 0.10), (0.22, 0.16), (0.0, 0.17)], 10, sharp=(1,), paint=hull(NAVY))]
    for i in range(3):
        a = i * 2.0944
        out.append(tube([(math.sin(a) * 0.20, 0.1, math.cos(a) * 0.20), (math.sin(a) * 0.05, 2.45, math.cos(a) * 0.05)], 0.026, 5, paint=m, dens=0.7))
        for j in range(4):  # cross bars
            y, q = 0.45 + j * 0.52, 0.20 - 0.15 * (0.45 + j * 0.52) / 2.45
            b = a + 2.0944
            y2, q2 = y + 0.26, 0.20 - 0.15 * (0.71 + j * 0.52) / 2.45
            out.append(tube([(math.sin(a) * q, y, math.cos(a) * q), (math.sin(b) * q2, y2, math.cos(b) * q2)], 0.014, 4, paint=m, dens=0.5))
    for y, r in ((1.5, 0.26), (1.95, 0.19)):
        out.append(tube([(math.sin(a) * r, y, math.cos(a) * r) for a in np.linspace(0, 6.283, 13)], 0.022, 5, paint=hull(ORANGE), dens=0.7))
    out += [tube([(0, 2.4, 0), (0, 2.95, 0)], 0.022, 5, paint=m, dens=0.7), ico(1, 0.085).set(tc=None, paint=lamp_paint(hexc('#ff4b5c'), 1.2)).move(0, 3.0, 0)]
    return Piece('antenna', out, far=0.45, note='red light on top')


def lamp():
    out = [
        lathe([(0.24, -0.06), (0.24, 0.08), (0.16, 0.15), (0.075, 0.22), (0.06, 1.55), (0.11, 1.62), (0.11, 1.70)], 10, sharp=(1,), paint=hull(NAVY)),
        lathe([(0.11, 1.68), (0.20, 1.80), (0.215, 1.95), (0.16, 2.10), (0.0, 2.16)], 12, paint=lamp_paint(hexc('#aef4ff'), 0.9)).set(sway=0.0),
        lathe([(0.205, 1.84), (0.235, 1.86), (0.235, 1.91), (0.205, 1.93)], 12, sharp=(1, 2), paint=hull(WHITE), dens=0.8),
        lathe([(0.10, 2.13), (0.09, 2.19), (0.0, 2.24)], 8, paint=hull(ORANGE), dens=0.8),
        lathe([(0.075, 0.80), (0.095, 0.82), (0.095, 0.90), (0.075, 0.92)], 10, paint=lamp_paint(PINK), dens=0.8),
    ]
    out[1].shade = np.ones(len(out[1].P), np.float32)
    return Piece('spacelamp', out, far=0.45)


def dome():
    n = 8

    def glass(x):
        """a window onto a little garden under the glass, painted with light"""
        q = x.L
        a, y = np.arctan2(q[:, 0], q[:, 2]), q[:, 1]
        f = np.abs(((a / 6.28318 * n) % 1) - 0.5) * 2
        low = sstep(0.75, 0.15, y + 0.12 * noise(np.stack([np.cos(a) * 6, y * 5, np.sin(a) * 6], 1), 1.0))
        c = mix(mix(hexc('#2a40b0'), hexc('#5fb8f0'), sstep(0.2, 1.7, y)), hexc('#2fb070'), low * 0.9)
        shine = sstep(0.55, 0.75, np.sin(a * 4 + y * 2.2)) * sstep(0.4, 0.9, y) * 0.35
        d, _, w = cells(q, 5.5, 2)
        star = sstep(0.12, 0.05, d) * (w > 0.5)
        c = mix(mix(c, V(1, 1, 1), shine), GOLD, star)
        return dict(col=c, nrm=x.N, emi=c * (0.16 + 0.6 * star)[:, None], rough=np.full(len(c), 0.12, np.float32), metal=np.zeros(len(c), np.float32))

    R_ = 1.7
    arc = lambda t: (R_ * math.cos(t), 0.32 + R_ * 0.92 * math.sin(t))
    g = lathe([arc(t) for t in np.linspace(0, math.pi / 2, 7)], 24, paint=glass, dens=0.6)
    out = [
        g,
        lathe([(1.92, -0.06), (1.92, 0.18), (1.82, 0.30), (1.66, 0.36)], 24, sharp=(1,), paint=hull(WHITE), dens=0.6),
        lathe([(1.925, 0.05), (1.945, 0.06), (1.945, 0.12), (1.925, 0.13)], 24, paint=lamp_paint(CYAN, 0.8), dens=0.4),
        lathe([(0.30, 1.86), (0.30, 1.96), (0.16, 2.04), (0.0, 2.05)], 12, sharp=(1,), paint=hull(ORANGE), dens=0.7),
    ]
    for i in range(n):
        a = i / n * 6.28318
        out.append(
            tube([(math.sin(a) * (arc(t)[0] + 0.015), arc(t)[1] + 0.01, math.cos(a) * (arc(t)[0] + 0.015)) for t in np.linspace(0, math.pi / 2 * 0.93, 7)], 0.045, 4, paint=hull(WHITE), dens=0.5)
        )
    a = [
        rbox(0.92, 1.18, 0.44, 0.10, paint=hull(WHITE)).move(0, 0.55, 1.74),
        rbox(0.62, 0.90, 0.10, 0.05, paint=hull(NAVY)).move(0, 0.50, 1.95),
        rbox(0.34, 0.26, 0.05, 0.02, paint=lamp_paint(GOLD, 0.8)).move(0, 0.68, 2.0),
    ]
    return Piece('dome', out + a, far=0.35, note='door looks at +z')


def moonrocks():
    def pits(x, c, n):
        d, _, w = cells(x.L * V(1, 1, 1), 3.6, 5)
        k = sstep(0.34, 0.20, d) * (w > 0.45)
        rim = sstep(0.42, 0.36, d) * sstep(0.28, 0.36, d) * (w > 0.45)
        speck = sstep(0.80, 0.86, noise(x.P, 26))
        return mix(c * (1 - 0.35 * k + 0.35 * rim)[:, None], hexc('#ffc8f4'), speck * 0.7), bumpy(x, lambda p: sstep(0.38, 0.24, cells((p - x.P) @ x.R + x.L, 3.6, 5)[0]) * -1.0, 0.03) * 0.5 + n * 0.5

    p = stone(ROCK, VIOLET, None, bump=1.1, con=1.05, sat=0.1, extra=pits)
    a, b = rock(3, 420, p, (0.62, 0.45, 0.54), cuts=3), rock(16, 360, p, (0.48, 0.50, 0.45), lumps=3, cuts=2)
    out = [Piece('moonrock1', [a], far=0.35), Piece('moonrock2', [b], far=0.35)]
    for i, (seed, s, n) in enumerate(((21, (0.85, 0.42, 0.70), 5), (34, (0.55, 0.36, 0.48), 3))):
        base = rock_shape(seed, s, cuts=4)  # an island in the air: round on top, a drip of rock below
        r = np.random.RandomState(seed)
        f = union(
            [
                lambda p, base=base: base(p * V(1, 1, 1)),
                *[
                    cone((x, 0.12, z), (x * 0.7, -l, z * 0.7), w, 0.05)
                    for x, z, l, w in ((0, 0, s[0] * 1.15, s[0] * 0.50), (s[0] * 0.42, 0.1, s[0] * 0.55, s[0] * 0.27), (-s[0] * 0.40, -0.12, s[0] * 0.68, s[0] * 0.26))
                ],
            ],
            0.14,
        )
        m = mesh_sdf(lambda p: f(p) + 0.05 * (noise(p, 3.2) - 0.5), V(-1.7, -1.5, -1.7) * s[0] * 1.2, V(1.7, 1.6, 1.7) * s[0] * 1.2, 520, 90)
        m.paint = stone(ROCK, VIOLET, (Tex('Moss002', 1.0), hexc('#d85fc8')), 0.95, bump=1.1, con=1.05, sat=0.1, top=(0.35, 0.8), low=0.0, extra=pits)
        cr = crystals(seed, n, 0.62 * s[0] / 0.7, 0.085, hexc('#2f3fb8'), hexc('#4fe8ff'), glow=0.6, base_y=s[1] * 1.45)
        top = s[1] * 1.45 - (-1.35 * s[0])
        out.append(Piece(f'floatrock{i + 1}', [q.move(0, 1.45 * s[0], 0) for q in (m, *cr)], far=0.35, note='hangs in the air: lift it and let it bob'))
    return out


def trees():
    SKIN, LIGHT, PALE = hexc('#433a8c'), hexc('#36dcff'), hexc('#a8f4ff')
    # flowers: (x, y, z of the top, how it leans, how wide)
    F1 = [((0.10, 4.10, 0.00), (0.05, 1, 0.05), 1.00), ((-1.22, 3.12, 0.34), (-0.34, 1, 0.14), 0.84), ((1.24, 3.30, 0.12), (0.30, 1, 0.08), 0.86), ((0.34, 2.62, 1.06), (0.10, 1, 0.38), 0.68), ((-0.10, 3.06, -1.10), (0.0, 1, -0.32), 0.74)]
    F3 = [((0.06, 4.70, 0.02), (0.06, 1, 0.06), 0.72), ((-0.10, 3.62, 0.06), (-0.12, 1, 0.10), 1.04), ((0.98, 2.60, 0.24), (0.40, 1, 0.16), 0.66), ((-1.02, 2.36, 0.10), (-0.40, 1, 0.10), 0.58)]
    G2 = [(0.30, 3.98, 0.05, 0.52), (-0.72, 3.42, 0.22, 0.46), (1.12, 3.06, 0.10, 0.44), (0.16, 2.72, 0.92, 0.38), (-0.30, 3.00, -0.86, 0.42), (-1.18, 2.42, -0.10, 0.34)]
    cloud = lambda f: [(*(V(*p) + V(0, -0.10, 0)), R * 0.3, R * 0.2, R * 0.3) for p, _, R in f]
    out = []

    def tree(name, ch, pads, more, H, tris, note):
        paint_ = lit_bark(ch, BARK, SKIN, LIGHT, PALE, seed=len(name) + tris * 0.01)
        t = trunk(ch, tris, paint_, k=0.07, N=100, mat='flora').wind(lambda P: (np.clip(P[:, 1], 0, 9) / H) ** 2 * 0.5)
        occlusion([t])
        t.shade = np.clip(t.shade * (0.45 + 0.55 * sstep(0.1, 0.7, open_sky(t.P, t.N, pads, fat=1.0))), 0.15, 1).astype(np.float32)
        f = t.copy().set(short=0.4, inset=0.010, twin=t)
        t.set(rank=0.62)
        out.append(Piece(name, [f, t, *more], note=note))

    c1 = skeleton(3, [(0, -0.1, 0, 0.36), (0.12, 0.6, 0.02, 0.235), (0.20, 1.35, 0.05, 0.185), (-0.02, 2.2, 0.02, 0.145), (0.08, 3.2, 0.0, 0.085), (0.10, 3.95, 0.0, 0.035)], cloud(F1)[1:], reach=0.95, foot=0.24, fork=(0.30, 0.72), swing=0.30)
    tree('startree1', c1, [(*p, R * 0.9, R * 0.35, R * 0.9) for p, _, R in F1], [parasol(p, a, R, UV['petal1'], UV['thread'], 10 + i, tint=0.62 - 0.08 * i) for i, (p, a, R) in enumerate(F1)], 4.1, 620, 'five parasol flowers, pink')
    c3 = skeleton(9, [(0, -0.1, 0, 0.33), (-0.12, 0.6, 0.02, 0.215), (-0.22, 1.4, 0.05, 0.165), (0.02, 2.4, 0.04, 0.13), (-0.10, 3.5, 0.06, 0.085), (0.05, 4.6, 0.02, 0.032)], cloud(F3)[2:], reach=0.85, foot=0.22, fork=(0.26, 0.5), swing=0.30)
    tree('startree3', c3, [(*p, R * 0.9, R * 0.35, R * 0.9) for p, _, R in F3], [parasol(p, a, R, UV['petal2'], UV['thread'], 30 + i, tint=0.40 + 0.06 * i) for i, (p, a, R) in enumerate(F3)], 4.7, 560, 'flowers one above the other, blue')
    c2 = [curve([(0, -0.1, 0, 0.34), (-0.10, 0.6, 0.0, 0.22), (-0.16, 1.3, 0.04, 0.175), (0.06, 2.0, 0.05, 0.14)], 8)]
    c2 += skeleton(7, [(0, -0.1, 0, 0.34), (-0.10, 0.6, 0.0, 0.22), (-0.16, 1.3, 0.04, 0.175), (0.06, 2.0, 0.05, 0.14)], [], reach=0.90, foot=0.24)[1:]
    for i, (x, y, z, R) in enumerate(G2):  # arms that swing out and curl up into their globe
        a = V(-0.10 + 0.03 * i, 1.55 + 0.09 * (i % 3), 0.04)
        e = V(x, y - R * 0.55, z)
        d = e - a
        c2.append(curve([(*a, 0.115), (*(a + d * V(0.55, 0.20, 0.55)), 0.080), (*(a + d * V(1.02, 0.62, 1.02)), 0.055), (*e, 0.034), (x, y, z, 0.022)], 8))
    hearts = [ico(1, R * 0.26).set(tc=None, mat='flora', paint=lambda x: dict(col=np.broadcast_to(hexc('#ffe9b0'), (len(x.P), 3)), nrm=x.N, emi=np.broadcast_to(hexc('#ffc85a') * 0.9, (len(x.P), 3))), dens=0.4).move(x, y, z) for x, y, z, R in G2]
    for h in hearts:
        h.set(sway=0.85, shade=np.ones(len(h.P), np.float32))
    tree('startree2', c2, [(x, y, z, R, R, R) for x, y, z, R in G2], [*hearts, *[globe((x, y, z), R, UV['seed'], 50 + i) for i, (x, y, z, R) in enumerate(G2)]], 4.2, 620, 'globes of flying seeds')
    return out


def plants():
    g = []
    for i, (a, k) in enumerate(((0.2, 0.29), (1.25, 0.26), (2.3, 0.28))):
        u, l = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a)) * 0.05
        g.append(
            card(UV['startuft'], V(0, k * 0.93, 0) + l, u * k * 1.05, V(0, k, 0) + l, n=unit(V(0, 1, 0) + l * 4))
            .set(tint=0.3 + 0.2 * i, shade=np.array([0.5, 0.5, 1, 1], np.float32))
            .wind(lambda P: np.clip(P[:, 1] / 0.55, 0, 1) ** 1.5)
        )
    rows = []
    for i, (x, z, k) in enumerate(((0, 0, 1.0), (0.36, 0.18, 0.70), (-0.28, 0.24, 0.56))):  # open shells of light round a seed star
        rows += bloom((x, 0.03 * k, z), (0, 1, 0.10), 0.28 * k, UV['moon'], n=6, rise=0.42, curl=0.25, wide=0.66, seed=i, high=0.9, tint=0.35)
        rows += bloom((x, 0.05 * k, z), (0, 1, 0.10), 0.19 * k, UV['moon'], n=5, rise=1.0, curl=0.30, wide=0.66, seed=i + 4, high=0.9, tint=0.6)
        c, q = V(x, 0.10 * k, z), 0.085 * k
        rows.append(dict(path=np.stack([c - V(0, 0, q), c + V(0, 0.01, 0), c + V(0, 0, q)]), side=np.broadcast_to(V(1, 0, 0), (3, 3)), up=np.broadcast_to(V(0, 1, 0), (3, 3)), half=np.full(3, q), cell=UV['seed'], mid=c - V(0, 1, 0), shade=np.ones(3), sway=np.zeros(3), tint=0.5))
    return [Piece('startuft', g), Piece('starflower', [sheet(rows)], note='glowing blue moon plant')]


def main():
    make_cards()
    cl = stone(CLIFF, hexc('#6f5fc0'), (Tex('Moss002', 1.8), hexc('#c850b8')), 0.95, bump=1.3, con=1.1, sat=0.1, top=(0.4, 0.75), low=0.2)
    back = big_rock(66, 7.0, 4.8, cl, name='starcliff', note='backdrop with crystals')
    r = np.random.RandomState(2)
    for i, (x, y, z, k) in enumerate(((-2.4, 1.1, 1.3, 1.1), (1.2, 0.3, 1.9, 1.3), (2.9, 1.0, 1.0, 0.9))):
        back.parts += [q.move(x, y, z) for q in crystals(20 + i, 5, 1.2 * k, 0.17 * k, hexc('#5a1a9a') if i % 2 else hexc('#1f2f9f'), PINK if i % 2 else CYAN, glow=0.55, dens=0.6, base_y=-0.35)]
    pieces = [
        Piece('starcrystal1', crystals(3, 7, 1.45, 0.18, hexc('#1f2f9f'), CYAN, glow=0.6), note='cyan'),
        Piece('starcrystal2', crystals(8, 6, 0.95, 0.15, hexc('#5a1a9a'), PINK, glow=0.6), note='pink'),
        Piece('starcrystal3', crystals(5, 9, 2.6, 0.33, hexc('#2f1f9f'), hexc('#a86aff'), glow=0.5, lean=0.75), note='big, violet'),
        *panels(),
        *pipes(),
        dish(),
        antenna(),
        lamp(),
        dome(),
        *moonrocks(),
        *trees(),
        *plants(),
        back,
    ]
    glow = dict(startuft=lambda c, y: c * (0.45 * sstep(0.8, 0.0, y))[..., None], spore=lambda c, y: c * 0.45, petal1=glow_of('petal1'), petal2=glow_of('petal2'), moon=lambda c, y: glow_of('moon')(c, y) * 0.6, thread=glow_of('thread'), seed=glow_of('seed'))
    build('w6', pieces, CELLS, W, H, REGION, (2048, 2048), glow=1024, power=1.6, orm=1024, flora_glow=glow)


if __name__ == '__main__':
    main()
