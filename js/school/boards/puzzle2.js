// boards/puzzle2.js: more Monster Puzzle boards: towers, rings, cards on lines, scales with shapes, eaten digits, clues, jugs and cubes.
// Like boards/puzzle.js, every board knows its own rules, so read().solved is true for any answer that keeps them.
import {
  kind,
  INK,
  WHITE,
  SUN,
  RED,
  GREEN,
  CYCLE,
  isInt,
  span,
  round,
  textW,
  txt,
  rect,
  circle,
  line,
  path,
  blank,
  knob,
  tick,
  cross,
  shade,
} from './kit.js';
import { isThing, thing, tinted } from './things.js';
import { near, worth, gridOk } from './puzzle.js';

const FIT = '#d9f7c4',
  SKY = '#dbeaff';
const both = (op, a, b) => (op === '×' ? a * b : op === '−' ? a - b : a + b);
const typed = (s, i) => worth(s.fill?.[i] ?? null);
// A number in a brick or circle: printed, typed by him, or a waiting box.
const slot = (s, v, i, w, h, o = {}) =>
  v !== null
    ? txt(0, 0, v, { s: o.s || h * 0.62, max: w - 10 })
    : s.hands === 'fill'
      ? blank(s.fill?.[i], w, h, s.at === i)
      : blank(s.fill?.[i], w, h, false, { hint: !o.plain });
const fillable = (s, i, w, h) => ({ on: s.hands === 'fill' ? 'tap' : null, id: 'blank:' + i, hit: [w / 2, h / 2] });
// Text that goes on to the next line when it is too long. Gives the svg and how tall it is.
function wrap(t, w, s, o = {}) {
  const out = [''];
  for (const q of String(t).split(' '))
    if (textW(`${out.at(-1)} ${q}`, s) > w && out.at(-1)) out.push(q);
    else out[out.length - 1] = `${out.at(-1)} ${q}`.trim();
  const h = s * 1.22;
  return { h: out.length * h, n: out.length, svg: out.map((l, i) => txt(0, (i - (out.length - 1) / 2) * h, l, { s, a: 'start', ...o })).join('') };
}

// ---------- tower: every brick is made of the two under it ----------
const counter = () => {
  let n = 0;
  return (v) => (v === null ? n++ : -1);
};
const withFill = (s, rows) => {
  const no = counter();
  return rows.map((r) =>
    r.map((v) => {
      const i = no(v);
      return i < 0 ? v : typed(s, i);
    }),
  );
};
kind('tower', {
  about: 'A number tower. Every brick is the sum (or the product) of the two bricks under it.',
  fields: { rows: 'the bricks from the top down, each row one longer, null for an empty one (needed)', op: '+ (normal) or ×' },
  hands: { fill: 'type into the empty bricks' },
  state: '{ solved, bad (empty or brick) }',
  parts: 'brick, box',
  ex: { k: 'tower', rows: [[null], [5, null], [2, 3, 4]] },
  exh: { k: 'tower', rows: [[20], [null, null], [5, null, 9]], hands: 'fill' },
  check(s, bad) {
    if (
      !Array.isArray(s.rows) ||
      s.rows.length < 2 ||
      s.rows.length > 5 ||
      !s.rows.every((r, i) => Array.isArray(r) && r.length === i + 1 && r.every((v) => v === null || typeof v === 'number'))
    )
      bad('rows go from 1 brick at the top to 2 to 5 at the bottom');
  },
  blanks: (s) => s.rows.flat().filter((v) => v === null).length,
  norm: (s) => ({ fill: [], at: 0, ...s }),
  draw(s) {
    const n = s.rows.length,
      w = [0, 0, 170, 150, 134, 118][n],
      h = [0, 0, 96, 84, 76, 62][n],
      g = withFill(s, s.rows),
      no = counter(),
      nodes = [];
    s.rows.forEach((r, i) =>
      r.forEach((v, j) => {
        const b = no(v),
          x = 320 + (j - i / 2) * w,
          y = 14 + (i + 0.5) * h,
          ok =
            i < n - 1 && [g[i][j], g[i + 1][j], g[i + 1][j + 1]].every((q) => q !== null) && near(g[i][j], both(s.op, g[i + 1][j], g[i + 1][j + 1]));
        nodes.push({
          k: `b${i}_${j}`,
          p: b < 0 ? 'brick' : 'box',
          x,
          y,
          z: 1,
          ...fillable(s, b, w, h),
          on: b >= 0 && s.hands === 'fill' ? 'tap' : null,
          svg: rect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 12, ok && b >= 0 ? FIT : shade(CYCLE[i], 0.55), { st: 4 }) + slot(s, v, b, w - 34, h - 20),
        });
      }),
    );
    return { w: 640, h: 26 + n * h, nodes, alt: `a number tower with ${n} rows` };
  },
  read(s) {
    const g = withFill(s, s.rows),
      empty = g.flat().includes(null),
      ok = empty || g.every((r, i) => i === g.length - 1 || r.every((v, j) => near(v, both(s.op, g[i + 1][j], g[i + 1][j + 1]))));
    return { solved: !empty && ok, bad: empty ? 'empty' : ok ? '' : 'brick' };
  },
});

// ---------- ring: corners and the bridges between them ----------
const RING = {
  3: [
    [320, 52],
    [510, 282],
    [130, 282],
  ],
  4: [
    [190, 52],
    [450, 52],
    [450, 282],
    [190, 282],
  ],
};
kind('ring', {
  about: 'Numbers in a ring. Every box between two circles is the sum (or product) of those two circles.',
  fields: {
    corners: '3 or 4 numbers in circles, null for an unknown one (needed)',
    edges: 'the boxes: between circle 1 and 2, 2 and 3, and so on (needed)',
    op: '+ (normal) or ×',
  },
  hands: { fill: 'type the missing numbers' },
  state: '{ solved, bad (empty or edge) }',
  parts: 'corner, edge',
  ex: { k: 'ring', corners: [4, null, null], edges: [11, 15, null] },
  exh: { k: 'ring', corners: [null, null, null], edges: [11, 15, 12], hands: 'fill' },
  check(s, bad) {
    for (const f of ['corners', 'edges'])
      if (!Array.isArray(s[f]) || ![3, 4].includes(s[f].length) || !s[f].every((v) => v === null || typeof v === 'number'))
        return bad(`${f} must be 3 or 4 numbers`);
    if (s.corners.length !== s.edges.length) bad('as many edges as corners');
  },
  blanks: (s) => [...s.corners, ...s.edges].filter((v) => v === null).length,
  norm: (s) => ({ fill: [], at: 0, ...s }),
  draw(s) {
    const n = s.corners.length,
      P = RING[n],
      [c, e] = withFill(s, [s.corners, s.edges]),
      no = counter(),
      nodes = [{ k: 'ring', z: 0, from: { o: 0 }, svg: path('M' + P.map((q) => q.join(' ')).join('L') + 'z', 'none', { st: 9, sc: '#8fa0c4' }) }];
    s.corners.forEach((v, i) => {
      const b = no(v);
      nodes.push({
        k: 'c' + i,
        p: 'corner',
        x: P[i][0],
        y: P[i][1],
        z: 2,
        ...fillable(s, b, 90, 80),
        on: b >= 0 && s.hands === 'fill' ? 'tap' : null,
        svg: circle(0, 0, 48, '#ffe08a', { st: 5 }) + slot(s, v, b, 70, 52, { s: 44 }),
      });
    });
    s.edges.forEach((v, i) => {
      const b = no(v),
        a = P[i],
        d = P[(i + 1) % n],
        ok = [c[i], c[(i + 1) % n], e[i]].every((q) => q !== null) && near(both(s.op, c[i], c[(i + 1) % n]), e[i]);
      nodes.push({
        k: 'e' + i,
        p: 'edge',
        x: (a[0] + d[0]) / 2,
        y: (a[1] + d[1]) / 2,
        z: 2,
        ...fillable(s, b, 90, 70),
        on: b >= 0 && s.hands === 'fill' ? 'tap' : null,
        svg: rect(-46, -33, 92, 66, 14, ok ? FIT : '#a9dcff', { st: 4 }) + slot(s, v, b, 78, 50, { s: 40 }),
      });
    });
    return { w: 640, h: 336, nodes, alt: `${n} circles in a ring with a number between each two` };
  },
  read(s) {
    const [c, e] = withFill(s, [s.corners, s.edges]),
      empty = [...c, ...e].includes(null),
      ok = empty || e.every((v, i) => near(v, both(s.op, c[i], c[(i + 1) % c.length])));
    return { solved: !empty && ok, bad: empty ? 'empty' : ok ? '' : 'edge' };
  },
});

// ---------- lines: cards on spots, every line makes the same ----------
export const SPOTS = {
  vee: {
    at: [
      [190, 60],
      [250, 145],
      [310, 230],
      [370, 145],
      [430, 60],
    ],
    lines: [
      [0, 1, 2],
      [2, 3, 4],
    ],
  },
  plus: {
    at: [
      [310, 140],
      [310, 46],
      [310, 234],
      [190, 140],
      [430, 140],
    ],
    lines: [
      [1, 0, 2],
      [3, 0, 4],
    ],
  },
  tri: {
    at: [
      [310, 44],
      [470, 236],
      [150, 236],
      [390, 140],
      [310, 236],
      [230, 140],
    ],
    lines: [
      [0, 3, 1],
      [1, 4, 2],
      [2, 5, 0],
    ],
  },
  wheel: {
    at: [
      [310, 142],
      [310, 44],
      [310, 240],
      [180, 90],
      [440, 194],
      [180, 194],
      [440, 90],
    ],
    lines: [
      [1, 0, 2],
      [3, 0, 4],
      [5, 0, 6],
    ],
  },
};
const goalRoom = (s) => (s.goal != null && !s.hands ? 40 : 0); // while he plays, the question above the board says it already
const lineSums = (s) => SPOTS[s.shape].lines.map((l) => l.map((i) => (s.put[i] == null ? null : s.cards[s.put[i]])));
kind('lines', {
  about: 'Spots on crossing lines and number cards. Every line has to make the same number.',
  fields: {
    shape: 'vee, plus, tri or wheel (needed)',
    cards: 'the number cards, as many as there are spots (needed)',
    goal: 'what every line makes. Leave it out when he has to find out',
    put: 'which card is on each spot, null for none',
    stay: 'spots with a card that cannot move',
  },
  hands: { cards: 'drag the cards to the spots, or tap a card. Tap a spot to give the card back' },
  state: '{ solved, bad (empty or line), sums }',
  parts: 'spot, card',
  ex: { k: 'lines', shape: 'plus', cards: [1, 2, 3, 4, 5], put: [4, 0, 3, 1, 2], goal: 10 },
  exh: { k: 'lines', shape: 'tri', cards: [1, 2, 3, 4, 5, 6], goal: 9, hands: 'cards' },
  check(s, bad) {
    if (!SPOTS[s.shape]) return bad(`shape must be ${Object.keys(SPOTS).join(', ')}`);
    if (!Array.isArray(s.cards) || s.cards.length !== SPOTS[s.shape].at.length || !s.cards.every((v) => typeof v === 'number'))
      bad(`cards must be ${SPOTS[s.shape].at.length} numbers`);
  },
  norm: (s) => ({ stay: [], ...s, put: span(SPOTS[s.shape].at.length, (i) => s.put?.[i] ?? null) }),
  draw(s) {
    const S = SPOTS[s.shape],
      top = goalRoom(s),
      nodes = [
        {
          k: 'lines',
          z: 0,
          from: { o: 0 },
          svg: S.lines
            .map((l) => path('M' + l.map((i) => `${S.at[i][0]} ${S.at[i][1] + top}`).join('L'), 'none', { st: 12, sc: '#b8c9ea' }))
            .join(''),
        },
      ];
    if (top) nodes.push({ k: 'goal', x: 320, y: 20, svg: txt(0, 0, `Every line makes ${s.goal}`, { s: 28, c: '#1463b8' }) });
    S.at.forEach(([x, y], i) => {
      const c = s.put[i],
        stay = s.stay.includes(i);
      nodes.push({
        k: 's' + i,
        p: 'spot',
        x,
        y: y + top,
        z: 1,
        on: s.hands && !stay ? 'tap' : null,
        id: 'spot' + i,
        hit: [38, 38],
        svg:
          circle(0, 0, 38, stay ? '#ffe08a' : WHITE, { st: 4, dash: c == null ? '9 7' : '' }) +
          (c != null ? txt(0, 0, s.cards[c], { s: 42, max: 62, c: stay ? INK : '#1463b8' }) : ''),
      });
    });
    let H = Math.max(...S.at.map((q) => q[1])) + top + 50;
    if (s.hands === 'cards') {
      const free = s.cards.map((_, i) => i).filter((i) => !s.put.includes(i));
      free.forEach((i) =>
        nodes.push({
          k: 't' + i,
          p: 'card',
          x: 320 + (i - (s.cards.length - 1) / 2) * 80,
          y: H + 32,
          z: 3,
          on: 'carry',
          id: 't' + i,
          hit: [36, 32],
          svg: knob(String(s.cards[i]), SUN, { w: 70, h: 62, s: 38 }),
        }),
      );
      H += 70;
    }
    return { w: 640, h: H, nodes, alt: `${S.at.length} spots on ${S.lines.length} lines` };
  },
  act(s, e) {
    if (s.hands !== 'cards') return null;
    const id = String(e.id),
      put = s.put.slice(),
      S = SPOTS[s.shape],
      top = goalRoom(s);
    if (id.startsWith('spot')) {
      const i = +id.slice(4);
      if (put[i] === null) return null;
      put[i] = null;
      return { ...s, put };
    }
    let to = put.indexOf(null);
    if (e.type === 'drop') to = S.at.findIndex(([x, y], i) => Math.hypot(x - e.x, y + top - e.y) < 58 && !s.stay.includes(i));
    if (to < 0) return null;
    put[to] = +id.slice(1);
    return { ...s, put };
  },
  read(s) {
    const l = lineSums(s),
      empty = l.flat().includes(null),
      sums = l.map((q) => q.reduce((a, b) => a + (b ?? 0), 0)),
      ok = sums.every((v) => near(v, s.goal ?? sums[0]));
    return { solved: !empty && ok, bad: empty ? 'empty' : ok ? '' : 'line', sums };
  },
});

// ---------- mix: scales, sums and tables where a picture stands for a number ----------
const itemVal = (s, v) => (typeof v === 'number' ? v : (typed(s, s.ask.indexOf(v)) ?? s.is?.[v] ?? null));
// "apple + apple × 3 = 10": things are swapped for their numbers, times goes before plus and minus.
function tally(s, side) {
  let sum = 0,
    part = null,
    sign = 1,
    times = false;
  for (const t of side.split(' ')) {
    if (t === '×') {
      times = true;
      continue;
    }
    if (t === '+' || t === '−') {
      sum += sign * part;
      part = null;
      sign = t === '+' ? 1 : -1;
      continue;
    }
    const v = isThing(t) ? itemVal(s, t) : worth(t);
    if (v === null) return null;
    part = times ? part * v : v;
    times = false;
  }
  return sum + sign * part;
}
const heavy = (s, l) => l.reduce((a, v) => (a === null || itemVal(s, v) === null ? null : a + itemVal(s, v)), 0);
function mixBad(s) {
  if (s.ask.some((t, i) => typed(s, i) === null && s.is?.[t] == null)) return 'empty';
  if (s.ask.some((t) => itemVal(s, t) <= 0)) return 'zero';
  if (s.scales) return s.scales.every((q) => near(heavy(s, q[0]), heavy(s, q[1]))) ? '' : 'scale';
  if (s.sums)
    return s.sums.every((q) => {
      const [a, b] = q.split(' = ');
      return near(tally(s, a), tally(s, b));
    })
      ? ''
      : 'sum';
  const g = s.table.map((r) => r.map((t) => itemVal(s, t))),
    add = (l) => l.reduce((a, b) => a + b, 0);
  return g.every((r, i) => s.sumR[i] == null || near(add(r), s.sumR[i])) &&
    g[0].every((_, j) => s.sumC[j] == null || near(add(g.map((r) => r[j])), s.sumC[j]))
    ? ''
    : 'sum';
}
const weight = (v, u) =>
  typeof v === 'number'
    ? rect(-u * 0.46, -u * 0.42, u * 0.92, u * 0.84, 8, '#c3cbdc', { st: 3 }) + txt(0, 1, v, { s: u * 0.56, max: u * 0.8 })
    : thing(v, u);
function scaleArt([l, r], w, u) {
  const pan = (q, x) => {
    const per = q.length > 4 ? Math.ceil(q.length / 2) : q.length,
      k = q.length > 4 ? u * 0.76 : u;
    return (
      path(`M${x - w * 0.21} 0h${w * 0.42}l-14 13h${-(w * 0.42 - 28)}z`, SUN, { st: 3 }) +
      q
        .map((v, i) => {
          const row = Math.floor(i / per),
            n = Math.min(per, q.length - row * per);
          return `<g transform="translate(${round(x + ((i % per) - (n - 1) / 2) * k * 1.04, 100)} ${round(-k * 0.5 - row * k * 0.94, 100)})">${weight(v, k)}</g>`;
        })
        .join('')
    );
  };
  return line(-w * 0.25, 16, w * 0.25, 16, { w: 6 }) + path('M0 16l-20 26h40z', '#b9793f', { st: 3.5 }) + pan(l, -w * 0.25) + pan(r, w * 0.25);
}
// One line with pictures between the signs.
function pictureLine(t, size, wide) {
  const l = t.split(' '),
    w = (v, k) => (isThing(v) ? k * 1.05 : textW(v, k)),
    all = (k) => l.reduce((a, v) => a + w(v, k), 0) + (l.length - 1) * k * 0.26,
    k = Math.min(size, (size * wide) / all(size));
  let x = -all(k) / 2,
    h = '';
  for (const v of l) {
    h += isThing(v) ? `<g transform="translate(${round(x + w(v, k) / 2, 100)} 0)">${thing(v, k)}</g>` : txt(x + w(v, k) / 2, 0, v, { s: k * 0.94 });
    x += w(v, k) + k * 0.26;
  }
  return h;
}
kind('mix', {
  about: 'Every picture stands for a secret number. Find it from level scales, from sums with pictures, or from a table with totals.',
  fields: {
    ask: 'the pictures to find, 1 to 4 things (needed)',
    scales: 'level scales, 1 to 3 of [left, right], each a list of things and numbers',
    sums: 'or 1 to 4 lines like "apple + apple = 10"',
    table: 'or rows of things, with sumR and sumC',
    sumR: 'for table: what every row makes, null for hidden',
    sumC: 'for table: what every column makes',
    is: 'numbers that are known, like {"apple":5}',
  },
  hands: { fill: 'type the number of every picture' },
  state: '{ solved, bad (empty, zero, scale or sum) }',
  parts: 'scale, sum, box',
  ex: {
    k: 'mix',
    ask: ['star', 'heart'],
    scales: [
      [['star', 'star'], [6]],
      [['heart'], ['star', 2]],
    ],
  },
  exs: [
    { k: 'mix', ask: ['apple', 'banana'], sums: ['apple + apple = 10', 'apple + banana = 8'], is: { apple: 5 } },
    {
      k: 'mix',
      ask: ['frog', 'bug'],
      table: [
        ['frog', 'frog'],
        ['frog', 'bug'],
      ],
      sumR: [8, 7],
      sumC: [8, 7],
    },
  ],
  exh: {
    k: 'mix',
    ask: ['star', 'heart'],
    scales: [
      [['star', 'star'], [6]],
      [['heart'], ['star', 2]],
    ],
    hands: 'fill',
  },
  check(s, bad) {
    if (!Array.isArray(s.ask) || !s.ask.length || s.ask.length > 4 || !s.ask.every(isThing)) return bad('ask must be 1 to 4 things');
    if ([s.scales, s.sums, s.table].filter(Boolean).length !== 1) bad('one of scales, sums or table');
    if (s.scales && !(s.scales.length <= 3 && s.scales.every((q) => q.length === 2 && q.flat().every((v) => typeof v === 'number' || isThing(v)))))
      bad('scales are [left, right] with things and numbers');
    if (s.sums && !(s.sums.length <= 4 && s.sums.every((t) => typeof t === 'string' && t.includes(' = ')))) bad('sums are up to 4 lines with =');
    if (s.table && !(gridOk(s.table, 4) && Array.isArray(s.sumR) && Array.isArray(s.sumC))) bad('table needs sumR and sumC');
  },
  blanks: (s) => s.ask.length,
  maxLen: () => 4,
  norm: (s) => ({ fill: [], at: 0, ...s }),
  draw(s) {
    const nodes = [],
      WL = 452,
      n = (s.scales || s.sums || s.table).length;
    let H;
    if (s.scales) {
      const two = s.scales.some((q) => q.some((l) => l.length > 4)),
        h = n === 1 ? 190 : n === 2 ? 158 : 116,
        u = Math.min(n === 3 ? 44 : 56, two ? 52 : 56);
      s.scales.forEach((q, i) => nodes.push({ k: 'q' + i, p: 'scale', x: WL / 2, y: h * (i + 1) - 50, z: 1, svg: scaleArt(q, WL, u) }));
      H = h * n;
    } else if (s.sums) {
      const h = n > 3 ? 76 : 92;
      s.sums.forEach((t, i) =>
        nodes.push({ k: 'q' + i, p: 'sum', x: WL / 2, y: h * (i + 0.5), z: 1, svg: pictureLine(t, n > 3 ? 48 : 54, WL - 16) }),
      );
      H = Math.max(h * n, 180);
    } else {
      const C = s.table[0].length,
        u = Math.min(84, 300 / (n + 0.8)),
        x0 = (WL - u * (C + 1)) / 2;
      s.table.forEach((r, i) =>
        r.forEach((t, j) =>
          nodes.push({
            k: `t${i}_${j}`,
            p: 'cell',
            x: x0 + (j + 0.5) * u,
            y: (i + 0.5) * u + 4,
            z: 1,
            svg: rect(-u / 2, -u / 2, u, u, 4, WHITE, { st: 2.5 }) + thing(t, u * 0.72),
          }),
        ),
      );
      const sum = (k, x, y, t) =>
        nodes.push({
          k,
          p: 'sum',
          x,
          y,
          z: 1,
          svg:
            t == null ? txt(0, 0, '?', { s: 34, c: '#8fa0c4' }) : rect(-31, -22, 62, 44, 14, '#ffe9b0', { st: 3 }) + txt(0, 0, t, { s: 28, max: 52 }),
        });
      s.sumR.forEach((t, i) => sum('r' + i, x0 + C * u + 42, (i + 0.5) * u + 4, t));
      s.sumC.forEach((t, j) => sum('k' + j, x0 + (j + 0.5) * u, n * u + 34, t));
      H = n * u + 62;
    }
    const m = s.ask.length,
      gap = Math.min(94, (H - 8) / m),
      y0 = H / 2 - ((m - 1) * gap) / 2;
    nodes.push({ k: 'wall', z: 0, from: { o: 0 }, svg: rect(462, 4, 172, H - 8, 20, SKY, { st: 0 }) });
    s.ask.forEach((t, i) => {
      const v = typed(s, i) ?? s.is?.[t],
        y = y0 + i * gap,
        bh = Math.min(64, gap - 12);
      nodes.push({ k: 'n' + i, p: 'name', x: 496, y, z: 1, svg: thing(t, Math.min(52, gap - 14)) + txt(38, 0, '=', { s: 30 }) });
      nodes.push({
        k: 'b' + i,
        p: 'box',
        x: 588,
        y,
        z: 2,
        ...fillable(s, i, 80, bh),
        svg: slot(s, s.hands ? null : (v ?? null), i, 74, bh, { s: 38 }),
      });
    });
    return {
      w: 640,
      h: H,
      nodes,
      alt: s.scales ? `${n} level scales with secret weights` : s.sums ? s.sums.join(', ') : 'a table of pictures with totals',
    };
  },
  read(s) {
    const bad = mixBad(s);
    return { solved: !bad, bad };
  },
});

// ---------- digits: a written sum with eaten digits, or with letters for digits ----------
const signOf = { '+': '+', '-': '−', x: '×' };
const LET = /[A-Z]/;
const lettersOf = (s) => [...new Set([...s.rows, s.res].join('').match(/[A-Z]/g) || [])].sort();
function digitsIn(s) {
  const L = lettersOf(s),
    no = counter(),
    put = (t) => [...t].map((c) => (LET.test(c) ? s.fill?.[L.indexOf(c)] || null : c === '_' ? s.fill?.[no(null)] || null : c));
  return [...s.rows, s.res].map(put);
}
const numOf = (l) => (l.includes(null) ? null : parseFloat(l.join('')));
function digitsBad(s) {
  const l = digitsIn(s),
    v = l.map(numOf),
    L = lettersOf(s);
  if (v.includes(null)) return 'empty';
  if (L.length && new Set(L.map((_, i) => String(s.fill[i]))).size < L.length) return 'twin';
  if (l.some((q) => q.length > 1 && q[0] === '0' && q[1] !== '.')) return 'zero';
  const [a, ...rest] = v.slice(0, -1),
    res = rest.reduce((x, y) => (s.op === '-' ? x - y : s.op === 'x' ? x * y : x + y), a);
  return near(res, v.at(-1)) ? '' : 'sum';
}
kind('digits', {
  about: 'A written sum with some digits eaten by monsters, or with letters that each stand for one digit.',
  fields: {
    op: '+, - or x (needed)',
    rows: 'the numbers from the top down, _ for an eaten digit, a big letter for a secret one, like "4_" (needed)',
    res: 'the answer, written the same way (needed)',
  },
  hands: { fill: 'type the missing digits. With letters: type the digit of every letter' },
  state: '{ solved, bad (empty, twin, zero or sum) }',
  parts: 'digit, box',
  ex: { k: 'digits', op: '+', rows: ['4_', '_7'], res: '72' },
  exs: [{ k: 'digits', op: '+', rows: ['AB', 'B'], res: 'BA' }],
  exh: { k: 'digits', op: '+', rows: ['4_', '_7'], res: '72', hands: 'fill' },
  check(s, bad) {
    if (!signOf[s.op]) bad('op must be +, - or x');
    if (!Array.isArray(s.rows) || s.rows.length < 2 || s.rows.length > 3 || ![...s.rows, s.res].every((t) => /^[\dA-Z_.]{1,7}$/.test(t)))
      bad('rows and res are digits, letters, _ and a point, 7 at most');
  },
  blanks: (s) => lettersOf(s).length || [...s.rows, s.res].join('').split('_').length - 1,
  maxLen: () => 1,
  norm: (s) => ({ fill: [], at: 0, ...s }),
  draw(s) {
    const L = lettersOf(s),
      all = [...s.rows, s.res],
      left = (t) => t.split('.')[0].length,
      dec = Math.max(...all.map((t) => (t.split('.')[1] || '').length)),
      wide = Math.max(...all.map(left)) + dec + (dec ? 0.4 : 0),
      room = L.length ? 420 : 620,
      u = Math.min(74, (room - 80) / wide),
      h = Math.min(74, 300 / all.length),
      xr = (L.length ? 210 : 320) + (wide * u) / 2 + 24,
      no = counter(),
      nodes = [];
    all.forEach((t, r) => {
      const y = 8 + (r + 0.5) * h + (r === all.length - 1 ? 14 : 0),
        at = left(t);
      [...t.replace('.', '')].forEach((c, i) => {
        const place = at - 1 - i,
          x = xr - (dec ? dec + 0.4 : 0) * u - (place + 0.5) * u + (place < 0 ? 0.4 * u : 0),
          b = c === '_' ? no(null) : -1,
          l = LET.test(c);
        nodes.push({
          k: `d${r}_${i}`,
          p: b >= 0 ? 'box' : 'digit',
          x,
          y,
          z: 2,
          ...fillable(s, b, u, h),
          on: b >= 0 && s.hands === 'fill' ? 'tap' : null,
          svg:
            b >= 0
              ? eaten(slot(s, null, b, u - 8, h - 8, { s: u * 0.7 }), s.fill[b], u, h)
              : (l ? rect(-u / 2 + 4, -h / 2 + 4, u - 8, h - 8, 10, shade(CYCLE[L.indexOf(c) % 7], 0.45), { st: 3 }) : '') +
                txt(0, 0, c, { s: u * (l ? 0.62 : 0.8) }),
        });
      });
      if (t.includes('.')) nodes.push({ k: 'p' + r, x: xr - (dec + 0.2) * u, y: y + h * 0.26, z: 2, svg: circle(0, 0, 5, INK, { st: 0 }) });
    });
    const y = 8 + (all.length - 1) * h,
      xl = xr - wide * u;
    nodes.push(
      { k: 'sign', x: xl - 34, y: y - h / 2, z: 1, svg: txt(0, 0, signOf[s.op], { s: 52 }) },
      { k: 'rule', z: 1, svg: line(xl - 56, y + 7, xr + 6, y + 7, { w: 6 }) },
    );
    const H = y + h + 24;
    if (L.length) {
      const two = L.length > 4,
        gap = Math.min(72, (H - 10) / Math.ceil(L.length / (two ? 2 : 1)));
      nodes.push({ k: 'wall', z: 0, from: { o: 0 }, svg: rect(two ? 392 : 462, 4, two ? 242 : 172, H - 8, 20, SKY, { st: 0 }) });
      L.forEach((c, i) => {
        const cx = two ? (i % 2 ? 540 : 422) : 498,
          yy = (Math.floor(i / (two ? 2 : 1)) + 0.5) * gap + (H - gap * Math.ceil(L.length / (two ? 2 : 1))) / 2,
          k = two ? 44 : 52,
          bw = two ? 52 : 66;
        nodes.push({
          k: 'l' + i,
          p: 'letter',
          x: cx,
          y: yy,
          z: 1,
          svg: rect(-k / 2, -k / 2, k, k, 10, shade(CYCLE[i % 7], 0.45), { st: 3 }) + txt(0, 0, c, { s: k * 0.66 }),
        });
        nodes.push({
          k: 'b' + i,
          p: 'box',
          x: cx + k / 2 + bw / 2 + 8,
          y: yy,
          z: 2,
          ...fillable(s, i, bw, k),
          svg: slot(s, null, i, bw, Math.min(60, gap - 10), { s: 40, plain: true }),
        });
      });
    }
    return { w: 640, h: H, nodes, alt: `${s.rows.join(` ${signOf[s.op]} `)} = ${s.res}`.replace(/_/g, 'blank') };
  },
  read(s) {
    const bad = digitsBad(s);
    return { solved: !bad, bad };
  },
});
// Teeth marks in the corner of an eaten digit.
const eaten = (svg, v, u, h) => {
  const x = u / 2 + 2,
    y = -h / 2 - 2,
    bite = `M${x - 30} ${y + 1}a8 8 0 0 0 11 8a8 8 0 0 0 9 9a8 8 0 0 0 9 11`;
  return (
    svg +
    (v
      ? ''
      : `<path d="${bite}V${y - 3}H${x - 30}z" fill="#fffaf0"/><path d="${bite}" fill="none" stroke="#8fa0c4" stroke-width="3" stroke-linecap="round"/>`)
  );
};

// ---------- chain: a number goes through machines ----------
const work = (v, op) => {
  const [f, n] = op.split(' '),
    k = worth(n);
  return f === '×' ? v * k : f === '÷' ? v / k : f === '−' ? v - k : v + k;
};
kind('chain', {
  about: 'A row of machines. A number goes in, every machine changes it, and a new number comes out.',
  fields: {
    vals: 'the numbers before, between and after the machines, null for an unknown one (needed)',
    ops: 'what the machines do, like ["+ 5","× 2"] (needed)',
    back: 'true draws the way back under it',
  },
  hands: { fill: 'type the missing numbers' },
  state: '{ solved, bad (empty or step) }',
  parts: 'val, op, box',
  ex: { k: 'chain', vals: [3, 8, 16], ops: ['+ 5', '× 2'] },
  exh: { k: 'chain', vals: [null, null, 16], ops: ['+ 5', '× 2'], hands: 'fill' },
  check(s, bad) {
    if (!Array.isArray(s.ops) || !s.ops.length || s.ops.length > 4 || !s.ops.every((t) => /^[+−×÷] [\d./]+$/.test(t)))
      return bad('ops look like ["+ 5","× 2"], 4 at most');
    if (!Array.isArray(s.vals) || s.vals.length !== s.ops.length + 1 || !s.vals.every((v) => v === null || worth(v) !== null))
      bad('vals must be one longer than ops');
  },
  blanks: (s) => s.vals.filter((v) => v === null).length,
  norm: (s) => ({ fill: [], at: 0, ...s }),
  draw(s) {
    const n = s.ops.length,
      vw = n > 3 ? 84 : 96,
      ow = Math.min(120, (620 - vw * (n + 1)) / n),
      no = counter(),
      nodes = [],
      tot = vw * (n + 1) + ow * n,
      X = (i) => 320 - tot / 2 + vw / 2 + i * (vw + ow),
      y = 74;
    s.vals.forEach((v, i) => {
      const b = no(v);
      nodes.push({
        k: 'v' + i,
        p: b < 0 ? 'val' : 'box',
        x: X(i),
        y,
        z: 2,
        ...fillable(s, b, vw, 80),
        on: b >= 0 && s.hands === 'fill' ? 'tap' : null,
        svg: (b < 0 ? circle(0, 0, vw * 0.43, '#ffe08a', { st: 4 }) : '') + slot(s, v, b, vw - 6, 68, { s: 38 }),
      });
    });
    s.ops.forEach((t, i) => {
      const x = (X(i) + X(i + 1)) / 2;
      nodes.push({
        k: 'o' + i,
        p: 'op',
        x,
        y,
        z: 1,
        svg:
          rect(-ow / 2 + 7, -40, ow - 14, 80, 12, shade(CYCLE[i], 0.35), { st: 4 }) +
          `<g transform="translate(0 -52)">${line(-10, 10, -10, -4, { w: 4 }) + line(10, 10, 10, -4, { w: 4 })}</g>` +
          txt(0, 0, t.replace(' ', ''), { s: 32, max: ow - 26 }) +
          path(`M${ow / 2 - 6} 0h6m-7 -7l8 7-8 7`, 'none', { st: 4 }),
      });
      if (s.back)
        nodes.push({
          k: 'r' + i,
          p: 'back',
          x,
          y: 148,
          z: 1,
          svg:
            path(`M${ow * 0.7} -22q${-ow * 0.7} 44 ${-ow * 1.4} 0m2 14l-2-14 14 3`, 'none', { st: 4, sc: '#d0303f' }) +
            txt(0, 20, t.replace(/^./, (c) => ({ '+': '−', '−': '+', '×': '÷', '÷': '×' })[c]).replace(' ', ''), { s: 28, c: '#d0303f' }),
        });
    });
    return { w: 640, h: s.back ? 190 : 136, nodes, alt: `machines: ${s.ops.join(', ')}` };
  },
  read(s) {
    const [v] = withFill(s, [s.vals.map((q) => (q === null ? null : worth(q)))]),
      empty = v.includes(null),
      ok = empty || s.ops.every((t, i) => near(work(v[i], t), v[i + 1]));
    return { solved: !empty && ok, bad: empty ? 'empty' : ok ? '' : 'step' };
  },
});

// ---------- logic: who has what ----------
const FUR = ['#9a6bff', '#ff7ab8', '#35c46f', '#ffa321'];
const tables = (s) => [s.what, ...(s.more ? [s.more] : [])];
const pickOf = (m) =>
  m.map((r) => {
    const i = r.indexOf(1);
    return i < 0 ? null : i;
  });
kind('logic', {
  about: 'A thinking table: monsters down the side, things along the top, and clues. A tick means yes, a cross means no.',
  fields: {
    who: '3 or 4 names (needed)',
    what: 'as many things or short words (needed)',
    more: 'a second list of things or words',
    clues: '2 to 6 short sentences (needed)',
    put: 'what is in the table: 0 empty, 1 yes, 2 no',
  },
  hands: { mark: 'tap a box: once for no, twice for yes' },
  state: '{ pick: [which thing each one has, null when unknown], pick2 }',
  parts: 'cell, clue, name',
  ex: {
    k: 'logic',
    who: ['Blip', 'Zuzu', 'Mim'],
    what: ['hat', 'sock', 'key'],
    clues: ['Blip has the hat.', 'Zuzu does not have the key.'],
    put: [
      [
        [1, 2, 2],
        [2, 1, 2],
        [2, 2, 1],
      ],
    ],
  },
  exh: {
    k: 'logic',
    who: ['Blip', 'Zuzu', 'Mim'],
    what: ['hat', 'sock', 'key'],
    clues: ['Blip has the hat.', 'Zuzu does not have the key.'],
    hands: 'mark',
  },
  check(s, bad) {
    const ok = (l) => Array.isArray(l) && l.length === s.who.length && l.every((t) => String(t).length <= 9);
    if (!Array.isArray(s.who) || s.who.length < 3 || s.who.length > 4 || !ok(s.who)) return bad('who must be 3 or 4 short names');
    if (!ok(s.what) || (s.more && !ok(s.more))) bad('what and more must be as long as who');
    if (!Array.isArray(s.clues) || !s.clues.length || s.clues.length > 6 || !s.clues.every((t) => typeof t === 'string' && t.length <= 90))
      bad('clues are 1 to 6 short sentences');
  },
  norm: (s) => ({ ...s, put: s.put || tables(s).map((l) => s.who.map(() => l.map(() => 0))) }),
  draw(s) {
    const n = s.who.length,
      T = tables(s),
      two = T.length > 1,
      u = two ? Math.min(66, 474 / (n * 2)) : 74,
      h = n < 4 ? 62 : two ? 49 : 56,
      x0 = 320 - (T.length * n * u + (two ? 12 : 0) + 130) / 2 + 130,
      y0 = 62,
      nodes = [];
    s.who.forEach((t, i) =>
      nodes.push({
        k: 'w' + i,
        p: 'name',
        x: x0 - 66,
        y: y0 + (i + 0.5) * h,
        z: 1,
        svg: `<g transform="translate(-46 0)">${tinted('monster', 40, FUR[i])}</g>` + txt(20, 0, t, { s: 24, max: 80 }),
      }),
    );
    T.forEach((l, q) =>
      l.forEach((t, j) => {
        const x = x0 + q * (n * u + 12) + (j + 0.5) * u;
        nodes.push({ k: `h${q}_${j}`, p: 'name', x, y: y0 - 29, z: 1, svg: isThing(t) ? thing(t, 48) : txt(0, 0, t, { s: 24, max: u - 6 }) });
        s.who.forEach((_, i) => {
          const v = s.put[q][i][j];
          nodes.push({
            k: `c${q}_${i}_${j}`,
            p: 'cell',
            x,
            y: y0 + (i + 0.5) * h,
            z: 1,
            on: s.hands ? 'tap' : null,
            id: `m${q}_${i}_${j}`,
            hit: [u / 2, h / 2],
            svg:
              rect(-u / 2 + 1, -h / 2 + 1, u - 2, h - 2, 7, v === 1 ? FIT : WHITE, { st: 2.5 }) +
              (v === 1 ? tick(0, 0, 1.7) : v === 2 ? cross(0, 0, 10, '#ff8a95') : ''),
          });
        });
      }),
    );
    let y = y0 + n * h + 12;
    s.clues.forEach((t, i) => {
      const q = wrap(t, 560, 24);
      nodes.push({
        k: 'q' + i,
        p: 'clue',
        x: 34,
        y: y + q.h / 2,
        z: 1,
        from: { o: 0 },
        svg: circle(0, 0, 13, SUN, { st: 2.5 }) + txt(0, 0, i + 1, { s: 18 }) + `<g transform="translate(24 0)">${q.svg}</g>`,
      });
      y += q.h + 6;
    });
    return { w: 640, h: y + 4, nodes, alt: s.clues.join(' ') };
  },
  act(s, e) {
    const m = /^m(\d)_(\d)_(\d)$/.exec(e.id);
    if (!m || e.type !== 'tap') return null;
    const [q, i, j] = m.slice(1).map(Number),
      put = s.put.map((t) => t.map((r) => r.slice())),
      t = put[q],
      v = [2, 0, 1][t[i][j]];
    t[i][j] = v;
    if (v === 1)
      t.forEach((r, a) =>
        r.forEach((w, b) => {
          if ((a === i) !== (b === j)) t[a][b] = 2;
        }),
      ); // one tick crosses out the rest of its row and column
    e.sfx = v === 1 ? 'power' : 'click';
    return { ...s, put };
  },
  read: (s) => ({ pick: pickOf(s.put[0]), ...(s.more ? { pick2: pickOf(s.put[1]) } : {}) }),
});

// ---------- clues: little signs with sentences, and numbers to cross out ----------
kind('clues', {
  about: 'Signs with clues, each held by a monster, and a strip of numbers to cross out. Also for: tap the one who did it.',
  fields: {
    list: '1 to 5 clues: a text, or {"who":"Blip","t":"It is even."} (needed)',
    from: 'first number of the strip',
    to: 'last number of the strip, 60 numbers at most',
    by: 'count by, normal 1',
    out: 'numbers crossed out',
    ring: 'the number with a ring',
    on: 'the sign he picked',
  },
  hands: { ring: 'tap a number once to cross it out, twice to put a ring around it', pick: 'tap the monster' },
  state: '{ ring, out, on }',
  parts: 'clue, num',
  ex: { k: 'clues', list: ['I am even.', 'I am more than 6.'], from: 1, to: 10, out: [1, 3, 5, 7, 9, 2, 4, 6] },
  exs: [
    {
      k: 'clues',
      list: [
        { who: 'Blip', t: 'Zuzu ate it!' },
        { who: 'Zuzu', t: 'It was not me.' },
      ],
    },
  ],
  exh: { k: 'clues', list: ['I am even.', 'I am more than 6.'], from: 1, to: 10, hands: 'ring' },
  check(s, bad) {
    if (
      !Array.isArray(s.list) ||
      !s.list.length ||
      s.list.length > 5 ||
      !s.list.every((q) => typeof (q?.t ?? q) === 'string' && (q.t ?? q).length <= 90)
    )
      return bad('list must be 1 to 5 clues');
    if (s.from != null && !(isInt(s.to, s.from) && (s.to - s.from) / (s.by || 1) < 60)) bad('60 numbers at most');
    if (s.hands === 'ring' && s.from == null) bad('ring needs from and to');
  },
  norm: (s) => ({ out: [], ring: null, on: null, by: 1, ...s }),
  draw(s) {
    const nodes = [],
      who = s.list.some((q) => q.who);
    let y = 6;
    s.list.forEach((q, i) => {
      const f = wrap(q.t ?? q, who ? 490 : 560, 27),
        h = Math.max(who ? 66 : 38, f.h + 12),
        on = s.on === i;
      nodes.push({
        k: 'q' + i,
        p: 'clue',
        x: 320,
        y: y + h / 2,
        z: 1,
        from: { o: 0 },
        on: s.hands === 'pick' ? 'tap' : null,
        id: 'q' + i,
        hit: [312, h / 2],
        svg:
          rect(-312, -h / 2, 624, h, 14, on ? SUN : who ? WHITE : '#fff6d6', { st: on ? 5 : 2.5 }) +
          (who
            ? `<g transform="translate(-276 0)">${tinted('monster', 46, FUR[i % 4])}</g>` +
              txt(-240, q.who ? -h / 2 + 16 : 0, q.who || '', { s: 17, a: 'start', c: '#6b7694' }) +
              `<g transform="translate(-240 ${q.who ? 8 : 0})">${f.svg}</g>`
            : circle(-290, 0, 13, SUN, { st: 2.5 }) + txt(-290, 0, i + 1, { s: 18 }) + `<g transform="translate(-264 0)">${f.svg}</g>`),
      });
      y += h + 7;
    });
    if (s.from != null) {
      const l = span(Math.floor((s.to - s.from) / s.by) + 1, (i) => s.from + i * s.by),
        per = l.length <= 24 && l.length > 12 ? Math.ceil(l.length / 2) : 10,
        u = Math.min(66, 624 / Math.min(per, l.length)),
        h = Math.min(54, Math.max(42, u * 0.76)),
        rows = Math.ceil(l.length / per);
      l.forEach((v, i) => {
        const r = Math.floor(i / per),
          n = Math.min(per, l.length),
          out = s.out.includes(v),
          ring = s.ring === v;
        nodes.push({
          k: 'n' + v,
          p: 'num',
          x: 320 + ((i % per) - (n - 1) / 2) * u,
          y: y + (r + 0.5) * h + 2,
          z: 2,
          on: s.hands === 'ring' ? 'tap' : null,
          id: 'n' + v,
          hit: [u / 2, h / 2],
          svg:
            rect(-u / 2 + 1.5, -h / 2 + 1.5, u - 3, h - 3, 9, ring ? FIT : out ? '#eceff5' : WHITE, { st: 2 }) +
            (ring ? circle(0, 0, h * 0.44, 'none', { st: 4.5, sc: GREEN }) : '') +
            txt(0, 0, v, { s: Math.min(27, h * 0.6), max: u - 14, c: out ? '#aab3c8' : INK }) +
            (out ? line(-u * 0.32, h * 0.26, u * 0.32, -h * 0.26, { c: RED, w: 3.5 }) : ''),
        });
      });
      y += rows * h + 6;
    }
    return { w: 640, h: y + 4, nodes, alt: s.list.map((q) => (q.who ? `${q.who} says: ${q.t}` : (q.t ?? q))).join(' ') };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const id = String(e.id);
    if (id[0] === 'q') return s.hands === 'pick' ? { ...s, on: s.on === +id.slice(1) ? null : +id.slice(1) } : null;
    const v = +id.slice(1);
    e.sfx = 'click';
    if (s.ring === v) return { ...s, ring: null };
    if (s.out.includes(v)) {
      e.sfx = 'pop';
      return { ...s, out: s.out.filter((q) => q !== v), ring: v };
    }
    return { ...s, out: [...s.out, v] };
  },
  read: (s) => ({ ring: s.ring, out: s.out.slice().sort((a, b) => a - b), on: s.on }),
});

// ---------- target: use every number once and land on the target ----------
const cur = (s) => s.hist.at(-1) || s.nums.map((v) => ({ v, t: String(v) }));
const OPS = ['+', '−', '×', '÷'];
const calc = (a, op, b) =>
  op === '+' ? a + b : op === '×' ? a * b : op === '−' ? (a >= b ? a - b : null) : b && Number.isInteger(a / b) ? a / b : null;
kind('target', {
  about: 'Number cards and a target. Tap a card, a sign and another card: they melt into one. Use every card once.',
  fields: {
    nums: '2 to 5 whole numbers (needed)',
    goal: 'the target (needed)',
    ops: 'the signs he may use, from + − × ÷',
    hist: 'what he has done so far',
    pick: 'the card he tapped',
    sign: 'the sign he tapped',
  },
  hands: { melt: 'tap a card, a sign and another card. The arrow takes back one step' },
  state: '{ left: [numbers still there], solved, bad (left or goal) }',
  parts: 'card, op, goal',
  ex: { k: 'target', nums: [2, 3, 4], goal: 20, ops: ['+', '×'] },
  exh: { k: 'target', nums: [2, 3, 4], goal: 20, ops: ['+', '×'], hands: 'melt' },
  check(s, bad) {
    if (!Array.isArray(s.nums) || s.nums.length < 2 || s.nums.length > 5 || !s.nums.every((v) => isInt(v, 0, 9999)))
      bad('nums must be 2 to 5 whole numbers');
    if (!isInt(s.goal, 0, 9999)) bad('goal must be a whole number');
    if (s.ops != null && !(Array.isArray(s.ops) && s.ops.length && s.ops.every((q) => OPS.includes(q)))) bad('ops are + − × ÷');
  },
  norm: (s) => ({ ops: ['+', '−'], hist: [], pick: null, sign: null, ...s }),
  draw(s) {
    const l = cur(s),
      nodes = [],
      w = 112,
      done = l.length === 1;
    nodes.push({
      k: 'goal',
      p: 'goal',
      x: 320,
      y: 46,
      z: 1,
      svg:
        circle(0, 0, 42, '#ff8a95', { st: 4 }) +
        circle(0, 0, 31, WHITE, { st: 0 }) +
        txt(0, 0, s.goal, { s: 34, max: 56 }) +
        txt(-104, 0, 'Make', { s: 32 }),
    });
    l.forEach((q, i) => {
      const on = s.pick === i;
      nodes.push({
        k: 'c' + i,
        p: 'card',
        x: 320 + (i - (l.length - 1) / 2) * (w + 12),
        y: 152,
        z: 2,
        on: s.hands ? 'tap' : null,
        id: 'c' + i,
        hit: [w / 2, 50],
        svg:
          rect(-w / 2, -48, w, 96, 16, done ? (q.v === s.goal ? FIT : '#ffd3d7') : on ? SUN : WHITE, { st: on ? 6 : 4 }) +
          txt(0, q.t === String(q.v) ? 0 : -8, q.v, { s: 48, max: w - 18 }) +
          (q.t === String(q.v) ? '' : txt(0, 32, q.t, { s: 18, max: w - 12, c: '#6b7694' })),
      });
    });
    if (s.hands) {
      const row = [...s.ops, 'back'];
      row.forEach((t, i) => {
        const x = 320 + (i - (row.length - 1) / 2) * 104,
          off = t === 'back' ? !s.hist.length : s.pick === null;
        nodes.push({
          k: 'o' + t,
          p: 'op',
          x,
          y: 256,
          z: 2,
          dim: off,
          on: 'tap',
          id: 'o' + t,
          hit: [46, 34],
          svg:
            `<g opacity="${off ? 0.45 : 1}">` +
            knob(t, t === 'back' ? '#c3cbdc' : s.sign === t ? SUN : '#a9dcff', {
              w: 92,
              h: 68,
              s: 46,
              ...(t === 'back' ? { svg: path('M16 6c0-18-28-20-32-4m-4-12l4 13 13-3', 'none', { st: 6 }) } : {}),
            }) +
            '</g>',
        });
      });
    }
    return { w: 640, h: s.hands ? 300 : 210, nodes, alt: `make ${s.goal} from ${s.nums.join(', ')}` };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const id = String(e.id).slice(1),
      l = cur(s);
    if (e.id === 'oback') return s.hist.length ? { ...s, hist: s.hist.slice(0, -1), pick: null, sign: null } : null;
    if (String(e.id)[0] === 'o') return s.pick === null ? null : { ...s, sign: s.sign === id ? null : id };
    const i = +id;
    if (s.pick === null || !s.sign || s.pick === i) return { ...s, pick: s.pick === i ? null : i, sign: s.pick === i ? null : s.sign };
    const a = l[s.pick],
      b = l[i],
      v = calc(a.v, s.sign, b.v);
    if (v === null) {
      e.sfx = 'wob';
      return { ...s, pick: null, sign: null };
    } // nobody can take 9 from 4 here
    const wrapT = (q) => (/ /.test(q.t) ? `(${q.t})` : q.t),
      one = { v, t: `${wrapT(a)} ${s.sign} ${wrapT(b)}` };
    e.sfx = 'power';
    return { ...s, hist: [...s.hist, l.flatMap((q, k) => (k === s.pick ? [] : k === i ? [one] : [q]))], pick: null, sign: null };
  },
  read(s) {
    const l = cur(s).map((q) => q.v),
      bad = l.length > 1 ? 'left' : l[0] === s.goal ? '' : 'goal';
    return { left: l, solved: !bad, bad };
  },
});

// ---------- pour: two jugs without marks ----------
kind('pour', {
  about: 'Two jugs without marks. Fill, empty and pour until one of them holds just the right amount.',
  fields: {
    sizes: 'how much each jug holds, two numbers (needed)',
    goal: 'how much we want in one jug (needed)',
    now: 'how much is in each jug',
    n: 'how many moves so far',
    unit: 'a short word, normal is cups',
  },
  hands: { pour: 'buttons fill, empty and pour' },
  state: '{ now, n, solved }',
  parts: 'jug, button',
  ex: { k: 'pour', sizes: [3, 5], goal: 4, now: [3, 2] },
  exh: { k: 'pour', sizes: [3, 5], goal: 4, hands: 'pour' },
  check(s, bad) {
    if (!Array.isArray(s.sizes) || s.sizes.length !== 2 || !s.sizes.every((v) => isInt(v, 1, 12)))
      return bad('sizes must be two numbers from 1 to 12');
    if (!isInt(s.goal, 1, Math.max(...s.sizes))) bad('goal must fit into a jug');
  },
  norm: (s) => ({ now: [0, 0], n: 0, unit: 'cups', ...s }),
  draw(s) {
    const nodes = [],
      k = 172 / Math.max(...s.sizes),
      base = 226;
    [150, 490].forEach((x, i) => {
      const h = s.sizes[i] * k,
        v = s.now[i],
        ok = v === s.goal;
      nodes.push({
        k: 'j' + i,
        p: 'jug',
        x,
        y: base,
        z: 1,
        svg:
          rect(-58, -h - 8, 116, h + 8, 12, '#f4f8ff', { st: 5 }) +
          (v ? rect(-53, -v * k, 106, v * k - 4, 8, ok ? '#7ed957' : '#7fd0ff', { st: 0 }) : '') +
          txt(0, -h - 26, `${s.sizes[i]} ${s.unit}`, { s: 24 }) +
          circle(0, -Math.max(24, h / 2), 24, WHITE, { st: 3 }) +
          txt(0, -Math.max(24, h / 2), v, { s: 30 }),
      });
      if (!s.hands) return;
      const b = (id, t, dx, c) =>
        nodes.push({ k: id, p: 'button', x: x + dx, y: base + 46, z: 2, on: 'tap', id, hit: [44, 30], svg: knob(t, c, { w: 88, h: 60, s: 25 }) });
      b('fill' + i, 'fill', -48, '#7fd0ff');
      b('dump' + i, 'empty', 48, '#c3cbdc');
    });
    nodes.push({
      k: 'want',
      p: 'goal',
      x: 320,
      y: 46,
      z: 1,
      svg: txt(0, -16, 'We want', { s: 24, c: '#6b7694' }) + txt(0, 16, `${s.goal} ${s.unit}`, { s: 34, c: '#1463b8' }),
    });
    if (s.hands)
      [
        ['go0', 1, 118],
        ['go1', -1, 186],
      ].forEach(([id, d, y]) =>
        nodes.push({
          k: id,
          p: 'button',
          x: 320,
          y,
          z: 2,
          on: 'tap',
          id,
          hit: [62, 30],
          svg: knob('', SUN, {
            w: 124,
            h: 60,
            svg: txt(-12 * d, -4, 'pour', { s: 25 }) + path(`M${34 * d} -14l${12 * d} 10 ${-12 * d} 10`, 'none', { st: 5 }),
          }),
        }),
      );
    return { w: 640, h: s.hands ? 306 : 236, nodes, alt: `a ${s.sizes[0]} jug and a ${s.sizes[1]} jug, we want ${s.goal}` };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const now = s.now.slice(),
      i = +String(e.id).at(-1),
      id = String(e.id).slice(0, -1),
      j = 1 - i;
    if (id === 'fill') now[i] = s.sizes[i];
    else if (id === 'dump') now[i] = 0;
    else {
      const v = Math.min(now[i], s.sizes[j] - now[j]);
      now[i] -= v;
      now[j] += v;
    }
    if (now[0] === s.now[0] && now[1] === s.now[1]) return null;
    e.sfx = 'gulp';
    return { ...s, now, n: s.n + 1 };
  },
  read: (s) => ({ now: s.now, n: s.n, solved: s.now.includes(s.goal), bad: s.now.includes(s.goal) ? '' : 'goal' }),
});

// ---------- stack: towers of cubes, seen from three sides ----------
export const frontOf = (p) => p[0].map((_, j) => Math.max(...p.map((r) => r[j])));
export const sideOf = (p) => p.map((r) => Math.max(...r)).reverse(); // from the right: the front row comes first
const cubesIn = (p) => p.flat().reduce((a, b) => a + b, 0);
function cubeArt(p, u, hue) {
  const a = u * 0.87,
    b = u * 0.5,
    out = [];
  p.forEach((r, i) =>
    r.forEach((h, j) => {
      const x = (j - i) * a,
        y = (i + j) * b;
      if (!h) out.push(path(`M${x} ${y - b}l${a} ${b}l${-a} ${b}l${-a} ${-b}z`, '#f1f4fa', { st: 2, sc: '#b8c4da' }));
      for (let z = 0; z < h; z++) {
        const t = y - (z + 1) * u,
          c = hue || CYCLE[z % 7];
        out.push(
          path(`M${x - a} ${t}l${a} ${b}v${u}l${-a} ${-b}z`, shade(c, -0.12), { st: 3 }) +
            path(`M${x + a} ${t}l${-a} ${b}v${u}l${a} ${-b}z`, shade(c, 0.18), { st: 3 }) +
            (z === h - 1 ? path(`M${x} ${t - b}l${a} ${b}l${-a} ${b}l${-a} ${-b}z`, shade(c, 0.5), { st: 3 }) : ''),
        );
      }
    }),
  );
  return out.join('');
}
const viewArt = (l, u, top, c) =>
  l
    .map((h, i) =>
      span(top, (z) =>
        rect((i - l.length / 2) * u, -(z + 1) * u, u, u, 2, z < h ? c : 'none', z < h ? { st: 2.5 } : { st: 1.5, sc: '#c9d3e6' }),
      ).join(''),
    )
    .join('');
kind('stack', {
  about: 'Towers of cubes on a floor. Shown as a picture, with the shadow from the front and from the right side.',
  fields: {
    plan: 'how many cubes stand on every square, rows from back to front (needed)',
    front: 'the shadow he has to make from the front, a list of heights',
    side: 'the shadow from the right side, from the front row to the back row',
    n: 'how many cubes he may use',
    top: 'highest tower, normal 3',
    nums: 'true writes the heights on a floor plan, "blank" leaves its squares empty (for paper)',
  },
  hands: { stack: 'tap a square of the floor plan to put one more cube there' },
  state: '{ n, front, side, solved, bad (front, side or count) }',
  parts: 'cube, square, view',
  ex: {
    k: 'stack',
    plan: [
      [2, 1],
      [1, 0],
    ],
  },
  exs: [
    {
      k: 'stack',
      plan: [
        [3, 1, 1],
        [1, 1, 0],
        [1, 0, 0],
      ],
    },
  ],
  exh: {
    k: 'stack',
    plan: [
      [0, 0],
      [0, 0],
    ],
    front: [2, 1],
    side: [1, 2],
    n: 4,
    hands: 'stack',
  },
  check(s, bad) {
    if (!gridOk(s.plan, 4) || !s.plan.flat().every((v) => isInt(v, 0, 5))) return bad('plan must be rows of heights, 0 to 5');
    if (s.front && s.front.length !== s.plan[0].length) bad('front is as long as a row');
    if (s.side && s.side.length !== s.plan.length) bad('side is as long as a column');
  },
  norm: (s) => ({ top: 3, ...s }),
  draw(s) {
    const R = s.plan.length,
      C = s.plan[0].length,
      plan = s.hands || s.nums,
      top = Math.max(s.top, ...s.plan.flat()),
      wide = plan ? 300 : 620,
      H = 330,
      u = Math.min(wide / (R + C) / 0.87, (H - (plan && s.n ? 58 : 30)) / ((R + C) * 0.5 + top), 64),
      cx = plan ? 160 : 320,
      ox = cx + ((R - C) * u * 0.87) / 2,
      oy = H - 14 - (R + C - 1) * u * 0.5,
      nodes = [{ k: 'cubes', p: 'cube', x: ox, y: oy, z: 1, from: { o: 0 }, svg: cubeArt(s.plan, u, plan ? null : '#ffa321') }];
    if (plan) {
      const k = Math.min(60, 176 / R, 190 / C),
        x0 = 470 - (C * k) / 2,
        y0 = 138;
      s.plan.forEach((r, i) =>
        r.forEach((h, j) =>
          nodes.push({
            k: `f${i}_${j}`,
            p: 'square',
            x: x0 + (j + 0.5) * k,
            y: y0 + (i + 0.5) * k,
            z: 1,
            on: s.hands ? 'tap' : null,
            id: `f${i}_${j}`,
            hit: [k / 2, k / 2],
            svg:
              rect(-k / 2 + 1, -k / 2 + 1, k - 2, k - 2, 6, h ? shade(CYCLE[(h - 1) % 7], 0.5) : WHITE, { st: 2.5 }) +
              (s.nums === 'blank' ? '' : txt(0, 0, h, { s: k * 0.55, c: h ? INK : '#8fa0c4' })),
          }),
        ),
      );
      nodes.push(
        { k: 'lf', x: 470, y: y0 + R * k + 15, svg: txt(0, 0, 'front', { s: 20, c: '#1463b8' }) },
        { k: 'ls', x: x0 + C * k + 26, y: y0 + (R * k) / 2, svg: txt(0, 0, 'side', { s: 20, c: '#d0303f' }) },
      );
      const q = Math.min(24, 84 / top),
        f = frontOf(s.plan),
        d = sideOf(s.plan),
        ok = (a, b) => a && a.every((v, i) => v === b[i]);
      if (s.front)
        nodes.push({
          k: 'vf',
          p: 'view',
          x: 396,
          y: 92,
          svg: viewArt(s.front, q, top, ok(s.front, f) ? '#9be15d' : '#a9dcff') + txt(0, 16, 'from the front', { s: 18, c: '#1463b8' }),
        });
      if (s.side)
        nodes.push({
          k: 'vs',
          p: 'view',
          x: 552,
          y: 92,
          svg: viewArt(s.side, q, top, ok(s.side, d) ? '#9be15d' : '#ffb0b8') + txt(0, 16, 'from the side', { s: 18, c: '#d0303f' }),
        });
      if (s.n)
        nodes.push({
          k: 'cnt',
          x: 160,
          y: 18,
          svg: txt(0, 0, s.nums === 'blank' ? `${s.n} cubes` : `${cubesIn(s.plan)} of ${s.n} cubes`, { s: 26, c: cubesIn(s.plan) > s.n ? RED : INK }),
        });
    }
    return { w: 640, h: H, nodes, alt: `towers of cubes on ${R} rows of ${C} squares` };
  },
  act(s, e) {
    const m = /^f(\d)_(\d)$/.exec(e.id);
    if (!m || e.type !== 'tap') return null;
    const plan = s.plan.map((r) => r.slice()),
      i = +m[1],
      j = +m[2];
    plan[i][j] = plan[i][j] >= s.top ? 0 : plan[i][j] + 1;
    return { ...s, plan };
  },
  read(s) {
    const n = cubesIn(s.plan),
      front = frontOf(s.plan),
      side = sideOf(s.plan),
      off = (a, b) => a && !a.every((v, i) => v === b[i]),
      bad = off(s.front, front) ? 'front' : off(s.side, side) ? 'side' : s.n && n !== s.n ? 'count' : '';
    return { n, front, side, solved: !bad, bad };
  },
});

// ---------- figs: how many shapes are hiding in the picture? ----------
// Every hidden shape as a polygon in unit steps, with its size class.
export function hidden(s) {
  const out = [];
  if (s.as === 'fan') {
    const m = s.r;
    for (let k = 1; k <= m; k++)
      for (let a = 0; a < s.c; a++)
        for (let b = a + 1; b <= s.c; b++)
          out.push({
            size: b - a,
            p: [
              [0.5, 0],
              [0.5 + (b / s.c - 0.5) * (k / m), k / m],
              [0.5 + (a / s.c - 0.5) * (k / m), k / m],
            ],
          });
    return out;
  }
  for (let h = 1; h <= s.r; h++)
    for (let w = 1; w <= s.c; w++) {
      if (s.as === 'squares' && h !== w) continue;
      for (let i = 0; i + h <= s.r; i++)
        for (let j = 0; j + w <= s.c; j++)
          out.push({
            size: s.as === 'squares' ? w : w * h,
            p: [
              [j, i],
              [j + w, i],
              [j + w, i + h],
              [j, i + h],
            ],
          });
    }
  return out;
}
kind('figs', {
  about: 'A picture made of lines. How many squares, rectangles or triangles are hiding in it, big and small?',
  fields: {
    as: 'squares, rects or fan (triangles) (needed)',
    r: 'rows. For fan: how many lines go across (needed)',
    c: 'columns. For fan: how many parts the bottom has (needed)',
    size: 'light up one shape of this size',
    nth: 'which one of that size, from 0',
  },
  state: '{}',
  parts: 'fig, hi',
  ex: { k: 'figs', as: 'squares', r: 2, c: 2, size: 2 },
  exs: [
    { k: 'figs', as: 'fan', r: 1, c: 3 },
    { k: 'figs', as: 'rects', r: 1, c: 3, size: 2 },
  ],
  check(s, bad) {
    if (!['squares', 'rects', 'fan'].includes(s.as)) bad('as must be squares, rects or fan');
    if (!isInt(s.r, 1, 5) || !isInt(s.c, 1, 6)) bad('r must be 1 to 5 and c 1 to 6');
  },
  draw(s) {
    const fan = s.as === 'fan',
      u = fan ? 300 : Math.min(110, 300 / s.r, 560 / s.c),
      W = fan ? 400 : u * s.c,
      H = fan ? 290 : u * s.r,
      x0 = (640 - W) / 2,
      y0 = 14,
      P = ([x, y]) => `${round(x0 + (fan ? x * W : x * u), 10)} ${round(y0 + (fan ? y * H : y * u), 10)}`;
    const lines = fan
      ? span(s.c + 1, (i) => `M${P([0.5, 0])}L${P([i / s.c, 1])}`).join('') +
        span(s.r, (k) => `M${P([0.5 - (k + 1) / s.r / 2, (k + 1) / s.r])}L${P([0.5 + (k + 1) / s.r / 2, (k + 1) / s.r])}`).join('')
      : span(s.r + 1, (i) => `M${P([0, i])}L${P([s.c, i])}`).join('') + span(s.c + 1, (j) => `M${P([j, 0])}L${P([j, s.r])}`).join('');
    const nodes = [
      {
        k: 'back',
        z: 0,
        svg: path(fan ? `M${P([0.5, 0])}L${P([1, 1])}L${P([0, 1])}z` : `M${P([0, 0])}L${P([s.c, 0])}L${P([s.c, s.r])}L${P([0, s.r])}z`, '#fffdf5', {
          st: 0,
        }),
      },
      { k: 'fig', p: 'fig', z: 2, svg: path(lines, 'none', { st: 6 }) },
    ];
    const l = s.size ? hidden(s).filter((q) => q.size === s.size) : [];
    if (l.length) nodes.push({ k: 'hi', p: 'hi', z: 1, svg: path('M' + l[(s.nth || 0) % l.length].p.map(P).join('L') + 'z', SUN, { st: 0 }) });
    return { w: 640, h: y0 * 2 + H, nodes, alt: 'a picture made of lines' };
  },
  read: () => ({}),
});

// ---------- flap: ten frames under a blanket, or folded like paper ----------
const flapAt = (s) => {
  const C = s.cols,
    u = Math.min(74, 600 / C, 280 / s.rows);
  return { u, x0: (640 - u * C) / 2, y0: 46 };
};
export const landing = (s) =>
  s.dots.map((d) => {
    const i = Math.floor(d / s.cols),
      j = d % s.cols;
    return s.how === 'down' ? [s.rows - 1 - Math.min(i, s.rows - 1 - i), j] : [i, Math.min(j, s.cols - 1 - j)];
  });
kind('flap', {
  about: 'A ten frame with a trick: a sleepy blanket hides some boxes, or the see-through paper gets folded in the middle.',
  fields: {
    rows: 'rows of boxes, 1 to 4 (needed)',
    cols: 'boxes in a row, 2 to 10 (needed)',
    dots: 'boxes with a dot, a list of places from 0 (needed)',
    how: 'blanket, down (top folds down) or over (right side folds to the left) (needed)',
    cover: 'for blanket: the hidden boxes, a list',
    open: 'true lifts the blanket, or shows the paper after folding',
    note: 'a few words above it',
  },
  state: '{ n (boxes with a dot you can see) }',
  parts: 'dot, box, blanket',
  ex: { k: 'flap', rows: 2, cols: 5, dots: [0, 1, 2, 5, 6, 8, 9], how: 'blanket', cover: [3, 4, 8, 9], note: '7 dots in all' },
  exs: [
    { k: 'flap', rows: 2, cols: 5, dots: [0, 2, 3, 5, 6], how: 'down' },
    { k: 'flap', rows: 2, cols: 5, dots: [0, 2, 3, 5, 6], how: 'down', open: true },
  ],
  check(s, bad) {
    if (!isInt(s.rows, 1, 4) || !isInt(s.cols, 2, 10)) return bad('rows must be 1 to 4 and cols 2 to 10');
    if (!Array.isArray(s.dots) || !s.dots.every((d) => isInt(d, 0, s.rows * s.cols - 1))) bad('dots are places on the frame');
    if (!['blanket', 'down', 'over'].includes(s.how)) bad('how must be blanket, down or over');
  },
  norm: (s) => ({ cover: [], ...s }),
  draw(s) {
    const { u, x0, y0 } = flapAt(s),
      n = s.rows * s.cols,
      X = (j) => x0 + (j + 0.5) * u,
      Y = (i) => y0 + (i + 0.5) * u,
      nodes = [],
      fold = s.how !== 'blanket',
      half = (i, j) => fold && s.open && (s.how === 'down' ? i < s.rows / 2 : j >= s.cols / 2);
    if (s.note) nodes.push({ k: 'note', x: 320, y: 22, svg: txt(0, 0, s.note, { s: 28, c: '#1463b8' }) });
    span(n, (d) => {
      const i = Math.floor(d / s.cols),
        j = d % s.cols;
      if (!half(i, j)) nodes.push({ k: 'b' + d, p: 'box', x: X(j), y: Y(i), z: 0, svg: rect(-u / 2, -u / 2, u, u, 3, WHITE, { st: 3 }) });
    });
    const land = landing(s);
    s.dots.forEach((d, q) => {
      const i = Math.floor(d / s.cols),
        j = d % s.cols,
        [a, b] = s.open && fold ? land[q] : [i, j],
        moved = a !== i || b !== j;
      nodes.push({
        k: 'd' + d,
        p: 'dot',
        x: X(b),
        y: Y(a),
        z: 2,
        svg: moved ? circle(0, 0, u * 0.36, 'none', { st: 6, sc: '#ff7ab8' }) : circle(0, 0, u * 0.24, '#3aa0ff', { st: 3 }),
      });
    });
    if (s.how === 'blanket' && !s.open)
      s.cover.forEach((d) =>
        nodes.push({
          k: 'z' + d,
          p: 'blanket',
          x: X(d % s.cols),
          y: Y(Math.floor(d / s.cols)),
          z: 4,
          svg: rect(-u / 2 - 1, -u / 2 - 1, u + 2, u + 2, 5, '#c9b6ff', { st: 3 }) + txt(0, 0, 'z', { s: u * 0.42, c: '#7a5cc9' }),
        }),
      );
    if (fold && !s.open) {
      const mid =
        s.how === 'down' ? [x0 - 16, y0 + (s.rows / 2) * u, x0 + s.cols * u + 16, y0 + (s.rows / 2) * u] : [320, y0 - 12, 320, y0 + s.rows * u + 12];
      nodes.push({
        k: 'crease',
        p: 'fold',
        z: 5,
        svg:
          line(...mid, { c: '#d0303f', w: 6, dash: '12 10' }) +
          (s.how === 'down'
            ? path(`M${x0 + s.cols * u + 20} ${y0 + u * 0.4}q44 ${u * 0.6} 4 ${u * 1.2}m0 -15l-1 16 15 -3`, 'none', { st: 6, sc: '#d0303f' })
            : path(`M${320 + u * 1.4} ${y0 - 8}q${-u * 1.4} -44 ${-u * 2.8} 0m1 -15l-2 16 15 -2`, 'none', { st: 6, sc: '#d0303f' })),
      });
    }
    return { w: 640, h: y0 + s.rows * u + 16, nodes, alt: `a frame with ${s.dots.length} dots` };
  },
  read: (s) => ({ n: s.dots.filter((d) => !s.cover.includes(d)).length }),
});

// ---------- slots: digit cards in a number sentence ----------
const boxCount = (t) => t.split('□').length - 1;
const slotTokens = (s) => {
  let i = 0;
  return s.t.split(' ').map((w) => [...w].map((c) => (c === '□' ? s.put[i++] : c)).map((c) => (typeof c === 'number' ? s.cards[c] : c)));
};
const sideVal = (l) => {
  let sum = 0,
    part = 1,
    op = '×',
    sign = 1;
  for (const w of l) {
    if (w === '+' || w === '−') {
      sum += sign * part;
      part = 1;
      op = '×';
      sign = w === '+' ? 1 : -1;
    } else if (w === '×' || w === '÷') op = w;
    else part = op === '÷' ? part / worth(w) : part * worth(w);
  }
  return sum + sign * part;
};
function slotsBad(s) {
  const l = slotTokens(s);
  if (l.flat().includes(null)) return 'empty';
  const w = l.map((q) => q.join(''));
  if (w.some((q) => /^0\d/.test(q) || /\/0/.test(q))) return 'zero';
  if (s.best != null) return near(sideVal(w), s.best) ? '' : sideVal(w) < 0 ? 'minus' : 'best';
  const i = w.findIndex((q) => '=<>'.includes(q)),
    a = sideVal(w.slice(0, i)),
    b = sideVal(w.slice(i + 1));
  return (w[i] === '=' ? near(a, b) : w[i] === '<' ? a < b - 1e-9 : a > b + 1e-9) ? '' : 'sum';
}
// Where every box is, and what is printed between them.
function slotPlan(s) {
  const l = s.t.split(' '),
    n = boxCount(s.t),
    k = Math.min(78, 560 / (l.reduce((a, w) => a + (w.includes('/') ? 1 : boxCount(w) || textW(w, 0.8)), 0) + (l.length - 1) * 0.3)),
    W = (w) => (w.includes('/') ? k : boxCount(w) ? boxCount(w) * k : textW(w, k * 0.8)),
    tall = l.some((w) => w.includes('/')),
    y = tall ? 104 : 66;
  let x = 320 - (l.reduce((a, w) => a + W(w), 0) + (l.length - 1) * k * 0.3) / 2;
  const box = [],
    print = [];
  l.forEach((w) => {
    if (w.includes('/')) {
      [...w]
        .filter((c) => c !== '/')
        .forEach((c, i) => {
          const yy = y + (i ? 1 : -1) * k * 0.6;
          if (c === '□') box.push([x + k / 2, yy]);
          else print.push([x + k / 2, yy, c]);
        });
      print.push([x + k / 2, y, '/']);
    } else if (boxCount(w)) [...w].forEach((c, i) => box.push([x + (i + 0.5) * k, y]));
    else print.push([x + W(w) / 2, y, w]);
    x += W(w) + k * 0.3;
  });
  return { k, box, print, n, H: tall ? 212 : 132 };
}
kind('slots', {
  about: 'A number sentence with empty boxes and digit cards. Every card can be used once. Make it true, or make it as big or small as can be.',
  fields: {
    t: 'the sentence, boxes are □, two together make a two-digit number: "□ + □ = □" or "□/□ = □/□" (needed)',
    cards: 'digit cards, 2 to 9 (needed)',
    put: 'which card is in every box, null for none',
    best: 'the best number he can make, when there is no =',
  },
  hands: { cards: 'drag cards into the boxes, or tap a card. Tap a box to give it back' },
  state: '{ solved, bad (empty, zero, sum, minus or best), value }',
  parts: 'box, card',
  ex: { k: 'slots', t: '□ + □ = □ + □', cards: [1, 2, 3, 4], put: [0, 3, 1, 2] },
  exs: [{ k: 'slots', t: '□/□ = □/□', cards: [1, 2, 3, 6], put: [0, 1, 2, 3] }],
  exh: { k: 'slots', t: '□□ + □', cards: [2, 5, 7], best: 77, hands: 'cards' },
  check(s, bad) {
    if (typeof s.t !== 'string' || !boxCount(s.t) || s.t.length > 30) return bad('t must have some □');
    if (!Array.isArray(s.cards) || s.cards.length < boxCount(s.t) || s.cards.length > 9 || !s.cards.every((v) => isInt(v, 0, 9)))
      bad('cards must be digits, at least one for every box');
    if (s.best == null && !/ [=<>] /.test(s.t)) bad('it needs = or < or a best number');
  },
  norm: (s) => ({ ...s, put: span(boxCount(s.t), (i) => s.put?.[i] ?? null) }),
  draw(s) {
    const P = slotPlan(s),
      { k } = P,
      nodes = [];
    P.print.forEach(([x, y, t], i) =>
      nodes.push({ k: 'w' + i, x, y, z: 1, svg: t === '/' ? line(-k * 0.5, 0, k * 0.5, 0, { w: 6 }) : txt(0, 0, t, { s: k * 0.8 }) }),
    );
    P.box.forEach(([x, y], i) =>
      nodes.push({
        k: 'b' + i,
        p: 'box',
        x,
        y,
        z: 2,
        on: s.hands ? 'tap' : null,
        id: 'box' + i,
        hit: [k / 2, k * 0.55],
        svg: blank(s.put[i] == null ? null : s.cards[s.put[i]], k - 8, k * 1.06, false, { s: k * 0.74, hint: !s.hands }),
      }),
    );
    let H = P.H;
    if (s.hands) {
      const w = Math.min(76, 600 / s.cards.length - 8);
      s.cards.forEach(
        (v, i) =>
          !s.put.includes(i) &&
          nodes.push({
            k: 't' + i,
            p: 'card',
            x: 320 + (i - (s.cards.length - 1) / 2) * (w + 10),
            y: H + 36,
            z: 3,
            on: 'carry',
            id: 't' + i,
            hit: [w / 2, 34],
            svg: knob(String(v), SUN, { w, h: 68, s: 42 }),
          }),
      );
      H += 78;
    }
    return { w: 640, h: H, nodes, alt: s.t.replace(/□/g, 'blank') };
  },
  act(s, e) {
    if (!s.hands) return null;
    const id = String(e.id),
      put = s.put.slice();
    if (id.startsWith('box')) {
      const i = +id.slice(3);
      if (put[i] === null) return null;
      put[i] = null;
      return { ...s, put };
    }
    let to = put.indexOf(null);
    if (e.type === 'drop') to = slotPlan(s).box.findIndex(([x, y]) => Math.hypot(x - e.x, y - e.y) < 56);
    if (to < 0) return null;
    put[to] = +id.slice(1);
    return { ...s, put };
  },
  read(s) {
    const bad = slotsBad(s),
      w = bad === 'empty' || bad === 'zero' ? null : slotTokens(s).map((q) => q.join(''));
    return { solved: !bad, bad, value: w && s.best != null ? round(sideVal(w)) : null };
  },
});
