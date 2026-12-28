// boards/puzzle.js: Monster Puzzle boards made of squares: number grids, paths, pairs, fences and paint.
// Every board knows its own rules. read() says solved: true for any answer that keeps the rules, and names the first broken rule in `bad`.
import { kind, INK, WHITE, SUN, SOFT, GREEN, CYCLE, isInt, span, round, txt, rect, circle, line, path, shade } from './kit.js';
import { isThing, thing, tinted } from './things.js';

export const near = (a, b) => Math.abs(a - b) < 1e-6;
// "3/4", "1 1/2", 0.75 and 7 as plain numbers. Words and empty boxes are null.
export const worth = (t) => {
  if (typeof t === 'number') return t;
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(String(t ?? ''));
  if (m) return +(m[1] || 0) + m[2] / m[3];
  return t !== null && t !== '' && Number.isFinite(+t) ? +t : null;
};
const FIT = '#d9f7c4'; // a line that is finished and right
export const gridOk = (g, max = 10) =>
  Array.isArray(g) &&
  g.length > 0 &&
  g.length <= max &&
  g.every((r) => Array.isArray(r) && r.length === g[0].length && r.length > 0 && r.length <= 10);
const each = (g, f) => g.forEach((r, i) => r.forEach((v, j) => f(v, i, j)));
const beside = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
const has = (l, c) => l.some((q) => q[0] === c[0] && q[1] === c[1]);

// ---------- cells: a grid to fill with numbers ----------
const blankAt = (g) => {
  const l = [];
  each(g, (v, i, j) => v === null && l.push([i, j]));
  return l;
};
// The grid with his numbers in it. null where nothing is written yet.
function filled(s) {
  const b = blankAt(s.g),
    typed = s.hands === 'spin' || s.put ? s.put || [] : s.fill || [];
  return s.g.map((r, i) => r.map((v, j) => (v !== null ? v : worth(typed[b.findIndex((q) => q[0] === i && q[1] === j)] ?? null))));
}
const joinUp = (l, op) => (op === '×' ? l.reduce((a, b) => a * b, 1) : l.reduce((a, b) => a + b, 0));
// '6+' '3−' '12×' '2÷' or '3': what one cage wants. true when these numbers make it.
export function cageOk(t, vals) {
  const n = parseFloat(t),
    op = String(t).replace(/^[\d.]+/, ''),
    hi = Math.max(...vals),
    lo = Math.min(...vals);
  if (op === '−') return near(hi - lo, n);
  if (op === '÷') return near(hi / lo, n);
  return near(joinUp(vals, op), n);
}
const linesOf = (s, g) => {
  const n = g.length,
    out = g.map((r) => ({ l: r, sum: s.goal ?? s.sumR?.[g.indexOf(r)] }));
  g[0].forEach((_, j) => out.push({ l: g.map((r) => r[j]), sum: s.goal ?? s.sumC?.[j] }));
  if (s.diag) out.push({ l: g.map((r, i) => r[i]), sum: s.goal }, { l: g.map((r, i) => r[n - 1 - i]), sum: s.goal });
  return out;
};
const twice = (l) => new Set(l).size < l.length;
const RULES = {
  sums: (s, g) => (linesOf(s, g).every((q) => q.sum == null || near(joinUp(q.l, s.op), q.sum)) ? '' : 'line'),
  latin(s, g) {
    const n = g.length,
      [h, w] = s.box || [1, n];
    if (g.flat().some((v) => !isInt(v, 1, n))) return 'range';
    if (linesOf({}, g).some((q) => twice(q.l))) return 'repeat';
    if (s.box)
      for (let i = 0; i < n; i += h) for (let j = 0; j < n; j += w) if (twice(g.slice(i, i + h).flatMap((r) => r.slice(j, j + w)))) return 'room';
    return (s.cages || []).every((c) =>
      cageOk(
        c.t,
        c.c.map(([i, j]) => g[i][j]),
      ),
    )
      ? ''
      : 'cage';
  },
  // Every number has the next one right beside it, all the way from the smallest to the biggest.
  snake(s, g) {
    const at = [];
    each(g, (v, i, j) => v !== '#' && at.push([v, i, j]));
    at.sort((a, b) => a[0] - b[0]);
    if (at.some((q, i) => i && near(q[0], at[i - 1][0]))) return 'repeat';
    return at.every((q, i) => !i || (near(q[0] - at[i - 1][0], s.step || 1) && beside(q.slice(1), at[i - 1].slice(1)))) ? '' : 'snake';
  },
  // A torn piece of a number chart: one right is one step more, one down is a whole row more.
  scrap(s, g) {
    let first = null,
      ok = true;
    each(g, (v, i, j) => {
      if (v === '#') return;
      const base = v - (i * (s.w || 10) + j) * (s.step || 1);
      first ??= base;
      if (!near(base, first)) ok = false;
    });
    return ok ? '' : 'chart';
  },
};
const judge = (s) => {
  const g = filled(s);
  return g.flat().includes(null) ? 'empty' : RULES[s.rule](s, g);
};
const cageOf = (s, i, j) => (s.cages || []).findIndex((c) => has(c.c, [i, j]));
kind('cells', {
  about:
    'A grid of numbers with some missing. The rule says when it is right: sums, latin (no repeats, with cages or rooms), snake or scrap (a torn number chart).',
  fields: {
    g: 'rows of cells: a number, null for an empty one, "#" for a hole (needed)',
    rule: 'sums, latin, snake or scrap (needed)',
    goal: 'for sums: every line makes this',
    mute: 'true does not show the goal: he has to find it from a full line',
    diag: 'for sums: true when the two slanted lines count too',
    sumR: 'for sums: what every row makes, a list',
    sumC: 'for sums: what every column makes, a list',
    op: 'for sums: + (normal) or ×',
    cages: 'for latin: groups of cells with a target, like [{"c":[[0,0],[0,1]],"t":"5+"}]',
    box: 'for latin: rooms with no repeats, like [2,2]',
    step: 'for snake and scrap: how much the next one is more, normal 1',
    w: 'for scrap: how many in a row of the whole chart, normal 10',
    pics: 'things instead of the numbers 1, 2, 3: a list',
    put: 'for spin: what is in the empty cells',
  },
  hands: { fill: 'type into the empty cells', spin: 'tap an empty cell again and again to change its picture' },
  state: '{ solved, bad (which rule is broken: empty, line, repeat, room, range, cage, snake, chart) }',
  parts: 'cell, box, sum',
  ex: {
    k: 'cells',
    rule: 'sums',
    goal: 15,
    diag: true,
    g: [
      [2, 7, 6],
      [9, null, 1],
      [4, null, 8],
    ],
  },
  exs: [
    {
      k: 'cells',
      rule: 'latin',
      g: [
        [1, null, 3],
        [null, 3, null],
        [3, null, 2],
      ],
      cages: [
        {
          c: [
            [0, 0],
            [0, 1],
          ],
          t: '3+',
        },
        {
          c: [
            [0, 2],
            [1, 2],
          ],
          t: '4+',
        },
        {
          c: [
            [1, 0],
            [1, 1],
          ],
          t: '5+',
        },
        {
          c: [
            [2, 0],
            [2, 1],
            [2, 2],
          ],
          t: '6+',
        },
      ],
    },
    {
      k: 'cells',
      rule: 'snake',
      g: [
        [1, null, 3],
        [6, 5, null],
        [null, 8, 9],
      ],
    },
    {
      k: 'cells',
      rule: 'scrap',
      g: [
        [34, '#', '#'],
        [null, null, '#'],
        ['#', null, null],
      ],
    },
    {
      k: 'cells',
      rule: 'sums',
      sumR: [9, 12],
      sumC: [8, 13],
      g: [
        [null, 5],
        [null, 8],
      ],
    },
  ],
  exh: {
    k: 'cells',
    rule: 'latin',
    pics: ['cookie', 'apple', 'frog'],
    g: [
      [1, null, 3],
      [null, 3, null],
      [3, null, null],
    ],
    hands: 'spin',
  },
  check(s, bad) {
    if (!gridOk(s.g, 7)) return bad('g must be 1 to 7 rows, all as long');
    if (!s.g.flat().every((v) => v === null || v === '#' || typeof v === 'number')) bad('a cell is a number, null or "#"');
    if (!(s.rule in RULES)) bad(`rule must be ${Object.keys(RULES).join(', ')}`);
    if (s.pics != null && (!Array.isArray(s.pics) || !s.pics.every(isThing))) bad('pics must be things');
    if (s.hands === 'spin' && !s.pics) bad('spin needs pics');
    if (s.cages != null && (!Array.isArray(s.cages) || !s.cages.every((c) => Array.isArray(c.c) && c.t != null)))
      bad('cages look like [{"c":[[0,0],[0,1]],"t":"5+"}]');
  },
  blanks: (s) => blankAt(s.g).length,
  maxLen: (s) => (s.rule === 'latin' ? 1 : 6),
  norm: (s) => ({ fill: [], at: 0, ...s }),
  draw(s) {
    const R = s.g.length,
      C = s.g[0].length,
      side = s.sumR ? 92 : 0,
      under = s.sumC ? 58 : 0,
      top = s.goal != null && !s.mute && !s.hands ? 44 : 6,
      wide = Math.max(...s.g.flat().map((v) => String(v ?? '').length)) > 3 ? 1.45 : 1,
      u = Math.min(s.pics ? 92 : 80, (344 - under) / R, (600 - side) / C / wide),
      w = u * wide,
      x0 = (640 - w * C - side) / 2,
      y0 = top + 4,
      g = filled(s),
      open = blankAt(s.g),
      nodes = [],
      X = (j) => x0 + (j + 0.5) * w,
      Y = (i) => y0 + (i + 0.5) * u;
    if (top > 6) nodes.push({ k: 'goal', x: 320, y: 20, svg: txt(0, 0, `Every line makes ${s.goal}`, { s: 28, c: '#1463b8' }) });
    if (s.rule === 'snake') nodes.push({ k: 'body', z: 2, svg: snakeBody(s, g, X, Y, u) });
    each(s.g, (v, i, j) => {
      if (v === '#') return;
      const b = v === null ? open.findIndex((q) => q[0] === i && q[1] === j) : -1,
        now = g[i][j],
        lit = b >= 0 && s.hands === 'fill' && s.at === b,
        cage = cageOf(s, i, j),
        back = lit ? '#fff6d6' : s.rule === 'latin' && !s.pics && s.cages ? shade(CYCLE[Math.max(0, cage) % 7], 0.78) : v === null ? WHITE : SOFT;
      nodes.push({
        k: `c${i}_${j}`,
        p: b >= 0 ? 'box' : 'cell',
        x: X(j),
        y: Y(i),
        z: 1,
        from: { o: 0 },
        on: b >= 0 && s.hands ? 'tap' : null,
        id: s.hands === 'spin' ? `spin:${b}` : `blank:${b}`,
        hit: [w / 2, u / 2],
        svg: rect(-w / 2 + 1, -u / 2 + 1, w - 2, u - 2, s.rule === 'snake' ? 16 : 6, back, {
          st: lit ? 4.5 : 2,
          sc: lit ? '#d98a00' : b >= 0 && !s.pics ? '#8fa0c4' : INK,
          dash: b >= 0 && now === null && !lit ? '8 6' : '',
        }),
      });
      nodes.push({
        k: `v${i}_${j}`,
        p: 'cell',
        x: X(j),
        y: Y(i) + (s.cages ? u * 0.08 : 0),
        z: 3,
        svg: face(s, s.fill?.[b] && now !== null && !s.pics ? s.fill[b] : now, u, w, b >= 0, lit),
      });
    });
    if (s.cages) nodes.push({ k: 'cages', z: 4, svg: s.cages.map((c) => cageArt(c, X, Y, w, u)).join('') });
    if (s.box) nodes.push({ k: 'rooms', z: 4, svg: roomArt(s, x0, y0, w, u) });
    if (s.sumR) s.sumR.forEach((t, i) => t != null && nodes.push(sumBadge(`r${i}`, x0 + w * C + 50, Y(i), t, g[i], s.op)));
    if (s.sumC)
      s.sumC.forEach(
        (t, j) =>
          t != null &&
          nodes.push(
            sumBadge(
              `k${j}`,
              X(j),
              y0 + u * R + 32,
              t,
              g.map((r) => r[j]),
              s.op,
            ),
          ),
      );
    return { w: 640, h: y0 + u * R + under + 8, nodes, alt: `a number grid with ${open.length} empty boxes` };
  },
  act(s, e) {
    if (s.hands !== 'spin' || e.type !== 'tap') return null;
    const i = +String(e.id).slice(5),
      put = span(blankAt(s.g).length, (q) => s.put?.[q] ?? null);
    put[i] = (put[i] || 0) >= s.pics.length ? null : (put[i] || 0) + 1;
    e.sfx = 'pop';
    return { ...s, put };
  },
  read(s) {
    const bad = judge(s);
    return { solved: !bad, bad };
  },
});
const face = (s, v, u, w, his, lit) => {
  if (v === null) return lit ? `<rect class="caret" x="-2" y="${-u * 0.26}" width="4" height="${u * 0.52}" rx="2" fill="#d98a00"/>` : '';
  if (s.pics) return thing(s.pics[v - 1], u * 0.74);
  return txt(0, 0, v, { s: u * 0.56, max: w - 10, c: his ? '#1463b8' : INK });
};
const sumBadge = (k, x, y, t, l, op) => {
  const ok = !l.includes(null) && near(joinUp(l, op), t);
  return {
    k,
    p: 'sum',
    x,
    y,
    z: 2,
    svg:
      line(-44, 0, -30, 0, { w: 4, c: '#8fa0c4' }).repeat(k[0] === 'r' ? 1 : 0) +
      rect(-29, -22, 62, 44, 15, ok ? FIT : '#ffe9b0', { st: 3 }) +
      txt(2, 0, t, { s: 27, max: 52 }),
  };
};
// A thick line around the cage and its little target in the corner.
function cageArt(c, X, Y, w, u) {
  const e = 3,
    d = c.c.map(([i, j]) => {
      const x = X(j) - w / 2 + e,
        y = Y(i) - u / 2 + e,
        W = w - 2 * e,
        H = u - 2 * e,
        side = (a, b) => !has(c.c, [i + a, j + b]);
      const l = side(0, -1) ? 0 : -2 * e,
        r = side(0, 1) ? 0 : 2 * e,
        t = side(-1, 0) ? 0 : -2 * e,
        b = side(1, 0) ? 0 : 2 * e;
      return (
        (side(-1, 0) ? `M${x + l} ${y}H${x + W + r}` : '') +
        (side(1, 0) ? `M${x + l} ${y + H}H${x + W + r}` : '') +
        (side(0, -1) ? `M${x} ${y + t}V${y + H + b}` : '') +
        (side(0, 1) ? `M${x + W} ${y + t}V${y + H + b}` : '')
      );
    });
  const [i, j] = c.c.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
  return path(d.join(''), 'none', { st: 4 }) + txt(X(j) - w / 2 + 9, Y(i) - u / 2 + 17, c.t, { s: 20, a: 'start' });
}
function roomArt(s, x0, y0, w, u) {
  const n = s.g.length,
    [h, b] = s.box;
  return path(
    span(n / h + 1, (i) => `M${x0} ${y0 + i * h * u}h${n * w}`).join('') + span(n / b + 1, (j) => `M${x0 + j * b * w} ${y0}v${n * u}`).join(''),
    'none',
    { st: 5 },
  );
}
// The snake shows between two numbers that already follow each other.
function snakeBody(s, g, X, Y, u) {
  let d = '';
  each(
    g,
    (v, i, j) =>
      v !== null &&
      v !== '#' &&
      [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ].forEach(([a, b]) => {
        const q = g[i + a]?.[j + b];
        if (typeof q === 'number' && near(q - v, s.step || 1)) d += `M${X(j)} ${Y(i)}L${X(j + b)} ${Y(i + a)}`;
      }),
  );
  return d ? `<path d="${d}" stroke="${shade('#66d255', 0.35)}" stroke-width="${u * 0.62}" stroke-linecap="round" fill="none"/>` : '';
}

// ---------- walk: a monster walks from square to square ----------
const RULE = {
  sum: (s, l) => (near(joinUp([...(s.start != null ? [s.start] : []), ...l.map(worth)], s.op), s.goal) ? '' : 'sum'),
  only: (s, l, p) => (p.every((c) => has(s.good, c)) ? '' : 'step'),
  grow: (s, l) => (l.every((v, i) => !i || worth(v) > worth(l[i - 1]) + 1e-9) ? '' : 'step'),
  hops: (s, l) => (l.length - 1 === s.hops ? '' : 'hops'),
};
const walked = (s) => (s.path?.length ? s.path : [s.from]);
function walkBad(s) {
  const p = walked(s),
    end = p.at(-1);
  if (end[0] !== s.to[0] || end[1] !== s.to[1]) return 'end';
  return RULE[s.rule](
    s,
    p.map(([i, j]) => s.g[i][j]),
    p,
  );
}
// One step further, or back over his own footprints. Sleeping monsters and his own path are in the way.
function stepTo(s, c, first) {
  const p = walked(s),
    i = p.findIndex((q) => q[0] === c[0] && q[1] === c[1]),
    end = p.at(-1);
  if (i >= 0) return i < p.length - 1 && (first || i === p.length - 2) ? p.slice(0, i + 1) : null;
  if (!beside(end, c) || has(s.sleep || [], c)) return null;
  return [...p, c];
}
const walkSize = (s) => {
  const R = s.g.length,
    C = s.g[0].length,
    u = Math.min(84, 380 / R, 600 / C);
  return { R, C, u, x0: (640 - u * C) / 2, y0: 22 };
};
kind('walk', {
  about:
    'Stepping stones. A monster walks from the start to the flag. The rule can be a sum to reach, only some stones, always bigger, or a number of steps.',
  fields: {
    g: 'rows of stones: numbers, or fractions as text (needed)',
    from: 'where he starts, [row, column] from 0 (needed)',
    to: 'where he must end (needed)',
    rule: 'sum, only, grow or hops (needed)',
    goal: 'for sum: what all the stones on the path make',
    op: 'for sum: + (normal) or ×',
    start: 'for sum: how much he has before the first stone',
    good: 'for only: the stones he may step on, a list of [row, column]',
    hops: 'for hops: how many steps it must take',
    sleep: 'stones with a sleeping monster, nobody can step there',
    path: 'where he has walked',
    look: 'stones (normal) or chart',
  },
  hands: { walk: 'draw the way with a finger, or tap the next stone. Tap an old one to go back' },
  state: '{ path, steps, solved, bad (end, sum, step or hops) }',
  parts: 'stone, feet, flag',
  ex: {
    k: 'walk',
    rule: 'sum',
    goal: 14,
    g: [
      [1, 4, 2],
      [3, 2, 5],
      [6, 1, 3],
    ],
    from: [0, 0],
    to: [2, 2],
    path: [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  exs: [
    {
      k: 'walk',
      rule: 'only',
      g: [
        [2, 5, 9],
        [4, 6, 7],
        [3, 8, 10],
      ],
      good: [
        [0, 0],
        [1, 0],
        [1, 1],
        [2, 1],
        [2, 2],
      ],
      from: [0, 0],
      to: [2, 2],
    },
    {
      k: 'walk',
      rule: 'grow',
      g: [
        ['1/8', '1/4'],
        ['1/2', '3/8'],
      ],
      from: [0, 0],
      to: [1, 0],
    },
  ],
  exh: {
    k: 'walk',
    rule: 'hops',
    hops: 4,
    g: [
      [11, 12, 13],
      [21, 22, 23],
      [31, 32, 33],
    ],
    sleep: [[1, 1]],
    from: [0, 0],
    to: [2, 2],
    look: 'chart',
    hands: 'walk',
  },
  check(s, bad) {
    if (!gridOk(s.g)) return bad('g must be up to 10 rows, all as long');
    const ok = (c) => Array.isArray(c) && s.g[c[0]]?.[c[1]] !== undefined;
    if (!ok(s.from) || !ok(s.to)) bad('from and to must be [row, column] on the grid');
    if (!(s.rule in RULE)) bad(`rule must be ${Object.keys(RULE).join(', ')}`);
    if (s.rule === 'only' && !Array.isArray(s.good)) bad('only needs good');
    for (const f of ['good', 'sleep', 'path'])
      if (s[f] != null && !(Array.isArray(s[f]) && s[f].every(ok))) bad(`${f} must be a list of [row, column]`);
  },
  bg: () => 'slide',
  draw(s) {
    const { R, C, u, x0, y0 } = walkSize(s),
      p = walked(s),
      X = (j) => x0 + (j + 0.5) * u,
      Y = (i) => y0 + (i + 0.5) * u,
      nodes = [],
      chart = s.look === 'chart',
      r = chart ? 5 : u * 0.3;
    each(s.g, (v, i, j) => {
      const on = has(p, [i, j]),
        zz = has(s.sleep || [], [i, j]),
        end = i === s.to[0] && j === s.to[1],
        big = u - (chart ? 2 : 9);
      nodes.push({
        k: `s${i}_${j}`,
        p: 'stone',
        x: X(j),
        y: Y(i),
        z: 1,
        from: { o: 0 },
        on: s.hands ? 'slide' : null,
        hit: [u / 2, u / 2],
        svg: rect(-big / 2, -big / 2, big, big, r, on ? SUN : end ? FIT : zz ? '#dfe4ee' : chart ? WHITE : '#e8eefb', {
          st: end ? 4.5 : 2.5,
          sc: end ? GREEN : INK,
        }),
      });
      nodes.push({
        k: `n${i}_${j}`,
        x: X(j),
        y: Y(i),
        z: 3,
        svg: zz ? sleeper(u) : txt(0, 0, v, { s: u * (/\//.test(v) ? 0.44 : 0.42), max: u - 14 }),
      });
    });
    if (p.length > 1)
      nodes.push({
        k: 'feet',
        p: 'feet',
        z: 2,
        svg: path('M' + p.map(([i, j]) => `${round(X(j), 10)} ${round(Y(i), 10)}`).join('L'), 'none', { st: u * 0.2, sc: '#ff9f3a' }),
      });
    const [i, j] = p.at(-1),
      [a, b] = s.to;
    nodes.push({ k: 'who', p: 'feet', x: X(j) - u * 0.36, y: Y(i) - u * 0.34, z: 5, svg: thing('monster', u * 0.4) });
    if (i !== a || j !== b) nodes.push({ k: 'flag', p: 'flag', x: X(b) + u * 0.4, y: Y(a) - u * 0.4, z: 4, svg: flag(u * 0.36) });
    return { w: 640, h: y0 * 2 + u * R, nodes, alt: `stepping stones, ${R} rows of ${C}` };
  },
  act(s, e) {
    if (s.hands !== 'walk' || !['slide', 'tap'].includes(e.type)) return null;
    const { R, C, u, x0, y0 } = walkSize(s),
      c = [Math.floor((e.y - y0) / u), Math.floor((e.x - x0) / u)];
    if (c[0] < 0 || c[1] < 0 || c[0] >= R || c[1] >= C) return null;
    const p = stepTo(s, c, e.first || e.type === 'tap');
    if (!p) return null;
    e.sfx = p.length > walked(s).length ? 'pop' : 'click';
    return { ...s, path: p };
  },
  read(s) {
    const bad = walkBad(s),
      p = walked(s);
    return { path: p, steps: p.length - 1, solved: !bad, bad };
  },
});
const flag = (s) =>
  `<g transform="scale(${s / 24})">${line(-7, -12, -7, 14, { w: 3.5 }) + path('M-7 -12h17l-5 6 5 6h-17z', '#ff5a5f', { st: 2.5 })}</g>`;
const sleeper = (u) => `<g opacity=".75">${tinted('monster', u * 0.62, '#a8b2c6')}</g>` + txt(u * 0.3, -u * 0.3, 'z', { s: u * 0.26 });

// ---------- pairs: every number holds hands with one neighbour ----------
const pairAt = (s) => {
  const R = s.g.length,
    C = s.g[0].length,
    u = Math.min(86, 372 / R, 600 / C);
  return { R, C, u, x0: (640 - u * C) / 2, y0: 12 };
};
const inPair = (l, c) => l.findIndex((q) => has(q, c));
kind('pairs', {
  about: 'Numbers in a grid. Join neighbours two by two, so that every pair makes the same number and nobody is left alone.',
  fields: {
    g: 'rows of numbers, or fractions as text (needed)',
    goal: 'what every pair makes (needed)',
    op: '+ (normal) or ×',
    put: 'pairs already joined, like [[[0,0],[0,1]]]',
    pick: 'the number he touched first',
  },
  hands: { join: 'draw from one number to its neighbour, or tap both. Tap a pair to let go' },
  state: '{ n (pairs), solved, bad (left or sum) }',
  parts: 'cell, pair',
  ex: {
    k: 'pairs',
    goal: 10,
    g: [
      [7, 3, 4],
      [8, 2, 6],
    ],
    put: [
      [
        [0, 0],
        [0, 1],
      ],
    ],
  },
  exh: {
    k: 'pairs',
    goal: 10,
    g: [
      [7, 3, 4],
      [8, 2, 6],
    ],
    hands: 'join',
  },
  check(s, bad) {
    if (!gridOk(s.g, 6)) return bad('g must be up to 6 rows, all as long');
    if (worth(s.goal) === null) bad('goal must be a number');
    if (s.put != null && !(Array.isArray(s.put) && s.put.every((q) => Array.isArray(q) && q.length === 2))) bad('put is a list of pairs');
  },
  bg: () => 'slide',
  norm: (s) => ({ put: [], pick: null, ...s }),
  draw(s) {
    const { R, C, u, x0, y0 } = pairAt(s),
      X = (j) => x0 + (j + 0.5) * u,
      Y = (i) => y0 + (i + 0.5) * u,
      nodes = [];
    s.put.forEach(([a, b]) => {
      const w = Math.abs(a[1] - b[1]) * u + u * 0.84,
        h = Math.abs(a[0] - b[0]) * u + u * 0.84;
      nodes.push({
        k: `p${a.join('_')}`,
        p: 'pair',
        x: (X(a[1]) + X(b[1])) / 2,
        y: (Y(a[0]) + Y(b[0])) / 2,
        z: 1,
        svg: rect(-w / 2, -h / 2, w, h, u * 0.4, shade(CYCLE[(a[0] * 3 + a[1] * 5) % 7], 0.45), { st: 4 }),
      });
    });
    each(s.g, (v, i, j) => {
      const mate = inPair(s.put, [i, j]) >= 0,
        held = s.pick && s.pick[0] === i && s.pick[1] === j;
      nodes.push({
        k: `c${i}_${j}`,
        p: 'cell',
        x: X(j),
        y: Y(i),
        z: 2,
        on: s.hands ? 'slide' : null,
        hit: [u / 2, u / 2],
        svg:
          (mate ? '' : circle(0, 0, u * 0.37, held ? SUN : '#fff', { st: held ? 5 : 3, sc: held ? '#d98a00' : '#8fa0c4' })) +
          txt(0, 0, v, { s: u * (/\//.test(v) ? 0.44 : 0.4), max: u * 0.66 }),
      });
    });
    return { w: 640, h: y0 * 2 + u * R, nodes, alt: `numbers to pair up, ${R} rows of ${C}` };
  },
  act(s, e) {
    if (s.hands !== 'join') return null;
    if (e.type === 'end') return null;
    const { R, C, u, x0, y0 } = pairAt(s),
      c = [Math.floor((e.y - y0) / u), Math.floor((e.x - x0) / u)],
      first = e.first || e.type === 'tap';
    if (c[0] < 0 || c[1] < 0 || c[0] >= R || c[1] >= C) return null;
    const old = inPair(s.put, c);
    if (old >= 0) return first ? { ...s, put: s.put.filter((_, i) => i !== old), pick: null } : null;
    if (s.pick && beside(s.pick, c)) {
      e.sfx = 'pop';
      return { ...s, put: [...s.put, [s.pick, c].sort((a, b) => a[0] - b[0] || a[1] - b[1])], pick: null };
    }
    if (!first) return null;
    return { ...s, pick: s.pick && s.pick[0] === c[0] && s.pick[1] === c[1] ? null : c };
  },
  read(s) {
    const left = s.put.length * 2 < s.g.flat().length,
      sums = s.put.every((q) =>
        near(
          joinUp(
            q.map(([i, j]) => worth(s.g[i][j])),
            s.op,
          ),
          worth(s.goal),
        ),
      ),
      bad = !sums ? 'sum' : left ? 'left' : '';
    return { n: s.put.length, solved: !bad, bad };
  },
});

// ---------- fence: cut a field into rectangles, one number in each ----------
const fieldAt = (s) => {
  const u = Math.min(80, 392 / s.r, 620 / s.c);
  return { u, x0: (640 - u * s.c) / 2, y0: 12 };
};
const inside = ([a, b, h, w], [i, j]) => i >= a && j >= b && i < a + h && j < b + w;
const overlap = (p, q) => p[0] < q[0] + q[2] && q[0] < p[0] + p[2] && p[1] < q[1] + q[3] && q[1] < p[1] + p[3];
const corner = ([a, b, c, d]) => [Math.min(a, c), Math.min(b, d), Math.abs(a - c) + 1, Math.abs(b - d) + 1];
kind('fence', {
  about: 'A field with numbers. Draw fences so that every rectangle has just one number, and that number says how many squares are inside.',
  fields: {
    r: 'rows of squares, 2 to 7 (needed)',
    c: 'columns of squares, 2 to 8 (needed)',
    nums: 'the numbers, a list of [row, column, number] (needed)',
    boxes: 'fences already there, a list of [row, column, tall, wide]',
    drag: 'the fence he is drawing now',
  },
  hands: { draw: 'drag from one corner of a fence to the other. Tap a fence to take it away' },
  state: '{ n (fences), solved, bad (left, count or size) }',
  parts: 'fence, num',
  ex: {
    k: 'fence',
    r: 3,
    c: 4,
    nums: [
      [0, 0, 4],
      [2, 1, 6],
      [1, 3, 2],
    ],
    boxes: [[0, 0, 1, 4]],
  },
  exh: {
    k: 'fence',
    r: 3,
    c: 4,
    nums: [
      [0, 0, 4],
      [2, 1, 6],
      [1, 3, 2],
    ],
    hands: 'draw',
  },
  check(s, bad) {
    if (!isInt(s.r, 2, 7) || !isInt(s.c, 2, 8)) bad('r must be 2 to 7 and c 2 to 8');
    if (!Array.isArray(s.nums) || !s.nums.every((q) => isInt(q[0], 0, s.r - 1) && isInt(q[1], 0, s.c - 1) && isInt(q[2], 1, 56)))
      bad('nums is a list of [row, column, number]');
  },
  bg: () => 'slide',
  norm: (s) => ({ boxes: [], ...s }),
  draw(s) {
    const { u, x0, y0 } = fieldAt(s),
      nodes = [];
    nodes.push({
      k: 'field',
      z: 0,
      from: { o: 0 },
      svg:
        rect(x0, y0, u * s.c, u * s.r, 6, '#e6f6d8', { st: 4 }) +
        path(
          span(s.c - 1, (i) => `M${x0 + (i + 1) * u} ${y0}v${u * s.r}`).join('') +
            span(s.r - 1, (i) => `M${x0} ${y0 + (i + 1) * u}h${u * s.c}`).join(''),
          'none',
          { st: 2, sc: '#9fb98c', dash: '5 5' },
        ),
    });
    const show = ([a, b, h, w], k, c, dash) =>
      nodes.push({
        k,
        p: 'fence',
        x: x0 + b * u,
        y: y0 + a * u,
        z: 1,
        from: { o: 0 },
        svg: rect(4, 4, w * u - 8, h * u - 8, 12, c, { st: 5.5, sc: '#8a5a2a', dash }),
      });
    s.boxes.forEach((q) => show(q, 'f' + q.join('_'), shade(CYCLE[(q[0] * 2 + q[1] * 3 + q[2]) % 7], 0.6)));
    if (s.drag) show(corner(s.drag), 'drag', '#fff6d6', '10 7');
    s.nums.forEach(([i, j, n]) =>
      nodes.push({
        k: `n${i}_${j}`,
        p: 'num',
        x: x0 + (j + 0.5) * u,
        y: y0 + (i + 0.5) * u,
        z: 3,
        svg: circle(0, 0, u * 0.32, WHITE, { st: 3 }) + txt(0, 0, n, { s: u * 0.4, max: u * 0.5 }),
      }),
    );
    return { w: 640, h: y0 * 2 + u * s.r, nodes, alt: `a field of ${s.r} rows of ${s.c} squares with ${s.nums.length} numbers` };
  },
  act(s, e) {
    if (s.hands !== 'draw') return null;
    const { u, x0, y0 } = fieldAt(s),
      c = [Math.floor((e.y - y0) / u), Math.floor((e.x - x0) / u)],
      q = { ...s };
    c[0] = Math.max(0, Math.min(s.r - 1, c[0]));
    c[1] = Math.max(0, Math.min(s.c - 1, c[1]));
    if (e.type === 'end' || e.type === 'tap') {
      const d = corner(s.drag || [...c, ...c]);
      delete q.drag;
      const old = s.boxes.findIndex((b) => inside(b, c));
      if (d[2] * d[3] === 1 && old >= 0) return { ...q, boxes: s.boxes.filter((_, i) => i !== old) }; // a tap opens a fence
      return { ...q, boxes: [...s.boxes.filter((b) => !overlap(b, d)), d] };
    }
    if (e.first) return { ...s, drag: [...c, ...c] };
    if (!s.drag || (s.drag[2] === c[0] && s.drag[3] === c[1])) return null;
    return { ...s, drag: [s.drag[0], s.drag[1], ...c] };
  },
  read(s) {
    const own = s.boxes.map((b) => s.nums.filter((n) => inside(b, n))),
      all = s.boxes.reduce((a, b) => a + b[2] * b[3], 0);
    const bad = own.some((l) => l.length !== 1)
      ? 'count'
      : own.some((l, i) => l[0][2] !== s.boxes[i][2] * s.boxes[i][3])
        ? 'size'
        : all < s.r * s.c
          ? 'left'
          : '';
    return { n: s.boxes.length, solved: !bad, bad };
  },
});

// ---------- paint: colour squares ----------
const paintAt = (s) => {
  const u = Math.min(74, 392 / s.h, 620 / s.w);
  return { u, x0: (640 - u * s.w) / 2, y0: 12 };
};
const SIDES4 = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];
export const fenceLen = (l) => l.reduce((n, [i, j]) => n + SIDES4.filter(([a, b]) => !has(l, [i + a, j + b])).length, 0);
export function onePiece(l) {
  if (!l.length) return false;
  const seen = [l[0]];
  for (let k = 0; k < seen.length; k++)
    for (const [a, b] of SIDES4) {
      const c = [seen[k][0] + a, seen[k][1] + b];
      if (has(l, c) && !has(seen, c)) seen.push(c);
    }
  return seen.length === l.length;
}
// The same shape, however it is turned or flipped, always gets the same name.
export function shapeName(l) {
  const turns = span(8, (k) => {
    const q = l.map(([i, j]) => {
        for (let t = 0; t < k % 4; t++) [i, j] = [j, -i];
        return k > 3 ? [i, -j] : [i, j];
      }),
      a = Math.min(...q.map((c) => c[0])),
      b = Math.min(...q.map((c) => c[1]));
    return q
      .map(([i, j]) => `${i - a},${j - b}`)
      .sort()
      .join(' ');
  });
  return turns.sort()[0];
}
const landOf = (s) => s.land || span(s.h * s.w, (i) => [Math.floor(i / s.w), i % s.w]);
function paintBad(s) {
  const l = s.on,
    rest = landOf(s).filter((c) => !has(l, c));
  if (!l.length) return 'empty';
  if (s.want.twins)
    return !onePiece(l) || !onePiece(rest) ? 'pieces' : l.length !== rest.length ? 'size' : shapeName(l) !== shapeName(rest) ? 'shape' : '';
  if (l.length !== s.want.area) return 'area';
  if (!onePiece(l)) return 'pieces';
  return fenceLen(l) === s.want.per ? '' : 'per';
}
kind('paint', {
  about: 'Squares to paint. Paint a pen with so many squares inside and so much fence around, or cut a land into two pieces that match.',
  fields: {
    w: 'squares across, 2 to 9 (needed)',
    h: 'squares down, 2 to 7 (needed)',
    land: 'only these squares are there, a list of [row, column]. Leave it out for all',
    want: '{"area":6,"per":10} for a pen, or {"twins":true} for two matching pieces (needed)',
    on: 'the painted squares',
    how: 'used by the board while a finger is down',
  },
  hands: { paint: 'tap or drag over squares to paint them, touch them again to clean them' },
  state: '{ n, per (fence around), solved, bad (empty, area, per, pieces, size or shape) }',
  parts: 'land, paint',
  ex: {
    k: 'paint',
    w: 6,
    h: 4,
    want: { area: 5, per: 10 },
    on: [
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 1],
      [2, 2],
    ],
  },
  exh: {
    k: 'paint',
    w: 4,
    h: 3,
    land: [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
    ],
    want: { twins: true },
    hands: 'paint',
  },
  check(s, bad) {
    if (!isInt(s.w, 2, 9) || !isInt(s.h, 2, 7)) bad('w must be 2 to 9 and h 2 to 7');
    if (!s.want || !(s.want.twins || (isInt(s.want.area, 1, 40) && isInt(s.want.per, 4, 60)))) bad('want is {"area":6,"per":10} or {"twins":true}');
    if (s.on != null && !Array.isArray(s.on)) bad('on must be a list');
  },
  bg: () => 'slide',
  norm: (s) => ({ on: [], ...s }),
  draw(s) {
    const { u, x0, y0 } = paintAt(s),
      nodes = landOf(s).map(([i, j]) => {
        const on = has(s.on, [i, j]);
        return {
          k: `c${i}_${j}`,
          p: on ? 'paint' : 'land',
          x: x0 + (j + 0.5) * u,
          y: y0 + (i + 0.5) * u,
          z: 1,
          on: s.hands ? 'slide' : null,
          hit: [u / 2, u / 2],
          svg: rect(-u / 2, -u / 2, u, u, 0, on ? '#ffb347' : s.want.twins ? '#bfe3ff' : WHITE, { st: 2, sc: on || s.want.twins ? INK : '#b8c4da' }),
        };
      });
    nodes.push({ k: 'edge', z: 3, svg: edgeArt(s.on, x0, y0, u, 6) + (s.want.twins ? edgeArt(landOf(s), x0, y0, u, 6) : '') });
    return { w: 640, h: y0 * 2 + u * s.h, nodes, alt: 'squares to paint' };
  },
  act(s, e) {
    if (s.hands !== 'paint') return null;
    const { u, x0, y0 } = paintAt(s),
      c = [Math.floor((e.y - y0) / u), Math.floor((e.x - x0) / u)],
      q = { ...s };
    if (e.type === 'end') {
      delete q.how;
      return q;
    }
    if (!has(landOf(s), c)) return null;
    const on = has(s.on, c),
      first = e.first || e.type === 'tap',
      how = first ? (on ? 'off' : 'on') : s.how;
    if ((how === 'on') === on) return null;
    e.sfx = 'pop';
    return { ...s, how: e.type === 'tap' ? undefined : how, on: on ? s.on.filter((p) => p[0] !== c[0] || p[1] !== c[1]) : [...s.on, c] };
  },
  read(s) {
    const bad = paintBad(s);
    return { n: s.on.length, per: fenceLen(s.on), solved: !bad, bad };
  },
});
const edgeArt = (l, x0, y0, u, st) =>
  path(
    l
      .map(([i, j]) => {
        const x = x0 + j * u,
          y = y0 + i * u,
          no = (a, b) => !has(l, [i + a, j + b]);
        return (
          (no(-1, 0) ? `M${x} ${y}h${u}` : '') +
          (no(1, 0) ? `M${x} ${y + u}h${u}` : '') +
          (no(0, -1) ? `M${x} ${y}v${u}` : '') +
          (no(0, 1) ? `M${x + u} ${y}v${u}` : '')
        );
      })
      .join('') || 'M0 0',
    'none',
    { st },
  );
