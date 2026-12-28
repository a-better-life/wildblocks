# alien.py: the trees of Starfall Station. Smooth dark trunks with veins of light, parasols made of see-through fan petals with
# glowing ribs, threads of light under the rim, and seed globes like giant dandelions. All pictures here are drawn with numbers, no photos.
from tree import *
import os

TAU = 2 * math.pi


def keep(name, col, al, nor, emi):
    """store a drawn card the way cards.py stores a photographed one, plus its glow"""
    os.makedirs(f'{WORK}/cards', exist_ok=True)
    a = np.clip(al, 0, 1)[..., None]
    f = f'{WORK}/cards/{name}'
    cv2.imwrite(f + '.png', (np.concatenate([srgb(col)[..., ::-1], a], 2) * 255 + 0.5).astype(np.uint8))
    cv2.imwrite(f + '_n.png', (np.concatenate([(nor * 0.5 + 0.5)[..., ::-1], np.ones_like(a)], 2) * 255 + 0.5).astype(np.uint8))
    np.save(f + '_e.npy', emi.astype(np.float16))


def glow_of(name):
    def f(c, y):
        e = np.load(f'{WORK}/cards/{name}_e.npy').astype(np.float32)
        return cv2.resize(e, c.shape[1::-1], interpolation=cv2.INTER_AREA)

    return f


def petal(name, cols, vein, seed=1, w=768, h=1024, wide=0.38):
    """a fan like a ginkgo leaf: ribs that fork again and again, a pale rim that glows, soft bands of colour. cols: foot, heart, body, rim"""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    X, Y = (x + 0.5 - w / 2) / h * 2.0, (h - y - 0.5) / h * 2.0  # foot at the bottom middle, 2 long
    X, Y = X / 1.97, Y / 1.97
    r, th = np.hypot(X, Y), np.arctan2(X, Y)
    ph = th / wide
    n = lambda s, k=0.0: fbm(np.stack([X * s + k, Y * s + seed, np.full_like(X, seed * 0.7)], -1).reshape(-1, 3), 1.0, 3).reshape(h, w)
    end = 0.955 - 0.035 * np.cos(ph * math.pi * 2.0) ** 2 * (np.abs(ph) < 1) - 0.060 * np.exp(-((ph / 0.10) ** 2)) - 0.10 * np.abs(ph) ** 3
    side = 1.0 - 0.16 * sstep(0.45, 0.0, r) - 0.02 * np.sin(r * 26)
    d = np.minimum((end - r), (side - np.abs(ph)) * wide * r)  # how far inside the edge
    al = sstep(-0.0016, 0.0016, d) * (np.abs(ph) < 1.02)
    # ribs: 16 at the rim, joined two by two on the way down
    best = np.full((h, w), 9.0, np.float32)
    forks = [0.0, 0.16, 0.36, 0.60, 2.0]
    for i in range(16):
        c = [((i >> (4 - k)) + 0.5) / 2**k * 2 - 1 for k in range(5)]
        p = np.full_like(r, c[0])
        for k in range(1, 5):
            p = p + (c[k] - c[k - 1]) * sstep(forks[k - 1], forks[k - 1] + 0.24, r)
        best = np.minimum(best, np.abs(ph - p * 0.94) * wide * r)
    rib = np.exp(-((best / (0.0085 - 0.0040 * r)) ** 2))
    soft = np.exp(-((best / 0.026) ** 2))
    k = np.clip(r + (n(5) - 0.5) * 0.16, 0, 1)
    c = mix(mix(cols[0], cols[1], sstep(0.02, 0.34, k)), cols[2], sstep(0.30, 0.78, k))
    rim = np.exp(-((np.maximum(d, 0) / 0.020) ** 2)) * sstep(0.25, 0.55, r)
    halo = np.exp(-((np.maximum(d, 0) / 0.085) ** 2)) * sstep(0.35, 0.8, r)
    c = c * (0.80 + 0.40 * n(9, 4))[..., None] * (1 - 0.16 * soft * (1 - rib))[..., None]
    c = mix(mix(c, cols[3], halo * 0.38), cols[3], np.maximum(rim * 0.8, rib * 0.45))
    dots, _, who = cells(np.stack([X * 15, Y * 15, np.full_like(X, seed)], -1).reshape(-1, 3), 1.0, seed)
    star = (sstep(0.16, 0.08, dots) * (who > 0.62)).reshape(h, w) * sstep(0.5, 0.75, r)
    c = mix(c, vein, star)
    e = np.asarray(vein)[None, None] * (rib * (0.46 - 0.22 * r) + star * 0.9)[..., None] + np.asarray(cols[3])[None, None] * (rim * 0.42 + halo * 0.07)[..., None] + c * 0.07
    up = cv2.GaussianBlur(soft, (0, 0), 3) * 0.05
    gx, gy = np.gradient(up, axis=1) * 60, np.gradient(up, axis=0) * 60
    nor = unit(np.stack([-gx, gy, np.ones_like(gx)], -1))
    keep(name, np.clip(c, 0, 1).astype(np.float32), al, nor.astype(np.float32), e * al[..., None])


def threads(name, col, bead, seed=1, w=256, h=1024):
    """three soft threads that hang down (top of the picture is where they are tied), with beads of light"""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    X, Y = (x + 0.5) / w, (y + 0.5) / h
    r = np.random.RandomState(seed)
    al, c, e = np.zeros((h, w), np.float32), np.zeros((h, w, 3), np.float32), np.zeros((h, w, 3), np.float32)
    for i, (x0, l) in enumerate(((0.22, 0.70), (0.52, 0.94), (0.80, 0.58))):
        line = x0 + 0.045 * np.sin(Y * 7 + i * 2.1) * Y
        a = sstep(0.030, 0.018, np.abs(X - line)) * (Y < l)
        al = np.maximum(al, a)
        t = np.clip(Y / l, 0, 1)
        c = np.where(a[..., None] > 0, mix(col, bead, t * 0.6), c)
        e = np.where(a[..., None] > 0, np.asarray(bead) * (0.25 + 0.5 * t)[..., None], e)
        for q in range(4):
            yb = l * (0.34 + 0.22 * q)
            R = 0.016 + 0.011 * q
            xb = x0 + 0.045 * math.sin(yb * 7 + i * 2.1) * yb
            g = np.hypot((X - xb) * w / h, Y - yb)
            m = sstep(R, R * 0.86, g)
            al = np.maximum(al, m)
            k = (1 - g / R).clip(0, 1)[..., None]
            c = np.where(m[..., None] > 0.02, mix(bead, V(1, 1, 1), 0) * 0.8 + 0.2 * k, c)
            e = np.where(m[..., None] > 0.02, np.asarray(bead) * (0.7 + 0.8 * k), e)
    keep(name, np.clip(c, 0, 1).astype(np.float32), al, np.broadcast_to(V(0, 0, 1), c.shape).astype(np.float32), e)


def seedstar(name, col, tip, seed=1, w=512, h=512):
    """one flying seed from above: a star of soft feathers round a point of light"""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    X, Y = (x + 0.5 - w / 2) / (w / 2) / 0.95, (y + 0.5 - h / 2) / (h / 2) / 0.95
    r, a = np.hypot(X, Y), np.arctan2(X, Y)
    n = 10
    f = ((a / TAU * n + 0.06 * np.sin(r * 5 + seed)) % 1) - 0.5
    ray = np.abs(f) / n * TAU * r
    half = 0.120 * np.maximum(np.sin(np.pi * np.clip(r, 0, 1) ** 1.25), 0) ** 0.7  # slim at the heart, full near the end, round tip
    barb = 0.008 * (0.5 + 0.5 * np.sin(r * 46))
    al = np.maximum(sstep(0.012, -0.004, ray - half + barb) * (r < 0.98), sstep(0.27, 0.24, r))
    k = sstep(0.1, 0.95, r)
    c = mix(col, tip, k) * (0.86 + 0.28 * np.exp(-((ray / 0.02) ** 2)))[..., None]
    core = np.exp(-((r / 0.13) ** 2))
    c = mix(c, V(1.0, 0.95, 0.75), core)
    e = c * (0.05 + 0.16 * k)[..., None] + V(1.0, 0.85, 0.5) * core[..., None] * 0.8
    keep(name, np.clip(c, 0, 1).astype(np.float32), al, np.broadcast_to(V(0, 0, 1), c.shape).astype(np.float32), e * al[..., None])


def parasol(top, axis, R, cell, thread, seed, n=10, sway=0.7, tint=0.5):
    """a flower that opens downwards like an umbrella: a wide ring of fan petals, a smaller one on top, threads of light under the rim"""
    r = np.random.RandomState(seed)
    ax = unit(V(*axis))
    e1 = unit(np.cross(ax, V(0.31, 0.1, 0.94)))
    e2 = np.cross(ax, e1)
    top, beat, out = V(*top), 0.05 + 0.9 * r.rand(), []
    turn = r.uniform(0, 6)
    for ring, (k, m, lift, rank0) in enumerate(((1.0, n, 0.0, 0.05), (0.62, n - 3, 0.10, 0.42))):
        for i in range(m):
            a = turn + ring * 0.4 + (i + r.uniform(-0.10, 0.10)) / m * TAU
            d = e1 * math.cos(a) + e2 * math.sin(a)
            l = R * k * r.uniform(0.93, 1.07)
            s = np.linspace(0, 1, 5)
            fall = 0.74 if ring == 0 else 0.50
            path = top + ax * (R * lift + 0.012 * (i % 2)) + d * (l * np.sin(s * 1.32) / math.sin(1.32))[:, None] + ax * (l * (-fall * s**1.9 + 0.17 * s**7))[:, None]  # the tips curl up again
            T = unit(np.gradient(path, axis=0))
            side = np.broadcast_to(np.cross(ax, d), path.shape)
            up = unit(np.cross(T, side))
            up = up * np.sign(up @ ax)[:, None]
            w = l * math.tan(math.pi / m) * 1.28
            out.append(dict(path=path, side=side, up=up, half=np.full(5, w), cup=0.24, cell=cell, mid=top - ax * R * 0.5, shade=(0.34 + 0.66 * sstep(0.05, 0.6, s)) * (0.86 if ring == 0 else 1.0),
                            sway=np.clip(sway + 0.25 * s, 0, 1), tint=np.clip(tint + r.uniform(-0.14, 0.14), 0, 1), rank=rank0 + 0.07 * r.rand() + (0.25 * r.rand() if ring else 0), beat=beat))
    for i in range(5):
        a = turn + (i + 0.5) / 5 * TAU + r.uniform(-0.3, 0.3)
        d = e1 * math.cos(a) + e2 * math.sin(a)
        l = R * r.uniform(0.85, 1.25)
        p0 = top + d * R * r.uniform(0.62, 0.84) - ax * R * 0.26
        path = p0 + V(0, -1, 0) * (l * np.linspace(0, 1, 3))[:, None]
        fc = V(math.cos(a * 1.7), 0, math.sin(a * 1.7))
        out.append(dict(path=path, side=np.broadcast_to(fc, path.shape), up=np.broadcast_to(unit(d + V(0, 0.5, 0)), path.shape), half=np.full(3, l * 0.125), cell=thread, hangs=1, mid=top, shade=np.full(3, 0.9), sway=np.array([sway, 0.9, 1.0]),
                        tint=0.5, rank=0.22 + 0.13 * i, beat=beat))
    return sheet(out)


def globe(c, R, cell, seed, n=30, sway=0.85):
    """a round cloud of flying seeds. every one is a small star on the skin of the ball"""
    r = np.random.RandomState(seed)
    c, beat, out = V(*c), 0.05 + 0.9 * r.rand(), []
    order = r.permutation(n)
    for i, d in enumerate(fib(n)):
        d = unit(d + r.uniform(-0.10, 0.10, 3))
        o = unit(d + r.uniform(-1, 1, 3) * 0.42)  # every seed looks a little its own way
        u = unit(np.cross(o, unit(r.uniform(-1, 1, 3))) + 1e-5)
        v = np.cross(o, u)
        k = R * r.uniform(0.30, 0.50)
        q = c + d * R * r.uniform(0.78, 1.10)
        path = np.stack([q - v * k - o * k * 0.22, q, q + v * k - o * k * 0.22])
        out.append(dict(path=path, side=np.broadcast_to(u, path.shape), up=np.broadcast_to(o, path.shape), half=np.full(3, k), cup=0.24, cell=cell, mid=c, soft=0.8, shade=np.full(3, 0.56 + 0.44 * (d[1] * 0.5 + 0.5)), sway=np.full(3, sway),
                        tint=r.uniform(0.05, 0.40), rank=0.04 + 0.9 * order[i] / n, beat=beat))
    p = sheet(out)
    p.piv = np.broadcast_to(c, p.P.shape).copy()  # far away the stars sink into the ball's heart
    p.still = False
    return p


def lit_bark(ch, tex, dark, glow, pale, moss=None, seed=0):
    """dark smooth bark with veins of light that wind up the trunk and fade into the branches"""
    base = bark(ch, tex, dark, moss, 0.5, bump=0.7, con=0.9, sat=0.15)
    at = bark_frame(ch, 1.0)

    def f(x):
        q = base(x)
        uv, _, _ = at(x.Q)
        a = np.arctan2(x.Q[:, 2], x.Q[:, 0])
        wob = (fbm(x.Q + seed, 2.6, 3) - 0.5) * 2.2
        out = np.zeros(len(a), np.float32)
        for k, (turns, wide) in enumerate(((1.0, 0.050), (-1.0, 0.030), (2.0, 0.026))):
            line = np.abs(((uv[:, 1] * 0.62 * turns + uv[:, 0] * 1.0 + wob * 0.32 + k * 0.37) % 1) - 0.5)
            live = sstep(0.40, 0.62, noise(x.Q * V(1, 0.6, 1) + 5 * k + seed, 2.1))
            out = np.maximum(out, sstep(wide, wide * 0.25, line) * live)
        d, _, who = cells(x.Q, 7.0, 3)
        out = np.maximum(out, sstep(0.17, 0.09, d) * (who > 0.70) * 0.9)
        low = np.clip(1.12 - x.Q[:, 1] * 0.16, 0.45, 1)
        q['col'] = mix(q['col'] * (0.75 + 0.5 * sstep(-0.3, 0.9, x.N[:, 1]))[:, None], pale, out * 0.8)
        q['emi'] = np.asarray(glow) * (out * low * 0.95)[:, None]
        return q

    return f
