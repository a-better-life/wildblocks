"""Makes the picture the sea is drawn with: assets/tex/sea.jpg. Nothing is downloaded, all of it is worked out here.
red: light nets on the sand, from rays bent by a wavy surface. green: foam lace. A high threshold leaves thin threads, a low one fills the holes.
blue: soft sand ripples, seen under the water. All three repeat without a seam.
usage: python3 test/sea_assets.py"""
import os
import numpy as np, cv2
from scipy.spatial import cKDTree
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'tex', 'sea.jpg'); N = 512


def down(a, n=N): return cv2.resize(a.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA)
def soft(a, s): p = int(s * 5) + 2; return cv2.GaussianBlur(np.pad(a.astype(np.float32), p, 'wrap'), (0, 0), s)[p:-p, p:-p]


def noise(n, F, octaves, seed, gain=.5):
    """soft noise that repeats"""
    r = np.random.default_rng(seed); out = np.zeros((n, n)); amp = 1
    for o in range(octaves):
        f = F << o; g = r.random((f, f)); g = np.pad(g, ((0, 1), (0, 1)), 'wrap'); u = np.arange(n) / n * f; i = u.astype(int); a = u - i; a = a * a * a * (a * (a * 6 - 15) + 10)
        t = g[i][:, i] * (1 - a) + g[i][:, i + 1] * a; b = g[i + 1][:, i] * (1 - a) + g[i + 1][:, i + 1] * a; out += amp * (t * (1 - a[:, None]) + b * a[:, None]); amp *= gain
    return (out - out.min()) / (out.max() - out.min())


def nets(seed=4):
    """Light nets: send light straight down through small waves and count where it lands."""
    M, n = 3072, 1024; r = np.random.default_rng(seed); u = (np.arange(M) + .5) / M; X, Y = np.meshgrid(u, u); gx = np.zeros((M, M), np.float32); gy = gx.copy()
    for k in range(34):
        m = 2.2 + 9 * r.random() ** 1.5; a = r.random() * 2 * np.pi; kx, ky = round(np.cos(a) * m), round(np.sin(a) * m); l = np.hypot(kx, ky)
        if l < 1.5: continue
        A = 1 / l ** 1.75; c = (A * np.cos(2 * np.pi * (kx * X + ky * Y) + r.random() * 6.28)).astype(np.float32); gx += c * kx; gy += c * ky
    s = np.sqrt((gx ** 2 + gy ** 2).mean()); D = .030 / s; hx = ((X + gx * D) % 1 * n).ravel(); hy = ((Y + gy * D) % 1 * n).ravel()
    img = np.zeros(n * n); i, j = np.floor(hx - .5).astype(int), np.floor(hy - .5).astype(int); a, b = hx - .5 - i, hy - .5 - j
    for di, dj, w in ((0, 0, (1 - a) * (1 - b)), (1, 0, a * (1 - b)), (0, 1, (1 - a) * b), (1, 1, a * b)): img += np.bincount(((j + dj) % n) * n + (i + di) % n, w, n * n)
    img = down(soft(img.reshape(n, n) / (M * M / n / n), .8)); print('nets', np.percentile(img, [1, 25, 50, 75, 95, 99]))
    return np.clip((np.log2(img + .25) + 1.6) / 4.2, 0, 1)


def lace(seed=9):
    """Foam: round holes of very different size with thin walls between them."""
    n = 1024; r = np.random.default_rng(seed); C, R = [], []; tries = 0
    for rad, many in ((.052, 16), (.036, 42), (.024, 120), (.015, 330), (.0088, 900), (.005, 1900)):
        for _ in range(many * 9):
            if many <= 0: break
            c = r.random(2); q = rad * r.uniform(.75, 1.2)
            if C:
                d = np.abs(np.array(C) - c); d = np.minimum(d, 1 - d); 
                if (np.hypot(d[:, 0], d[:, 1]) < np.array(R) + q * .92).any(): continue
            C.append(c); R.append(q); many -= 1
    C, R = np.array(C), np.array(R); print('holes', len(C)); u = (np.arange(n) + .5) / n; X, Y = np.meshgrid(u, u)
    wx, wy = noise(n, 9, 3, 1) - .5, noise(n, 9, 3, 2) - .5; P = np.dstack([(X + wx * .03) % 1, (Y + wy * .03) % 1]).reshape(-1, 2)
    d, k = cKDTree(C, boxsize=1).query(P, k=28); e = d - R[k]; near = np.argmin(e, 1); d1 = e[np.arange(len(e)), near]; r1 = R[k][np.arange(len(e)), near]; e.sort(1); wall = (e[:, 1] - e[:, 0]).reshape(n, n); d1 = d1.reshape(n, n); r1 = r1.reshape(n, n)
    thin = np.exp(-(wall / .0062) ** 1.1); fill = np.clip(1 + d1 / r1, 0, 1.25)  # 0 in the middle of a hole, 1 at its rim
    v = .55 * fill ** 1.6 + .5 * thin; v = v * (.62 + .6 * noise(n, 6, 5, 7)) + .16 * (noise(n, 40, 3, 8) - .5); v = down(soft(v, 1.0)); lo, hi = np.percentile(v, [.5, 99.7]); v = np.clip((v - lo) / (hi - lo), 0, 1)
    o = np.argsort(np.argsort(v.ravel())).reshape(N, N) / v.size  # rank: a threshold of 0.7 leaves exactly 30 percent foam
    return .35 * v + .65 * o


def ripples(seed=3):
    """Low ridges the waves leave on the sea floor: they run side by side, split and join."""
    n = 1024; u = (np.arange(n) + .5) / n; X, Y = np.meshgrid(u, u); a = noise(n, 3, 4, seed) - .5; b = noise(n, 5, 3, seed + 1) - .5; f = 2 * np.pi * (Y * 17 + X * 2 + a * 5.5)
    h = np.sin(f + b * 5) ; h = (.5 + .5 * h) ** 1.4; h = h * (.35 + .65 * noise(n, 4, 3, seed + 5)) + .3 * noise(n, 24, 4, seed + 7); h = down(soft(h, 1.5)); return (h - h.min()) / (h.max() - h.min())


a, b, c = nets(), lace(), ripples(); im = (np.dstack([a, b, c]) * 255 + .5).astype(np.uint8); Image.fromarray(im).save(OUT, quality=88, subsampling=0, optimize=True); print(os.path.getsize(OUT) // 1024, 'KB')
if os.environ.get('SEE'): Image.fromarray(np.hstack([im[..., k] for k in range(3)] + [((im[..., 1] > 150) * 255).astype(np.uint8), ((im[..., 1] > 205) * 255).astype(np.uint8)])).save(os.environ['SEE'])
