# leaves.py: cuts single leaves and fern fronds out of Poly Haven's scanned plants (CC0) and stands them upright.
# Every leaf becomes one small picture (stem at the bottom, tip at the top) in WORK/leaf/<set>.png. cards.py photographs them in bunches.
import cv2, json, os
import numpy as np
from kitlib import WORK, fetch, bleed

SRC = f'{WORK}/leaf'
# set name -> (scan, picture keys, which loose parts to take as (x, y) on a 0..1 picture)
SETS = dict(
    laurel=('island_tree_01', 'leaves_diff', 'leaves_alpha', [(0.08, 0.2), (0.25, 0.2), (0.58, 0.2), (0.75, 0.2), (0.28, 0.8), (0.49, 0.8)]),
    lemon=('periwinkle_plant', 'Diffuse', 'opacity', [(0.27, 0.16), (0.67, 0.105), (0.46, 0.88), (0.76, 0.88), (0.67, 0.7), (0.66, 0.315)]),
    nettle=('shrub_01', 'Diffuse', 'Alpha', [(0.58, 0.18), (0.81, 0.23), (0.34, 0.6), (0.82, 0.54)]),
    heart=('shrub_03', 'Diffuse', 'Alpha', [(0.41, 0.24), (0.53, 0.47)]),
    sage=('shrub_04', 'Diffuse', 'Alpha', [(0.18, 0.2), (0.28, 0.77), (0.43, 0.79), (0.59, 0.78)]),
    fern=('fern_02', 'Diffuse', 'Alpha', [(0.18, 0.5), (0.39, 0.35), (0.79, 0.45)]),
)
SIZE = (256, 512)
TURN = dict(nettle=[0], heart=[0, 1], fern=[0, 1, 2])  # these came out upside down
THIN = dict(heart=25)  # scan scraps: how wide a brush cleans them


def pics(scan, col, alpha):
    j = json.load(open(fetch(f'https://api.polyhaven.com/files/{scan}', f'{SRC}/{scan}.json')))
    out = []
    for k, tail in ((col, 'diff'), (alpha, 'alpha')):
        q = (j[k].get('2k') or j[k]['1k'])
        kind = 'png' if tail == 'alpha' and 'png' in q else 'jpg' if 'jpg' in q else 'png'
        out.append(cv2.imread(fetch(q[kind]['url'], f'{SRC}/{scan}_{tail}.{kind}'), 1 if tail == 'diff' else 0))
    a = out[1]
    return out[0], a if a.shape == out[0].shape[:2] else cv2.resize(a, out[0].shape[1::-1])


def upright(col, a):
    """turn one cut-out so that its stem is at the bottom, and fit it into a picture"""
    ys, xs = np.nonzero(a > 128)
    p = np.stack([xs, ys], 1).astype(np.float32)
    c = p.mean(0)
    _, _, vt = np.linalg.svd((p - c)[:: max(1, len(p) // 4000)], full_matrices=False)
    d = vt[0]
    t, s = (p - c) @ d, (p - c) @ np.array([-d[1], d[0]])
    q = np.linspace(t.min(), t.max(), 21)
    wide = np.array([np.ptp(s[(t >= q[i]) & (t <= q[i + 1])]) if ((t >= q[i]) & (t <= q[i + 1])).any() else 0 for i in range(20)])
    # the stem end stays thin for longer than the tip
    stem_low = np.cumsum(wide)[4] < np.cumsum(wide[::-1])[4]
    if not stem_low:
        d, t = -d, -t
    c = c + d * (t.max() + t.min()) / 2
    ang = np.arctan2(d[1], d[0])  # d points from the stem to the tip
    h, w = np.ptp(t) / 2 * 1.01, np.abs(s).max() * 1.04
    W, H = SIZE
    # picture axes: up = toward the tip
    up = np.array([np.cos(ang), np.sin(ang)])
    rt = np.array([-up[1], up[0]])
    M = np.array([[rt[0] * w / (W / 2), -up[0] * h / (H / 2), 0], [rt[1] * w / (W / 2), -up[1] * h / (H / 2), 0]], np.float32)
    M[:, 2] = c - M[:, :2] @ np.array([W / 2, H / 2])
    k = lambda im, f: cv2.warpAffine(im, M, (W, H), flags=f | cv2.WARP_INVERSE_MAP)
    # shrink first when the scan is much finer than our picture
    al = k(cv2.GaussianBlur(a, (0, 0), 0.8), cv2.INTER_LINEAR)
    co = k(col, cv2.INTER_AREA)
    return co, al, float(w / h)


def make(name):
    f = f'{SRC}/{name}.png'
    if os.path.exists(f) and os.path.exists(f'{SRC}/{name}.json') and not os.environ.get('FRESH'):
        return
    scan, ck, ak, spots = SETS[name]
    col, a = pics(scan, ck, ak)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 128).astype(np.uint8), connectivity=8)
    out, wide = [], []
    for x, y in spots:
        X, Y = int(x * a.shape[1]), int(y * a.shape[0])
        near = lab[max(0, Y - 60) : Y + 60, max(0, X - 60) : X + 60]
        ids, cnt = np.unique(near[near > 0], return_counts=True)
        i = ids[np.argmax([st[k, 4] for k in ids])]
        m = np.where(cv2.dilate((lab == i).astype(np.uint8), np.ones((3, 3))) > 0, a, 0).astype(np.uint8)
        if name != 'fern':  # scraps the scan left on the rim
            m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (THIN.get(name, 9),) * 2))
        c = bleed(col.astype(np.float32), m > 128).astype(np.uint8)
        co, al, w = upright(c, m)
        q = np.dstack([co, al])
        out.append(q[::-1, ::-1] if len(out) in TURN.get(name, ()) else q)
        wide.append(w)
    cv2.imwrite(f, np.hstack(out))
    json.dump(dict(n=len(out), wide=wide), open(f'{SRC}/{name}.json', 'w'))


def info(name):
    make(name)
    return f'{SRC}/{name}.png', json.load(open(f'{SRC}/{name}.json'))


if __name__ == '__main__':
    rows = []
    for k in SETS:
        im = cv2.imread(info(k)[0], -1).astype(np.float32)
        a = im[..., 3:] / 255
        im = im[..., :3] * a + 200 * (1 - a)
        im = cv2.resize(im, None, fx=200 / im.shape[0], fy=200 / im.shape[0], interpolation=cv2.INTER_AREA)
        c = np.full((200, 1250, 3), 90, np.uint8)
        c[:, : im.shape[1]] = im[:, :1250]
        cv2.putText(c, k, (1100, 30), 0, 0.7, (255, 255, 255), 2)
        rows.append(c)
    cv2.imwrite('/tmp/trees/leaves.jpg', np.vstack(rows))
