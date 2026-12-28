# cards.py: grows real 3D leaves, petals, needles and fronds, and photographs them from above.
# Each picture (colour + cut-out + bump) becomes one cell of a leaf atlas. Results are kept in WORK/cards.
import bpy, cv2, math, os, sys
import numpy as np
from kitlib import WORK, V, unit, hexc, srgb, lin, log, fbm, noise, bleed, sstep
from mathutils import Matrix

rs = np.random.RandomState


def leaf_shape(kind, n=9, m=7):
    """outline grid: u along 0..1, v across -1..1. returns points (x across, y along) for length 1, width 1"""
    u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(-1, 1, m), indexing='ij')
    if kind == 'oval':
        w = np.sin(np.pi * u**0.75) ** 0.8
    elif kind == 'round':
        w = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1)) ** 0.9
    elif kind == 'blade':
        w = (1 - u) ** 0.7 * np.minimum(1, u * 6 + 0.35)
    elif kind == 'long':
        w = np.sin(np.pi * u**0.6) ** 0.7
    elif kind == 'petal':
        w = np.clip(1 - np.abs(2 * u**1.35 - 1) ** 2.6, 0, 1) ** 0.6 + 0.12 * (1 - u)
    elif kind == 'heart':
        w = np.sin(np.pi * u**1.25) ** 0.65
    x, y = v * w * 0.5, u.copy()
    if kind == 'heart':
        y = y * (1 - 0.2 * sstep(0.6, 0, np.abs(v)) * sstep(0.45, 1, u))
    if kind == 'petal':
        y = y * (1 - 0.06 * sstep(0.5, 0, np.abs(v)) * u)
    return u, v, x, y


class Shot:
    """a pile of leaves in a flat box from -1 to 1 (x right, y up, z toward the camera)"""

    def __init__(s, seed=1):
        s.P, s.F, s.UV, s.C, s.n, s.r = [], [], [], [], 0, rs(seed)
        s.ph = [[], [], [], [], 0]  # scanned leaves live in a mesh of their own

    def add(s, P, F, uv, col, rib=0.0):
        s.P.append(np.asarray(P, np.float32))
        s.F += [tuple(int(i) + s.n for i in f) for f in F]
        s.UV.append(np.asarray(uv, np.float32))
        c = np.broadcast_to(np.asarray(col, np.float32), (len(P), 3))
        s.C.append(np.concatenate([c, np.full((len(P), 1), rib, np.float32)], 1))
        s.n += len(P)

    def leaf(s, pos, ang, L, W, col, kind='oval', tilt=0.0, roll=0.0, curl=0.25, fold=0.25, tip=None, veins=1.0, res=(9, 7)):
        """ang: direction on the card, tilt: up toward the camera, tip: colour toward the tip"""
        u, v, x, y = leaf_shape(kind, *res)
        z = -curl * y**2 * L + fold * np.abs(x) * W
        q = np.stack([x * W, y * L, z], -1).reshape(-1, 3)
        R = Matrix.Rotation(ang - math.pi / 2, 3, 'Z') @ Matrix.Rotation(tilt, 3, 'X') @ Matrix.Rotation(roll, 3, 'Y')
        P = q @ np.array(R).T + np.asarray(pos, np.float32)
        n, m = u.shape
        F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)]
        c = np.broadcast_to(np.asarray(col, np.float32), (n * m, 3))
        if tip is not None:
            c = c + (np.asarray(tip) - c) * (u.reshape(-1, 1) ** 1.5)
        s.add(P, F, np.stack([v.reshape(-1) * 0.49 + 0.5, u.reshape(-1) * 0.98 + 0.01], 1), c, veins)

    def scan(s, kind, pos, ang, L, col, tilt=0.0, roll=0.0, curl=0.25, fold=0.25, tip=None, wide=1.0, res=(7, 5), bend=0.0, pick=None):
        """a real scanned leaf (see leaves.py), stem at pos. col: the colour it gets, its own veins and spots stay"""
        lib = library()
        at = lib['at'][kind]
        x0, x1, y0, y1, w = at[s.r.randint(len(at)) if pick is None else pick % len(at)]
        u, v = np.meshgrid(np.linspace(0, 1, res[0]), np.linspace(-1, 1, res[1]), indexing='ij')
        W = L * w * wide * 0.5
        side = 1 if s.r.rand() < 0.5 else -1
        z = -curl * u**2 * L + fold * np.abs(v) * W
        q = np.stack([v * W + bend * u**2 * L * 0.5, u * L, z], -1).reshape(-1, 3)
        R = Matrix.Rotation(ang - math.pi / 2, 3, 'Z') @ Matrix.Rotation(tilt, 3, 'X') @ Matrix.Rotation(roll, 3, 'Y')
        n, m = res
        c = np.broadcast_to(np.asarray(col, np.float32), (n * m, 3))
        if tip is not None:
            c = c + (np.asarray(tip) - c) * (u.reshape(-1, 1) ** 1.4)
        P, F, UV, C, k = s.ph
        P.append((q @ np.array(R).T + np.asarray(pos, np.float32)).astype(np.float32))
        F += [(k + i * m + j, k + i * m + j + 1, k + (i + 1) * m + j + 1, k + (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)]
        UV.append(np.stack([x0 + (x1 - x0) * (v.reshape(-1) * side * 0.5 + 0.5), y0 + (y1 - y0) * u.reshape(-1)], 1).astype(np.float32))
        C.append(np.concatenate([c, np.ones((n * m, 1), np.float32)], 1).astype(np.float32))
        s.ph[4] = k + n * m

    def ball(s, pos, r, col, squash=(1, 1, 1), n=10):
        P, F = [], []
        for i in range(n + 1):
            for j in range(n * 2):
                a, b = math.pi * i / n, math.pi * j / n
                P.append((math.sin(a) * math.cos(b) * r * squash[0] + pos[0], math.sin(a) * math.sin(b) * r * squash[1] + pos[1], math.cos(a) * r * squash[2] + pos[2]))
        for i in range(n):
            for j in range(n * 2):
                F.append((i * n * 2 + j, i * n * 2 + (j + 1) % (n * 2), (i + 1) * n * 2 + (j + 1) % (n * 2), (i + 1) * n * 2 + j))
        s.add(P, F, np.full((len(P), 2), 2.5), col)

    def stem(s, pts, r, col, k=6):
        pts = np.asarray(pts, np.float32)
        T = unit(np.gradient(pts, axis=0))
        r = np.broadcast_to(r, (len(pts),))
        P = []
        for p, t, q in zip(pts, T, r):
            a = unit(np.cross(t, V(0, 0, 1)))
            b = np.cross(a, t)
            P += [p + (a * math.cos(i / k * 6.283) + b * math.sin(i / k * 6.283)) * q for i in range(k)]
        F = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(pts) - 1) for j in range(k)]
        s.add(P, F, np.full((len(P), 2), 2.5), col)

    def shoot(s, name, w=512, h=512, half=(1.0, 1.0), light=1.0, sun=0.0, spp=36, glow=0.0):
        """colour, cut-out and bump. sun: a little light from the top of the card, for depth"""
        os.makedirs(f'{WORK}/cards', exist_ok=True)
        if os.path.exists(f'{WORK}/cards/{name}_n.png') and not os.environ.get('FRESH'):
            return  # already photographed. delete the file (or set FRESH=1) to take it again
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc = bpy.context.scene
        sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = 'CYCLES', spp, True
        sc.render.film_transparent, sc.view_settings.view_transform = True, 'Standard'
        sc.render.resolution_x, sc.render.resolution_y = w, h
        objs = []
        for P, F, UV, C, real in ((s.P, s.F, s.UV, s.C, False), (*s.ph[:4], True)):
            if not P:
                continue
            me = bpy.data.meshes.new('l')
            me.from_pydata(np.concatenate(P).tolist(), [], F)
            me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
            uv = np.concatenate(UV)
            idx = np.array([i for f in F for i in f])
            me.uv_layers.new(name='uv').data.foreach_set('uv', uv[idx].ravel())
            a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', np.concatenate(C).astype(np.float32).ravel())
            o = bpy.data.objects.new('l', me)
            sc.collection.objects.link(o)
            objs.append((me, real))
        sc.cycles.transparent_max_bounces = 40
        cam = bpy.data.cameras.new('c')
        cam.type, cam.ortho_scale = 'ORTHO', 2 * max(half[0], half[1])
        co = bpy.data.objects.new('c', cam)
        co.location = (0, 0, 10)
        sc.collection.objects.link(co)
        sc.camera = co
        wd = bpy.data.worlds.new('w')
        sc.world = wd
        wd.use_nodes = True
        bg = wd.node_tree.nodes['Background']
        bg.inputs[0].default_value, bg.inputs[1].default_value = (1, 1, 1, 1), light
        if sun:
            l = bpy.data.lights.new('s', 'SUN')
            l.energy, l.angle = sun, 0.6
            lo = bpy.data.objects.new('s', l)
            lo.rotation_euler = (-0.75, 0.25, 0)
            sc.collection.objects.link(lo)
        for me, real in objs:
            me.materials.append(leaf_material(glow, real))
        f = f'{WORK}/cards/{name}'
        sc.render.image_settings.color_mode = 'RGBA'
        sc.render.image_settings.color_depth = '8'
        sc.render.filepath = f + '.png'
        bpy.ops.render.render(write_still=True)
        for me, real in objs:
            me.materials.clear()
            me.materials.append(normal_material(real))
        sc.view_settings.view_transform = 'Raw'
        sc.cycles.samples, sc.cycles.use_denoising = 16, False
        sc.render.filepath = f + '_n.png'
        bpy.ops.render.render(write_still=True)
        log('card', name)


def vein_picture():
    """one grey leaf: pale middle rib, side veins, darker edge. multiplied with the leaf colour"""
    f = f'{WORK}/cards/_vein.png'
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        n = 256
        y, x = np.mgrid[0:n, 0:n] / (n - 1)
        u, v = 1 - y, np.abs(x * 2 - 1)
        g = 0.80 + 0.12 * fbm(np.stack([x * 9, y * 9, 0 * x], -1).reshape(-1, 3), 1.0, 4).reshape(n, n)
        side = np.abs(((u * 6.5 - v * 1.6) % 1) - 0.5) * 2
        g += 0.13 * sstep(0.80, 1.0, side) * (1 - v * 0.6)
        g += 0.22 * np.exp(-((v / 0.05) ** 2))
        g -= 0.10 * sstep(0.7, 1.0, v)
        cv2.imwrite(f, np.clip(g * 255, 0, 255).astype(np.uint8))
    return f


_LIB = {}


def library():
    """all scanned leaves on one sheet. Their colour is evened out, so a card can give them any green"""
    if _LIB:
        return _LIB
    import json
    from leaves import SETS, info

    f = f'{WORK}/leaf/_sheet.png'
    ims = {k: (cv2.imread(info(k)[0], -1), info(k)[1]) for k in SETS}
    W = max(a.shape[1] for a, _ in ims.values())
    H = sum(a.shape[0] for a, _ in ims.values())
    out, y, at = np.zeros((H, W, 4), np.uint8), 0, {}
    for k, (a, j) in ims.items():
        h, w = a.shape[0], a.shape[1] // j['n']
        at[k] = []
        for i in range(j['n']):
            q = a[:, i * w : (i + 1) * w].astype(np.float32) / 255
            c, al = lin(q[..., :3]), q[..., 3]
            m = c[al > 0.6].mean(0)
            own = 0.3  # how much of the scan's own colour stays
            l = c.mean(-1, keepdims=True) / m.mean()
            d = (l * (1 - own) + c / m * own) ** 0.8 * 0.45
            out[y : y + h, i * w : (i + 1) * w] = np.dstack([srgb(np.clip(d, 0, 1)), al]) * 255 + 0.5
            e = 1.5
            at[k].append(((i * w + e) / W, ((i + 1) * w - e) / W, 1 - (y + h - e) / H, 1 - (y + e) / H, j['wide'][i]))
        y += h
    cv2.imwrite(f, out)
    _LIB.update(file=f, at=at)
    return _LIB


def scan_nodes(nt):
    N, L = nt.nodes.new, nt.links.new
    tx, mx, tr = N('ShaderNodeTexImage'), N('ShaderNodeMixShader'), N('ShaderNodeBsdfTransparent')
    tx.image = bpy.data.images.load(library()['file'], check_existing=True)
    tx.image.alpha_mode = 'CHANNEL_PACKED'
    L(tx.outputs['Alpha'], mx.inputs[0])
    L(tr.outputs[0], mx.inputs[1])
    return tx, mx


def leaf_material(glow, real=False):
    if real:
        m = bpy.data.materials.new('scan')
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        N, L = nt.nodes.new, nt.links.new
        tx, cut = scan_nodes(nt)
        at, mul, d, t, mx, out = N('ShaderNodeVertexColor'), N('ShaderNodeVectorMath'), N('ShaderNodeBsdfDiffuse'), N('ShaderNodeBsdfTranslucent'), N('ShaderNodeMixShader'), N('ShaderNodeOutputMaterial')
        at.layer_name = 'c'
        mul.operation = 'MULTIPLY_ADD'
        up = N('ShaderNodeVectorMath')
        up.operation, up.inputs[1].default_value = 'SCALE', (1, 1, 1)
        up.inputs['Scale'].default_value = 1 / 0.45
        L(tx.outputs['Color'], up.inputs[0])
        L(at.outputs['Color'], mul.inputs[0])
        L(up.outputs[0], mul.inputs[1])
        mul.inputs[2].default_value = (0, 0, 0)
        for q in (d, t):
            L(mul.outputs[0], q.inputs['Color'])
        mx.inputs[0].default_value = 0.3
        L(d.outputs[0], mx.inputs[1])
        L(t.outputs[0], mx.inputs[2])
        L(mx.outputs[0], cut.inputs[2])
        L(cut.outputs[0], out.inputs[0])
        return m
    m = bpy.data.materials.new('leaf')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = nt.nodes.new
    L = nt.links.new
    out, d, t, mx = N('ShaderNodeOutputMaterial'), N('ShaderNodeBsdfDiffuse'), N('ShaderNodeBsdfTranslucent'), N('ShaderNodeMixShader')
    at, tx, mul = N('ShaderNodeVertexColor'), N('ShaderNodeTexImage'), N('ShaderNodeMix')
    at.layer_name = 'c'
    tx.image = bpy.data.images.load(vein_picture())
    tx.image.colorspace_settings.name = 'Non-Color'
    mul.data_type, mul.blend_type, mul.inputs[0].default_value = 'RGBA', 'MULTIPLY', 1.0
    fix = N('ShaderNodeMix')  # stems and balls keep the plain colour, petals show only faint ribs
    fix.data_type, fix.inputs[6].default_value = 'RGBA', (1, 1, 1, 1)
    L(at.outputs['Alpha'], fix.inputs[0])
    L(tx.outputs['Color'], fix.inputs[7])
    L(at.outputs['Color'], mul.inputs[6])
    L(fix.outputs[2], mul.inputs[7])
    for q in (d, t):
        L(mul.outputs[2], q.inputs['Color'])
    mx.inputs[0].default_value = 0.3
    L(d.outputs[0], mx.inputs[1])
    L(t.outputs[0], mx.inputs[2])
    end = mx.outputs[0]
    if glow:
        e, ad = N('ShaderNodeEmission'), N('ShaderNodeAddShader')
        e.inputs[1].default_value = glow
        L(mul.outputs[2], e.inputs[0])
        L(end, ad.inputs[0])
        L(e.outputs[0], ad.inputs[1])
        end = ad.outputs[0]
    L(end, out.inputs[0])
    return m


def normal_material(real=False):
    m = bpy.data.materials.new('n')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out, e, g, a = nt.nodes.new('ShaderNodeOutputMaterial'), nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new('ShaderNodeVectorMath')
    a.operation = 'MULTIPLY_ADD'
    a.inputs[1].default_value, a.inputs[2].default_value = (0.5,) * 3, (0.5,) * 3
    nt.links.new(g.outputs['Normal'], a.inputs[0])
    nt.links.new(a.outputs[0], e.inputs[0])
    if real:
        _, cut = scan_nodes(nt)
        nt.links.new(e.outputs[0], cut.inputs[2])
        nt.links.new(cut.outputs[0], out.inputs[0])
    else:
        nt.links.new(e.outputs[0], out.inputs[0])
    return m


def picture(name, w, h, cut=0.45):
    """colour (linear), alpha, bump of a finished card, colour spread under the edges"""
    a = cv2.imread(f'{WORK}/cards/{name}.png', -1)[..., [2, 1, 0, 3]].astype(np.float32) / 255
    n = cv2.imread(f'{WORK}/cards/{name}_n.png', -1)[..., [2, 1, 0, 3]].astype(np.float32) / 255
    if a.shape[1] != w or a.shape[0] != h:
        a, n = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA), cv2.resize(n, (w, h), interpolation=cv2.INTER_AREA)
    al = a[..., 3].copy()
    have = al > 0.5
    col = bleed(lin(a[..., :3]), have)
    k = cv2.GaussianBlur(col, (0, 0), 3)
    col = np.where(have[..., None], col, k)
    nn = bleed(n[..., :3] * 2 - 1, have)
    nn[..., 2] = np.maximum(nn[..., 2], 0.15)
    b = 9  # never let a picture touch its neighbour
    al[:b], al[-b:], al[:, :b], al[:, -b:] = 0, 0, 0, 0
    return col, np.clip((al - 0.5) * 1.6 + 0.5, 0, 1), unit(nn)


# ---------- layouts ----------
def shade_of(r, base, spread=0.18, warm=0.12):
    """leaf colours that differ a little in light and in warmth"""
    k = 1 + r.uniform(-spread, spread)
    w = r.uniform(-warm, warm)
    return np.clip(np.asarray(base) * k * np.array([1 + w * 1.6, 1 + w * 0.3, 1 - w * 0.8]), 0, 1)


def clump(seed, base, tip, kind='oval', n=46, L=0.46, W=0.30, spread=0.70, curl=0.35, berries=None):
    """a full ball of leaves seen from outside, solid in the middle, leafy at the rim"""
    s = Shot(seed)
    r = s.r
    for i in range(n * 2):
        low = i < n
        f = (i % n + 0.5) / n
        rad = spread * (f**0.5) * (1.02 if low else 0.86)
        a = i * 2.39996 + r.uniform(-0.25, 0.25)
        z = (0.55 if not low else 0.12) * (1 - f) + r.uniform(-0.04, 0.04)
        d = a + r.uniform(-0.85, 0.85)
        k = r.uniform(0.82, 1.15)
        c = shade_of(r, base) * (0.72 if low else 1.0)
        s.leaf(
            (math.cos(a) * (rad - 0.18), math.sin(a) * (rad - 0.18), z),
            d,
            L * k,
            L * k * W / 0.46,
            c,
            kind,
            tilt=0.55 * (1 - f) - 0.1 + r.uniform(-0.2, 0.2),
            roll=r.uniform(-0.4, 0.4),
            curl=curl,
            fold=0.3,
            tip=shade_of(r, tip) * (0.75 if low else 1.0),
        )
    if berries is not None:
        for i in range(7):
            a, q = r.uniform(0, 6.28), 0.55 * r.uniform(0.1, 1) ** 0.5
            for j in range(3):
                s.ball((math.cos(a) * q + r.uniform(-0.05, 0.05), math.sin(a) * q + r.uniform(-0.05, 0.05), 0.72 + 0.03 * j), 0.055, shade_of(r, berries, 0.1, 0.05))
    return s


def spray(seed, base, tip, twig, kind='oval', L=0.44, W=0.28, pairs=6):
    """a twig with leaves on both sides, root at the bottom middle"""
    s = Shot(seed)
    r = s.r
    pts = [(math.sin(t * 2.2) * 0.07, -0.98 + t * 1.5, 0.02 * t) for t in np.linspace(0, 1, 12)]
    s.stem(pts, np.linspace(0.035, 0.012, 12), twig)
    for i in range(pairs * 2 + 1):
        t = 0.18 + 0.82 * i / (pairs * 2)
        p = pts[int(t * 11)]
        side = -1 if i % 2 else 1
        a = math.pi / 2 - side * (1.15 - 0.55 * t) if i < pairs * 2 else math.pi / 2
        k = 1.12 - 0.35 * abs(t - 0.45) + r.uniform(-0.08, 0.08)
        s.leaf(
            (p[0], p[1], r.uniform(0.0, 0.1)),
            a + r.uniform(-0.15, 0.15),
            L * k,
            L * k * W / 0.44,
            shade_of(r, base),
            kind,
            tilt=r.uniform(-0.1, 0.35),
            roll=r.uniform(-0.35, 0.35),
            curl=0.3,
            fold=0.3,
            tip=shade_of(r, tip),
        )
    return s


def frond(seed, base, tip, twig, n=26, L=0.62, W=0.11, kind='long', droop=0.5, half=0.5, taper=0.55, start=0.06, gap=1.0):
    """a feather of leaflets. fills a tall card: x from -half to half, y from -1 to 1"""
    s = Shot(seed)
    r = s.r
    pts = [(0, -0.99 + 1.9 * t, 0.1) for t in np.linspace(0, 1, 14)]
    s.stem(pts, np.linspace(0.03, 0.008, 14), twig)
    for i in range(n):
        t = start + (0.99 - start) * i / (n - 1)
        prof = math.sin(math.pi * min(1, 0.12 + t * 0.95) ** 0.8) ** taper
        for side in (-1, 1):
            a = math.pi / 2 - side * (1.22 - 0.75 * t**2) + r.uniform(-0.06, 0.06)
            k = L * (0.18 + 0.82 * prof) * r.uniform(0.93, 1.05)
            s.leaf(
                (0, -0.99 + 1.9 * t, 0.1 + 0.02 * (i % 2)),
                a,
                k,
                W * (0.55 + 0.45 * prof) * gap,
                shade_of(r, base, 0.14, 0.08),
                kind,
                tilt=-0.1 + r.uniform(-0.1, 0.1),
                roll=side * -0.35,
                curl=droop * 0.3,
                fold=0.35,
                tip=shade_of(r, tip, 0.1, 0.05),
                res=(8, 5),
            )
    return s


def head(seed, petal, tip, core, n=9, L=0.86, W=0.52, kind='petal', rings=1, cup=0.25):
    """a flower from above"""
    s = Shot(seed)
    r = s.r
    for q in range(rings):
        k = 1 - 0.27 * q
        for i in range(n):
            a = (i + 0.5 * (q % 2)) / n * 6.283 + r.uniform(-0.05, 0.05)
            s.leaf(
                (math.cos(a) * 0.08, math.sin(a) * 0.08, 0.08 * q + 0.01 * (i % 2)),
                a,
                L * k * r.uniform(0.94, 1.04),
                W * k,
                shade_of(r, petal, 0.07, 0.04),
                kind,
                tilt=cup + 0.22 * q,
                curl=0.25,
                fold=-0.12,
                tip=tip,
                veins=0.35,
                res=(13, 7),
            )
    s.ball((0, 0, 0.12 + 0.08 * rings), 0.21, core, (1, 1, 0.55))
    for i in range(40):
        a, q = i * 2.4, 0.19 * ((i + 0.5) / 40) ** 0.5
        s.ball((math.cos(a) * q, math.sin(a) * q, 0.2 + 0.08 * rings + 0.03 * (1 - i / 40)), 0.026, np.asarray(core) * r.uniform(0.75, 1.3), n=4)
    return s


def bough(seed, kinds, base, tip, twig, L=0.44, sides=5, wide=0.60, light=(0.55, 1.0), fill=1.0, half=0.75, flowers=None):
    """the end of a leafy branch, seen from outside: a twig with side twigs, real leaves in two layers.
    The stem is at the bottom middle, the tips point up and out. This is what every tree crown is sewn from."""
    s = Shot(seed)
    r = s.r
    pick = lambda: kinds[r.randint(len(kinds))]
    bow = r.uniform(-0.10, 0.10)
    main = [(bow * math.sin(t * 3.0), -0.99 + t * 1.55, 0.0) for t in np.linspace(0, 1, 10)]
    twigs = [(main, 1.0)]
    for i in range(sides):
        t = 0.10 + 0.62 * i / max(sides - 1, 1)
        q = np.array(main[int(t * 9)])
        side = -1 if i % 2 else 1
        a = math.pi / 2 - side * (1.12 - 0.50 * t + r.uniform(-0.10, 0.10))
        l = wide * (1.05 - 0.55 * t) * r.uniform(0.88, 1.08)
        twigs.append(([tuple(q + np.array([math.cos(a - side * -0.30 * u) * l * u, math.sin(a - side * -0.30 * u) * l * u, 0.03 * u])) for u in np.linspace(0, 1, 7)], 0.8))
    for layer in (0, 1):
        for pts, k in twigs:
            pts = np.array(pts)
            if layer == 1:
                s.stem(pts + V(0, 0, 0.02), np.linspace(0.020, 0.007, len(pts)) * k, twig)
            ln_ = float(np.linalg.norm(np.diff(pts, axis=0), axis=1).sum())
            n = max(3, int(round(ln_ / (L * 0.34) * fill)))
            for j in range(n):
                t = max(0.13 if k == 1.0 else 0.0, (j + 0.6 + 0.2 * r.rand()) / n)
                f = t * (len(pts) - 1)
                i = min(int(f), len(pts) - 2)
                p = pts[i] + (pts[i + 1] - pts[i]) * (f - i)
                d = pts[i + 1] - pts[i]
                a0 = math.atan2(d[1], d[0])
                for side in (-1, 1):
                    end = j == n - 1
                    a = a0 - side * ((0.28 if end else 0.88) + r.uniform(-0.22, 0.22))
                    q = L * (0.80 + 0.35 * math.sin(math.pi * min(1, t * 0.8 + 0.15))) * r.uniform(0.82, 1.12) * (1.0 if layer else 1.08)
                    z = 0.16 * layer + r.uniform(0.0, 0.10)
                    for _ in range(3):  # no leaf is cut off by the edge of the picture: turn it up, then make it smaller
                        x, y = p[0] + math.cos(a) * q, p[1] + math.sin(a) * q
                        if abs(x) + 0.08 < half and -0.97 < y < 0.97:
                            break
                        a, q = a + (math.pi / 2 - a) * 0.35, q * 0.9
                    else:
                        continue
                    c = shade_of(r, base, 0.16, 0.10) * light[layer]
                    s.scan(pick(), (p[0], p[1], z), a, q, c, tilt=r.uniform(-0.15, 0.30), roll=side * r.uniform(-0.1, 0.45), curl=r.uniform(0.1, 0.35), fold=0.35, tip=shade_of(r, tip, 0.12, 0.08) * light[layer], bend=r.uniform(-0.25, 0.25))
    if flowers:
        flowers(s, twigs)
    return s


def wing(seed, base, tip, rib, n=24, old=False, half=0.25):
    """one side of a palm frond: the rib runs up the left edge, long separate leaflets point out and up"""
    s = Shot(seed)
    r = s.r
    x0 = -half + 0.040  # the outermost pixels of a card are always empty, so the rib stands a little further in
    s.stem([(x0, -1, 0.02), (x0, 0.3, 0.02), (x0, 0.97, 0.02)], (0.020, 0.013, 0.005), rib)
    for i in range(n):
        t = (i + 0.5) / n
        y = -0.93 + 1.80 * t
        a = math.radians(66 - 40 * t**1.3) + r.uniform(-0.06, 0.06)
        prof = min(1.0, 0.50 + t * 2.4) * (1 - max(0, t - 0.55) / 0.45 * 0.52)
        L = min(0.50 * prof * r.uniform(0.92, 1.04), (2 * half - 0.08) / math.sin(a), (0.985 - y) / max(math.cos(a), 0.05))
        if old and r.rand() < 0.22:
            continue
        w = 0.046 * (0.72 + 0.28 * prof) * (0.7 if old else 1.0)
        s.leaf((x0, y, 0.01 * (i % 2)), math.pi / 2 - a, L * (r.uniform(0.5, 1.0) if old else 1), w, shade_of(r, base, 0.15, 0.08), 'long', tilt=r.uniform(-0.05, 0.05), roll=-0.25, curl=0.12, fold=0.4, tip=shade_of(r, tip, 0.12, 0.08), veins=0.55, res=(11, 5))
    return s
