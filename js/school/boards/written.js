// written.js: number sentences, sums written in columns, long division, tables and word cards.
import {
  kind,
  INK,
  WHITE,
  SUN,
  SOFT,
  RED,
  GREEN,
  CYCLE,
  isInt,
  isNum,
  span,
  txt,
  textW,
  plainW,
  words,
  rect,
  line,
  path,
  blank,
  knob,
  commas,
} from './kit.js';
import { isThing, thing, thingNames } from './things.js';

// ---------- eq: number sentences with empty boxes ----------
const isBox = (t) => t === '□' || t === '_';
// Every place a box can be: a whole word, or the top or bottom of a fraction.
const eqTokens = (l) => words(l).flatMap((w) => (w.f ? [{ f: w.f, end: w.end }] : /^□[.,]$/.test(w.t) ? [{ t: '□' }, { t: w.t[1] }] : [{ t: w.t }]));
const boxes = (s) => s.lines.reduce((a, l) => a + eqTokens(l).reduce((b, w) => b + (w.f ? w.f.filter(isBox).length : isBox(w.t) ? 1 : 0), 0), 0);
kind('eq', {
  about: 'Number sentences. □ is an empty box. Fractions like 3/4 are drawn stacked, and a box can be the top or the bottom: □/8.',
  fields: {
    t: 'one line, words split by spaces, like "8 + □ = 13"',
    lines: 'or 2 to 5 lines, a list',
    tiles: 'tiles to drag into the boxes, like ["<",">","="]',
    hi: 'words to colour, counted from 0 on the first line, a list',
    wide: 'true for wider boxes (big answers)',
  },
  hands: { fill: 'type into the boxes', tiles: 'drag or tap tiles into the boxes' },
  state: '{ fill: [what is in every box, null when empty] }',
  parts: 'word, box, tile',
  ex: { k: 'eq', t: '8 + □ = 13' },
  exs: [
    { k: 'eq', lines: ['38 + 27', '30 + 20 = 50', '8 + 7 = 15', '50 + 15 = 65'] },
    { k: 'eq', t: '1/2 = □/8', hands: 'fill' },
  ],
  exh: { k: 'eq', t: '46 □ 64', tiles: ['<', '>', '='], hands: 'tiles' },
  check(s, bad) {
    const l = s.lines || (s.t != null ? [s.t] : null);
    if (!Array.isArray(l) || !l.length || l.length > 5 || !l.every((t) => typeof t === 'string' && t.length <= 60))
      return bad('t must be a text, or lines a list of 1 to 5 texts, 60 letters at most');
    if (s.tiles != null && (!Array.isArray(s.tiles) || s.tiles.length > 8 || !s.tiles.every((t) => typeof t === 'string' && t.length <= 12)))
      bad('tiles must be up to 8 short texts, 12 letters at most');
    if (s.hands === 'tiles' && !s.tiles) bad('tiles are missing');
    if (s.hi != null && !Array.isArray(s.hi)) bad('hi must be a list');
    if (s.hands && !boxes({ lines: l })) bad('there is no □ to fill');
  },
  norm: (s) => ({ fill: [], at: 0, hi: [], ...s, lines: s.lines || [s.t] }),
  blanks: boxes,
  draw(s) {
    const n = s.lines.length,
      tiles = s.hands === 'tiles',
      long = tiles ? Math.max(...s.tiles.map((t) => textW(t, 1))) : 0, // boxes for words are as wide as the longest word
      bw = (k) => (s.wide ? k * 2.7 : k * (tiles ? Math.max(1.25, long * 0.8) : 1.55)),
      nodes = [];
    let y = 14,
      b = 0;
    const size = (toks, k) =>
      toks.reduce(
        (a, w) =>
          a + (w.f ? (w.f.some(isBox) ? k * 1.35 : textW(w.f.join('/'), k)) + plainW(w.end || '', k) : isBox(w.t) ? bw(k) : textW(w.t, k)) + k * 0.26,
        -k * 0.26,
      );
    s.lines.forEach((l, li) => {
      const toks = eqTokens(l),
        frac = toks.some((w) => w.f),
        k0 = n === 1 ? 74 : n === 2 ? 60 : 46,
        k = Math.min(k0, (k0 * 612) / size(toks, k0)),
        lh = k * (frac ? 2 : 1.4) + 6;
      let x = 320 - size(toks, k) / 2;
      const cy = y + lh / 2;
      toks.forEach((w, wi) => {
        const key = `w${li}_${wi}`,
          c = li === 0 && s.hi.includes(wi) ? '#d0303f' : INK,
          bx = (cx, by, ww, hh) => {
            const i = b++,
              v = s.fill[i];
            nodes.push({
              k: 'b' + i,
              p: 'box',
              x: cx,
              y: by,
              z: 2,
              on: s.hands ? 'tap' : null,
              id: (tiles ? 'box:' : 'blank:') + i,
              hit: [ww / 2, hh / 2],
              svg: s.hands
                ? blank(
                    v,
                    ww,
                    hh,
                    (!tiles && s.at === i) ||
                      (tiles && v == null && !s.fill.slice(0, i).includes(null) && s.fill.filter((q) => q != null).length === i),
                    { s: hh * 0.78 },
                  )
                : blank(null, ww, hh, false, { hint: true }),
            });
          };
        if (w.f) {
          const box = w.f.some(isBox),
            ww = box ? k * 1.35 : textW(w.f.join('/'), k),
            cx = x + ww / 2;
          if (box) {
            w.f.forEach((v, q) => {
              const yy = cy + (q ? 1 : -1) * k * 0.52;
              if (isBox(v)) bx(cx, yy, k * 1.2, k * 0.86);
              else nodes.push({ k: key + 'f' + q, x: cx, y: yy, z: 1, svg: txt(0, 0, v, { s: k * 0.8, c }) });
            });
            nodes.push({ k: key + 'l', x: cx, y: cy, z: 1, svg: line(-ww / 2 + 2, 0, ww / 2 - 2, 0, { w: 5, c }) });
          } else nodes.push({ k: key, p: 'word', x: cx, y: cy, z: 1, delay: li * 120, svg: txt(0, 0, w.f.join('/'), { s: k, c }) });
          if (w.end) nodes.push({ k: key + 'e', x: x + ww + plainW(w.end, k) / 2, y: cy, svg: txt(0, 0, w.end, { s: k }) });
          x += ww + plainW(w.end || '', k);
        } else if (isBox(w.t)) {
          const ww = bw(k);
          bx(x + ww / 2, cy, ww, k * 1.16);
          x += ww;
        } else {
          const ww = textW(w.t, k);
          nodes.push({ k: key, p: 'word', x: x + ww / 2, y: cy, z: 1, delay: li * 120, svg: txt(0, 0, w.t, { s: k, c }) });
          x += ww;
        }
        x += k * 0.26;
      });
      y += lh;
    });
    y += 10;
    if (tiles) {
      const w = Math.min(long > 1.6 ? 190 : 96, 600 / s.tiles.length - 12);
      s.tiles.forEach((t, i) =>
        nodes.push({
          k: 't' + i,
          p: 'tile',
          x: 320 + (i - (s.tiles.length - 1) / 2) * (w + 14),
          y: y + 44,
          z: 3,
          on: 'carry',
          id: 't' + i,
          hit: [w / 2, 34],
          svg: knob(t, SUN, { w, h: 72, s: 44 }),
        }),
      );
      y += 92;
    }
    return { w: 640, h: Math.max(100, y), nodes, alt: s.lines.join('. ').replace(/□/g, 'blank') };
  },
  act(s, e) {
    if (s.hands !== 'tiles') return null;
    const n = boxes(s),
      fill = span(n, (i) => s.fill[i] ?? null),
      id = String(e.id);
    if (id.startsWith('box:')) {
      const i = +id.slice(4);
      if (fill[i] == null) return null;
      fill[i] = null;
      return { ...s, fill };
    }
    const t = s.tiles[+id.slice(1)];
    let to = fill.indexOf(null);
    if (e.type === 'drop') {
      const l = this.draw(s).nodes.filter((q) => q.p === 'box');
      let d = 70;
      to = -1;
      l.forEach((q, i) => {
        const k = Math.hypot(q.x - e.x, q.y - e.y);
        if (k < d) {
          d = k;
          to = i;
        }
      });
    } else if (to < 0) to = n - 1;
    if (to < 0) return null;
    fill[to] = t;
    return { ...s, fill };
  },
  read: (s) => ({ fill: span(boxes(s), (i) => s.fill[i] ?? null) }),
});

// ---------- column: written adding, taking away, multiplying and long division ----------
const places = (v) => (String(v).split('.')[1] || '').length,
  digs = (v) => String(v).split('').map(Number); // left to right
// The whole written problem as cells in the order a child fills them. c counts columns from the right, r counts rows.
export function columnCells(s) {
  const op = s.op,
    dec = Math.max(places(s.a), places(s.b), places(s.c || 0)),
    up = (v) => Math.round(v * 10 ** dec),
    D = (v) => digs(up(v)).reverse(),
    out = [],
    put = (c, r, v, t = 'res', w = 1) => out.push({ c, r, v: String(v), t, w });
  if (op === '+') {
    const l = [s.a, s.b, ...(s.c != null ? [s.c] : [])].map(D),
      n = Math.max(...l.map((q) => q.length)),
      R = l.length;
    let car = 0;
    for (let i = 0; i < n; i++) {
      const t = l.reduce((a, q) => a + (q[i] || 0), 0) + car;
      car = Math.floor(t / 10);
      put(i, R, t % 10);
      if (car && i < n - 1) put(i + 1, -1, car, 'carry');
    }
    if (car) put(n, R, car);
    return { cells: out, rows: [s.a, s.b, ...(s.c != null ? [s.c] : [])], dec, wide: Math.max(n, out.at(-1).c + 1), sum: R };
  }
  if (op === '-') {
    const A = D(s.a),
      B = D(s.b),
      n = A.length,
      Tp = A.slice();
    for (let i = 0; i < n; i++)
      if (Tp[i] < (B[i] || 0)) {
        let j = i + 1;
        while (Tp[j] === 0) {
          Tp[j] = 9;
          j++;
        }
        Tp[j]--;
        Tp[i] += 10;
      }
    /* open the next ten, or walk past the zeros to find one */ for (let i = n - 1; i >= 0; i--) if (Tp[i] !== A[i]) put(i, -1, Tp[i], 'swap');
    let last = n - 1;
    const res = digs(up(s.a) - up(s.b)).reverse();
    last = Math.max(res.length, dec + 1) - 1;
    for (let i = 0; i <= last; i++) put(i, 2, res[i] || 0);
    return { cells: out, rows: [s.a, s.b], dec, wide: n, sum: 2 };
  }
  if (op === 'x') {
    const A = D(s.a),
      B = digs(s.b).reverse();
    if (B.length === 1 && !s.partial) {
      let car = 0;
      A.forEach((d, i) => {
        const t = d * B[0] + car;
        car = Math.floor(t / 10);
        put(i, 2, t % 10);
        if (car && i < A.length - 1) put(i + 1, -1, car, 'carry');
      });
      if (car) put(A.length, 2, car);
      return { cells: out, rows: [s.a, s.b], dec: 0, wide: Math.max(A.length + (car ? 1 : 0), 2), sum: 2 };
    }
    // partial: every digit times every digit gets a row of its own, ones first
    const pairs = s.partial ? B.flatMap((b, k) => A.map((d, i) => [d * 10 ** i, b * 10 ** k])).filter(([u, v]) => u && v) : null,
      parts = pairs ? pairs.map(([u, v]) => u * v) : B.map((b, k) => s.a * b * 10 ** k),
      tot = s.a * s.b,
      W = String(tot).length;
    parts.forEach((v, k) =>
      digs(v)
        .reverse()
        .forEach((d, i) => put(i, 2 + k, d)),
    );
    if (parts.length > 1)
      digs(tot)
        .reverse()
        .forEach((d, i) => put(i, 2 + parts.length, d));
    return { cells: out, rows: [s.a, s.b], dec: 0, wide: W, sum: 2, sum2: 2 + parts.length, notes: pairs?.map(([u, v]) => `${v} × ${u}`) };
  }
  const N = digs(s.a),
    d = s.b,
    L = N.length;
  let cur = 0,
    r = 1,
    started = false;
  const extra = []; // long division: divide, multiply, take away, bring down
  N.forEach((q, i) => {
    cur = cur * 10 + q;
    const c = L - 1 - i;
    if (!started && cur < d && i < L - 1) return;
    const k = Math.floor(cur / d);
    if (started) extra.push({ c, r: r - 1, v: String(q), after: out.length });
    started = true;
    put(c, -1, k);
    put(c, r, k * d, 'num', String(cur).length);
    cur -= k * d;
    put(c, r + 1, cur, 'num', Math.max(1, String(cur).length));
    r += 2;
  });
  return { cells: out, extra, rows: [s.a], dec: 0, wide: L, div: d, deep: r };
}
kind('column', {
  about:
    'Sums written the grown-up way: adding, taking away, multiplying and long division, one small step at a time. step says how many boxes are already filled in, in the order a child fills them (ones first, then the little carried ten).',
  fields: {
    op: '+ - x or / (needed)',
    a: 'top number, or the number to divide (needed). Up to 7 digits, + and - also take decimals',
    b: 'bottom number, or the number to divide by (needed)',
    c: 'a third number to add',
    partial: 'for x: true gives every little product a row of its own (30 × 40, 30 × 6 ...), then adds them',
    step: 'how many boxes are filled in already: a number, or "all" (the normal way), 0 shows only the question',
  },
  hands: { fill: 'type every step, the next box lights up' },
  state: '{ fill, right (true when every box is right), wrong (place of the first wrong box, or -1), done }',
  parts: 'top, bottom, res, carry, swap, num',
  ex: { k: 'column', op: '+', a: 38, b: 27 },
  exs: [
    { k: 'column', op: '-', a: 402, b: 156 },
    { k: 'column', op: 'x', a: 47, b: 6 },
    { k: 'column', op: 'x', a: 34, b: 26 },
    { k: 'column', op: 'x', a: 34, b: 26, partial: true },
    { k: 'column', op: '/', a: 875, b: 4 },
    { k: 'column', op: '+', a: 3.45, b: 12.7 },
  ],
  exh: { k: 'column', op: '+', a: 38, b: 27, hands: 'fill' },
  check(s, bad) {
    if (!['+', '-', 'x', '/'].includes(s.op)) return bad('op must be + - x or /');
    for (const f of ['a', 'b']) if (!isNum(s[f], 0, 9999999) || places(s[f]) > 3) return bad(`${f} must be a number from 0 to 9999999`);
    if (s.op === '-' && s.a < s.b) bad('a must be the bigger number');
    if ('x/'.includes(s.op) && (!isInt(s.a) || !isInt(s.b))) bad('x and / need whole numbers');
    if (s.op === 'x' && (s.a > 9999 || s.b > 99 || s.b < 2)) bad('x takes a up to 9999 and b from 2 to 99');
    if (s.op === '/' && (s.a > 9999 || s.b < 2 || s.b > 99 || s.a < s.b)) bad('/ takes a up to 9999 and b from 2 to 99, not bigger than a');
    if (s.c != null && (s.op !== '+' || !isNum(s.c, 0, 99999))) bad('c is only for adding');
    if (s.partial && s.op !== 'x') bad('partial is only for x');
    if (s.partial && String(s.a).replace(/0/g, '').length * String(s.b).replace(/0/g, '').length > 6) bad('partial takes 6 little products at most');
    if (s.step != null && s.step !== 'all' && !isInt(s.step, 0, 60)) bad('step must be a number or "all"');
  },
  blanks: (s) => columnCells(s).cells.length,
  maxLen: (s, i) => {
    const c = columnCells(s).cells[i];
    return c ? Math.max(c.w, c.v.length) : 1;
  },
  jump: (s, i) => (s.fill[i] || '').length >= columnCells(s).cells[i].v.length,
  norm: (s) => ({ fill: [], at: 0, ...s, step: s.hands === 'fill' ? 0 : s.step === 'all' || s.step == null ? 99 : s.step }),
  draw(s) {
    const C = columnCells(s),
      nodes = [],
      div = s.op === '/',
      cw = 58,
      rh = div ? Math.min(46, 330 / (C.deep + 1)) : C.sum2 ? Math.min(50, 380 / (C.sum2 + 1)) : 58,
      fs = div ? rh * 0.95 : C.sum2 ? rh * 0.92 : 54,
      cols = C.wide + (div ? 0 : 1),
      right = 320 + (cols * cw) / 2 + (div ? 40 : C.notes ? 70 : 0),
      sp = C.dec ? 16 : 0,
      X = (c) => right - (c + 0.5) * cw - (c >= C.dec && C.dec ? sp : 0),
      y0 = div ? rh * 1.35 + 14 : C.cells.some((q) => q.r === -1) || s.hands ? 62 : 20,
      Y = (r) => (r === -1 && !div ? y0 - 26 : y0 + (r + 0.5) * rh + (C.sum && r >= C.sum ? 12 : 0) + (C.sum2 && r >= C.sum2 ? 12 : 0));
    const digit = (v, c, r, key, p, o = {}) =>
        nodes.push({
          k: key,
          p,
          x: X(c),
          y: Y(r),
          z: 1,
          svg: txt(0, 0, v, { s: fs, c: o.c }) + (o.x ? line(-16, 18, 16, -18, { c: RED, w: 4 }) : ''),
        }),
      shown = s.hands === 'fill' ? Math.max(s.at, s.fill.filter((v) => v !== '' && v != null).length) + 1 : s.step,
      on = (i) => i < shown;
    C.rows.forEach((v, r) => {
      const l = (C.dec ? v.toFixed(C.dec).replace('.', '') : String(v)).split('').reverse();
      l.forEach((d, c) =>
        digit(d, c, r, `r${r}_${c}`, r ? 'bottom' : 'top', {
          x: !r && C.cells.some((q, i) => q.t === 'swap' && q.c === c && (s.hands === 'fill' ? s.fill[i] : on(i))),
        }),
      );
      if (C.dec) nodes.push({ k: 'pt' + r, x: X(C.dec - 1) - cw / 2 - sp / 2, y: Y(r) + fs * 0.3, z: 1, svg: `<circle r="5" fill="${INK}"/>` });
    });
    if (C.sum) {
      nodes.push(
        {
          k: 'op',
          x: X(C.wide) - (C.dec ? 0 : 0) + 4,
          y: Y(C.rows.length - 1),
          z: 1,
          svg: txt(0, 0, { '+': '+', '-': '−', x: '×' }[s.op], { s: fs, c: '#1463b8' }),
        },
        { k: 'bar', y: Y(C.sum) - rh / 2 - 7, x: 0, z: 0, svg: line(X(C.wide) - 24, 0, right + 6, 0, { w: 6 }) },
      );
      if (C.sum2) nodes.push({ k: 'bar2', y: Y(C.sum2) - rh / 2 - 6, x: 0, z: 0, svg: line(X(C.wide) - 24, 0, right + 6, 0, { w: 6 }) });
      if (C.dec && (s.hands || shown > 0))
        nodes.push({ k: 'ptr', x: X(C.dec - 1) - cw / 2 - sp / 2, y: Y(C.sum) + fs * 0.3, z: 1, svg: `<circle r="5" fill="${INK}"/>` });
    }
    // the little sums that belong to the rows
    (C.notes || []).forEach((t, i) => {
      const first = C.cells.findIndex((q) => q.r === 2 + i);
      if (on(first) || s.hands)
        nodes.push({ k: 'note' + i, x: X(C.wide) - 40, y: Y(2 + i), z: 1, svg: txt(0, 0, t, { s: 25, a: 'end', c: '#59617d' }) });
    });
    if (div) {
      const x = right - C.wide * cw - 8,
        y = Y(0);
      nodes.push(
        { k: 'house', z: 0, svg: path(`M${x - 6} ${y + rh * 0.62}q16 ${-rh * 0.6} 0 ${-rh * 1.2}H${right + 8}`, 'none', { st: 6 }) },
        { k: 'by', x: x - 14 - plainW(s.b, fs) / 2, y, z: 1, svg: txt(0, 0, s.b, { s: fs, c: '#1463b8' }) },
      );
      C.extra.forEach((q, i) => {
        if (on(q.after) || s.step >= 99)
          nodes.push({ k: 'dn' + i, x: X(q.c), y: Y(q.r), z: 1, from: { y: Y(0), o: 0 }, dur: 700, svg: txt(0, 0, q.v, { s: fs, c: '#d98a00' }) });
      });
    }
    C.cells.forEach((q, i) => {
      if (!on(i)) return;
      const small = q.t === 'carry' || q.t === 'swap',
        num = q.t === 'num',
        w = num ? Math.max(1, q.v.length, q.w) : 1,
        cx = X(q.c) - (num ? 0 : 0) + (num ? (-(w - 1) * cw) / 2 : 0),
        yy = Y(q.r),
        c = small ? '#d0303f' : num && q.r % 2 ? '#59617d' : GREEN;
      if (s.hands === 'fill') {
        const v = s.fill[i];
        nodes.push({
          k: 'q' + i,
          p: q.t,
          x: cx,
          y: yy,
          z: 2,
          on: 'tap',
          id: 'blank:' + i,
          hit: [(w * cw) / 2, rh / 2],
          svg:
            blank(null, w * cw - 8, small ? 38 : rh - 6, s.at === i && !v) +
            (v
              ? num
                ? [...String(v)]
                    .reverse()
                    .map((d, j) => txt(((w - 1) * cw) / 2 - j * cw, 0, d, { s: fs * 0.95, c: '#1463b8' }))
                    .join('')
                : txt(0, 0, v, { s: small ? 30 : fs * 0.95, c: '#1463b8' })
              : ''),
        });
      } else if (num)
        nodes.push({
          k: 'q' + i,
          p: q.t,
          x: 0,
          y: yy,
          z: 2,
          delay: 80,
          svg: [...q.v]
            .reverse()
            .map((d, j) => txt(X(q.c + j), 0, d, { s: fs, c }))
            .join(''),
        });
      else nodes.push({ k: 'q' + i, p: q.t, x: cx, y: yy, z: 2, svg: txt(0, 0, q.v, { s: small ? 34 : fs, c }) });
      if (div && num && q.r % 2 === 1)
        nodes.push(
          { k: 'u' + i, x: cx, y: yy + rh / 2, z: 0, svg: line((-w * cw) / 2, 0, (w * cw) / 2, 0, { w: 4 }) },
          { k: 'mi' + i, x: cx - (w * cw) / 2 - 14, y: yy, z: 0, svg: txt(0, 0, '−', { s: 30, c: '#59617d' }) },
        );
    });
    return {
      w: 640,
      h: div ? Y(C.deep - 1) + rh / 2 + 14 : Y(C.sum2 || C.sum) + rh / 2 + 12,
      nodes,
      alt: `${s.a} ${{ '+': 'plus', '-': 'minus', x: 'times', '/': 'divided by' }[s.op]} ${s.b}, written out`,
    };
  },
  read(s) {
    const l = columnCells(s).cells,
      f = s.fill,
      wrong = l.findIndex((q, i) => f[i] != null && f[i] !== '' && String(+f[i]) !== String(+q.v));
    return { wrong, done: l.every((_, i) => f[i] != null && f[i] !== ''), right: l.every((q, i) => f[i] !== '' && f[i] != null && +f[i] === +q.v) };
  },
});

// ---------- table ----------
kind('table', {
  about: 'A table with a top row. null is a missing number.',
  fields: {
    head: 'the top row, 2 to 8 short texts',
    rows: '1 to 7 rows with the same number of cells: numbers, short texts, things or null (needed)',
    hi: 'cells to light up, a list of [row, column] from 0',
  },
  hands: { fill: 'type the missing cells' },
  state: '{ fill }',
  parts: 'cell, box',
  ex: {
    k: 'table',
    head: ['bugs', 'legs'],
    rows: [
      [1, 6],
      [2, 12],
      [3, 18],
      [4, null],
    ],
  },
  exh: {
    k: 'table',
    head: ['in', 'out'],
    rows: [
      [2, 7],
      [5, 10],
      [8, null],
    ],
    hands: 'fill',
  },
  check(s, bad) {
    if (
      !Array.isArray(s.rows) ||
      !s.rows.length ||
      s.rows.length > 7 ||
      !s.rows.every(
        (r) =>
          Array.isArray(r) &&
          r.length === s.rows[0].length &&
          r.length >= 1 &&
          r.length <= 10 &&
          r.every((c) => c === null || typeof c === 'number' || (typeof c === 'string' && c.length <= 24)),
      )
    )
      return bad('rows must be 1 to 7 rows of the same length');
    if (s.head != null && (!Array.isArray(s.head) || s.head.length !== s.rows[0].length)) bad('head must be as long as the rows');
    if (s.hi != null && !Array.isArray(s.hi)) bad('hi must be a list');
  },
  blanks: (s) => s.rows.flat().filter((v) => v === null).length,
  norm: (s) => ({ fill: [], at: 0, hi: [], ...s }),
  draw(s) {
    const n = s.rows[0].length,
      all = [...(s.head ? [s.head] : []), ...s.rows],
      fs = n > 6 ? 26 : 32,
      need = span(n, (c) =>
        Math.max(64, ...all.map((r) => (r[c] === null ? 84 : isThing(r[c]) ? 64 : textW(typeof r[c] === 'number' ? commas(r[c]) : r[c], fs) + 26))),
      ),
      k = Math.min(1, 624 / need.reduce((a, b) => a + b, 0)),
      ws = need.map((w) => w * k),
      tot = ws.reduce((a, b) => a + b, 0),
      x0 = (640 - tot) / 2,
      rh = Math.min(62, 372 / all.length),
      nodes = [];
    let b = 0;
    all.forEach((r, ri) => {
      let x = x0;
      r.forEach((v, c) => {
        const hd = s.head && ri === 0,
          hr = ri - (s.head ? 1 : 0),
          i = v === null ? b++ : -1,
          on = s.hi.some((h) => h[0] === hr && h[1] === c),
          w = ws[c];
        nodes.push({
          k: `c${ri}_${c}`,
          p: i >= 0 ? 'box' : 'cell',
          x: x + w / 2,
          y: 6 + (ri + 0.5) * rh,
          z: 0,
          from: { o: 0 },
          on: i >= 0 && s.hands ? 'tap' : null,
          id: 'blank:' + i,
          hit: [w / 2, rh / 2],
          svg:
            rect(-w / 2, -rh / 2, w, rh, 0, hd ? CYCLE[(c + 1) % 8] : on ? '#ffe9a8' : ri % 2 ? WHITE : SOFT, { st: 3 }) +
            (v === null
              ? s.hands
                ? blank(s.fill[i], w - 14, rh - 12, s.at === i, { s: fs })
                : txt(0, 0, '?', { s: fs * 1.15, c: '#d0303f' })
              : isThing(v) && !hd
                ? thing(v, rh * 0.8)
                : txt(0, 0, typeof v === 'number' ? commas(v) : v, { s: fs * k ** 0.5, max: w - 10 })),
        });
        x += w;
      });
    });
    return { w: 640, h: Math.max(96, 12 + all.length * rh), nodes, alt: all.map((r) => r.map((v) => v ?? 'missing').join(', ')).join('; ') };
  },
  read: () => ({}),
});

// ---------- word: one big word ----------
kind('word', {
  about: 'One big new word or number with a short meaning under it. Also a plain card for a joke or a rule.',
  fields: {
    big: 'the word, 28 letters at most (needed)',
    small: 'what it means, 90 letters at most',
    thing: `a little picture: ${thingNames.slice(0, 6).join(', ')}, ...`,
    color: 'colour of the word',
  },
  hands: {},
  state: '{}',
  parts: 'big, small',
  ex: { k: 'word', big: 'trade', small: 'swap ten ones for one ten', thing: 'gem' },
  check(s, bad) {
    if (typeof s.big !== 'string' || !s.big || s.big.length > 28) bad('big must be a text of 28 letters at most');
    if (s.small != null && (typeof s.small !== 'string' || s.small.length > 90)) bad('small must be 90 letters at most');
    if (s.thing != null && !isThing(s.thing)) bad('unknown thing');
  },
  draw(s) {
    const nodes = [],
      c = { blue: '#1463b8', red: '#d0303f', green: '#14803f', grape: '#5632b8' }[s.color] || '#5632b8';
    let y = 20;
    if (s.thing) {
      nodes.push({ k: 'pic', x: 320, y: y + 50, svg: thing(s.thing, 104) });
      y += 112;
    }
    nodes.push({ k: 'big', p: 'big', x: 320, y: y + 46, svg: txt(0, 0, s.big, { s: 84, max: 600, c }) });
    y += 100;
    if (s.small) {
      const l = [];
      let cur = '';
      for (const w of s.small.split(' ')) {
        if (cur && textW(cur + ' ' + w, 34) > 590) {
          l.push(cur);
          cur = w;
        } else cur = cur ? cur + ' ' + w : w;
      }
      l.push(cur);
      l.forEach((t, i) => nodes.push({ k: 'sm' + i, p: 'small', x: 320, y: y + 20 + i * 42, delay: 250, svg: txt(0, 0, t, { s: 34, max: 610 }) }));
      y += l.length * 42 + 10;
    }
    return { w: 640, h: Math.max(130, y + 12), nodes, alt: `${s.big}. ${s.small || ''}` };
  },
  read: () => ({}),
});
