// climb.js: finding the right level with ten questions, most of which he can do. No screen code.
// It keeps a guess about how far he is (0 = first week of kindergarten, 6 = end of 5th grade) as a row of chances, and every answer
// shifts them. A careless slip or a lucky hit moves the guess a little, never all the way, so one bad moment cannot send him back years.
import { ladder } from './state.js';
import { lesson, fresh, proof } from './days.js';

const QUESTIONS = 10, SEARCH = 14, LADDERS = ['addsub', 'number', 'muldiv', 'fractions', 'shapes'];
const GOOD = 0.84, SURE = 0.92; // how likely he should get it, as far as we know: about 78 of 100 in the end, and nearly always at the start and after a miss
const STEP = 0.05, GRID = Array.from({ length: 6 / STEP + 1 }, (_, i) => i * STEP);
// How a game opens: a plain sum or plain tens and ones, never a tricky one.
const PLAIN = ['add_fact', 'sub_fact', 'add_2d', 'sub_2d', 'add_big', 'column_add', 'mul_fact', 'div_fact', 'tens_ones', 'digit_value', 'round_num', 'count_out', 'frac_name', 'dec_add'];
const plain = (q) => PLAIN.includes(Array.isArray(q) ? q[0] : q);
const placeOf = (w) => w.grade + (w.week - 1) / 36;
const right = (x, at) => 0.07 + 0.85 / (1 + Math.exp((at - x) / 0.09)); // the chance he gets a question from `at` when he is at x
const norm = (l) => { const s = l.reduce((a, b) => a + b, 0) || 1; return l.map((v) => v / s); };
const middle = (l, k = 0.5) => { let s = 0; for (let i = 0; i < l.length; i++) if ((s += l[i]) >= k) return GRID[i]; return 6; };
const bell = (x, m, sd) => Math.exp(-((x - m) ** 2) / (2 * sd * sd));

export class Climb {
  // start: the chances from what we know so far, made a bit wider, because nobody is equally far in everything
  constructor(name, start) {
    this.name = name;
    this.list = ladder(name);
    this.n = 0;
    this.p = norm(GRID.map((x) => 0.004 + GRID.reduce((a, y, j) => a + (Math.abs(x - y) < 1.5 ? start[j] * bell(x, y, 0.42) : 0), 0)));
  }
  // The question he gets right about this often, as far as we know now. low: nothing easier than this place. aim: one near this place.
  pick(chance, low = 0, aim = null) {
    const p = (w) => { const at = placeOf(w); return this.p.reduce((a, v, k) => a + v * right(GRID[k], at), 0); };
    let best = 0, d = 9;
    this.list.forEach((w, i) => {
      const at = placeOf(w), q = aim == null ? Math.abs(p(w) - chance) : Math.abs(at - aim) + (proof(lesson(w.id), 6).some(plain) ? 0 : 0.12);
      if (at >= low && q < d - 1e-6 && !this.asked?.has(i)) { d = q; best = i; }
    });
    if (d === 9) return (this.at = -1); // nothing left up here
    return (this.at = best);
  }
  get week() { return this.list[this.at]; }
  mark(ok) {
    const i = this.at, at = placeOf(this.list[i]);
    (this.asked ||= new Set()).add(i);
    this.n++;
    this.p = norm(this.p.map((v, k) => v * (ok ? right(GRID[k], at) : 1 - right(GRID[k], at))));
    return at;
  }
  // How many weeks of this ladder he has already. A little careful: better one easy week too many than a hole.
  get lo() { const m = middle(this.p, 0.33); return this.list.filter((w) => placeOf(w) < m - 0.02).length; }
}
// One good question about a week's own idea: something to type or do, never a lucky tap.
export function probe(w, r, seen, opening) {
  const t = proof(lesson(w.id), 6), order = [2, 3, 1, 4, 0, 5].filter((i) => t[i]).sort((a, b) => (opening ? plain(t[b]) - plain(t[a]) : 0));
  let back = null;
  for (const i of order) {
    const p = fresh(t[i], r, seen);
    if (!p) continue;
    if (p.mode !== 'pick' && p.mode !== 'explain') return p;
    back ||= p;
  }
  return back;
}
// ask(week, problem) -> true or false. guess: the grade he says he is in, or null. Kept apart from the screen so a robot can test it.
export async function findLevels(ask, r, guess = null) {
  const seen = new Set(), levels = {}, climbs = {};
  let all = norm(GRID.map((x) => (guess == null ? 0.02 + bell(x, 2.0, 1.9) : 0.012 + bell(x, guess + 0.3, 0.42)))), count = 0, chance = SURE;
  const many = guess == null ? SEARCH : QUESTIONS; // when nobody knows his grade it takes a few more, and the first ones may be harder
  // A proud second grader must not count three cats: the first ones come from the middle of the grade below, nothing easier in the
  // first four, and later only a grade lower after two misses in a row.
  const start = guess == null ? 0.9 : Math.max(0.15, guess - 0.5);
  let low = guess == null ? 0 : Math.max(0, guess - 1), missed = 0, hits = 0;
  // multiplying and fractions only once he is far enough to have met them
  const open = (name) => placeOf(ladder(name)[0]) < middle(all) + 0.3;
  for (let turn = 0, idle = 0; count < many && idle < 6; turn++) {
    const name = LADDERS[turn % LADDERS.length];
    if (!open(name)) { idle++; continue; }
    const c = (climbs[name] ||= new Climb(name, all));
    const opening = count < (guess == null ? 1 : 2);
    c.pick(chance, opening ? Math.max(low, start - 0.25) : low, opening ? start : null);
    if (c.at < 0) { idle++; continue; }
    const w = c.week, p = probe(w, r, seen, opening);
    if (!p) { idle++; continue; }
    idle = 0;
    count++;
    const ok = await ask(w, p, count), at = c.mark(ok);
    if (ok) hits++;
    missed = ok ? 0 : missed + 1;
    if (guess != null && count >= 4 && missed >= 2) { low = Math.max(0, low - 1); missed = 0; }
    // all right so far: a harder one. Many missed: an easier one. So it feels the same at the start of a grade and at its end.
    if (guess == null && count < 10) chance = ok ? 0.5 : 0.7; else chance = ok ? Math.max(0.4, Math.min(SURE, GOOD + (GOOD - hits / count) * 2)) : SURE;
    // what one ladder shows also says something about all the others, a little less
    const told = (l, k) => norm(l.map((v, i) => v * (k + (1 - 2 * k) / (1 + Math.exp(((ok ? 1 : -1) * (at - GRID[i])) / 0.2)))));
    all = told(all, 0.12);
    for (const n in climbs) if (n !== name) climbs[n].p = told(climbs[n].p, 0.25);
  }
  for (const name of LADDERS) levels[name] = (climbs[name] || new Climb(name, all)).lo;
  return { levels, grade: Math.max(0, Math.min(5, Math.floor(middle(all) + 0.08))), count };
}
