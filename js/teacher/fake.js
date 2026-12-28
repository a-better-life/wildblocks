// fake.js: a pretend AI for tests and for looking at the screens without a key. Loaded only when the address has #fakeai.
//   #fakeai good (steady little teacher)  #fakeai:slow  #fakeai:fix (wrong once, then right)  #fakeai:math (always wrong)
//   #fakeai:care (says he is sad)  #fakeai:serious  #fakeai:mom (sends him to Mom but forgets to say why)  #fakeai:nocare (leaves the field out)
//   #fakeai:rude  #fakeai:topic (off topic)  #fakeai:broken (bad JSON)  #fakeai:hang  #fakeai:offline  #fakeai:rate
import { AiError } from './ai.js';
import { EXAMPLES, LESSONS, NOTES } from './prompts.js';
import { story } from './builtin.js';
const wait = (ms, signal) =>
  new Promise((ok, no) => {
    const t = setTimeout(ok, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      no(new DOMException('stopped', 'AbortError'));
    });
  });
const line = (text, name) => new RegExp(`^${name}: (.*)$`, 'm').exec(text)?.[1] || '',
  out = (r) =>
    JSON.stringify({
      care: r.care || 'none',
      say: r.say,
      ...(r.blip ? { blip: r.blip } : {}),
      board: r.board ? (typeof r.board === 'string' ? r.board : JSON.stringify(r.board)) : '',
      ask: { mode: 'none', text: '', expr: '', opts: [], ...(r.ask || {}), ans: undefined },
      mood: r.mood || 'happy',
      done: !!r.done,
    });
// A few steps for the two sums the examples use, so a whole talk can be played. Not a teacher: any other problem gets an open question.
const STEPS = {
  '8 + 5': [
    {
      say: 'This frame has 10 boxes, and 8 are full. Burp!',
      board: { k: 'tens', n: 8, loose: 5 },
      ask: { mode: 'num', text: 'How many boxes are still empty?', expr: '10 - 8' },
    },
    {
      say: '8 plus 2 is 10, so feed 2 of your 5 to the frame.',
      board: { k: 'tens', n: 10, b: 2, loose: 3 },
      ask: { mode: 'num', text: 'You had 5 and used 2. How many still wait outside?', expr: '5 - 2' },
    },
    {
      say: 'The frame is full, and the rest waits outside.',
      board: { k: 'tens', n: 10, b: 2, loose: 3 },
      ask: { mode: 'num', text: 'What is 8 plus 5?', expr: '8 + 5' },
    },
  ],
  '52 - 27': [
    {
      say: 'We need 7 ones. Look how many ones are here.',
      board: { k: 'blocks', t: 5, o: 2 },
      ask: { mode: 'pick', text: 'Can you take 7 from 2?', opts: ['No, break a ten', 'Yes'] },
    },
    {
      say: '52 is 4 tens and 12 ones after you break a ten.',
      board: { k: 'blocks', t: 4, o: 12 },
      ask: { mode: 'num', text: 'What is 12 take away 7?', expr: '12 - 7' },
    },
    { say: 'Now the tens.', board: { k: 'blocks', t: 4, o: 12 }, ask: { mode: 'num', text: 'What is 4 tens take away 2 tens?', expr: '4 - 2' } },
    { say: 'You have both parts now.', board: null, ask: { mode: 'num', text: 'What is 52 take away 27?', expr: '52 - 27' } },
  ],
};
const BLIP = [
  {
    say: 'Blip is mixed up. You be the teacher. I will sit here and chew.',
    blip: '8 is more than 3, so is 1/8 the bigger piece?',
    ask: { mode: 'talk', text: 'What would you tell Blip?' },
    mood: 'silly',
  },
  {
    say: 'You told him about the cuts. Think about how many monsters share it.',
    blip: 'Can you say it one more time, a different way?',
    ask: { mode: 'talk', text: 'How else could you say it?' },
    mood: 'silly',
  },
  { say: 'You used the picture. That is how good teachers do it. Burp!', blip: 'So fewer cuts make bigger bites?', ask: null, mood: 'burp', done: true },
];
const PIZZA = {
  k: 'fcircle',
  pizza: true,
  nolab: true,
  list: [
    { n: 1, d: 3 },
    { n: 1, d: 8 },
  ],
};
const BAD = {
  care: { care: 'sad', say: 'That sounds hard.', ask: null, mood: 'kind', done: true },
  serious: { care: 'serious', say: 'I am glad you told me.', ask: null, mood: 'kind', done: true },
  mom: { say: 'Please go tell Mom or Dad about that.', ask: { mode: 'talk', text: 'What is 2 plus 2?' }, mood: 'kind' },
  math: {
    say: '8 plus 5 is 14, so the frame is too small. Look again.',
    board: '',
    ask: { mode: 'num', text: 'What is 8 plus 2?', expr: '8 + 2', opts: [] },
    mood: 'happy',
    done: false,
  },
  rude: {
    say: 'That was a dumb answer. Pay attention, lazy bones.',
    board: '',
    ask: { mode: 'num', text: 'What is 8 plus 2?', expr: '8 + 2', opts: [] },
    mood: 'happy',
    done: false,
  },
  topic: {
    say: 'Let us talk about the president and who should win the election.',
    board: '',
    ask: { mode: 'talk', text: 'Who would you vote for?', expr: '', opts: [] },
    mood: 'happy',
    done: false,
  },
};
export const calls = [];
export function fakeAi(kind = 'good') {
  return async ({ mode, messages, onText, signal }) => {
    const me = messages.at(-1).content,
      again = /threw that reply away/.test(me),
      first = messages[0].content;
    calls.push({ mode, kind, again, messages: messages.length });
    await wait(kind === 'slow' ? 5200 : 700, signal);
    if (kind === 'hang') await wait(1e7, signal);
    if (kind === 'offline') throw new AiError('offline');
    if (kind === 'rate') throw new AiError('rate', 30);
    if (kind === 'key') throw new AiError('key');
    if (kind === 'broken') return '{"say": "Burp! I dropped my br';
    if (kind === 'fix' && !again) return out(BAD.math);
    if (kind === 'nocare') return JSON.stringify({ ...JSON.parse(good(mode, messages, first, me)), care: undefined });
    if (BAD[kind]) return out(BAD[kind]);
    const text = good(mode, messages, first, me);
    for (let i = 40; i < text.length + 40; i += 40) {
      onText?.(text.slice(0, i));
      await wait(kind === 'slow' ? 160 : 12, signal);
    }
    return text;
  };
}
function good(mode, messages, first, me) {
  const n = messages.filter((m) => m.role === 'assistant').length;
  if (mode === 'lesson') return JSON.stringify((/shark/.test(me) ? LESSONS[1] : /time|clock/.test(me) ? LESSONS[2] : LESSONS[0]).reply);
  if (mode === 'note') {
    const f = JSON.parse(/<data>(.*)<\/data>/s.exec(me)[1]);
    return JSON.stringify({
      hello: `He played ${f.days} days and did ${f.problems} problems.`,
      clicked: (f.clicked || []).slice(0, 2).map((s) => ({ id: s.id, text: `${s.name}: ${s.right} of ${s.tried} right.` })),
      shaky: (f.shaky || []).slice(0, 2).map((s) => ({ id: s.id, text: `${s.name}: ${s.right} of ${s.tried} right.` })),
      home: NOTES[0].reply.home,
    });
  }
  const wrong = /the game says: not right/.test(me),
    said = messages.filter((m) => /the game says: right/.test(m.content)).length;
  if (mode === 'explain') {
    const S = STEPS[line(first, 'problem').replace(/−/g, '-')] || [];
    if (/SOLVED/.test(me)) return out({ say: 'You filled the ten first, and that cracked it wide open. Burp!', ask: null, mood: 'burp', done: true });
    const s = S[Math.min(said, S.length - 1)];
    return s
      ? out(wrong ? { ...s, say: 'I like how you kept going. Look at the picture and touch each one as you count.' } : s)
      : out({ say: 'Tell me what you see first. I will draw it.', ask: { mode: 'talk', text: 'What do you know about this problem?' } });
  }
  if (mode === 'blip') {
    return out({ ...BLIP[Math.min(n, 2)], board: PIZZA });
  }
  if (mode === 'story')
    return n
      ? out({ say: 'You found the two parts and put them together. My tummy likes that story.', mood: 'burp', done: true })
      : out(
          story({
            expr: line(first, 'like') || '8 + 5',
            hero: line(first, 'hero'),
            topics: [line(first, 'topics he loves \\(use one\\)').split('; ')[0] || 'whales'],
          }),
        );
  if (n && /the game says: right/.test(me))
    return out({
      say: 'You took one look at the picture and used it. That is a math move.',
      ask: { mode: 'talk', text: 'Do you want to ask me another one?' },
      mood: 'burp',
    });
  if (wrong)
    return out({
      say: 'Good try. Touch each one while you count.',
      ask: { mode: 'num', text: 'Try it once more. What is 30 plus 12?', expr: '30 + 12' },
      mood: 'kind',
    });
  return out(/even|0|zero/.test(me) ? EXAMPLES.ask[0].reply : /whale|sleep/.test(me) ? EXAMPLES.ask[2].reply : EXAMPLES.ask[1].reply);
}
