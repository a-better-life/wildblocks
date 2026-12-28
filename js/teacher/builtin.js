// builtin.js: what Professor Burpington does with his thinking cap off. Every line is ours and every number is worked out here.
// It gives turns in the same shape as the AI, so the talk screen cannot tell the difference and neither can the child.
// Help with a problem comes from path.js, which uses the maker of that problem. Nothing here reads the words of a problem to guess its sum.
import { boardErrors } from './verify.js';
import { walkPath } from './path.js';
import { solve } from './reader.js';
import { LESSONS } from './prompts.js';

export const THINKING = [
  'Hmm. Let me stir my brain soup.',
  'One second. I am chewing on it.',
  'My tummy says it knows this one.',
  'Let me sniff the numbers.',
  'Ooh, that is a crunchy one.',
  'Hold on. A number got stuck in my teeth.',
  'Thinking makes my bow tie spin.',
  'Shh. I can hear the numbers wiggle.',
];
// Small true things to say while he waits, so 30 seconds are not empty. Only facts that a grown-up can check in any children's book.
export const FACTS = [
  'While I chew: an octopus has 8 arms.',
  'Fun fact while I think: an ant has 6 legs, and so does a ladybug.',
  'Did you know? Bees build little rooms with 6 sides.',
  'While I stir: a spider has 8 legs. That is a lot of socks!',
  'Fun fact: on most dice, the top and the bottom make 7 together.',
  'Fun fact: a day has 24 hours, and a cat sleeps for more than half of them.',
  'While I think: a honeybee has 4 wings.',
  'Did you know? A shark has no bones at all.',
  'Fun fact: a snail has 1 foot, and it is a very slow one.',
  'While I chew: many bridges are made of triangles, because triangles do not wobble.',
];
export const LISTENING = 'I am listening. Give me a moment.'; // when his words may be about something that matters: no silly lines while he waits
export const FRIENDLY = {
  rest: 'My thinking cap needs a nap. Let us munch this one my old way.',
  cap: 'My brain is full for today! I will be hungry again tomorrow. Here is one more my old way.',
  sleep: 'My talking brain is asleep right now. The Help me button still works on every problem.',
  look: 'Look at your picture once more, slowly. Then try the first small part.',
};
const pickOne = (l, n) => l[Math.abs(n | 0) % l.length],
  safeBoard = (b) => (b && !boardErrors(b).length ? b : null);

/* ---------- little stories ---------- */
const TALES = {
  '+': [
    ['{h} counts {t} at the beach. First {a} swim by. Then {b} more come to say hi.', 'How many {t} came in all?'],
    ['{h} has {a} {t} stickers. A silly monster burps out {b} more.', 'How many stickers are there now?'],
  ],
  '-': [
    ['{h} has {a} {t} cards. {h} gives {b} of them to a sad little slime.', 'How many cards are left?'],
    ['{a} balloons with {t} on them float up. {b} of them pop. Burp!', 'How many balloons still float?'],
  ],
  x: [
    ['{h} packs {a} bags for a {t} party. Every bag gets {b} cookies.', 'How many cookies is that?'],
    ['There are {a} rows of seats at the {t} show. Each row has {b} seats.', 'How many seats are there?'],
  ],
  '/': [
    ['{h} bakes {a} {t} cookies and shares them with {b} hungry monsters. Everybody gets the same.', 'How many does each monster get?'],
    ['{a} kids want to play {t}. They make {b} teams, all the same size.', 'How many kids are on each team?'],
  ],
};
const SIGNS = { '+': '+', '-': '-', '−': '-', '×': 'x', '÷': '/' };
export function story({ expr = '8 + 5', hero = 'Your hero', topics = ['whales'], n = 0 } = {}) {
  // expr comes from the game itself, already as a plain sum. Anything else gets the usual one.
  const [, x, sign, y] = /^(\d+) ([+\-−×÷]) (\d+)$/.exec(expr) || [0, '8', '+', '5'],
    [a, b, op] = [+x, +y, SIGNS[sign]],
    [say, ask] = pickOne(TALES[op], n),
    f = (s) =>
      s
        .replace(/\{h\}/g, hero)
        .replace(/\{t\}/g, pickOne(topics, n + 1))
        .replace(/\{a\}/g, a)
        .replace(/\{b\}/g, b);
  const sum = `${a} ${{ x: '×', '/': '÷' }[op] || op} ${b}`;
  // the bar has room for 2 to 12 groups. More, or only one, and the sum itself is the picture.
  const groups = (g, o) => (g >= 2 && g <= 12 ? { k: 'bar', type: 'equal', ...o, g } : { k: 'eq', t: `${sum} = ?` });
  const board = {
    '+': { k: 'bar', type: 'parts', total: '?', parts: [a, b] },
    '-': { k: 'bar', type: 'parts', total: a, parts: [b, '?'] },
    x: groups(a, { total: '?', each: b }),
    '/': groups(b, { total: a, each: '?' }),
  }[op];
  return {
    say: f(say),
    blip: '',
    board: safeBoard(board),
    ask: { mode: 'num', text: f(ask), expr: sum, opts: [], ans: solve(sum) },
    mood: 'silly',
    done: false,
  };
}

/* ---------- a talk without AI ---------- */
const PRAISE = ['You kept chewing until it made sense.', 'You used the picture to find it.', 'You did one small step at a time.'],
  AGAIN = ['Good try. Look at the picture and count it once more.', 'Good try. Touch each one while you count.', 'Let us look again. Slow is fine.'];
const over = (say, mood = 'happy') => ({ say, blip: '', board: null, ask: null, mood, done: true });
// next(said, mark) gives turns like the AI does. The talk screen calls one or the other.
//   explain: the steps of path.js.  story: one story, marked by the game.  ask, blip: a kind goodbye, because only the AI can follow free words.
export function localTalk(mode, ctx = {}, tools = {}) {
  if (mode === 'explain') return ctx.p && tools.gen ? walkPath(ctx.p, ctx.raw, tools) : { next: () => over(FRIENDLY.look) };
  if (mode !== 'story') return { next: () => over(FRIENDLY.sleep, 'kind') };
  const tale = story({ expr: ctx.expr, hero: ctx.hero, topics: ctx.topics, n: ctx.n || 0 });
  let wrong = 0,
    begun = false;
  return {
    next(said, mark) {
      if (!begun || !mark) {
        begun = true;
        return tale;
      }
      if (mark.right) return over(`${pickOne(PRAISE, wrong)} Burp!`, 'burp');
      return ++wrong > 2 ? over('That story was a big bite. We will chew on it again soon.', 'kind') : { ...tale, say: pickOne(AGAIN, wrong), mood: 'kind' };
    },
  };
}
export const localLesson = (topic = '', n = 0) => {
  const L = LESSONS,
    k = L.findIndex((l) =>
      l.child
        .split(' ')
        .slice(3)
        .some((w) => w.length > 3 && topic.toLowerCase().includes(w)),
    );
  return L[k >= 0 ? k : n % L.length].reply;
};
