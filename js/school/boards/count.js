// count.js: ten frames, equal groups, scenes to count, the hundred chart, and number cards.
import {
  kind,
  INK,
  LINE,
  WHITE,
  ONE,
  TEN,
  RED,
  SUN,
  SOFT,
  CYCLE,
  col,
  isInt,
  span,
  clamp,
  txt,
  textW,
  rect,
  circle,
  path,
  cube,
  cross,
  shade,
} from './kit.js';
import { isThing, thing, thingNames } from './things.js';
const things = `one of: ${thingNames.join(', ')}`;
const okThing = (s, bad) => {
  if (s.thing != null && !isThing(s.thing)) bad(`thing must be ${things}`);
};

// ---------- tens: ten frames ----------
const TF = { 1: [80, 1], 2: [56, 2], 3: [46, 2], 4: [46, 2] };
function tenPlace(s) {
  const f = s.frames,
    [u, per] = s.five ? [84, 1] : TF[f],
    fw = u * 5,
    fh = u * (s.five ? 1 : 2),
    gap = 26,
    rows = Math.ceil(f / per),
    W = 640,
    y0 = 24,
    x0 = (i) => (W - Math.min(per, f - Math.floor(i / per) * per) * (fw + gap) + gap) / 2 + (i % per) * (fw + gap),
    yy = (i) => y0 + Math.floor(i / per) * (fh + gap);
  return {
    u,
    fw,
    fh,
    x0,
    yy,
    cap: s.five ? 5 : 10,
    bottom: y0 + rows * (fh + gap) - gap,
    slot(i) {
      const c = s.five ? 5 : 10,
        q = Math.floor(i / c),
        k = i % c;
      return [x0(q) + ((k % 5) + 0.5) * u, yy(q) + (Math.floor(k / 5) + 0.5) * u];
    },
  };
}
kind('tens', {
  about: 'Ten frames. Fast to see 5 and 10. Good for making a ten, adding and taking away to 20, and teen numbers.',
  fields: {
    n: 'how many counters are in the frames, 0 to 40 (needed)',
    b: 'how many of those are the second colour (the last ones)',
    loose: 'counters waiting under the frame, 0 to 10. Raise n and lower loose by the same number to see them hop in',
    cross: 'how many are crossed out (the last ones)',
    frames: 'how many frames to show, 1 to 4',
    five: 'true for one row of five',
    ghost: 'how many empty boxes get a dashed ring after the counters',
    thing: `draw things, not blocks: ${things}`,
  },
  hands: {
    make: 'tap an empty box to add one, tap a counter to take one out',
    fill: 'drag or tap the loose counters into the frame',
    cross: 'tap counters to cross them out',
  },
  state: '{ n, loose, cross, left (n minus cross), empty (boxes still free) }',
  parts: 'first (first colour), second, loose, frame',
  ex: { k: 'tens', n: 8, loose: 5 },
  exs: [
    { k: 'tens', n: 13, b: 5, cap: '8 + 5 = 13' },
    { k: 'tens', n: 12, cross: 4 },
  ],
  exh: { k: 'tens', n: 0, frames: 1, hands: 'make' },
  check(s, bad) {
    if (!isInt(s.n, 0, 40)) bad('n must be a whole number from 0 to 40');
    for (const f of ['b', 'cross', 'ghost'])
      if (s[f] != null && !isInt(s[f], 0, f === 'ghost' ? 40 : s.n)) bad(`${f} must be a whole number from 0 to n`);
    if (s.loose != null && !isInt(s.loose, 0, 10)) bad('loose must be 0 to 10');
    if (s.frames != null && !isInt(s.frames, 1, 4)) bad('frames must be 1 to 4');
    if (s.five && s.n > 5) bad('five holds 5 at most');
    okThing(s, bad);
  },
  norm(s) {
    const need = Math.ceil((s.n + (s.loose || 0) * (s.hands === 'fill' ? 1 : 0)) / 10) || 1;
    return { b: 0, loose: 0, cross: 0, ghost: 0, ...s, frames: s.five ? 1 : clamp(Math.max(s.frames || 1, need), 1, 4) };
  },
  draw(s) {
    const P = tenPlace(s),
      { u } = P,
      nodes = [],
      h = P.bottom + (s.loose || s.hands === 'fill' ? 92 : 22),
      mk = (i) => (s.thing ? thing(s.thing, u * 0.78) : cube(u * 0.68, i < s.n - s.b ? TEN : ONE));
    for (let f = 0; f < s.frames; f++)
      nodes.push({
        k: 'frame' + f,
        p: 'frame',
        x: P.x0(f),
        y: P.yy(f),
        z: 0,
        from: { o: 0 },
        svg:
          rect(0, 0, P.fw, P.fh, 14, WHITE, { st: 4.5 }) +
          `<path d="${span(4, (i) => `M${u * (i + 1)} 2v${P.fh - 4}`).join('')}${s.five ? '' : `M2 ${u}h${P.fw - 4}`}" stroke="${LINE}" stroke-width="3"/>`,
      });
    const cells = s.five ? 5 : s.frames * 10;
    if (s.hands === 'make')
      for (let i = s.n; i < cells; i++) {
        const [x, y] = P.slot(i);
        nodes.push({
          k: 'e' + i,
          x,
          y,
          z: 1,
          on: 'tap',
          id: 'e' + i,
          hit: [u / 2, u / 2],
          svg:
            rect(-u / 2 + 5, -u / 2 + 5, u - 10, u - 10, 10, i === s.n ? '#fff3cf' : 'transparent', { st: 0 }) +
            (i === s.n ? txt(0, 0, '+', { s: u * 0.6, c: '#d98a00' }) : ''),
        });
      }
    for (let i = 0; i < s.ghost && s.n + i < cells; i++) {
      const [x, y] = P.slot(s.n + i);
      nodes.push({ k: 'g' + i, x, y, z: 1, svg: rect(-u * 0.34, -u * 0.34, u * 0.68, u * 0.68, 10, 'none', { sc: ONE, dash: '7 6', st: 4 }) });
    }
    for (let i = 0; i < s.n + s.loose; i++) {
      const inn = i < s.n,
        k = i - s.n,
        [x, y] = inn ? P.slot(i) : [320 + (k - (s.loose - 1) / 2) * Math.min(58, 560 / s.loose), P.bottom + 50],
        gone = inn && i >= s.n - s.cross;
      nodes.push({
        k: 'c' + i,
        p: !inn ? 'loose' : i < s.n - s.b ? 'first' : 'second',
        x,
        y,
        z: 2,
        s: 1,
        delay: (i % 10) * 45,
        on: s.hands === 'fill' && !inn ? 'carry' : s.hands === 'cross' || s.hands === 'make' ? 'tap' : null,
        id: 'c' + i,
        hit: [u / 2, u / 2],
        svg: gone
          ? `<g opacity=".38">${mk(i)}</g>` + cross(0, 0, u * 0.24)
          : inn || !s.thing
            ? inn
              ? mk(i)
              : cube(u * 0.68 > 46 ? 46 : u * 0.68, ONE)
            : mk(i),
      });
    }
    return { w: 640, h, nodes, alt: `${s.n} in ten frames${s.cross ? `, ${s.cross} crossed out` : ''}` };
  },
  act(s, e) {
    const i = +String(e.id).slice(1),
      cells = s.five ? 5 : s.frames * 10;
    if (s.hands === 'make' && e.type === 'tap') {
      if (e.id[0] === 'e' && s.n < cells) {
        e.sfx = 'pop';
        return { ...s, n: s.n + 1 };
      }
      if (e.id[0] === 'c' && s.n > 0) return { ...s, n: s.n - 1, b: Math.min(s.b, s.n - 1) };
    }
    if (s.hands === 'fill' && s.loose > 0 && (e.type === 'tap' || (e.type === 'drop' && e.y < tenPlace(s).bottom + 14))) {
      e.sfx = 'pop';
      return { ...s, n: s.n + 1, b: s.b + 1, loose: s.loose - 1 };
    }
    if (s.hands === 'cross' && e.type === 'tap') {
      const c = i >= s.n - s.cross ? Math.max(0, s.cross - 1) : Math.min(s.n, s.cross + 1);
      return { ...s, cross: c };
    }
    return null;
  },
  read: (s) => ({ n: s.n, loose: s.loose, cross: s.cross, left: s.n - s.cross, empty: (s.five ? 5 : s.frames * 10) - s.n }),
});

// ---------- groups: equal groups and sharing ----------
const BOX = {
  plate: (w, h) =>
    `<ellipse cx="0" cy="${h * 0.06}" rx="${w / 2}" ry="${h / 2}" fill="#fff" stroke="${INK}" stroke-width="4"/><ellipse cx="0" cy="${h * 0.06}" rx="${w * 0.39}" ry="${h * 0.37}" fill="${SOFT}"/>`,
  bag: (w, h) =>
    path(
      `M${-w * 0.42} ${-h * 0.36}Q0 ${-h * 0.5} ${w * 0.42} ${-h * 0.36}L${w * 0.5} ${h * 0.38}Q0 ${h * 0.58} ${-w * 0.5} ${h * 0.38}z`,
      '#ffe0a8',
      { st: 4 },
    ) + path(`M${-w * 0.42} ${-h * 0.36}Q0 ${-h * 0.24} ${w * 0.42} ${-h * 0.36}`, 'none', { st: 4 }),
  nest: (w, h) =>
    path(
      `M${-w / 2} ${-h * 0.1}Q${-w * 0.42} ${h * 0.52} 0 ${h * 0.5}Q${w * 0.42} ${h * 0.52} ${w / 2} ${-h * 0.1}Q0 ${h * 0.12} ${-w / 2} ${-h * 0.1}z`,
      '#d9a35c',
      { st: 4 },
    ) +
    path(
      `M${-w * 0.36} ${h * 0.18}l${w * 0.2} ${h * 0.12}M${w * 0.36} ${h * 0.18}l${-w * 0.22} ${h * 0.14}M${-w * 0.06} ${h * 0.14}l${w * 0.14} ${h * 0.16}`,
      'none',
      { st: 3, sc: '#8a5a2a' },
    ),
  box: (w, h) => rect(-w / 2, -h / 2, w, h, 14, '#fff0d9', { st: 4 }),
  monster: (w, h, i) => {
    const c = CYCLE[(i + 4) % 8];
    return (
      path(`M${-w * 0.2} ${-h * 0.48}l-7 -9M${w * 0.2} ${-h * 0.48}l7 -9`, 'none', { st: 4 }) +
      rect(-w / 2, -h / 2, w, h, 20, c, { st: 4 }) +
      circle(-w * 0.17, -h * 0.35, 9, WHITE, { st: 3 }) +
      circle(w * 0.17, -h * 0.35, 9, WHITE, { st: 3 }) +
      circle(-w * 0.16, -h * 0.34, 3.5, INK, { st: 0 }) +
      circle(w * 0.18, -h * 0.34, 3.5, INK, { st: 0 }) +
      rect(-w * 0.42, -h * 0.2, w * 0.84, h * 0.6, 14, '#5a1330', { st: 3.5 })
    );
  },
};
function groupPlace(s) {
  const g = s.g,
    per = g <= 4 ? g : g <= 6 ? 3 : g <= 8 ? 4 : g <= 10 ? 5 : 6,
    rows = Math.ceil(g / per),
    top = s.pile || s.hands ? (s.pile > 14 ? 112 : 78) : 10,
    gw = Math.min(196, 616 / per - 12),
    gh = rows > 1 ? 118 : 150,
    W = 640;
  const at = (i) => {
    const r = Math.floor(i / per),
      n = Math.min(per, g - r * per);
    return [W / 2 + ((i % per) - (n - 1) / 2) * (gw + 12), top + 14 + gh / 2 + r * (gh + 20)];
  };
  const most = Math.max(1, s.s || 0, ...(s.each || [0]), s.hands ? Math.ceil((s.total || 0) / g) : 0),
    cols = most <= 3 ? most : most <= 4 ? 2 : most <= 6 ? 3 : most <= 8 ? 4 : most <= 10 ? 5 : most <= 15 ? 5 : 6,
    rr = Math.ceil(most / cols),
    mon = s.box === 'monster',
    iw = gw * (s.box === 'plate' ? 0.72 : mon ? 0.8 : 0.84),
    ih = gh * (mon ? 0.56 : s.box === 'plate' ? 0.66 : 0.72),
    u = Math.min(iw / cols, ih / rr, 50);
  const item = (i, j) => {
    const [x, y] = at(i);
    return [
      x + ((j % cols) - (cols - 1) / 2) * u,
      y + (mon ? gh * 0.1 : s.box === 'nest' ? -gh * 0.05 : gh * 0.03) + (Math.floor(j / cols) - (rr - 1) / 2) * u,
    ];
  };
  const pw = Math.min(42, 600 / Math.max(1, Math.min(s.total || 1, 15))),
    pile = (j, n) => {
      const l = 15,
        r = Math.floor(j / l),
        c = Math.min(l, n - r * l);
      return [W / 2 + ((j % l) - (c - 1) / 2) * pw, 30 + r * 38];
    };
  return { at, gw, gh, u, item, pile, pu: Math.min(36, pw), h: top + 14 + rows * (gh + 20) + (s.left ? 46 : 0) };
}
kind('groups', {
  about: 'Equal groups on plates, in bags, nests or hungry monsters. Good for multiplying, sharing, dividing and leftovers.',
  fields: {
    g: 'how many groups, 1 to 12 (needed)',
    s: 'how many in every group, 0 to 20',
    each: 'a list of how many in each group, when they are not equal',
    left: 'leftovers drawn at the bottom',
    pile: 'things still waiting on top to be shared, 0 to 40',
    thing: things,
    box: 'plate, bag, nest, box or monster',
    nums: 'true to write the running count (4, 8, 12) next to the groups',
  },
  hands: { share: 'tap or drag things from the pile into the groups, tap one in a group to send it back' },
  state: '{ each: [..], pile, g, same (true when every group is equal) }',
  parts: 'group, item, pile, left',
  ex: { k: 'groups', g: 4, s: 3, thing: 'cookie', box: 'monster' },
  exs: [
    { k: 'groups', g: 3, s: 5, thing: 'egg', box: 'nest', nums: true },
    { k: 'groups', g: 4, s: 3, left: 2, thing: 'apple', box: 'bag' },
  ],
  exh: { k: 'groups', g: 3, pile: 12, thing: 'cookie', box: 'plate', hands: 'share' },
  check(s, bad) {
    if (!isInt(s.g, 1, 12)) bad('g must be 1 to 12');
    if (s.s != null && !isInt(s.s, 0, 20)) bad('s must be 0 to 20');
    if (s.each != null && (!Array.isArray(s.each) || s.each.length !== s.g || !s.each.every((v) => isInt(v, 0, 20))))
      bad('each must be a list of g numbers, 0 to 20');
    if (s.left != null && !isInt(s.left, 0, 11)) bad('left must be 0 to 11');
    if (s.pile != null && !isInt(s.pile, 0, 40)) bad('pile must be 0 to 40');
    if (s.box != null && !BOX[s.box]) bad('box must be plate, bag, nest, box or monster');
    okThing(s, bad);
  },
  norm(s) {
    const each = s.each || Array(s.g).fill(s.s || 0),
      q = { thing: 'cookie', box: 'plate', pile: 0, left: 0, ...s, each };
    q.total = each.reduce((a, b) => a + b, 0) + q.pile;
    return q;
  },
  draw(s) {
    const P = groupPlace(s),
      nodes = [];
    let id = 0,
      run = 0;
    for (let i = 0; i < s.g; i++) {
      const [x, y] = P.at(i);
      nodes.push({
        k: 'g' + i,
        p: 'group',
        x,
        y,
        z: 0,
        delay: i * 60,
        on: s.hands ? 'tap' : null,
        id: 'g' + i,
        hit: [P.gw / 2, P.gh / 2],
        svg: BOX[s.box](P.gw, P.gh, i),
      });
      run += s.each[i];
      if (s.nums)
        nodes.push({
          k: 'n' + i,
          x: x + P.gw / 2 - 18,
          y: y - P.gh / 2 + 10,
          z: 3,
          delay: 300 + i * 220,
          svg: circle(0, 0, 23, SUN) + txt(0, 0, run, { s: run > 99 ? 20 : 26 }),
        });
    }
    const order = s.ids || null;
    const put = (key, x, y, u, o) => nodes.push({ k: key, x, y, z: 2, svg: thing(s.thing, u * 0.94), hit: [u / 2, u / 2], ...o });
    s.each.forEach((n, i) => {
      for (let j = 0; j < n; j++) {
        const [x, y] = P.item(i, j);
        put(order ? 'i' + order[i][j] : 'i' + id, x, y, P.u, { p: 'item', delay: i * 60 + j * 30, on: s.hands ? 'tap' : null, id: `t${i}:${j}` });
        id++;
      }
    });
    for (let j = 0; j < s.pile; j++) {
      const [x, y] = P.pile(j, s.pile);
      put(order ? 'i' + order[s.g][j] : 'i' + id, x, y, P.pu, { p: 'pile', delay: j * 25, on: s.hands ? 'carry' : null, id: 'p' + j });
      id++;
    }
    for (let j = 0; j < s.left; j++) put('l' + j, 320 + (j - (s.left - 1) / 2) * 44, P.h - 30, 42, { p: 'left', delay: 500 + j * 60 });
    if (s.left) nodes.push({ k: 'lt', x: 320 - s.left * 22 - 62, y: P.h - 30, z: 2, svg: txt(0, 0, 'left over', { s: 20, c: '#8a5a2a' }) });
    return { w: 640, h: P.h, nodes, alt: `${s.g} groups of ${s.each.join(', ')}` };
  },
  act(s, e) {
    const each = s.each.slice(),
      ids = s.ids
        ? s.ids.map((l) => l.slice())
        : (() => {
            let id = 0;
            return [...s.each, s.pile].map((n) => span(n, () => id++));
          })(),
      P = groupPlace(s);
    const near = (x, y) => {
      let b = -1,
        d = 1e9;
      for (let i = 0; i < s.g; i++) {
        const [gx, gy] = P.at(i),
          q = Math.max(Math.abs(x - gx) - P.gw / 2, Math.abs(y - gy) - P.gh / 2);
        if (q < d) {
          d = q;
          b = i;
        }
      }
      return d < 26 ? b : -1;
    };
    const give = (j, i) => {
      if (i < 0 || !s.pile || each[i] >= 20) return null;
      e.sfx = 'gulp';
      ids[i].push(ids[s.g].splice(j, 1)[0]);
      each[i]++;
      return { ...s, s: undefined, each, ids, pile: s.pile - 1 };
    };
    if (e.id[0] === 'p') {
      const j = +e.id.slice(1);
      return e.type === 'tap' ? give(j, each.indexOf(Math.min(...each))) : give(j, near(e.x, e.y));
    }
    if (e.type === 'tap' && e.id[0] === 'g') return give(s.pile - 1, +e.id.slice(1));
    if (e.type === 'tap' && e.id[0] === 't') {
      const [i, j] = e.id.slice(1).split(':').map(Number);
      ids[s.g].push(ids[i].splice(j, 1)[0]);
      each[i]--;
      return { ...s, s: undefined, each, ids, pile: s.pile + 1 };
    }
    return null;
  },
  read: (s) => ({ each: s.each, pile: s.pile, g: s.g, same: new Set(s.each).size === 1 }),
});

// ---------- pic: a simple scene of things to count ----------
const SCENE = {
  none: () => '',
  grass: (h) =>
    rect(4, h * 0.45, 632, h * 0.55 - 4, 26, '#c9f0a8', { st: 0 }) +
    path(`M60 ${h * 0.6}l6 -16 6 16M560 ${h * 0.75}l6 -16 6 16M300 ${h * 0.9}l6 -14 6 14`, 'none', { sc: '#7ccf4e', st: 4 }),
  pond: (h) =>
    `<ellipse cx="320" cy="${h / 2}" rx="312" ry="${h / 2 - 6}" fill="#bfe8ff" stroke="#7ec8f2" stroke-width="4"/>` +
    path(`M90 ${h * 0.4}q14 -9 28 0t28 0M470 ${h * 0.72}q14 -9 28 0t28 0`, 'none', { sc: '#7ec8f2', st: 4 }),
  sky: (h) => rect(4, 4, 632, h - 8, 26, '#d9efff', { st: 0 }) + thingAt('cloud', 90, 44, 66) + thingAt('cloud', 556, 62, 56),
  table: (h) => rect(4, 4, 632, h - 8, 26, '#ffe6bf', { st: 0 }) + path(`M20 ${h * 0.33}h600M20 ${h * 0.67}h600`, 'none', { sc: '#f3d3a0', st: 4 }),
};
const thingAt = (t, x, y, u) => `<g transform="translate(${x} ${y})">${thing(t, u)}</g>`;
function picSpots(sets, how) {
  const n = sets.reduce((a, q) => a + q.n, 0),
    out = [];
  if (how === 'rows') {
    const most = Math.max(...sets.map((q) => q.n), 1),
      per = most > 10 ? 10 : most,
      u = Math.min(58, 610 / per);
    let y = 8 + u / 2;
    for (const q of sets) {
      for (let i = 0; i < q.n; i++) out.push([((i % per) + 0.5) * u + (640 - per * u) / 2, y + Math.floor(i / per) * u, u * 0.86]);
      y += Math.max(1, Math.ceil(q.n / per)) * u + 12;
    }
    return { out, h: y - u / 2 + 2 };
  }
  if (how === 'ring') {
    const R = 118,
      u = Math.min(56, (2 * Math.PI * R) / Math.max(6, n));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 - 1.57;
      out.push([320 + Math.cos(a) * R * 1.7, 150 + Math.sin(a) * R, u]);
    }
    return { out, h: 300 };
  }
  const cols = n <= 5 ? 5 : n <= 12 ? 6 : n <= 21 ? 7 : 10,
    rows = Math.max(2, Math.ceil(n / cols)),
    cw = 600 / cols,
    ch = Math.max(56, Math.min(84, 280 / rows)),
    cells = span(cols * rows, (i) => i)
      .sort((a, b) => ((a * 37 + 11) % 101) - ((b * 37 + 11) % 101))
      .slice(0, n); // the same scatter every time
  cells.forEach((c, i) =>
    out.push([
      20 + ((c % cols) + 0.5) * cw + ((((i * 29) % 17) - 8) * cw) / 90,
      14 + (Math.floor(c / cols) + 0.5) * ch + ((((i * 13) % 11) - 5) * ch) / 50,
      Math.min(58, cw * 0.86, ch * 0.92),
    ]),
  );
  return { out, h: rows * ch + 28 };
}
kind('pic', {
  about: 'A little scene with things to count, to add or to take away. Up to three kinds of things.',
  fields: {
    sets: `a list like [{"t":"frog","n":5},{"t":"bug","n":3}], 1 to 3 kinds, 30 things at most (needed). t is ${things}`,
    how: 'mix (scattered), rows (each kind in its own row) or ring',
    scene: 'none, grass, pond, sky or table',
    cross: 'how many are crossed out (the last ones)',
    tapped: 'which ones are counted already, a list of places from 0',
  },
  hands: { count: 'tap each one to count it, a number shows on top', cross: 'tap things to cross them out' },
  state: '{ count (how many tapped), cross, left }',
  parts: 'the thing name, like frog',
  ex: {
    k: 'pic',
    sets: [
      { t: 'frog', n: 5 },
      { t: 'bug', n: 3 },
    ],
    scene: 'pond',
  },
  exs: [{ k: 'pic', sets: [{ t: 'cookie', n: 7 }], how: 'rows', cross: 2 }],
  exh: { k: 'pic', sets: [{ t: 'whale', n: 6 }], scene: 'pond', hands: 'count' },
  check(s, bad) {
    if (!Array.isArray(s.sets) || !s.sets.length || s.sets.length > 3) return bad('sets must be a list of 1 to 3 kinds');
    for (const q of s.sets) {
      if (!q || !isThing(q.t)) bad(`t must be ${things}`);
      if (!isInt(q?.n, 0, 30)) bad('n must be 0 to 30');
    }
    const n = s.sets.reduce((a, q) => a + (q.n || 0), 0);
    if (n > 30) bad('30 things at most');
    if (s.how != null && !['mix', 'rows', 'ring'].includes(s.how)) bad('how must be mix, rows or ring');
    if (s.scene != null && !SCENE[s.scene]) bad('scene must be none, grass, pond, sky or table');
    if (s.cross != null && !isInt(s.cross, 0, n)) bad('cross must be 0 to the number of things');
    if (s.tapped != null && !Array.isArray(s.tapped)) bad('tapped must be a list');
  },
  norm: (s) => ({ how: 'mix', scene: 'none', cross: 0, tapped: [], ...s }),
  draw(s) {
    const { out, h } = picSpots(s.sets, s.how),
      H = Math.max(120, h),
      nodes = s.scene === 'none' ? [] : [{ k: 'scene', z: 0, from: { o: 1 }, svg: SCENE[s.scene](H) }],
      all = s.sets.flatMap((q) => span(q.n, () => q.t)),
      n = all.length;
    all.forEach((t, i) => {
      const [x, y, u] = out[i],
        x2 = i >= n - s.cross,
        c = s.tapped.indexOf(i);
      nodes.push({
        k: 'x' + i,
        p: t,
        x,
        y,
        z: 1,
        delay: i * 40,
        on: s.hands ? 'tap' : null,
        id: 'x' + i,
        hit: [u / 2, u / 2],
        svg:
          (x2 ? `<g opacity=".35">${thing(t, u)}</g>${cross(0, 0, u * 0.28)}` : thing(t, u)) +
          (c >= 0 ? circle(u * 0.26, -u * 0.26, 14, SUN, { st: 3 }) + txt(u * 0.26, -u * 0.26, c + 1, { s: 18 }) : ''),
      });
    });
    return { w: 640, h: H, nodes, alt: s.sets.map((q) => `${q.n} ${q.t}`).join(' and ') };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const i = +e.id.slice(1),
      n = s.sets.reduce((a, q) => a + q.n, 0);
    if (s.hands === 'cross') return { ...s, cross: i >= n - s.cross ? s.cross - 1 : s.cross + 1 };
    e.sfx = 'pop';
    return { ...s, tapped: s.tapped.includes(i) ? s.tapped.filter((q) => q !== i) : [...s.tapped, i] };
  },
  read(s) {
    const n = s.sets.reduce((a, q) => a + q.n, 0);
    return { count: s.tapped.length, cross: s.cross, left: n - s.cross };
  },
});

// ---------- chart: the hundred chart ----------
kind('chart', {
  about: 'The number chart, ten in a row. Good for counting, ten more and ten less, skip counting, multiples and patterns.',
  fields: {
    from: 'first number, 0 to 911',
    to: 'last number, up to 100 numbers',
    mark: 'numbers to colour, a list',
    mark2: 'numbers to colour in a second colour, a list',
    hide: 'numbers shown as ?, a list',
    ring: 'one number with a ring around it',
  },
  hands: { mark: 'tap numbers to colour them' },
  state: '{ mark: [..in order] }',
  parts: 'n5 is the box of number 5',
  ex: { k: 'chart', from: 1, to: 100, mark: [5, 10, 15, 20, 25, 30] },
  exs: [{ k: 'chart', from: 41, to: 70, ring: 45, mark: [55], hide: [55] }],
  exh: { k: 'chart', from: 1, to: 50, hands: 'mark' },
  check(s, bad) {
    const a = s.from ?? 1,
      b = s.to ?? 100;
    if (!isInt(a, 0, 911) || !isInt(b, a, a + 100)) bad('from and to must be whole numbers, 100 numbers at most');
    for (const f of ['mark', 'mark2', 'hide'])
      if (s[f] != null && (!Array.isArray(s[f]) || !s[f].every(Number.isInteger))) bad(`${f} must be a list of whole numbers`);
  },
  norm: (s) => ({ from: 1, to: 100, mark: [], mark2: [], hide: [], ...s }),
  draw(s) {
    const n = s.to - s.from + 1,
      rows = Math.ceil(n / 10),
      cw = 62,
      ch = rows > 6 ? 36 : 46,
      x0 = 10,
      nodes = [];
    for (let i = 0; i < n; i++) {
      const v = s.from + i,
        m = s.mark.includes(v),
        m2 = s.mark2.includes(v);
      nodes.push({
        k: 'n' + v,
        x: x0 + ((i % 10) + 0.5) * cw,
        y: 8 + (Math.floor(i / 10) + 0.5) * ch,
        z: s.ring === v ? 1 : 0,
        from: { o: 1 },
        on: s.hands ? 'tap' : null,
        id: 'n' + v,
        hit: [cw / 2, ch / 2],
        svg:
          rect(-cw / 2 + 2, -ch / 2 + 2, cw - 4, ch - 4, 9, m ? '#ffd76a' : m2 ? '#a9dcff' : WHITE, {
            st: m || m2 ? 3.5 : 2,
            sc: m || m2 ? INK : LINE,
          }) +
          txt(0, 0, s.hide.includes(v) ? '?' : v, { s: ch * 0.6, c: s.hide.includes(v) ? '#d0303f' : INK }) +
          (s.ring === v ? rect(-cw / 2 - 2, -ch / 2 - 2, cw + 4, ch + 4, 12, 'none', { sc: RED, st: 6 }) : ''),
      });
    }
    return { w: 640, h: rows * ch + 16, nodes, alt: `number chart from ${s.from} to ${s.to}` };
  },
  act(s, e) {
    if (e.type !== 'tap') return null;
    const v = +e.id.slice(1);
    e.sfx = 'pop';
    return { ...s, mark: s.mark.includes(v) ? s.mark.filter((q) => q !== v) : [...s.mark, v] };
  },
  read: (s) => ({ mark: s.mark.slice().sort((a, b) => a - b) }),
});

// ---------- cards: put in order, sort into bins, or pick ----------
function cardPlace(s) {
  const n = s.list.length,
    art = s.list.some((t) => isThing(t)),
    w = s.len ? 190 : clamp(Math.max(...s.list.map((t) => (isThing(t) ? 60 : textW(t, 30)))) + 30, 74, n > 6 ? 120 : 190),
    h = art || s.len ? 84 : s.list.some((t) => /\d\/\d/.test(t)) ? 80 : 66;
  if (s.mode === 'order') {
    const gap = Math.min(w + 12, 620 / n),
      cw = Math.min(w, gap - 8);
    return {
      w: cw,
      h,
      slot: (i) => [320 + (i - (n - 1) / 2) * gap, 24 + h / 2],
      home: (i) => [320 + (i - (n - 1) / 2) * gap, h * 1.5 + 60],
      H: h * 2 + 80,
      sw: cw,
      sh: h,
    };
  }
  const b = s.bins.length,
    bw = 620 / b - 12,
    bh = 178,
    bx = (i) => 10 + (bw + 12) * (i + 0.5) - 6 + 6,
    per = Math.max(1, Math.floor((bw - 12) / (Math.min(w, bw - 20) * 0.72 + 6)));
  const hp = Math.max(1, Math.floor(630 / (w + 10)));
  return {
    w,
    h,
    bin: (i) => [bx(i), 8 + bh / 2],
    bw,
    bh,
    inBin: (i, j) => [bx(i) + ((j % per) - (per - 1) / 2) * (Math.min(w, bw - 20) * 0.72 + 6), 62 + h * 0.36 + Math.floor(j / per) * (h * 0.74 + 4)],
    home: (i, m) => {
      const r = Math.floor(i / hp),
        c = Math.min(hp, m - r * hp);
      return [320 + ((i % hp) - (c - 1) / 2) * (w + 10), bh + 28 + h / 2 + r * (h + 10)];
    },
    H: bh + 34 + Math.ceil(n / hp) * (h + 10),
  };
}
kind('cards', {
  about: 'Cards to put in order or to sort into bins. A card is a number, a fraction like 3/4, a short word, or a thing from the picture list.',
  fields: {
    list: 'the cards, 2 to 10 short texts (needed)',
    mode: 'order or sort',
    bins: 'for sort: 2 to 4 bin names',
    put: 'for sort: which bin each card is in, -1 for none. For order: the places from left to right as card numbers from 0, null when empty',
    ends: 'for order: words under the first and last place, like ["smallest","biggest"]',
    color: 'colour of the cards',
    len: 'for order: how long each card is, a list of 1 to 12. Draws a tail of that many blocks under the name',
  },
  hands: { move: 'drag the cards, or tap a card to send it to the next free place' },
  state: 'order: { order: [texts from left to right, null when empty], done }. sort: { bins: { name: [texts in ABC order] }, done }',
  parts: 'card, slot, bin',
  ex: { k: 'cards', mode: 'order', list: ['45', '54', '40', '51'], put: [2, 0, 3, 1], ends: ['smallest', 'biggest'] },
  exs: [],
  exh: { k: 'cards', mode: 'sort', list: ['3', '8', '5', '12', '7'], bins: ['odd', 'even'], hands: 'move' },
  check(s, bad) {
    if (!Array.isArray(s.list) || s.list.length < 2 || s.list.length > 10 || !s.list.every((t) => typeof t === 'string' && t && t.length <= 16))
      return bad('list must be 2 to 10 texts of 16 letters or less');
    if (!['order', 'sort'].includes(s.mode)) bad('mode must be order or sort');
    if (
      s.mode === 'sort' &&
      (!Array.isArray(s.bins) || s.bins.length < 2 || s.bins.length > 4 || !s.bins.every((b) => typeof b === 'string' && b.length <= 24))
    )
      bad('bins must be 2 to 4 short names');
    if (s.put != null && (!Array.isArray(s.put) || s.put.length !== s.list.length)) bad('put must have one entry for every card');
    if (s.ends != null && (!Array.isArray(s.ends) || s.ends.length !== 2)) bad('ends must be two words');
    if (s.len != null && (!Array.isArray(s.len) || s.len.length !== s.list.length || !s.len.every((v) => isInt(v, 1, 12))))
      bad('len must have one whole number of 1 to 12 for every card');
  },
  norm: (s) => ({ color: 'yellow', ...s, put: s.put || s.list.map(() => (s.mode === 'sort' ? -1 : null)) }),
  draw(s) {
    const P = cardPlace(s),
      nodes = [],
      c = col(s.color),
      // a tail of blocks: every tail starts at the left side of its card, so the end shows which one is longer
      tail = (v, w) => {
        const u = (w - 22) / Math.max(...s.len);
        return span(v, (q) => rect(-w / 2 + 11 + q * u, 8, u, 20, 3, q % 2 ? ONE : WHITE, { st: 2.5 })).join('');
      },
      card = (t, w, v) =>
        `<rect x="${-w / 2}" y="${-P.h / 2}" width="${w}" height="${P.h}" rx="14" fill="${shade(c, -0.3)}"/>` +
        rect(-w / 2, -P.h / 2, w, P.h - 7, 14, c, { st: 3.5 }) +
        (v
          ? txt(0, -17, t, { s: 27, max: w - 14 }) + tail(v, w)
          : isThing(t)
            ? `<g transform="translate(0 -4)">${thing(t, 56)}</g>`
            : txt(0, -4, t, { s: 32, max: w - 14 })),
      cnt = {};
    let loose = 0;
    const free = s.put.filter((v) => v === -1).length;
    if (s.mode === 'order') {
      s.list.forEach((_, i) => {
        const [x, y] = P.slot(i);
        nodes.push({
          k: 's' + i,
          p: 'slot',
          x,
          y,
          z: 0,
          on: s.hands ? 'tap' : null,
          id: 's' + i,
          hit: [P.w / 2, P.h / 2],
          svg: rect(-P.w / 2, -P.h / 2, P.w, P.h, 14, SOFT, { sc: '#8fa0c4', dash: '9 7' }),
        });
      });
      (s.ends || []).forEach((t, i) => {
        const [x, y] = P.slot(i ? s.list.length - 1 : 0);
        nodes.push({ k: 'end' + i, x, y: y + P.h / 2 + 16, z: 0, svg: txt(0, 0, t, { s: 20, c: '#59617d' }) });
      });
    } else
      s.bins.forEach((b, i) => {
        const [x, y] = P.bin(i);
        nodes.push({
          k: 'b' + i,
          p: 'bin',
          x,
          y,
          z: 0,
          on: s.hands ? 'tap' : null,
          id: 'b' + i,
          hit: [P.bw / 2, P.bh / 2],
          svg:
            rect(-P.bw / 2, -P.bh / 2, P.bw, P.bh, 20, shade(CYCLE[(i + 1) % 8], 0.75), { st: 4 }) +
            `<rect x="${-P.bw / 2 + 2}" y="${-P.bh / 2 + 2}" width="${P.bw - 4}" height="38" rx="18" fill="${CYCLE[(i + 1) % 8]}"/>` +
            txt(0, -P.bh / 2 + 21, b, { s: 24, max: P.bw - 20 }),
        });
      });
    s.list.forEach((t, i) => {
      let x,
        y,
        k = 1;
      if (s.mode === 'order') {
        const p = s.put.indexOf(i);
        [x, y] = p >= 0 ? P.slot(p) : P.home(i);
      } else {
        const b = s.put[i];
        if (b >= 0) {
          [x, y] = P.inBin(b, (cnt[b] = (cnt[b] ?? -1) + 1));
          k = 0.72;
        } else [x, y] = P.home(loose++, free);
      }
      nodes.push({
        k: 'c' + i,
        p: 'card',
        x,
        y,
        s: k,
        z: 1,
        delay: s.hands ? 0 : i * 60,
        on: s.hands ? 'carry' : null,
        id: 'c' + i,
        hit: [P.w / 2, P.h / 2],
        svg: card(t, P.w, s.len?.[i]),
      });
    });
    return { w: 640, h: P.H, nodes, alt: `cards: ${s.list.join(', ')}` };
  },
  act(s, e) {
    const P = cardPlace(s),
      put = s.put.slice();
    if (e.id[0] !== 'c') return null;
    const i = +e.id.slice(1);
    if (s.mode === 'order') {
      const was = put.indexOf(i);
      let to = -1;
      if (e.type === 'tap') {
        if (was >= 0) {
          put[was] = null;
          return { ...s, put };
        }
        to = put.indexOf(null);
      } else {
        let d = 1e9;
        put.forEach((_, q) => {
          const [x, y] = P.slot(q),
            k = Math.hypot(x - e.x, y - e.y);
          if (k < d && Math.abs(y - e.y) < P.h) {
            d = k;
            to = q;
          }
        });
        if (to < 0) {
          if (was < 0) return null;
          put[was] = null;
          return { ...s, put };
        }
      }
      if (to < 0 || to === was) return null;
      const other = put[to];
      if (was >= 0) put[was] = other;
      put[to] = i;
      return { ...s, put };
    }
    let to = -1;
    if (e.type === 'tap') to = put[i] >= s.bins.length - 1 ? -1 : put[i] + 1;
    else
      s.bins.forEach((_, q) => {
        const [x, y] = P.bin(q);
        if (Math.abs(x - e.x) < P.bw / 2 + 6 && Math.abs(y - e.y) < P.bh / 2 + 16) to = q;
      });
    if (to === put[i]) return null;
    put[i] = to;
    return { ...s, put };
  },
  read(s) {
    if (s.mode === 'order') return { order: s.put.map((i) => (i == null ? null : s.list[i])), done: !s.put.includes(null) };
    const b = {};
    s.bins.forEach((n, i) => {
      b[n] = s.list.filter((_, q) => s.put[q] === i).sort();
    });
    return { bins: b, done: !s.put.includes(-1) };
  },
});
