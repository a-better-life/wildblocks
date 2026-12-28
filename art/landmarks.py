# landmarks.py: the seven big one-off models (art/src/*.glb, made for us) become light, clean kit files.
# usage: landmarks.py [name ...]. Each texel looks up the nearest point of the big model: colour, bump and glow come from there.
import sys
from tree import *
from PIL import Image
import cards as K

TEX = 1024


def load_big(name):
    """points, triangles, soft normals, uv per corner and the colour picture (linear) of the big model"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f'{ROOT}/art/src/{name}.glb')
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in bpy.context.scene.objects:
        o.select_set(o in obs)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.data.transform(o.matrix_world)
    nt = o.data.materials[0].node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')

    def pic(sock):
        """the picture behind a socket, walking back through helper nodes"""
        q = [l.from_node for l in b.inputs[sock].links]
        while q:
            n = q.pop()
            if n.type == 'TEX_IMAGE':
                w, h = n.image.size
                a = np.empty(w * h * 4, np.float32)
                n.image.pixels.foreach_get(a)
                return a.reshape(h, w, 4)[::-1, :, :3].copy()
            q += [l.from_node for i in n.inputs for l in i.links]

    col, bump = pic('Base Color'), pic('Normal')
    v, t, uv = from_blender(o, True)
    v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)  # Blender axes to game axes
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return v, t, uv, lin(col), None if bump is None else bump * 2 - 1


def weld(v, t):
    """join points that sit on the same spot. gives the light mesh its topology back"""
    _, ix, inv = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True)
    t = inv.reshape(-1)[t]
    return v[ix], t


def soft_normals(v, t):
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    n = np.zeros_like(v)
    for i in range(3):
        np.add.at(n, t[:, i], fn)
    return unit(n).astype(np.float32)


def seen(v, t):
    """which triangles can be seen from anywhere outside"""
    bv = BVHTree.FromPolygons(v.tolist(), t.tolist())
    c = v[t].mean(1)
    n = unit(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]))
    D = fib(40)
    ok = np.zeros(len(t), bool)
    for i in range(len(t)):
        p = c[i] + n[i] * 0.003
        for d in D[(D @ n[i]) > 0.08]:
            if bv.ray_cast(p.tolist(), d.tolist(), 4.0)[0] is None:
                ok[i] = True
                break
    return ok


def islands(t, n):
    """the loose parts of a mesh: a number for every triangle"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components

    a = np.concatenate([t[:, 0], t[:, 1]])
    b = np.concatenate([t[:, 1], t[:, 2]])
    return connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)), directed=False)[1][t[:, 0]]


def look_up(P, N, big):
    """for many points: the nearest place on the big model that faces the same way"""
    v, t, uv, col, bump, n = big
    bv = BVHTree.FromPolygons(v.tolist(), t.tolist())
    fn = unit(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]))
    k = np.zeros(len(P), np.int64)
    hit = np.empty((len(P), 3), np.float32)
    PL, NL = P.tolist(), N.tolist()
    for i in range(len(P)):
        q, _, j, _ = bv.find_nearest(PL[i])
        if fn[j] @ N[i] < 0.15:  # the back of a thin wall: look along the normal instead
            a = bv.ray_cast((P[i] + N[i] * 0.012).tolist(), (-N[i]).tolist(), 0.03)
            if a[0] is not None and fn[a[2]] @ N[i] > 0.1:
                q, j = a[0], a[2]
        k[i], hit[i] = j, q
    a, b, c = v[t[k, 0]], v[t[k, 1]], v[t[k, 2]]
    e1, e2, p = b - a, c - a, hit - a
    d11, d12, d22 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1)
    d = np.maximum(d11 * d22 - d12 * d12, 1e-18)
    w1 = np.clip((d22 * (p * e1).sum(1) - d12 * (p * e2).sum(1)) / d, 0, 1)
    w2 = np.clip((d11 * (p * e2).sum(1) - d12 * (p * e1).sum(1)) / d, 0, 1)
    w0 = np.clip(1 - w1 - w2, 0, 1)
    W = np.stack([w0, w1, w2], 1)
    W /= W.sum(1, keepdims=True)
    st = np.einsum('ij,ijk->ik', W, uv[k])
    nn = unit(np.einsum('ij,ijk->ik', W, n[t[k]]))
    h, w = col.shape[:2]
    m = 4096
    pad = (-len(P)) % m
    X, Y = [np.pad(q.astype(np.float32), (0, pad)).reshape(-1, m) for q in (np.mod(st[:, 0], 1) * w - 0.5, (1 - np.mod(st[:, 1], 1)) * h - 0.5)]
    rd = lambda im: cv2.remap(im, X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP).reshape(-1, 3)[: len(P)]
    c = rd(col)
    if bump is not None:  # the big model's own fine bumps, turned into its space
        du, dv = uv[k][:, 1] - uv[k][:, 0], uv[k][:, 2] - uv[k][:, 0]
        det = du[:, 0] * dv[:, 1] - du[:, 1] * dv[:, 0]
        det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
        T = unit((e1 * dv[:, 1:2] - e2 * du[:, 1:2]) / det)
        B = unit((e2 * du[:, :1] - e1 * dv[:, :1]) / det)
        b = rd(bump)
        nn = unit(nn * np.maximum(b[:, 2:3], 0.2) + T * b[:, :1] + B * b[:, 1:2])
    return c, nn


def make(name, height, yaw, tris, tune=None, drop=None, glow=None, sink=0.0, tilt=None, extra=None, far=1700, note='', keep_loose=True, bare=None):
    v, t, uv, col, bump = load_big(name)
    R = rot(0, math.radians(yaw), 0)
    v = v @ R.T
    if tilt is not None:
        v = v @ tilt.T
    lo, hi = v.min(0), v.max(0)
    k = height / (hi[1] - lo[1]) / (1 - sink)
    v = (v - V((lo[0] + hi[0]) / 2, lo[1] + (hi[1] - lo[1]) * sink, (lo[2] + hi[2]) / 2)) * k
    v = v.astype(np.float32)
    log(name, len(t), 'triangles, size', np.round((hi - lo) * k, 2), 'bump picture', bump is not None)
    vw, tw = weld(v, t)
    good = (tw[:, 0] != tw[:, 1]) & (tw[:, 1] != tw[:, 2]) & (tw[:, 0] != tw[:, 2])
    keep = np.ones(len(t), bool) & good
    part = islands(tw, len(vw))
    c = vw[tw].mean(1)
    for i in np.unique(part):  # crumbs that hang in the air
        m = part == i
        s = vw[tw[m]].reshape(-1, 3)
        if m.sum() < 60 and ln(s.max(0) - s.min(0)) < 0.05 * height:
            keep &= ~m
        elif drop and drop(s.min(0), s.max(0), int(m.sum())):
            keep &= ~m
            log('  dropped a loose part', np.round(s.min(0), 2), np.round(s.max(0), 2), int(m.sum()))
    if bare:  # leaves of the big model that ours will replace
        h_, w_ = col.shape[:2]
        c_ = np.mod(uv.mean(1), 1)
        gone = bare(c, srgb(col[((1 - c_[:, 1]) * h_).astype(int).clip(0, h_ - 1), (c_[:, 0] * w_).astype(int).clip(0, w_ - 1)]))
        log('  leaves taken off', int(gone.sum()))
        keep &= ~gone
    if sink:
        keep &= ~(vw[tw][:, :, 1].max(1) < -0.05)  # what is under the ground
    vis = seen(vw, tw[keep])
    idx = np.flatnonzero(keep)
    keep[idx[~vis]] = False
    log('  kept', int(keep.sum()), 'hidden', int((~vis).sum()))
    n = soft_normals(vw, tw)
    big = (vw, tw[keep], uv[keep], col, bump, n)
    use, t2 = np.unique(tw[keep], return_inverse=True)
    v2, t2 = thin(vw[use] / height, t2.reshape(-1, 3), tris)
    v2 = v2 * height
    p = Part(v2, t2, soft_normals(v2, t2), mat='solid')
    p.flat = grow_charts(v2, t2)

    def paint_(x):
        c, nn = look_up(x.P, x.N, big)
        r = dict(col=c, nrm=nn, emi=np.zeros_like(c))
        if tune:
            tune(x, r)
        return r

    p.paint = paint_
    s = paint([p], TEX, TEX, 3)
    mats = dict(solid=dict(map=webp(srgb(s['col']), 82), normal=webp(enc_normal(s['nor']), 72), rough=0.88))
    if glow:
        mats['solid'].update(glow=webp(srgb(shrink(s['emi'], 0.5)), 82), power=glow)
    parts, farp = [p], None
    f = p.copy()
    f.short = far / len(p.F)
    if extra:
        more, more_far, m = extra()
        parts += more
        mats.update(m)
        farp = [f, *more_far]
    else:
        farp = far / len(p.F)
    save_kit(f'land_{name}', [Piece(name, parts, far=farp, note=note)], mats)


def is_(c):
    """brightness and colour strength of linear paint"""
    s = srgb(c)
    return s.max(1), (s.max(1) - s.min(1)) / np.maximum(s.max(1), 1e-3)


WARM = hexc('#ffc04a')


def tune_treehouse(x, r):
    c = r['col']
    l, s = is_(c)
    q = srgb(c)
    X, Y = x.P[:, 0], x.P[:, 1]
    side = X * math.cos(0.96) - x.P[:, 2] * math.sin(0.96)  # along the front of the right hut
    leaf = sstep(0.02, 0.10, q[:, 1] - q[:, 0]) * sstep(0.10, 0.25, q[:, 1] - q[:, 2])
    c = mix(c, c * V(0.62, 1.02, 0.75), leaf)  # its olive leaves move toward our greens
    pipe = (X > 1.5) & (s < 0.30) & (Y < 4.0)  # the shiny black pipe becomes a red slide
    c[pipe] = hexc('#e8483a') * (0.45 + 1.1 * l[pipe])[:, None]
    panes = ((np.abs(X + 1.66) < 0.36) & (x.N[:, 2] > 0.4)) | ((np.abs(side + 0.47) < 0.42) & (X > 0.9)) | ((np.abs(X + 0.36) < 0.20) & (x.N[:, 0] > 0.3))
    win = sstep(0.52, 0.42, l) * (np.abs(Y - 5.25) < 0.44) * panes
    r['col'] = mix(c, WARM, win * 0.9)
    lamp = sstep(0.62, 0.80, l) * sstep(0.40, 0.55, s) * (q[:, 1] > 0.5) * (q[:, 0] > q[:, 1] * 1.02) * (np.abs(Y - 5.45) < 0.5)
    low = sstep(0.62, 0.80, l) * sstep(0.40, 0.55, s) * (q[:, 1] > 0.5) * ((np.hypot(X + 2.45, Y - 3.35) < 0.45) | (np.hypot(X + 0.5, Y - 2.7) < 0.42))
    r['emi'] = WARM * (win * 0.9)[:, None] + c * (np.maximum(lamp * (X > 2.2), low) * 0.7)[:, None]


def tune_stonehead(x, r):
    l, s = is_(r['col'])
    r['col'] = r['col'] * V(1.02, 1.05, 0.98) * 1.12


def tune_mushrooms(x, r):
    c = r['col']
    q = srgb(c)
    red = sstep(0.45, 0.70, q[:, 0]) * sstep(0.45, 0.25, q[:, 1])
    pink = np.stack([c[:, 0] * 0.95, c[:, 1] * 0.8 + 0.02, c[:, 0] * 0.24 + c[:, 2]], 1)  # red caps lean to the pink of the grove
    c = mix(c, pink, red * 0.85)
    blue = sstep(0.55, 0.75, q[:, 2]) * sstep(0.05, 0.20, q[:, 2] - q[:, 0])
    pale = sstep(0.72, 0.85, q.min(1)) * (x.P[:, 1] > 3.0) * sstep(-0.1, 0.1, x.N[:, 1])
    win = sstep(0.80, 0.92, q[:, 1]) * sstep(0.30, 0.10, np.abs(x.N[:, 1])) * (x.P[:, 1] < 4.6) * (x.P[:, 1] > 1.0) * (x.P[:, 2] > 0)
    under = sstep(-0.25, -0.7, x.N[:, 1]) * (x.P[:, 1] > 1.6)
    r['col'] = mix(c, WARM, win)
    r['emi'] = c * (blue * 0.9 + pale * 0.30)[:, None] + WARM * (win * 0.9)[:, None] + hexc('#ff9ac8') * (under * 0.30)[:, None]


def tune_icecastle(x, r):
    l, s = is_(r['col'])
    r['col'] = r['col'] * V(1.25, 1.12, 1.0)
    r['emi'] = r['col'] * (0.10 + 0.16 * sstep(0.55, 0.30, s) * (s > 0.18) * sstep(0.6, 0.85, l))[:, None]


def tune_fire(x, r):
    c = r['col']
    q = srgb(c)
    hot = sstep(0.50, 0.78, q[:, 0]) * sstep(0.35, 0.55, (q[:, 0] - q[:, 2]) / np.maximum(q[:, 0], 1e-3))
    r['col'] = c * (1.25 * (1 - hot) + hot)[:, None]
    r['emi'] = c * (hot * 1.1)[:, None]


def tune_rocket(x, r):
    c = r['col']
    l, s = is_(c)
    q = srgb(c)
    glass = sstep(0.36, 0.28, l) * sstep(0.40, 0.28, s) * (x.P[:, 1] > 2.6)
    purple = sstep(0.12, 0.28, q[:, 2] - q[:, 1]) * sstep(0.02, 0.10, q[:, 0] - q[:, 1])
    r['col'] = mix(c * 1.05, hexc('#8fe8ff'), glass * 0.85)
    r['emi'] = hexc('#6fdcff') * (glass * 0.65)[:, None] + c * (purple * 0.8)[:, None]


def tree_top():
    """leaf clouds on the model's own arms, sewn from the same branch ends as every tree of the meadow (cards from w1.py)"""
    import w1

    w1.make_cards()
    px = dict(oak1=(0, 0, 384, 512), oak2=(384, 0, 384, 512))
    uv = cell_uv(px, 768, 512)
    col, al, nor = flora_atlas(px, [], 768, 512, None)
    m = dict(flora=dict(map=webp(srgb(shrink(col, 0.75)), 82, shrink(al, 0.75)), normal=webp(enc_normal(shrink(nor, 0.5)), 78), cut=0.5, rough=0.85))
    leaves = crown2(TOP + tufts(TOP, 9, 4, 0.42), [uv['oak1'], uv['oak2']], L=1.08, dens=0.78, seed=5, whole=len(TOP), sway=(0.25, 0.7))
    return [leaves], [leaves], m


# leaf clouds: (x, y, z, how wide, how high, how deep). Two arms of the model run to the left, three to the right
TOP = [
    (-0.35, 11.15, 0.10, 1.75, 1.10, 1.65),
    (0.05, 10.05, 0.85, 1.35, 0.85, 1.05),  # hides the sawn-off top of the model's trunk
    (1.95, 10.45, -0.55, 1.60, 0.95, 1.45),
    (-2.45, 10.25, 0.25, 1.60, 0.95, 1.45),
    (-4.75, 9.00, 0.05, 1.45, 0.85, 1.35),
    (4.55, 9.35, -1.75, 1.45, 0.85, 1.35),
    (3.80, 9.00, 1.05, 1.30, 0.75, 1.20),
    (-3.05, 9.05, 1.95, 1.20, 0.70, 1.10),
    (0.95, 9.65, 2.20, 1.35, 0.75, 1.15),
    (-0.90, 9.55, -2.35, 1.55, 0.85, 1.25),
    (2.30, 9.25, -2.75, 1.20, 0.70, 1.05),
    (-5.25, 7.85, 0.65, 0.90, 0.56, 0.86),
    (5.15, 8.00, -2.10, 0.90, 0.56, 0.86),
]


ALL = dict(
    treehouse=lambda: make('treehouse', 9.6, -112, 12500, tune_treehouse, glow=1.6, extra=tree_top, bare=lambda p, q: (p[:, 1] > 5.9) & (q[:, 1] - q[:, 0] > 0.012) & (q[:, 1] - q[:, 2] > 0.06), note='the Treehouse School, doors and slide toward +z'),
    stonehead=lambda: make('stonehead', 7.0, -90, 13000, tune_stonehead, note='open mouth toward +z'),
    shipwreck=lambda: make('shipwreck', 9.0, -60, 17000, None, sink=0.20, tilt=rot(0.0, 0, 0.16), note='lies in the sand, leaning'),
    mushrooms=lambda: make('mushrooms', 8.5, -90, 14000, tune_mushrooms, glow=1.6, note='door toward +z'),
    icecastle=lambda: make('icecastle', 9.5, -90, 16000, tune_icecastle, glow=1.2, note='gate toward +z, about 1.8 wide'),
    skullgate=lambda: make('skullgate', 9.5, -90, 15000, tune_fire, glow=1.8, note='walk-through arch, face toward +z'),
    rocket=lambda: make('rocket', 9.0, 180, 14000, tune_rocket, glow=1.5, note='ladder toward +z'),
)

if __name__ == '__main__':
    for n in sys.argv[1:] or ALL:
        ALL[n]()
