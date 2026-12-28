// facts.js: every small fact, like 7 + 8, has its own memory. The daily Zoom asks the ones he missed or had to count for.
// The record is shared with the adventure (its Brain), so what he learns in one place counts in the other. No screen code here.
//   S.fx['7+8'] = [right in a row, how shaky, usual time in ms, times asked]
import { make } from './gen.js';
import { weeks, week } from './plan.js';
import { lesson } from './days.js';

export const FACT_GENS = new Set(['add_fact', 'sub_fact', 'doubles', 'make_ten', 'bond_missing', 'mul_fact', 'div_fact']);
const TOO_LONG = /^(column_|add_big|sub_big|mul_big|mul_2d)/; // one of these takes a minute: no good for a race
export const SLOW = 5000; // longer than this and he is still counting
export const link = { brain: null }; // the adventure's Brain, when the game runs
const DAY = 864e5, GAPS = [DAY / 2, 2 * DAY, 6 * DAY, 14 * DAY, 30 * DAY];

// ---------- a name for the fact in a question ----------
const mulKey = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`;
export function factKey(ask) {
  const t = String(ask).replace(/\s/g, '').replace(/□/g, '?'), bond = /^(\d+)is(\d+)and\?$/.exec(t);
  if (bond) return +bond[1] <= 20 ? `${bond[1]}=${bond[2]}+?` : null;
  const m = /^(\d+|\?)([+−×÷])(\d+|\?)=(\d+|\?)$/.exec(t);
  if (!m) return null;
  const [a, b, c] = [m[1], m[3], m[4]].map((v) => (v === '?' ? null : +v));
  if (m[2] === '+') return c === null ? (a <= 10 && b <= 10 ? `${Math.min(a, b)}+${Math.max(a, b)}` : null) : c <= 20 ? `${c}=${a ?? b}+?` : null;
  if (m[2] === '−') return a === null ? null : a > 20 ? null : `${a}-${b ?? c}`;
  if (m[2] === '×') return c === null ? (a <= 12 && b <= 12 ? mulKey(a, b) : null) : c <= 144 ? `${c}/${a ?? b}` : null;
  if (a === null) return b <= 12 && c <= 12 ? mulKey(b, c) : null;
  return a <= 144 && (b ?? c) <= 12 ? `${a}/${b ?? c}` : null;
}

// ---------- what we know about a fact ----------
const inBrain = (k) => { const f = link.brain?.facts; return f ? f[k] || (k.includes('x') ? f[k.split('x').reverse().join('x')] : null) : null; };
export function look(S, key) {
  const a = S.fx?.[key], b = inBrain(key);
  if (a && (!b || a[3] >= b.n)) return { c: a[0], w: a[1], ms: a[2], n: a[3] };
  return b ? { c: b.c, w: b.w, ms: b.ms, n: b.n } : null;
}
// new: never asked. again: missed lately. slow: right, but he counts. sure: he just knows it. near: on the way.
export function stateOf(v) { return !v ? 'new' : v.w ? 'again' : v.c >= 2 && v.ms > SLOW ? 'slow' : v.c >= 3 ? 'sure' : 'near'; }
export function note(S, key, ok, ms) {
  if (!key) return false;
  const v = look(S, key) || { c: 0, w: 0, ms: 0, n: 0 }, was = stateOf(v);
  v.n++;
  if (ok) { v.c++; if (v.w) v.w--; v.ms = Math.round(v.ms ? v.ms * 0.6 + ms * 0.4 : ms); } else { v.c = 0; v.w = Math.min(3, v.w + 2); }
  (S.fx ||= {})[key] = [v.c, v.w, v.ms, v.n];
  tellBrain(key, v, ok);
  return was !== 'sure' && stateOf(v) === 'sure'; // true: this one is his now
}
function tellBrain(key, v, ok) {
  const B = link.brain;
  if (!B) return;
  const k = key.includes('x') && !B.facts[key] && B.facts[key.split('x').reverse().join('x')] ? key.split('x').reverse().join('x') : key, f = (B.facts[k] ||= {});
  Object.assign(f, v, { due: ok ? Date.now() + (v.ms > SLOW ? Math.min(2 * DAY, GAPS[Math.min(v.c - 1, 4)]) : GAPS[Math.min(v.c - 1, 4)]) : Date.now() });
  if (ok) f.r = 1;
}

// The facts he misses or counts for, worst first, as sums to print: ['8 + 5', '13 − 6', '7 × 8'].
export function shaky(S, most = 12) {
  const bad = Object.keys(S.fx || {}).map((k) => [k, look(S, k)]).filter(([, v]) => ['again', 'slow'].includes(stateOf(v))).sort((a, b) => b[1].w - a[1].w || b[1].ms - a[1].ms);
  return bad.map(([k]) => k.replace('+', ' + ').replace('-', ' − ').replace('x', ' × ').replace('/', ' ÷ ')).filter((t) => !t.includes('=')).slice(0, most);
}

// ---------- which facts to ask ----------
// The fact races of the last weeks, newest first, so older facts keep coming back until they are fast.
export function factGens(id, most = 6) {
  const now = week(id), out = new Map();
  for (let g = now.grade; g >= Math.max(0, now.grade - 1); g--)
    for (const q of weeks(g).reverse()) {
      if (out.size >= most) return [...out.values()];
      if (g === now.grade && q.week > now.week) continue;
      const s = lesson(q.id).sprint;
      if (s && FACT_GENS.has(s[0])) out.set(JSON.stringify(s), s);
    }
  return [...out.values()];
}
// The race of a week. A race with long sums becomes a race with facts.
export const raceGens = (w) => (!w.sprint ? [] : TOO_LONG.test(w.sprint[0]) ? factGens(w.id) : [w.sprint]);
const WEIGHT = { again: 9, slow: 5, near: 2.5, new: 2, sure: 0.25 };
export function nextFact(S, gens, r, recent = []) {
  const l = [];
  for (let i = 0; i < 26; i++) {
    const g = gens[Math.floor(r() * gens.length)];
    let p = null;
    try { p = make(g[0], g[1] || {}, r); } catch { continue; }
    const key = factKey(p.ask);
    if (!recent.includes(p.ask)) l.push({ p, key, t: key ? WEIGHT[stateOf(look(S, key))] : 1 });
  }
  let t = r() * l.reduce((a, q) => a + q.t, 0);
  return l.find((q) => (t -= q.t) <= 0) || l[0] || null;
}
// How many of these facts he just knows, from 0 to 1.
export function share(S, gens, r) {
  const seen = new Map();
  for (let i = 0; i < 80; i++) { const g = gens[i % gens.length]; try { const k = factKey(make(g[0], g[1] || {}, r).ask); if (k) seen.set(k, stateOf(look(S, k)) === 'sure'); } catch { /* that maker rests today */ } }
  return seen.size ? [...seen.values()].filter(Boolean).length / seen.size : 0;
}
// A short race on most days. Once nearly all of them are fast, day 2 is enough.
export function dailyRace(S, id, day, r) {
  const gens = factGens(id);
  return !gens.length || day > 3 || (day !== 2 && share(S, gens, r) >= 0.9) ? [] : dailySteps(id, 1);
}
export const dailySteps = (id, on) => (on ? [{ t: 'sprint', gens: factGens(id), week: `f${id[0]}`, secs: 60, daily: true }] : []);
