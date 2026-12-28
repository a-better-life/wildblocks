// Is the week's idea really needed on Build It day, on Story Day and in the test? At least 4 of 5 problems, in every week.
//   node test/school_idea.test.mjs [plays per week, normal 12] [grade] [week id: prints its problems]
// It also draws every picture of these problems, because the weeks use other numbers than the examples of the makers.
// Day 2 and day 3 are counted as he gets them. In a test only the questions on the week's own idea count: the others are old ideas on purpose.
import { load, weeks } from '../js/school/plan.js';
import { dayPlan } from '../js/school/days.js';
import * as st from '../js/school/state.js';
import { checkSpec } from '../js/school/boards.js';
import { NEEDS, needs, tags } from './needs.mjs';

const N = +process.argv[2] || 12,
  only = process.argv[3],
  show = process.argv[4],
  S = st.fresh(),
  LEAST = 0.8;
const PARTS = [
  ['Build It', 2, (s) => s.part === 'build'],
  ['Story Day', 3, (s) => s.part === 'story'],
  ['test', 5, (s) => s.own],
];
let weeksRead = 0,
  asked = 0,
  low = 0,
  drawn = 0,
  broken = 0;
const sick = new Set();
const wrong = (at, e) => {
  if (sick.has(at + e)) return;
  sick.add(at + e);
  broken++;
  console.log(`${at}: ${e}`);
};
// Every picture of one problem: the question, the steps, the help, the choices, and the empty bar of a story.
function pictures(id, p) {
  const at = `${id} ${p.gen}`;
  for (const s of [p.b, p.fit?.b, ...[...p.steps, ...p.slips, ...(p.opts || [])].map((q) => q.b)].filter(Boolean)) {
    drawn++;
    for (const e of checkSpec(s)) wrong(at, `picture ${e}`);
  }
  if (p.fit?.ans?.g > 12) wrong(at, 'more than 12 groups do not fit in a bar');
}
for (const g of only ? [+only] : [0, 1, 2, 3, 4, 5]) {
  await load(g);
  for (const w of weeks(g)) {
    if (show && w.id !== show) continue;
    weeksRead++;
    if (!NEEDS[w.id]) {
      low++;
      console.log(`${w.id} ${w.title}: write in test/needs.mjs what this week is about`);
      continue;
    }
    for (const [name, day, mine] of PARTS) {
      const off = new Map();
      let n = 0,
        good = 0;
      for (let i = 0; i < N; i++)
        for (const s of dayPlan(S, w.id, day, 100 + i).steps.filter((q) => q.t === 'ask' && mine(q))) {
          const ok = needs(w.id, s.p);
          if (i < 5) pictures(w.id, s.p);
          n++;
          good += ok;
          if (show && !i) console.log(ok ? '  yes' : '  NO ', name, s.p.gen, '|', s.p.ask, '|', [...tags(s.p)].join(' '));
          if (!ok) off.set(s.p.gen, (off.get(s.p.gen) || 0) + 1);
        }
      asked += n;
      if (good / n >= LEAST) continue;
      low++;
      console.log(
        `${w.id} ${w.title}, ${name}: ${Math.round((100 * good) / n)}% need the idea. Not needed: ${[...off]
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => `${k} ${(v / N).toFixed(1)}`)
          .join(', ')}`,
      );
    }
  }
}
console.log(`${weeksRead} weeks, ${asked} problems, ${low} days with too little of the week's idea, ${drawn} pictures drawn, ${broken} broken`);
process.exit(low || broken ? 1 : 0);
