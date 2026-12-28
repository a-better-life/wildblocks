// auto.js: a whole week made by itself, from the outline and the problem makers, for weeks nobody has written a lesson for yet.
// Every maker says which standards it can serve (c). Plain, but complete and right.
import { GENS, make } from './gen.js';
import { rng, hashSeed } from './rand.js';

const MAX_FOR = [10, 20, 100, 1000, 10000, 1000];
const TALK = ['Teaching Blip', 'Word problems'];
// Arguments that fit the grade: the maker's own example that comes closest to the biggest number of this grade.
function argsFor(name, grade) {
  const g = GENS[name], top = MAX_FOR[grade], sized = g.ex.filter((e) => e.max != null);
  if (!sized.length) return g.ex[0] || {};
  return sized.reduce((a, b) => (Math.abs(Math.log(b.max / top)) < Math.abs(Math.log(a.max / top)) ? b : a));
}
function makersFor(w, want) {
  const hit = Object.keys(GENS).filter((n) => want(GENS[n]) && GENS[n].c.some((c) => w.codes.includes(c)));
  return hit.sort((a, b) => GENS[b].c.filter((c) => w.codes.includes(c)).length - GENS[a].c.filter((c) => w.codes.includes(c)).length);
}
const take = (l, n, from = 0) => Array.from({ length: n }, (_, i) => l[(i + from) % l.length]);

export function autoWeek(w) {
  const pack = (n) => [n, argsFor(n, w.grade)], r = rng(hashSeed(w.id));
  let work = makersFor(w, (g) => !TALK.includes(g.file)).map(pack);
  if (!work.length) work = [pack('add_fact')];
  let tales = makersFor(w, (g) => g.file === 'Word problems').map(pack);
  if (!tales.length) tales = [['story_parts', { max: MAX_FOR[w.grade] }], ['story_join', { max: MAX_FOR[w.grade] }], ['story_leave', { max: MAX_FOR[w.grade] }]];
  const mode = (g) => make(g[0], g[1], r).mode, hands = work.filter((g) => !['num', 'pick'].includes(mode(g))), nums = work.filter((g) => mode(g) === 'num');
  // the lesson is two worked problems, step by step, with a question after each one
  const learn = [];
  for (const g of take(nums.length ? nums : work, 2)) {
    const p = make(g[0], g[1], r);
    learn.push({ say: p.say, b: p.b || p.steps[0]?.b || null }, ...p.steps.map((s) => ({ say: s.say, b: s.b || null })));
  }
  const why = {};
  return {
    ...w, auto: true, words: w.words || [], hook: w.story || `Today we find out something big. ${w.big}`, learn, together: take(work, 3), solo: take(work, 4, 3),
    build: { say: 'Now with your hands. Build it, move it, try it!', items: take(hands.length ? [...hands, ...work.slice(0, 2)] : work, 6) }, story: take(tales, 5),
    test: take(work, isTest(w) ? 12 : 8), sprint: nums[0] || null, why, explain: 'Tell Blip the big idea in your own words.', blip: nums[0] ? ['blip', { of: nums[0][0], args: nums[0][1] }] : null,
      joke: w.joke || 'Why was six afraid of seven? Because seven ate nine. BURP!',
  };
}
const isTest = (w) => w.week % 6 === 0;
