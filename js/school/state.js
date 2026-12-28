// state.js: what he has learned so far. Lives in the player's save as s.school. No screen code here, so tests can run it in node.
//   S.wk[id] = { s: 0 new, 1 learning, 2 passed, 3 knew it already, d: next day 1 to 5, again: 1 while he repeats a week,
//                r, n: right and asked, sc: best test %, ow: best % on the week's own idea, k: tests not passed yet, b: review step 0 to 5,
//                u: next review day, t: last played, pl: 1 when the guessing game put him past it and he never showed it, lost: 1 when it slipped,
//                grow: warm-ups to come for an idea that is still growing, gr: his last answers there, like '1101' }
import { NEW, LEARNING, PASSED, KNEW, MAX_TESTS, MAX_LOG } from './merge.js';
import { weeks, week, nextWeek, needsOf, allWeeks, unitWeeks, STANDARDS, GRADES } from './plan.js';

export { NEW, LEARNING, PASSED, KNEW };
export { fresh, schoolOf, mergeSchool } from './merge.js';
export const PASS = 0.8; // eight out of ten is enough
export const REVIEW = [2, 7, 16, 35, 80]; // days until an idea comes back
const KEEP_DAYS = 420;

// Days are whole numbers in his own time zone, so "two days later" means two sleeps.
export const dayNo = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 864e5);
export const dateOf = (n) => new Date(n * 864e5 + new Date(n * 864e5).getTimezoneOffset() * 60000);

export const rec = (S, id) => (S.wk[id] ||= { s: 0, d: 1, r: 0, n: 0 });
export const peek = (S, id) => S.wk[id] || { s: 0, d: 1, r: 0, n: 0 };
export const isDone = (S, id) => peek(S, id).s >= PASSED;
export const isUnit = (w) => w.week % 6 === 0;

// ---------- where he is ----------
export function current(S) {
  if (S.g < 0) return null;
  if (S.at && week(S.at) && !isDone(S, S.at)) return S.at;
  const from = S.at && week(S.at) ? S.at : weeks(S.g)[0].id;
  return openAfter(S, from) || weeks(S.g).find((w) => !isDone(S, w.id) && !growing(S, w.id))?.id || comeBack(S, S.g) || null;
}
// The first week from here on that is not finished. Before the next grade starts, the ideas that are still growing get one more visit.
function openAfter(S, id) {
  for (let w = week(id), g = w?.grade; w; w = nextWeek(w.id)) {
    if (w.grade !== g) { const back = comeBack(S, g); if (back) return back; g = w.grade; }
    if (!isDone(S, w.id) && !growing(S, w.id)) return w.id;
  }
  return null;
}

// ---------- ideas that need more time ----------
// After two missed tests nobody stays stuck. He goes on with the next week, and the idea comes back in the next five warm-ups
// and in the next review week. When he gets eight of his last ten there, it is his.
const WARMUPS = 5, LAST = 10;
export const growing = (S, id) => peek(S, id).grow != null && !isDone(S, id);
const comeBack = (S, g) => weeks(g).find((w) => mayReturn(S, w.id))?.id;
const mayReturn = (S, id) => growing(S, id) && !peek(S, id).grow && peek(S, id).k < 3;
function letGrow(S, id, t) {
  Object.assign(S.wk[id], { grow: WARMUPS, gr: '' });
  const next = openAfter(S, id);
  if (next && next !== id) goTo(S, next, t);
}
// Which of them a day of week `id` warms up with: the ones that wait for a warm-up, and all of them in a review week.
export const growList = (S, id) => Object.keys(S.wk).filter((x) => x !== id && growing(S, x) && week(x)?.grade >= week(id).grade - 1 && (S.wk[x].grow > 0 || isUnit(week(id))))
  .sort((a, b) => S.wk[b].grow - S.wk[a].grow || S.wk[a].t - S.wk[b].t).slice(0, 2);
export function growAnswer(S, id, ok) { if (growing(S, id)) S.wk[id].gr = ((S.wk[id].gr || '') + (ok ? 1 : 0)).slice(-LAST); }
// A day with a warm-up is over. Gives back the ideas that are his now.
export function growDay(S, ids = [], t = Date.now()) {
  return ids.filter((id) => {
    if (!growing(S, id)) return false;
    S.wk[id].grow = Math.max(0, S.wk[id].grow - 1);
    return ripe(S, id, t);
  });
}
function ripe(S, id, t) {
  const l = peek(S, id).gr || '', right = [...l].filter((q) => q === '1').length;
  if (!growing(S, id) || l.length < LAST - 2 || right / l.length < PASS) return false;
  grown(S, id, t);
  return true;
}
export function grown(S, id, t = Date.now()) {
  const w = rec(S, id);
  w.s = Math.max(w.s, PASSED);
  w.b ??= 0;
  w.u = dayNo(t) + REVIEW[0];
  w.d = 5;
  for (const k of ['grow', 'gr', 'again', 'lost', 'warm']) delete w[k];
}
export function goTo(S, id, t = Date.now()) {
  S.at = id;
  S.att = t;
  S.g = week(id).grade;
}
export function pickGrade(S, g, t = Date.now()) {
  const open = weeks(g).find((w) => !isDone(S, w.id));
  goTo(S, (open || weeks(g)[0]).id, t);
  S.placed ||= dayNo(t);
}

// ---------- in the middle of a day ----------
// Where he stopped, so he goes on right there: which day, how the day was made (seed, reviews), the step, and what he answered.
//   S.mid = { id, day, seed, ids, race, at, res: [[step, ok, first, tries, given, why], ...], t }
export const midOf = (S, id, day) => (S.mid && S.mid.id === id && S.mid.day === day && dayNo() - dayNo(S.mid.t * 1000) < 8 ? S.mid : null);

// ---------- a day is over ----------
export function finishDay(S, id, day, t = Date.now()) {
  const w = rec(S, id);
  if (w.s < PASSED) w.s = LEARNING;
  if (day === w.d) w.d = w.again && day === 1 ? 5 : Math.min(5, day + 1);
  w.t = Math.floor(t / 1000);
  S.fin = dayNo(t); // so the map can say "Done for today!"
  if (S.mid?.id === id) delete S.mid;
  S.at === id || isDone(S, id) || goTo(S, id, t);
  return w;
}
// Answers from lessons, stories, reviews and Field Trips.
// where: 0 in a lesson, 1 on a Field Trip, 2 extra practice, 3 a quick fact (facts have no week).
export function counted(S, where, t = Date.now()) {
  const today = dayNo(t), d = (S.did[today] ||= [0, 0, 0, 0]);
  d[where]++;
  if (d[0] + d[1] + d[2] + d[3] === 1) for (const k in S.did) if (k < today - 180) delete S.did[k];
}
export const countOf = (S, days, today = dayNo()) => Object.entries(S.did).filter(([d]) => today - d < days).reduce((a, [, q]) => a.map((v, i) => v + (q[i] || 0)), [0, 0, 0, 0]);
export function answered(S, id, ok, miss, t = Date.now(), where = 0) {
  counted(S, where, t);
  const w = rec(S, id);
  w.n++;
  if (ok) w.r++;
  if (w.n > 400) { w.n = Math.round(w.n / 2); w.r = Math.round(w.r / 2); }
  if (!ok && miss) S.log = [...S.log, [dayNo(t), id, miss.why || '', short(miss.ask), short(miss.given), short(miss.ans)]].slice(-MAX_LOG);
}
export const short = (v, n = 90) => {
  const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};
// How many he got right of the week's own idea, and of every older week in the test. results: [{ ok, week, own }]
export function tally(results, id) {
  const by = {};
  for (const q of results) { const k = q.own ? id : q.week === id ? '' : q.week; if (k) { (by[k] ||= [0, 0])[1]++; if (q.ok) by[k][0]++; } }
  const own = by[id] || null;
  delete by[id];
  return { own, by };
}
const enough = (q) => !q || !q[1] || q[0] / q[1] >= PASS - 1e-9;
// Boss Test, Unit Test or "I already know this". Eight out of ten overall, and eight out of ten on the week's own idea.
// own: [right, asked] on this week's idea. by: { week: [right, asked] } for the older ideas in the test. misses: [{ ask, given, ans }]
export function testDone(S, id, { r, n, kind = 'boss', misses = [], own = null, by = {} }, t = Date.now()) {
  const w = rec(S, id), sc = Math.round((r / n) * 100), pass = enough([r, n]) && enough(own), now = dayNo(t);
  S.tests = [...S.tests, { id, kind, t: Math.floor(t / 1000), r, n, ok: pass ? 1 : 0, ...(own ? { own } : {}), miss: misses.slice(0, 6).map((m) => [short(m.ask), short(m.given), short(m.ans)]) }].slice(-MAX_TESTS);
  w.sc = Math.max(w.sc || 0, sc);
  if (own?.[1]) w.ow = Math.max(w.ow || 0, Math.round((own[0] / own[1]) * 100));
  w.t = Math.floor(t / 1000);
  if (kind !== 'out') S.fin = now;
  if (S.mid?.id === id) delete S.mid;
  for (const k in by) { olderIdea(S, k, enough(by[k]), now); ripe(S, k, t); }
  if (pass) {
    const was = w.s;
    w.s = Math.max(w.s, kind === 'out' ? KNEW : PASSED);
    if (kind !== 'out' && was === KNEW) w.s = KNEW;
    if (was < PASSED || w.pl) { w.b = 0; w.u = now + REVIEW[0]; }
    for (const k of ['again', 'warm', 'grow', 'gr', 'pl', 'lost']) delete w[k];
    w.d = 5;
    const next = openAfter(S, id);
    if (next && (S.at === id || !S.at || isDone(S, S.at))) goTo(S, next, t);
  } else if (kind !== 'out') {
    w.s = Math.max(w.s, LEARNING);
    w.k = (w.k || 0) + 1;
    w.again = 1;
    delete w.warm;
    w.d = 1;
    w.last = sc;
    if (w.k >= 2) letGrow(S, id, t);
  }
  return { pass, sc, ownIdea: !enough(own), grow: growing(S, id), next: current(S) };
}
// An older idea in a test: missed means it comes back tomorrow and no longer counts as his.
function olderIdea(S, id, ok, now) {
  const q = S.wk[id];
  if (q) growAnswer(S, id, ok);
  if (!q || q.s < PASSED) return;
  if (ok) { delete q.lost; return; }
  q.lost = 1;
  q.b = Math.max(0, (q.b || 0) - 1);
  q.u = now + 1;
}
// When a week goes badly: which earlier ideas should he firm up first?
export function needFirst(S, id) {
  const w = peek(S, id);
  if (!w.k || (w.k < 2 && (w.last ?? 100) >= 50)) return [];
  const weak = (n) => { const q = peek(S, n); return q.s < PASSED || (q.n > 5 && q.r / q.n < 0.7) || q.lost; };
  return needsOf(id).filter((n) => weak(n) && !(w.warm || []).includes(n));
}
// He warmed up with that one, so it is not offered again before the next test.
export function warmed(S, id, need) { const w = rec(S, id); w.warm = [...(w.warm || []), need]; }

// ---------- ideas that come back ----------
export function dueWeeks(S, today = dayNo()) {
  return Object.keys(S.wk).filter((id) => S.wk[id].s >= PASSED && S.wk[id].u <= today && week(id)).sort((a, b) => S.wk[a].u - S.wk[b].u);
}
// Which weeks the review day asks about: what is due first, then the ones he is least sure of, then what this week leans on.
// Review is for keeping new ideas, not for babies: nothing from two grades down, and at most a quarter from the grade below.
export function reviewList(S, id, n = 8, today = dayNo()) {
  const g = week(id).grade, near = (x) => x !== id && week(x)?.grade >= g - 1, out = dueWeeks(S, today).filter(near);
  const rest = Object.keys(S.wk).filter((x) => near(x) && !out.includes(x) && S.wk[x].s >= PASSED);
  rest.sort((a, b) => sure(S, a) - sure(S, b) || (S.wk[b].t || 0) - (S.wk[a].t || 0));
  const all = [...out, ...rest, ...needsOf(id).filter((x) => near(x) && !out.includes(x) && !rest.includes(x))];
  const low = all.filter((x) => week(x).grade < g).slice(0, Math.floor(n / 4)), own = all.filter((x) => week(x).grade >= g).slice(0, n - low.length);
  const fill = own.length ? [...own, id] : [id]; // early in the year there is not much to look back at, so this week helps out
  for (let i = 0; own.length + low.length < n; i++) own.push(fill[i % fill.length]);
  return low.length ? [low[0], ...own.slice(0, 3), ...low.slice(1), ...own.slice(3)] : own;
}
const sure = (S, id) => (S.wk[id].b || 0) + (S.wk[id].n ? S.wk[id].r / S.wk[id].n : 0.5);
export function reviewed(S, id, ok, today = dayNo()) {
  const w = S.wk[id];
  if (!w || w.s < PASSED) return;
  if (ok && w.u > today) return; // early practice is nice, but only a real wait shows that it stuck
  w.b = ok ? Math.min(REVIEW.length, (w.b || 0) + 1) : Math.max(0, (w.b || 0) - 1);
  if (ok && w.b >= 2) delete w.pl;
  w.u = today + REVIEW[Math.min(REVIEW.length - 1, ok ? w.b : 0)];
  if (ok) delete w.lost; else w.lost = 1;
}

// ---------- standards, in plain steps ----------
// Only what he really showed counts. Weeks the guessing game skipped say so until a test or two reviews back them up.
export const STANDING = ['Not started', 'Learning', 'Got it', 'Still got it later', 'Placed past it, not tested yet', 'Still growing'];
export function standing(S, code) {
  const own = allWeeks().filter((w) => w.codes.includes(code) && GRADES[w.grade] === gradeOf(code));
  const from = own.length ? own : allWeeks().filter((w) => w.codes.includes(code)), list = from.map((w) => peek(S, w.id));
  if (!list.some((q) => q.s > NEW)) return 0;
  if (from.some((w) => growing(S, w.id))) return 5;
  if (!list.every((q) => q.s >= PASSED && !q.lost)) return 1;
  if (list.some((q) => q.pl)) return 4;
  return list.every((q) => (q.b || 0) >= 2) ? 3 : 2;
}
const CODE_GRADE = Object.fromEntries(STANDARDS.map((s) => [s.code, s.grade]));
const gradeOf = (code) => CODE_GRADE[code];

// ---------- time ----------
export function addTime(S, seconds, today = dayNo()) {
  S.time[today] = Math.round((S.time[today] || 0) + Math.max(0, Math.min(3600, seconds)));
  for (const d in S.time) if (d < today - KEEP_DAYS) delete S.time[d];
}
// This calendar week, Sunday first: did he do school, and was it a school day?
export function thisWeek(S, today = dayNo()) {
  const dow = dateOf(today).getDay();
  return Array.from({ length: 7 }, (_, i) => {
    const d = today - dow + i;
    return { day: d, dow: i, secs: S.time[d] || 0, school: S.set.days.includes(i), today: d === today, past: d < today };
  });
}
// School days in a row. A weekend or a free day does not break it, and today still has time.
export function streak(S, today = dayNo()) {
  let n = 0;
  for (let d = today; today - d < 400; d--) {
    if ((S.time[d] || 0) > 60) n++;
    else if (d !== today && S.set.days.includes(dateOf(d).getDay())) break;
  }
  return n;
}
export const sprintBest = (S, id) => S.best[id] || 0;
export function sprintDone(S, id, n) {
  const old = sprintBest(S, id);
  if (n > old) S.best[id] = n;
  return { best: Math.max(old, n), record: n > old && old > 0, first: !old };
}

// ---------- placement: a short ladder for every strand ----------
// levels: { strand: how many weeks of that strand he already has }. Weeks below the level count as known.
// grade: where he starts. Only the grade just below may come back in reviews, spread over the first weeks.
export function place(S, levels, t = Date.now(), grade = 0) {
  const today = dayNo(t);
  let i = 0;
  for (const strand in levels) {
    for (const w of ladder(strand).slice(0, levels[strand])) {
      const q = rec(S, w.id);
      if (q.s >= PASSED) continue;
      Object.assign(q, { s: KNEW, pl: 1, b: 0, d: 5, t: Math.floor(t / 1000) });
      if (w.grade >= grade - 1) q.u = today + 3 + ((i++ * 5) % 40);
    }
  }
  S.placed = today;
}
export const LADDERS = { number: ['number', 'decimals'], addsub: ['addsub', 'facts'], muldiv: ['muldiv', 'algebra'], fractions: ['fractions'], shapes: ['geometry', 'measure', 'time', 'money', 'data'] };
export const ladder = (name) => allWeeks().filter((w) => LADDERS[name].includes(w.strand) && w.week < 36);
// The grade to start in: the first one where he still has a good share of the big ideas to learn.
export function startGrade(S, floor = 0) {
  for (let g = floor; g < 6; g++) {
    const l = weeks(g), known = l.filter((w) => isDone(S, w.id)).length;
    if (known / l.length < 0.7) return g;
  }
  return 5;
}

// ---------- grades ----------
export function gradeProgress(S, g) {
  const l = weeks(g), done = l.filter((w) => isDone(S, w.id)).length;
  // an idea that had its warm-ups and its last visit does not hold up the whole year: grown-ups see that it is still growing
  const finished = l.every((w) => isDone(S, w.id) || (growing(S, w.id) && !mayReturn(S, w.id)));
  return { done, all: l.length, finished, growing: l.filter((w) => growing(S, w.id)).map((w) => w.id), placed: l.filter((w) => peek(S, w.id).pl).length };
}
export { unitWeeks };
