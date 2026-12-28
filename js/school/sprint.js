// sprint.js: about a minute of quick facts against his own best. No clock to look at, only a whale swimming to the far side.
// It asks the facts he missed or had to count for (facts.js), and remembers how each one went.
//   { gens: [[maker, args], ...], week: whose best to beat, secs: 60 or 75, daily: true for the short one }
import { sfx } from '../audio.js';
import { check } from './gen.js';
import { nextFact, note } from './facts.js';
import { hush, voice } from './voice.js';
import { line } from './lines.js';

const SECONDS = 75;
const WHALE = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M4 22c0-10 10-16 24-16 13 0 22 6 26 13 3-1 5-5 5-9 3 1 4 6 2 10-2 5-6 8-10 9-5 6-14 8-23 8C13 37 4 31 4 22z" fill="#3f8fe8" stroke="#1c2340" stroke-width="2.500"/><path d="M8 28c6 5 24 7 34 2-3 5-9 7-16 7-9 0-15-4-18-9z" fill="#dff1ff"/><circle cx="16" cy="19" r="2.600" fill="#1c2340"/><path d="M26 5c-1-4-5-4-6-3m6 3c1-4 5-4 6-3" stroke="#7fd0ff" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>';

export async function sprint(pl, s) {
  const best = pl.o.best?.(s.week) || 0;
  pl.setAsk(null);
  pl.poster({ big: s.daily ? 'Quick Zoom!' : 'Zoom time!', small: best ? `Your best is ${best}` : 'How many can you do?', look: 'zoom', things: ['whale', 'fish', 'star', 'whale'] });
  const pick = pl.buttons([{ t: 'Zoom!', v: 1, cls: 'go' }, { t: 'Skip', v: 0, cls: 'soft' }]);
  pl.say(line('sprint')).catch(() => {});
  if (!(await pick)) { hush(); return null; }
  hush();
  pl.hushed();
  const r = await race(pl, s, best);
  sfx('win');
  const done = pl.o.sprintDone?.(s.week, r.n) || { best: r.n };
  pl.setAsk(null);
  pl.clear();
  pl.poster({ look: 'zoom', things: ['whale', 'star', 'fish', 'star'], big: `${r.n} ${r.n === 1 ? 'snack' : 'snacks'}!`,
    small: [done.record ? 'A new best!' : done.first ? 'Now you have a number to beat.' : `Your best is ${done.best}.`, r.mine ? `${r.mine} ${r.mine === 1 ? 'fact is' : 'facts are'} yours for good!` : ''].join(' ') });
  if (done.record) pl.room.burp(1.4); else pl.room.mood('cheer', 'prof', 2);
  await pl.tell(line(done.record ? 'record' : 'sprintend'), { mood: 'cheer' });
  return { n: r.n, tried: r.tried, record: !!done.record };
}

async function race(pl, s, best) {
  const lane = document.createElement('div'), secs = (s.secs || SECONDS) * Math.max(0.03, Math.min(1, voice.pace)), end = performance.now() + secs * 1000, r = pl.o.r || Math.random, S = pl.o.facts?.() || {};
  lane.className = 'sc-lane';
  lane.innerHTML = `<i style="animation-duration:${secs}s">${WHALE}</i><b>0</b>`;
  pl.ask.before(lane);
  pl.show(null);
  const recent = []; // the last few questions do not come again right away
  let n = 0, tried = 0, mine = 0;
  try {
    while (performance.now() < end) {
      const q = nextFact(S, s.gens, r, recent), p = q?.p;
      if (!p) break;
      recent.push(p.ask);
      if (recent.length > 3) recent.shift();
      pl.clear();
      pl.setAsk(p.ask);
      pl.show(p.b);
      const t0 = performance.now(), v = await quick(pl, p, end), ms = performance.now() - t0;
      if (v === null) break;
      tried++;
      const ok = check(p, v).ok;
      if (note(S, q.key, ok, ms)) mine++;
      if (ok) { n++; sfx('plank', n % 10); lane.querySelector('b').textContent = n; pop(lane.querySelector('b')); if (best && n === best + 1) { sfx('power'); lane.classList.add('gold'); } } else {
        sfx('wob');
        const e = pl.ask.querySelector('.q');
        if (e) { e.textContent = String(p.ans); e.classList.add('done'); } else pl.pad?.show?.(p.ans, 'ok');
        await pl.sleep(1.1);
      }
    }
  } finally { lane.remove(); }
  pl.o.raced?.(tried);
  return { n, tried, mine };
}
const pop = (e) => { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
// Takes the answer the moment it has enough digits, so there is no check key to hunt for.
function quick(pl, p, end) {
  const whole = p.mode === 'num' && p.type === 'int', len = String(p.ans).length;
  let timer = 0;
  const late = pl.guard(new Promise((res) => { timer = setTimeout(() => res(null), Math.max(50, end - performance.now() + 2500)); }));
  const ans = pl.answer(p, whole ? { change: (v, ok) => { if (ok && String(v()).length >= len) pl.answered?.(v()); } } : {});
  return Promise.race([ans, late]).finally(() => clearTimeout(timer));
}
