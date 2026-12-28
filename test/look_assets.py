"""Bakes the outside pictures (CC0, Poly Haven and ambientCG) into the small files the game loads.
usage: python3 -I test/look_assets.py cachedir [world numbers]
The cache folder holds the downloads: acg_NAME/, ph_NAME/ (1K maps) and NAME.hdr (2K skies)."""
import os, sys, json, glob
import numpy as np
from PIL import Image
import cv2

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1]
ONLY = [int(a) for a in sys.argv[2:]] or list(range(6))

# world -> four layers: ground, second ground, path, cliff. (source, target colour, how much of the photo's own contrast to keep)
LAYERS = [
    [('acg_Grass005', '#78b043', 1.0), ('ph_forrest_ground_01', '#8ea04e', 0.8), ('ph_dirt_floor', '#d3a26c', 0.95), ('ph_cliff_side', '#a8703f', 0.85)],
    [('acg_Ground088', '#f0d8a8', 0.5, 0.9), ('acg_Ground061', '#f1d9a9', 1.4, 0.8), ('acg_Ground054', '#cfac79', 1.2), ('acg_Rock061', '#d8b98a', 0.8, 0.7)],
    [('acg_Moss003', '#2f6f62', 0.8), ('ph_forrest_ground_01', '#46706a', 0.7), ('acg_Ground103', '#7d749a', 0.9), ('acg_Rock064', '#56526e', 0.8)],
    [('acg_Snow010A', '#e9f1fa', 1.0), ('acg_Snow014', '#d9e4f2', 0.5), ('acg_Ice002', '#abd2ea', 0.4), ('acg_Rock023', '#8ba6c9', 0.95)],
    [('acg_Rock050', '#5b4f55', 0.9), ('ph_burned_ground_01', '#5e4744', 0.7), ('acg_Ground048', '#a06a4c', 0.8), ('acg_Rock022', '#4a3d43', 0.9)],
    [('acg_MetalPlates017A', '#a9abc6', 0.22), ('ph_moon_01', '#8d88a6', 1.6), ('acg_MetalPlates016A', '#c4bdd6', 0.24), ('acg_Rock058', '#4d4b70', 0.9)],
]
# world -> sky picture, the middle of the slice we look at (degrees), brightness, colour push
SKIES = [
    ('kloofendal_48d_partly_cloudy_puresky', 200, 1.0, (1.03, 1.0, 0.98)),
    ('kloofendal_38d_partly_cloudy_puresky', 300, 1.0, (0.96, 1.02, 1.03)),
    ('rogland_clear_night', 210, 1.0, (0.62, 0.62, 1.5)),
    ('belfast_sunset_puresky', 90, 1.0, (1.06, 0.95, 1.12)),
    ('evening_road_01_puresky', 180, 1.0, (1.6, 0.62, 0.42)),
    None,
]
SUN = [(-10, 9.5, 4), (10, 10, 4), (-8, 11, 3), (-10, 7, 3), (-9, 8, 3), (9, 10, 4)]  # the same directions as WORLDS[].sun
BOUNCE = ['#8aa35a', '#e2cb9c', '#3d6a78', '#dfe6f2', '#e0602a', '#77759c']  # light coming back up from the ground


def srgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def enc(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def lum(c): return c @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def pick(d, key):
    f = [x for x in glob.glob(f'{CACHE}/{d}/*') if key in x]
    a = np.asarray(Image.open(f[0]).convert('RGB'), np.float32) / 255
    return np.concatenate([a, a], 0) if a.shape[1] == a.shape[0] * 2 else a  # some pictures are twice as wide as high: lay them twice


def layer(src, target, keep, grey=0.0):
    """Move the photo to our colour, keep its detail. Take out the big slow blotches, they show as tiling. grey: how much of the photo's own colour goes."""
    c = lin(pick(src, 'Color')); c = c * (1 - grey) + lum(c)[..., None] * grey; t = lin(srgb(target)); m = c.reshape(-1, 3).mean(0)
    k = 1024 // 5 | 1; pad = np.pad(c, ((256, 256), (256, 256), (0, 0)), 'wrap')
    slow = cv2.GaussianBlur(pad, (0, 0), 90)[256:-256, 256:-256]; c = c / (0.35 + 0.65 * lum(slow)[..., None] / lum(m)) * 1.0
    m = c.reshape(-1, 3).mean(0); r = np.power(np.maximum(c / m, 1e-3), keep); r /= r.reshape(-1, 3).mean(0)
    out = np.minimum(t * r, 1.0); out *= t / np.maximum(out.reshape(-1, 3).mean(0), 1e-4)
    return enc(out)


def normal(src, size=512):
    n = pick(src, 'NormalGL')[..., :2] * 2 - 1; h = pick(src, 'Displacement').mean(-1)
    lo, hi = np.percentile(h, 1), np.percentile(h, 99); h = np.clip((h - lo) / max(hi - lo, 1e-3), 0, 1)
    p = np.dstack([n * 0.5 + 0.5, h]); p = cv2.resize(p.astype(np.float32), (size, size), interpolation=cv2.INTER_AREA)
    return (np.clip(p, 0, 1) * 255 + 0.5).astype(np.uint8)


def ground(w):
    os.makedirs(f'{HERE}/assets/tex/w{w}', exist_ok=True); tot = 0
    for name, (src, target, keep, *more) in zip('abpc', LAYERS[w]):
        f = f'{HERE}/assets/tex/w{w}/{name}'; c = (layer(src, target, keep, *more) * 255 + 0.5).astype(np.uint8)
        Image.fromarray(c).save(f + '.webp', quality=78, method=6); Image.fromarray(normal(src)).save(f + 'n.jpg', quality=86, subsampling=0, optimize=True)
        a, b = os.path.getsize(f + '.webp'), os.path.getsize(f + 'n.jpg'); tot += a + b; print(f'  w{w} {name} {src} colour {a // 1024} KB, shape {b // 1024} KB')
    print(f'w{w} ground {tot // 1024} KB')


def hdr(name): return cv2.imread(f'{CACHE}/{name}.hdr', cv2.IMREAD_UNCHANGED)[..., ::-1].astype(np.float32)


def sample(img, az, el):
    H, W = img.shape[:2]; x = ((az / (2 * np.pi)) % 1) * W; y = np.clip((0.5 - el / np.pi) * H - 0.5, 0, H - 1)
    return cv2.remap(np.concatenate([img, img[:, :8]], 1), x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR)


AZ, LO, HI = 64, -2, 40  # the slice of sky the camera can ever see, in degrees
def sky(w):
    """The part of the sky in front of the camera, squeezed into 8 bits: value = (light / 2.5) ^ (1/2.2)."""
    if not SKIES[w]: return
    name, mid, k, tint = SKIES[w]; img = hdr(name); W, H = 1536, 512
    az = np.radians(mid + np.linspace(-AZ, AZ, W)); el = np.radians(np.linspace(HI, LO, H)); az, el = np.meshgrid(az, el); s = sample(img, az, np.maximum(el, np.radians(0.3)))
    med = np.percentile(lum(s), 60); s = s / med * 0.62 * k * np.array(tint, np.float32)
    if w in (2, 4): l = lum(s)[..., None]; s = np.maximum(s, 0); s = s * np.power(np.maximum(l, 1e-4) / 0.6, 0.35)
    c = np.power(np.clip(s, 0, 2.5) / 2.5, 1 / 2.2); f = f'{HERE}/assets/sky/s{w}.webp'
    Image.fromarray((c * 255 + 0.5).astype(np.uint8)).save(f, quality=84, method=6); print(f'w{w} sky {os.path.getsize(f) // 1024} KB, horizon', (enc(s[-30:].reshape(-1, 3).mean(0)) * 255).astype(int))


def light():
    """All six light probes in one file: 64 x 32 RGBE each. The sun itself is taken out, the game has its own."""
    out = b''
    for w in range(6):
        W, H = 64, 32; u, v = np.meshgrid((np.arange(W) + 0.5) / W, (np.arange(H) + 0.5) / H); az = (u - 0.5) * 2 * np.pi; el = (0.5 - v) * np.pi
        if SKIES[w]:
            name, mid, k, tint = SKIES[w]; img = cv2.resize(hdr(name), (256, 128), interpolation=cv2.INTER_AREA); up = img[:64]; sy, sx = np.unravel_index(np.argmax(lum(cv2.GaussianBlur(up, (0, 0), 2))), up.shape[:2])
            img = np.minimum(img, np.percentile(lum(up), 97)); sun = np.arctan2(SUN[w][2], SUN[w][0]); s = sample(img, az - sun + (sx + 0.5) / 256 * 2 * np.pi, el) * np.array(tint if w != 3 else (1.02, 1.05, 0.98), np.float32)
        else:
            d = np.dstack([np.cos(el) * np.cos(az), np.sin(el), np.cos(el) * np.sin(az)]); g = np.clip(d[..., 1], 0, 1)[..., None]
            s = np.array([0.72, 0.7, 1.1]) * (0.5 + 0.7 * g) + np.array([1.6, 0.5, 1.3]) * np.exp(-((az[..., None] - 2.4) ** 2) * 1.6) * (1 - g) + np.array([0.2, 1.1, 1.5]) * np.exp(-((az[..., None] + 1.2) ** 2) * 1.6) * (1 - g)
        s = s.astype(np.float32); cosw = np.cos(el); upw = np.clip(np.sin(el), 0, 1) * cosw; e = (lum(s) * upw).sum() / upw.sum(); s /= e  # a flat floor gets light 1
        b = lin(srgb(BOUNCE[w])) * (1.6 if w == 4 else 1.5); mix = np.clip(-el / 0.35 + 0.25, 0, 1)[..., None]; s = s * (1 - mix) + b * mix
        m = s.max(-1); ex = np.ceil(np.log2(np.maximum(m, 1e-6))); r = np.dstack([np.clip(s / 2 ** ex[..., None] * 256, 0, 255), ex + 128]).astype(np.uint8); out += r.tobytes()
        print('light', w, 'sky up', np.round(s[2].mean(0), 2), 'side', np.round(s[14].mean(0), 2), 'down', np.round(s[-2].mean(0), 2))
    open(f'{HERE}/assets/sky/light.bin', 'wb').write(out)


def surfaces():
    """Wood, stone, leaves, grain for blocks and props: only lighter and darker around the block's own colour (128 = no change)."""
    os.makedirs(f'{HERE}/assets/tex/m', exist_ok=True)
    for name, src, keep, grey in (('wood', 'acg_Wood049', 1.25, 0.5), ('stone', 'acg_Rock050', 0.8, 0.7), ('leaf', 'acg_Moss003', 0.7, 0.6), ('grain', 'acg_Ground054', 1.6, 0.8)):
        c = lin(pick(src, 'Color')); slow = cv2.GaussianBlur(np.pad(c, ((256, 256), (256, 256), (0, 0)), 'wrap'), (0, 0), 90)[256:-256, 256:-256]; c = c / np.maximum(slow, 1e-3)
        r = np.power(np.maximum(cv2.resize(c, (512, 512), interpolation=cv2.INTER_AREA), 1e-3), keep); r = r * (1 - grey) + lum(r)[..., None] * grey; r /= r.reshape(-1, 3).mean(0)
        f = f'{HERE}/assets/tex/m/{name}.webp'; Image.fromarray((np.clip(r / 2, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f, quality=80, method=6); print(name, os.path.getsize(f) // 1024, 'KB')


os.makedirs(f'{HERE}/assets/sky', exist_ok=True)
if len(sys.argv) < 3: surfaces()
for w in ONLY: ground(w); sky(w)
light()
