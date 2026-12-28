// base.js: place value. Base-ten food blocks that trade, the place value chart, and number bonds.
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
  isInt,
  isNum,
  span,
  clamp,
  round,
  commas,
  txt,
  rect,
  circle,
  path,
  line,
  cube,
  stick,
  flat,
  kilo,
  knob,
  cross,
  blank,
  shade,
} from './kit.js';
import { isThing, thing, thingNames } from './things.js';

// ---------- blocks: base ten ----------
const PL = ['th', 'h', 't', 'o'],
  BIG = { th: 1000, h: 100, t: 10, o: 1 };
const NAMES = {
  0: { th: 'thousands', h: 'hundreds', t: 'tens', o: 'ones' },
  1: { th: 'hundreds', h: 'tens', t: 'ones', o: 'tenths' },
  2: { th: 'tens', h: 'ones', t: 'tenths', o: 'hundredths' },
  3: { th: 'ones', h: 'tenths', t: 'hundredths', o: 'thousandths' },
};
const COL = { th: THO, h: HUN, t: TEN, o: ONE },
  TOP = { th: 9, h: 19, t: 19, o: 19 };
const split = (n, dec) => {
  const v = Math.round(n * 10 ** dec);
  return { th: Math.floor(v / 1000), h: Math.floor(v / 100) % 10, t: Math.floor(v / 10) % 10, o: v % 10 };
};
const worth = (s, p) => BIG[p] / 10 ** s.dec;
function blockPlace(s) {
  const two = !!s.rows,
    cols = s.cols,
    W = 640,
    tall = two ? 122 : 200,
    fr = { th: 1.2, h: 1.25, t: 1.25, o: 1 },
    sum = cols.reduce((a, p) => a + fr[p], 0),
    widths = {},
    xs = {};
  let x = 8;
  for (const p of cols) {
    widths[p] = ((W - 16) * fr[p]) / sum;
    xs[p] = x + widths[p] / 2;
    x += widths[p];
  }
  const u = cols.length <= 2 ? tall / 10 : cols.length === 3 ? Math.min(tall / 10, 14.5) : Math.min(tall / 10, 11),
    head = 40,
    bh = two ? 142 : 226;
  // where block i of place p sits, in row r (0 or 1), when that row holds n of them
  const spot = (p, i, n, r = 0) => {
    const cx = xs[p],
      w = widths[p] - 24,
      y0 = head + 12 + r * bh,
      mid = y0 + (bh - 18) / 2;
    if (p === 'o') {
      const c = u * 1.22,
        col5 = Math.floor(i / 5),
        cs = Math.ceil(n / 5),
        gap = Math.min(c + 5, w / Math.max(1, cs));
      return [cx + (col5 - (cs - 1) / 2) * gap, y0 + (bh - 18) - c * 0.6 - (i % 5) * (c + 3) - (two ? 4 : 14)];
    }
    if (p === 't') {
      const g = n > 1 ? Math.min(u * 1.5, (w - u) / (n - 1)) : 0;
      return [cx + (i - (n - 1) / 2) * g, mid];
    }
    const size = p === 'th' ? u * 10.6 : u * 10,
      g = n > 1 ? Math.min(p === 'th' ? 30 : size + 8, (w - size) / (n - 1)) : 0,
      dy = n > 1 && g < size ? Math.min(11, (bh - 24 - size) / (n - 1)) : 0;
    return [cx + (i - (n - 1) / 2) * g, mid + (i - (n - 1) / 2) * dy];
  };
  return { u, xs, widths, head, bh, spot, h: head + bh * (two ? 2 : 1) + (s.hands ? 92 : 8) };
}
const art = (p, u, c) => (p === 'o' ? cube(u * 1.22, c) : p === 't' ? stick(u, c) : p === 'h' ? flat(u, c) : kilo(u, c));
const totals = (s) => (s.rows ? Object.fromEntries(PL.map((p) => [p, s.rows.reduce((a, r) => a + r[p], 0)])) : s);
kind('blocks', {
  about:
    'Base-ten food blocks: cubes, sticks of ten, flats of a hundred and big cubes of a thousand. Change 3 tens 12 ones to 4 tens 2 ones and the ten cubes fly together. With dec they show tenths and hundredths.',
  fields: {
    n: 'the number to show, split into places for you',
    h: 'hundreds, 0 to 19 (use h, t, o when you want 12 ones)',
    t: 'tens, 0 to 19',
    o: 'ones, 0 to 19',
    th: 'thousands, 0 to 9',
    rows: 'two numbers to add, like [38, 27], one above the other',
    sign: 'with rows: the sign between them, + (normal), none, ?, <, > or =',
    dec: '0 (normal), 1 (cube is a tenth), 2 (flat is one whole, stick a tenth, cube a hundredth) or 3',
    cross: 'blocks crossed out, like {"t":1,"o":3}',
    places: 'how many columns to show, 1 to 4',
    taken: 'how much was taken away, used by take',
  },
  hands: {
    build: 'buttons add a hundred, a ten or a one, tap a block to put it back. 10 of a kind can be traded',
    trade: 'tap a ten to break it into ones, tap the trade button to swap ten ones for a ten',
    take: 'tap blocks to feed them to the monster, the break button opens a ten',
    sign: 'with rows: tap <, > or = to put it between the two numbers',
  },
  state: '{ th, h, t, o, total, taken, sign }',
  parts: 'ones, tens, hundreds, thousands',
  ex: { k: 'blocks', t: 3, o: 8 },
  exs: [
    { k: 'blocks', rows: [38, 27] },
    { k: 'blocks', n: 352 },
    { k: 'blocks', dec: 2, n: 1.35 },
    { k: 'blocks', n: 2146 },
    { k: 'blocks', t: 4, o: 12, cross: { t: 2, o: 7 } },
    { k: 'blocks', rows: [43, 34], sign: '?', hands: 'sign' },
  ],
  exh: { k: 'blocks', t: 0, o: 0, places: 2, hands: 'build' },
  check(s, bad) {
    const dec = s.dec ?? 0;
    if (!isInt(dec, 0, 3)) bad('dec must be 0, 1, 2 or 3');
    if (s.n != null && !(isNum(s.n, 0) && s.n * 10 ** dec < 10000 - 1e-6)) bad('n is too big: 4 places at most');
    if (s.n == null && !s.rows && !PL.some((p) => s[p] != null)) bad('say what to show: n, or h, t and o, or rows');
    for (const p of PL) if (s[p] != null && !isInt(s[p], 0, TOP[p])) bad(`${p} must be 0 to ${TOP[p]}`);
    if (s.rows != null && (!Array.isArray(s.rows) || s.rows.length !== 2 || !s.rows.every((v) => isNum(v, 0) && v * 10 ** dec < 10000 - 1e-6)))
      bad('rows must be two numbers');
    if (s.places != null && !isInt(s.places, 1, 4)) bad('places must be 1 to 4');
    if (s.cross != null && (typeof s.cross !== 'object' || !Object.entries(s.cross).every(([p, v]) => PL.includes(p) && isInt(v, 0, 19))))
      bad('cross looks like {"t":1,"o":3}');
    if (s.rows && s.hands && s.hands !== 'sign') bad('rows are only for show, or for hands sign');
    if (s.hands === 'sign' && !s.rows) bad('hands sign needs rows');
    if (s.sign != null && !['+', 'none', '?', '<', '>', '='].includes(s.sign)) bad('sign must be +, none, ?, <, > or =');
  },
  norm(s) {
    const dec = s.dec || 0,
      q = { taken: 0, cross: {}, ...s, dec, ...Object.fromEntries(PL.map((p) => [p, s[p] || 0])), ...(s.n != null ? split(s.n, dec) : {}) };
    delete q.n;
    if (s.rows && typeof s.rows[0] === 'number') q.rows = s.rows.map((v) => split(v, dec));
    const t = totals(q),
      need = t.th ? 4 : t.h ? 3 : t.t ? 2 : 1;
    q.cols = PL.slice(4 - Math.max(s.places || 0, need, dec));
    return q;
  },
  draw(s, prev) {
    const P = blockPlace(s),
      { u } = P,
      nodes = [],
      gone = {},
      now = totals(s),
      old = prev && prev.dec === s.dec ? totals(prev) : null,
      OP = old && blockPlace(prev),
      names = NAMES[s.dec],
      word = { th: 'thousands', h: 'hundreds', t: 'tens', o: 'ones' };
    for (const p of s.cols)
      nodes.push({
        k: 'c' + p,
        x: P.xs[p],
        y: 0,
        z: 0,
        from: { o: 0 },
        svg:
          `<rect x="${-P.widths[p] / 2 + 4}" y="4" width="${P.widths[p] - 8}" height="${P.head + P.bh * (s.rows ? 2 : 1) - 8}" rx="20" fill="${shade(COL[p], 0.86)}"/>` +
          rect(-P.widths[p] / 2 + 4, 4, P.widths[p] - 8, 34, 14, COL[p], { st: 0 }) +
          txt(0, 21, names[p], { s: 22, max: P.widths[p] - 22 }),
      });
    if (s.rows)
      nodes.push(
        ...(s.sign === 'none'
          ? []
          : [
              {
                k: 'plus',
                p: 'sign',
                x: s.sign ? P.xs[s.cols.at(-1)] - P.widths[s.cols.at(-1)] / 2 : 24,
                y: P.head + P.bh + 6,
                z: 4,
                svg: circle(0, 0, s.sign ? 27 : 19, SUN) + txt(0, 0, s.sign || '+', { s: s.sign ? 40 : 30 }),
              },
            ]),
        { k: 'mid', x: 0, y: P.head + P.bh + 6, z: 1, svg: line(14, 0, 626, 0, { c: '#fff', w: 5 }) },
      );
    const tap = (p) => (s.hands === 'build' || s.hands === 'take' ? 'tap' : s.hands === 'trade' && p !== 'o' && s.cols.includes(p) ? 'tap' : null);
    for (const p of s.cols) {
      const q = PL[PL.indexOf(p) + 1],
        up = PL[PL.indexOf(p) - 1],
        n = now[p]; // q: the smaller place, up: the bigger one
      const made = old && q ? Math.min(n - old[p], Math.round((old[q] - now[q]) / 10)) : 0,
        broke = old && up ? Math.min(Math.round((n - old[p]) / 10), old[up] - now[up]) : 0;
      for (let i = 0; i < n; i++) {
        const r = s.rows && i >= s.rows[0][p] ? 1 : 0,
          m = s.rows ? s.rows[r][p] : n,
          j = r ? i - s.rows[0][p] : i,
          [x, y] = P.spot(p, j, m, r),
          off = i >= n - (s.cross[p] || 0),
          node = {
            k: p + i,
            p: word[p],
            x,
            y,
            z: 2,
            on: tap(p),
            id: p + i,
            hit: p === 'o' ? [u * 0.6, u * 0.6] : p === 't' ? [u / 2, u * 5] : [u * 5, u * 5],
            delay: old ? 0 : Math.min(i, 20) * 28,
            svg: art(p, u, s.rows && r ? (p === 'o' ? '#63d0ff' : p === 't' ? '#ffc65c' : shade(COL[p], 0.25)) : COL[p]),
          }; // the second number is a little lighter
        if (off) node.svg = `<g opacity=".34">${node.svg}</g>` + cross(0, 0, p === 'o' ? u * 0.45 : u * 0.9);
        if (made > 0 && i >= n - made) {
          const [ox, oy] = OP.spot(q, 2, old[q], 0);
          node.from = { x: ox, y: q === 'o' ? P.head + P.bh / 2 : oy, s: q === 'o' ? 1 : 0.3, o: 0 };
          node.delay = 430;
          node.dur = 700;
        } // ten small ones just became this big one
        if (broke > 0 && i >= old[p]) {
          const [ox, oy] = OP.spot(up, old[up] - 1, old[up], 0),
            c = (i - old[p]) % 10;
          node.from = { x: ox + (p === 'o' ? 0 : (c - 4.5) * u * 0.9), y: oy + (p === 'o' ? (c - 4.5) * u : 0), o: 1, s: p === 'o' ? 0.86 : 1 };
          node.delay = 120 + c * 35;
          node.dur = 620;
        }
        nodes.push(node);
      }
      if (made > 0)
        for (let i = now[q]; i < old[q]; i++) {
          const c = (i - now[q]) % 10,
            [ox] = OP.spot(q, 2, old[q], 0);
          gone[q + i] = {
            x: ox + (q === 'o' ? 0 : (c - 4.5) * u),
            y: P.head + P.bh / 2 + (q === 'o' ? (c - 4.5) * u : 0),
            s: q === 'o' ? 0.86 : 1,
            hold: 430,
          };
        }
      if (broke > 0) for (let i = now[up]; i < old[up]; i++) gone[up + i] = { s: 1, hold: 0 };
      if (n === 0 && s.hands !== 'take')
        nodes.push({ k: 'z' + p, x: P.xs[p], y: P.head + P.bh / 2, z: 1, svg: txt(0, 0, '0', { s: 44, c: shade(COL[p], 0.55) }) });
    }
    if (s.hands === 'sign')
      ['<', '=', '>'].forEach((t, i) =>
        nodes.push({
          k: 'sg' + i,
          x: 320 + (i - 1) * 112,
          y: P.h - 42,
          z: 3,
          on: 'tap',
          id: 'sign:' + t,
          hit: [50, 34],
          svg: knob(t, SUN, { w: 100, h: 64, s: 40 }),
        }),
      );
    else if (s.hands) {
      const y = P.h - 42,
        list = s.hands === 'build' ? s.cols.map((p) => ['+' + p, '+' + String(worth(s, p)).replace(/^0/, ''), COL[p], P.xs[p]]) : [];
      list.forEach(([id, t, c, x]) =>
        nodes.push({ k: 'k' + id, x, y, z: 3, on: 'tap', id, hit: [50, 34], svg: knob(t, c, { w: 104, h: 64, s: 30 }) }),
      );
      for (let i = 1; i < s.cols.length; i++) {
        const p = s.cols[i],
          up = s.cols[i - 1];
        if (now[p] >= 10 && s.hands !== 'take')
          nodes.push({
            k: 'tr' + p,
            x: P.xs[p] - P.widths[p] / 2,
            y: P.head + P.bh / 2,
            z: 5,
            on: 'tap',
            id: 'trade:' + p,
            hit: [66, 34],
            svg: `<g class="pulse">${knob('', SUN, { w: 132, h: 62, svg: txt(-14, -3, 'trade 10', { s: 23 }) + path(`M46 -12l-12 9 12 9M34 -3h22`, 'none', { st: 5 }) })}</g>`,
          });
        if (s.hands === 'take' && now[up] > 0 && i === s.cols.length - 1)
          nodes.push({
            k: 'brk',
            x: P.xs[up],
            y,
            z: 3,
            on: 'tap',
            id: 'break:' + up,
            hit: [80, 32],
            svg: knob(`break a ${{ t: 'ten', h: 'hundred', th: 'thousand' }[up]}`, SUN, { w: 176, h: 58, s: 21 }),
          });
      }
      if (s.hands === 'take')
        nodes.push({
          k: 'mon',
          x: P.xs[s.cols.at(-1)],
          y,
          z: 3,
          svg: `<g transform="translate(-34 0)">${thing('monster', 62)}</g>` + txt(34, 0, `ate ${round(s.taken)}`, { s: 26, max: 90 }),
        });
    }
    return {
      w: 640,
      h: P.h,
      nodes,
      gone,
      alt: s.rows
        ? 'two numbers in blocks, one above the other'
        : PL.filter((p) => now[p])
            .map((p) => `${now[p]} ${names[p]}`)
            .join(', ') || 'no blocks',
    };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const id = String(e.id),
      q = { ...s, cross: {} };
    delete q.cols;
    if (id.startsWith('sign:')) return { ...q, rows: s.rows.map((r) => round(PL.reduce((a, p) => a + r[p] * worth(s, p), 0))), sign: id.slice(5) };
    const trade = (p) => {
        const up = PL[PL.indexOf(p) - 1];
        if (!up || q[p] < 10 || q[up] >= TOP[up]) return null;
        q[p] -= 10;
        q[up]++;
        e.sfx = 'power';
        return q;
      },
      open = (p) => {
        const dn = PL[PL.indexOf(p) + 1];
        if (!dn || !q[p] || q[dn] > TOP[dn] - 10) return null;
        q[p]--;
        q[dn] += 10;
        e.sfx = 'crate';
        return { ...q, places: s.cols.length };
      };
    if (id.startsWith('trade:')) {
      const r = trade(id.slice(6));
      return r && { ...r, places: s.cols.length };
    }
    if (id.startsWith('break:')) return open(id.slice(6));
    if (id[0] === '+') {
      const p = id.slice(1);
      if (q[p] >= TOP[p]) return null;
      q[p]++;
      e.sfx = 'pop';
      return { ...q, places: s.cols.length };
    }
    const p = id.replace(/\d+$/, '');
    if (!PL.includes(p) || !q[p]) return null;
    if (s.hands === 'trade') return open(p);
    q[p]--;
    if (s.hands === 'take') {
      q.taken = round(s.taken + worth(s, p));
      e.sfx = 'gulp';
    }
    return { ...q, places: s.cols.length };
  },
  read(s) {
    const n = totals(s);
    return { th: n.th, h: n.h, t: n.t, o: n.o, total: round(PL.reduce((a, p) => a + n[p] * worth(s, p), 0)), taken: s.taken, sign: s.sign || null };
  },
});

// ---------- place: the place value chart ----------
const PNAME = ['millions', 'hundred thousands', 'ten thousands', 'thousands', 'hundreds', 'tens', 'ones', 'tenths', 'hundredths', 'thousandths'],
  PCOL = [PINK, TEAL, '#ff8f6b', THO, HUN, TEN, ONE, '#ff9fc4', '#b9a2ff', '#7ddcc0'];
const digitsOf = (n, dec) => {
  const [a, b = ''] = String(n).split('.');
  return [...a, ...b.padEnd(dec, '0')].map(Number);
};
kind('place', {
  about:
    'The place value chart, from millions down to thousandths, with a digit in every column. Change 45 to 450 and the digits slide one place to the left.',
  fields: {
    n: 'the number to show, up to 9999999 and down to 0.001',
    dec: 'how many decimal places to show, 0 to 3',
    cols: 'how many places before the point to show, 1 to 7',
    chips: 'true to show counters in every column',
    parts: 'true to show the stretched-out form, like 300 + 50 + 2',
    hi: 'column to light up: 0 is ones, 1 is tens, 2 is hundreds, -1 is tenths',
    hide: 'columns shown as ?, same numbers as hi, a list',
    tray: 'digit cards to drag, 2 to 7 digits',
    put: 'digits already placed from the left, null for empty',
  },
  hands: { chips: 'tap a column to add a counter, tap the minus to take one out', cards: 'drag digit cards from the tray into the columns' },
  state: '{ n (null until every column is full), digits }',
  parts: 'digit, chip, card',
  ex: { k: 'place', n: 352, parts: true },
  exs: [
    { k: 'place', n: 4.07, dec: 2, hi: -2 },
    { k: 'place', n: 243, chips: true },
    { k: 'place', n: 482615, hi: 4 },
  ],
  exh: { k: 'place', cols: 3, tray: [3, 7, 1], hands: 'cards' },
  check(s, bad) {
    const dec = s.dec ?? 0;
    if (!isInt(dec, 0, 3)) bad('dec must be 0 to 3');
    if (s.n != null && !(isNum(s.n, 0, 9999999) && Math.abs(s.n * 1000 - Math.round(s.n * 1000)) < 1e-6))
      bad('n must be 0 to 9999999 with 3 decimal places at most');
    if (s.n == null && !s.tray && !s.cols) bad('n is needed');
    if (s.cols != null && !isInt(s.cols, 1, 7)) bad('cols must be 1 to 7');
    if (s.tray != null && (!Array.isArray(s.tray) || s.tray.length < 2 || s.tray.length > 7 || !s.tray.every((v) => isInt(v, 0, 9))))
      bad('tray must be 2 to 7 digits');
    if (s.hide != null && !Array.isArray(s.hide)) bad('hide must be a list');
    if (s.chips && s.n > 9999) bad('chips are for numbers up to 9999');
  },
  norm(s) {
    const dec = Math.max(s.dec || 0, s.n != null ? (String(s.n).split('.')[1] || '').length : 0),
      a = s.n != null ? digitsOf(s.n, dec) : [],
      cols = Math.max(s.cols || 1, s.tray ? s.tray.length - dec : 0, s.n != null ? a.length - dec : 0),
      put = s.put || [...Array(Math.max(0, cols + dec - a.length)).fill(null), ...a];
    if (s.hands === 'chips') return { ...s, dec, cols, hide: [], chips: true, put: put.map((v) => v ?? 0) };
    return { hide: [], ...s, dec, cols, put };
  },
  draw(s) {
    const n = s.cols + s.dec,
      gapP = s.dec ? 22 : 0,
      cw = Math.min(150, (628 - gapP) / n),
      nodes = [],
      y0 = 8,
      headH = 44,
      tallC = s.chips ? 150 : 104,
      W = 640,
      x0 = (W - cw * n - gapP) / 2,
      X = (i) => x0 + (i + 0.5) * cw + (i >= s.cols ? gapP : 0),
      val = (i) => s.cols - 1 - i,
      H0 = y0 + headH + tallC + 8 + (s.chips ? 54 : 0),
      pc = (i) => PCOL[7 - s.cols + i];
    let first = s.put.findIndex((v) => v);
    if (first < 0) first = s.cols - 1;
    const lead = (i) => i < Math.min(first, s.cols - 1) && s.n != null;
    for (let i = 0; i < n; i++)
      nodes.push({
        k: 'col' + (7 - s.cols + i),
        x: X(i),
        y: y0,
        z: 0,
        from: { o: 0 },
        on: s.hands === 'chips' ? 'tap' : null,
        id: 'col' + i,
        hit: [cw / 2, tallC],
        svg:
          rect(-cw / 2 + 3, 0, cw - 6, headH + tallC, 16, shade(pc(i), 0.84), {
            st: s.hi === val(i) ? 5 : 3,
            sc: s.hi === val(i) ? '#d98a00' : INK,
          }) +
          `<rect x="${-cw / 2 + 5}" y="2" width="${cw - 10}" height="${headH - 4}" rx="13" fill="${pc(i)}"/>` +
          (() => {
            const w = PNAME[7 - s.cols + i].split(' ');
            return w.length > 1
              ? txt(0, 13, w[0], { s: 16, max: cw - 16 }) + txt(0, 31, w[1], { s: 16, max: cw - 16 })
              : txt(0, 22, w[0], { s: 21, max: cw - 14 });
          })(),
      });
    if (s.dec) nodes.push({ k: 'dot', x: x0 + s.cols * cw + gapP / 2, y: y0 + headH + tallC - 24, z: 2, svg: circle(0, 0, 8, INK, { st: 0 }) });
    let di = 0;
    s.put.forEach((v, i) => {
      if (v == null) {
        if (s.hands === 'cards')
          nodes.push({
            k: 'e' + i,
            x: X(i),
            y: y0 + headH + tallC / 2,
            z: 1,
            on: 'tap',
            id: 'e' + i,
            svg: rect(-30, -38, 60, 76, 12, '#fff', { sc: '#8fa0c4', dash: '8 7' }),
          });
        return;
      }
      const key = s.hands === 'cards' ? 'e' + i : lead(i) ? 'lead' + i : 'd' + di++;
      if (lead(i)) {
        return;
      }
      const hid = s.hide.includes(val(i));
      nodes.push({
        k: key,
        p: 'digit',
        x: X(i),
        y: s.chips ? y0 + headH + tallC + 32 : y0 + headH + tallC / 2,
        z: 3,
        dur: 750,
        on: s.hands === 'cards' ? 'tap' : null,
        id: 'e' + i,
        hit: [32, 40],
        svg:
          (s.hands === 'cards' ? rect(-30, -38, 60, 76, 12, SUN) : '') +
          txt(0, 0, hid ? '?' : v, { s: s.chips ? 46 : Math.min(76, cw * 0.95), c: hid ? '#d0303f' : INK }),
      });
    });
    if (s.chips)
      s.put.forEach((v, i) => {
        const u = Math.min(38, (cw - 16) / 3);
        for (let j = 0; j < (v || 0); j++)
          nodes.push({
            k: `p${val(i)}_${j}`,
            p: 'chip',
            x: X(i) + ((j % 3) - 1) * u,
            y: y0 + headH + 28 + Math.floor(j / 3) * Math.min(44, u + 6),
            z: 2,
            delay: j * 30,
            svg:
              circle(0, 0, u * 0.43, pc(i), { st: 3 }) +
              txt(0, 0, commas(10 ** val(i) < 1 ? round(10 ** val(i), 1000) : 10 ** val(i)), { s: 15, max: u * 0.72 }),
          });
        if (s.hands === 'chips' && v)
          nodes.push({
            k: 'm' + i,
            x: X(i) + Math.min(46, cw * 0.36),
            y: y0 + headH + tallC + 32,
            z: 4,
            on: 'tap',
            id: 'minus' + i,
            svg: circle(0, 0, 15, '#fff', { st: 3 }) + line(-6, 0, 6, 0, { w: 4 }),
          });
      });
    let H = H0;
    if (s.parts && s.n != null) {
      const l = s.put.map((v, i) => (v ? commas(round(v * 10 ** val(i), 1000)) : null)).filter((v) => v != null);
      nodes.push({
        k: 'parts',
        p: 'parts',
        x: 320,
        y: H + 26,
        z: 2,
        svg: txt(0, 0, (l.length ? l : ['0']).join(' + '), { s: 40, max: 600, c: '#1463b8' }),
      });
      H += 58;
    }
    if (s.hands === 'cards') {
      s.tray.forEach((v, i) => {
        if (s.used?.includes(i)) return;
        nodes.push({
          k: 'tr' + i,
          p: 'card',
          x: 320 + (i - (s.tray.length - 1) / 2) * 78,
          y: H + 48,
          z: 4,
          on: 'carry',
          id: 'tr' + i,
          hit: [32, 40],
          svg: rect(-30, -38, 60, 76, 12, SUN) + txt(0, 0, v, { s: 50 }),
        });
      });
      H += 96;
    }
    return { w: W, h: H, nodes, alt: s.n != null ? commas(s.n) : 'place value chart' };
  },
  act(s, e) {
    const put = s.put.slice(),
      id = String(e.id);
    if (s.hands === 'chips' && e.type === 'tap') {
      const m = /^(col|minus)(\d+)$/.exec(id);
      if (!m) return null;
      const i = +m[2],
        v = put[i] || 0;
      if (m[1] === 'col' ? v >= 9 : v <= 0) return null;
      put[i] = v + (m[1] === 'col' ? 1 : -1);
      e.sfx = 'pop';
      return { ...s, n: undefined, put };
    }
    if (s.hands !== 'cards') return null;
    const used = (s.used || []).slice(),
      from = s.src ? s.src.slice() : put.map(() => null);
    if (id.startsWith('tr')) {
      const i = +id.slice(2);
      let to = put.indexOf(null);
      if (e.type === 'drop') {
        const n = s.cols + s.dec,
          cw = Math.min(150, (628 - (s.dec ? 22 : 0)) / n),
          x0 = (640 - cw * n - (s.dec ? 22 : 0)) / 2;
        to = clamp(Math.floor((e.x - x0) / cw), 0, n - 1);
        if (e.y > 190) return null;
      }
      if (to < 0) return null;
      if (put[to] != null) used.splice(used.indexOf(from[to]), 1);
      put[to] = s.tray[i];
      from[to] = i;
      used.push(i);
      return { ...s, put, used, src: from };
    }
    if (id[0] === 'e') {
      const i = +id.slice(1);
      if (put[i] == null) return null;
      put[i] = null;
      used.splice(used.indexOf(from[i]), 1);
      from[i] = null;
      return { ...s, put, used, src: from };
    }
    return null;
  },
  read(s) {
    const full = s.put.every((v) => v != null) || s.n != null;
    return { digits: s.put, n: full ? round(s.put.reduce((a, v) => a * 10 + (v || 0), 0) / 10 ** s.dec) : null };
  },
});

// ---------- bonds: a whole and its parts ----------
const packed = (i, n, R) => {
  if (n === 1) return [0, 0];
  const u = Math.min(R * 0.62, (R * 1.62) / Math.ceil(Math.sqrt(n))),
    c = Math.ceil(Math.sqrt(n)),
    r = Math.floor(i / c),
    rows = Math.ceil(n / c),
    m = Math.min(c, n - r * c);
  return [((i % c) - (m - 1) / 2) * u, (r - (rows - 1) / 2) * u];
};
kind('bonds', {
  about: 'A number bond: one whole and two or three parts. Use null for the missing one.',
  fields: {
    whole: 'the whole, a number or null (needed)',
    parts: '2 or 3 parts, numbers or null (needed)',
    dots: 'true to show things inside the circles instead of numerals',
    thing: `what the dots are: ${thingNames.join(', ')}`,
  },
  hands: { fill: 'type the missing numbers', split: 'tap or drag the things from one part to the other' },
  state: '{ whole, parts }',
  parts: 'whole, part, dot',
  ex: { k: 'bonds', whole: 10, parts: [7, null] },
  exs: [{ k: 'bonds', whole: 8, parts: [5, 3], dots: true, thing: 'cookie' }],
  exh: { k: 'bonds', whole: 7, parts: [7, 0], thing: 'bug', hands: 'split' },
  check(s, bad) {
    const ok = (v) => v === null || isNum(v, 0, 9999) || (typeof v === 'string' && v.length < 8);
    if (!ok(s.whole)) bad('whole must be a number or null');
    if (!Array.isArray(s.parts) || s.parts.length < 2 || s.parts.length > 3 || !s.parts.every(ok))
      bad('parts must be 2 or 3 numbers, null for the missing one');
    if (s.thing != null && !isThing(s.thing)) bad('unknown thing');
    if ((s.dots || s.hands === 'split') && (!s.parts?.every((v) => isInt(v, 0, 20)) || !(s.whole <= 20))) bad('dots need parts from 0 to 20');
  },
  blanks: (s) => (s.whole === null ? 1 : 0) + s.parts.filter((v) => v === null).length,
  norm: (s) => ({ thing: 'cookie', fill: [], at: 0, ...s, dots: s.dots || s.hands === 'split' }),
  draw(s) {
    const nodes = [],
      n = s.parts.length,
      R = 66,
      Wp = [320, 76],
      pp = (i) => [320 + (i - (n - 1) / 2) * (n > 2 ? 200 : 260), 250];
    let b = 0;
    const show = (v, x, y, c, key, p) => {
      const i = v === null ? b++ : -1;
      nodes.push({
        k: key,
        p,
        x,
        y,
        z: 1,
        on: i >= 0 && s.hands === 'fill' ? 'tap' : s.hands === 'split' && p === 'part' ? 'tap' : null,
        id: i >= 0 ? 'blank:' + i : key,
        hit: [R, R],
        svg:
          circle(0, 0, R, c, { st: 5 }) +
          (v === null
            ? s.hands === 'fill'
              ? blank(s.fill[i], 92, 66, s.at === i)
              : txt(0, 0, '?', { s: 60, c: '#d0303f' })
            : s.dots && p === 'part'
              ? ''
              : txt(0, 0, v, { s: 58, max: 110 })),
      });
    };
    nodes.push({ k: 'lines', z: 0, from: { o: 0 }, svg: s.parts.map((_, i) => line(...Wp, ...pp(i), { w: 9 })).join('') });
    show(s.whole, ...Wp, '#ffe08a', 'whole', 'whole');
    s.parts.forEach((v, i) => show(v, ...pp(i), ['#a9dcff', '#ffc0da', '#bff0c8'][i], 'part' + i, 'part'));
    if (s.dots) {
      const ids =
        s.ids ||
        (() => {
          let q = 0;
          return s.parts.map((v) => span(v, () => q++));
        })();
      ids.forEach((l, i) =>
        l.forEach((d, j) => {
          const [x, y] = packed(j, l.length, R),
            [px, py] = pp(i),
            u = Math.min(R * 0.6, (R * 1.55) / Math.ceil(Math.sqrt(l.length)));
          nodes.push({
            k: 'd' + d,
            p: 'dot',
            x: px + x,
            y: py + y,
            z: 2,
            delay: s.hands ? 0 : j * 40,
            on: s.hands === 'split' ? 'carry' : null,
            id: `d${i}:${j}`,
            svg: thing(s.thing, u),
          });
        }),
      );
      s.parts.forEach((v, i) =>
        nodes.push({
          k: 'pn' + i,
          x: pp(i)[0],
          y: pp(i)[1] + R + 18,
          z: 3,
          svg: `<g>${rect(-28, -17, 56, 36, 12, WHITE, { st: 3 })}${txt(0, 1, v, { s: 26 })}</g>`,
        }),
      );
    }
    return { w: 640, h: s.dots ? 358 : 324, nodes, alt: `whole ${s.whole ?? 'unknown'}, parts ${s.parts.map((v) => v ?? 'unknown').join(' and ')}` };
  },
  act(s, e) {
    if (s.hands !== 'split' || !/^d/.test(e.id)) return null;
    const [i, j] = e.id.slice(1).split(':').map(Number),
      n = s.parts.length,
      ids = s.ids
        ? s.ids.map((l) => l.slice())
        : (() => {
            let q = 0;
            return s.parts.map((v) => span(v, () => q++));
          })();
    let to = (i + 1) % n;
    if (e.type === 'drop') {
      to = clamp(Math.round((e.x - 320) / (n > 2 ? 200 : 260) + (n - 1) / 2), 0, n - 1);
      if (to === i) return null;
    }
    ids[to].push(ids[i].splice(j, 1)[0]);
    e.sfx = 'pop';
    return { ...s, ids, parts: ids.map((l) => l.length) };
  },
  read: (s) => ({ whole: s.whole, parts: s.parts }),
});
