// shape.js: flat and solid shapes, sorting them, folding, shape puzzles, angles, cubes for volume, and where things are.
import {
  kind,
  INK,
  WHITE,
  ONE,
  TEN,
  HUN,
  THO,
  PINK,
  TEAL,
  SUN,
  RED,
  CYCLE,
  col,
  isInt,
  isNum,
  span,
  clamp,
  round,
  txt,
  rect,
  circle,
  line,
  path,
  knob,
  tick,
  shade,
} from './kit.js';
import { isThing, thing, thingNames } from './things.js';

// ---------- the shapes: corners in a box from -1 to 1 ----------
const poly = (n, turn = 0) =>
  span(n, (i) => {
    const a = (i / n) * 2 * Math.PI + turn;
    return [Math.sin(a), -Math.cos(a)];
  });
export const FLAT = {
  triangle: poly(3),
  right_triangle: [
    [-0.85, -0.85],
    [0.95, 0.75],
    [-0.85, 0.75],
  ],
  tall_triangle: [
    [0, -1],
    [0.5, 0.9],
    [-0.5, 0.9],
  ],
  obtuse_triangle: [
    [-1, -0.6],
    [1, 0.6],
    [-0.2, 0.6],
  ],
  odd_triangle: [
    [-1, 0.6],
    [0.3, -0.6],
    [1, 0.6],
  ],
  square: [
    [-0.8, -0.8],
    [0.8, -0.8],
    [0.8, 0.8],
    [-0.8, 0.8],
  ],
  rectangle: [
    [-1, -0.55],
    [1, -0.55],
    [1, 0.55],
    [-1, 0.55],
  ],
  rhombus: [
    [0, -0.95],
    [0.68, 0],
    [0, 0.95],
    [-0.68, 0],
  ],
  trapezoid: [
    [-0.5, -0.6],
    [0.5, -0.6],
    [1, 0.6],
    [-1, 0.6],
  ],
  parallelogram: [
    [-0.55, -0.55],
    [1, -0.55],
    [0.55, 0.55],
    [-1, 0.55],
  ],
  kite: [
    [0, -1],
    [0.62, -0.32],
    [0, 1],
    [-0.62, -0.32],
  ],
  // four sides, all different, no square corner, nothing parallel: nobody can take it for a square
  quad: [
    [-1, -0.7],
    [-0.15, -1],
    [1, -0.35],
    [-0.9, 1],
  ],
  pentagon: poly(5),
  hexagon: poly(6, Math.PI / 6),
  octagon: poly(8, Math.PI / 8),
  arrow: [
    [0, -1],
    [0.85, -0.1],
    [0.35, -0.1],
    [0.35, 0.9],
    [-0.35, 0.9],
    [-0.35, -0.1],
    [-0.85, -0.1],
  ],
  ell: [
    [-0.8, -0.9],
    [-0.1, -0.9],
    [-0.1, 0.25],
    [0.8, 0.25],
    [0.8, 0.9],
    [-0.8, 0.9],
  ],
};
export const SIDES = Object.fromEntries(Object.entries(FLAT).map(([k, v]) => [k, v.length]));
export const FOLDS = {
  triangle: [0, 60, 120],
  tall_triangle: [0],
  square: [0, 45, 90, 135],
  rectangle: [0, 90],
  rhombus: [0, 90],
  trapezoid: [0],
  kite: [0],
  pentagon: [0, 36, 72, 108, 144],
  hexagon: [0, 30, 60, 90, 120, 150],
  octagon: [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5],
  arrow: [0],
  heart: [0],
  semicircle: [0],
  parallelogram: [],
  right_triangle: [],
  odd_triangle: [],
  obtuse_triangle: [],
  quad: [],
  ell: [],
};
const P = (l, k) => 'M' + l.map(([x, y]) => `${round(x * k, 100)} ${round(y * k, 100)}`).join('L') + 'z',
  st = 4.5;
const CURVE = {
  circle: (k, c) => circle(0, 0, k * 0.9, c, { st }),
  oval: (k, c) => `<ellipse rx="${k}" ry="${k * 0.62}" fill="${c}" stroke="${INK}" stroke-width="${st}"/>`,
  semicircle: (k, c) => path(`M${-k} ${k * 0.45}a${k} ${k} 0 0 1 ${2 * k} 0z`, c, { st }),
  quarter: (k, c) => path(`M${-k * 0.7} ${k * 0.7}V${-k * 0.8}a${k * 1.5} ${k * 1.5} 0 0 1 ${k * 1.5} ${k * 1.5}z`, c, { st }),
  heart: (k, c) =>
    path(
      `M0 ${k * 0.85}C${-k * 1.5} ${-k * 0.2} ${-k * 0.8} ${-k * 1.2} 0 ${-k * 0.45}C${k * 0.8} ${-k * 1.2} ${k * 1.5} ${-k * 0.2} 0 ${k * 0.85}z`,
      c,
      { st },
    ),
  open: (k) => path(`M${-k * 0.5} ${-k * 0.4}L${-k * 0.9} ${k * 0.8}H${k * 0.9}L0 ${-k * 0.9}`, 'none', { st: 7 }),
  wavy: (k, c) =>
    path(
      `M0 ${-k * 0.9}Q${k * 0.1} ${k * 0.2} ${k * 0.9} ${k * 0.75}Q0 ${k * 0.35} ${-k * 0.9} ${k * 0.75}Q${-k * 0.1} ${k * 0.1} 0 ${-k * 0.9}z`,
      c,
      { st },
    ),
};
// The corners of a solid, front ones first. The last one hides behind, and h says which corners it is joined to.
const slab = (a, b, d) => {
  const x = -(a + d) / 2,
    y = -(b + d) / 2 + d,
    F = [[x, y], [x + a, y], [x + a, y + b], [x, y + b], [x + d, y - d], [x + a + d, y - d], [x + a + d, y + b - d]]; // prettier-ignore
  return { p: [...F, [x + d, y + b - d]], h: [3, 4, 6] };
};
export const CORNERS = {
  cube: slab(1.15, 1.15, 0.5),
  box: slab(1.6, 0.75, 0.4),
  pyramid: { p: [[0, -0.95], [-0.9, 0.4], [-0.05, 0.85], [0.9, 0.35], [0.05, -0.1]], h: [0, 1, 3] }, // prettier-ignore
  prism: { p: [[-0.9, 0.7], [-0.35, -0.5], [0.2, 0.7], [0.4, -0.8], [0.95, 0.35], [-0.15, 0.36]], h: [0, 3, 4] }, // prettier-ignore
};
// Edges that hide behind are dashed, so that nobody has to guess how many corners there are.
const dashed = `fill="none" stroke="${INK}" stroke-width="2.600" stroke-dasharray="7 6" opacity=".6"`;
const behind = (s, k) => {
  const { p, h } = CORNERS[s],
    [x, y] = p.at(-1);
  return `<path d="${h.map((i) => `M${x * k} ${y * k}L${p[i][0] * k} ${p[i][1] * k}`).join('')}" ${dashed}/>`;
};
const SOLID = {
  cube: (k, c) => {
    const a = k * 1.15,
      d = k * 0.5,
      x = -(a + d) / 2,
      y = -(a + d) / 2 + d;
    return (
      path(`M${x} ${y}h${a}v${a}h${-a}z`, c, { st }) +
      path(`M${x + a} ${y}l${d} ${-d}v${a}l${-d} ${d}z`, shade(c, -0.25), { st }) +
      path(`M${x} ${y}l${d} ${-d}h${a}l${-d} ${d}z`, shade(c, 0.35), { st }) +
      behind('cube', k)
    );
  },
  box: (k, c) => {
    const a = k * 1.6,
      b = k * 0.75,
      d = k * 0.4,
      x = -(a + d) / 2,
      y = -(b + d) / 2 + d;
    return (
      path(`M${x} ${y}h${a}v${b}h${-a}z`, c, { st }) +
      path(`M${x + a} ${y}l${d} ${-d}v${b}l${-d} ${d}z`, shade(c, -0.25), { st }) +
      path(`M${x} ${y}l${d} ${-d}h${a}l${-d} ${d}z`, shade(c, 0.35), { st }) +
      behind('box', k)
    );
  },
  sphere: (k, c) =>
    circle(0, 0, k * 0.88, c, { st }) +
    `<ellipse cx="${-k * 0.3}" cy="${-k * 0.36}" rx="${k * 0.24}" ry="${k * 0.15}" fill="#fff" opacity=".65"/><path d="M${-k * 0.88} 0a${k * 0.88} ${k * 0.26} 0 0 0 ${k * 1.76} 0" fill="none" stroke="${INK}" stroke-width="2.500" opacity=".35"/>`,
  cylinder: (k, c) =>
    path(`M${-k * 0.62} ${-k * 0.62}V${k * 0.62}a${k * 0.62} ${k * 0.24} 0 0 0 ${k * 1.24} 0V${-k * 0.62}z`, c, { st }) +
    `<ellipse cy="${-k * 0.62}" rx="${k * 0.62}" ry="${k * 0.24}" fill="${shade(c, 0.4)}" stroke="${INK}" stroke-width="${st}"/>` +
    `<path d="M${-k * 0.62} ${k * 0.62}a${k * 0.62} ${k * 0.24} 0 0 1 ${k * 1.24} 0" ${dashed}/>`,
  cone: (k, c) =>
    path(`M0 ${-k * 0.95}L${-k * 0.68} ${k * 0.6}a${k * 0.68} ${k * 0.25} 0 0 0 ${k * 1.36} 0z`, c, { st }) +
    `<path d="M${-k * 0.68} ${k * 0.6}a${k * 0.68} ${k * 0.25} 0 0 1 ${k * 1.36} 0" ${dashed}/>`,
  pyramid: (k, c) =>
    path(`M0 ${-k * 0.95}L${-k * 0.9} ${k * 0.4}L${-k * 0.05} ${k * 0.85}z`, c, { st }) +
    path(`M0 ${-k * 0.95}L${-k * 0.05} ${k * 0.85}L${k * 0.9} ${k * 0.35}z`, shade(c, -0.25), { st }) +
    behind('pyramid', k),
  prism: (k, c) =>
    path(`M${-k * 0.9} ${k * 0.7}L${-k * 0.35} ${-k * 0.5}L${k * 0.2} ${k * 0.7}z`, c, { st }) +
    path(`M${-k * 0.35} ${-k * 0.5}L${k * 0.4} ${-k * 0.8}L${k * 0.95} ${k * 0.35}L${k * 0.2} ${k * 0.7}z`, shade(c, -0.22), { st }) +
    behind('prism', k),
};
const ray = (x1, y1, x2, y2, both) => {
    const a = Math.atan2(y2 - y1, x2 - x1),
      h = (x, y, t) =>
        `M${x} ${y}L${x - Math.cos(t - 0.5) * 15} ${y - Math.sin(t - 0.5) * 15}M${x} ${y}L${x - Math.cos(t + 0.5) * 15} ${y - Math.sin(t + 0.5) * 15}`;
    return path(`M${x1} ${y1}L${x2} ${y2}${h(x2, y2, a)}${both ? h(x1, y1, a + Math.PI) : ''}`, 'none', { st: 6 });
  },
  ptD = (x, y) => circle(x, y, 7, RED, { st: 3 });
const ang = (k, d) => {
  const a = (d * Math.PI) / 180,
    r = k * 0.34;
  return (
    ray(-k * 0.4, k * 0.5, k * 0.95, k * 0.5) +
    ray(-k * 0.4, k * 0.5, -k * 0.4 + Math.cos(a) * k * 1.3, k * 0.5 - Math.sin(a) * k * 1.3) +
    (d === 90
      ? path(`M${-k * 0.4 + 18} ${k * 0.5}v-18h-18`, 'none', { sc: RED, st: 4 })
      : path(`M${-k * 0.4 + r} ${k * 0.5}A${r} ${r} 0 0 0 ${-k * 0.4 + Math.cos(a) * r} ${k * 0.5 - Math.sin(a) * r}`, 'none', { sc: RED, st: 4 })) +
    ptD(-k * 0.4, k * 0.5)
  );
};
const LINES = {
  point: () => ptD(0, 0),
  line: (k) => ray(-k, k * 0.3, k, -k * 0.3, true),
  segment: (k) => line(-k * 0.9, k * 0.3, k * 0.9, -k * 0.3, { w: 6 }) + ptD(-k * 0.9, k * 0.3) + ptD(k * 0.9, -k * 0.3),
  ray: (k) => ray(-k * 0.9, k * 0.3, k, -k * 0.3) + ptD(-k * 0.9, k * 0.3),
  parallel: (k) => ray(-k, -k * 0.35, k, -k * 0.35, true) + ray(-k, k * 0.4, k, k * 0.4, true),
  perpendicular: (k) => ray(-k, 0, k, 0, true) + ray(0, -k * 0.9, 0, k * 0.9, true) + path('M0 -17h17v17', 'none', { sc: RED, st: 4 }),
  crossing: (k) => ray(-k, k * 0.35, k, -k * 0.35, true) + ray(-k * 0.6, -k * 0.7, k * 0.7, k * 0.6, true),
  acute: (k) => ang(k, 42),
  right_angle: (k) => ang(k, 90),
  obtuse: (k) => ang(k * 0.9, 128),
  straight: (k) => ray(0, 0, k, 0) + ray(0, 0, -k, 0) + ptD(0, 0),
};
export const shapeNames = [...Object.keys(FLAT), ...Object.keys(CURVE), ...Object.keys(SOLID), ...Object.keys(LINES)];
export const shapeArt = (name, k, c) =>
  FLAT[name] ? path(P(FLAT[name], k), c, { st }) : (CURVE[name] || SOLID[name] || LINES[name] || CURVE.circle)(k, c);
const rot = (l, a) => {
  const t = (a * Math.PI) / 180;
  return l.map(([x, y]) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]);
};
// Extra ink on a shape: numbers on the sides, dots on the corners, square corner marks.
function notes(q, k, mark) {
  if (mark === 'corners' && CORNERS[q.s])
    return CORNERS[q.s].p.map(([x, y], i, all) => circle(x * k, y * k, 9, i === all.length - 1 ? '#fff' : RED, { st: 3.5 })).join('');
  const l = FLAT[q.s] && rot(FLAT[q.s], q.r || 0);
  if (!l) return '';
  const n = l.length;
  let h = '';
  const cx = l.reduce((a, p) => a + p[0], 0) / n,
    cy = l.reduce((a, p) => a + p[1], 0) / n;
  if (mark === 'sides')
    h += l
      .map((p, i) => {
        const b = l[(i + 1) % n],
          mx = (p[0] + b[0]) / 2,
          my = (p[1] + b[1]) / 2,
          dx = mx - cx,
          dy = my - cy,
          d = Math.hypot(dx, dy) || 1;
        return (
          circle(mx * k + (dx / d) * 17, my * k + (dy / d) * 17, 14, SUN, { st: 3 }) +
          txt(mx * k + (dx / d) * 17, my * k + (dy / d) * 17, i + 1, { s: 18 })
        );
      })
      .join('');
  if (mark === 'corners') h += l.map((p) => circle(p[0] * k, p[1] * k, 10, RED, { st: 3.5 })).join('');
  if (mark === 'right')
    h += l
      .map((p, i) => {
        const a = l[(i + n - 1) % n],
          b = l[(i + 1) % n],
          u = [a[0] - p[0], a[1] - p[1]],
          v = [b[0] - p[0], b[1] - p[1]],
          lu = Math.hypot(...u),
          lv = Math.hypot(...v),
          dot = (u[0] * v[0] + u[1] * v[1]) / lu / lv;
        if (Math.abs(dot) > 0.02) return '';
        const e = 16,
          x = p[0] * k,
          y = p[1] * k;
        return path(
          `M${x + (u[0] / lu) * e} ${y + (u[1] / lu) * e}l${(v[0] / lv) * e} ${(v[1] / lv) * e}L${x + (v[0] / lv) * e} ${y + (v[1] / lv) * e}`,
          'none',
          { sc: RED, st: 4 },
        );
      })
      .join('');
  if (mark === 'sym')
    h += (FOLDS[q.s] || [])
      .map((a) => {
        const t = ((a + (q.r || 0)) * Math.PI) / 180;
        return line(-Math.sin(t) * k * 1.2, Math.cos(t) * k * 1.2, Math.sin(t) * k * 1.2, -Math.cos(t) * k * 1.2, { c: RED, w: 4, dash: '9 8' });
      })
      .join('');
  return h;
}
const shapeSpots = (s) => {
  const n = s.list.length,
    bins = s.bins;
  if (bins) {
    const bw = 620 / bins.length - 12;
    return {
      k: Math.min(38, 560 / n / 2),
      bin: (i) => [10 + (bw + 12) * i + bw / 2, 100],
      bw,
      bh: 180,
      home: (i, m) => [320 + (i - (m - 1) / 2) * Math.min(104, 620 / m), 250],
      h: 306,
      inB: (i, j) => [10 + (bw + 12) * i + bw / 2 + ((j % 3) - 1) * Math.min(76, bw / 3), 82 + Math.floor(j / 3) * 66],
    };
  }
  const per = n <= 4 ? n : Math.ceil(n / 2),
    rows = Math.ceil(n / per),
    k = Math.min(rows > 1 ? 58 : 98, 600 / per / 2.7),
    rh = k * 2.3 + (s.list.some((q) => q.t) ? 40 : 14);
  return {
    k,
    home: (i) => {
      const r = Math.floor(i / per),
        m = Math.min(per, n - r * per);
      return [320 + ((i % per) - (m - 1) / 2) * (616 / per), 18 + k * 1.1 + r * rh];
    },
    h: 18 + rows * rh + 12,
    rh,
  };
};
kind('shapes', {
  about: 'Shapes to name, compare, pick, sort or fold. Flat shapes, solid shapes, and lines and angles.',
  fields: {
    list: `1 to 8 shapes, like [{"s":"square"},{"s":"triangle","r":20}] (needed). s is one of: ${shapeNames.join(', ')}. More: r turn in degrees, size 0.5 to 1.2, c colour, t a word under it`,
    mark: 'sides (numbers the sides), corners (dots), right (square corner marks) or sym (all the fold lines)',
    bins: 'for hands sort: 2 or 3 bin names',
    put: 'which bin each shape is in, -1 for none',
    on: 'which shapes are picked, a list of places from 0',
    fold: 'for hands fold: where the fold line points, in degrees',
  },
  hands: { pick: 'tap the shapes that fit, tap again to undo', sort: 'drag shapes into the bins', fold: 'turn the fold line of the first shape' },
  state: '{ on: [picked places, in order], put, bins, fold, folds (true when the line is a line of symmetry) }',
  parts: 's0 is the first shape',
  ex: { k: 'shapes', list: [{ s: 'triangle' }, { s: 'square' }, { s: 'circle' }, { s: 'hexagon' }] },
  exs: [
    { k: 'shapes', list: [{ s: 'pentagon' }], mark: 'sides' },
    {
      k: 'shapes',
      list: [
        { s: 'cube', t: 'cube' },
        { s: 'cone', t: 'cone' },
        { s: 'cylinder', t: 'cylinder' },
        { s: 'sphere', t: 'sphere' },
      ],
    },
    { k: 'shapes', list: [{ s: 'parallel' }, { s: 'perpendicular' }, { s: 'ray' }, { s: 'obtuse' }] },
    { k: 'shapes', list: [{ s: 'rectangle' }], mark: 'sym' },
    { k: 'shapes', list: [{ s: 'rhombus' }], hands: 'fold' },
    { k: 'shapes', list: [{ s: 'square' }, { s: 'kite' }, { s: 'triangle' }, { s: 'pentagon' }], bins: ['4 sides', 'not 4 sides'], hands: 'sort' },
  ],
  exh: { k: 'shapes', list: [{ s: 'triangle' }, { s: 'square' }, { s: 'odd_triangle', r: 20 }, { s: 'open' }], hands: 'pick' },
  check(s, bad) {
    if (!Array.isArray(s.list) || !s.list.length || s.list.length > 8) return bad('list must be 1 to 8 shapes');
    for (const q of s.list) {
      if (!q || !shapeNames.includes(q.s)) return bad(`unknown shape "${q?.s}"`);
      if (q.r != null && !isNum(q.r, -360, 360)) bad('r must be degrees');
      if (q.size != null && !isNum(q.size, 0.3, 1.3)) bad('size must be 0.3 to 1.3');
      if (q.t != null && (typeof q.t !== 'string' || q.t.length > 18)) bad('t must be a short word');
    }
    if (s.mark != null && !['sides', 'corners', 'right', 'sym'].includes(s.mark)) bad('mark must be sides, corners, right or sym');
    if (
      s.bins != null &&
      (!Array.isArray(s.bins) || s.bins.length < 2 || s.bins.length > 3 || !s.bins.every((b) => typeof b === 'string' && b.length <= 24))
    )
      bad('bins must be 2 or 3 short names');
    if (s.hands === 'sort' && !s.bins) bad('bins are missing');
    if (s.hands === 'fold' && !(s.list[0].s in FOLDS)) bad('this shape cannot be folded');
    if (s.on != null && !Array.isArray(s.on)) bad('on must be a list');
    if (s.put != null && (!Array.isArray(s.put) || s.put.length !== s.list.length)) bad('put must have one entry for every shape');
  },
  norm: (s) => ({ on: [], fold: 20, ...s, bins: s.hands === 'sort' || s.put ? s.bins : undefined, put: s.put || s.list.map(() => -1) }),
  draw(s) {
    const L = shapeSpots(s),
      nodes = [],
      cnt = {},
      free = s.put.filter((v) => v < 0).length;
    let loose = 0;
    if (s.bins)
      s.bins.forEach((b, i) => {
        const [x, y] = L.bin(i);
        nodes.push({
          k: 'bin' + i,
          x,
          y,
          z: 0,
          svg:
            rect(-L.bw / 2, -L.bh / 2, L.bw, L.bh, 20, shade(CYCLE[(i + 1) % 8], 0.75), { st: 4 }) +
            `<rect x="${-L.bw / 2 + 2}" y="${-L.bh / 2 + 2}" width="${L.bw - 4}" height="38" rx="18" fill="${CYCLE[(i + 1) % 8]}"/>` +
            txt(0, -L.bh / 2 + 21, b, { s: 24, max: L.bw - 20 }),
        });
      });
    s.list.forEach((q, i) => {
      const b = s.bins ? s.put[i] : -1,
        [x, y] = b >= 0 ? L.inB(b, (cnt[b] = (cnt[b] ?? -1) + 1)) : L.home(s.bins ? loose++ : i, s.bins ? free : 0),
        k = L.k * (q.size || 1) * (s.hands === 'fold' ? 0.9 : 1),
        on = s.on.includes(i),
        c = col(q.c, i);
      nodes.push({
        k: 's' + i,
        p: 's' + i,
        x,
        y,
        s: b >= 0 ? 0.74 : 1,
        z: 1,
        delay: s.hands ? 0 : i * 90,
        on: s.hands === 'sort' ? 'carry' : s.hands === 'pick' ? 'tap' : null,
        id: 's' + i,
        hit: [k, k],
        svg:
          (on ? rect(-L.k * 1.15, -L.k * 1.12, L.k * 2.3, L.k * 2.24, 18, '#fff3cf', { sc: '#d98a00', st: 5 }) : '') +
          `<g transform="rotate(${q.r || 0})">${shapeArt(q.s, k, c)}</g>` +
          (s.mark ? notes(q, k, s.mark) : '') +
          (on ? circle(L.k * 0.95, -L.k * 0.92, 15, '#2cc36b', { st: 3 }) + tick(L.k * 0.95 - 2, -L.k * 0.92, 0.75, WHITE) : ''),
      });
      if (q.t) nodes.push({ k: 't' + i, x, y: y + L.k * 1.1 + 24, z: 1, svg: txt(0, 0, q.t, { s: 26, max: 600 / Math.min(4, s.list.length) }) });
    });
    if (s.hands === 'fold') {
      const [x, y] = L.home(0),
        a = (s.fold * Math.PI) / 180,
        r = L.k * 1.3,
        ok = (FOLDS[s.list[0].s] || []).some((f) => Math.abs(((((s.fold - (s.list[0].r || 0) - f) % 180) + 270) % 180) - 90) < 0.6);
      nodes.push(
        {
          k: 'fold',
          x,
          y,
          z: 2,
          svg: line(-Math.sin(a) * r, Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a) * r, { c: ok ? '#14803f' : RED, w: 6, dash: ok ? '' : '11 9' }),
        },
        {
          k: 'fg',
          x: x + Math.sin(a) * r,
          y: y - Math.cos(a) * r,
          z: 3,
          on: 'slide',
          id: 'fold',
          hit: [40, 40],
          svg: circle(0, 0, 20, SUN, { st: 4 }),
        },
      );
    }
    return { w: 640, h: L.h, nodes, alt: s.list.map((q) => q.s.replace(/_/g, ' ')).join(', ') };
  },
  bg: (s) => (s.hands === 'fold' ? 'slide' : null),
  act(s, e) {
    const L = shapeSpots(s),
      id = String(e.id);
    if (s.hands === 'fold' && (e.type === 'slide' || e.type === 'end')) {
      const [x, y] = L.home(0);
      let a = (Math.atan2(e.x - x, y - e.y) * 180) / Math.PI;
      for (const f of FOLDS[s.list[0].s])
        for (const g of [f - 360, f - 180, f, f + 180]) {
          const t = g + (s.list[0].r || 0);
          if (Math.abs(a - t) < 7) a = t;
        }
      return { ...s, fold: round(a, 10) };
    }
    if (id[0] !== 's') return null;
    const i = +id.slice(1);
    if (s.hands === 'pick' && e.type === 'tap') {
      e.sfx = 'pop';
      return { ...s, on: s.on.includes(i) ? s.on.filter((q) => q !== i) : [...s.on, i] };
    }
    if (s.hands !== 'sort') return null;
    const put = s.put.slice();
    let to = -1;
    if (e.type === 'tap') to = put[i] >= s.bins.length - 1 ? -1 : put[i] + 1;
    else
      s.bins.forEach((_, q) => {
        const [x, y] = L.bin(q);
        if (Math.abs(x - e.x) < L.bw / 2 + 6 && Math.abs(y - e.y) < L.bh / 2 + 14) to = q;
      });
    if (to === put[i]) return null;
    put[i] = to;
    return { ...s, put };
  },
  read(s) {
    const f = FOLDS[s.list[0].s];
    return {
      on: s.on.slice().sort((a, b) => a - b),
      put: s.put,
      done: !s.put.includes(-1),
      fold: s.fold,
      folds: !!f && f.some((a) => Math.abs(((((s.fold - (s.list[0].r || 0) - a) % 180) + 270) % 180) - 90) < 0.6),
    };
  },
});

// ---------- puzzle: make a shape from smaller shapes ----------
const T3 = 0.866,
  PUZ = {
    // pieces: [shape, x, y, size, turn] with size 1 = 70 pixels
    house: [
      ['square', 0, 0.55, 1, 0],
      ['roof', 0, -0.75, 1, 0],
    ],
    rectangle: [
      ['square', -0.8, 0, 1, 0],
      ['square', 0.8, 0, 1, 0],
    ],
    big_square: [
      ['square', -0.8, -0.8, 1, 0],
      ['square', 0.8, -0.8, 1, 0],
      ['square', -0.8, 0.8, 1, 0],
      ['square', 0.8, 0.8, 1, 0],
    ],
    square: [
      ['half', -0.4, 0.4, 1.6, 0],
      ['half', 0.4, -0.4, 1.6, 180],
    ],
    hexagon: span(6, (i) => ['tri', Math.sin((i * Math.PI) / 3), -Math.cos((i * Math.PI) / 3), 1, i % 2 ? 0 : 180]),
    triangle: [
      ['tri', 0, -0.9, 0.9, 0],
      ['tri', -0.9 * T3, 0.45, 0.9, 0],
      ['tri', 0.9 * T3, 0.45, 0.9, 0],
      ['tri', 0, 0, 0.9, 180],
    ],
    trapezoid: [
      ['tri', -T3, 0.1, 1, 0],
      ['tri', 0, -0.4, 1, 180],
      ['tri', T3, 0.1, 1, 0],
    ],
    rhombus: [
      ['tri', 0, -0.5, 1, 0],
      ['tri', 0, 0.5, 1, 180],
    ],
    fish: [
      ['diamond', -0.35, 0, 1, 0],
      ['tri', 1.1, 0, 0.62, 270],
    ],
    rocket: [
      ['roof', 0, -1.2, 1, 0],
      ['square', 0, 0.1, 1, 0],
      ['half2', -1.16, 0.42, 0.6, 0],
      ['half', 1.12, 0.58, 0.64, 0],
    ],
    circle: span(4, (i) => ['pie', 0, 0, 1.4, i * 90]),
  };
const PIECE = {
  square: FLAT.square,
  tri: FLAT.triangle,
  roof: [
    [0, -0.5],
    [1, 0.5],
    [-1, 0.5],
  ],
  half: [
    [-0.5, -1],
    [1, 0.5],
    [-0.5, 0.5],
  ],
  half2: [
    [0.6, -0.8],
    [0.6, 0.8],
    [-1, 0.8],
  ],
  diamond: [
    [-1, 0],
    [0, -0.62],
    [1, 0],
    [0, 0.62],
  ],
  pie: null,
};
const piece = (n, k, c) => (n === 'pie' ? path(`M0 0V${-k}A${k} ${k} 0 0 1 ${k} 0z`, c, { st }) : path(P(PIECE[n], k), c, { st }));
kind('puzzle', {
  about: 'Shape puzzles: put small shapes together to make a bigger one.',
  fields: {
    make: `what to make: ${Object.keys(PUZ).join(', ')} (needed)`,
    placed: 'which pieces are in place already, a list of places from 0, "all" for the finished picture',
  },
  hands: { build: 'drag the pieces onto the shadow, or tap a piece' },
  state: '{ placed (how many), done }',
  parts: 'p0 is the first piece',
  ex: { k: 'puzzle', make: 'house', placed: 'all' },
  exs: Object.keys(PUZ)
    .slice(1)
    .map((m) => ({ k: 'puzzle', make: m, placed: 'all' })),
  exh: { k: 'puzzle', make: 'hexagon', hands: 'build' },
  check(s, bad) {
    if (!Object.prototype.hasOwnProperty.call(PUZ, s.make)) return bad(`make must be one of: ${Object.keys(PUZ).join(', ')}`);
    if (s.placed != null && s.placed !== 'all' && !Array.isArray(s.placed)) bad('placed must be a list or "all"');
  },
  norm: (s) => ({ ...s, placed: s.placed === 'all' ? PUZ[s.make].map((_, i) => i) : s.placed || [] }),
  draw(s) {
    const l = PUZ[s.make],
      u = 62,
      cx = s.hands ? 210 : 320,
      cy = 154,
      nodes = [];
    l.forEach(([n, x, y, k, r], i) => {
      const X = cx + x * u,
        Y = cy + y * u,
        on = s.placed.includes(i);
      nodes.push({ k: 'sh' + i, x: X, y: Y, r, z: 0, from: { o: 0 }, svg: `<g opacity=".5">${piece(n, k * u, '#c3cbdc')}</g>` });
      const j = i % 6,
        hx = 480 + (j % 2) * 104,
        hy = 62 + Math.floor(j / 2) * 94;
      nodes.push({
        k: 'p' + i,
        p: 'p' + i,
        x: on ? X : hx,
        y: on ? Y : hy,
        r,
        s: on ? 1 : 0.74,
        z: on ? 1 : 2,
        delay: s.hands ? 0 : i * 130,
        on: s.hands && !on ? 'carry' : null,
        id: 'p' + i,
        hit: [44, 44],
        svg: piece(n, k * u, CYCLE[i % 8]),
      });
    });
    return { w: 640, h: 312, nodes, alt: `a ${s.make} puzzle` };
  },
  act(s, e) {
    if (String(e.id)[0] !== 'p') return null;
    const l = PUZ[s.make],
      i = +e.id.slice(1);
    if (s.placed.includes(i)) return null;
    let to = i;
    const same = (q) => l[q][0] === l[i][0] && l[q][3] === l[i][3];
    if (e.type === 'drop') {
      let d = 62;
      to = -1;
      l.forEach((q, j) => {
        const k = Math.hypot(210 + q[1] * 62 - e.x, 154 + q[2] * 62 - e.y);
        if (k < d && same(j) && !s.placed.includes(j) && q[4] === l[i][4]) {
          d = k;
          to = j;
        }
      });
    }
    if (to < 0) return null;
    e.sfx = 'thunk';
    return { ...s, placed: [...s.placed, to] };
  },
  read: (s) => ({ placed: s.placed.length, done: s.placed.length === PUZ[s.make].length }),
});

// ---------- angle ----------
const AX = 320,
  AY = 268,
  AR = 196,
  ap = (d, r) => [AX + Math.cos((d * Math.PI) / 180) * r, AY - Math.sin((d * Math.PI) / 180) * r];
kind('angle', {
  about: 'An angle, with or without a protractor. Two or three angles next to each other can be added.',
  fields: {
    deg: 'how wide it opens, 0 to 180 (needed, or parts)',
    pro: 'true shows the protractor',
    lab: 'true writes the degrees, "?" writes ?',
    parts: 'angles side by side, like [30, 45], null for the unknown one',
    whole: 'the real sizes when a part is null, a list',
    square: 'true marks a right angle with a square corner',
  },
  hands: { set: 'drag the arm' },
  state: '{ deg }',
  parts: 'arm, arc, pro',
  ex: { k: 'angle', deg: 60, pro: true, lab: true },
  exs: [
    { k: 'angle', deg: 90, square: true },
    { k: 'angle', parts: [30, null], whole: [30, 60] },
  ],
  exh: { k: 'angle', deg: 20, pro: true, hands: 'set' },
  check(s, bad) {
    if (s.parts != null) {
      const w = s.whole || s.parts;
      if (
        !Array.isArray(s.parts) ||
        s.parts.length < 2 ||
        s.parts.length > 4 ||
        !Array.isArray(w) ||
        w.length !== s.parts.length ||
        !w.every((v) => isNum(v, 1, 180)) ||
        w.reduce((a, b) => a + b, 0) > 180
      )
        bad('parts must be 2 to 4 angles, 180 at most; with null in parts, whole has the real sizes');
    } else if (!isNum(s.deg, 0, 180)) bad('deg must be 0 to 180');
  },
  draw(s) {
    const nodes = [],
      ps = s.parts ? s.whole || s.parts : [s.deg],
      arm = (d, key, c = INK) =>
        nodes.push({
          k: key,
          p: 'arm',
          x: AX,
          y: AY,
          r: -d,
          z: 3,
          dur: 700,
          svg: line(0, 0, 214, 0, { w: 10 }) + line(2, 0, 212, 0, { w: 4, c }) + path('M206 -12l16 12-16 12z', c, { st: 4 }),
        });
    if (s.pro)
      nodes.push({
        k: 'pro',
        p: 'pro',
        z: 0,
        from: { o: 0 },
        svg:
          path(`M${AX - AR} ${AY}A${AR} ${AR} 0 0 1 ${AX + AR} ${AY}z`, '#e6f5ff', { st: 4.5 }) +
          span(37, (i) => {
            const d = i * 5,
              [x1, y1] = ap(d, AR),
              [x2, y2] = ap(d, AR - (i % 2 ? 10 : i % 6 ? 16 : 24));
            return line(x1, y1, x2, y2, { w: i % 6 ? 2 : 4 });
          }).join('') +
          span(13, (i) => txt(ap(i * 15, AR - 42)[0], ap(i * 15, AR - 42)[1] - (i % 12 ? 0 : 15), i * 15, { s: i % 2 ? 15 : 20 })).join('') +
          // the second row counts from the other end, like on a real one
          (s.lab
            ? ''
            : span(7, (i) => txt(ap(i * 30, AR - 72)[0], ap(i * 30, AR - 72)[1] - (i % 6 ? 0 : 15), 180 - i * 30, { s: 15, c: '#8592b0' })).join('')),
      });
    let a = 0;
    ps.forEach((d, i) => {
      const r = 74 + i * 14,
        [x1, y1] = ap(a, r),
        [x2, y2] = ap(a + d, r),
        c = [TEN, ONE, HUN, PINK][i],
        v = s.parts ? s.parts[i] : s.lab === '?' ? null : d;
      if (d > 0 && !(s.square && d === 90))
        nodes.push({
          k: 'arc' + i,
          p: 'arc',
          z: 1,
          from: { o: 0 },
          svg: path(`M${AX} ${AY}L${x1} ${y1}A${r} ${r} 0 0 0 ${x2} ${y2}z`, c, { st: 4, op: 0.8 }),
        });
      if (s.square && d === 90) nodes.push({ k: 'arc' + i, p: 'arc', z: 1, svg: path(`M${AX} ${AY}h34v-34h-34z`, TEN, { st: 4 }) });
      if (s.lab || s.parts)
        nodes.push({
          k: 'lab' + i,
          x: ap(a + d / 2, r + 34)[0],
          y: ap(a + d / 2, r + 34)[1],
          z: 4,
          svg: txt(0, 0, v == null ? '?' : `${v}°`, { s: 30, c: v == null ? '#d0303f' : INK, halo: WHITE }),
        });
      a += d;
      if (i < ps.length - 1) arm(a, 'arm' + i, SUN);
    });
    arm(0, 'base', ONE);
    arm(a, 'armz', RED);
    nodes.push({ k: 'v', x: AX, y: AY, z: 5, svg: circle(0, 0, 10, SUN, { st: 4 }) });
    if (s.hands)
      nodes.push({
        k: 'grip',
        x: ap(s.deg, 206)[0],
        y: ap(s.deg, 206)[1],
        z: 6,
        from: { o: 1 },
        on: 'slide',
        id: 'arm',
        hit: [44, 44],
        svg: circle(0, 0, 21, SUN, { st: 4 }),
      });
    return { w: 640, h: 296, nodes, alt: s.hands || s.lab === '?' ? 'an angle' : `an angle of ${ps.join(' and ')} degrees` };
  },
  bg: (s) => (s.hands ? 'slide' : null),
  act(s, e) {
    if (e.type !== 'slide' && e.type !== 'end') return null;
    let d = (Math.atan2(AY - e.y, e.x - AX) * 180) / Math.PI;
    if (d < -90) d = 180;
    const v = clamp(Math.round(d / 5) * 5, 0, 180);
    return v === s.deg && e.type === 'slide' ? null : { ...s, deg: v };
  },
  read: (s) => ({ deg: s.parts ? null : s.deg }),
});

// ---------- cubes: volume ----------
const iso = (s) => {
  const L = s.l + (s.add?.l || 0),
    H = Math.max(s.h, s.add?.h || 0),
    W = Math.max(s.w, s.add?.w || 0),
    u = Math.min(46, 560 / ((L + W) * 0.866), 268 / ((L + W) * 0.5 + H)),
    x0 = 320 + ((W - L) * 0.866 * u) / 2,
    y0 = 18 + H * u;
  return { u, X: (x, y) => x0 + (x - y) * 0.866 * u, Y: (x, y, z) => y0 + (x + y) * 0.5 * u - z * u, h: y0 + (L + W) * 0.5 * u + 18 };
};
// One layer of a box as three painted faces with cube lines on them.
function layerArt(I, bx, by, l, w, z, c) {
  const { u } = I,
    X = (x, y) => round(I.X(x, y) - I.X(0, 0), 100),
    Y = (x, y, k) => round(I.Y(x, y, k) - I.Y(0, 0, 0), 100),
    q = (pts, f) => path('M' + pts.map(([x, y, k]) => `${X(x, y)} ${Y(x, y, k)}`).join('L') + 'z', f, { st: Math.max(2, u * 0.08) }),
    x1 = bx + l,
    y1 = by + w;
  let s = '';
  void z;
  for (let i = 0; i < l; i++)
    s += q(
      [
        [bx + i, y1, 0],
        [bx + i + 1, y1, 0],
        [bx + i + 1, y1, 1],
        [bx + i, y1, 1],
      ],
      c,
    );
  for (let i = 0; i < w; i++)
    s += q(
      [
        [x1, by + i, 0],
        [x1, by + i + 1, 0],
        [x1, by + i + 1, 1],
        [x1, by + i, 1],
      ],
      shade(c, -0.24),
    );
  for (let i = 0; i < l; i++)
    for (let j = 0; j < w; j++)
      s += q(
        [
          [bx + i, by + j, 1],
          [bx + i + 1, by + j, 1],
          [bx + i + 1, by + j + 1, 1],
          [bx + i, by + j + 1, 1],
        ],
        shade(c, 0.38),
      );
  return s;
}
kind('cubes', {
  about: 'A box built from unit cubes, layer by layer. For volume.',
  fields: {
    l: 'how long, 1 to 10 (needed)',
    w: 'how wide, 1 to 10 (needed)',
    h: 'how tall, 1 to 10 (needed)',
    shown: 'how many layers are filled so far',
    lab: 'true writes the three sizes',
    unit: 'cm, in, ft or m',
    add: 'a second box next to it on the right, like {"l":2,"w":3,"h":1}',
    open: 'true shows the glass box around it',
  },
  hands: { build: 'buttons make the box longer, wider or taller' },
  state: '{ l, w, h, vol }',
  parts: 'L0 is the bottom layer',
  ex: { k: 'cubes', l: 4, w: 3, h: 2, lab: true },
  exs: [
    { k: 'cubes', l: 3, w: 2, h: 4, shown: 1, open: true },
    { k: 'cubes', l: 3, w: 3, h: 3, add: { l: 2, w: 3, h: 1 } },
  ],
  exh: { k: 'cubes', l: 1, w: 1, h: 1, hands: 'build' },
  check(s, bad) {
    for (const f of ['l', 'w', 'h']) if (!isInt(s[f], 1, 10)) bad(`${f} must be 1 to 10`);
    if (s.shown != null && !isInt(s.shown, 0, s.h)) bad('shown must be 0 to h');
    if (s.add != null && !(isInt(s.add?.l, 1, 8) && isInt(s.add?.w, 1, 10) && isInt(s.add?.h, 1, 10))) bad('add must be like {"l":2,"w":3,"h":1}');
  },
  draw(s) {
    const I = iso(s),
      nodes = [],
      u = I.u,
      n = s.shown ?? s.h;
    for (let z = 0; z < n; z++)
      nodes.push({
        k: 'L' + z,
        p: 'L' + z,
        x: I.X(0, 0),
        y: I.Y(0, 0, z),
        z: 1 + z,
        from: { y: I.Y(0, 0, z) - 70, o: 0, s: 1 },
        delay: z * 220,
        svg: layerArt(I, 0, 0, s.l, s.w, z, [TEN, ONE, HUN, PINK, THO, TEAL][z % 6]),
      });
    if (s.add)
      for (let z = 0; z < s.add.h; z++)
        nodes.push({
          k: 'A' + z,
          x: I.X(0, 0),
          y: I.Y(0, 0, z),
          z: 20 + z,
          delay: 300 + z * 200,
          svg: layerArt(I, s.l, 0, s.add.l, s.add.w, z, [SUN, '#ff9fc4'][z % 2]),
        });
    if (s.open) {
      const q = (x, y, z) => `${I.X(x, y)} ${I.Y(x, y, z)}`;
      nodes.push({
        k: 'glass',
        z: 15,
        from: { o: 0 },
        svg: path(
          `M${q(0, s.w, 0)}L${q(0, s.w, s.h)}L${q(s.l, s.w, s.h)}L${q(s.l, 0, s.h)}L${q(0, 0, s.h)}L${q(0, s.w, s.h)}M${q(s.l, s.w, s.h)}L${q(s.l, s.w, 0)}L${q(0, s.w, 0)}M${q(s.l, s.w, 0)}L${q(s.l, 0, 0)}L${q(s.l, 0, s.h)}`,
          'none',
          { sc: '#7ec8f2', st: 4 },
        ),
      });
    }
    if (s.lab) {
      const T = (t) => `${t}${s.unit ? ' ' + s.unit : ''}`;
      nodes.push(
        { k: 'tl', x: I.X(s.l / 2, s.w) - 18, y: I.Y(s.l / 2, s.w, 0) + 22, z: 30, svg: txt(0, 0, T(s.l), { s: 28, c: '#1463b8', halo: WHITE }) },
        { k: 'tw', x: I.X(s.l, s.w / 2) + 24, y: I.Y(s.l, s.w / 2, 0) + 22, z: 30, svg: txt(0, 0, T(s.w), { s: 28, c: '#1463b8', halo: WHITE }) },
        {
          k: 'th',
          x: I.X(0, s.w) - (s.unit ? 44 : 26),
          y: I.Y(0, s.w, s.h / 2),
          z: 30,
          svg: txt(0, 0, T(s.h), { s: 28, c: '#1463b8', halo: WHITE }),
        },
      );
    }
    let h = I.h + (s.lab ? 20 : 0);
    if (s.hands) {
      h = Math.max(h, 250);
      [
        ['l', 'long'],
        ['w', 'wide'],
        ['h', 'tall'],
      ].forEach(([f, t], i) => {
        const x = 116 + i * 204;
        nodes.push(
          { k: 'n' + f, x, y: h + 34, z: 30, svg: rect(-90, -32, 180, 64, 18, WHITE, { st: 3.5 }) + txt(0, 0, `${s[f]} ${t}`, { s: 24, max: 82 }) },
          { k: 'm' + f, x: x - 66, y: h + 34, z: 31, on: 'tap', id: '-' + f, hit: [26, 32], svg: knob('−', '#ffb0cf', { w: 46, h: 54, s: 34 }) },
          { k: 'p' + f, x: x + 66, y: h + 34, z: 31, on: 'tap', id: '+' + f, hit: [26, 32], svg: knob('+', SUN, { w: 46, h: 54, s: 34 }) },
        );
      });
      h += 76;
    }
    return { w: 640, h, nodes, alt: `a box ${s.l} by ${s.w} by ${s.h}` };
  },
  act(s, e) {
    const id = String(e.id),
      f = id[1];
    if (e.type !== 'tap' || !'lwh'.includes(f || '-')) return null;
    const v = s[f] + (id[0] === '+' ? 1 : -1);
    return v < 1 || v > 6 ? null : { ...s, [f]: v, shown: undefined };
  },
  read: (s) => ({ l: s.l, w: s.w, h: s.h, vol: s.l * s.w * (s.shown ?? s.h) + (s.add ? s.add.l * s.add.w * s.add.h : 0) }),
});

// ---------- where: above, below, next to ----------
const REL = { above: [0, -112], below: [0, 104], beside: [134, 10], in: [0, -14], on: [0, -66], behind: [14, -66], front: [-14, 40] };
kind('where', {
  about: 'One thing and a box. Is it above, below, beside, in, on, behind or in front?',
  fields: { a: `the thing: ${thingNames.slice(0, 8).join(', ')}, ...`, rel: `where it is: ${Object.keys(REL).join(', ')}` },
  hands: { put: 'drag the thing to where it should go' },
  state: '{ rel }',
  parts: 'thing, box',
  ex: { k: 'where', a: 'frog', rel: 'above' },
  exs: ['behind', 'in', 'front'].map((rel) => ({ k: 'where', a: 'cat', rel })),
  exh: { k: 'where', a: 'frog', hands: 'put' },
  check(s, bad) {
    if (s.a != null && !isThing(s.a)) bad('unknown thing');
    if (s.rel != null && !REL[s.rel]) bad(`rel must be one of: ${Object.keys(REL).join(', ')}`);
    if (s.rel == null && !s.hands) bad('rel is missing');
  },
  norm: (s) => ({ a: 'frog', ...s }),
  draw(s) {
    const cx = 320,
      cy = 168,
      r = REL[s.rel] || [-230, 90],
      back = s.rel === 'behind' || s.rel === 'in',
      d = path('M-66 -34l22 -24h132l-22 24z', '#8a5a2a', { st: 4.5 }),
      f =
        rect(-66, -34, 132, 88, 6, '#d9a35c', { st: 4.5 }) +
        path('M66 -34l22 -24v88l-22 24z', '#b9793f', { st: 4.5 }) +
        path('M-66 8h132', 'none', { st: 3, sc: '#8a5a2a' }),
      nodes = [
        {
          k: 'back',
          p: 'box',
          x: cx,
          y: cy,
          z: 0,
          from: { o: 0 },
          svg: s.rel === 'on' || s.rel === 'above' || s.rel === 'behind' ? path('M-66 -34l22 -24h132l-22 24z', '#f0c98a', { st: 4.5 }) : d,
        },
        { k: 'box', p: 'box', x: cx, y: cy, z: 2, from: { o: 0 }, svg: f },
      ];
    nodes.push({
      k: 'th' + (back ? 'b' : ''),
      p: 'thing',
      x: cx + r[0],
      y: cy + r[1] - (s.rel === 'in' ? 40 : 0),
      z: s.rel === 'behind' ? -1 : back ? 1 : 3,
      on: s.hands ? 'carry' : null,
      id: 'th',
      hit: [42, 42],
      svg: thing(s.a, 88),
    });
    return { w: 640, h: 330, nodes, alt: `a ${s.a} and a box` };
  },
  act(s, e) {
    if (e.type === 'tap') return null;
    const x = e.x - 320,
      y = e.y - 168,
      c = Math.abs(x) < 78 ? (y < -92 ? 'above' : y < -52 ? 'on' : y < 40 ? 'in' : 'below') : Math.abs(y) < 100 ? 'beside' : null;
    if (!c) return null;
    e.sfx = 'boing';
    return { ...s, rel: c };
  },
  read: (s) => ({ rel: s.rel ?? null }),
});
