// gen/puzzle_kit.js: what every Monster Puzzle shares: how one is put together, grids and paths, and the funny one-line stories.
import { section } from './def.js';
import { ri, pick, chance, shuffle, names, slip } from './kit.js';
export const def = section('Monster puzzles');

// A puzzle is a normal problem (see gen.js) with a little more: tale (its one-line story), hints (2 or 3, never the answer) and aha (why it works).
// steps = hints and then the aha, so the bulb in the lesson player already gives the hints one by one and keeps the aha for the end.
export function puzzle(o) {
  const { tale, how, hints, aha, slips = [], ...p } = o;
  return {
    puzzle: true,
    story: true,
    mode: 'build',
    ans: { solved: true },
    ...p,
    tale,
    say: `${tale} ${how || p.ask}`,
    slips: slips.filter(Boolean),
    steps: [...hints, aha],
    hints,
    aha,
  };
}
// Help for a rule that is broken. The boards say which one it is in `bad`.
export const broke = (bad, say, b) => slip('puzzle-' + bad, { bad }, say, b);
export const EMPTY = broke('empty', 'There is still an empty spot. Fill it with your best idea, then check.');

// ---------- grids and paths ----------
export const SIDES = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];
export const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export const has = (l, c) => l.some((q) => same(q, c));
export const cellsOf = (r, c) => Array.from({ length: r * c }, (_, i) => [Math.floor(i / c), i % c]);
export const around = ([i, j], R, C) => SIDES.map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < R && b < C);
export const grid = (R, C, f) => Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => f(i, j)));
// Every way from a to b that never steps on the same square twice. Stops looking after `max` ways.
export function ways(R, C, a, b, ok = () => true, max = 5000) {
  const out = [],
    go = (p) => {
      const e = p.at(-1);
      if (same(e, b)) {
        out.push(p);
        return;
      }
      for (const c of around(e, R, C))
        if (!has(p, c) && ok(c, p)) {
          if (out.length >= max) return;
          go([...p, c]);
        }
    };
  go([a]);
  return out;
}
// A winding way from a to b with no short cuts: two squares touch only when they follow each other.
export function winding(r, R, C, a, b, min) {
  for (let k = 0; k < 300; k++) {
    const p = [a];
    while (!same(p.at(-1), b)) {
      const next = around(p.at(-1), R, C).filter((c) => !has(p, c) && p.slice(0, -1).every((q) => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) > 1));
      if (!next.length) break;
      p.push(pick(r, next));
    }
    if (same(p.at(-1), b) && p.length >= min) return p;
  }
  return null;
}
// Try a recipe until it gives something. Every recipe here works quickly; the last one is taken if the good ones run out.
export function tries(f, n = 400) {
  for (let i = 0; i < n; i++) {
    const v = f(i);
    if (v) return v;
  }
  throw new Error('no puzzle like that');
}
export const dec = (v) => Math.round(v * 1e6) / 1e6;

// ---------- stories ----------
export const FOES = ['Big Burpo', 'Captain Gulpbeard', 'Gloopzilla', 'The Abominable Snack-Man', 'Sir Scorch-a-Lot', 'King Zilch'];
const NOISE = ['a tuba', 'a sleepy cow', 'a rusty gate', 'a whale with the hiccups', 'thunder in a bucket', 'a trumpet full of soup'];
export const TREATS = ['pickle pies', 'cheese socks', 'jelly boots', 'moldy muffins', 'spicy bubbles', 'garlic lollipops', 'noodle hats', 'sour gum'];
// One of the stories, with its names filled in. {A} {B} are friends, {M} a big monster, {N} a noise, {T} a treat.
export function tale(r, list) {
  const [a, b] = names(r, 2, true),
    fill = { A: a, B: b, M: pick(r, FOES), N: pick(r, NOISE), T: pick(r, TREATS) };
  return pick(r, list).replace(/\{(\w)\}/g, (_, k) => fill[k]);
}
export { ri, pick, chance, shuffle, names };
