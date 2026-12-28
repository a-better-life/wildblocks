// gen/help.js: which words come first after a mistake. No screen code here, so the tests can check every choice.
// The maker of the problem knows his numbers and his mistake, so its line is always the first one.
// Behind the "Help me" button waits the next picture of his own problem, or the week's line with its picture from the lesson.
import { isPlain } from './tips.js';

const numsIn = (t) =>
  (String(typeof t === 'object' ? JSON.stringify(t) : (t ?? '')).match(/\d[\d,]*(?:\.\d+)?/g) || []).map((v) => v.replace(/,/g, ''));
// Every number the line says is a number he can see in his own problem, his answer or the right one.
export function itsNumbers(p, say, given) {
  const own = new Set([p.ask, p.say, p.ans, given].flatMap(numsIn));
  return numsIn(say).every((n) => own.has(n));
}
// The week's line for this mistake: only for the makers it names, and only in the lesson of that week.
export function weeksLine(week, p, slip, { week: id, part } = {}) {
  const why = slip && week?.why?.[slip.why];
  return why?.for?.includes(p.gen) && id === week.id && (part === 'together' || part === 'solo') ? why : null;
}
const alike = (a, b) => JSON.stringify({ ...a, hands: 0, title: 0 }) === JSON.stringify({ ...b, hands: 0, title: 0 });
// What "Help me" has for him: the next picture with HIS numbers when the maker can draw one, else the lesson's, marked as another one like it.
// The last step has the answer in it, so it is never shown here.
function nextHelp(p, seen, lesson) {
  const step = p.steps.slice(0, -1).find((s) => s.b && s.say !== seen.say && ![seen.b, p.b].some((b) => b && alike(b, s.b)));
  if (step) return { say: step.say, b: step.b };
  return lesson ? { say: lesson.say, b: lesson.b, like: true } : null;
}
// { first, more }: what he hears now, and what "Help me" has for him (null when there is nothing else).
export function helpFor(p, slip, { week, step, given, look = '' } = {}) {
  const work = p.steps[0],
    lesson = weeksLine(week, p, slip, step),
    // words about his slip without a picture of their own talk about the picture that is there, so it stays (b: null)
    own = p.b && !p.b.hands,
    // a general line has no numbers of his: then the week's words go first, when they are true for him and about a picture like his
    better = slip && isPlain(slip) && lesson && itsNumbers(p, lesson.say, given) && p.b?.k === lesson.b?.k;
  const first = slip ? { say: better ? lesson.say : slip.say, b: slip.b || (own ? null : work?.b) } : { say: work?.say || look, b: work?.b };
  return { first, more: nextHelp(p, first, better ? null : lesson) };
}
