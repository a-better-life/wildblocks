// What he knows, and when things come back: state.js, merge.js, days.js and the placement game, without a screen.
import assert from 'node:assert/strict';
import * as st from '../js/school/state.js';
import { mergeSchool } from '../js/school/merge.js';
import { load, week, weeks, allWeeks } from '../js/school/plan.js';
import { dayPlan, outPlan, reteachPlan, extraPlan, tripGens, fresh, lesson, ownNames, proof, testItems, meets } from '../js/school/days.js';
import { factKey, note, look, stateOf, share, factGens, nextFact, link } from '../js/school/facts.js';
import { path } from '../js/school/show.js';
import { fits, read, blanks } from '../js/school/boards.js';
import { findLevels, probe } from '../js/school/climb.js';
import { check, make } from '../js/school/gen.js';
import { LINES } from '../js/school/lines.js';
import { rng } from '../js/school/rand.js';
import { toQuestion } from '../js/school/question.js';

let n = 0;
const ok = (name, f) => { try { f(); n++; } catch (e) { console.log('BAD ', name, '\n', e.message); process.exitCode = 1; } };
const T0 = new Date(2026, 8, 7, 15).getTime(), DAY = 864e5;
for (const g of [0, 1, 2, 3, 4, 5]) await load(g);

ok('a perfect week ends in the next week', () => {
  const S = st.fresh(); st.pickGrade(S, 2, T0);
  for (let d = 1; d <= 4; d++) { assert.equal(st.peek(S, '2-01').d, d); st.finishDay(S, '2-01', d, T0 + d * DAY); }
  assert.equal(st.testDone(S, '2-01', { r: 10, n: 10 }, T0 + 5 * DAY).pass, true);
  assert.equal(st.current(S), '2-02'); assert.equal(S.wk['2-01'].s, st.PASSED); assert.equal(S.wk['2-01'].u, st.dayNo(T0 + 5 * DAY) + 2);
});
ok('eight of ten passes, seven does not, and then days 1 and 5 come again', () => {
  const S = st.fresh(); st.pickGrade(S, 1, T0); assert.equal(st.testDone(S, '1-01', { r: 8, n: 10 }, T0).pass, true);
  assert.equal(st.testDone(S, '1-02', { r: 7, n: 10 }, T0).pass, false); const w = S.wk['1-02']; assert.equal(w.d, 1); assert.equal(w.again, 1); st.finishDay(S, '1-02', 1, T0); assert.equal(w.d, 5); assert.equal(st.current(S), '1-02');
  assert.equal(st.testDone(S, '1-02', { r: 9, n: 10 }, T0).pass, true); assert.equal(w.again, undefined); assert.equal(st.current(S), '1-03');
});
ok('after two hard tests the school offers what the week leans on', () => {
  const S = st.fresh(); st.pickGrade(S, 2, T0); st.testDone(S, '2-13', { r: 5, n: 10 }, T0); assert.deepEqual(st.needFirst(S, '2-13'), []); st.testDone(S, '2-13', { r: 5, n: 10 }, T0); assert.ok(st.needFirst(S, '2-13').length > 0); st.testDone(S, '2-14', { r: 2, n: 10 }, T0); assert.ok(st.needFirst(S, '2-14').length > 0, 'a very low test offers it at once');
});
const miss = { r: 7, n: 10, own: [4, 6] };
ok('after two missed tests he goes on, and the idea keeps growing', () => {
  const S = st.fresh(), now = Date.now();
  st.pickGrade(S, 2, now);
  assert.equal(st.testDone(S, '2-13', miss, now).grow, false, 'one miss: this week once more');
  assert.equal(st.testDone(S, '2-13', miss, now).grow, true);
  assert.equal(st.current(S), '2-14', 'the next week waits');
  assert.equal(st.isDone(S, '2-13'), false);
  const code = week('2-13').codes.find((c) => st.standing(S, c) === 5);
  assert.ok(code && st.STANDING[5] === 'Still growing', 'grown-ups see it');
  assert.ok(!/fail/i.test(JSON.stringify(LINES)), 'nobody says failed');
});
ok('it comes back in the next five warm-ups and in the next review week, not in a test and not after that', () => {
  const S = st.fresh(), now = Date.now(), warm = (id, d) => dayPlan(S, id, d, 'x').steps.filter((q) => q.t === 'ask' && q.week === '2-13' && ['warm', 'review'].includes(q.part)).length;
  st.pickGrade(S, 2, now);
  for (let i = 0; i < 2; i++) st.testDone(S, '2-13', miss, now);
  const did = [];
  for (const [id, days] of [['2-14', [1, 2, 3, 4, 5]], ['2-15', [1, 2]], ['2-18', [1, 2, 3, 4]]]) for (const d of days) {
    const plan = dayPlan(S, id, d, 'x');
    did.push(warm(id, d));
    if (d < 5) { assert.deepEqual(plan.steps.slice(0, 1).map((q) => q.part), [d === 4 ? 'review' : did.at(-1) ? 'warm' : plan.steps[0].part]); st.growDay(S, plan.made.grow, now); }
  }
  assert.deepEqual(did.map((n) => (n ? 1 : 0)), [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1], did.join());
});
ok('eight right of the last ten in the warm-ups, and the idea is his', () => {
  const S = st.fresh(), now = Date.now();
  st.pickGrade(S, 2, now);
  for (let i = 0; i < 2; i++) st.testDone(S, '2-13', miss, now);
  for (let d = 0; d < 3; d++) { for (const a of [1, 1]) st.growAnswer(S, '2-13', a); assert.deepEqual(st.growDay(S, ['2-13'], now), [], 'six answers are not enough'); }
  st.growAnswer(S, '2-13', 0); st.growAnswer(S, '2-13', 1);
  assert.deepEqual(st.growDay(S, ['2-13'], now), ['2-13']);
  assert.equal(st.isDone(S, '2-13'), true); assert.equal(S.wk['2-13'].grow, undefined); assert.equal(st.current(S), '2-14'); assert.ok(S.wk['2-13'].u > st.dayNo(now));
});
ok('a child who gets 70 of 100 right finishes the year: never more than two tests in a row about one week, never stuck', () => {
  for (let seed = 1; seed < 7; seed++) {
    const S = st.fresh(), r = rng(seed * 77), got = (n) => Array.from({ length: n }, () => r() < 0.7).filter(Boolean).length;
    let t = Date.now(), tests = 0, row = 0, was = '';
    st.pickGrade(S, 2, t);
    while (S.g === 2 && tests < 200) {
      const id = st.current(S), again = st.peek(S, id).again;
      for (const d of again ? [1] : [1, 2, 3, 4]) { const l = st.growList(S, id); for (const x of l) for (let i = 0; i < 2; i++) st.growAnswer(S, x, r() < 0.7); st.finishDay(S, id, d, (t += DAY)); st.growDay(S, l, t); }
      const own = got(6), old = got(4);
      row = id === was ? row + 1 : 1; was = id; tests++;
      assert.ok(row <= 2, `${id} for the ${row}. time`);
      st.testDone(S, id, { r: own + old, n: 10, own: [own, 6] }, (t += DAY));
    }
    const p = st.gradeProgress(S, 2);
    assert.ok(S.g === 3 && p.finished && tests <= 90, `${tests} tests, grade ${S.g}, ${JSON.stringify(p)}`);
    if (seed === 1) console.log(`     70 of 100 right: a year with ${tests} tests, ${p.done} ideas his, ${p.growing.length} still growing`);
  }
});
ok('a new word is always explained before he needs it', () => {
  const S = st.fresh(); st.pickGrade(S, 2); let words = 0;
  for (const w of allWeeks()) {
    const l = dayPlan(S, w.id, 1, 'x').steps.filter((q) => ['words', 'say', 'do'].includes(q.t));
    for (const [word] of lesson(w.id).words || []) {
      const card = l.findIndex((q) => q.t === 'words' && q.words.some((x) => x[0] === word)), use = l.findIndex((q) => q.t !== 'words' && meets(q, word));
      words++;
      assert.ok(card >= 0 && (use < 0 || card < use), `${w.id}: "${word}" is used on page ${use + 2} and explained on page ${card + 2}`);
    }
  }
  assert.ok(words > 300, `${words} words`);
});
ok('ideas come back after 2, 7, 16, 35 and 80 days, and sooner after a miss', () => {
  const S = st.fresh(); st.pickGrade(S, 2, T0); st.testDone(S, '2-01', { r: 10, n: 10 }, T0); let day = st.dayNo(T0); const gaps = [];
  for (let i = 0; i < 6; i++) { gaps.push(S.wk['2-01'].u - day); day = S.wk['2-01'].u; assert.deepEqual(st.dueWeeks(S, day - 1), []); assert.deepEqual(st.dueWeeks(S, day), ['2-01']); st.reviewed(S, '2-01', true, day); } assert.deepEqual(gaps, [2, 7, 16, 35, 80, 80]);
  st.reviewed(S, '2-01', false, day); assert.equal(S.wk['2-01'].u, day + 2); assert.equal(S.wk['2-01'].lost, 1);
});
ok('knowing it already skips the week, and the pointer never lands on a finished week', () => {
  const S = st.fresh(); st.pickGrade(S, 3, T0); st.testDone(S, '3-02', { r: 5, n: 5, kind: 'out' }, T0); assert.equal(S.wk['3-02'].s, st.KNEW); assert.equal(st.current(S), '3-01'); st.testDone(S, '3-01', { r: 5, n: 5, kind: 'out' }, T0); assert.equal(st.current(S), '3-03');
});
ok('a finished grade leads to the next one', () => { const S = st.fresh(); st.pickGrade(S, 0, T0); for (const w of weeks(0)) st.testDone(S, w.id, { r: 9, n: 10 }, T0); assert.equal(st.gradeProgress(S, 0).finished, true); assert.equal(st.current(S), '1-01'); });
ok('standards go from not started to still got it later', () => {
  const S = st.fresh(), code = '2.NBT.B.5', own = allWeeks().filter((w) => w.grade === 2 && w.codes.includes(code)); st.pickGrade(S, 2, T0); assert.equal(st.standing(S, code), 0); st.answered(S, own[0].id, true); st.finishDay(S, own[0].id, 1, T0); assert.equal(st.standing(S, code), 1); for (const w of own) st.testDone(S, w.id, { r: 9, n: 10 }, T0); assert.equal(st.standing(S, code), 2); for (const w of own) S.wk[w.id].b = 2; assert.equal(st.standing(S, code), 3);
});
ok('a full save of six years stays small', () => {
  const S = st.fresh(); for (const w of allWeeks()) { st.testDone(S, w.id, { r: 7, n: 10, misses: Array.from({ length: 6 }, () => ({ ask: 'x'.repeat(200), given: '515', ans: '65' })) }, T0); st.testDone(S, w.id, { r: 9, n: 10 }, T0); st.sprintDone(S, w.id, 20); for (let i = 0; i < 40; i++) st.answered(S, w.id, i % 3 > 0, { why: 'forgot-ten', ask: 'y'.repeat(120), given: 1, ans: 2 }, T0); } for (let i = 0; i < 900; i++) { st.addTime(S, 700, st.dayNo(T0) + i); for (let k = 0; k < 40; k++) st.counted(S, k % 4, T0 + i * DAY); } link.brain = null; for (let a = 0; a <= 12; a++) for (let b = 0; b <= 12; b++) for (const k of [`${a}+${b}`, `${a + b}-${a}`, `${a}x${b}`, `${a * b}/${a}`]) note(S, k, true, 4321);
  const kb = JSON.stringify(S).length / 1024; assert.ok(kb < 60, `${kb.toFixed(0)} KB`); console.log(`     six years of school: ${kb.toFixed(0)} KB`);
});

ok('a test wants 8 of 10 overall and 8 of 10 on the week itself', () => {
  const S = st.fresh(); st.pickGrade(S, 2, T0); const res = (own, old) => [...own.map((q) => ({ ok: !!q, week: '2-06', own: true })), ...old.map((q) => ({ ok: !!q, week: '2-05', own: false }))];
  const run = (l) => st.testDone(S, '2-06', { r: l.filter((q) => q.ok).length, n: l.length, ...st.tally(l, '2-06') }, T0);
  st.testDone(S, '2-05', { r: 10, n: 10 }, T0); let o = run(res([1, 1, 1, 0, 0], [1, 1, 1, 1, 1, 1, 1])); assert.equal(o.pass, false); assert.equal(o.ownIdea, true); assert.equal(st.isDone(S, '2-06'), false); assert.equal(S.wk['2-06'].ow, 60);
  o = run(res([1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 0, 1])); assert.equal(o.pass, true); assert.equal(S.wk['2-06'].ow, 80); assert.equal(S.wk['2-05'].lost, undefined);
});
ok('an older week missed in a unit test comes back tomorrow and stops counting as known', () => {
  const S = st.fresh(), day = st.dayNo(T0), code = week('2-05').codes[0]; st.pickGrade(S, 2, T0); for (const w of weeks(2)) if (w.codes.includes(code)) st.testDone(S, w.id, { r: 10, n: 10 }, T0); assert.equal(st.standing(S, code), 2);
  const l = [...Array(10).fill({ ok: true, week: '2-06', own: true }), { ok: false, week: '2-05', own: false }, { ok: true, week: '2-06', own: false }]; assert.deepEqual(st.tally(l, '2-06'), { own: [10, 10], by: { '2-05': [0, 1] } });
  assert.equal(st.testDone(S, '2-06', { r: 11, n: 12, ...st.tally(l, '2-06') }, T0).pass, true); assert.equal(S.wk['2-05'].u, day + 1); assert.equal(st.standing(S, code), 1); st.reviewed(S, '2-05', true, day + 1); assert.equal(st.standing(S, code), 2);
});
ok('weeks the guessing game skipped are never shown as known', () => {
  const S = st.fresh(); st.place(S, { addsub: 30, number: 30, muldiv: 0, fractions: 0, shapes: 0 }, T0); const id = Object.keys(S.wk)[0], code = week(id).codes.find((c) => st.standing(S, c) === 4); assert.ok(code, 'says it is not tested yet'); assert.equal(st.STANDING[4].includes('not tested'), true);
  st.testDone(S, id, { r: 5, n: 5, kind: 'out' }, T0); assert.equal(S.wk[id].pl, undefined);
});
ok('every test has at least five questions about its own week, and every older question knows where it is from', () => {
  let lost = 0, all = 0; for (const w0 of allWeeks()) { const w = lesson(w0.id), l = testItems(w), own = l.filter((q) => q.from === w.id); assert.ok(own.length >= 5, `${w.id} has ${own.length}`); for (const q of own) assert.ok(ownNames(w).has(q.g[0])); all += l.length; lost += l.filter((q) => !q.from).length; assert.ok(proof(w).length === 5 && proof(w).every((g) => ownNames(w).has(g[0])), w.id); }
  assert.ok(lost / all < 0.05, `${lost} of ${all} have no home`);
});
ok('test out, review and extra practice only ask the idea of their own week', () => {
  const S = st.fresh(); st.pickGrade(S, 1, T0); for (const w of weeks(1).slice(0, 12)) st.testDone(S, w.id, { r: 10, n: 10 }, T0);
  for (const w0 of allWeeks()) { const w = lesson(w0.id); for (const s of outPlan(S, w.id, 3).steps) if (s.t === 'ask') assert.ok(ownNames(w).has(s.gen[0]), `${w.id} ${s.gen[0]}`); assert.equal(extraPlan(S, w.id, 2).steps.filter((s) => s.t === 'ask').length, 10); }
  for (const s of dayPlan(S, '1-13', 4, 5).steps) if (s.t === 'ask') assert.ok(ownNames(lesson(s.week)).has(s.gen[0]), `${s.week} ${s.gen[0]}`);
});
ok('no solo problem is dropped, and no clock prints 5, 10, 15 when he is on his own', () => {
  const S = st.fresh(); st.pickGrade(S, 0, T0); for (const w0 of allWeeks()) { const w = lesson(w0.id); for (let d = 1; d <= 5; d++) for (const s of dayPlan(S, w.id, d, 11).steps) if (s.t === 'ask' && ['solo', 'story', 'review', 'test'].includes(s.part)) assert.ok(!(s.p.b?.k === 'clock' && s.p.b.five), w.id); assert.equal(dayPlan(S, w.id, 1, 1).steps.filter((s) => s.part === 'solo').length - 1, w.solo.length, w.id); }
});
ok('after a missed test day 1 is not the same lesson again', () => {
  const S = st.fresh(); st.pickGrade(S, 0, T0); for (const w0 of allWeeks()) { const w = lesson(w0.id), said = new Set([w.hook, ...w.learn.map((s) => s.say)]); st.testDone(S, w.id, { r: 3, n: 10 }, T0); const p = dayPlan(S, w.id, 1, 4); assert.ok(!p.steps.some((s) => s.t !== 'ask' && s.t !== 'big' && said.has(s.say)), w.id); assert.ok(p.steps.length >= 12, w.id); }
});
ok('Show me finds a way for every hands-on step', () => {
  let n = 0; for (const w0 of allWeeks()) { const w = lesson(w0.id); for (const s of [...w.learn, ...(w.again || [])]) if (s.do?.want && !blanks(s.b)) { const p = path(s.b, s.do.want); assert.ok(p?.length, `${w.id} ${JSON.stringify(s.do)}`); assert.ok(fits(read(p.at(-1)), s.do.want)); n++; } } assert.ok(n > 200);
});

// ---------- number facts ----------
ok('a fact has one name, however it is asked', () => {
  const same = [['8 + 5 = ?', '5+8'], ['5 + 8 = ?', '5+8'], ['? + 6 = 10', '10=6+?'], ['7 + ? = 10', '10=7+?'], ['13 − 5 = ?', '13-5'], ['7 × 4 = ?', '4x7'], ['4 × ? = 28', '28/4'], ['28 ÷ 4 = ?', '28/4'], ['8 is 3 and ?', '8=3+?'], ['35 + ? = 100', null], ['How many?', null]]; for (const [a, k] of same) assert.equal(factKey(a), k, a);
});
ok('the daily Zoom finds the facts he counts for, and learns them away', () => {
  const S = st.fresh(), r = rng(5), gens = factGens('2-04'); assert.ok(gens.length > 1); link.brain = null;
  // a robot who knows small sums at once, counts for the ones past ten, and gets a little faster every time
  const ms = {}, asked = {}; const race = () => { const recent = []; for (let i = 0; i < 14; i++) { const q = nextFact(S, gens, r, recent); recent.push(q.p.ask); if (recent.length > 4) recent.shift(); const hard = q.p.ans > 10 || /1\d −/.test(q.p.ask), k = q.key; ms[k] = ms[k] ? ms[k] * 0.72 : hard ? 11000 : 1800; asked[k] = (asked[k] || 0) + 1; note(S, k, ms[k] < 10000 || r() < 0.6, ms[k]); } };
  const start = share(S, gens, rng(1)); for (let d = 0; d < 60; d++) race(); const end = share(S, gens, rng(1)); assert.equal(start, 0); assert.ok(end > 0.6, `${Math.round(end * 100)}% sure after 60 races`); console.log(`     60 races of a minute: ${Math.round(end * 100)}% of his facts are quick now, ${Object.keys(S.fx).length} facts met`);
});
ok('the adventure and the school share one fact record', () => {
  const S = st.fresh(); link.brain = { facts: { '7x4': { c: 3, w: 0, ms: 2000, n: 5, r: 1 } } }; assert.equal(stateOf(look(S, '4x7')), 'sure'); note(S, '4x7', false, 9000); assert.equal(link.brain.facts['7x4'].w, 2); assert.equal(stateOf(look(S, '4x7')), 'again'); note(S, '3+4', true, 1500); assert.equal(link.brain.facts['3+4'].c, 1); assert.ok(link.brain.facts['3+4'].due > Date.now()); link.brain = null;
});

// ---------- two devices ----------
const life = (seed, base) => { const r = rng(seed), S = base ? JSON.parse(JSON.stringify(base)) : st.fresh(); if (S.g < 0) st.pickGrade(S, 2, T0); for (let i = 0; i < 40; i++) { const t = T0 + (seed * 7 + i) * 36e5, id = st.current(S), k = r(); if (k < 0.5) st.finishDay(S, id, Math.min(4, S.wk[id]?.d || 1), t); else if (k < 0.75) st.testDone(S, id, { r: 5 + Math.floor(r() * 6), n: 10 }, t); else if (k < 0.9) st.answered(S, id, r() < 0.7, { why: 'added', ask: 'q' + i, given: 1, ans: 2 }, t); else st.addTime(S, 200, st.dayNo(t)); } return S; };
ok('merging never loses a finished week, a best or a minute, and the order does not matter', () => {
  for (let s = 1; s < 60; s++) {
    const base = life(s, null), a = life(s + 100, base), b = life(s + 200, base), m = mergeSchool(a, b), q = mergeSchool(b, a);
    for (const x of [a, b]) { for (const id in x.wk) { assert.ok(m.wk[id].s >= x.wk[id].s, id); assert.ok((m.wk[id].sc || 0) >= (x.wk[id].sc || 0)); assert.ok(m.wk[id].r <= m.wk[id].n); } for (const d in x.time) assert.ok(m.time[d] >= x.time[d]); }
    for (const id in m.wk) assert.equal(m.wk[id].s, q.wk[id].s); assert.equal(m.at, q.at); assert.deepEqual(mergeSchool(m, m).wk, m.wk); assert.ok(week(st.current(m))); assert.ok(m.tests.length <= 14 && m.log.length <= 40);
  }
});
ok('a save without school, or with a broken one, still opens', () => { assert.equal(mergeSchool(null, null), null); const a = life(3, null); assert.deepEqual(mergeSchool(null, a), a); for (const bad of [{}, { g: 2 }, { wk: null, time: 5, set: null }, 'x', []]) { const s = { school: bad }, S = st.schoolOf(s); assert.ok(S.wk && S.set.days.length); if (S.g >= 0) assert.ok(st.current(S)); mergeSchool(S, a); } });

// ---------- the days ----------
ok('every day of all six years has enough to do, with real problems', () => {
  const S = st.fresh(); st.pickGrade(S, 0, T0); let picks = 0, all = 0;
  for (const w of allWeeks()) for (let d = 1; d <= 5; d++) { const p = dayPlan(S, w.id, d, 7), a = p.steps.filter((s) => s.t === 'ask'); assert.ok(a.length >= [6, 6, 4, 8, 8][d - 1], `${w.id} day ${d} has ${a.length}`); assert.equal(new Set(a.map((s) => s.p.key)).size >= a.length - 2, true, `${w.id} day ${d} repeats a problem`); all += a.length; picks += a.filter((s) => s.p.mode === 'pick').length; if (d === 5) assert.ok(a.length <= 14); }
  assert.ok(picks / all < 0.34, `picks ${picks / all}`); console.log(`     ${all} problems over 1080 days, ${Math.round((picks / all) * 100)}% tap a choice`);
});
ok('test out, one more look and Field Trips work for every week', () => {
  const S = st.fresh(), r = rng(4); st.pickGrade(S, 0, T0); let q = 0, bad = 0;
  for (const w of allWeeks()) { assert.equal(outPlan(S, w.id, 3).steps.filter((s) => s.t === 'ask').length, 5); const t = dayPlan(S, w.id, 5, 3).steps.filter((s) => s.t === 'ask').slice(0, 3); assert.ok(reteachPlan(w, t).steps.length >= 2); const g = tripGens(S, w.id); assert.ok(g.own.length, `${w.id} has nothing for the monsters`); for (const x of g.own) for (let i = 0; i < 6; i++) { const p = fresh(x.g, r), m = toQuestion(p, w.id, r); if (!m) { bad++; continue; } q++; assert.equal(new Set(Object.values(m.txt)).size, m.choices.length); assert.ok(check(p, p.mode === 'pick' ? p.ans : p.ans).ok); assert.ok(m.txt[m.ans]); } }
  assert.ok(bad / (q + bad) < 0.1, `${bad} of ${q + bad} could not be asked`);
});

// ---------- placement: robots with a known level ----------
async function placeRobot(grade, wk, slip, seed, guess) {
  const r = rng(seed), knows = (w) => w.grade < grade || (w.grade === grade && w.week < wk);
  return findLevels(async (w) => (knows(w) ? r() > slip : r() < 0.06), r, guess);
}
for (const [name, guess, okFar] of [['he tells his grade', (g) => g, 0.2], ['nobody knows his grade', () => null, 0.35]]) {
  let far = 0, worst = 0, tries = 0; const qs = [];
  for (let g = 0; g < 6; g++) for (const wk of [2, 12, 22]) for (let s = 0; s < 15; s++) {
    const res = await placeRobot(g, wk, 0.05, g * 1000 + wk * 10 + s + 1, guess(g)), S = st.fresh(); st.place(S, res.levels, T0); st.pickGrade(S, res.grade, T0); tries++; const off = Math.abs(res.grade - g); if (off > 0) far++; worst = Math.max(worst, off); qs.push(res.count); assert.ok(week(st.current(S)));
  }
  console.log(`     placement, ${name}: right grade ${tries - far} of ${tries}, never more than ${worst} off, ${Math.min(...qs)} to ${Math.max(...qs)} questions`);
  ok('placement finds the grade when ' + name, () => { assert.ok(worst <= (guess(0) == null ? 2 : 1), `worst miss ${worst} grades`); assert.ok(far / tries < okFar, `${far} of ${tries} were one grade off`); assert.ok(Math.max(...qs) <= 18 && Math.min(...qs) >= 8, `${Math.min(...qs)} to ${Math.max(...qs)} questions`); });
}
{ // a proud second grader never counts three cats
  const at = (w) => w.grade + (w.week - 1) / 36, first = [], four = [], calm = [];
  for (let g = 1; g < 6; g++) for (let i = 0; i < 40; i++) {
    const r = rng(g * 100 + i); let row = 0, twice = false;
    await findLevels(async (w, p, n) => { if (n === 1) first.push(at(w) - g); if (n <= 4) four.push(at(w) - g); if (!twice) calm.push(at(w) - g); const good = r() < 0.5; row = good ? 0 : row + 1; if (row >= 2) twice = true; return good; }, r, g);
  }
  ok('placement opens in the middle of the grade below', () => { assert.ok(Math.min(...first) >= -0.8 && Math.max(...first) <= -0.2, `${Math.min(...first)} to ${Math.max(...first)}`); assert.ok(Math.min(...four) >= -1, `${Math.min(...four)}`); });
  ok('placement goes a grade lower only after two misses in a row', () => assert.ok(Math.min(...calm) >= -1, `${Math.min(...calm)}`));
}
{ // the game must feel good to a child who has just started a grade: three of four right, or a little more
  let got = 0, all = 0;
  for (let g = 1; g < 6; g++) for (const wk of [1, 3, 6]) for (let i = 0; i < 12; i++) {
    const r = rng(g * 1000 + wk * 10 + i * 7919 + 1), here = g + (wk - 1) / 36, known = {};
    await findLevels(async (w) => {
      const end = (known[w.strand] ??= here + (r() - 0.5) * 0.5), at = w.grade + (w.week - 1) / 36, good = at < end ? r() > 0.07 : r() < 0.08 + 0.25 * Math.exp(-(at - end) / 0.15);
      all++; if (good) got++;
      return good;
    }, r, g);
  }
  ok('Feed Blip: a child at the start of a grade gets 75 to 80 of 100 right', () => assert.ok(got / all >= 0.75 && got / all <= 0.82, `${got / all}`));
  console.log(`     Feed Blip at the start of a grade: ${Math.round((got / all) * 100)} of 100 right`);
}
ok('placement never asks a lucky tap when it can ask something real', () => { const r = rng(9); let pick = 0, all = 0; for (const w of allWeeks()) { const p = probe(w, r, new Set()); all++; if (p.mode === 'pick') pick++; } assert.ok(pick / all < 0.05, `${pick} of ${all}`); });
void make;
console.log(process.exitCode ? 'SOME BAD' : `ALL PASS, ${n} groups`);
