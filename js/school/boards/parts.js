// parts.js: bar models, fraction bars and circles, rows and columns, area.
import {
  kind,
  INK,
  WHITE,
  HUN,
  PINK,
  THO,
  SUN,
  RED,
  col,
  isInt,
  isNum,
  span,
  clamp,
  round,
  commas,
  txt,
  textW,
  rect,
  circle,
  line,
  path,
  knob,
  blank,
  cross,
  shade,
} from './kit.js';
import { isThing, thing, thingNames } from './things.js';

// ---------- bar: bar models for word problems ----------
const show = (v) => (typeof v === 'number' ? commas(v) : String(v));
const brace = (x1, x2, y, up = 1) => {
  const m = (x1 + x2) / 2,
    d = 13 * up;
  return path(`M${x1} ${y}q0 ${-d} 12 ${-d}H${m - 12}q12 0 12 ${-d}q0 ${d} 12 ${d}H${x2 - 12}q12 0 12 ${d}`, 'none', { st: 4.5 });
};
// Every place a number can go, in the order he fills them.
function barSlots(s) {
  const L = [],
    W = 640,
    add = (id, v, x, y, w, h, o = {}) => L.push({ id, v, x, y, w, h, ...o }),
    sz = (v, i) => s.sizes?.[i] ?? (typeof v === 'number' ? v : null);
  if (s.type === 'parts') {
    const known = s.parts.map(sz),
      k = known.filter((v) => v != null),
      avg = k.length ? k.reduce((a, b) => a + b, 0) / k.length : 1,
      tot = typeof s.total === 'number' && k.length === s.parts.length - 1 ? Math.max(s.total - k.reduce((a, b) => a + b, 0), 0) : null,
      v = known.map((q) => q ?? tot ?? avg),
      sum = v.reduce((a, b) => a + b, 0) || 1,
      n = v.length,
      min = 74,
      free = 600 - min * n;
    let x = 20;
    if (s.total !== undefined) add('total', s.total, W / 2, 34, 130, 54, { p: 'total' });
    s.parts.forEach((q, i) => {
      const w = min + (free * v[i]) / sum;
      add('part' + i, q, x + w / 2, 142, w, 92, { p: 'part', i });
      x += w;
    });
    return { L, h: s.names?.length ? 240 : 206, x0: 20, x1: 620 };
  }
  if (s.type === 'equal') {
    const g = s.g,
      w = 600 / Math.min(g, 12);
    add('total', s.total, W / 2, 34, 130, 54, { p: 'total' });
    add('each', s.each, 20 + w / 2, 142, w, 92, { p: 'part', i: 0 });
    add('g', s.ghide ? (s.gv ?? null) : g, W / 2, 232, 90, 48, { p: 'g' });
    return { L, h: 266, x0: 20, x1: 620, w };
  }
  const rows = s.rows,
    vals = rows.map((r, i) => sz(r.v, i)),
    unit = s.type === 'times',
    xs = rows.map((r) => r.x || 1),
    k = vals.filter((v) => v != null),
    mx = unit
      ? Math.max(...xs)
      : Math.max(
          ...vals.map(
            (v, i) =>
              v ??
              (typeof s.diff === 'number' && vals.length === 2
                ? (vals[1 - i] ?? 5) + (s.big === i ? 1 : -1) * s.diff
                : (Math.max(0, ...k) || 5) * (s.big === i ? 1.4 : s.big != null ? 0.65 : 1)),
          ),
          s.max || 0,
          1,
        ),
    x0 = 134,
    full = 470;
  const len = rows.map((r, i) =>
    unit
      ? (full * xs[i]) / mx
      : clamp(
          full *
            ((vals[i] ??
              (typeof s.diff === 'number' && rows.length === 2
                ? (vals[1 - i] ?? 5) + (s.big === i ? 1 : -1) * s.diff
                : (Math.max(0, ...k) || 5) * (s.big === i ? 1.4 : s.big != null ? 0.65 : 1))) /
              mx),
          s.hands === 'draw' ? 0 : 58,
          full,
        ),
  );
  rows.forEach((r, i) =>
    add(
      'row' + i,
      r.v,
      unit && r.x > 1 ? x0 + len[i] / 2 : x0 + len[i] / 2,
      (unit ? 62 : 48) + i * (unit ? 126 : 92) + (unit && r.x > 1 ? -38 : 0) * 0,
      len[i],
      70,
      { p: 'row', i },
    ),
  );
  if (s.type === 'compare' && s.diff !== undefined && rows.length === 2) {
    const a = Math.min(...len),
      b = Math.max(...len),
      i = len[0] < len[1] ? 0 : 1,
      w = Math.max(70, b - a);
    add('diff', s.diff, x0 + a + (b - a) / 2, 48 + i * 92, w, 56, { p: 'diff', from: x0 + a, to: x0 + b, i });
  }
  return { L, h: unit ? 60 + rows.length * 126 - 40 : 20 + rows.length * 92 + (s.hands === 'draw' ? 8 : 0), x0, len, mx, full };
}
kind('bar', {
  about:
    'Bar models, the picture that shows which way a word problem goes. parts: a whole and its parts. compare: two or three bars side by side with the difference. equal: equal parts. times: one is so many times as long.',
  fields: {
    type: 'parts, compare, equal or times (needed)',
    total: 'the whole: a number, "?" or null for an empty spot. Leave it out for no total',
    parts: 'for parts: 2 to 5 numbers, "?" or null',
    names: 'names under the parts, a list',
    rows: 'for compare and times: [{"n":"Blip","v":5},{"n":"Zuzu","v":8}]. For times add x: how many times as long',
    diff: 'for compare: the difference, a number, "?" or null',
    big: 'for compare: which row is longer (0 or 1) when a number is not known',
    each: 'for equal: how much one part is',
    g: 'for equal: how many parts, 2 to 12',
    gword: 'for equal: what the parts are called, like "bags"',
    sizes: 'real sizes for drawing when the numbers are hidden, a list',
    chips: 'for hands fit: the cards to drag, like [8, 5, "?"]',
    max: 'for hands draw: the longest bar',
    ghide: 'for equal and hands fit: true hides how many parts',
    gv: 'used by the board itself',
  },
  hands: {
    fit: 'drag the number cards to where they belong',
    fill: 'type the numbers that are null',
    draw: 'drag the end of every bar to make it the right length',
  },
  state: '{ total, parts, rows: [values], diff, each, g }',
  parts: 'total, part, row, diff, chip',
  ex: { k: 'bar', type: 'parts', total: '?', parts: [38, 27], names: ['red slime', 'blue slime'] },
  exs: [
    {
      k: 'bar',
      type: 'compare',
      rows: [
        { n: 'Blip', v: 5 },
        { n: 'Zuzu', v: 12 },
      ],
      diff: '?',
    },
    { k: 'bar', type: 'equal', total: 24, each: '?', g: 4, gword: 'bags' },
    {
      k: 'bar',
      type: 'times',
      rows: [
        { n: 'worm', v: 6 },
        { n: 'snake', v: '?', x: 4 },
      ],
    },
  ],
  exh: { k: 'bar', type: 'parts', total: null, parts: [null, null], chips: [8, 5, '?'], hands: 'fit' },
  check(s, bad) {
    const ok = (v) => v === null || v === '?' || isNum(v, 0, 1e7);
    if (!['parts', 'compare', 'equal', 'times'].includes(s.type)) return bad('type must be parts, compare, equal or times');
    if (s.total !== undefined && !ok(s.total)) bad('total must be a number, "?" or null');
    if (s.type === 'parts' && (!Array.isArray(s.parts) || s.parts.length < 2 || s.parts.length > 5 || !s.parts.every(ok)))
      bad('parts must be 2 to 5 numbers, "?" or null');
    if (s.type === 'equal' && (!isInt(s.g, 2, 12) || !ok(s.each ?? null) || s.total === undefined)) bad('equal needs total, each and g from 2 to 12');
    if (s.type === 'compare' || s.type === 'times') {
      if (
        !Array.isArray(s.rows) ||
        s.rows.length < 2 ||
        s.rows.length > 3 ||
        !s.rows.every((r) => r && typeof r.n === 'string' && r.n.length <= 14 && ok(r.v ?? null) && (r.x == null || isInt(r.x, 1, 12)))
      )
        bad('rows must be 2 or 3 like {"n":"Blip","v":5}');
      if (s.diff !== undefined && !ok(s.diff)) bad('diff must be a number, "?" or null');
    }
    if (s.names != null && (!Array.isArray(s.names) || !s.names.every((n) => typeof n === 'string' && n.length <= 22)))
      bad('names must be a list of short names');
    if (s.chips != null && (!Array.isArray(s.chips) || s.chips.length > 6)) bad('chips must be up to 6 cards');
    if (s.hands === 'fit' && !s.chips) bad('chips are missing');
    if (s.hands === 'draw' && s.type !== 'compare') bad('draw needs type compare');
  },
  blanks: (s) => barSlots(s).L.filter((q) => q.v === null).length,
  norm: (s) => ({ fill: [], at: 0, used: [], ...s, rows: s.rows?.map((r) => ({ v: null, ...r })) }),
  draw(s) {
    const B = barSlots(s),
      nodes = [];
    let b = 0;
    const val = (q, big) => {
        const i = q.v === null ? b++ : -1;
        if (i < 0) return txt(0, 0, show(q.v), { s: big, max: q.w - 10, c: q.v === '?' ? '#d0303f' : INK });
        return s.hands === 'fill'
          ? blank(s.fill[i], Math.min(q.w - 14, 120), 54, s.at === i)
          : rect(-Math.min(q.w - 14, 96) / 2, -27, Math.min(q.w - 14, 96), 54, 13, WHITE, { sc: '#8fa0c4', dash: '8 7' });
      },
      node = (q, svg, o = {}) => {
        const i = q.v === null ? b : -1;
        nodes.push({
          k: q.id,
          p: q.p,
          x: q.x,
          y: q.y,
          z: 1,
          id: i >= 0 && s.hands === 'fill' ? 'blank:' + i : 'slot:' + q.id,
          on: (s.hands === 'fill' && i >= 0) || s.hands === 'fit' ? 'tap' : null,
          hit: [q.w / 2, q.h / 2],
          svg: svg + val(q, o.s || 40),
          ...o.n,
        });
      };
    if (s.type === 'parts' || s.type === 'equal') {
      if (s.total !== undefined) nodes.push({ k: 'brace', x: 0, y: 0, z: 0, from: { o: 0 }, svg: brace(B.x0, B.x1, 90) });
      if (s.type === 'equal')
        for (let i = 1; i < s.g; i++)
          nodes.push({
            k: 'seg' + i,
            p: 'part',
            x: B.x0 + (i + 0.5) * B.w,
            y: 142,
            z: 0,
            delay: i * 70,
            svg:
              rect(-B.w / 2, -46, B.w, 92, 12, i % 2 ? '#bfe3ff' : '#ffd9a0', { st: 4 }) +
              (s.each != null && s.each !== '?' ? txt(0, 0, show(s.each), { s: 32, max: B.w - 8, c: shade('#8a93ab', -0.2) }) : ''),
          });
      for (const q of B.L)
        if (q.id === 'total') node(q, '', { s: 46 });
        else if (q.id === 'g') {
          const w = s.gword || 'groups';
          node({ ...q, x: 320 - textW(w, 26) / 2 - 10 }, '', { s: 34 });
          nodes.push({ k: 'gw', x: 320 + (s.ghide ? 56 : 24), y: q.y, z: 1, svg: txt(0, 0, w, { s: 26, c: '#59617d' }) });
        } else node(q, rect(-q.w / 2, -46, q.w, 92, 14, ['#ffd9a0', '#bfe3ff', '#c5f2cf', '#ffc9df', '#dccbff'][q.i % 5], { st: 4.5 }), { s: 44 });
      (s.names || []).forEach((n, i) => {
        const q = B.L.find((p) => p.id === 'part' + i);
        if (q) nodes.push({ k: 'nm' + i, x: q.x, y: 212, z: 1, svg: txt(0, 0, n, { s: 24, max: q.w + 30, c: '#59617d' }) });
      });
    } else {
      const unit = s.type === 'times';
      s.rows.forEach((r, i) => {
        const q = B.L.find((p) => p.id === 'row' + i);
        nodes.push({ k: 'nm' + i, x: 122, y: q.y, z: 1, svg: txt(0, 0, r.n, { s: 28, a: 'end', max: 112 }) });
        const c = ['#ffd9a0', '#bfe3ff', '#c5f2cf'][i];
        if (unit && (r.x || 1) > 1) {
          const w = q.w / r.x;
          for (let j = 0; j < r.x; j++)
            nodes.push({ k: `u${i}_${j}`, x: B.x0 + (j + 0.5) * w, y: q.y, z: 0, delay: j * 80, svg: rect(-w / 2, -35, w, 70, 12, c, { st: 4 }) });
          node({ ...q, y: q.y + 62, w: 120 }, '', { s: 36 });
          nodes.push({ k: 'br' + i, z: 0, from: { o: 0 }, svg: brace(B.x0, B.x0 + q.w, q.y + 36, -0.5) });
        } else node(q, rect(-q.w / 2, -35, q.w, 70, 14, c, { st: 4.5 }), { s: 38 });
        if (s.hands === 'draw')
          nodes.push({
            k: 'grip' + i,
            x: B.x0 + q.w,
            y: q.y,
            z: 3,
            on: 'slide',
            id: 'grip' + i,
            hit: [36, 36],
            svg: circle(0, 0, 21, SUN, { st: 4 }) + path('M-7 -6l-6 6 6 6M7 -6l6 6-6 6', 'none', { st: 4 }),
          });
      });
      const d = B.L.find((q) => q.id === 'diff');
      if (d) node(d, rect(d.from - d.x, -33, Math.max(4, d.to - d.from), 66, 14, 'rgba(255,255,255,.6)', { sc: RED, dash: '9 7', st: 4 }), { s: 34 });
    }
    let h = B.h;
    if (s.hands === 'fit') {
      s.chips.forEach((t, i) => {
        const at = s.used.findIndex((u) => u && u[0] === i);
        if (at >= 0) return;
        nodes.push({
          k: 'chip' + i,
          p: 'chip',
          x: 320 + (i - (s.chips.length - 1) / 2) * 112,
          y: h + 40,
          z: 5,
          on: 'carry',
          id: 'chip' + i,
          hit: [48, 32],
          svg: knob(show(t), SUN, { w: 98, h: 64, s: 32 }),
        });
      });
      h += 84;
    }
    return { w: 640, h, nodes, gone: Object.fromEntries(span(6, (i) => ['chip' + i, { s: 0.3, hold: 0 }])), alt: `bar model, ${s.type}` };
  },
  act(s, e) {
    const B = barSlots(s),
      id = String(e.id);
    if (s.hands === 'draw' && id.startsWith('grip') && (e.type === 'slide' || e.type === 'end')) {
      const i = +id.slice(4),
        v = clamp(Math.round(((e.x - B.x0) / B.full) * B.mx), 0, s.max || B.mx),
        rows = s.rows.map((r, q) => (q === i ? { ...r, v } : r));
      if (e.type === 'slide' && rows[i].v === s.rows[i].v) return null;
      return { ...s, max: s.max || B.mx, rows };
    }
    if (s.hands !== 'fit') return null;
    const put = (slot, v) => {
      const q = { ...s };
      if (slot === 'total' || slot === 'diff' || slot === 'each') q[slot] = v;
      else if (slot === 'g') q.gv = v;
      else if (slot.startsWith('part')) {
        q.parts = s.parts.slice();
        q.parts[+slot.slice(4)] = v;
      } else q.rows = s.rows.map((r, i) => (i === +slot.slice(3) ? { ...r, v } : r));
      return q;
    };
    if (id.startsWith('slot:')) {
      const slot = id.slice(5),
        u = s.used.find((q) => q[1] === slot);
      return u ? { ...put(slot, null), used: s.used.filter((q) => q !== u) } : null;
    }
    if (!id.startsWith('chip')) return null;
    const i = +id.slice(4);
    let to = null;
    if (e.type === 'tap') to = B.L.find((q) => q.v === null)?.id;
    else {
      let d = 1e9;
      for (const q of B.L)
        if (q.v === null || s.used.some((u) => u[1] === q.id)) {
          const k = Math.max(Math.abs(e.x - q.x) - q.w / 2, Math.abs(e.y - q.y) - q.h / 2, 0);
          if (k < d && k < 46) {
            d = k;
            to = q.id;
          }
        }
    }
    if (!to) return null;
    const q = put(to, s.chips[i]);
    return { ...q, used: [...s.used.filter((u) => u[1] !== to), [i, to]] };
  },
  read(s) {
    const o = {};
    if (s.type === 'parts') {
      o.total = s.total ?? null;
      o.parts = s.parts;
      o.sorted = s.parts.map(String).sort();
    } else if (s.type === 'equal') {
      o.total = s.total;
      o.each = s.each ?? null;
      o.g = s.ghide ? (s.gv ?? null) : s.g;
    } else {
      o.rows = s.rows.map((r) => r.v);
      if (s.diff !== undefined) o.diff = s.diff;
    }
    return o;
  },
});

// ---------- fbar: fraction bars ----------
const onOf = (b) => b.on || span(Math.min(b.n, 200), (i) => i);
const wholesOf = (l) => Math.max(1, ...l.map((b) => Math.ceil(b.n / b.d - 1e-9)), ...l.map((b) => b.of || 1));
kind('fbar', {
  about: 'Fraction bars stacked on top of each other, all with the same size whole, so fractions can be compared, matched, added and taken away.',
  fields: {
    bars: '1 to 5 bars, like [{"n":3,"d":4}]. n shaded parts out of d. More: c colour, t a label, segs [2,1] to show 2 parts and 1 part in two colours, cross how many shaded parts are crossed out, of how many wholes to draw',
    nolab: 'true hides the fraction next to the bars',
    dash: 'true draws a line down from the end of the first bar, to compare',
  },
  hands: {
    shade: 'tap the parts of the last bar to colour them',
    cut: 'the plus and minus buttons cut the last bar into more or fewer parts',
    both: 'cut it, then colour it',
  },
  state: '{ n, d (of the last bar), bars: [{n, d}] }',
  parts: 'b0 is the first bar, b1 the second',
  ex: {
    k: 'fbar',
    bars: [
      { n: 3, d: 4 },
      { n: 5, d: 8 },
    ],
  },
  exs: [
    { k: 'fbar', bars: [{ n: 3, d: 5, segs: [2, 1] }] },
    { k: 'fbar', bars: [{ n: 7, d: 4 }] },
  ],
  exh: { k: 'fbar', bars: [{ n: 0, d: 1 }], hands: 'both' },
  check(s, bad) {
    if (!Array.isArray(s.bars) || !s.bars.length || s.bars.length > 5) return bad('bars must be 1 to 5 bars');
    for (const b of s.bars) {
      if (!b || !isInt(b.d, 1, 24) || !isInt(b.n, 0, b.d * 4)) return bad('a bar needs n and d: d from 1 to 24, n not more than 4 wholes');
      if (b.segs != null && (!Array.isArray(b.segs) || b.segs.reduce((a, v) => a + v, 0) !== b.n)) bad('segs must add up to n');
      if (b.cross != null && !isInt(b.cross, 0, b.n)) bad('cross must be 0 to n');
      if (b.of != null && !isInt(b.of, 1, 4)) bad('of must be 1 to 4');
    }
  },
  draw(s) {
    const W = wholesOf(s.bars),
      lab = !s.nolab,
      x0 = lab ? 96 : 20,
      full = (620 - x0 - (W - 1) * 10) / W,
      nb = s.bars.length,
      bh = nb === 1 ? 104 : nb === 2 ? 84 : nb === 3 ? 70 : 54,
      gap = nb > 3 ? 14 : 20,
      nodes = [];
    s.bars.forEach((b, i) => {
      const y = 12 + i * (bh + gap) + bh / 2,
        on = onOf(b),
        pw = full / b.d,
        last = i === nb - 1,
        act = s.hands && last,
        base = col(b.c, i);
      if (lab)
        nodes.push({ k: 'lab' + i, x: 46, y, z: 1, svg: txt(0, 0, b.t || (act && !on.length ? '?' : `${on.length}/${b.d}`), { s: 34, max: 80 }) });
      for (let w = 0; w < Math.max(W === 1 ? 1 : Math.ceil(b.n / b.d - 1e-9) || 1, b.of || 1); w++) {
        nodes.push({ k: `b${i}w${w}`, x: x0 + w * (full + 10), y, z: 0, from: { o: 0 }, svg: rect(0, -bh / 2, full, bh, 12, WHITE, { st: 4.5 }) });
        for (let j = 0; j < b.d; j++) {
          const id = w * b.d + j,
            sh = on.includes(id),
            seg = b.segs ? b.segs.findIndex((_, q) => id < b.segs.slice(0, q + 1).reduce((a, v) => a + v, 0)) : 0,
            c = seg > 0 ? [PINK, HUN, THO][(seg - 1) % 3] : base,
            off = b.cross && sh && on.indexOf(id) >= on.length - b.cross;
          nodes.push({
            k: `b${i}p${id}`,
            x: x0 + w * (full + 10) + (j + 0.5) * pw,
            y,
            z: 1,
            from: { o: 0, s: 1 },
            delay: sh ? on.indexOf(id) * 60 : 0,
            on: act && s.hands !== 'cut' ? 'tap' : null,
            id: 'p' + id,
            hit: [pw / 2, bh / 2],
            svg:
              rect(-pw / 2 + 1, -bh / 2 + 1, pw - 2, bh - 2, 10, sh ? c : 'rgba(255,255,255,.01)', { st: 3.5 }) +
              (sh
                ? `<rect x="${-pw / 2 + 6}" y="${-bh / 2 + 7}" width="${Math.max(2, pw - 12)}" height="${bh * 0.13}" rx="4" fill="#fff" opacity=".5"/>`
                : '') +
              (off ? cross(0, 0, Math.min(18, pw * 0.3)) : ''),
          });
        }
      }
    });
    if (s.dash) {
      const b = s.bars[0],
        v = onOf(b).length / b.d,
        x = x0 + v * full + Math.max(0, Math.ceil(v) - 1) * 10;
      nodes.push({ k: 'dash', x, y: 0, z: 3, svg: line(0, 4, 0, 14 + nb * (bh + gap), { c: RED, w: 4, dash: '9 8' }) });
    }
    let h = 12 + nb * (bh + gap) + (nb === 1 ? 10 : 0);
    if (s.hands === 'cut' || s.hands === 'both') {
      nodes.push(
        { k: 'less', x: 230, y: h + 34, z: 3, on: 'tap', id: 'less', hit: [80, 32], svg: knob('fewer', '#ffb0cf', { w: 150, h: 62 }) },
        { k: 'more', x: 410, y: h + 34, z: 3, on: 'tap', id: 'more', hit: [80, 32], svg: knob('cut more', SUN, { w: 170, h: 62 }) },
      );
      h += 72;
    }
    return { w: 640, h: Math.max(100, h), nodes, alt: s.bars.map((b) => `${onOf(b).length} of ${b.d} parts`).join(', ') };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const bars = s.bars.slice(),
      i = bars.length - 1,
      b = { ...bars[i] },
      id = String(e.id);
    if (id === 'more' || id === 'less') {
      const d = b.d + (id === 'more' ? 1 : -1);
      if (d < 1 || d > 12) return null;
      bars[i] = { ...b, d, n: 0, on: [] };
      e.sfx = 'crate';
      return { ...s, bars };
    }
    if (id[0] !== 'p') return null;
    const p = +id.slice(1),
      on = onOf(b);
    b.on = on.includes(p) ? on.filter((q) => q !== p) : [...on, p];
    b.n = b.on.length;
    e.sfx = 'pop';
    bars[i] = b;
    return { ...s, bars };
  },
  read: (s) => {
    const l = s.bars.map((b) => ({ n: onOf(b).length, d: b.d }));
    return { n: l.at(-1).n, d: l.at(-1).d, bars: l };
  },
});

// ---------- fcircle: fraction circles and pizzas ----------
const wedge = (r, a, b) =>
  b - a > 6.28
    ? `M0 ${-r}A${r} ${r} 0 1 1 -0.01 ${-r}z`
    : `M0 0L${round(Math.sin(a) * r, 100)} ${round(-Math.cos(a) * r, 100)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${round(Math.sin(b) * r, 100)} ${round(-Math.cos(b) * r, 100)}z`;
kind('fcircle', {
  about: 'Fraction circles, or pizzas, cut into equal parts. Good for halves, thirds, fourths and mixed numbers.',
  fields: {
    list: '1 to 4 circles, like [{"n":3,"d":4}] (needed). c is a colour',
    pizza: 'true draws them as pizzas',
    nolab: 'true hides the fraction under them',
    uneven: 'true cuts the parts badly, not equal (a mistake to spot)',
  },
  hands: { shade: 'tap the parts to colour them', both: 'cut it into parts, then colour them' },
  state: '{ n, d (all shaded parts, all the same size), list }',
  parts: 'c0 is the first circle',
  ex: { k: 'fcircle', list: [{ n: 3, d: 4 }] },
  exs: [
    {
      k: 'fcircle',
      pizza: true,
      list: [
        { n: 4, d: 4 },
        { n: 3, d: 4 },
      ],
    },
  ],
  exh: { k: 'fcircle', list: [{ n: 0, d: 6 }], hands: 'shade' },
  check(s, bad) {
    if (!Array.isArray(s.list) || !s.list.length || s.list.length > 4 || !s.list.every((q) => q && isInt(q.d, 1, 12) && isInt(q.n, 0, q.d)))
      bad('list must be 1 to 4 circles with d from 1 to 12 and n from 0 to d');
  },
  draw(s) {
    const m = s.list.length,
      r = m === 1 ? 128 : m === 2 ? 116 : m === 3 ? 94 : 72,
      cy = r + 12,
      nodes = [];
    let h = cy + r + 12;
    s.list.forEach((q, i) => {
      const x = 320 + (i - (m - 1) / 2) * ((640 / m) * (m === 2 ? 0.86 : 1)),
        on = onOf(q),
        base = s.pizza ? '#ffd257' : col(q.c, i + 1);
      nodes.push({ k: `c${i}bg`, x, y: cy, z: 0, from: { o: 0 }, svg: circle(0, 0, r, s.pizza ? '#e2a055' : WHITE, { st: 5 }) });
      const cut = (j) =>
        s.uneven && q.d > 1
          ? [0, ...span(q.d - 1, (k) => (k + 1) / q.d + ((k % 2 ? 0.07 : -0.11) * 2) / q.d ** 0.5), 1][j] * 6.2832
          : (j / q.d) * 6.2832;
      for (let j = 0; j < q.d; j++) {
        const sh = on.includes(j),
          a = cut(j),
          b = cut(j + 1),
          mid = (a + b) / 2,
          rr = s.pizza ? r * 0.88 : r - 1,
          dot = (k, t) => circle(Math.sin(mid + t) * rr * k, -Math.cos(mid + t) * rr * k, r * 0.075, '#ff5a3c', { st: 0 });
        nodes.push({
          k: `c${i}p${j}`,
          x,
          y: cy,
          z: 1,
          from: { o: 0, s: 1 },
          delay: j * 50,
          on: s.hands ? 'tap' : null,
          id: `c${i}p${j}`,
          hit: [0, 0],
          svg:
            path(wedge(rr, a, b), sh ? base : s.pizza ? '#fff6e2' : 'rgba(255,255,255,.01)', { st: 4 }) +
            (sh && s.pizza ? dot(0.62, 0.12) + (q.d < 7 ? dot(0.78, -0.2) + dot(0.42, -0.08) : '') : ''),
        });
      }
      if (!s.nolab) nodes.push({ k: 'l' + i, x, y: h + 22, z: 2, svg: txt(0, 0, on.length || !s.hands ? `${on.length}/${q.d}` : '?', { s: 34 }) });
    });
    if (!s.nolab) h += 54;
    if (s.hands === 'both') {
      nodes.push(
        { k: 'less', x: 230, y: h + 34, z: 3, on: 'tap', id: 'less', hit: [80, 32], svg: knob('fewer', '#ffb0cf', { w: 150, h: 62 }) },
        { k: 'more', x: 410, y: h + 34, z: 3, on: 'tap', id: 'more', hit: [80, 32], svg: knob('cut more', SUN, { w: 170, h: 62 }) },
      );
      h += 72;
    }
    return { w: 640, h, nodes, alt: s.list.map((q) => `${onOf(q).length} of ${q.d} parts`).join(', ') };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const id = String(e.id);
    if (id === 'more' || id === 'less') {
      const d = s.list[0].d + (id === 'more' ? 1 : -1);
      if (d < 1 || d > 12) return null;
      e.sfx = 'crate';
      return { ...s, list: s.list.map((q) => ({ ...q, d, n: 0, on: [] })) };
    }
    const m = /^c(\d)p(\d+)$/.exec(id);
    if (!m) return null;
    const i = +m[1],
      j = +m[2],
      list = s.list.slice(),
      on = onOf(list[i]),
      nx = on.includes(j) ? on.filter((q) => q !== j) : [...on, j];
    list[i] = { ...list[i], on: nx, n: nx.length };
    e.sfx = 'pop';
    return { ...s, list };
  },
  read: (s) => ({ n: s.list.reduce((a, q) => a + onOf(q).length, 0), d: s.list[0].d, list: s.list.map((q) => ({ n: onOf(q).length, d: q.d })) }),
});

// ---------- array: rows and columns, tiles, area model ----------
const sum = (l) => l.reduce((a, b) => a + b, 0);
function arrSize(s) {
  if (s.hands === 'size') {
    const u = s.max > 10 ? 25 : 30;
    return { u, w: u * s.c, h: u * s.r, x0: 320 - (u * (s.max || 10)) / 2, y0: 16 };
  } // the corner stays under his finger
  const pad = s.sides ? 46 : 16,
    u = Math.min(
      s.as === 'dots' ? 58 : 52,
      (640 - pad * 2 - (s.hands ? 30 : 0) - (s.nums ? 60 : 0)) / Math.max(s.c, 1),
      (s.sides ? 262 : s.tags ? 270 : 300) / Math.max(s.r, 1),
    );
  const w = u * s.c,
    h = u * s.r;
  return { u, w, h, x0: (640 - w) / 2 + (s.sides ? 18 : 0) - (s.nums ? 26 : 0), y0: s.sides ? 48 : 14 };
}
const cellsOf = (rects) => rects.flatMap(([x, y, w, h], i) => span(w * h, (q) => [x + (q % w), y + Math.floor(q / w), i]));
kind('array', {
  about:
    'Rows and columns. dots: things in rows. tiles: square tiles for area. area: a box cut into parts for multiplying big numbers (partial products). frac: one whole cut both ways, for a fraction of a fraction.',
  fields: {
    as: 'dots (normal), tiles, area or frac',
    r: 'rows, 1 to 12 (tiles to 20)',
    c: 'columns, 1 to 12 (tiles to 20)',
    thing: `for dots: ${thingNames.slice(0, 8).join(', ')}, ...`,
    shown: 'how many rows are out so far',
    nums: 'true writes the running total after each row',
    cutc: 'draw a cut after this many columns',
    cutr: 'draw a cut after this many rows',
    sides: 'words on the top side and the left side, like ["6 ft","4 ft"]',
    rects: 'for tiles: 1 to 3 boxes [x, y, wide, tall] that make one shape, for L shapes. With tags up to 9 boxes, for shapes that grow',
    tags: 'with rects: names under the shapes, a list like [[1, "shape 1"]], the first number is how many squares from the left',
    mark: 'with tags: numbers of the boxes that are blue, from 0',
    blankin: 'for tiles: true hides the tiles inside, only the outline',
    rows: 'for area: the parts of the left number, like [20, 4] or [2, "1/2"]. For frac: [shaded, parts]',
    cols: 'for area: the parts of the top number, like [30, 6] or [3, "1/4"]. For frac: [shaded, parts]',
    prods: 'for area: what is written in the boxes, a list of rows, null for empty, leave out for the right products',
    hide: 'for area: true shows ? in every box',
    max: 'for hands size: the most rows and columns, 10 or 12',
  },
  hands: { size: 'drag the corner to choose rows and columns', cut: 'drag the cut line', fill: 'for area: type the product of every box' },
  state: '{ r, c, total, cutc }',
  parts: 'row0 is the first row, cut, box',
  ex: { k: 'array', r: 3, c: 5, thing: 'star' },
  exs: [
    { k: 'array', as: 'tiles', r: 4, c: 7, sides: ['7 ft', '4 ft'] },
    { k: 'array', as: 'area', rows: [20, 4], cols: [30, 6] },
    { k: 'array', as: 'frac', rows: [2, 3], cols: [3, 4] },
    {
      k: 'array',
      as: 'tiles',
      rects: [
        [0, 0, 6, 2],
        [0, 2, 3, 3],
      ],
    },
    { k: 'array', r: 7, c: 8, cutc: 5, nums: true },
  ],
  exh: { k: 'array', as: 'tiles', r: 1, c: 1, hands: 'size' },
  check(s, bad) {
    const as = s.as ?? 'dots';
    if (!['dots', 'tiles', 'area', 'frac'].includes(as)) return bad('as must be dots, tiles, area or frac');
    if (s.thing != null && !isThing(s.thing)) bad('unknown thing');
    if (as === 'area') {
      for (const f of ['rows', 'cols'])
        if (!Array.isArray(s[f]) || !s[f].length || s[f].length > 4 || !s[f].every((v) => isNum(v, 0, 9999) || /^\d\/\d\d?$/.test(v)))
          return bad(`${f} must be 1 to 4 numbers`);
      if (
        s.prods != null &&
        (!Array.isArray(s.prods) || s.prods.length !== s.rows.length || !s.prods.every((r) => Array.isArray(r) && r.length === s.cols.length))
      )
        bad('prods must be a list of rows that fits');
    } else if (as === 'frac') {
      for (const f of ['rows', 'cols'])
        if (!Array.isArray(s[f]) || s[f].length !== 2 || !isInt(s[f][1], 1, 12) || !isInt(s[f][0], 0, s[f][1]))
          return bad(`${f} must be [shaded, parts] with 12 parts at most`);
    } else if (s.rects != null) {
      if (as !== 'tiles') bad('rects are for tiles');
      if (
        !Array.isArray(s.rects) ||
        !s.rects.length ||
        s.rects.length > (s.tags ? 9 : 3) ||
        !s.rects.every(
          (q) =>
            Array.isArray(q) &&
            q.length === 4 &&
            isInt(q[0], 0, 19) &&
            isInt(q[1], 0, 11) &&
            isInt(q[2], 1, 20) &&
            isInt(q[3], 1, 12) &&
            q[0] + q[2] <= 20 &&
            q[1] + q[3] <= 12,
        )
      )
        bad('rects must be 1 to 3 boxes [x, y, wide, tall] inside 20 by 12, with tags up to 9');
      if (s.tags != null && (!Array.isArray(s.tags) || !s.tags.every((t) => Array.isArray(t) && isNum(t[0], 0, 20) && typeof t[1] === 'string')))
        bad('tags must be a list like [[1, "shape 1"]]');
    } else {
      const m = as === 'dots' ? 12 : 20;
      if (!isInt(s.r, 1, m) || !isInt(s.c, 1, m)) bad(`r and c must be 1 to ${m}`);
      if (s.cutc != null && !isInt(s.cutc, 0, s.c)) bad('cutc must be 0 to c');
      if (s.cutr != null && !isInt(s.cutr, 0, s.r)) bad('cutr must be 0 to r');
      if (s.shown != null && !isInt(s.shown, 0, s.r)) bad('shown must be 0 to r');
      if (s.r > 12 && s.hands) bad('12 rows at most to touch');
    }
    if (s.sides != null && (!Array.isArray(s.sides) || s.sides.length > 4 || !s.sides.every((t) => typeof t === 'string' && t.length <= 10)))
      bad('sides must be short words');
    if (s.hands === 'fill' && as !== 'area') bad('fill is for area');
    if ((s.hands === 'size' || s.hands === 'cut') && (as === 'area' || as === 'frac' || s.rects)) bad('size and cut are for dots and tiles');
  },
  blanks: (s) => (s.as === 'area' ? s.rows.length * s.cols.length : 0),
  maxLen: () => 7,
  norm(s) {
    const as = s.as || 'dots',
      q = { fill: [], at: 0, thing: 'block', ...s, as };
    if (s.rects) {
      q.c = Math.max(...s.rects.map((r) => r[0] + r[2]));
      q.r = Math.max(...s.rects.map((r) => r[1] + r[3]));
    }
    q.shown = s.shown ?? q.r;
    return q;
  },
  draw(s) {
    const nodes = [];
    if (s.as === 'area') {
      const W = 520,
        H = s.rows.length === 1 ? 130 : s.rows.length === 2 ? 220 : 280,
        val = (v) => (typeof v === 'number' ? v : v.split('/')[0] / v.split('/')[1]),
        ws = s.cols.map((v) => Math.sqrt(val(v) + 1)),
        hs = s.rows.map((v) => Math.sqrt(val(v) + 1)),
        minW = 96,
        minH = 58,
        cw = ws.map((v) => minW + ((W - minW * ws.length) * v) / sum(ws)),
        ch = hs.map((v) => minH + ((H - minH * hs.length) * v) / sum(hs)),
        y0 = 56;
      let y = y0,
        b = 0;
      let x = 104;
      s.cols.forEach((v, j) => {
        nodes.push({
          k: 'ct' + j,
          x: x + cw[j] / 2,
          y: typeof v === 'string' ? 25 : 28,
          z: 1,
          svg: txt(0, 0, commas(v), { s: typeof v === 'string' ? 32 : 38, c: '#1463b8' }),
        });
        x += cw[j];
      });
      s.rows.forEach((rv, i) => {
        x = 104;
        nodes.push({ k: 'rt' + i, x: 88, y: y + ch[i] / 2, z: 1, svg: txt(0, 0, commas(rv), { s: 38, a: 'end', c: '#1463b8', max: 84 }) });
        s.cols.forEach((cv, j) => {
          const n = b++,
            v = s.prods ? s.prods[i][j] : round(val(rv) * val(cv)),
            w = cw[j],
            h = ch[i];
          nodes.push({
            k: `a${i}_${j}`,
            p: 'box',
            x: x + w / 2,
            y: y + h / 2,
            z: 0,
            delay: n * 200,
            on: s.hands ? 'tap' : null,
            id: 'blank:' + n,
            hit: [w / 2, h / 2],
            svg:
              rect(
                -w / 2,
                -h / 2,
                w,
                h,
                4,
                ['#ffd9a0', '#bfe3ff', '#c5f2cf', '#ffc9df', '#dccbff', '#fff0b0', '#c2f0ec', '#ffd0c0'][(i * s.cols.length + j) % 8],
                { st: 4.5 },
              ) +
              (s.hands
                ? blank(s.fill[n], Math.min(150, w - 14), Math.min(62, h - 10), s.at === n)
                : txt(0, 0, s.hide || v == null ? '?' : commas(v), { s: 38, max: w - 14, c: s.hide || v == null ? '#d0303f' : INK })),
          });
          x += w;
        });
        y += ch[i];
      });
      return { w: 640, h: y + 12, nodes, alt: 'area model' };
    }
    if (s.as === 'frac') {
      const [a, n] = s.rows,
        [c, d] = s.cols,
        S = 300,
        x0 = 170,
        y0 = 12;
      nodes.push(
        { k: 'sq', z: 0, from: { o: 0 }, svg: rect(x0, y0, S, S, 8, WHITE, { st: 5 }) },
        { k: 'cs', p: 'cols', x: x0, y: y0, z: 1, from: { o: 0, s: 1 }, svg: rect(0, 0, (S * c) / d, S, 6, 'rgba(58,160,255,.42)', { st: 0 }) },
        {
          k: 'rs',
          p: 'rows',
          x: x0,
          y: y0,
          z: 1,
          from: { o: 0, s: 1 },
          delay: 500,
          svg: rect(0, 0, S, (S * a) / n, 6, 'rgba(255,163,33,.42)', { st: 0 }),
        },
        {
          k: 'both',
          p: 'both',
          x: x0,
          y: y0,
          z: 2,
          from: { o: 0, s: 1 },
          delay: 950,
          svg: rect(1, 1, (S * c) / d - 2, (S * a) / n - 2, 6, 'rgba(46,170,90,.75)', { st: 5 }),
        },
        {
          k: 'gr',
          x: x0,
          y: y0,
          z: 3,
          from: { o: 0, s: 1 },
          svg: `<path d="${span(n - 1, (i) => `M0 ${(S * (i + 1)) / n}h${S}`).join('')}${span(d - 1, (i) => `M${(S * (i + 1)) / d} 0v${S}`).join('')}" stroke="${INK}" stroke-width="3.5"/>`,
        },
        { k: 'rl', x: 130, y: y0 + (S * a) / n / 2, z: 3, svg: txt(0, 0, `${a}/${n}`, { s: 40, c: '#a85b00' }) },
        { k: 'cl', x: x0 + (S * c) / d / 2, y: y0 + S + 36, z: 3, svg: txt(0, 0, `${c}/${d}`, { s: 40, c: '#1463b8' }) },
      );
      return { w: 640, h: S + 82, nodes, alt: `${a}/${n} of ${c}/${d}` };
    }
    const P = arrSize(s),
      { u, x0, y0 } = P;
    if (s.as === 'tiles') {
      const cells = s.rects ? cellsOf(s.rects) : span(s.r * s.c, (i) => [i % s.c, Math.floor(i / s.c), 0]).filter((q) => q[1] < s.shown);
      if (!s.blankin)
        cells.forEach(([x, y, i]) => {
          const second = s.tags ? (s.mark || []).includes(i) : s.rects ? i % 2 : s.cutc && x >= s.cutc ? 1 : s.cutr && y >= s.cutr ? 1 : 0;
          nodes.push({
            k: `t${x}_${y}`,
            p: 'row' + y,
            x: x0 + (x + 0.5) * u,
            y: y0 + (y + 0.5) * u,
            z: 0,
            delay: s.hands ? 0 : (x + y) * 25,
            svg: rect(
              -u / 2 + 1.5,
              -u / 2 + 1.5,
              u - 3,
              u - 3,
              Math.min(8, u * 0.2),
              i === 2 && !s.tags ? '#c5f2cf' : second ? '#bfe3ff' : '#ffd9a0',
              { st: u < 24 ? 2 : 3 },
            ),
          });
        });
      else
        nodes.push({
          k: 'out',
          z: 0,
          from: { o: 0 },
          svg: s.rects
            ? s.rects.map(([x, y, w, h]) => rect(x0 + x * u, y0 + y * u, w * u, h * u, 3, '#ffe6bf', { st: 5 })).join('') +
              s.rects.map(([x, y, w, h]) => rect(x0 + x * u + 2.5, y0 + y * u + 2.5, w * u - 5, h * u - 5, 1, '#ffe6bf', { st: 0 })).join('')
            : rect(x0, y0, P.w, P.h, 6, '#ffe6bf', { st: 5 }),
        });
    } else
      for (let i = 0; i < s.shown; i++) {
        nodes.push({
          k: 'rw' + i,
          p: 'row' + i,
          x: x0 - 6,
          y: y0 + i * u + u / 2,
          z: 0,
          from: { o: 0 },
          delay: i * 90,
          svg: rect(0, -u / 2 + 2, P.w + 12, u - 4, u * 0.4, i % 2 ? '#e4f1ff' : '#fff0d9', { st: 0 }),
        });
        for (let j = 0; j < s.c; j++)
          nodes.push({
            k: `d${i}_${j}`,
            p: 'row' + i,
            x: x0 + (j + 0.5) * u,
            y: y0 + (i + 0.5) * u,
            z: 1,
            delay: s.hands ? 0 : i * 110 + j * 18,
            svg: thing(s.thing, u * 0.86),
          });
      }
    if (s.nums)
      for (let i = 0; i < s.shown; i++)
        nodes.push({
          k: 'sum' + i,
          x: x0 + P.w + 40,
          y: y0 + (i + 0.5) * u,
          z: 2,
          delay: i * 110 + 200,
          svg: txt(0, 0, (i + 1) * s.c, { s: Math.min(32, u * 0.8), c: i === s.shown - 1 ? '#d0303f' : '#59617d' }),
        });
    if ((s.cutc && s.cutc < s.c) || s.hands === 'cut')
      nodes.push({
        k: 'cut',
        p: 'cut',
        x: x0 + (s.cutc || 0) * u,
        y: y0 - 6,
        z: 3,
        on: s.hands === 'cut' ? 'slide' : null,
        id: 'cut',
        hit: [40, P.h],
        svg:
          line(0, 0, 0, P.h + 12, { c: RED, w: 6, dash: '10 9' }) +
          (s.hands === 'cut'
            ? circle(0, P.h / 2, 20, SUN, { st: 4 }) + path(`M-6 ${P.h / 2 - 6}l-6 6 6 6M6 ${P.h / 2 - 6}l6 6-6 6`, 'none', { st: 4 })
            : ''),
      });
    if (s.cutr && s.cutr < s.r)
      nodes.push({ k: 'cutr', p: 'cut', x: x0 - 8, y: y0 + s.cutr * u, z: 3, svg: line(0, 0, P.w + 16, 0, { c: RED, w: 6, dash: '10 9' }) });
    (s.tags || []).forEach(([x, t], i) =>
      nodes.push({ k: 'tag' + i, p: 'side', x: x0 + x * u, y: y0 + P.h + 24, z: 3, svg: txt(0, 0, t, { s: 26, c: '#1463b8' }) }),
    );
    if (s.sides) {
      const [t, l, b, r] = s.sides,
        S = (q, k, x, y) => q && nodes.push({ k, p: 'side', x, y, z: 3, svg: txt(0, 0, q, { s: 28, c: /\?/.test(q) ? '#d0303f' : '#1463b8' }) });
      S(t, 'st', x0 + P.w / 2, y0 - 24);
      S(l, 'sl', x0 - 12 - textW(l, 28) / 2, y0 + P.h / 2);
      // under an L shape the label belongs to the lowest piece
      const low = s.rects?.reduce((a, q) => (q[1] + q[3] > a[1] + a[3] ? q : a));
      S(b, 'sb', low ? x0 + (low[0] + low[2] / 2) * u : x0 + P.w / 2, y0 + P.h + 24);
      S(r, 'sr', x0 + P.w + 12 + textW(r || '', 28) / 2, y0 + P.h / 2);
    }
    if (s.hands === 'size')
      nodes.push(
        {
          k: 'lim',
          z: 0,
          from: { o: 1 },
          svg: rect(x0 - 6, y0 - 6, u * (s.max || 10) + 12, u * (s.max || 10) + 12, 12, 'none', { sc: '#c9d3e6', dash: '8 8', st: 3 }),
        },
        {
          k: 'grip',
          x: x0 + P.w + 12,
          y: y0 + P.h + 12,
          z: 4,
          on: 'slide',
          id: 'grip',
          hit: [44, 44],
          svg: circle(0, 0, 22, SUN, { st: 4 }) + path('M-8 -8L8 8M8 -1V8H-1M-8 1V-8H1', 'none', { st: 4 }),
        },
        { k: 'szt', x: 560, y: 24, z: 4, svg: txt(0, 0, `${s.r} × ${s.c}`, { s: 32, c: '#59617d' }) },
      );
    return {
      w: 640,
      h: Math.max(100, s.hands === 'size' ? 330 : y0 + P.h + (s.sides?.[2] ? 46 : 16) + (s.hands ? 8 : 0)),
      nodes,
      alt: s.rects ? 'a shape made of tiles' : `${s.r} rows of ${s.c}`,
    };
  },
  bg: (s) => (s.hands === 'size' || s.hands === 'cut' ? 'slide' : null),
  act(s, e) {
    if (e.type !== 'slide' && e.type !== 'end') return null;
    if (s.hands === 'cut') {
      const P = arrSize(s),
        v = clamp(Math.round((e.x - P.x0) / P.u), 0, s.c);
      return v === (s.cutc || 0) && e.type === 'slide' ? null : { ...s, cutc: v };
    }
    if (s.hands !== 'size') return null;
    const m = s.max || 10,
      P = arrSize(s),
      c = clamp(Math.round((e.x - P.x0) / P.u), 1, m),
      r = clamp(Math.round((e.y - P.y0) / P.u), 1, m);
    return r === s.r && c === s.c && e.type === 'slide' ? null : { ...s, r, c, shown: r };
  },
  read: (s) =>
    s.as === 'area'
      ? { total: sum(s.rows) * sum(s.cols) }
      : s.as === 'frac'
        ? {}
        : { r: s.r, c: s.c, total: s.rects ? new Set(cellsOf(s.rects).map((q) => q[0] + ',' + q[1])).size : s.r * s.c, cutc: s.cutc || 0 },
});
