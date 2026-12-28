// follow.js: short sentences that only mean something after the one before them.
//   '11 and 8 is 19.' then '20 twelfths.'            -> not true, it was 19
//   'Start with the 8.' then 'It needs 2 more to make ten.' -> true
// was = { t: the sentence before, calc: what it came to (or null), nums: the numbers in it }
import { evaluate, num } from './reader.js';

const NUM = String.raw`(\d+(?:,\d{3})*(?:\.\d+)?|[a-z]+(?: (?:one|two|three|four|five|six|seven|eight|nine))?)`;
const PARTS = 'halves|thirds?|fourths?|fifths?|sixths?|eighths?|tenths?|twelfths?|hundredths?';
const rx = (s) => new RegExp(s);
const val = (t) => {
  const v = evaluate(String(t).trim());
  return v?.q && !v.u ? num(v.q) : NaN;
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
const yes = (n) => ({ ok: true, n }),
  no = (why) => ({ ok: false, why }),
  ask = () => ({ ok: null, why: 'say the whole number sentence, like "7 plus 5 is 12"' });

const RULES = [
  // "It needs 2 more to make ten."
  [
    `^(?:it|that|this|he|she) (?:only |just |still )?(?:needs|wants|takes|is missing) (?:just |only )?${NUM}(?: more)?(?: friends?| dots?)? to (?:make|get to|reach|be|fill|become) (?:a |the )?${NUM}(?: frame)?$`,
    (m, was) =>
      was.nums.length ? (near(was.nums.at(-1) + val(m[1]), val(m[2])) ? yes() : no(`${was.nums.at(-1)} needs ${val(m[2]) - was.nums.at(-1)}`)) : null,
  ],
  // "The other side is 18 too."
  [
    `\\bis ${NUM}(?: \\w+)? too$`,
    (m, was) => (was.nums.length && !Number.isNaN(val(m[1])) ? (was.nums.some((x) => near(x, val(m[1]))) ? yes() : no('that is not the same number')) : null),
  ],
  // "3 frogs have no partner. So that is 3 more."
  [`^(?:so )?that is ${NUM} (?:more|fewer|less)$`, (m, was) => (was.nums.some((x) => near(x, val(m[1]))) ? yes() : null)],
  // "3, 5, 7. That is 2 more every time."
  [
    `^(?:so )?that is ${NUM} (?:more|fewer|less|bigger) (?:every|each) time$`,
    (m, was) =>
      was.nums.length < 3 ? null : was.nums.slice(1).every((x, i) => near(Math.abs(x - was.nums[i]), val(m[1]))) ? yes() : no('look at the jumps again'),
  ],
  // "4, 7, 4, 7. That is 22." or "5, 10, 15, 20: that is 4 nickels."
  [
    `^(?:so |and )*that (?:is|makes) ${NUM}(?: \\w+)?(?: in all| altogether)?$`,
    (m, was) => {
      const v = val(m[1]);
      if (!/^(?:[a-z ]*)(?:\d+(?: ?, ?(?:and )?| and )){2,}\d+$/.test(was.t)) return null;
      return near(
        v,
        was.nums.reduce((a, b) => a + b, 0),
      ) ||
        near(v, was.nums.length) ||
        near(v, was.nums.at(-1))
        ? yes(v)
        : ask();
    },
  ],
  // "Start at 6. After 1 day it is 12, after 2 it is 24."
  [
    `^after (?:1|one) \\w+ it is ${NUM},? (?:and )?after (?:2|two)(?: \\w+)? it is ${NUM}$`,
    (m, was) => {
      const [a, b, c] = [was.nums.at(-1), val(m[1]), val(m[2])];
      return was.nums.length ? (near(c - b, b - a) || near(c * a, b * b) ? yes() : no('the steps are not the same')) : null;
    },
  ],
  // "The whole is cut in 4. So the bottom is 4."
  [`^(?:so )?the (?:top|bottom)(?: number)? is ${NUM}$`, (m, was) => (was.nums.length ? (was.nums.some((x) => near(x, val(m[1]))) ? yes() : ask()) : null)],
  // "7 times 8 is 56. So the answer is 8." The missing number may be any part of a times sum, or the half of a double.
  [
    `^so (?:the answer|it|the missing number|the missing one) is ${NUM}$`,
    (m, was) => {
      const v = val(m[1]),
        twin = was.nums.length === 3 && was.nums[0] === was.nums[1];
      return (/\b(?:times|divided by|groups of|rows of)\b/.test(was.t) || twin) && was.nums.some((x) => near(x, v)) ? yes() : null;
    },
  ],
  // "11 and 8 is 19. 19 twelfths." and "7 times 8: 56"
  [
    `^(?:so |then |and |now |that is |you get |it is )*${NUM}(?: (${PARTS}|\\w+))?(?: each| in each(?: one)?| in all| altogether)?$`,
    (m, was) => {
      const v = val(m[1]);
      if (/^(?:groups|rows|hops|layers|jumps|bags|boxes)$/.test(m[2] || '') && was.nums.some((x) => near(x, v))) return yes(v);
      if (was.calc == null || Number.isNaN(v) || /^(?:left|over|more|fewer|less|tens?|ones?|hundreds?)$/.test(m[2] || '')) return null;
      return near(v, was.calc) ? yes(v) : ask();
    },
  ],
].map(([p, f]) => [rx(p), f]);

export function follow(t, was) {
  if (!was) return null;
  for (const [r, f] of RULES) {
    const m = r.exec(t),
      v = m && f(m, was);
    if (v) return v;
  }
  return null;
}
// "Two times that is 28", "half of that is 7": put the number back in.
export function bringBack(t, was) {
  if (was?.calc == null) return t;
  return t.replace(/\b((?:\w+|\d+) times|half of|double|twice|and) (?:that|it)(?= (?:is|makes|gives|equals)\b)/, (_, a) => `${a} ${was.calc}`);
}
