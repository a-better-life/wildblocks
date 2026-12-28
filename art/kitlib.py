# kitlib.py: the small sculpt, paint and pack library behind every Wildblocks kit file.
# Shapes are numpy meshes (y up, metres). Blender does the thinning, the unwrapping and the ray tests.
# Paint is worked out per texel from real photo textures (Poly Haven, ambientCG), so nothing is stretched.
import bpy, bmesh, cv2, io, json, math, os, struct, time, zipfile, subprocess
import numpy as np
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.environ.get('KITWORK', 'kitwork')
T0 = time.time()


def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


# ---------- colour ----------
def lin(c):
    c = np.asarray(c, np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055).astype(np.float32)


def hexc(h):
    """'#rrggbb' to linear light"""
    h = h.lstrip('#')
    return lin(np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], np.float32))


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = np.asarray(t, np.float32)
    a, b = np.asarray(a), np.asarray(b)
    return a + (b - a) * (t[..., None] if a.ndim or b.ndim else t)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


# ---------- noise ----------
_NT = np.random.RandomState(7).rand(32, 32, 32).astype(np.float32)


def noise(p, s=1.0):
    q = np.asarray(p, np.float32) * s
    i = np.floor(q).astype(np.int32)
    f = q - i
    f = f * f * (3 - 2 * f)
    o = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                o = o + w * _NT[(i[..., 0] + dx) & 31, (i[..., 1] + dy) & 31, (i[..., 2] + dz) & 31]
    return o


def fbm(p, s=1.0, o=4):
    a, w, t = 0, 0.5, 0
    for k in range(o):
        a = a + w * noise(np.asarray(p) + k * 3.7, s * 2**k)
        t += w
        w *= 0.5
    return a / t


def cells(p, s=1.0, seed=0):
    """worley noise: distance to the nearest and second nearest random point, and the nearest point's id (0..1)"""
    q = np.asarray(p, np.float32) * s
    i = np.floor(q).astype(np.int32)
    d1 = np.full(len(q), 9, np.float32)
    d2 = d1.copy()
    who = np.zeros(len(q), np.float32)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                c = i + [dx, dy, dz]
                a, b, e = (c[:, 0] + seed) & 31, c[:, 1] & 31, c[:, 2] & 31
                pt = c + np.stack([_NT[a, b, e], _NT[b, e, a], _NT[e, a, b]], 1)
                d = np.linalg.norm(q - pt, axis=1)
                near = d < d1
                d2 = np.where(near, d1, np.minimum(d2, d))
                who = np.where(near, _NT[(a + 5) & 31, (b + 9) & 31, e], who)
                d1 = np.where(near, d, d1)
    return d1, d2, who


# ---------- smooth shapes (signed distance) ----------
V = lambda *a: np.array(a, np.float32)
ln = lambda v: np.sqrt((v * v).sum(-1))


def rot(ax=0, ay=0, az=0):
    cx, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(np.float32)


def sph(c, r):
    c = V(*c)
    return lambda p: ln(p - c) - r


def ell(c, r, R=None):
    c, r = V(*c), V(*r)

    def f(p):
        q = p - c
        q = q @ R if R is not None else q
        k0, k1 = ln(q / r), ln(q / (r * r))
        return np.where(k0 < 0.05, (k0 - 1) * float(r.min()), k0 * (k0 - 1) / np.maximum(k1, 1e-6))

    return f


def cone(a, b, ra, rb):
    a, b = V(*a), V(*b)
    ba = b - a
    l2 = float((ba * ba).sum())

    def f(p):
        pa = p - a
        h = np.clip((pa * ba).sum(-1) / l2, 0, 1)
        return ln(pa - h[..., None] * ba) - (ra + (rb - ra) * h)

    return f


def sbox(c, b, r=0.02, R=None):
    c, b = V(*c), V(*b) - r

    def f(p):
        q = p - c
        q = np.abs(q @ R if R is not None else q) - b
        return ln(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r

    return f


def cyl(c, h, r, ax='y', e=0.02, R=None):
    c = V(*c)
    i = 'xyz'.index(ax)
    o = [k for k in range(3) if k != i]

    def f(p):
        q = p - c
        q = q @ R if R is not None else q
        dx = np.sqrt(q[..., o[0]] ** 2 + q[..., o[1]] ** 2) - r + e
        dy = np.abs(q[..., i]) - h + e
        return np.minimum(np.maximum(dx, dy), 0) + np.sqrt(np.maximum(dx, 0) ** 2 + np.maximum(dy, 0) ** 2) - e

    return f


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (a - b) / k, 0, 1)
    return a + (b - a) * h - k * h * (1 - h)


def union(fs, k=0.0):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]:
            d = smin(d, g(p), k)
        return d

    return f


def cut(f, g, k=0.0):
    return lambda p: -smin(-f(p), g(p), k)


def grad(f, P, e=0.004):
    g = np.stack([f(P + V(e, 0, 0)) - f(P - V(e, 0, 0)), f(P + V(0, e, 0)) - f(P - V(0, e, 0)), f(P + V(0, 0, e)) - f(P - V(0, 0, e))], -1)
    return unit(g).astype(np.float32)


def mesh_sdf(f, lo, hi, tris, N=72, detail=None):
    """smooth shape -> light mesh. detail: a finer version of the same shape, used only for the bumps in the texture"""
    lo, hi = V(*lo), V(*hi)
    h = float((hi - lo).max() / N)
    lo = lo - h * V(0.317, 0.283, 0.341)  # keep flat floors off the grid lines, or the thinner chokes on zero-size triangles
    n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + h * np.arange(n[i], dtype=np.float32) for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    D = np.concatenate([f(G[i : i + 200000]) for i in range(0, len(G), 200000)]).reshape(n)
    v, t, _, _ = marching_cubes(D, 0.0)
    v = (v * h + lo).astype(np.float32)
    t = t.astype(np.int32)
    full = v.max(0) - v.min(0)
    v, t = thin(v, t, tris)
    if not (v.max(0) - v.min(0) > full * 0.8).all():
        raise ValueError(f'thinning ate a part of this shape: {full} -> {v.max(0) - v.min(0)}, {len(t)} triangles, wanted {tris}')
    for _ in range(2):
        v = v - grad(f, v) * np.clip(f(v), -h, h)[:, None]
    g = grad(f, v)
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    if (fn * g[t].mean(1)).sum() < 0:
        t = t[:, ::-1]
    p = Part(v.astype(np.float32), t, g, detail=detail or f)
    p.shape = f
    return p


# ---------- Blender helpers ----------
def to_blender(v, t, uv=None, name='m'):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in t])
    if uv is not None:
        me.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    for q in bpy.context.selected_objects:
        q.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    return o


def from_blender(o, uv=False):
    me = o.data
    me.calc_loop_triangles()
    v = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', v)
    t = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('vertices', t)
    out = [v.reshape(-1, 3), t.reshape(-1, 3)]
    if uv:
        l = np.empty(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get('loops', l)
        u = np.empty(len(me.loops) * 2, np.float32)
        me.uv_layers[0].data.foreach_get('uv', u)
        out.append(u.reshape(-1, 2)[l].reshape(-1, 3, 2))
    return out


def bin_blender(o):
    me = o.data
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)


def thin(v, t, tris, uv=None):
    """fewer triangles, same shape (and same picture when uv is given)"""
    if len(t) <= tris:
        return (v, t) if uv is None else (v, t, uv)
    o = to_blender(v, t, uv)
    m = o.modifiers.new('d', 'DECIMATE')
    m.ratio = tris / len(t)
    m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='d')
    r = from_blender(o, uv is not None)
    bin_blender(o)
    return tuple(r)


def saw(part, n, d, cap_paint, dens=1.0):
    """cut a part clean along a plane (keep the side where p.n < d) and close it with a flat face of its own"""
    n = unit(V(*n))
    o = to_blender(part.P, part.F)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bin_blender(o)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(n * d).tolist(), plane_no=n.tolist(), clear_outer=True)
    rim = [e for e in bm.edges if e.is_boundary and all(abs(np.dot(v.co, n) - d) < 1e-4 for v in e.verts)]
    ring = {v for e in rim for v in e.verts}
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    v = np.array([q.co[:] for q in bm.verts], np.float32)
    edges = [(e.verts[0].index, e.verts[1].index) for e in rim]
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    t = np.array([[q.index for q in f.verts] for f in bm.faces], np.int32)
    body = part.copy()
    look = np.argmin(((v[:, None] - part.P[None]) ** 2).sum(-1), 1)
    body.P, body.F, body.L = v, t, v.copy()
    body.N = grad(part.shape, v) if part.shape else part.N[look]
    body.sway, body.tint = part.sway[look], part.tint[look]
    ids = sorted(q.index for q in ring)
    c = v[ids].mean(0)
    P = np.concatenate([v[ids], c[None]])
    at = {k: i for i, k in enumerate(ids)}
    F = [(at[a], at[b], len(ids)) for a, b in edges]
    F = [f if np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]) @ n > 0 else (f[1], f[0], f[2]) for f in F]
    bm.free()
    cap = Part(P, F, np.broadcast_to(n, P.shape).copy(), paint=cap_paint, mat=part.mat, dens=dens)
    return body, cap


# ---------- parts: a mesh with one kind of paint ----------
class Part:
    """P points, F triangles, N soft normals. paint(ctx) gives the texture, or uv points straight at a leaf card."""

    def __init__(s, P, F, N, paint=None, tc=None, uv=None, detail=None, mat='solid', dens=1.0, sway=0.0, tint=0.5, shade=None):
        s.P, s.F, s.N = np.asarray(P, np.float32), np.asarray(F, np.int32), np.asarray(N, np.float32)
        s.paint, s.tc, s.uv, s.detail, s.mat, s.dens = paint, tc, uv, detail, mat, dens
        s.L, s.R, s.seed = s.P.copy(), np.eye(3, dtype=np.float32), 0.0
        s.org, s.k = np.zeros(3, np.float32), 1.0
        s.sway, s.tint, s.shade = np.full(len(s.P), sway, np.float32), np.full(len(s.P), tint, np.float32), shade
        s.occl, s.shape = uv is None, None
        s.short = None  # far copies: share of triangles to keep
        s.twin = None  # a lighter copy of another part: it uses that part's picture
        s.inset = 0.0  # pulls the points in a little, so a light twin hides inside its full version
        # leaves: the point a leaf picture hangs on, when it goes away with distance (0 stays .. 1 goes first), and its own beat in the wind
        s.still = False  # a leaf that must not grow when others go (a palm frond)
        s.piv, s.rank, s.beat = None, np.zeros(len(s.P), np.float32), np.zeros(len(s.P), np.float32)

    def copy(s):
        q = Part.__new__(Part)
        q.__dict__ = {k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in s.__dict__.items()}
        return q

    def set(s, **k):
        for a, b in k.items():
            if a in ('sway', 'tint', 'rank', 'beat') and np.ndim(b) == 0:
                b = np.full(len(s.P), b, np.float32)
            setattr(s, a, b)
        return s

    def move(s, x=0, y=0, z=0, R=None, k=1.0):
        """turn, scale, then shift. The wood grain (local space) turns with it."""
        k = np.asarray(k, np.float32)
        s.P = s.P * k
        s.L = s.L * k
        s.k, s.org = s.k * float(np.mean(k)), s.org * k
        if R is not None:
            s.P, s.N, s.R, s.org = s.P @ R.T, s.N @ R.T, R @ s.R, s.org @ R.T
        if s.piv is not None:
            s.piv = ((s.piv * k) @ (R.T if R is not None else np.eye(3, dtype=np.float32)) + V(x, y, z)).astype(np.float32)
        s.P = (s.P + V(x, y, z)).astype(np.float32)
        s.org = s.org + V(x, y, z)
        return s

    def wind(s, fn):
        s.sway = np.clip(fn(s.P), 0, 1).astype(np.float32)
        return s


def join(parts):
    """same paint, same material: one part"""
    a = parts[0].copy()
    off, F = 0, []
    for p in parts:
        F.append(p.F + off)
        off += len(p.P)
    a.F = np.concatenate(F)
    for k in ('P', 'N', 'L', 'sway', 'tint'):
        setattr(a, k, np.concatenate([getattr(p, k) for p in parts]))
    for k in ('uv', 'tc', 'shade'):
        if getattr(a, k) is not None:
            setattr(a, k, np.concatenate([getattr(p, k) for p in parts]))
    return a


def rbox(w, h, d, r=0.03, **k):
    """box with soft edges: 44 triangles, but the light rolls over the edges as if it were round"""
    b = V(w / 2, h / 2, d / 2)
    r = min(r, *(b * 0.98))
    P, N, idx = [], [], {}
    for a in range(3):
        for s in (-1, 1):
            for u in (-1, 1):
                for v in (-1, 1):
                    o = [(a + 1) % 3, (a + 2) % 3]
                    p = np.zeros(3)
                    p[a], p[o[0]], p[o[1]] = s * b[a], u * (b[o[0]] - r), v * (b[o[1]] - r)
                    n = np.zeros(3)
                    n[a] = s
                    c = [0, 0, 0]
                    c[a], c[o[0]], c[o[1]] = s, u, v
                    idx[(a, *c)] = len(P)
                    P.append(p)
                    N.append(n)
    F = []

    def quad(i, j, m, n_):
        F.extend([(i, j, m), (i, m, n_)])

    for a in range(3):
        o = [(a + 1) % 3, (a + 2) % 3]
        for s in (-1, 1):

            def at(u, v):
                c = [0, 0, 0]
                c[a], c[o[0]], c[o[1]] = s, u, v
                return idx[(a, *c)]

            quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1))
        for u in (-1, 1):
            for v in (-1, 1):

                def e(face, along):
                    c = [0, 0, 0]
                    c[a], c[o[0]], c[o[1]] = along, u, v
                    return idx[(face, *c)]

                quad(e(o[0], -1), e(o[0], 1), e(o[1], 1), e(o[1], -1))
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1):
                F.append((idx[(0, x, y, z)], idx[(1, x, y, z)], idx[(2, x, y, z)]))
    P, N, F = np.array(P, np.float32), np.array(N, np.float32), np.array(F, np.int32)
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    flip = (fn * P[F].mean(1)).sum(1) < 0
    F[flip] = F[flip][:, ::-1]
    return Part(P, F, N, **k)


def tube(path, rad, sides=8, cap=(False, False), ref=None, **k):
    """round pipe along points. tc runs in metres: around, along"""
    P0 = np.asarray(path, np.float32)
    n = len(P0)
    rad = np.broadcast_to(np.asarray(rad, np.float32), (n,)) if np.ndim(rad) < 2 else np.asarray(rad, np.float32)
    T = unit(np.gradient(P0, axis=0))
    s = np.concatenate([[0], np.cumsum(ln(np.diff(P0, axis=0)))])
    r = V(*ref) if ref is not None else (V(1, 0, 0) if abs(T[0][0]) < 0.8 else V(0, 0, 1))
    P, N, C = [], [], []
    rr = float(np.mean(rad))
    for i in range(n):
        r = unit(r - T[i] * (r @ T[i]))
        b = np.cross(T[i], r)
        for j in range(sides + 1):
            a = j / sides * 2 * math.pi
            d = r * math.cos(a) + b * math.sin(a)
            P.append(P0[i] + d * rad[i])
            slope = (rad[min(i + 1, n - 1)] - rad[max(i - 1, 0)]) / max(s[min(i + 1, n - 1)] - s[max(i - 1, 0)], 1e-5)
            N.append(d - T[i] * slope)
            C.append((a * rr, s[i]))
    F = []
    w = sides + 1
    for i in range(n - 1):
        for j in range(sides):
            a, b, c, d = i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j
            F += [(a, b, c), (a, c, d)]
    for end, on in enumerate(cap):
        if not on:
            continue
        i = (n - 1) * end
        c0 = len(P)
        nn = T[i] * (1 if end else -1)
        for j in range(sides + 1):
            P.append(P[i * w + j].copy())
            N.append(nn)
            a = j / sides * 2 * math.pi
            C.append((10 + math.cos(a) * rad[i] + end * 3, math.sin(a) * rad[i]))
        P.append(P0[i])
        N.append(nn)
        C.append((10 + end * 3, 0))
        for j in range(sides):
            F.append((c0 + j, c0 + j + 1, len(P) - 1) if end else (c0 + j + 1, c0 + j, len(P) - 1))
    return Part(np.array(P), np.array(F), unit(np.array(N, np.float32)), tc=np.array(C, np.float32), **k)


def surf(fn, nu, nv, **k):
    """a bent sheet: fn(u, v) -> point, u and v from 0 to 1. tc in metres"""
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij')
    f = lambda a, b: np.stack([np.asarray(q, np.float32) * np.ones_like(a) for q in fn(a, b)], -1).reshape(-1, 3)
    P, e = f(u, v), 1e-3
    N = np.cross(f(u + e, v) - f(u - e, v), f(u, v + e) - f(u, v - e))
    bad = ln(N) < 1e-9
    w = nv + 1
    F = [t for i in range(nu) for j in range(nv) for t in ((i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1), (i * w + j, (i + 1) * w + j + 1, i * w + j + 1))]
    G = P.reshape(nu + 1, w, 3)
    lu, lv = float(ln(np.diff(G, axis=0)).sum(0).max()), float(ln(np.diff(G, axis=1)).sum(1).max())
    F = [t for t in F if ln(np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]])) > 1e-9]
    N = unit(N)
    if bad.any():  # a pole, where the sheet shrinks to a point: borrow the light from its neighbours
        G_ = np.zeros_like(N)
        t = np.array(F)
        for i in range(3):
            np.add.at(G_, t[:, i], np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]))
        same = np.unique(np.round(P, 4), axis=0, return_inverse=True)[1].reshape(-1)
        S = np.zeros_like(N)
        np.add.at(S, same, G_)
        N[bad] = unit(S[same])[bad]
    return Part(P, F, N, tc=np.stack([u.reshape(-1) * lu, v.reshape(-1) * lv], 1).astype(np.float32), **k)


def flip(p):
    """the other side of a sheet"""
    q = p.copy()
    q.F, q.N = q.F[:, ::-1].copy(), -q.N
    return q


def lathe(prof, sides=16, sharp=(), a0=0.0, a1=2 * math.pi, wob=None, **k):
    """turn a side profile [(radius, height)...] round the y axis. sharp: profile points that keep a hard edge"""
    prof = [tuple(map(float, p)) for p in prof]
    d = [np.subtract(prof[i + 1], prof[i]) for i in range(len(prof) - 1)]
    nn = [unit(np.array([q[1], -q[0]], np.float32)) for q in d]
    rows = []
    s = 0.0
    for i, p in enumerate(prof):
        s += float(np.hypot(*d[i - 1])) if i else 0
        L, R_ = nn[max(i - 1, 0)], nn[min(i, len(nn) - 1)]
        rows += [(p, L, s), (p, R_, s)] if i in sharp else [(p, unit(L + R_), s)]
    P, N, C, F = [], [], [], []
    rr = max(p[0] for p in prof) * 0.7
    for p, q, s in rows:
        for j in range(sides + 1):
            a = a0 + (a1 - a0) * j / sides
            w = wob(a) if wob else 1.0
            P.append((math.sin(a) * p[0] * w, p[1], math.cos(a) * p[0] * w))
            N.append((math.sin(a) * q[0], q[1], math.cos(a) * q[0]))
            C.append((a * rr, s))
    w = sides + 1
    for i in range(len(rows) - 1):
        if rows[i][0] == rows[i + 1][0]:
            continue
        for j in range(sides):
            a, b, c, e = i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j
            F += ([(a, b, c)] if rows[i + 1][0][0] > 1e-5 or rows[i][0][0] < 1e-5 else []) + ([(a, c, e)] if rows[i + 1][0][0] > 1e-5 else [(a, b, c)])
    F = [f for f in F if len({tuple(np.round(P[i], 5)) for i in f}) == 3]
    return Part(np.array(P), np.array(F), unit(np.array(N, np.float32)), tc=np.array(C, np.float32), **k)


def card(cell, c, u, v, n=None, pts=None, mat='flora', **k):
    """one leaf picture: centre c, half width vector u, half height vector v. cell = (x0,y0,x1,y1) in the atlas, y down"""
    c, u, v = V(*c), V(*u), V(*v)
    P = np.array([c - u - v, c + u - v, c + u + v, c - u + v])
    x0, y0, x1, y1 = cell
    uv = np.array([(x0, y1), (x1, y1), (x1, y0), (x0, y0)], np.float32)
    n = unit(np.cross(u, v)) if n is None else n
    return Part(P, [(0, 1, 2), (0, 2, 3)], np.broadcast_to(n, (4, 3)).copy(), uv=uv, mat=mat, **k)


def strip(cell, path, side, half, segs_u=(0, 1), normal=None, fold=0.0, mat='flora', **k):
    """a bent leaf: a picture laid along a path. fold > 0 folds it like a roof along the middle"""
    path = np.asarray(path, np.float32)
    n = len(path)
    T = unit(np.gradient(path, axis=0))
    s = np.concatenate([[0], np.cumsum(ln(np.diff(path, axis=0)))])
    s = s / s[-1]
    half = np.broadcast_to(np.asarray(half, np.float32), (n,))
    x0, y0, x1, y1 = cell
    cols = (-1, 0, 1) if fold else (-1, 1)
    P, N, U = [], [], []
    for i in range(n):
        sd = unit(V(*side) - T[i] * (V(*side) @ T[i]))
        up = np.cross(sd, T[i])
        for q in cols:
            P.append(path[i] + sd * (q * half[i] * math.cos(fold)) - up * (abs(q) * half[i] * math.sin(fold)))
            N.append(up * math.cos(fold * 0.6) + sd * q * math.sin(fold * 0.6))
            U.append((x0 + (x1 - x0) * (q * 0.5 + 0.5), y1 + (y0 - y1) * s[i]))
    w = len(cols)
    F = []
    for i in range(n - 1):
        for j in range(w - 1):
            a, b, c, d = i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j
            F += [(a, b, c), (a, c, d)]
    N = unit(np.array(N, np.float32)) if normal is None else np.broadcast_to(normal, (len(P), 3)).copy()
    return Part(np.array(P), F, N, uv=np.array(U, np.float32), mat=mat, **k)


# ---------- photo textures ----------
def fetch(url, path):
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        subprocess.run(['curl', '-sS', '-f', '-L', '-m', '180', '-o', path + '.part', url], check=True)
        os.rename(path + '.part', path)
    return path


USED = set()


class Tex:
    """a tiling photo with ready-made smaller sizes, read in metres. tile = how many metres one picture covers"""

    cache = {}

    def __new__(cls, name, tile=1.0, turn=False):
        t = cls.cache.get(name)
        if t is None:
            t = object.__new__(cls)
            t._load(name)
            cls.cache[name] = t
        q = object.__new__(cls)
        q.__dict__ = dict(t.__dict__)
        q.tile, q.turn = tile, turn
        return q

    def _load(s, name):
        s.name = name
        USED.add(name)
        if name[0].isupper():
            f = fetch(f'https://ambientcg.com/get?file={name}_1K-JPG.zip', f'{WORK}/tex/{name}.zip')
            z = zipfile.ZipFile(f)
            get = lambda k: next((cv2.imdecode(np.frombuffer(z.read(n), np.uint8), 1) for n in z.namelist() if n.endswith(k + '.jpg')), None)
            col, nor, ao = get('_Color'), get('_NormalGL'), get('_AmbientOcclusion')
            ao = None if ao is None else ao[..., 0]
        else:
            j = json.load(open(fetch(f'https://api.polyhaven.com/files/{name}', f'{WORK}/tex/{name}.json')))
            rd = lambda k: cv2.imread(fetch(j[k]['1k']['jpg']['url'], f'{WORK}/tex/{name}_{k}.jpg'))
            col = rd(next(k for k in ('Diffuse', 'diff_png', 'col_01', 'col_1', 'coll1') if k in j))
            nor, ao = rd('nor_gl'), rd('arm')[..., 2] if 'arm' in j else None
        c = lin(col[..., ::-1] / 255.0)
        if ao is not None:
            ao = cv2.resize(ao, c.shape[1::-1]) / 255.0
            c = c * (0.35 + 0.65 * ao[..., None]).astype(np.float32)
        n = nor[..., ::-1].astype(np.float32) / 127.5 - 1
        s.mean = c.mean((0, 1))
        s.cm, s.nm = [c.astype(np.float32)], [n]
        while s.cm[-1].shape[0] > 16:
            s.cm.append(cv2.resize(s.cm[-1], None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA))
            s.nm.append(cv2.resize(s.nm[-1], None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA))

    def read(s, uv, ppm):
        """colour and bump at uv (metres), for a picture drawn with ppm texels per metre. turn: a photo whose grain lies flat"""
        if s.turn:
            uv = np.stack([uv[:, 1], -uv[:, 0]], 1)
        W = s.cm[0].shape[0]
        lv = int(np.clip(round(math.log2(max(W / s.tile / ppm, 1)) - 0.25), 0, len(s.cm) - 1))
        a, b = s.cm[lv], s.nm[lv]
        h, w = a.shape[:2]
        n = len(uv)
        k = 4096
        pad = (-n) % k
        x = np.pad(np.mod(uv[:, 0] / s.tile, 1).astype(np.float32) * w - 0.5, (0, pad)).reshape(-1, k)
        y = np.pad((1 - np.mod(uv[:, 1] / s.tile, 1).astype(np.float32)) * h - 0.5, (0, pad)).reshape(-1, k)
        r = [cv2.remap(q, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP).reshape(-1, 3)[:n] for q in (a, b)]
        if s.turn:
            r[1] = np.stack([-r[1][:, 1], r[1][:, 0], r[1][:, 2]], 1)
        return r[0], r[1]


def grade(c, mean, target, sat=0.35, con=1.0):
    """keep the detail of a photo, move its colour to the one we want"""
    l = c.mean(1, keepdims=True) / mean.mean()
    q = l * (1 - sat) + (c / mean) * sat
    return (np.maximum(q, 1e-4) ** con * target).astype(np.float32)


class Ctx:
    """everything a paint function may ask about its texels"""

    pass


def tri3(x, tex, bump=1.0, grain=None, space='local', sharp=6, end=None):
    """photo projected from three sides. grain: axis (0,1,2) the picture's up direction follows. end: photo for the cut ends"""
    P, N, R = (x.L, x.LN, x.R) if space == 'local' else (x.P, x.N, np.eye(3, dtype=np.float32))
    w = np.abs(N) ** sharp
    w /= w.sum(1, keepdims=True)
    col = np.zeros((len(P), 3), np.float32)
    dn = np.zeros((len(P), 3), np.float32)
    for a in range(3):
        o = [(a + 1) % 3, (a + 2) % 3]
        v = o[1]
        if grain is not None and grain in o:
            v = grain
        elif grain is None and 1 in o:
            v = 1
        u = o[0] if v == o[1] else o[1]
        t = end if (end is not None and grain == a) else tex
        q = np.stack([P[:, u] + x.seed * 7.31 + a * 0.37, P[:, v] + x.seed * 3.17 + a * 0.61], 1)
        c, n = t.read(q, x.ppm)
        if t is not tex:
            c = c / t.mean * tex.mean
        col += c * w[:, a : a + 1]
        dn[:, u] += n[:, 0] * w[:, a]
        dn[:, v] += n[:, 1] * w[:, a]
    return col, unit(N + dn * bump) @ R.T


def charted(x, tex, bump=1.0, swap=False):
    """photo laid along a pipe or a turned shape, using its own around / along coordinates"""
    uv = x.tc[:, ::-1] if swap else x.tc
    c, n = tex.read(uv + x.seed, x.ppm)
    U, W = (x.V, x.U) if swap else (x.U, x.V)
    return c, unit(x.N + (U * n[:, :1] + W * n[:, 1:2]) * bump)


# ---------- unwrap, raster, paint ----------
def grow_charts(v, t, open_=58, small=24):
    """cut a rough mesh into few, large, nearly flat patches. gives a flat place (metres) for every corner"""
    import heapq

    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    area = ln(fn)
    n = fn / np.maximum(area, 1e-12)[:, None]
    edge, near = {}, [[] for _ in t]
    for i, f in enumerate(t.tolist()):
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            k = (min(a, b), max(a, b))
            l = float(ln(v[a] - v[b]))
            for j in edge.get(k, ()):
                near[i].append((j, l))
                near[j].append((i, l))
            edge.setdefault(k, []).append(i)
    own = np.full(len(t), -1)
    lim, mean = math.cos(math.radians(open_)), []
    for s in np.argsort(-area):
        if own[s] >= 0:
            continue
        c = len(mean)
        m, own[s] = n[s] * area[s], c
        q = [(0.0, j) for j, _ in near[s]]
        while q:
            _, i = heapq.heappop(q)
            if own[i] >= 0 or n[i] @ m < lim * float(ln(m)):
                continue
            own[i] = c
            m = m + n[i] * area[i]
            for j, _ in near[i]:
                if own[j] < 0:
                    heapq.heappush(q, (1 - float(n[j] @ m) / float(ln(m)), j))
        mean.append(m)
    mean = np.array(mean)
    for relax in (80, 88):  # crumbs join the neighbour they touch most
        lim = math.cos(math.radians(relax))
        for c in np.argsort(np.bincount(own, minlength=len(mean))):
            f = np.flatnonzero(own == c)
            if not 0 < len(f) < small:
                continue
            touch = {}
            for i in f:
                for j, l in near[i]:
                    if own[j] != c:
                        touch[own[j]] = touch.get(own[j], 0) + l
            for d, _ in sorted(touch.items(), key=lambda q: -q[1]):
                if (n[f] @ unit(mean[d])).min() > lim:
                    own[f] = d
                    mean[d] = mean[d] + mean[c]
                    break
    uv = np.zeros((len(t), 3, 2), np.float32)
    ids = np.unique(own)
    for k, c in enumerate(ids):
        f = np.flatnonzero(own == c)
        z = unit(mean[c])
        x = unit(np.cross(z, V(0.3, 1, 0.2)))
        y = np.cross(z, x)
        p = v[t[f]]
        uv[f] = np.stack([p @ x, p @ y], -1) - (p.reshape(-1, 3) @ np.stack([x, y], 1)).min(0) + V(k % 24, k // 24) * 16
    log('  patches', len(ids))
    return uv


def unwrap(parts, size, margin=5):
    """one shared layout for all painted parts of a material. gives each part .cuv (triangles x 3 x 2, y down)"""
    v, t, uv, own, off = [], [], [], [], 0
    for i, p in enumerate(parts):
        v.append(p.P + V(i * 50, 0, 0))
        t.append(p.F + off)
        off += len(p.P)
        flat_ = getattr(p, 'flat', None)
        uv.append(flat_ if flat_ is not None else p.tc[p.F] if p.tc is not None else np.zeros((len(p.F), 3, 2), np.float32))
        own.append(np.full(len(p.F), i))
    v, t, uv, own = np.concatenate(v), np.concatenate(t), np.concatenate(uv).astype(np.float32), np.concatenate(own)
    o = to_blender(v, t, uv.reshape(-1, 2))
    ready = [p.tc is not None or getattr(p, 'flat', None) is not None for p in parts]
    auto = ~np.array(ready)[own]
    me = o.data
    if auto.any():
        # points and edges must be chosen too, or edit mode takes everything and squashes the ready-made charts
        vs = np.zeros(len(v), bool)
        vs[t[auto].ravel()] = True
        ev = np.empty(len(me.edges) * 2, np.int32)
        me.edges.foreach_get('vertices', ev)
        me.vertices.foreach_set('select', vs)
        me.edges.foreach_set('select', vs[ev[::2]] & vs[ev[1::2]])
        me.polygons.foreach_set('select', auto)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.3)
        bpy.ops.object.mode_set(mode='OBJECT')
    u = np.empty(len(t) * 6, np.float32)
    me.uv_layers[0].data.foreach_get('uv', u)
    u = u.reshape(-1, 3, 2)
    cr = lambda a, b: a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
    A3 = ln(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]))
    A2 = np.abs(cr(u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]))
    a3, a2 = A3[auto].sum(), A2[auto].sum()
    for i, p in enumerate(parts):
        m = own == i
        k = (1.0 if ready[i] else math.sqrt(a3 / max(a2, 1e-12))) * p.dens
        u[m] = u[m] * k + (i * 30 + 500 if ready[i] and len(parts) > 1 else 0)
    me.uv_layers[0].data.foreach_set('uv', u.astype(np.float32).ravel())
    me.polygons.foreach_set('select', np.ones(len(t), bool))
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=margin / size, margin_method='FRACTION', rotate=True, shape_method='CONVEX')
    bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers[0].data.foreach_get('uv', q := np.empty(len(t) * 6, np.float32))
    q = q.reshape(-1, 3, 2)
    A2 = np.abs(cr(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]))
    d = [size * math.sqrt(A2[own == i].sum() / max(A3[own == i].sum(), 1e-9)) / p.dens for i, p in enumerate(parts)]
    log('layout', len(parts), 'parts', len(t), 'tris, filled', round(float(A2.sum() / 2), 2), 'texels per metre', int(min(d)), 'to', int(max(d)))
    for i, p in enumerate(parts):
        m = own == i
        p.cuv = np.stack([q[m][..., 0], 1 - q[m][..., 1]], -1)
        p.ppm = size * math.sqrt(A2[m].sum() / max(A3[m].sum(), 1e-9))
    bin_blender(o)


def raster(uv, W, H):
    """which triangle, and where in it, for every texel. uv: tris x 3 x 2 in 0..1, y down"""
    tid = np.full((H, W), -1, np.int32)
    bar = np.zeros((H, W, 3), np.float32)
    px = uv * [W, H] - 0.5
    lo = np.maximum(np.floor(px.min(1)).astype(int), 0)
    hi = np.minimum(np.ceil(px.max(1)).astype(int), [W - 1, H - 1])
    for i in range(len(px)):
        (x0, y0), (x1, y1) = lo[i], hi[i]
        a, b, c = px[i]
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or x1 < x0 or y1 < y0:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d
        w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        w0 = 1 - w1 - w2
        e = 0.7 / max(math.sqrt(abs(d)), 1e-3)
        m = (w0 >= -e) & (w1 >= -e) & (w2 >= -e)
        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        s = tid[y0 : y1 + 1, x0 : x1 + 1]
        m &= inside | (s < 0)
        s[m] = i
        bar[y0 : y1 + 1, x0 : x1 + 1][m] = np.stack([w0, w1, w2], -1)[m]
    return tid, bar


def bleed(img, have):
    """fill the empty space with the nearest colour, so small sizes do not get dark seams"""
    _, lab = cv2.distanceTransformWithLabels((~have).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys = np.flatnonzero(have)
    look = np.zeros(lab.max() + 1, np.int64)
    look[lab.ravel()[ys]] = ys
    return img.reshape(-1, img.shape[2])[look[lab]]


def paint(parts, W, H, margin=5):
    """unwrap and paint all parts into one picture. gives colour (linear), bump, glow and rough/metal"""
    unwrap(parts, min(W, H), margin)
    if W != H:
        for p in parts:
            p.ppm *= math.sqrt(W * H) / min(W, H)
    uv = np.concatenate([p.cuv for p in parts])
    tid, bar = raster(uv, W, H)
    have = tid >= 0
    log('raster', W, H, 'covered', round(float(have.mean()), 2))
    col = np.zeros((H, W, 3), np.float32)
    nor = np.zeros((H, W, 3), np.float32)
    nor[..., 2] = 1
    emi = np.zeros((H, W, 3), np.float32)
    orm = np.zeros((H, W, 3), np.float32)
    orm[..., 1] = 0.9
    start = 0
    for p in parts:
        m = have & (tid >= start) & (tid < start + len(p.F))
        t = tid[m] - start
        start += len(p.F)
        if not len(t):
            continue
        b = bar[m]
        at = lambda a: np.einsum('ij,ijk->ik', b, a[p.F[t]])
        x = Ctx()
        x.P, x.L, x.N, x.R, x.seed, x.ppm, x.part = at(p.P), at(p.L), unit(at(p.N)), p.R, p.seed, p.ppm, p
        x.LN = x.N @ p.R
        x.tint = np.einsum('ij,ij->i', b, p.tint[p.F[t]])
        x.DN, x.Q = x.N, x.L
        if p.detail is not None:
            q = (x.P - p.org) @ p.R / p.k
            n0 = x.N @ p.R
            for _ in range(2):
                q = q - n0 * np.clip(p.detail(q), -0.05, 0.05)[:, None]
            x.DN = grad(p.detail, q, 0.006) @ p.R.T
            x.Q = q
        e1, e2 = p.P[p.F[:, 1]] - p.P[p.F[:, 0]], p.P[p.F[:, 2]] - p.P[p.F[:, 0]]

        def frame(c):
            d1, d2 = c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]
            det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
            det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
            return unit((e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / det), unit((e2 * d1[:, :1] - e1 * d2[:, :1]) / det)

        if getattr(p, 'ftc', None) is not None:
            x.tc = at(p.ftc)
        if p.tc is not None:
            x.tc = at(p.tc)
            U, W_ = frame(p.tc[p.F])
            x.U, x.V = U[t], W_[t]
        r = p.paint(x)
        col[m] = r['col']
        T, B = frame(p.cuv * [W, H])
        T, B = T[t], B[t]
        T = unit(T - x.N * (T * x.N).sum(1, keepdims=True))
        B = unit(B - x.N * (B * x.N).sum(1, keepdims=True))
        n = r.get('nrm', x.N)
        q = np.stack([(n * T).sum(1), -(n * B).sum(1), np.maximum((n * x.N).sum(1), 0.05)], 1)
        nor[m] = unit(q)
        if 'emi' in r:
            emi[m] = r['emi']
        if 'rough' in r:
            orm[m, 1] = r['rough']
        if 'metal' in r:
            orm[m, 2] = r['metal']
    out = [bleed(a, have) for a in (col, nor, emi, orm)]
    log('painted', len(parts), 'parts')
    return dict(col=out[0], nor=out[1], emi=out[2], orm=out[3], have=have)


# ---------- pieces ----------
class Piece:
    def __init__(s, name, parts, far=None, note=''):
        s.name, s.note = name, note
        s.parts = [p for q in parts for p in (q if isinstance(q, (list, tuple)) else [q])]
        s.far = far  # list of parts, or a number: share of triangles to keep


def fib(n):
    i = np.arange(n) + 0.5
    ph, th = np.arccos(1 - 2 * i / n), math.pi * (1 + 5**0.5) * i
    return np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1).astype(np.float32)


def occlusion(parts, ground=True, reach=None, rays=40, soft=0.85):
    """how much open sky each point sees, 0..1 (blocks, ground and neighbours included)"""
    occ = [p for p in parts if p.occl]
    allP = np.concatenate([p.P for p in parts])
    size = float((allP.max(0) - allP.min(0)).max())
    reach = reach or max(0.35, min(1.6, size * 0.5))
    bv = None
    if occ:
        off, v, t = 0, [], []
        for p in occ:
            v += [tuple(q) for q in p.P.tolist()]
            t += [tuple(q) for q in (p.F + off).tolist()]
            off += len(p.P)
        bv = BVHTree.FromPolygons(v, t)
    D = fib(rays * 2)
    for p in parts:
        if p.shade is not None:
            continue
        out = np.empty(len(p.P), np.float32)
        for i, (o, n) in enumerate(zip(p.P, p.N)):
            c = D @ n
            k = c > 0.05
            s = w = 0.0
            for d, cc in zip(D[k], c[k]):
                w += cc
                hit = 1.0
                q = o + n * 0.012 * max(1, size * 0.3) + d * 0.004
                if bv is not None:
                    h = bv.ray_cast(q.tolist(), d.tolist(), reach)
                    if h[0] is not None:
                        hit = min(1.0, h[3] / reach) ** 0.8
                if ground and d[1] < -0.02:
                    g = max(q[1], 0) / -d[1]
                    hit = min(hit, 0.35 + 0.65 * min(1.0, g / reach))
                s += cc * hit
            out[i] = s / max(w, 1e-6)
        p.shade = np.clip(1 - (1 - out) * soft, 0.08, 1)


# ---------- the file ----------
def webp(img, q=82, alpha=None):
    from PIL import Image

    a = np.clip(img * 255 + 0.5, 0, 255).astype(np.uint8)
    if alpha is not None:
        a = np.dstack([a, np.clip(alpha * 255 + 0.5, 0, 255).astype(np.uint8)])
    b = io.BytesIO()
    Image.fromarray(a).save(b, 'WEBP', quality=q, method=6, alpha_quality=90, exact=alpha is not None)
    return b.getvalue()


class Glb:
    def __init__(s):
        s.b, s.v, s.a = bytearray(), [], []
        s.j = dict(
            asset=dict(version='2.0', generator='wildblocks kitlib'),
            scene=0,
            scenes=[dict(nodes=[])],
            nodes=[],
            meshes=[],
            materials=[],
            textures=[],
            images=[],
            samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)],
            extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'],
            extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'],
        )

    def view(s, data, target=None, stride=None):
        while len(s.b) % 4:
            s.b.append(0)
        v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(data))
        if target:
            v['target'] = target
        if stride:
            v['byteStride'] = stride
        s.b += data
        s.v.append(v)
        return len(s.v) - 1

    def acc(s, arr, ct, kind, norm=False, mm=False, target=34962, stride=None):
        a = dict(bufferView=s.view(arr.tobytes(), target, stride), componentType=ct, count=len(arr), type=kind)
        if norm:
            a['normalized'] = True
        if mm:
            a['min'], a['max'] = arr[:, :3].min(0).tolist(), arr[:, :3].max(0).tolist()
        s.a.append(a)
        return len(s.a) - 1

    def image(s, data):
        s.j['images'].append(dict(bufferView=s.view(data), mimeType='image/webp'))
        s.j['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(s.j['images']) - 1))))
        return len(s.j['textures']) - 1

    def material(s, name, m):
        pbr = dict(metallicFactor=m.get('metal', 0.0), roughnessFactor=m.get('rough', 0.9))
        d = dict(name=name, pbrMetallicRoughness=pbr)
        if m.get('map'):
            pbr['baseColorTexture'] = dict(index=s.image(m['map']))
        if m.get('orm'):
            pbr['metallicRoughnessTexture'] = dict(index=s.image(m['orm']))
            pbr['metallicFactor'] = pbr['roughnessFactor'] = 1.0
        if m.get('normal'):
            d['normalTexture'] = dict(index=s.image(m['normal']), scale=m.get('bump', 1.0))
        if m.get('glow'):
            d['emissiveTexture'] = dict(index=s.image(m['glow']))
            d['emissiveFactor'] = [1, 1, 1]
            d['extensions'] = dict(KHR_materials_emissive_strength=dict(emissiveStrength=m.get('power', 1.5)))
            if 'KHR_materials_emissive_strength' not in s.j['extensionsUsed']:
                s.j['extensionsUsed'].append('KHR_materials_emissive_strength')
        if m.get('cut'):
            d['alphaMode'], d['alphaCutoff'], d['doubleSided'] = 'MASK', m['cut'], True
        if m.get('two'):
            d['doubleSided'] = True
        if m.get('unlit'):
            d['extensions'] = dict(KHR_materials_unlit={})
            if 'KHR_materials_unlit' not in s.j['extensionsUsed']:
                s.j['extensionsUsed'].append('KHR_materials_unlit')
        s.j['materials'].append(d)
        return len(s.j['materials']) - 1

    def prim(s, P, N, uv, C, F, mat, lo, k, K=None):
        n = len(P)
        q = np.zeros((n, 4), np.int16)
        q[:, :3] = np.round((P - lo) / k * 32767)
        nn = np.zeros((n, 4), np.int8)
        nn[:, :3] = np.round(np.clip(N, -1, 1) * 127)
        t = np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16)
        c = np.full((n, 4), 255, np.uint8)
        c[:, :3] = np.round(np.clip(C, 0, 1) * 255)
        at = dict(
            POSITION=s.acc(q, 5122, 'VEC3', mm=True, stride=8),
            NORMAL=s.acc(nn, 5120, 'VEC3', norm=True, stride=4),
            TEXCOORD_0=s.acc(t, 5123, 'VEC2', norm=True),
            COLOR_0=s.acc(c, 5121, 'VEC4', norm=True),
        )
        if K is not None and np.abs(K).max() > 0:  # x, y, z in metres / 4, then the two small numbers in one
            w = np.zeros((n, 4), np.int16)
            w[:, :3] = np.round(np.clip(K[:, :3] / 4, -1, 1) * 32767)
            w[:, 3] = np.round(np.clip(K[:, 3], 0, 1) * 255) * 128 + np.round(np.clip(K[:, 4], 0, 1) * 127)
            at['_CARD'] = s.acc(w, 5122, 'VEC4', norm=True)
        big = n > 65535
        return dict(attributes=at, indices=s.acc(F.reshape(-1, 1).astype(np.uint32 if big else np.uint16), 5125 if big else 5123, 'SCALAR', target=34963), material=mat)

    def node(s, name, prims, lo, k, extras=None):
        s.j['meshes'].append(dict(name=name, primitives=prims))
        d = dict(name=name, mesh=len(s.j['meshes']) - 1, translation=[float(q) for q in lo], scale=[float(k) / 1.0] * 3)
        if extras:
            d['extras'] = extras
        s.j['nodes'].append(d)
        s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1)

    def save(s, path):
        s.j['bufferViews'], s.j['accessors'], s.j['buffers'] = s.v, s.a, [dict(byteLength=len(s.b))]
        for k in ('materials', 'textures', 'images'):
            if not s.j[k]:
                del s.j[k]
        j = json.dumps(s.j, separators=(',', ':')).encode()
        j += b' ' * (-len(j) % 4)
        b = bytes(s.b) + b'\0' * (-len(s.b) % 4)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(b), b'BIN\0') + b)
        return os.path.getsize(path)


def rank_of(r, still):
    """0..1 in steps of 1/255. Odd steps mean: this leaf never grows"""
    q = np.round(np.clip(r, 0, 1) * 127) * 2
    return np.where(q > 0, np.clip(q - 1 if still else q, 1, 254), 0) / 255


def flat(p, thin_to=None):
    """part -> plain arrays with one uv per point. The last one: where its leaf hangs (from here), when it goes, its beat"""
    if p.uv is not None:
        hang = np.zeros_like(p.P) if p.piv is None else p.piv - p.P
        return p.P, p.N, p.uv, np.stack([p.sway, p.shade, p.tint], 1), p.F, np.concatenate([hang, rank_of(p.rank, p.still)[:, None], p.beat[:, None]], 1)
    P, F, uv = p.P - p.N * p.inset, p.F, p.cuv
    if getattr(p, 'ftc', None) is not None:
        thin_to = None  # crystals are already as light as they can be
    A = np.concatenate([p.N, np.stack([p.sway, p.shade, p.tint], 1)], 1)
    if thin_to and thin_to < 0.99:
        P2, F2, uv2 = thin(P, F, max(8, int(len(F) * thin_to)), uv)
        near = np.concatenate([np.argmin(((P2[i : i + 256, None] - P[None]) ** 2).sum(-1), 1) for i in range(0, len(P2), 256)])
        P, F, uv, A = P2, F2, uv2, A[near]
    c = F.reshape(-1)
    D = np.concatenate([P[c], uv.reshape(-1, 2), A[c]], 1).astype(np.float32)
    _, ix, inv = np.unique(np.round(D, 5), axis=0, return_index=True, return_inverse=True)
    D = D[ix]
    F = inv.reshape(-1, 3)
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    K = np.zeros((len(D), 5), np.float32)
    K[:, 3], K[:, 4] = rank_of(p.rank, p.still)[0], p.beat[0]
    if p.piv is not None:
        K[:, :3] = p.piv[0] - D[:, :3]
    return D[:, :3], D[:, 5:8], D[:, 3:5], D[:, 8:11], F, K


def add_piece(g, name, parts, mats, thin_to=None, extras=None):
    ready = {m: [flat(p, p.short or thin_to) for p in parts if p.mat == m] for m in mats}
    P0 = np.concatenate([a[0] for q in ready.values() for a in q])  # after thinning: a thinned shape may reach a little further
    lo, hi = P0.min(0), P0.max(0)
    k = float((hi - lo).max()) or 1.0
    prims, tris = [], 0
    for m, q in ready.items():
        if not q:
            continue
        off, F = 0, []
        for a in q:
            F.append(a[4] + off)
            off += len(a[0])
        F = np.concatenate(F)
        tris += len(F)
        prims.append(g.prim(*[np.concatenate([a[i] for a in q]) for i in range(4)], F, mats[m], lo, k, np.concatenate([a[5] for a in q])))
    # the scale is written for positions stored as whole numbers
    g.node(name, prims, lo, k / 32767, extras)
    return tris, [round(float(v), 2) for v in hi - lo], [round(float(v), 2) for v in lo]


def save_kit(file, pieces, mats, extra_note=None):
    """mats: name -> dict of webp pictures and settings. writes the glb and a small table next to the work files"""
    g = Glb()
    ids = {k: g.material(k, m) for k, m in mats.items()}
    table = []
    for q in pieces:
        occlusion(q.parts)
        t, size, lo = add_piece(g, q.name, q.parts, ids)
        ft = None
        if q.far is not None:
            if isinstance(q.far, (int, float)):
                ft, _, _ = add_piece(g, q.name + '_far', q.parts, ids, thin_to=q.far)
            else:
                occlusion(q.far)
                ft, _, _ = add_piece(g, q.name + '_far', q.far, ids)
        table.append(dict(name=q.name, tris=t, far=ft, size=size, base=lo[1], mats=sorted({p.mat for p in q.parts}), note=q.note))
    path = f'{ROOT}/assets/kit/{file}.glb'
    n = g.save(path)
    os.makedirs(f'{WORK}/tables', exist_ok=True)
    json.dump(dict(file=file, bytes=n, pieces=table, used=sorted(USED)), open(f'{WORK}/tables/{file}.json', 'w'))
    for r in table:
        print(f"  {r['name']:14s} {r['tris']:5d} tris  far {r['far'] or '-':>5}  {r['size']}  base {r['base']}  {r['mats']}")
    log(file, round(n / 1e6, 2), 'MB', {k: {a: f'{len(b) // 1024}K' for a, b in m.items() if isinstance(b, bytes)} for k, m in mats.items()})


def enc_normal(n):
    return n * 0.5 + 0.5


def shrink(img, k):
    return cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
