// ask.js: one problem from start to end, with the right kind of help.
// First miss: what happened, shown on the picture, and he fixes it himself. Second miss: worked out together, then a twin of the problem.
// In a test there are no hints and nobody says right or wrong until the end.
import { sceneOf } from './scene.js';
import { sfx } from '../audio.js';
import { check } from './gen.js';
import { fits, still } from './boards.js';
import { spoken } from './gen/kit.js';
import { helpFor } from './gen/help.js';
import { hush, voice } from './voice.js';
import { line } from './lines.js';
import { fresh } from './days.js';
import { hooks } from './player.js';

const TOUCH = ['build', 'mark', 'set', 'sort', 'order'];
export const PAY = 3; // gems for a problem he solved, at the first try or later
const PUZZLE_TRIES = 5; // a puzzle is for trying things out
const MAX_TWINS = 4; // a hard day should not become a long day
const plain = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const bare = ({ hands, fill, at, frames, ...b }) => still(b);
const beside = (p, b) => b && p.b?.hands && !(b.k === 'column' && !b.step) && bare(b) !== bare(p.b); // a second picture only when it shows something new
const showable = (p, b) => b && !(p.b?.hands); // never take away a picture he is working on

export async function problem(pl, p, s = {}) {
  const run = { p, s, tries: 0, hints: 0, given: null, slip: null };
  pl.clear();
  pl.setAsk(p.ask, { bulb: !s.quiet });
  if (s.help === 3 && p.steps.length) await startIt(pl, run);
  pl.show(pictureFor(run));
  if (canFit(run)) fitting(pl, p);
  if (p.listen) pl.ear(); else pl.scene(sceneOf(p));
  blipTag(pl, p);
  if (s.help) pl.bulb.classList.add('glow');
  pl.onBulb = () => hint(pl, run);
  readIt(pl, p);
  for (;;) {
    const given = await take(pl, p), { ok, slip } = check(p, given);
    hush();
    run.tries++;
    if (run.tries === 1) Object.assign(run, { given: typeof given === 'object' ? p.mode : given, slip });
    if (s.quiet) return quietly(pl, run, ok);
    if (ok) return rightAnswer(pl, run);
    await wrongAnswer(pl, run, given, slip);
    if (run.over) return out(run, false, await twin(pl, run));
  }
}
const out = (run, ok, twinOk) => ({ ok, first: ok && run.tries === 1, helped: run.hints > 0, tries: run.tries, given: run.given, why: run.slip?.why || '', twin: twinOk });

// The question is read aloud. When the words are the same as on the card, the card itself lights up.
function readIt(pl, p) {
  const same = plain(spoken(p.ask)) === plain(p.say);
  pl.say(p.say, { where: same ? 'ask' : 'bubble', print: p.listen ? 'Listen!' : undefined, mood: p.b ? 'point' : 'talk', after: 'listen' }).catch(() => {});
}
// A story comes with an empty bar model. He may drag the numbers of the story into it before he answers.
const slim = () => matchMedia('(orientation: portrait) and (max-width: 599px)').matches; // an upright phone has no room for it
const canFit = ({ p, s }) => p.story && p.fit && p.mode === 'num' && !p.b && !s.quiet && s.help !== 3 && !slim();
function fitting(pl, p) {
  const bd = pl.show(p.fit.b), off = bd.on(() => {
    if (pl.bd !== bd || bd.spec.k !== p.fit.b.k) { off(); return; }
    if (!fits(bd.read(), p.fit.ans)) return;
    off();
    bd.lock(true);
    bd.flash();
    sfx('power');
    pl.room.mood('clap', 'prof', 1.4);
  });
}
// The bar model with all its numbers, his answer where the ? was.
export function solvedBar({ fit: { b, ans }, ans: v }) {
  const { hands, chips, ghide, sizes, ...bar } = b, q = (x) => (x === '?' ? Number(v) : x), out = { ...bar };
  for (const k of ['total', 'diff', 'each', 'g']) if (ans[k] !== undefined) out[k] = q(ans[k]);
  if (ans.parts) out.parts = ans.parts.map(q);
  if (ans.rows) out.rows = b.rows.map((r, i) => ({ ...r, v: q(ans.rows[i]) }));
  return out;
}
const pictureFor = ({ p, s }) => p.b || (s.help >= 2 && !s.quiet ? p.steps[0]?.b : null) || null;
function blipTag(pl, p) {
  pl.card.querySelector('.sc-tag')?.remove();
  if (!p.blip) return;
  const e = document.createElement('div');
  e.className = 'sc-tag';
  e.textContent = p.blip.v ? `Blip says ${p.blip.v}` : p.blip.seen ? 'Blip made this' : 'Show Blip how';
  pl.ask.after(e);
}
// The Professor does the first part of the work, he finishes it.
async function startIt(pl, { p }) {
  await pl.hold(line('mine'));
  const steps = p.steps.length > 1 ? p.steps.slice(0, -1) : p.steps;
  for (const q of steps.slice(0, 3)) {
    if (showable(p, q.b)) pl.show({ ...q.b, hands: undefined }, { lock: true }); else pl.show(p.b, { lock: true });
    await pl.hold(q.say, { mood: 'point' });
    await pl.sleep(0.5);
  }
}
async function hint(pl, run) {
  const { p } = run, usable = p.steps.length > 1 ? p.steps.slice(0, -1) : p.steps, q = usable[Math.min(run.hints, usable.length - 1)];
  run.hints++;
  pl.bulb.classList.remove('glow');
  if (!q) { readIt(pl, p); return; }
  if (showable(p, q.b)) pl.show({ ...q.b, hands: undefined }); else if (beside(p, q.b)) pl.peek(q.b, true); else pl.bd?.flash();
  const side = pl.side;
  pl.say(q.say, { mood: 'point', after: 'listen' }).then(() => pl.sleep(1.5)).then(() => { if (side && pl.side === side) pl.unpeek(); }).catch(() => {});
}
// Waits for his answer: keys, choices, or a touched picture with a Done button.
async function take(pl, p) {
  if (!TOUCH.includes(p.mode)) return pl.answer(p);
  const bd = pl.bd;
  let touched = false; // an untouched picture is no answer: "Done" only wobbles until he did something
  bd.lock(false);
  const again = () => { bd.flash(); if (!voice.busy) readIt(pl, p); };
  const done = pl.buttons([{ t: 'Done', v: 1, cls: 'go' }], { calm: true, may: () => touched, nope: again }), off = bd.on(() => { touched = true; pl.foot.classList.remove('asleep'); pl.ready(); });
  pl.foot.classList.add('asleep');
  pl.probe = { mode: p.mode, p, board: bd, done: () => { touched = true; pl.foot.querySelector('button')?.click(); } };
  await done;
  off();
  bd.lock(true);
  return bd.read();
}

// ---------- in a test ----------
// Somebody eats the answer: the boss on a test day, Blip in the guessing game. Nobody says right or wrong.
async function quietly(pl, run, ok) {
  const { p, given } = run, who = pl.eater || (pl.room.hasBoss ? 'boss' : null);
  pl.pad?.lock(true);
  sfx('plank');
  pl.room.mood('clap', 'prof', 0.8);
  pl.quietN = (pl.quietN || 0) + 1;
  if (pl.quietN % 4 === 1 && who !== 'blip') pl.say(line(who === 'boss' ? 'yum' : 'next')).catch(() => {});
  if (who) await pl.feed(who, typeof given === 'object' || TOUCH.includes(p.mode) || p.mode === 'fill' ? null : p.opts?.find((o) => o.v === given)?.t ?? given); else await pl.sleep(0.45);
  return out(run, ok, null);
}

// ---------- right ----------
async function rightAnswer(pl, run) {
  const { p, s } = run;
  if (p.mode === 'pick' || p.mode === 'explain') pl.pad.mark(p.ans, 'ok'); else if (p.mode === 'num') { pl.pad.show(p.ans, 'ok'); fillIn(pl, p); }
  if (pl.bd?.spec.hands === 'fit' && p.fit) pl.show(solvedBar(p), { keep: true }); // the story, the picture and his answer belong together
  pl.pad?.lock(true);
  pl.bulb.hidden = true;
  pl.flash('ok');
  pl.scenery?.classList.add('yes');
  sfx('yes');
  pl.earn(PAY);
  pl.streak = run.tries === 1 ? (pl.streak || 0) + 1 : 0;
  if (run.tries > 1 && !s.twin) pl.unstuck++;
  if (pl.streak && pl.streak % 4 === 0) pl.room.burp(1); else pl.room.mood(run.tries > 1 ? 'cheer' : 'clap', 'prof', 1.5);
  pl.room.mood('cheer', 'blip', 1.5);
  await pl.hold(line(run.tries > 1 ? 'yesHard' : 'yes'), { mood: run.tries > 1 ? 'cheer' : 'clap' });
  if (p.then) await whatHappened(pl, p.then);
  if (run.tries > 1 && !s.twin) return out(run, true, await twin(pl, run));
  await pl.sleep(0.25);
  return out(run, true, null);
}
// "38 + 27 = ?" becomes "38 + 27 = 65".
function fillIn(pl, p) {
  const q = pl.ask.querySelector('.q');
  if (q) { q.textContent = String(p.ans); q.classList.add('done'); }
}
// After fixing Blip's answer: what did he do?
async function whatHappened(pl, q) {
  pl.clear();
  pl.card.querySelector('.sc-tag')?.classList.add('done');
  pl.setAsk(q.ask);
  pl.say(q.ask, { where: 'ask', mood: 'think', after: 'listen' }).catch(() => {});
  const p = { mode: 'explain', ask: q.ask, opts: q.opts, ans: q.ans }, v = await pl.answer(p);
  hush();
  pl.pad.lock(true);
  pl.pad.mark(q.ans, 'ok');
  if (v !== q.ans) { pl.pad.mark(v, 'no'); sfx('wob'); await pl.hold(q.opts.find((o) => o.v === v)?.say || line('look'), { mood: 'comfort' }); } else { sfx('yes'); await pl.hold(line('oops', 'blip'),
    { who: 'blip', mood: 'surprise' }); }
  await pl.sleep(0.4);
}

// ---------- not yet ----------
// A picture for a line of help. His own work stays: then it comes beside it.
function helpPicture(pl, p, b, title) {
  if (beside(p, b)) pl.peek(b); else if (showable(p, b)) pl.show({ ...b, hands: undefined, ...(title && !b.title ? { title } : {}) }, { lock: true, keep: pl.bd?.spec.hands === 'fit' }); else pl.bd?.flash();
}
async function wrongAnswer(pl, run, given, slip) {
  const { p } = run, touch = TOUCH.includes(p.mode);
  sfx('wob');
  pl.flash('no');
  pl.pad?.lock(true);
  if (p.mode === 'pick' || p.mode === 'explain') pl.pad.mark(given, 'no'); else pl.pad?.mark('no');
  pl.room.mood('comfort', 'prof', 2);
  if (run.tries >= (p.puzzle ? PUZZLE_TRIES : 2)) { await walk(pl, run); run.over = true; return; }
  const { first, more } = helpFor(p, slip, { week: pl.week, step: run.s, given, look: line('look') });
  await pl.hold(line(slip ? 'oops' : 'look'), { mood: 'comfort' });
  helpPicture(pl, p, first.b);
  // "Help me" first shows more: his own numbers, or another one like it from the lesson. The next time it is the teacher who can talk.
  let now = first;
  for (let left = more; ;) {
    const go = pl.buttons([{ t: 'Try again', v: 'go', cls: 'go' }, ...(left || hooks.help ? [{ t: 'Help me', v: 'more', cls: 'soft' }] : [])], { calm: true });
    (now.like ? pl.say(line('like'), { mood: 'point' }) : Promise.resolve()).then(() => pl.say(now.say, { mood: 'point' })).then(() => pl.ready()).catch(() => {});
    const v = await go;
    hush();
    if (v !== 'more') break;
    if (!left) { await pl.guard(hooks.help(pl, p, given)); break; }
    pl.unpeek();
    helpPicture(pl, p, left.b, left.like ? 'Another one like it' : '');
    [now, left] = [left, null];
  }
  hush();
  pl.pad?.clear?.();
  pl.pad?.mark?.('');
  pl.unpeek();
  if (touch) pl.bd?.lock(false);
  if (p.b && !p.b.hands) pl.show(p.b); else if (!p.b && now.like) pl.show(first.b ? { ...first.b, hands: undefined } : null); // back to his own numbers
  pl.say(line('retry'), { mood: 'talk', after: 'listen' }).catch(() => {});
}
// Every step of the answer, one picture at a time.
async function walk(pl, { p }) {
  // a "why" question has no pictures: then the right reason lights up among the others, instead of an empty page
  const reason = !p.b && pl.pad && (p.mode === 'pick' || p.mode === 'explain') && !p.steps.some((q) => q.b);
  if (reason) { pl.footGone(); pl.pad.mark(p.ans, 'ok'); } else pl.clear();
  pl.bulb.hidden = true;
  await pl.hold(line('walk'), { mood: 'comfort' });
  for (const q of p.steps) {
    if (q.b) pl.show({ ...q.b, hands: undefined }, { lock: true });
    await pl.tell(q.say, { mood: 'point' });
  }
  if (p.mode === 'num') { fillIn(pl, p); await pl.sleep(0.6); }
}
// The same kind of problem with new numbers, to see that it stuck.
async function twin(pl, run) {
  const { p, s } = run;
  if (s.twin || p.puzzle || pl.extra >= MAX_TWINS || !s.plan) return null;
  const q = fresh([p.gen, p.args], s.plan.r, s.plan.seen);
  if (!q) return null;
  pl.extra++;
  pl.clear();
  pl.turn();
  await pl.hold(line('fresh'));
  const r = await problem(pl, q, { ...s, help: 1, twin: true });
  if (r.ok && run.over) pl.unstuck++; // he needed the whole answer, and now he can do one
  return r.ok;
}
