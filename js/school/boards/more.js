// more.js: sorting bins for things, matching two rows, quick-look dots, cutting a shape, mirror pictures, and shapes with real side lengths.
import {
  kind,
  INK,
  WHITE,
  SUN,
  RED,
  ONE,
  PINK,
  CYCLE,
  COLORS,
  isInt,
  isNum,
  span,
  round,
  txt,
  textW,
  rect,
  circle,
  line,
  path,
  knob,
  shade,
} from './kit.js';
import { isThing, thing, thingNames, tinted, TINTS } from './things.js';

const okBtn = (x, y, id, t, c, w = 64) => ({ k: 'btn' + id, x, y, z: 5, on: 'tap', id, hit: [w / 2, 32], svg: knob(t, c, { w, h: 60, s: 38 }) });
const TICK = (x, y) => circle(x, y, 15, '#2cc36b', { st: 3 }) + path(`M${x - 7} ${y}l5 6 9-11`, 'none', { sc: WHITE, st: 4 });

// ---------- bins: sort real things by color, size or kind ----------
const BIG_SMALL = { big: 1, small: 0.58 };
const binArt = (q, u) => (q.c ? tinted(q.t, u * (BIG_SMALL[q.size] || 0.84), COLORS[q.c]) : thing(q.t, u * (BIG_SMALL[q.size] || 0.84)));
function binSpots(s) {
  const b = s.bins?.length || 0,
    bw = b ? 620 / b - 12 : 0,
    bh = b ? 206 : 0,
    n = s.list.length,
    per = n > 5 ? Math.ceil(n / 2) : n,
    gap = Math.min(118, 620 / per),
    u = Math.min(92, gap - 8),
    rows = Math.ceil(n / per),
    inPer = bw > 280 ? 4 : 3,
    iu = Math.min(66, (bw - 20) / inPer);
  return {
    bw,
    bh,
    u,
    iu,
    bin: (i) => [10 + (bw + 12) * (i + 0.5) - 6, 8 + bh / 2],
    inB: (i, j) => [10 + (bw + 12) * (i + 0.5) - 6 + ((j % inPer) - (inPer - 1) / 2) * iu, 56 + iu / 2 + Math.floor(j / inPer) * (iu + 2)],
    home: (i) => {
      const r = Math.floor(i / per),
        m = Math.min(per, n - r * per);
      return [320 + ((i % per) - (m - 1) / 2) * gap, bh + 18 + u / 2 + r * (u + 10)];
    },
    h: bh + 26 + rows * (u + 10),
  };
}
const headArt = (b) =>
  b.t
    ? thing(b.t, 38)
    : b.c
      ? circle(0, 0, 14, COLORS[b.c], { st: 3.5 })
      : b.size
        ? `<g transform="scale(${b.size === 'big' ? 1 : 0.55})">${thing('monster', 40)}</g>`
        : '';
kind('bins', {
  about: 'Real things to sort into bins by color, size or kind. Good for sorting, counting each kind, and finding the one that does not belong.',
  fields: {
    list: `2 to 10 things, like [{"t":"sock","c":"red","size":"big"}] (needed). t is one of: ${thingNames.join(', ')}. c recolors: ${TINTS.join(', ')}. size: big or small`,
    bins: '2 or 3 bins, like [{"n":"red","c":"red"},{"n":"blue","c":"blue"}]. The picture on the bin: c a color, t a thing, or size big or small',
    put: 'which bin each thing is in, -1 for none',
    on: 'which things are picked, a list of places from 0',
    count: 'true writes how many are in every bin',
  },
  hands: { sort: 'drag things into the bins, or tap them to hop from bin to bin', pick: 'tap the things that fit, tap again to undo' },
  state: '{ put: [bin of every thing], on: [picked places, in order], in: { name: how many }, done }',
  parts: 'bin, item',
  ex: {
    k: 'bins',
    list: [
      { t: 'sock', c: 'red' },
      { t: 'sock', c: 'blue' },
      { t: 'sock', c: 'red' },
      { t: 'sock', c: 'yellow' },
    ],
  },
  exs: [
    {
      k: 'bins',
      list: [
        { t: 'button', c: 'red' },
        { t: 'button', c: 'blue' },
        { t: 'button', c: 'red' },
        { t: 'button', c: 'red' },
        { t: 'button', c: 'blue' },
      ],
      bins: [
        { n: 'red', c: 'red' },
        { n: 'blue', c: 'blue' },
      ],
      put: [0, 1, 0, 0, 1],
      count: true,
    },
    {
      k: 'bins',
      list: [
        { t: 'hat', size: 'big' },
        { t: 'hat', size: 'big' },
        { t: 'hat', size: 'small' },
        { t: 'hat', size: 'big' },
      ],
      hands: 'pick',
    },
  ],
  exh: {
    k: 'bins',
    list: [
      { t: 'monster', size: 'big' },
      { t: 'monster', size: 'small' },
      { t: 'monster', size: 'small' },
      { t: 'monster', size: 'big' },
    ],
    bins: [
      { n: 'big', size: 'big' },
      { n: 'small', size: 'small' },
    ],
    hands: 'sort',
  },
  check(s, bad) {
    if (!Array.isArray(s.list) || s.list.length < 2 || s.list.length > 10) return bad('list must be 2 to 10 things');
    for (const q of s.list) {
      if (!isThing(q?.t)) bad(`t must be one of: ${thingNames.join(', ')}`);
      if (q?.c != null && (!COLORS[q.c] || !TINTS.includes(q.t))) bad(`c needs a color name and one of these things: ${TINTS.join(', ')}`);
      if (q?.size != null && !BIG_SMALL[q.size]) bad('size must be big or small');
    }
    if (
      s.bins != null &&
      (!Array.isArray(s.bins) || s.bins.length < 2 || s.bins.length > 3 || !s.bins.every((b) => typeof b?.n === 'string' && b.n.length <= 16))
    )
      return bad('bins must be 2 or 3 like {"n":"red","c":"red"}');
    if (s.hands === 'sort' && !s.bins) bad('bins are missing');
    if (s.put != null && (!Array.isArray(s.put) || s.put.length !== s.list.length)) bad('put must have one entry for every thing');
    if (s.on != null && (!Array.isArray(s.on) || !s.on.every((v) => isInt(v, 0, s.list.length - 1)))) bad('on must be places in the list');
  },
  norm: (s) => ({ on: [], ...s, put: s.put || s.list.map(() => -1) }),
  draw(s) {
    const L = binSpots(s),
      nodes = [],
      cnt = {};
    (s.bins || []).forEach((b, i) => {
      const [x, y] = L.bin(i),
        c = b.c ? COLORS[b.c] : CYCLE[(i + 1) % 8],
        n = s.put.filter((v) => v === i).length,
        hw = textW(b.n, 30) + 46;
      nodes.push({
        k: 'b' + i,
        p: 'bin',
        x,
        y,
        z: 0,
        hit: [L.bw / 2, L.bh / 2],
        svg:
          rect(-L.bw / 2, -L.bh / 2, L.bw, L.bh, 22, shade(c, 0.8), { st: 4.5 }) +
          rect(-L.bw / 2 + 2, -L.bh / 2 + 2, L.bw - 4, 44, 20, WHITE, { st: 0 }) +
          `<g transform="translate(${round(-hw / 2 + 16, 100)} ${-L.bh / 2 + 24})">${headArt(b)}</g>` +
          txt(-hw / 2 + 42, -L.bh / 2 + 24, b.n, { s: 30, a: 'start', max: L.bw - 80 }),
      });
      if (s.count) nodes.push({ k: 'n' + i, x: x + L.bw / 2 - 24, y: y + L.bh / 2 - 24, z: 3, svg: circle(0, 0, 21, SUN) + txt(0, 0, n, { s: 27 }) });
    });
    s.list.forEach((q, i) => {
      const b = s.bins ? s.put[i] : -1,
        [x, y] = b >= 0 ? L.inB(b, (cnt[b] = (cnt[b] ?? -1) + 1)) : L.home(i),
        u = b >= 0 ? L.iu : L.u,
        on = s.on.includes(i);
      nodes.push({
        k: 'i' + i,
        p: 'item',
        x,
        y,
        s: u / L.u,
        z: 2,
        delay: s.hands ? 0 : i * 70,
        on: s.hands === 'sort' ? 'carry' : s.hands === 'pick' ? 'tap' : null,
        id: 'i' + i,
        hit: [L.u / 2, L.u / 2],
        svg:
          (on ? rect(-L.u / 2, -L.u / 2, L.u, L.u, 16, '#fff3cf', { sc: '#d98a00', st: 5 }) : '') +
          binArt(q, L.u) +
          (on ? TICK(L.u * 0.36, -L.u * 0.36) : ''),
      });
    });
    return { w: 640, h: L.h, nodes, alt: s.list.map((q) => [q.size, q.c, q.t].filter(Boolean).join(' ')).join(', ') };
  },
  act(s, e) {
    const i = +String(e.id).slice(1);
    if (e.id[0] !== 'i') return null;
    if (s.hands === 'pick') {
      if (e.type !== 'tap') return null;
      e.sfx = 'pop';
      return { ...s, on: s.on.includes(i) ? s.on.filter((q) => q !== i) : [...s.on, i] };
    }
    const L = binSpots(s),
      put = s.put.slice();
    let to = -1;
    if (e.type === 'tap') to = put[i] >= s.bins.length - 1 ? -1 : put[i] + 1;
    else
      s.bins.forEach((_, q) => {
        const [x, y] = L.bin(q);
        if (Math.abs(x - e.x) < L.bw / 2 + 6 && Math.abs(y - e.y) < L.bh / 2 + 16) to = q;
      });
    if (to === put[i]) return null;
    put[i] = to;
    e.sfx = 'pop';
    return { ...s, put };
  },
  read: (s) => ({
    put: s.put,
    on: s.on.slice().sort((a, b) => a - b),
    in: Object.fromEntries((s.bins || []).map((b, i) => [b.n, s.put.filter((v) => v === i).length])),
    done: !s.put.includes(-1),
  }),
});

// ---------- match: two rows, one with one ----------
kind('match', {
  about: 'Two rows of things matched up one with one, so he can see who has extra. Good for more, fewer, the same, and how many more.',
  fields: {
    a: 'the top row, like {"t":"frog","n":5} (needed), 0 to 10',
    b: 'the bottom row, like {"t":"hat","n":3} (needed), 0 to 10',
    lines: 'false hides the matching lines',
    ring: 'true puts a dashed ring around the extra ones',
  },
  hands: { even: 'the plus button adds one to the bottom row, tap one in the bottom row to take it away' },
  state: '{ a, b (how many), same, extra }',
  parts: 'top, bottom, line',
  ex: { k: 'match', a: { t: 'frog', n: 5 }, b: { t: 'hat', n: 3 } },
  exs: [{ k: 'match', a: { t: 'dog', n: 7 }, b: { t: 'sock', n: 4 }, ring: true }],
  exh: { k: 'match', a: { t: 'monster', n: 6 }, b: { t: 'cookie', n: 2 }, hands: 'even' },
  check(s, bad) {
    for (const f of ['a', 'b']) if (!s[f] || !isThing(s[f].t) || !isInt(s[f].n, 0, 10)) bad(`${f} must look like {"t":"frog","n":5}, 10 at most`);
  },
  draw(s) {
    const n = Math.max(s.a.n, s.b.n, s.hands ? Math.min(10, s.a.n + 1) : 0, 4),
      u = Math.min(78, (s.hands ? 540 : 616) / n),
      x = (i) => (s.hands ? 20 : 320 - (n * u) / 2) + (i + 0.5) * u,
      y = [54, 194],
      nodes = [],
      m = Math.min(s.a.n, s.b.n);
    nodes.push({
      k: 'bg',
      z: 0,
      from: { o: 1 },
      svg: rect(4, 8, 632, 92, 22, '#e6f3ff', { st: 0 }) + rect(4, 148, 632, 92, 22, '#ffeedd', { st: 0 }),
    });
    ['a', 'b'].forEach((f, r) =>
      span(s[f].n, (i) => {
        const more = i >= m && s.ring;
        nodes.push({
          k: f + i,
          p: r ? 'bottom' : 'top',
          x: x(i),
          y: y[r],
          z: 2,
          delay: s.hands ? 0 : i * 50,
          on: s.hands && r ? 'tap' : null,
          id: f + i,
          hit: [u / 2, 40],
          svg: (more ? circle(0, 0, u * 0.47, '#fff3cf', { sc: '#d98a00', st: 4, dash: '8 6' }) : '') + thing(s[f].t, u * 0.8),
        });
      }),
    );
    if (s.lines !== false)
      span(m, (i) =>
        nodes.push({
          k: 'l' + i,
          p: 'line',
          x: x(i),
          y: 0,
          z: 1,
          from: { o: 0, s: 1 },
          delay: i * 90,
          svg: line(0, y[0] + 40, 0, y[1] - 40, { w: 5, c: '#8fa0c4' }),
        }),
      );
    if (s.hands) nodes.push(okBtn(598, y[1], 'more', '+', SUN));
    return { w: 640, h: 248, nodes, alt: `${s.a.n} ${s.a.t} and ${s.b.n} ${s.b.t}` };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    if (e.id === 'more') {
      if (s.b.n >= 10) return null;
      e.sfx = 'pop';
      return { ...s, b: { ...s.b, n: s.b.n + 1 } };
    }
    return e.id[0] === 'b' && s.b.n > 0 ? { ...s, b: { ...s.b, n: s.b.n - 1 } } : null;
  },
  read: (s) => ({ a: s.a.n, b: s.b.n, same: s.a.n === s.b.n, extra: Math.abs(s.a.n - s.b.n) }),
});

// ---------- dots: a quick look ----------
const DICE = {
  0: [],
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
};
const dotSpots = (n, how) =>
  how === 'dice' && n <= 6
    ? DICE[n]
    : span(n, (i) => [((i % 5) - (Math.min(5, n) - 1) / 2) * 0.9, (Math.floor(i / 5) - (Math.ceil(n / 5) - 1) / 2) * 1.1]);
kind('dots', {
  about:
    'Dots for a quick look: like on dice, or in rows of five. With peek a sleepy monster covers them again and again, so he sees the amount and does not count.',
  fields: {
    parts: '1 to 3 groups of dots, 0 to 10 in each, like [4] or [5, 2] (needed)',
    how: 'dice (up to 6 in a group) or row (rows of five)',
    peek: 'true: the monster hides them, peeks, and hides them again',
    nums: 'true writes how many under each group',
  },
  hands: {},
  state: '{ n, parts }',
  parts: 'dot, card',
  ex: { k: 'dots', parts: [5] },
  exs: [
    { k: 'dots', parts: [4, 3], nums: true },
    { k: 'dots', parts: [8], how: 'row' },
    { k: 'dots', parts: [5], peek: true },
  ],
  check(s, bad) {
    if (!Array.isArray(s.parts) || !s.parts.length || s.parts.length > 3 || !s.parts.every((v) => isInt(v, 0, 10)))
      return bad('parts must be 1 to 3 numbers from 0 to 10');
    if (s.how != null && !['dice', 'row'].includes(s.how)) bad('how must be dice or row');
  },
  draw(s) {
    const g = s.parts.length,
      how = s.how || (Math.max(...s.parts) <= 6 ? 'dice' : 'row'),
      w = how === 'dice' ? 190 : g > 1 ? 300 : 360,
      H = how === 'dice' ? 190 : 150,
      nodes = [];
    let id = 0;
    s.parts.forEach((n, i) => {
      const x = 320 + (i - (g - 1) / 2) * (w + 18),
        k = how === 'dice' ? 54 : w / 5.6;
      nodes.push({ k: 'card' + i, p: 'card', x, y: 14 + H / 2, z: 0, svg: rect(-w / 2, -H / 2, w, H, 30, WHITE, { st: 5 }) });
      for (const [dx, dy] of dotSpots(n, how))
        nodes.push({
          k: 'd' + id++,
          p: 'dot',
          x: x + dx * k,
          y: 14 + H / 2 + dy * (how === 'dice' ? k : 52),
          z: 1,
          svg: circle(0, 0, 20, i % 2 ? PINK : ONE, { st: 4 }),
        });
      if (s.nums) nodes.push({ k: 'n' + i, x, y: H + 44, z: 1, svg: txt(0, 0, n, { s: 40 }) });
    });
    const W = g * (w + 18) + 8;
    if (s.peek)
      nodes.push({
        k: 'lid',
        x: 320,
        y: 14 + H / 2,
        z: 6,
        from: { o: 1, s: 1 },
        svg:
          `<g class="bd-peek">${rect(-W / 2, -H / 2 - 9, W, H + 18, 36, '#9a6bff', { st: 5 })}` +
          `${path('M-62 -14q20 16 40 0M22 -14q20 16 40 0', 'none', { st: 6 })}${path('M-20 28q20 16 40 0', 'none', { st: 6 })}${txt(0, H / 2 - 20, 'z z z', { s: 26, c: '#e9ddff' })}</g>`,
      });
    return { w: 640, h: H + (s.nums ? 78 : 30), nodes, alt: s.peek ? 'dots, look fast' : `${s.parts.join(' and ')} dots` };
  },
  read: (s) => ({ n: s.parts.reduce((a, b) => a + b, 0), parts: s.parts }),
});

// ---------- cut: the same shape, cut in different ways ----------
const cutParts = (q, w, h) => {
  // every piece as a list of corners, inside a w by h box
  const box = (x, y, a, b) => [
    [x, y],
    [x + a, y],
    [x + a, y + b],
    [x, y + b],
  ];
  if (q.how === 'x')
    return [
      [
        [0, 0],
        [w, 0],
        [w / 2, h / 2],
      ],
      [
        [w, 0],
        [w, h],
        [w / 2, h / 2],
      ],
      [
        [w, h],
        [0, h],
        [w / 2, h / 2],
      ],
      [
        [0, h],
        [0, 0],
        [w / 2, h / 2],
      ],
    ];
  if (q.how === 'corner')
    return [
      [
        [0, 0],
        [w, 0],
        [0, h],
      ],
      [
        [w, 0],
        [w, h],
        [0, h],
      ],
    ];
  if (q.how === 'uneven') {
    const cuts = { 2: [0, 0.3, 1], 3: [0, 0.2, 0.62, 1], 4: [0, 0.14, 0.36, 0.6, 1] }[q.c || 3];
    return cuts.slice(1).map((v, i) => box(cuts[i] * w, 0, (v - cuts[i]) * w, h));
  }
  const r = q.r || 1,
    c = q.c || 1;
  return span(r * c, (i) => box(((i % c) * w) / c, (Math.floor(i / c) * h) / r, w / c, h / r));
};
const cutN = (q) => ({ x: 4, corner: 2, uneven: q.c || 3 })[q.how] || (q.r || 1) * (q.c || 1);
kind('cut', {
  about:
    'The same brownie or poster cut in different ways: rows, columns, corner to corner, or badly. Shows that equal parts can have different shapes.',
  fields: {
    list: '1 to 6 pieces of food to cut, like [{"r":2,"c":2}] (needed). r rows and c columns, or how: x (4 triangles), corner (2 triangles), uneven (c bad parts). n parts are colored, or cols: whole columns that are colored. t a word under it',
    square: 'true for squares, else long rectangles',
    on: 'which ones are picked, a list of places from 0',
  },
  hands: { cut: 'the buttons cut the first one into more or fewer rows and columns', pick: 'tap the ones that fit, tap again to undo' },
  state: '{ on: [picked places, in order], r, c, parts (of the first one) }',
  parts: 'w0 is the first one',
  ex: {
    k: 'cut',
    list: [
      { r: 1, c: 4, n: 1 },
      { r: 2, c: 2, n: 1 },
      { how: 'x', n: 1 },
    ],
  },
  exs: [{ k: 'cut', list: [{ r: 1, c: 2 }, { how: 'corner' }, { how: 'uneven', c: 2 }], square: true, hands: 'pick' }],
  exh: { k: 'cut', list: [{ r: 1, c: 1 }], hands: 'cut' },
  check(s, bad) {
    if (!Array.isArray(s.list) || !s.list.length || s.list.length > 6) return bad('list must have 1 to 6 things');
    for (const q of s.list) {
      if (q.how != null && !['x', 'corner', 'uneven'].includes(q.how)) bad('how must be x, corner or uneven');
      if ((q.r != null && !isInt(q.r, 1, 6)) || (q.c != null && !isInt(q.c, 1, 8))) bad('r must be 1 to 6 and c 1 to 8');
      if (q.how === 'uneven' && q.c != null && !isInt(q.c, 2, 4)) bad('uneven takes c from 2 to 4');
      if (q.n != null && !isInt(q.n, 0, cutN(q))) bad('n cannot be more than the parts');
      if (q.cols != null && !isInt(q.cols, 0, q.c || 1)) bad('cols cannot be more than the columns');
    }
  },
  norm: (s) => ({ on: [], ...s }),
  draw(s) {
    const n = s.list.length,
      per = n > 3 ? 3 : n,
      rows = Math.ceil(n / per),
      cell = 624 / per,
      h = s.hands === 'cut' ? 190 : rows > 1 ? 124 : 160,
      w = Math.min(cell - 34, s.square ? h : h * (n === 1 ? 1.9 : 1.45)),
      gap = h + (s.list.some((q) => q.t) ? 62 : 30),
      nodes = [];
    s.list.forEach((q, i) => {
      const r = Math.floor(i / per),
        m = Math.min(per, n - r * per),
        x = 320 + ((i % per) - (m - 1) / 2) * cell,
        y = 20 + h / 2 + r * gap,
        on = s.on.includes(i),
        body = cutParts(q, w, h)
          .map((p, j) =>
            path(
              'M' + p.map(([a, b]) => `${round(a - w / 2, 100)} ${round(b - h / 2, 100)}`).join('L') + 'z',
              (q.cols != null ? j % (q.c || 1) < q.cols : j < (q.n || 0)) ? '#ffa321' : '#fff0d9',
              { st: 4.5 },
            ),
          )
          .join('');
      nodes.push({
        k: 'w' + i,
        p: 'w' + i,
        x,
        y,
        z: 1,
        on: s.hands === 'pick' ? 'tap' : null,
        id: 'w' + i,
        hit: [w / 2, h / 2],
        svg:
          (on ? rect(-w / 2 - 12, -h / 2 - 11, w + 24, h + 22, 16, '#d8f5df', { sc: '#22a75a', st: 5 }) : '') +
          body +
          (on ? TICK(w / 2 + 2, -h / 2 - 2) : ''),
      });
      if (q.t) nodes.push({ k: 't' + i, x, y: y + h / 2 + 26, z: 1, svg: txt(0, 0, q.t, { s: 28, max: cell - 6 }) });
    });
    let H = 20 + rows * gap;
    if (s.hands === 'cut') {
      const y = H + 48;
      nodes.push(
        { k: 'tr', x: 160, y: y - 42, z: 1, svg: txt(0, 0, 'cuts across', { s: 24, c: '#59617d' }) },
        { k: 'tc', x: 480, y: y - 42, z: 1, svg: txt(0, 0, 'cuts down', { s: 24, c: '#59617d' }) },
        okBtn(116, y + 6, 'r-', '−', PINK, 76),
        okBtn(204, y + 6, 'r+', '+', SUN, 76),
        okBtn(436, y + 6, 'c-', '−', PINK, 76),
        okBtn(524, y + 6, 'c+', '+', SUN, 76),
      );
      H += 96;
    }
    return { w: 640, h: H, nodes, alt: s.list.map((q) => `${cutN(q)} ${q.how === 'uneven' ? 'uneven ' : ''}parts`).join(', ') };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const id = String(e.id);
    if (s.hands === 'pick') {
      const i = +id.slice(1);
      e.sfx = 'pop';
      return { ...s, on: s.on.includes(i) ? s.on.filter((q) => q !== i) : [...s.on, i] };
    }
    const f = id[0],
      d = id[1] === '+' ? 1 : -1,
      q = { ...s.list[0], [f]: (s.list[0][f] || 1) + d };
    if (q[f] < 1 || q[f] > 6) return null;
    delete q.how;
    e.sfx = 'crate';
    return { ...s, list: [q, ...s.list.slice(1)] };
  },
  read: (s) => ({ on: s.on.slice().sort((a, b) => a - b), r: s.list[0].r || 1, c: s.list[0].c || 1, parts: cutN(s.list[0]) }),
});

// ---------- mirror: finish the other half ----------
const cellKey = (l) =>
  l
    .map(([x, y]) => `${x},${y}`)
    .sort()
    .join(' ');
kind('mirror', {
  about: 'Half a picture made of squares, with a mirror line in the middle. He paints the other half.',
  fields: {
    w: 'how many squares wide one half is, 2 to 6 (needed)',
    h: 'how many squares tall, 2 to 6 (needed)',
    cells: 'the colored squares on the left half, a list of [across, down] from 0 (needed)',
    paint: 'the colored squares on the right half. Across keeps counting: the first one past the mirror is w',
    hint: 'true shows where the missing squares go',
  },
  hands: { paint: 'tap squares on the right half to paint them, tap again to undo' },
  state: '{ sym (true when both halves match), n (squares painted on the right), right: "2,0 2,1" }',
  parts: 'left, right, mirror',
  ex: {
    k: 'mirror',
    w: 3,
    h: 4,
    cells: [
      [2, 0],
      [1, 1],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
      [2, 3],
    ],
    paint: [
      [3, 0],
      [3, 1],
      [4, 1],
    ],
  },
  exs: [
    {
      k: 'mirror',
      w: 3,
      h: 3,
      cells: [
        [2, 0],
        [1, 1],
        [2, 1],
        [2, 2],
      ],
      hint: true,
    },
  ],
  exh: {
    k: 'mirror',
    w: 3,
    h: 3,
    cells: [
      [2, 0],
      [1, 1],
      [2, 1],
      [0, 2],
    ],
    hands: 'paint',
  },
  check(s, bad) {
    if (!isInt(s.w, 2, 6) || !isInt(s.h, 2, 6)) return bad('w and h must be 2 to 6');
    const ok = (l, a, b) => Array.isArray(l) && l.every((p) => Array.isArray(p) && isInt(p[0], a, b) && isInt(p[1], 0, s.h - 1));
    if (!ok(s.cells, 0, s.w - 1) || !s.cells.length) bad('cells must be squares on the left half');
    if (s.paint != null && !ok(s.paint, s.w, 2 * s.w - 1)) bad('paint must be squares on the right half');
  },
  norm: (s) => ({ paint: [], ...s }),
  draw(s) {
    const u = Math.min(58, 300 / s.h, 600 / (2 * s.w)),
      X = (x) => 320 + (x - s.w + 0.5) * u,
      Y = (y) => 14 + (y + 0.5) * u,
      nodes = [],
      has = (l, x, y) => l.some((p) => p[0] === x && p[1] === y);
    span(2 * s.w * s.h, (i) => {
      const x = i % (2 * s.w),
        y = Math.floor(i / (2 * s.w)),
        left = x < s.w,
        on = left ? has(s.cells, x, y) : has(s.paint, x, y),
        ghost = !left && s.hint && !on && has(s.cells, 2 * s.w - 1 - x, y);
      nodes.push({
        k: `q${x}_${y}`,
        p: left ? 'left' : 'right',
        x: X(x),
        y: Y(y),
        z: on ? 1 : 0,
        from: { o: 1 },
        on: s.hands && !left ? 'tap' : null,
        id: `q${x},${y}`,
        hit: [u / 2, u / 2],
        svg: rect(-u / 2, -u / 2, u, u, 5, on ? (left ? '#9a6bff' : '#c3a6ff') : ghost ? '#efe6ff' : WHITE, {
          sc: on ? INK : ghost ? '#9a6bff' : '#c9d3e6',
          st: on ? 3.5 : 2.5,
          dash: ghost ? '7 5' : '',
        }),
      });
    });
    nodes.push({ k: 'mir', p: 'mirror', x: 320, y: 0, z: 3, svg: line(0, 4, 0, 24 + s.h * u, { c: RED, w: 6, dash: '14 9' }) });
    return { w: 640, h: s.h * u + 30, nodes, alt: 'half a picture and a mirror line' };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const [x, y] = e.id.slice(1).split(',').map(Number),
      was = s.paint.some((p) => p[0] === x && p[1] === y);
    if (x < s.w) return null;
    e.sfx = 'pop';
    return { ...s, paint: was ? s.paint.filter((p) => p[0] !== x || p[1] !== y) : [...s.paint, [x, y]] };
  },
  read: (s) => ({ sym: cellKey(s.paint) === cellKey(s.cells.map(([x, y]) => [2 * s.w - 1 - x, y])), n: s.paint.length, right: cellKey(s.paint) }),
});

// ---------- poly: a shape with real side lengths ----------
// The corners sit on a circle, so any sides that can close up do close up. The circle's size is found by halving.
function polyPoints(l) {
  const big = Math.max(...l),
    turn = (R) => l.map((v) => 2 * Math.asin(Math.min(1, v / (2 * R)))),
    all = (R) => turn(R).reduce((a, b) => a + b, 0);
  let lo = big / 2,
    hi = l.reduce((a, b) => a + b, 0) * 20;
  const out = all(lo) < 2 * Math.PI; // the middle of the circle is outside the shape, so the longest side turns the other way
  const f = out ? (R) => all(R) - 2 * (2 * Math.asin(Math.min(1, big / (2 * R)))) : (R) => all(R) - 2 * Math.PI;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (out ? f(m) > 0 === f(big / 2) > 0 : f(m) > 0) lo = m;
    else hi = m;
  }
  const R = (lo + hi) / 2,
    ts = turn(R);
  let a = 0;
  return l.map((_, i) => {
    const p = [R * Math.cos(a), R * Math.sin(a)];
    a += out && l[i] === big && l.indexOf(big) === i ? -ts[i] : ts[i];
    return p;
  });
}
kind('poly', {
  about: 'A shape with straight sides that are really as long as the numbers say. Good for walking all the way around (perimeter).',
  fields: {
    sides: '3 to 6 side lengths, a list (needed). The longest must be shorter than all the others together',
    unit: 'a short word after every number, like ft',
    hide: 'which side shows ?, counted from 0',
    walk: 'how many sides are walked already, drawn thick',
  },
  hands: {},
  state: '{ around }',
  parts: 'shape, side',
  ex: { k: 'poly', sides: [5, 4, 6, 3], unit: 'ft' },
  exs: [
    { k: 'poly', sides: [3, 4, 5], unit: 'm', walk: 2 },
    { k: 'poly', sides: [4, 6, 5, 3, 7], hide: 2 },
  ],
  check(s, bad) {
    if (!Array.isArray(s.sides) || s.sides.length < 3 || s.sides.length > 6 || !s.sides.every((v) => isNum(v, 0.1, 1000)))
      return bad('sides must be 3 to 6 numbers');
    const big = Math.max(...s.sides);
    if (s.sides.reduce((a, b) => a + b, 0) - big <= big * 1.04) bad('the longest side is too long: the shape cannot close');
    if (s.unit != null && (typeof s.unit !== 'string' || s.unit.length > 8)) bad('unit must be a short word');
  },
  draw(s) {
    let p = polyPoints(s.sides);
    const q0 = p[0],
      q1 = p[1],
      tilt = -Math.atan2(q1[1] - q0[1], q1[0] - q0[0]); // the first side lies flat at the bottom
    p = p.map(([x, y]) => [x * Math.cos(tilt) - y * Math.sin(tilt), -(x * Math.sin(tilt) + y * Math.cos(tilt))]);
    const xs = p.map((q) => q[0]),
      ys = p.map((q) => q[1]),
      W = Math.max(...xs) - Math.min(...xs),
      H = Math.max(...ys) - Math.min(...ys),
      k = Math.min(400 / W, 210 / H),
      h = H * k + 96,
      T = ([x, y]) => [320 + (x - (Math.max(...xs) + Math.min(...xs)) / 2) * k, h / 2 + (y - (Math.max(...ys) + Math.min(...ys)) / 2) * k],
      l = p.map(T),
      cx = l.reduce((a, q) => a + q[0], 0) / l.length,
      cy = l.reduce((a, q) => a + q[1], 0) / l.length,
      nodes = [
        { k: 'shape', p: 'shape', z: 0, svg: path('M' + l.map((q) => q.map((v) => round(v, 100)).join(' ')).join('L') + 'z', '#d9efff', { st: 5 }) },
      ];
    s.sides.forEach((v, i) => {
      const a = l[i],
        b = l[(i + 1) % l.length],
        mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2,
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = (b[1] - a[1]) / d,
        ny = -(b[0] - a[0]) / d;
      if ((mx + nx - cx) ** 2 + (my + ny - cy) ** 2 < (mx - cx) ** 2 + (my - cy) ** 2) [nx, ny] = [-nx, -ny];
      const t = i === s.hide ? '?' : `${v}${s.unit ? ' ' + s.unit : ''}`,
        off = 20 + Math.abs(nx) * textW(t, 28) * 0.5;
      if (i < (s.walk || 0))
        nodes.push({ k: 'w' + i, p: 'side', z: 1, from: { o: 0, s: 1 }, delay: i * 260, svg: line(a[0], a[1], b[0], b[1], { w: 10, c: '#ff8a2e' }) });
      nodes.push({
        k: 'n' + i,
        p: 'side',
        x: mx + nx * off,
        y: my + ny * off,
        z: 2,
        svg: txt(0, 0, t, { s: i === s.hide ? 38 : 28, c: i === s.hide ? '#d0303f' : INK }),
      });
    });
    return { w: 640, h, nodes, alt: `a shape with sides ${s.sides.map((v, i) => (i === s.hide ? 'unknown' : v)).join(', ')}` };
  },
  read: (s) => ({ around: round(s.sides.reduce((a, b) => a + b, 0)) }),
});
