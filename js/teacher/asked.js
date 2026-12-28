// asked.js: what a story question asks for, worked out from its words alone. The game compares it with the AI's own sum ("expr").
//   askedValue('3 birds sit. 2 fly off. How many now?') -> 1        null: these words do not say it clearly enough to judge
import { LOSE, GAIN, NUMBER, valueOf } from './plainly.js';

const rx = (s) => new RegExp(s);
const EACH = '(?:in each|on each|in every|on every|each|every|apiece|per \\w+|(?:every|each) \\w+ (?:has|holds|gets|costs|needs|weighs|eats|makes|takes) )';
const FEWER = /\b(?:fewer|less|shorter|younger|smaller|lighter|lower)\b/;
// The question itself is the last sentence with "how", "what" or a question mark. The rest is the story.
function parts(text) {
  const s = String(text)
      .toLowerCase()
      .replace(/,(?=\d{3}\b)/g, '')
      .split(/(?<=[.?!])\s+/)
      .filter(Boolean),
    at = s.findLastIndex((x) => /\?|\bhow (?:many|much)\b|\bwhat\b/.test(x));
  return { q: s[at] || '', story: s.filter((_, i) => i !== at).join(' ') };
}
const numbers = (t) =>
  [...t.matchAll(new RegExp(`(?<![\\w./:])${NUMBER}(?![\\w/:%])`, 'g'))]
    .map((m) => ({ v: valueOf(m[0]), at: m.index, end: m.index + m[0].length }))
    .filter((n) => Number.isFinite(n.v));

const UNCLEAR = /\b(?:o'?clock|half past|quarter|digits?|(?:halves|thirds|fourths|fifths|sixths|sevenths|eighths|ninths|tenths))\b|\d:\d\d|\d\/\d/;
const WORDY =
  /\b(?:one by one|no one|this one|that one|each one|which one|the one|one (?:little |big |more )?(?:block|dot|step|thing|part|at a time)|(?:two|three) times)\b/g;
// used: the numbers in the AI's own sum. Small number words that are only talk ("one by one") and not in that sum do not count.
export function askedValue(text, used = null) {
  const { q, story } = parts(text),
    all = `${story} ${q}`,
    talk = new Set([...all.matchAll(WORDY)].flatMap((m) => numbers(m[0]).map((x) => x.at + m.index))),
    n = numbers(all).filter((x) => !(used && talk.has(x.at) && !used.includes(x.v)));
  if (!q || UNCLEAR.test(all)) return null;
  // one number and a word that does something with it
  if (n.length === 1) {
    if (/\b(?:double|twice)\b/.test(all)) return n[0].v * 2;
    if (/\bhalf\b(?! an?\b)/.test(all)) return n[0].v / 2;
    return null;
  }
  if (n.length !== 2) return null;
  const [a, b] = [n[0].v, n[1].v],
    after = all.slice(n[1].end, n[1].end + 26),
    between = all.slice(n[0].end, n[1].at);
  // "How many more is 9 than 5?", "You need 10 and have 7. How many more?", "How many more to get from 6 to 10?"
  if (
    /\bhow (?:many|much) (?:more|fewer|less|longer|taller|farther|further|older|bigger|heavier|shorter)\b|\bhow far apart\b|\bdifference\b|\bhow many (?:\w+ )?(?:does|do) \w+ still need\b/.test(
      q,
    )
  )
    return Math.abs(a - b);
  // "Ann has 6. Bo has 2 more than Ann. How many has Bo?" Asking for Ann again would be the other way round, so only the second name counts.
  if (
    rx(`^ (?:\\w+ )?(?:more|fewer|less|taller|longer|older|higher|shorter|younger|smaller)\\b`).test(after) &&
    /\bthan\b|\bmore\b|\bfewer\b/.test(after) &&
    !/\bin all\b|\baltogether\b|\btogether\b|\btotal\b/.test(q)
  ) {
    if (rx(`\\b(?:${GAIN})\\b`).test(between) || /\bmore\b(?! than)/.test(after)) return a + b;
    const who = /(?:^|[.,]| and )\s*(\w+) [^.]*$/.exec(all.slice(0, n[1].at))?.[1];
    return who && q.includes(who) ? (FEWER.test(after) ? a - b : a + b) : null;
  }
  // "Leo walks 5 blocks, then 6 blocks." and "The bag had 14 chips. Now there are 5. How many were eaten?"
  if (
    /\bnow (?:there (?:are|is)|(?:he|she|it|they|you|\w+) (?:has|have|is|are)|only)\b[^.?!]*$/.test(all.slice(n[0].end, n[1].at)) &&
    /\bhow (?:many|much)\b/.test(q)
  )
    return Math.abs(a - b);
  if (/\bthen\b/.test(between) && !rx(`\\b(?:${LOSE}|back|off|away|out|hid|hides?|covers?)\\b`).test(`${between} ${all.slice(n[1].at - 20, n[1].end + 26)}`))
    return a + b;
  // "18 kids make teams of 3. How many teams?"
  if (
    /\b(?:teams?|pairs?|groups?|rows?|packs?|bags?|boxes|piles?|stacks?|sets?) of $/.test(between) &&
    /\bhow many (?:teams?|pairs?|groups?|rows?|packs?|bags?|boxes|piles?|stacks?|sets?)\b/.test(all)
  )
    return a / b;
  // "16 inches of string cut into 2 equal parts. How long is each part?"
  if (
    /\b(?:into|in|between|among) $/.test(between) &&
    /^ (?:equal |even |fair |same )?(?:parts|pieces|halves|groups|teams|rows|piles|slices|cups|bags|plates)\b/.test(after) &&
    /\beach\b|\bone\b|\bevery\b/.test(q)
  )
    return a / b;
  // "24 teeth, 6 from every row. How many rows were there?"
  const per = /\b(?:each|every|per|an?) (\w+?)s?\b/.exec(all.slice(n[1].end))?.[1];
  if (per && new RegExp(`\\bhow many ${per}(?:e?s)?\\b`).test(q)) return Math.max(a, b) / Math.min(a, b);
  // "9 cookies on 3 plates, the same on every plate. How many on each plate?"
  if (/\bhow (?:many|much)\b.*\b(?:each|every|apiece)\b/.test(q) && !numbers(q).length) {
    const share = Math.max(a, b) / Math.min(a, b);
    return Number.isInteger(share) && !/\d+ \w+ (?:in|on|for) (?:each|every)\b/.test(story) ? share : null;
  }
  // "2 feet each hour. How far in 6 hours?"
  const by = /\b(?:each|every|an?|per) (hour|day|week|minute|month|year|second)\b/.exec(all.slice(n[0].end))?.[1];
  if (by && new RegExp(`^ ${by}s\\b`).test(after)) return a * b;
  if (/\bhow many (?:\w+ )?(?:per|in one|on one|in a|fit in one)\b/.test(q) && a % b === 0) return a / b;
  // sharing fairly
  if (
    /\b(?:share|shared|shares|split|splits|divided?|deal|deals|equal groups|fair\w*|same to|evenly|(?:give|gives|gave|hands?) \d+ [^.?]*\bto \d+)\b/.test(
      all,
    ) ||
    (/\bfor \d+ (?:friends?|kids?|people|monsters?|frogs?|plates?)\b/.test(all) && /\beach\b|\bevery/.test(q))
  ) {
    return /\bhow many groups|\bhow many (?:\w+ )?(?:each|in each|does each|for each|per)|\beach\b|\bevery/.test(q) ? Math.max(a, b) / Math.min(a, b) : null;
  }
  // groups of the same size: "3 boxes hold 5 each", "A dog has 4 legs. How many legs do 3 dogs have?"
  const kind = /\b(?:a|an|one|each|every) (\w+?)s? (?:has|holds|gets|costs|needs|weighs|eats|makes|takes)\b/.exec(all)?.[1];
  if (
    rx(`\\b${EACH}`).test(all.replace(/\beach other\b/g, '')) ||
    (kind && new RegExp(`\\b(?:\\d+|two|three|four|five|six|seven|eight|nine|ten) ${kind}`).test(all)) ||
    /\b(?:rows?|groups?|bags?|boxes|packs?|stacks?|sets?) of \d/.test(all)
  )
    return a * b;
  // "Uma has 7. Eli gives her 6." The one who gets them has more, the one who gives has fewer.
  const gift = /\b(\w+) (?:gives?|gave|hands?|handed|brings?|brought|sends?|sent) (her|him|you|me|them|us) $/.exec(all.slice(0, n[1].at));
  if (gift) {
    const gets = { her: /\bshe\b/, him: /\bhe\b/, you: /\byou\b/, me: /\bi\b/, them: /\bthey\b/, us: /\bwe\b/ }[gift[2]];
    return new RegExp(`\\b${gift[1]}\\b`).test(q) ? a - b : gets.test(q) ? a + b : null;
  }
  // something goes, or something comes. A question that asks for the ones that went is about the second number itself.
  const gone = rx(
      `\\b(?:${LOSE}|(?:swim|swam|fly|flew|run|ran|hop|hopped|walk|walked|jump|jumped|float|floated|roll|rolled|drive|drove|crawl|crawled|move|moved|get|got|go|went|rub|rubbed)s? (?:off|out|away|` +
        `home)|smash(?:es|ed)?|take away|minus|melts?|disappears?|go(?:es)? home|leaves?)\\b`,
    ),
    come = rx(`\\b(?:${GAIN}|(?:swim|fly|run|hop|walk|jump|float|roll|drive|crawl|move|get|climb)s? (?:in|on|over|up)|more|joins?|plus|and then)\\b`),
    tail = `${between} ${all.slice(n[1].end, n[1].end + 34).split(/[.?!]/)[0]}`;
  if (gone.test(q) && !/\bleft\b|\bstill\b|\bstay|\bremain/.test(q) && /\bhow many (?:\w+ )?(?:are gone|\w+ (?:off|out|away))/.test(q)) return null;
  if (gone.test(tail)) return a - b;
  if (come.test(tail)) return a + b;
  if (/\bin all\b|\baltogether\b|\btogether\b|\bin total\b|\btotal\b/.test(all)) return a + b;
  return null;
}
