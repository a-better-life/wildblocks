// gen/mistake.js: turns "what a wrong answer looks like" into a picture, so Blip's mistake is there to see and to fix.
import { read, fits, checkSpec } from '../boards.js';

const place = (list, want) => {
  // which card stands where. The same number can be there twice, so every card is used once
  const free = list.map((_, i) => i);
  return want.map((t) => {
    const at = free.findIndex((i) => String(list[i]) === String(t));
    return at < 0 ? null : free.splice(at, 1)[0];
  });
};
// One rule for every kind of board that he can touch.
const LAY = {
  eq: (b, v) => v.fill && { fill: v.fill },
  column: (b, v) => v.fill && { fill: v.fill },
  table: (b, v) => v.fill && { fill: v.fill },
  array: (b, v) => (v.fill ? { fill: v.fill } : v.r && v.c ? { r: v.r, c: v.c } : v.any?.[0]?.r ? { r: v.any[0].r, c: v.any[0].c } : null),
  tens: (b, v) => ({
    ...(v.n != null ? { n: v.n, b: b.loose != null ? Math.max(0, v.n - b.n) : b.b } : {}),
    ...(v.loose != null ? { loose: v.loose } : {}),
    ...(v.cross != null ? { cross: v.cross } : {}),
  }),
  blocks: (b, v) =>
    v.sign
      ? { sign: v.sign }
      : v.taken != null
        ? null
        : v.total != null && v.o == null
          ? { n: v.total, h: undefined, t: undefined, o: undefined }
          : { n: undefined, ...(v.h != null ? { h: v.h } : {}), t: v.t ?? 0, o: v.o ?? 0 },
  line: (b, v) => v.at != null && (b.hands === 'hop' ? { pin: v.at, hops: [[b.pin, v.at]] } : { pin: v.at }),
  clock: (b, v) => ({ h: v.h, m: v.m }),
  bonds: (b, v) => v.parts && { parts: v.parts },
  groups: (b, v) => v.each && { s: undefined, each: v.each, pile: v.pile ?? 0 },
  pic: (b, v) => v.count != null && { tapped: Array.from({ length: v.count }, (_, i) => i) },
  chart: (b, v) => v.mark && { mark: v.mark },
  cards: (b, v) =>
    v.order ? { put: place(b.list, v.order) } : v.bins && { put: b.list.map((t) => b.bins.findIndex((n) => v.bins[n]?.includes(t))) },
  place: (b, v) => v.n != null && { put: place(b.tray, String(v.n).split('')).map((i) => (i == null ? null : b.tray[i])) },
  ruler: (b, v) => (v.at != null ? { flag: v.at } : v.size != null ? { size: v.size } : v.laid != null && { laid: v.laid }),
  coins: (b, v) => b.tray && v.show,
  jugs: (b, v) => v.at && { list: b.list.map((j, i) => ({ ...j, at: v.at[i] })) },
  scale: (b, v) => v.at != null && { at: v.at },
  angle: (b, v) => v.deg != null && { deg: v.deg },
  balance: (b, v) => v.put && { put: v.put },
  graph: (b, v) => (v.vals ? { vals: v.vals } : v.pts && { pts: v.pts }),
  shapes: (b, v) => (v.on ? { on: v.on } : v.put && { put: v.put }),
  fbar: (b, v) => v.n != null && { bars: [...b.bars.slice(0, -1), { ...b.bars.at(-1), n: v.n, d: v.d ?? b.bars.at(-1).d }] },
  fcircle: (b, v) => v.n != null && b.list.length === 1 && { list: [{ ...b.list[0], n: v.n, d: v.d ?? b.list[0].d }] },
  grid: (b, v) => (v.fill ? { fill: v.fill } : v.pts ? { pts: v.pts.map(([x, y]) => ({ x, y })) } : v.x != null && { pts: [{ x: v.x, y: v.y }] }),
  cubes: (b, v) => (v.any?.[0]?.l ? v.any[0] : v.l && { l: v.l, w: v.w, h: v.h }),
  where: (b, v) => v.rel && { rel: v.rel },
  bins: (b, v) => (v.put ? { put: v.put } : v.on && { on: v.on }),
  match: (b, v) => v.b != null && { b: { ...b.b, n: v.b } },
  cut: (b, v) => (v.on ? { on: v.on } : v.r && { list: [{ ...b.list[0], r: v.r, c: v.c }] }),
  mirror: (b, v) => v.paint && { paint: v.paint },
};
// The board with the mistake on it, or null when it cannot be shown.
export function mistake(p, s) {
  const b = p.b;
  if (!b?.hands || !LAY[b.k]) return null;
  let m;
  try {
    m = LAY[b.k](b, { ...(s.v || {}), ...(s.show && !Array.isArray(s.show) ? s.show : {}), ...(Array.isArray(s.show) ? { fill: s.show } : {}) });
  } catch {
    return null;
  }
  if (!m) return null;
  const q = Object.fromEntries(Object.entries({ ...b, ...m }).filter(([, v]) => v !== undefined));
  if (checkSpec(q).length) return null;
  const st = read(q);
  return fits(st, p.ans) || JSON.stringify(st) === JSON.stringify(read(b)) ? null : q;
}
