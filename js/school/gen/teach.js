// gen/teach.js: Blip gets things wrong in very human ways, and the child is the teacher.
import { GENS, section } from './def.js';
import { pick, chance, shuffle, slip, choices, finish, spoken, commas } from './kit.js';
import { OOPS, WHYS } from './whys.js';
import { mistake } from './mistake.js';
import { tell } from './tips.js';
const def = section('Teaching Blip');

const inner = (r, a) => {
  const name = a.of && GENS[a.of] && GENS[a.of].file !== 'Teaching Blip' ? a.of : 'add_2d';
  const { gen, args, key, ...p } = finish(name, a.args || {}, GENS[name].run(r, a.args || {}), tell);
  return p;
};
const show = (v) => (typeof v === 'number' ? commas(v) : String(v));
// Slips that say something about how Blip thinks come first. "One off" is only for when there is nothing better.
const best = (r, l) => {
  const good = l.filter((s) => !['off-by-one', 'not-this', 'same-number'].includes(s.why));
  return pick(r, good.length ? good : l);
};
// What did Blip do? One true reason and two that would have given another answer.
function reason(r, p, s) {
  const other = shuffle(
    r,
    [...new Set(p.slips.map((q) => q.why))].filter((w) => w !== s.why && OOPS[w] && w !== 'not-this'),
  );
  const spare = shuffle(
    r,
    ['flip-digits', 'missed-one', 'next-by-one', 'used-total', 'added', 'subtracted'].filter((w) => w !== s.why && !other.includes(w)),
  );
  // two slips can lead to the same number, so a reason is only wrong when it gives another answer
  const no = [...other, ...spare].filter((w) => !p.slips.some((q) => q.why === w && show(q.v) === show(s.v))).slice(0, 2);
  const ans = OOPS[s.why] || OOPS['not-this'];
  return {
    ask: 'What did Blip do?',
    ans,
    opts: choices(
      r,
      ans,
      no.map((w) => slip('not-this', OOPS[w], 'Look at his answer again. That would give a different number.')),
    ),
  };
}
def('blip', {
  c: ['1.OA.D.7', '2.NBT.B.9', '3.OA.D.8', '4.NBT.B.5'],
  about:
    'Blip got it wrong, and you can see it. Give the right answer, or fix his picture, then say what he did. Wraps any maker that has slips; checkGen says so when it cannot.',
  args: { of: 'the maker to wrap', args: 'its arguments' },
  ex: [
    { of: 'add_2d', args: { regroup: true } },
    { of: 'frac_add' },
    { of: 'column_add' },
    { of: 'compare_sign', args: { kind: 'dec', places: 3 } },
    { of: 'order_nums', args: { max: 99, n: 4 } },
  ],
  run(r, a) {
    const p = inner(r, a);
    if (p.mode === 'num' && p.slips.length) {
      const s = best(r, p.slips),
        v = show(s.v);
      return { ...p, blip: { v, why: s.why, help: s.say }, say: `${p.say} Blip says ${spoken(v)}. Oops! What is it really?`, then: reason(r, p, s) };
    }
    if (p.mode === 'pick' && p.slips.length) {
      const s = best(r, p.slips);
      return { ...p, blip: { v: show(s.v), why: s.why, help: s.say }, say: `${p.say} Blip says ${spoken(show(s.v))}. Oops! What is it really?` };
    }
    // a picture he can touch: Blip's try is already on it
    const tries = p.slips.map((s) => [s, mistake(p, s)]).filter((t) => t[1]),
      s = tries.length
        ? best(
            r,
            tries.map((t) => t[0]),
          )
        : null;
    if (s)
      return {
        ...p,
        blip: { v: '', why: s.why, help: s.say, seen: true },
        b: tries.find((t) => t[0] === s)[1],
        say: `${p.say} Blip did this one, but something is wrong. Can you fix it?`,
        then: reason(r, { slips: [] }, s),
      };
    return { ...p, blip: { v: '', why: 'not-this', help: '' }, say: `Blip is stuck. Show him how. ${p.say}` };
  },
});
// In "Is he right?" the mistake is Blip's, not the child's: "Blip added the bottoms too."
const DID = 'added|put|took|counted|did|opened|went|made|left|wrote|read|hopped|colored|divided|walked|gave|forgot|flipped|broke|used|cut';
const blame = (t) => t.replace(new RegExp(`\\bYou (?=(?:${DID})\\b)`, 'g'), 'Blip ').replace(/^Your /, 'His ');
def('spot', {
  c: ['1.OA.D.7', '2.NBT.B.9'],
  about: 'Is Blip right this time? Yes or no.',
  args: { of: 'the maker to wrap (one that wants a number)', args: 'its arguments' },
  ex: [{ of: 'add_fact', args: { max: 20 } }, { of: 'round_num' }],
  run(r, a) {
    const p = inner(r, a);
    if ((p.mode !== 'num' && p.mode !== 'pick') || !p.slips.length) return p;
    const right = chance(r, 0.5),
      s = best(r, p.slips),
      v = show(right ? p.ans : s.v),
      k = p.ask.replace(/ = \?$/, ` = ${v}`),
      eq = k !== p.ask;
    return {
      ask: eq ? `Blip says ${k}. Is he right?` : `${p.ask} Blip says ${v}. Is he right?`,
      say: `${p.say} Blip says ${spoken(v)}. Is he right?`,
      mode: 'pick',
      b: p.b && !p.b.hands ? p.b : null,
      ans: right ? 'yes' : 'no',
      opts: [
        { v: 'yes', why: s.why, say: `Not this time! ${blame(s.say)}` },
        { v: 'no', why: 'not-this', say: 'He got it this time! Work it out and see.' },
      ],
      steps: p.steps,
    };
  },
});
def('explain', {
  c: [...new Set(Object.values(WHYS).flatMap((w) => w.c))],
  about: 'Blip asks why something works. Pick the reason that is true.',
  args: { of: 'topic: ' + Object.keys(WHYS).join(', ') },
  ex: [{ of: 'trade' }, { of: 'bigger_bottom' }, { of: 'area' }],
  run(r, a) {
    const w = WHYS[a.of] || pick(r, Object.values(WHYS));
    return {
      ask: w.q,
      say: `Blip asks: ${spoken(w.q)}`,
      mode: 'explain',
      b: w.b || null,
      ans: w.ans,
      opts: choices(
        r,
        w.ans,
        w.no.map(([t, say]) => slip('not-this', t, say)),
      ),
      steps: [{ say: w.ans, b: w.b || null }],
    };
  },
});
