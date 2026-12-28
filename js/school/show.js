// show.js: "Show me". Finds the touches that lead from the picture he has to the picture the lesson wants, so the board can play them
// one by one. It uses the same rules as his finger (act in boards.js), so what he sees is something he can do himself.
//   path(spec, want) -> [spec, spec, ...]  the pictures on the way, the last one is right.  null when no way was found
import { act, draw, read, fits, normal, kinds } from './boards.js';

const MOST_STEPS = 60, LOOKS = 20000; // enough for a hundred chart, and never a long wait
const num = (v) => (typeof v === 'number' ? v : typeof v === 'boolean' ? +v : null);
// How far apart two readings are. 0 means the same.
function gap(a, b) {
  if (b === null) return 0;
  if (b && Array.isArray(b.any)) return Math.min(...b.any.map((w) => gap(a, w)));
  const x = num(a), y = num(b);
  if (x != null && y != null) return x === y ? 0 : 1 + Math.abs(x - y) / (1 + Math.abs(y));
  if (Array.isArray(b)) {
    const l = Array.isArray(a) ? a : [], same = Math.abs(l.length - b.length) * 3;
    // a list of picks: what is missing and what is too much counts, not the order
    if (b.every((v) => typeof v === 'number') && l.length !== b.length) { const rest = l.slice(); let miss = 0; for (const v of b) { const i = rest.indexOf(v); if (i < 0) miss++; else rest.splice(i,
      1); } return (miss + rest.length) * 2; }
    return same + b.reduce((t, v, i) => t + gap(l[i], v), 0);
  }
  if (b && typeof b === 'object') return Object.keys(b).reduce((t, k) => t + gap(a?.[k], b[k]), 0);
  return a === b ? 0 : 2;
}
// Everything a finger could do right now: tap a piece, drop one piece on another, slide along the board.
function touches(s) {
  const d = draw(s), n = d.nodes.filter((q) => q.on), id = (q) => q.id ?? q.k, bg = kinds[s.k].bg?.(normal(s)), out = [];
  for (const q of n) out.push({ type: 'tap', id: id(q), x: q.x || 0, y: q.y || 0 });
  const spots = [...new Map(d.nodes.map((q) => [`${Math.round((q.x || 0) / 24)},${Math.round((q.y || 0) / 24)}`, q])).values()];
  const hands = n.filter((q) => q.on === 'carry');
  if (hands.length < 3) for (const q of hands) for (let x = 1; x < 12; x++) for (let y = 1; y < 10; y++) out.push({ type: 'drop', id: id(q), x: (d.w * x) / 12, y: (d.h * y) / 10 });
  for (const q of hands) for (const t of spots) if (t !== q) out.push({ type: 'drop', id: id(q), x: t.x || 0, y: t.y || 0 });
  const slide = [...new Map(n.filter((q) => q.on === 'slide').map((q) => [id(q), q])).values()];
  for (const q of slide) for (let y = 0; y <= 60; y++) out.push({ type: 'slide', id: id(q), x: q.x || 0, y: (d.h * y) / 60, first: true });
  for (const i of [...slide.map(id), ...(bg === 'slide' ? ['bg'] : [])]) for (let x = 0; x <= 32; x++) for (let y = 0; y <= 14; y++) out.push({ type: 'slide', id: i, x: (d.w * x) / 32, y: (d.h * y) / 14, first: true });
  if (bg === 'tap') for (let x = 0; x <= 40; x++) for (let y = 0; y <= 24; y++) out.push({ type: 'tap', id: 'bg', x: (d.w * x) / 40, y: (d.h * y) / 24 });
  return out;
}
const play = (s, t) => { try { const n = act(s, { ...t }); if (!n) return null; return t.type === 'slide' ? act(n, { type: 'end', id: t.id, x: t.x, y: t.y }) || n : n; } catch { return null; } };
const key = (s) => JSON.stringify(read(s));

// The same goal, said in a way that can be reached bit by bit.
function plainer(s, want) {
  if (s.k === 'groups' && want.same) { const r = read(s), all = r.pile + r.each.reduce((a, b) => a + b, 0); return { each: r.each.map(() => all / r.each.length) }; }
  if (s.k === 'place' && s.hands === 'cards') return { digits: [...String(want.n).padStart(s.cols, '0')].map(Number) };
  return want;
}
// Always takes the touch that gets closest. When nothing gets closer it goes back to the next best picture it has seen.
export function path(spec, goal) {
  const want = plainer(spec, goal);
  const start = { s: spec, d: gap(read(spec), want), way: [] }, seen = new Set([key(spec)]), open = [start];
  let looks = 0;
  while (open.length && looks < LOOKS) {
    open.sort((a, b) => a.d - b.d || a.way.length - b.way.length);
    const here = open.shift();
    if (fits(read(here.s), want)) return here.way;
    if (here.way.length >= MOST_STEPS) continue;
    for (const t of touches(here.s)) {
      looks++;
      const n = play(here.s, t);
      if (!n) continue;
      const k = key(n);
      if (seen.has(k)) continue;
      seen.add(k);
      const way = [...here.way, n];
      if (fits(read(n), want)) return way;
      open.push({ s: n, d: gap(read(n), want), way });
    }
    if (open.length > 400) open.length = 400;
  }
  return null;
}
