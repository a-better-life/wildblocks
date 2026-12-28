// days.js: what happens on each school day. plan(...) gives a list of steps, the player plays them one after the other.
//   { t: 'hook' | 'say' | 'do' | 'words' | 'big' | 'build' | 'life' | 'joke' | 'explain', ... }   talk and touch
//   { t: 'ask', p, week, help: 3 to 0, part }   a problem. help 3: worked first. 2: first picture shown. 1: the bulb glows. 0: on his own
//   { t: 'sprint', gen, week }   { t: 'gate', part, title }  a title card between the parts of a day
import { make } from './gen.js';
import { week as planWeek, weeks, unitWeeks } from './plan.js';
import { autoWeek } from './auto.js';
import { reviewList, isUnit, peek, current, midOf, growList } from './state.js';
import { rng, hashSeed } from './rand.js';
import { dailyRace, dailySteps, raceGens } from './facts.js';

export const DAYS = [
  { n: 1, name: 'New Idea', icon: 'idea', about: 'Learn something new' },
  { n: 2, name: 'Build It', icon: 'build', about: 'Use your hands' },
  { n: 3, name: 'Story Day', icon: 'story', about: 'Silly stories' },
  { n: 4, name: 'Mix and Zoom', icon: 'zoom', about: 'Old friends and a race' },
  { n: 5, name: 'Boss Test', icon: 'boss', about: 'Show what you know' },
];
// The name of a day. again: the short round after a missed test, one more look and then the test.
export const dayInfo = (w, d, again) => (d === 5 && isUnit(w) ? { ...DAYS[4], name: 'Unit Test' } : again && d === 1 ? { ...DAYS[0], name: 'Another Way' } : DAYS[d - 1]);
// What waits for him now, for the big button on the tree and the School card on the map.
export function nowIs(S) {
  const id = current(S) || S.at, w = id && planWeek(id);
  if (!w) return (S.now = null);
  const r = peek(S, id), d = Math.min(5, r.d), again = !!r.again;
  return (S.now = { t: w.title, id, d, g: w.grade, n: dayInfo(w, d, again).name, ...(again ? { again: 1 } : {}), ...(midOf(S, id, d) ? { mid: 1 } : {}) });
}

// The dots under a week: five days, or two after a missed test (another look, and the test).
export const dayDots = (now, check = '') => (now.again ? [1, 5] : [1, 2, 3, 4, 5]).map((d) => `<i class="${d < now.d ? 'did ok' : d === now.d ? 'now on' : ''}">${d < now.d ? check : ''}</i>`).join('');

// The lesson for a week, or a home-made one when nobody has written it yet.
export function lesson(id) {
  const w = planWeek(id);
  if (!w) return null;
  return w.hasLesson && w.learn?.length ? w : autoWeek(w);
}
// Makes one problem that has not been asked today. A maker that breaks is skipped, never shown.
export function fresh(gen, r, seen = new Set()) {
  let p = null;
  for (let i = 0; i < 30; i++) {
    try { p = make(gen[0], gen[1] || {}, r); } catch (e) { console.warn('maker trouble', gen, e.message); return null; }
    if (!seen.has(p.key)) break;
  }
  seen.add(p.key);
  return p;
}
// No 5, 10, 15 around the clock when he works on his own: reading the long hand is the whole point.
const ALONE = ['solo', 'story', 'review', 'test', 'extra'];
const alone = (p) => { if (p?.b?.k === 'clock' && p.b.five) { const { five, ...b } = p.b; p.b = b; } return p; };
const asker = (r, seen) => (gens, o) => (gens || []).map((g) => ({ t: 'ask', gen: g, p: fresh(g, r, seen), ...o })).filter((s) => s.p && (ALONE.includes(o.part) ? alone(s.p) : true));
const uniq = (l) => [...new Map(l.map((g) => [JSON.stringify(g), g])).values()];

// ---------- which questions belong to a week ----------
const TALK = new Set(['explain', 'blip', 'spot', 'spot_fix']); // good talk, but they wrap other makers
// The week's own idea: what he does on his own and what he builds. Never the mixed test list.
export const ownGens = (w) => uniq([...w.solo, ...w.build.items].filter((g) => !TALK.has(g[0])));
const nameMemo = new Map();
export function ownNames(w) {
  if (!nameMemo.has(w.id) || !w.hasLesson) nameMemo.set(w.id, new Set([...w.together, ...w.solo, ...w.build.items].map((g) => g[0]).filter((n) => !TALK.has(n))));
  return nameMemo.get(w.id);
}
// A test also asks about older weeks. Which one is this question from? The nearest earlier week that teaches it.
function homeOf(w, g) {
  const l = weeks(w.grade).filter((q) => q.week < w.week).reverse().map((q) => lesson(q.id)), text = JSON.stringify(g);
  return (l.find((q) => ownGens(q).some((x) => JSON.stringify(x) === text)) || l.find((q) => ownNames(q).has(g[0])) || l.find((q) => q.story.some((x) => x[0] === g[0])))?.id || null;
}
const LONG = { boss: 10, unit: 14 }; // most written questions in a test. A unit test reaches the idea of all six weeks
const MIN_OWN = 5; // so that 8 out of 10 on the week's own idea means something, and one slip is still fine
export function testItems(w) {
  const list = w.test.slice(0, isUnit(w) ? LONG.unit : LONG.boss).map((g) => ({ g, from: ownNames(w).has(g[0]) ? w.id : homeOf(w, g) })), have = new Set(list.map((q) => JSON.stringify(q.g)));
  const own = ownGens(w), more = [...own.filter((g) => !have.has(JSON.stringify(g))), ...own];
  for (let i = 0; i < more.length && list.filter((q) => q.from === w.id).length < MIN_OWN; i++) list.push({ g: more[i], from: w.id });
  return list;
}
// Five questions that show he knows this idea: his own work first, then the hands-on ones that are different.
export function proof(w, n = 5) {
  const own = ownGens(w), out = own.filter((g) => w.solo.includes(g)).slice(-n);
  for (const g of own.slice().reverse()) if (out.length < n && !out.includes(g) && !out.some((q) => q[0] === g[0])) out.push(g);
  for (const g of own) if (out.length < n && !out.includes(g)) out.push(g);
  for (let i = 0; own.length && out.length < Math.min(n, 5); i++) out.push(own[i % own.length]); // the same kind again, with other numbers
  return out;
}

// fix: what an earlier start of the same day was made of (S.mid), so that he gets exactly the same day again.
export function dayPlan(S, id, day, seed = Date.now(), fix = {}) {
  const w = lesson(id), r = rng(hashSeed(`${id}/${day}/${seed}`)), seen = new Set(), ask = asker(r, seen), grow = fix.grow || (day < 5 ? growList(S, id) : []);
  const ids = day === 4 ? fix.ids || [...grow, ...grow, ...reviewList(S, id, 8)].slice(0, 8) : null;
  const race = fix.race != null ? dailySteps(id, fix.race) : dailyRace(S, id, day, rng(hashSeed(`${id}/${day}/${seed}/race`)));
  const again = fix.again ?? !!peek(S, id).again, steps = [newIdea, buildIt, storyDay, mixAndZoom, bossTest][day - 1]({ S, w, r, ask, seen, ids, race, again });
  return { id, day, w, seen, r, steps: [...(day < 4 ? warmUp(S, grow, ask) : []), ...steps], test: day === 5, title: dayInfo(w, day, again).name, made: { seed, ids, grow, race: race.length, again } };
}
// A few problems from an idea that is still growing. It comes first, when his head is fresh.
function warmUp(S, ids, ask) {
  const items = ids.flatMap((id, i) => {
    const l = proof(lesson(id), 8), from = (peek(S, id).grow || 0) * 2;
    return ask(i ? [l[from % l.length]] : [l[from % l.length], l[(from + 1) % l.length]], { part: 'warm', week: id, help: 1 });
  });
  return items.length ? [{ t: 'gate', part: 'warm', say: 'warm' }, ...items] : [];
}

function newIdea({ w, ask, race, again }) {
  return [
    ...(again ? anotherWay(w, ask) : [{ t: 'hook', say: w.hook }, ...withWords(w)]),
    { t: 'gate', part: 'together', say: 'together' },
    ...ask(w.together, { part: 'together', week: w.id }).map((s, i) => ({ ...s, help: Math.max(1, 3 - i) })),
    { t: 'gate', part: 'solo', say: 'solo' },
    ...ask(w.solo, { part: 'solo', week: w.id, help: 0 }),
    { t: 'explain', q: w.explain, big: w.big },
    ...race,
  ];
}
const steps = (l) => l.map((s) => ({ ...s, t: s.do ? 'do' : 'say' }));
// Every form of a word: trade, trades, traded, trading.
const forms = (q) => {
  const t = q.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z])${/e$/.test(t) ? `${t.slice(0, -1)}(e|es|ed|er|ing)` : /[a-z]$/.test(t) ? `${t}(s|es|ed|ing)?` : t}(?![a-z])`, 'i');
};
// Does he meet this word here: in what is said, in the question, or in the choices?
export const meets = (s, word) => forms(word).test([s.say, s.do?.ask, ...(s.do?.pick || [])].filter((t) => typeof t === 'string').join(' | '));
// A new word is explained right before the first step that uses it, never after. A word that no step uses comes after the first thing he does.
function withWords(w) {
  const l = steps(w.learn), first = Math.max(0, l.findIndex((s) => s.t === 'do'));
  for (const q of w.words || []) {
    const use = l.findIndex((s) => s.t !== 'words' && meets(s, q[0]));
    l.splice(use < 0 ? l.findIndex((s, i) => i >= first && s.t === 'do') + 1 : use, 0, { t: 'words', words: [q] });
  }
  return l;
}
// The week again after a test that did not work out: other words and other pictures (the lesson's own `again` steps),
// or, when a week has none, the Professor works out new problems and he finishes them.
function anotherWay(w, ask) {
  const open = [{ t: 'gate', part: 'other', say: 'other' }], names = new Set(), kinds = [...w.solo, ...w.together].filter((g) => !TALK.has(g[0]) && !names.has(g[0]) && names.add(g[0]));
  if (w.again?.length) return [...open, ...steps(w.again)];
  return [...open, { t: 'big', say: w.big }, ...ask(kinds.slice(0, 3), { part: 'together', week: w.id, help: 3 })];
}
function buildIt({ w, ask, race }) {
  return [
    ...race,
    { t: 'build', say: w.build.say },
    ...ask(w.build.items.slice(0, 6), { part: 'build', week: w.id, help: 0 }),
    ...(w.blip ? [{ t: 'gate', part: 'blip', say: 'blip' }, ...ask([w.blip], { part: 'blip', week: w.id, help: 0 })] : []),
    { t: 'big', say: w.big },
  ];
}
// Six stories. A bare sum is not a story, so when a week has too few of its own, the same kind comes again with other numbers.
const bare = (p) => p && !p.story && !p.b && /[=?]/.test(p.ask) && !/[a-z]{4}/i.test(p.ask);
function storyDay({ w, ask, race }) {
  const all = ask(w.story, { part: 'story', week: w.id, help: 0 }).filter((s) => !bare(s.p)), tales = all.filter((s) => s.p.story), real = (tales.length ? tales : all).map((s) => s.gen);
  if (real.length) all.push(...ask(Array.from({ length: Math.max(0, 6 - all.length) }, (_, i) => real[i % real.length]), { part: 'story', week: w.id, help: 0 }));
  return [
    ...race,
    { t: 'gate', part: 'story', say: 'story' },
    ...all.slice(0, 6),
    { t: 'life', say: w.life },
    ...(w.joke ? [{ t: 'joke', say: w.joke }] : []),
  ];
}
// Old ideas come back. Each one is a problem that belongs to that week's own idea.
function mixAndZoom({ w, r, ask, ids }) {
  const used = {}, race = raceGens(w);
  const items = ids.flatMap((id) => {
    const l = proof(lesson(id), 8), i = (used[id] = (used[id] ?? Math.floor(r() * l.length)) + 1);
    return ask([l[i % l.length]], { part: 'review', week: id, help: 0 });
  });
  return [{ t: 'gate', part: 'review', say: 'review' }, ...items, ...(race.length ? [{ t: 'sprint', gens: race, week: w.id }] : []), ...(w.joke && !race.length ? [{ t: 'joke', say: w.joke }] : [])];
}
const quiz = (ask, l, id) => l.flatMap(({ g, from }) => ask([g], { part: 'test', week: from || id, own: from === id, help: 0, quiet: true }));
function bossTest({ w, ask }) {
  const part = isUnit(w) ? 'unit' : 'boss';
  return [{ t: 'gate', part, say: part }, ...quiz(ask, testItems(w), w.id)];
}

// "I already know this": five questions, all about this week's own idea.
export function outPlan(S, id, seed = Date.now()) {
  const w = lesson(id), r = rng(hashSeed(`${id}/out/${seed}`)), seen = new Set();
  return { id, day: 0, w, r, seen, test: true, out: true, title: 'I know this', steps: [{ t: 'gate', part: 'out', say: 'out' }, ...quiz(asker(r, seen), proof(w).map((g) => ({ g, from: id })), id)] };
}
// Extra practice for any week he finished: ten new problems, no test, no hurry.
export function extraPlan(S, id, seed = Date.now()) {
  const w = lesson(id), r = rng(hashSeed(`${id}/extra/${seed}`)), seen = new Set(), l = [...proof(w, 6), ...w.story.slice(0, 2), ...proof(w, 6)].slice(0, 10);
  return { id, day: 0, w, r, seen, extra: true, title: 'Extra practice', steps: [{ t: 'gate', part: 'extra', say: 'extra' }, ...asker(r, seen)(l, { part: 'extra', week: id, help: 0 })] };
}
// The Monster Puzzle of a week: one big one, as long as he likes. n: how often he solved it, so the next one is new.
export function puzzlePlan(w, gen, name, n = 0) {
  const r = rng(hashSeed(`${w.id}/puzzle/${n}`)), seen = new Set();
  return { id: w.id, day: 0, w, r, seen, title: name, steps: [{ t: 'gate', part: 'puzzle', big: name, say: 'puzzleup' }, ...asker(r, seen)([gen], { part: 'puzzle', week: w.id, help: 0 }), { t: 'aha' }] };
}
// After a test that did not pass: only what he missed. The worked picture, then a new one done together.
export function reteachPlan(w, misses, seed = Date.now()) {
  const r = rng(hashSeed(`${w.id}/again/${seed}`)), seen = new Set(misses.map((m) => m.p.key)), done = new Set(), steps = [];
  for (const m of misses) {
    if (done.has(m.p.gen) || done.size >= 3) continue;
    done.add(m.p.gen);
    steps.push(...asker(r, seen)([[m.p.gen, m.p.args]], { part: 'again', week: w.id, help: 3 }), ...asker(r, seen)([[m.p.gen, m.p.args]], { part: 'again', week: w.id, help: 1 }));
  }
  return { id: w.id, day: 0, w, r, seen, again: true, title: 'One more look', steps };
}
// Field Trip: this week's math in the adventure, with a few old friends mixed in. Only answers that fit on a block.
export const fitsBlock = (p) => !!p && (p.mode === 'num' || p.mode === 'pick' && p.opts.length > 1) && !p.b?.hands && [p.ans, ...(p.opts || []).map((o) => o.v)].every((v) => String(v).length <= 6) && p.ask.length <= 90;
export function tripGens(S, id) {
  const w = lesson(id), r = rng(hashSeed(id + '/trip')), ok = (g) => { try { return [0, 1, 2].every(() => fitsBlock(make(g[0], g[1] || {}, r))); } catch { return false; } };
  let own = uniq([...w.together, ...w.solo, ...w.build.items, ...w.story, ...w.test.filter((g) => ownNames(w).has(g[0]))].filter((g) => !TALK.has(g[0]))).filter(ok);
  if (!own.length) own = uniq(w.test).filter(ok);
  const old = reviewList(S, id, 4).filter((x) => x !== id).flatMap((x) => ownGens(lesson(x)).filter(ok).slice(0, 2).map((g) => ({ g, id: x })));
  return { own: own.map((g) => ({ g, id })), old };
}
export { unitWeeks };
