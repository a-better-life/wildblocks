"""Makes the two cloud pictures of the game. All our own work, no outside source.
usage: bake_sky.py floor|heaps [small]
floor: cloud_floor.webp, the top of a cloud sea seen from above, repeats every 72 m. r height, g open sky above it, b sunlight that gets through (sun from +x, 40 degrees up)
heaps: cloud_heaps.webp, six big clouds from the side, 3 x 2. r sunlight (sun from the left, above, a bit behind us), g sky light, b how thick"""
import sys, os, numpy as np
from numba import njit, prange
from scipy import ndimage as nd
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/sky/')
small = 'small' in sys.argv


def tile_noise(n, cells, rng, octaves=4, gain=.5):
    """smooth noise that repeats, about -1..1"""
    out = np.zeros((n, n)); amp = 1; tot = 0
    for o in range(octaves):
        c = cells * 2 ** o; g = rng.standard_normal((c, c)); k = nd.zoom(np.pad(g, 3, mode='wrap'), n / c, order=3, mode='grid-wrap', grid_mode=True); e = int(round(3 * n / c)); out += amp * k[e:e + n, e:e + n]; tot += amp * amp; amp *= gain
    return out / np.sqrt(tot)


# ---------- the cloud sea ----------
@njit(parallel=True, fastmath=True)
def domes(h, cx, cz, cy, r, P, k):
    n = h.shape[0]; s = P / n
    for j in prange(n):
        for i in range(n):
            x = (i + .5) * s; z = (j + .5) * s; v = h[j, i]
            for q in range(len(cx)):
                dx = abs(x - cx[q]); dz = abs(z - cz[q]); dx = min(dx, P - dx); dz = min(dz, P - dz); d2 = dx * dx + dz * dz; R = r[q]
                if d2 < R * R * 1.3:
                    # a round heap with a soft foot
                    t = cy[q] + (np.sqrt(R * R - d2) if d2 < R * R * .82 else R * (.4243 - (np.sqrt(d2) / R - .9055) * 2.134))
                    a = max(0., k - abs(t - v)) / k; v = max(t, v) + a * a * k * .25
            h[j, i] = v


@njit(parallel=True, fastmath=True)
def through2(h, deep, P, dx, dy, dz, far, st):
    """metres of cloud between each point of the surface and the light"""
    n = h.shape[0]; out = np.zeros_like(h); s = n / P; m = int(far / st)
    for j in prange(n):
        for i in range(n):
            y0 = h[j, i] - deep; t = 0.
            for q in range(1, m):
                d = q * st * (1 + q * .03); x = (i + d * dx * s) % n; z = (j + d * dz * s) % n; y = y0 + d * dy; a = int(x); b = int(z); u = x - a; w = z - b; a1 = (a + 1) % n; b1 = (b + 1) % n; a %= n; b %= n
                g = (h[b, a] * (1 - u) + h[b, a1] * u) * (1 - w) + (h[b1, a] * (1 - u) + h[b1, a1] * u) * w
                if g > y: t += min(1., (g - y) * 1.5) * st * (1 + q * .06)
            out[j, i] = t
    return out


def floor():
    n = 512 if small else 1024; P = 72.; rng = np.random.default_rng(11); low = tile_noise(n, 2, rng, 3, .55); wx, wz = tile_noise(n, 5, rng, 3), tile_noise(n, 5, rng, 3)
    h = np.full((n, n), -8.)
    def layer(count, r0, r1, sink, k, on=None, keep=0.):
        nonlocal h
        x, z = rng.random(count) * P, rng.random(count) * P; r = r0 + (r1 - r0) * rng.random(count) ** 1.4; i, j = (x / P * n).astype(int) % n, (z / P * n).astype(int) % n; base = nd.map_coordinates(h, [j, i], order=1); y = (low[j, i] * 2.6 - 3.6 if on is None else base) - r * sink
        ok = np.ones(count, bool) if on is None else base > on + rng.random(count) * keep; domes(h, x[ok], z[ok], y[ok], r[ok], P, k)
    layer(75, 6.5, 12., .60, 2.2); h = nd.gaussian_filter(h, n / P * .35, mode='wrap')
    layer(230, 2.6, 5.2, .66, 1.2, -5.5, 4); h = nd.gaussian_filter(h, n / P * .16, mode='wrap')
    layer(700, 1.2, 2.4, .70, .6, -4.5, 5); h = nd.gaussian_filter(h, n / P * .08, mode='wrap')
    # the wind bends everything a little, so no heap is a perfect ball
    J, I = np.mgrid[:n, :n]; h = nd.map_coordinates(h, [J + wz * n / P * .55, I + wx * n / P * .55], order=1, mode='grid-wrap')
    h = np.maximum(h, -6.6 + low * .9 + tile_noise(n, 9, rng, 3) * .35); f = tile_noise(n, 20, rng, 5, .62); h += f * .10
    a = np.radians(38); sun = 0
    for deep, k in ((.25, .35), (.8, .4), (1.8, .25)): T = through2(h, deep, P, np.cos(a), np.sin(a), 0., 26., .25); sun += k * (.6 * np.exp(-T * .75) + .4 * np.exp(-T * .2))
    sky = np.zeros_like(h); w = 0
    for el, k in ((20, .6), (45, 1.), (72, 1.)):
        for q in range(8):
            b = q * np.pi / 4 + el; e = np.radians(el); T = through2(h, .5, P, np.cos(e) * np.cos(b), np.sin(e), np.cos(e) * np.sin(b), 14., .4); sky += k * (.5 * np.exp(-T * .8) + .5 * np.exp(-T * .2)); w += k
    sky /= w; sun = nd.gaussian_filter(sun, n / P * .06, mode='wrap'); lo, hi = np.percentile(h, .3), np.percentile(h, 99.95); H = np.clip((h - lo) / (hi - lo), 0, 1); print('height', lo, hi, 'sun', np.percentile(sun, [2, 25, 50, 75, 98]), 'sky', np.percentile(sky, [2, 50, 98]))
    S = lambda v: np.clip((v - np.percentile(v, .5)) / (np.percentile(v, 99.7) - np.percentile(v, .5)), 0, 1)
    im = Image.fromarray((np.stack([H, S(sky), S(sun)], -1) * 255 + .5).astype(np.uint8)); im.save(OUT + 'cloud_floor.webp', quality=88, method=6); im.save('/tmp/sky/floor.png'); print(os.path.getsize(OUT + 'cloud_floor.webp') // 1024, 'KB')


# ---------- big clouds from the side ----------
@njit(parallel=True, fastmath=True)
def fill(D, S, sc, warp):
    nz, ny, nx = D.shape; D[:] = -9.
    for k in prange(nz):
        z = (k + .5) * sc
        for q in range(len(S)):
            X, Y, Z, r = S[q]; R = r + .03; dz = z - Z
            if abs(dz) > R: continue
            for j in range(max(0, int((Y - R) / sc)), min(ny, int((Y + R) / sc) + 1)):
                dy = (j + .5) * sc - Y
                for i in range(max(0, int((X - R) / sc)), min(nx, int((X + R) / sc) + 1)):
                    dx = (i + .5) * sc - X; d = r - np.sqrt(dx * dx + dy * dy + dz * dz); best = D[k, j, i]
                    if d > best - .02: a = max(0., .02 - abs(d - best)) / .02; D[k, j, i] = max(d, best) + a * a * .005
        for j in range(ny):
            y = (j + .5) * sc
            for i in range(nx):
                w = warp[k, j, i]; v = (D[k, j, i] + w) / .024; foot = (y - .13 - w * 1.5) / .05 # flat, soft underside
                D[k, j, i] = max(0., min(1., v)) * max(0., min(1., foot))


@njit(parallel=True, fastmath=True)
def light(D, sc, lx, ly, lz, sig):
    """how much light reaches every cell from one direction, with the soft second and third bounce"""
    nz, ny, nx = D.shape; out = np.zeros(D.shape, np.float32)
    for j in prange(ny):
        for k in range(nz):
            for i in range(nx):
                t = 0.; x = float(i); y = float(j); z = float(k); st = 1.5
                for q in range(90):
                    x += lx * st; y += ly * st; z += lz * st; st *= 1.03; a = int(x); b = int(y); c = int(z)
                    if a < 0 or b < 0 or c < 0 or a >= nx or b >= ny or c >= nz: break
                    t += D[c, b, a] * st
                    if t > 260: break
                t *= sc * sig; out[k, j, i] = .42 * np.exp(-t) + .33 * np.exp(-t * .25) + .25 * np.exp(-t * .06)
    return out


@njit(parallel=True, fastmath=True)
def look(D, L, A, sc, sig):
    nz, ny, nx = D.shape; out = np.zeros((ny, nx, 3))
    for j in prange(ny):
        for i in range(nx):
            T = 1.; l = 0.; a = 0.
            for k in range(nz - 1, -1, -1):
                d = D[k, j, i]
                if d > 0:
                    e = np.exp(-d * sc * sig * 1.0); w = T * (1 - e); l += w * L[k, j, i]; a += w * A[k, j, i]; T *= e
                    if T < .003: break
            o = 1 - T; out[ny - 1 - j, i, 0] = l / max(o, 1e-4); out[ny - 1 - j, i, 1] = a / max(o, 1e-4); out[ny - 1 - j, i, 2] = o
    return out


def heap(seed, kind):
    rng = np.random.default_rng(seed); N = 192 if small else 384; sc = 1.5 / N; S = []
    wide, tall = kind
    def grow(x, y, z, r, lvl):
        S.append((x, y, z, r))
        if lvl == 0: return
        for _ in range({3: 9, 2: 8, 1: 7}[lvl]):
            a = rng.random() * 6.283; e = np.arcsin(rng.random() * 1.15 - .15); q = r * (.36 + .2 * rng.random()); d = r * (.80 + .1 * rng.random()); X, Y, Z = x + np.cos(a) * np.cos(e) * d, y + np.sin(e) * d, z + np.sin(a) * np.cos(e) * d
            if q > .012 and Y > .16 and .05 < X < 1.45 and Y + q < .97 and Z > .1 and Z < .9: grow(X, Y, Z, q, lvl - 1)
    n = 7 + int(wide * 5)
    for i in range(n):
        u = (i + .5) / n * 2 - 1 + rng.normal() * .06; x = .75 + u * .52 * wide; hump = max(0, 1 - abs(u) ** 1.5); r = .07 + .10 * hump * (.75 + .5 * rng.random()); grow(x, .17 + r * .25, .5 + rng.normal() * .07, r, 3)
        for t in range(int(tall * hump * 3 + rng.random())): R = r * (.95 - .13 * t) * (.8 + .4 * rng.random()); grow(x + rng.normal() * .05, .22 + (t + 1) * .115 * tall + r * .3, .5 + rng.normal() * .06, R, 3)
    S = np.array(S); shape = (int(N * 2 / 3), int(N * 2 / 3), N); w = np.zeros(shape, np.float32)
    for o, (c, am) in enumerate(((14, .011), (30, .0065), (64, .0032))):
        g = rng.standard_normal((c, c, int(c * 1.5))); w += (am * nd.zoom(g, [shape[0] / c, shape[1] / c, shape[2] / int(c * 1.5)], order=1)[:shape[0], :shape[1], :shape[2]]).astype(np.float32)
    D = np.zeros(shape, np.float32); fill(D, S, sc, w); s = np.array([-.62, .62, .48]); s /= np.linalg.norm(s)
    L = light(D, sc, *s, 34.); A = np.zeros_like(L); W = 0
    for d, k in (((0, 1, 0), 1.), ((.6, .7, .3), .6), ((-.6, .7, .3), .6), ((0, .35, 1), .8), ((0, -.5, .8), .25)): v = np.array(d) / np.linalg.norm(d); A += k * light(D, sc, *v, 22.); W += k
    return look(D, L, A / W, sc, 70.)


def heaps():
    C = 256 if small else 512; o = np.zeros((C * 2 * 2 // 3 * 1, C * 3, 3)); ch = C * 2 // 3
    for i, (seed, kind) in enumerate(((3, (1., .75)), (8, (.72, 1.25)), (12, (1.05, .35)), (21, (.55, .8)), (34, (.9, 1.05)), (55, (.62, .4)))):
        im = heap(seed, kind); im = nd.zoom(im, (ch / im.shape[0], C / im.shape[1], 1), order=1); x, y = i % 3 * C, i // 3 * ch; a = im[..., 2:3]
        # the colour runs on past the edge, so soft edges never pick up black
        rgb = im[..., :2]; w = np.repeat(a, 2, -1); fill2 = nd.gaussian_filter(rgb * w, (9, 9, 0)) / np.maximum(nd.gaussian_filter(w, (9, 9, 0)), 1e-4); fill2 = np.where(nd.gaussian_filter(w, (9, 9, 0)) > 1e-3, fill2, .7); im[..., :2] = rgb * np.minimum(1, w * 3) + fill2 * (1 - np.minimum(1, w * 3)); o[y:y + ch, x:x + C] = im; print(i, im.reshape(-1, 3).max(0), flush=True)
    m = o[..., 2] > .5
    for q in range(2): lo, hi = np.percentile(o[..., q][m], [1, 99.5]); print('range', lo, hi); o[..., q] = np.clip((o[..., q] - lo) / (hi - lo), 0, 1)
    im = Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype(np.uint8)); im.save(OUT + 'cloud_heaps.webp', quality=90, method=6); im.save('/tmp/sky/heaps.png'); print(im.size, os.path.getsize(OUT + 'cloud_heaps.webp') // 1024, 'KB')


if 'floor' in sys.argv: floor()
if 'heaps' in sys.argv: heaps()
