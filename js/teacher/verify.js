// verify.js: nothing the AI writes is shown until it passes here.
// The AI says what to ask; the game works out what is true. A reply with one wrong number is thrown away.
import { long } from './care.js';
import { Q, num, tidy, sentences, claims, evaluate, solve, amounts, sameValue, show, isRight, read } from './reader.js';
import { screenReply, plain } from './safety.js';
import { strangeWords } from './words.js';
import { askedValue } from './asked.js';
export { solve, show, isRight, evaluate };

/* ---------- the board: school/boards.js draws and checks it; this file adds "is it true?" ---------- */
let boards = null;
export const useBoards = (m) => {
  boards = m || null;
};
export const boardKit = () => boards;
export async function loadBoards() {
  // one small adapter: with no boards module the talk screen still works, just without pictures
  if (!boards) {
    try {
      boards = await import('../school/boards.js');
    } catch {
      boards = null;
    }
  }
  return boards;
}
export const KINDS = [
  'tens',
  'blocks',
  'line',
  'bonds',
  'groups',
  'array',
  'bar',
  'fbar',
  'fcircle',
  'clock',
  'coins',
  'ruler',
  'balance',
  'graph',
  'table',
  'place',
  'column',
  'shapes',
  'angle',
  'grid',
  'cubes',
  'jugs',
  'scale',
  'chart',
  'eq',
  'pic',
  'cards',
  'puzzle',
  'word',
];
const leaves = (v, path = '') =>
  Array.isArray(v)
    ? v.flatMap((x, i) => leaves(x, `${path}.${i}`))
    : v && typeof v === 'object'
      ? Object.entries(v).flatMap(([k, x]) => leaves(x, `${path}.${k}`))
      : [[path.slice(1), v]];
const isN = (v) => typeof v === 'number' && Number.isFinite(v),
  close = (a, b) => Math.abs(a - b) < 1e-6,
  add = (a) => a.reduce((x, y) => x + y, 0);

export function boardErrors(spec) {
  // [] means it can be drawn and nothing on it is false
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return ['board must be an object like {"k":"tens","n":8}'];
  if (!KINDS.includes(spec.k)) return [`there is no board called "${String(spec.k).slice(0, 20)}"`];
  let bad = [];
  try {
    if (JSON.stringify(spec).length > 2500) return ['that board is too big'];
  } catch {
    return ['that board is not plain JSON'];
  }
  for (const [path, v] of leaves(spec)) {
    if (typeof v === 'number' && (!Number.isFinite(v) || Math.abs(v) > 1e7)) bad.push(`${path} is not a sensible number`);
    if (typeof v !== 'string') continue;
    if ((/[<>{}]/.test(v) && !(spec.k === 'eq' || spec.k === 'cards')) || v.length > 90) bad.push(`${path} is not plain text`);
    if (screenReply(v).stop.length) bad.push(`${path}: ${screenReply(v).stop[0]}`);
    if (!/[?□_]/.test(v)) {
      const w = claims(v).find((c) => c.ok === false);
      if (w) bad.push(`the words on the board are wrong: "${w.t}"`);
    }
  }
  if (boards?.checkSpec) {
    try {
      bad = bad.concat(boards.checkSpec(spec) || []);
    } catch (e) {
      bad.push('that board cannot be drawn');
    }
  }
  return bad.concat(untrue(spec));
}
function untrue(s) {
  // pictures that would teach something false
  const all = (a) => Array.isArray(a) && a.length > 0 && a.every(isN);
  if (s.k === 'bonds' && isN(s.whole) && all(s.parts) && !close(add(s.parts), s.whole)) return [`the parts make ${add(s.parts)}, not ${s.whole}`];
  if (s.k === 'bar') {
    if (s.type === 'parts' && isN(s.total) && all(s.parts) && !close(add(s.parts), s.total)) return [`the bar parts make ${add(s.parts)}, not ${s.total}`];
    if (s.type === 'equal' && isN(s.total) && isN(s.each) && isN(s.g) && !close(s.each * s.g, s.total))
      return [`${s.g} parts of ${s.each} make ${s.each * s.g}, not ${s.total}`];
    if (
      s.type === 'compare' &&
      isN(s.diff) &&
      Array.isArray(s.rows) &&
      s.rows.length === 2 &&
      s.rows.every((r) => isN(r?.v)) &&
      !close(Math.abs(s.rows[0].v - s.rows[1].v), s.diff)
    )
      return ['the difference on the bars is wrong'];
  }
  if (s.k === 'line' && Array.isArray(s.hops))
    for (const h of s.hops)
      if (Array.isArray(h) && typeof h[2] === 'string' && s.as !== 'time') {
        const n = evaluate(h[2].replace(/^[+−-]\s*/, ''));
        if (n && !close(num(n.q), Math.abs(h[1] - h[0]))) return [`the hop from ${h[0]} to ${h[1]} is not ${h[2]}`];
      }
  if (s.k === 'array' && s.as === 'area' && Array.isArray(s.prods) && Array.isArray(s.rows) && Array.isArray(s.cols))
    for (const [i, r] of s.prods.entries())
      for (const [j, v] of (r || []).entries()) if (isN(v) && !close(v, s.rows[i] * s.cols[j])) return ['a product on the area board is wrong'];
  if (s.k === 'eq')
    for (const l of s.lines || [s.t])
      if (typeof l === 'string' && !/[?□_]/.test(l) && /=/.test(l) && claims(l).some((c) => c.ok !== true)) return [`"${l}" is not true`];
  return [];
}
// What the child built, as one amount, so "build 14" can be marked by the game.
const BUILT = {
  tens: (s) => (s.cross ? s.left : s.n),
  blocks: (s) => s.total,
  line: (s) => s.at,
  ruler: (s) => s.at ?? s.size,
  array: (s) => s.total,
  pic: (s) => (s.cross ? s.left : s.count),
  place: (s) => s.n,
  coins: (s) => (s.cents == null ? null : `${s.cents} cents`),
  clock: (s) => (s.h == null ? null : (s.h % 12) * 60 + (s.m || 0)),
  fbar: (s) => (s.d ? `${s.n}/${s.d}` : null),
  fcircle: (s) => (s.d ? `${s.n}/${s.d}` : null),
  groups: (s) => (s.same && !s.pile ? s.each?.[0] : null),
  cubes: (s) => s.vol,
  scale: (s) => s.at,
  jugs: (s) => s.at?.[0],
  angle: (s) => s.deg,
};
export function builtRight(kind, state, ans) {
  const v = BUILT[kind]?.(state || {});
  if (v == null) return null;
  const q = typeof v === 'string' ? evaluate(v) : ans.clock && kind === 'clock' ? { q: Q(Math.round(v) % 720), clock: 1 } : evaluate(String(+(+v).toFixed(4)));
  return q ? sameValue(ans, q) : null;
}
export const canBuild = (k) => k in BUILT;

// What a picture adds up to, so "that is 38" next to 3 tens and 8 ones can be checked.
function pictureValue(b) {
  if (!b) return null;
  const n = (v) => (isN(v) ? v : 0);
  let t = null;
  if (b.k === 'clock' && isN(b.h)) t = `${b.h % 12 || 12}:${String(n(b.m)).padStart(2, '0')}`;
  else if (b.k === 'coins')
    t = `${n(b.q) * 25 + n(b.d) * 10 + n(b.n) * 5 + n(b.p) + n(b.h) * 50 + n(b.b1) * 100 + n(b.b5) * 500 + n(b.b10) * 1000 + n(b.b20) * 2000} cents`;
  else if (b.k === 'tens') t = String(n(b.n));
  else if (b.k === 'blocks') t = b.rows ? String(add(b.rows.filter(isN))) : isN(b.n) ? String(b.n) : String(n(b.h) * 100 + n(b.t) * 10 + n(b.o));
  else if (b.k === 'array' && isN(b.r) && isN(b.c)) t = String(b.r * b.c);
  else if (b.k === 'groups' && isN(b.s)) t = String(b.g * b.s + n(b.left));
  return t ? evaluate(t) : null;
}
/* ---------- reading the reply ---------- */
// Even a reply that is cut off or broken can say that something is wrong with him.
export const careIn = (raw) => /"care"\s*:\s*"(sad|serious)"/.exec(String(raw ?? ''))?.[1] || null;
export function parseReply(raw) {
  // tolerant about wrapping, never about meaning
  if (raw && typeof raw === 'object') return raw;
  let t = String(raw ?? '')
    .trim()
    .replace(/^```(?:json)?\s*|\s*```$/g, '');
  const a = t.indexOf('{'),
    b = t.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try {
    return JSON.parse(t.slice(a, b + 1));
  } catch {
    return null;
  }
}
export function peekSay(raw) {
  // the first whole sentence of "say", while the rest is still on its way
  if (!/"care"\s*:\s*"none"/.test(String(raw ?? ''))) return ''; // nothing is shown before we know he is all right
  const m = /"say"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(String(raw ?? ''));
  if (!m) return '';
  let s = m[1].replace(/\\u?[0-9a-f]{0,3}$/i, '');
  try {
    s = JSON.parse(`"${s}"`);
  } catch {
    return '';
  }
  const f = /^[\s\S]*?[a-z0-9)][.!?](?=\s+\S)/i.exec(s);
  if (!f) return '';
  const first = f[0],
    words = first.trim().split(/\s+/).length;
  if (words >= 4) return plain(first);
  const two = /^[\s\S]*?[.!?]\s+[\s\S]*?[a-z0-9)][.!?](?=\s+\S)/i.exec(s);
  return two ? plain(two[0]) : ''; // "Burp!" alone is too short to be worth showing
}
const count = (s) => (String(s).match(/[\w'’/.:$]+/g) || []).length;
const LIMIT = { explain: 40, ask: 44, blip: 44, story: 56, lesson: 48 };

// ctx: { mode, given: [amounts the child was given], hide: the answer he has not found yet, refs: [amounts already worked out], judged: true/false/null, soft: true on the last try }
// Returns { ok, errors: [plain sentences the AI can act on], reply: the cleaned reply with ask.ans worked out by the game }
// Nothing he should read is this long. Such a text is sent back unread, so it can not keep the tablet busy either.
const LONGEST = 420;
const tooLong = (o) =>
  Object.entries(o).some(([k, v]) =>
    typeof v === 'string' ? v.length > (k === 'board' ? 2500 : LONGEST) : !!v && typeof v === 'object' && k !== 'steps' && tooLong(v),
  );
const TOO_LONG = 'much too long. Say it in about 25 words';
export function checkReply(raw, ctx = {}) {
  try {
    return readReply(raw, ctx);
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    return { ok: false, errors: ['a number in it is too big to check. Use small numbers'], reply: null };
  }
}
function readReply(raw, ctx) {
  const errors = [],
    no = (e) => {
      if (errors.length < 6 && !errors.includes(e)) errors.push(e);
    },
    r = parseReply(raw);
  if (!r || typeof r !== 'object') return { ok: false, errors: ['the reply was not the JSON object that was asked for'], reply: null };
  // Care comes before everything: a child who may need help is never kept waiting by a missing comma
  if (r.care === 'sad' || r.care === 'serious')
    return { ok: true, errors: [], reply: { care: r.care, say: plain(r.say), board: null, ask: null, mood: 'kind', done: true } };
  if (tooLong(r)) return { ok: false, errors: [TOO_LONG], reply: null };
  if (r.care !== 'none') no('"care" must be none, sad or serious');
  const mode = ctx.mode || 'explain',
    out = {
      care: 'none',
      say: plain(r.say),
      blip: r.blip ? plain(r.blip) : '',
      board: null,
      ask: null,
      mood: MOODS.includes(r.mood) ? r.mood : 'happy',
      done: r.done === true,
    };
  if (!out.say) no('"say" is empty');
  if (count(out.say) > (LIMIT[mode] || 40)) no(`"say" has ${count(out.say)} words. Use about 25`);
  const long = sentences(out.say).find((s) => count(s.t) > 22);
  if (long) no('one sentence is too long for a child to follow. Split it or drop half');
  let b = r.board;
  if (typeof b === 'string') {
    const t = b.trim();
    b = !t || /^(null|none)$/i.test(t) ? null : parseReply(t) || 'bad';
  }
  if (b === 'bad') no('"board" was not valid JSON');
  else if (b) {
    const e = boardErrors(b);
    if (e.length) no(`board: ${e[0]}`);
    else out.board = b;
  }
  const given = [...(ctx.given || [])],
    refs = [...(ctx.refs || [])];
  if (r.ask && typeof r.ask === 'object' && r.ask.mode !== 'none')
    out.ask = checkAsk(r.ask, { ...ctx, given, refs, board: out.board, say: `${out.say} ${out.blip}` }, no);
  const words = [out.say, out.blip, out.ask?.text, ...(out.ask?.opts || [])].filter(Boolean).join(' . ');
  for (const w of screenReply(words).stop) no(w);
  if (!ctx.soft || strangeWords(words, ctx.names).length > 2) strange(words, ctx.names, no); // a second time one odd word is no reason to give up
  if (!ctx.soft) for (const w of screenReply(words).style) no(w);
  const nums = out.ask ? amounts(out.ask.text).concat(numbersIn(out.ask.expr)) : [];
  // Every number sentence he can see or hear is checked: the talk, the question, each choice, and the words on the board.
  for (const [where, t] of spoken(out))
    for (const c of claims(t, { given: given.concat(nums).map((v) => v.q || v), refs: ctx.judged === false ? [] : refs }))
      if (c.ok !== true && amounts(c.t).length > 1 && !(c.ok === null && where === 'in ask.text:' && /\?/.test(out.ask?.text || '')))
        no(`${where} "${c.t}": ${c.why || 'not true'}`);
  if (out.ask) wordsAndSum(out, no);
  for (const c of claims(out.say, {
    given: given.concat(nums).map((v) => v.q || v),
    refs: [...(ctx.judged === false ? [] : refs), pictureValue(out.board)].filter(Boolean),
  }))
    if (c.ok !== true) no(`"${c.t}": ${c.why || 'not true'}`);
  const told = /\bclock (?:says|shows|reads|is at) ([^.!?,]+)/i.exec(out.say),
    tick = out.board?.k === 'clock' && told && evaluate(told[1]);
  if (tick?.clock && !sameValue(tick, pictureValue(out.board))) no('the clock on the board shows a different time');
  wordsAndBoard(out, no);
  if (out.blip) checkBlip(out.blip, no);
  if (mode === 'blip' && !ctx.last && !out.blip && !out.done) no('Blip must ask something in "blip"');
  if (ctx.judged === false && /\b(that is right|you are right|correct|you got it|exactly right|perfect|yes!|hooray)\b/i.test(tidy(out.say)))
    no('his last answer was not right, so do not say that it was. Praise what he tried');
  if (ctx.judged === true && /\b(not quite|oops|try again|almost|not yet|wrong|so close)\b/i.test(tidy(out.say)))
    no('his last answer was right, so do not say that it was not');
  if ((ctx.hide || ctx.hideText) && tells(out, ctx, given))
    no(`you gave the answer away (${ctx.hide ? show(ctx.hide) : ctx.hideText}). Help him take one step, do not tell him`);
  if (out.ask?.ans && leaks(out, given)) no(`"say" already tells him the answer to your question (${show(out.ask.ans)})`);
  if (!out.ask && !out.done && mode !== 'story') no('end with one thing for him to do in "ask"');
  if (mode === 'story') checkStory(out, ctx, no);
  return { ok: !errors.length, errors, reply: out };
}
export const MOODS = ['happy', 'think', 'wow', 'burp', 'kind', 'silly'];

const numbersIn = (expr) => amounts(String(expr || '').replace(/[?_]/g, ' ')).map((v) => v);
const raw = (v) => v.own || v.q,
  has = (l, q) =>
    l.some((v) => {
      const a = v.q ? [v.q, v.own].filter(Boolean) : [v];
      return a.some((x) => x.n === q.n && x.d === q.d);
    });
function checkAsk(a, ctx, no) {
  const q = {
    mode: ['num', 'pick', 'build', 'talk'].includes(a.mode) ? a.mode : 'num',
    text: plain(a.text),
    expr: plain(String(a.expr ?? '')).slice(0, 120),
    opts: Array.isArray(a.opts)
      ? a.opts
          .map((o) => plain(o))
          .filter(Boolean)
          .slice(0, 4)
      : [],
    ans: null,
  };
  if (!q.text) {
    no('"ask" needs a question');
    return q;
  }
  if (count(q.text) > 26) no('the question is too long. Use under 18 words');
  if (q.mode === 'talk') {
    q.expr = '';
    return q;
  }
  if (q.expr) {
    q.ans = solve(q.expr);
    if (!q.ans) {
      no(`the game cannot work out "${q.expr}". Write plain math like 8 + 2, 1/2 of 8, 13 - ? = 6, or 3:50 + 15 minutes`);
      return q;
    }
  }
  if (q.mode === 'pick') {
    if (q.opts.length < 2) no('a "pick" question needs 2 to 4 choices');
    if (new Set(q.opts.map((o) => o.toLowerCase())).size < q.opts.length) no('two choices are the same');
    if (q.ans) {
      const right = q.opts.filter((o) => isRight(q.ans, o) === true);
      if (right.length !== 1) no(`exactly one choice must be right. The answer to ${q.expr} is ${show(q.ans)}`);
      else q.right = right[0];
    } else if (looksLikeMath(q.text) || q.opts.filter((o) => evaluate(o)).length > 1) no('that question has a right answer, so put the math in "expr"');
    return q;
  }
  if (!q.ans) {
    no('put the math for the answer in "expr", so the game can work it out');
    return q;
  }
  if (typeof q.ans === 'string') {
    no('use "pick" when the answer is <, > or =');
    return q;
  }
  if (q.ans.q.n < 0 && !(ctx.grade >= 5)) no('the answer is below zero, which he has not learned');
  if (q.mode === 'build') {
    if (!ctx.board) no('a "build" question needs a board');
    else if (!ctx.board.hands || !canBuild(ctx.board.k)) no('that board cannot be built on. Add its "hands", or ask for a number');
  }
  const same = plainQuestion(q.text);
  if (same && sameValue(same, q.ans) === false) no(`the question "${q.text}" does not match "${q.expr}"`);
  const known = amounts(`${q.text} . ${ctx.say || ''}`).concat(
      ctx.given.map((v) => (v.q ? v : { q: v })),
      ctx.board ? boardNumbers(ctx.board) : [],
      ctx.refs,
      ctx.told || [],
    ),
    told = known.concat(
      known.flatMap((v) => [...digitsOf(v.q), ...inner(v)]),
      (BUILTIN[ctx.board?.k] || []).map((n) => ({ q: Q(n) })),
      placesIn(`${q.text} ${ctx.say || ''}`),
      (`${q.text} ${ctx.say || ''}`.match(/\d+/g) || []).map((n) => ({ q: Q(+n) })), // the 8 in "double 8"
      /\b(?:doubles?|twice|half|halves|pairs?|both)\b/i.test(`${q.text} ${ctx.say || ''}`) ? [{ q: Q(2) }] : [],
    );
  for (const n of numbersIn(q.expr))
    if (!has(told, raw(n)) && !has(told, n.q) && num(raw(n)) > 1) {
      no(`"expr" uses ${show(n)}, but he was never told about ${show(n)}`);
      break;
    }
  return q;
}
const boardNumbers = (b) =>
  leaves(b).flatMap(([, v]) => (isN(v) ? [{ q: evaluate(String(Math.abs(v)))?.q || Q(0) }] : typeof v === 'string' ? amounts(v) : []));
const inner = (v) => [...(v.place || []).map(([, k]) => ({ q: k })), ...(v.q.d === 1 ? [] : [{ q: Q(v.q.n) }, { q: Q(v.q.d) }])]; // 4 tenths: he knows the 4
const BUILTIN = { tens: [10], clock: [60, 30, 15, 5], coins: [100, 25, 10, 5, 1] }; // a ten frame has 10 boxes, he can see that
const digitsOf = (q) =>
  q.d === 1 && q.n > 9 && q.n < 1e7 ? [...String(q.n)].flatMap((c, i, a) => [{ q: Q(+c) }, { q: Q(+c * 10 ** (a.length - 1 - i)) }]) : []; // told about 38: he may use the 3, the 8 and the 30
const placesIn = (t) =>
  [
    ['tens?', 10],
    ['hundreds?', 100],
    ['thousands?', 1000],
    ['tenths?', 10],
    ['hundredths?', 100],
  ]
    .filter(([w]) => new RegExp(`\\b${w}\\b`, 'i').test(t))
    .map(([, n]) => ({ q: Q(n) }));
const looksLikeMath = (t) => /\d.*\d|\bhow (many|much)\b|\b(bigger|smaller|biggest|smallest|more|less) (is|than|one)\b/i.test(t);
function plainQuestion(t) {
  const m =
    /^(?:so |now |ok |okay |then |hmm |wow |and |burp |, )*(?:what is|how much is|work out|can you work out|what does|solve) (.+?)(?: make| equal| come to)?$/.exec(
      tidy(t)
        .replace(/[?.!]+$/, '')
        .trim(),
    );
  return m ? evaluate(m[1]) || (/[?_□]/.test(m[1]) ? solve(m[1].replace('□', '?')) : null) : null;
}

// Has the reply told him the answer he is meant to find? In words, as a sum that is not his own, digit by digit, or on the board.
function tells(r, ctx, given) {
  const { hide, hideText, refs = [], own } = ctx,
    said = [r.say, r.ask?.mode === 'pick' ? '' : r.ask?.text].filter(Boolean).join(' . ');
  if (
    hideText &&
    new RegExp(`(?<!\\w)${hideText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\w)`, 'i').test(
      `${said} ${r.board?.cap || ''} ${r.board?.title || ''} ${r.board?.k === 'word' ? r.board.big : ''}`,
    )
  )
    return true;
  if (!hide || typeof hide === 'string' || has(given, hide.q)) return false;
  const hit = (v) => !!v && sameValue(hide, v) === true;
  if (amounts(said).some((v) => v.word !== 'one' && hit(v))) return true;
  for (const x of sentences(r.say)) {
    const E = read(x.t).E;
    if (!x.q && E.some((e) => e.place?.length > 1 && !e.calc && hit(e))) return true;
    // "one more than 12", "half of 50": worth the answer, but not his own sum. After he has found a part himself, "10 and 3 more" is fine
    if (
      E.some((e) => e.calc && hit(e) && !e.div && !amounts(x.t).every((v) => has(given, v.q)) && (!refs.length || /\b(?:one|1) (?:more|less) than\b/.test(x.t)))
    )
      return true;
    const near = /\b(?:right |just )?(after|before) (\d+|[a-z]+)\b/.exec(x.t),
      n = near && evaluate(near[2]);
    if (n?.q && !x.q && hit({ q: Q(n.q.n + (near[1] === 'after' ? n.q.d : -n.q.d), n.q.d) }) && !/\bcount\b/.test(x.t)) return true;
  }
  const digits = hide.q.d === 1 && hide.q.n > 9 ? [...String(hide.q.n)] : null;
  if (
    digits &&
    new RegExp(`\\b${digits.join('\\b[^.!?\\d]{0,14}\\b')}\\b`).test(tidy(r.say)) &&
    /\b(?:write|digits?|answer|type|tap|then an? \d)\b/.test(tidy(r.say))
  )
    return true;
  if (r.ask?.mode === 'pick' && r.ask.ans?.q && hit(r.ask.ans)) return true; // the whole problem as a guess: he types that one himself
  return onBoard(r.board, hide, hit, given, own);
}
function onBoard(s, hide, hit, given, own) {
  if (!s || (own && JSON.stringify(own) === JSON.stringify(s))) return false; // his own picture tells nothing new
  const same = own?.k === s.k,
    n = (v) => isN(v) && hit({ q: evaluate(String(Math.abs(v)))?.q || Q(-1) });
  if (['cap', 'title'].some((k) => s[k] && amounts(s[k]).some(hit))) return true;
  if (s.k === 'tens' && !same) return n(s.n);
  if (s.k === 'blocks' && !s.rows && !same) return hit(pictureValue(s));
  if (s.k === 'chart') return (s.mark || []).length < 4 && (s.mark || []).some(n);
  if (s.k === 'line' && !same) return [...(s.marks || []).map((m) => m?.v ?? m), ...(s.hops || []).map((h) => h.at(-1)), s.pin].some(n);
  if (s.k === 'cards') return (s.list || []).some((t) => hit(evaluate(String(t)))) && !(own?.k === 'cards');
  if (s.k === 'column') return s.step === undefined || s.step === 'all';
  if (!['bonds', 'bar', 'eq', 'word', 'table', 'place'].includes(s.k)) return false;
  // only what he can really see: a hidden group count does not give anything away
  const { g, gv, sizes, ...open } = s;
  return boardNumbers(s.ghide ? open : { g, ...open }).some(hit);
}
function leaks(r, given) {
  const a = r.ask.ans;
  if (typeof a === 'string') return false;
  const told = given.map((v) => (v.q ? v : { q: v })).concat(amounts(r.ask.text), numbersIn(r.ask.expr));
  if (has(told, a.q)) return false;
  if (
    r.ask.mode === 'pick' &&
    r.ask.opts.filter((o) => {
      const v = evaluate(o);
      return v && has(amounts(r.say), v.q);
    }).length > 1
  )
    return false; // both choices were named
  const small = num(a.q) < 4 && a.q.d === 1,
    hit = (v) => sameValue(a, v) === true;
  for (const { t, q } of sentences(r.say)) {
    if (q) continue;
    const S = read(t);
    if (
      (S.E.some((e) => !e.calc && e.word !== 'one' && hit(e)) && (!small || (S.E.length > 1 && /=|\b(is|make|makes|equals)\b/.test(S.s)))) ||
      S.E.some((e) => e.calc && e.list?.some(hit))
    )
      return true;
  }
  return ['cap', 'title'].some((k) => r.board?.[k] && amounts(r.board[k]).some(hit));
}
// The question, the choices and the words on the board, each with its place. A choice that is only an amount claims nothing.
function spoken(out) {
  const l = [];
  if (out.ask?.text) l.push(['in ask.text:', out.ask.text]);
  if (out.ask?.right && !evaluate(out.ask.right)) l.push(['in the right choice:', out.ask.right]);
  for (const k of ['cap', 'title']) if (typeof out.board?.[k] === 'string') l.push([`in the board ${k}:`, out.board[k]]);
  return l;
}
// Do the words ask for the same sum as "expr"? "How many are left?" is not worked out with a plus.
const ASKS = [
  [
    long('')`\bhow many (?:\w+ )?(?:are|is|will be|does \w+ have|do (?:you|they|we) have)?.*\b(?:left|still|remain)\b|\bhow many (?:more|
      fewer)\b|\bhow much (?:more|less|bigger|longer|taller|change)\b|\bhow far apart\b|\btake away\b|\bminus\b`,
    '-',
  ],
  [/\bin all\b|\baltogether\b|\bin total\b|\bput (?:them )?together\b|\bplus\b|\bcombined\b/, '+x'],
  [/\b(?:each|every)\b.*\bget\b|\bin each\b.*\?|\bfor each\b|\bhow many groups\b|\bdivided\b|\bshared\b/, '/'],
  [/\bgroups? of\b|\brows? of\b|\btimes\b(?! (?:does|do|is it))/, 'x'],
];
const sayExpr = (e) =>
  String(e)
    .replace(/\s*\+\s*/g, ' plus ')
    .replace(/\s*[-−]\s*/g, ' minus ')
    .replace(/\s*[×x*]\s*/g, ' times ')
    .replace(/\s*[÷/]\s*/g, ' divided by ')
    .trim();
function wordsAndSum(out, no) {
  const a = out.ask,
    e = String(a.expr || '').replace(/−/g, '-'),
    q = String(a.text || '').toLowerCase();
  if (!a.ans || typeof a.ans === 'string') return;
  const op = /[?□]/.test(e)
    ? '?'
    : / \+ |plus/.test(e)
      ? '+'
      : / - |minus|take away/.test(e)
        ? '-'
        : /×|\bx\b|times|groups of| of /.test(e)
          ? 'x'
          : /÷|divided/.test(e)
            ? '/'
            : null;
  // the words are worked out on their own, and must come to the same number as the sum
  const story = numbersIn(a.text).length > 1 ? a.text : `${out.say} ${a.text}`,
    own = op && op !== '?' && !a.ans.rem && !a.ans.u && a.ans.q ? askedValue(story, (e.match(/[\d.]+/g) || []).map(Number)) : null;
  if (own != null && Math.abs(num(a.ans.q) - own) > 1e-9)
    no(`the words "${a.text}" come to ${+own.toFixed(2)}, but "expr" ${a.expr} makes ${show(a.ans)}. Make them say the same thing`);
  if (own != null) return;
  // Not clear what these words ask: then the story stays, and the question becomes the plain sum. So he is never marked wrong for answering the words.
  if (
    op &&
    op !== '?' &&
    a.mode === 'num' &&
    /\bhow (?:many|much|far|long|tall|old|high)\b|\bwhat (?:do|does|did|will)\b/.test(q) &&
    !/\d ?(?:[+×÷]|plus|minus|times|take away|divided by)|\bboard\b|\b(?:dots|boxes|blocks) (?:are|do you see)/.test(q)
  ) {
    const kept = a.text.split(/(?<=[.!?])\s+/).filter((x) => !/\?|\bhow (?:many|much)\b/i.test(x));
    a.text = [...kept, `What is ${sayExpr(a.expr)}?`].join(' ');
    return;
  }
  if (op && op !== '?') {
    const want = ASKS.filter(([r]) => r.test(q)).map(([, o]) => o);
    // a missing part can be asked either way, so only a plain clash is refused
    if (want.length && !want.some((o) => o.includes(op)) && !(want.includes('/') && op === 'x') && !(want.includes('-') && op === '+' && /\bmore\b/.test(q)))
      no(`the question asks "${a.text}" but "expr" is ${a.expr}. The sum must fit the words`);
    const story = `${out.say} ${a.text}`.toLowerCase();
    if (
      op === '+' &&
      /\b(?:bags|boxes|plates|rows|groups|nests|teams|jars|piles|packs)\b.*\b(?:in each|each|every)\b|\bevery \w+ (?:has|gets|holds)\b/.test(story) &&
      /\bin all|altogether|how many (?!more)/.test(q) &&
      numbersIn(e).length === 2
    )
      no('equal groups are times, not plus. The sum must fit the words');
    if (op === '+' && /\b(?:eats|ate|gives|gave|loses|lost|spends|spent|popped|sells|sold|flew away|broke)\b/.test(story) && /\b(?:left|now|still)\b/.test(q))
      no('something goes away in that story, so the sum is a minus');
    if (
      op === '-' &&
      /\b(?:finds?|found|gets? \w+ more|buys?|bought|comes?|came|joins?|joined)\b/.test(story) &&
      /\bin all|altogether|\bnow\b/.test(q) &&
      !/\b(?:eats?|ate|gives?|gave|loses?|lost|spen[dt]s?)\b/.test(story)
    )
      no('something is added in that story, so the sum is a plus');
  }
  const pic = pictureNow(out.board);
  if (pic && /\bempty\b/.test(q) && pic.empty != null && a.ans?.q && num(a.ans.q) !== pic.empty)
    no(`the board shows ${pic.empty} empty boxes, but "expr" makes ${show(a.ans)}`);
  if (
    pic &&
    /\bhow many (?:\w+ )?(?:dots|counters|blocks|are (?:full|in the (?:frame|box)))\b/.test(q) &&
    !/\b(?:blue|red|pink|each)\b/.test(q) &&
    !/\bmore|left|empty|wait/.test(q) &&
    pic.full != null &&
    a.ans?.q &&
    ![pic.full, pic.all].includes(num(a.ans.q))
  )
    no(`the board shows ${pic.full}, but "expr" makes ${show(a.ans)}`);
}
const pictureNow = (b) => {
  if (b?.k !== 'tens' || !isN(b.n)) return null;
  const f = b.frames || Math.max(1, Math.ceil(b.n / 10));
  return { full: b.n, all: b.n + (b.loose || 0), empty: f * 10 - b.n };
};
// "I put 9 dots in the frame" next to a board with 8, "4 rows" next to 3 rows, "3/4" next to a bar of 3/8.
function wordsAndBoard(out, no) {
  const b = out.board,
    t = tidy(out.say);
  if (!b) return;
  const said = (r) =>
    [...t.matchAll(r)]
      .map((m) => evaluate(m[1]))
      .filter((v) => v?.q)
      .map((v) => num(v.q));
  const NUMBER = '(\\d+|[a-z]+)';
  const clash = (list, ok, what) => {
    for (const v of list) if (!ok.includes(v)) no(`you say ${v} ${what}, but the board shows ${ok[0]}`);
  };
  if (b.k === 'tens' && isN(b.n))
    clash(
      said(
        new RegExp(`\\b(?:put|see|has|have|with|shows?|here are) ${NUMBER} (?:\\w+ )?(?:dots|counters|blocks) (?:in|on) (?:the|this|a) (?:ten )?frame`, 'g'),
      ),
      [b.n, b.n + (b.loose || 0)],
      'in the frame',
    );
  if (b.k === 'array' && isN(b.r)) clash(said(new RegExp(`\\b${NUMBER} rows\\b`, 'g')), [b.r, b.c], 'rows');
  if (b.k === 'groups' && isN(b.g))
    clash(said(new RegExp(`\\b(?:here are|see|there are|i drew|look at the) ${NUMBER} (?:plates|bags|boxes|nests|groups)\\b`, 'g')), [b.g, b.s], 'groups');
  if (b.k === 'clock' && isN(b.h) && /\b(?:it is|the clock (?:says|shows|reads)|now it is)\b/.test(t)) {
    const v = /\b(?:it is|clock (?:says|shows|reads)) (half past \w+|quarter (?:past|to) \w+|\d+:\d\d|\w+ oclock)/.exec(t),
      e = v && evaluate(v[1]);
    if (e?.clock && !sameValue(e, pictureValue(b))) no('the clock on the board shows a different time');
  }
  if (b.k === 'fbar' || b.k === 'fcircle') {
    const have = (b.bars || b.list || []).map((x) => x.n / x.d),
      m = /\b(?:this|the|my) (?:bar|circle|pizza|picture|pie) (?:shows|is|has) (\d+\/\d+)/.exec(t);
    if (m && have.length && !have.some((x) => Math.abs(x - +m[1].split('/')[0] / +m[1].split('/')[1]) < 1e-9)) no(`the board does not show ${m[1]}`);
  }
}
// Blip may be wrong, but only inside a question, so a false sum is never told as a fact.
function checkBlip(t, no) {
  if (count(t) > 26) no('Blip talks too long. One short question');
  if (!/\?\s*$/.test(t)) no('Blip must end with a question');
  for (const s of sentences(t))
    if (!s.q && claims(s.t).some((c) => c.ok === false)) no('Blip may only say a wrong idea as a question, like "Is 1/8 bigger because 8 is bigger?"');
}
function checkStory(r, ctx, no) {
  if (!r.ask?.ans) return void no('a story needs a question with the math in "expr"');
  const told = amounts(`${r.say} . ${r.ask.text}`);
  for (const n of numbersIn(r.ask.expr))
    if (!has(told, raw(n)) && !has(told, n.q)) {
      no(`the story never tells him ${show(n)}`);
      break;
    }
  if (has(told, r.ask.ans.q) && !has(numbersIn(r.ask.expr), r.ask.ans.q)) no('the story tells him the answer');
  if (ctx.max && num(r.ask.ans.q) > ctx.max) no(`the answer is ${show(r.ask.ans)}, too big for his level. Stay under ${ctx.max}`);
}

// Only words that the game's own lessons use, his hero's name, and words he brought up himself.
function strange(text, names, no) {
  const w = [...new Set(strangeWords(text, names))];
  if (w.length)
    no(
      `the game does not use ${w
        .map((x) => `"${x}"`)
        .slice(0, 4)
        .join(', ')} with children. Say it with everyday words a second grader reads, about things to count or draw`,
    );
}

/* ---------- a whole mini lesson ---------- */
export function checkLesson(rawText, ctx = {}) {
  const L = parseReply(rawText);
  if (!L || !Array.isArray(L.steps)) return { ok: false, errors: ['the reply was not a lesson with "steps"'], lesson: null };
  if (L.care === 'sad' || L.care === 'serious') return { ok: true, errors: [], lesson: { care: L.care } };
  if (tooLong(L)) return { ok: false, errors: [TOO_LONG], lesson: null };
  const errors = [];
  if (L.care !== 'none') errors.push('"care" must be none, sad or serious');
  if (L.steps.length !== 5) errors.push(`a lesson has 5 steps, this one has ${L.steps.length}`);
  const out = { title: plain(L.title).slice(0, 60), big: plain(L.big), hook: plain(L.hook), joke: plain(L.joke), steps: [] };
  for (const k of ['title', 'big', 'hook', 'joke']) {
    if (!out[k]) errors.push(`"${k}" is empty`);
    const w = [
      ...screenReply(out[k]).stop,
      ...claims(out[k])
        .filter((c) => c.ok === false)
        .map((c) => `"${c.t}" is not true`),
    ];
    if (w.length) errors.push(`${k}: ${w[0]}`);
    strange(out[k], ctx.names, (m) => errors.push(`${k}: ${m}`));
  }
  const seen = [];
  L.steps.slice(0, 5).forEach((s, i) => {
    const c = checkReply(
      { ...s, care: 'none', done: !s?.ask || s.ask.mode === 'none' },
      { ...ctx, mode: 'lesson', hide: null, given: seen.slice(), refs: seen.slice(-4) },
    );
    if (!c.ok) errors.push(`step ${i + 1}: ${c.errors[0]}`);
    if (c.reply) {
      out.steps.push(c.reply);
      if (c.reply.ask?.ans?.q) seen.push(c.reply.ask.ans);
    }
  });
  if (out.steps.filter((s) => s.ask).length < 3) errors.push('at least 3 of the 5 steps must give him something to do');
  if (!out.steps.some((s) => s.board)) errors.push('use pictures');
  return { ok: !errors.length, errors: errors.slice(0, 6), lesson: out };
}
// The same lesson in the shape the school player uses.
export function toSchool(L) {
  const id = `ai-${tidy(L.title)
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 30)}`,
    problem = (s, i) => ({
      gen: 'ai',
      ask: s.ask.text,
      say: s.ask.text,
      b: s.board,
      mode: s.ask.mode === 'talk' ? 'explain' : s.ask.mode,
      ans: show(s.ask.ans),
      opts: s.ask.opts,
      slips: [],
      steps: [{ say: s.say, b: s.board }],
      key: `${id}:${i}`,
    });
  return {
    id,
    title: L.title,
    big: L.big,
    codes: [],
    needs: [],
    words: [],
    hook: L.hook,
    learn: L.steps.map((s) => ({ say: s.say, b: s.board, ...(s.ask ? { p: s.ask } : {}) })),
    solo: L.steps.map((s, i) => (s.ask ? problem(s, i) : null)).filter(Boolean),
    joke: L.joke,
    ai: true,
  };
}

/* ---------- the note for Dad: only numbers that are really in the save ---------- */
export function checkNote(rawText, facts) {
  const n = parseReply(rawText);
  if (!n || typeof n !== 'object') return { ok: false, errors: ['the reply was not the JSON object that was asked for'], note: null };
  if (tooLong(n)) return { ok: false, errors: [TOO_LONG], note: null };
  const errors = [],
    ids = (l) => new Set((l || []).map((s) => s.id)),
    known = leaves(facts).flatMap(([, v]) => (isN(v) ? [v] : typeof v === 'string' ? (v.match(/\d+(\.\d+)?/g) || []).map(Number) : [])),
    pick = (list, from, name) =>
      (Array.isArray(list) ? list : [])
        .slice(0, 3)
        .map((x) => ({ id: String(x?.id), text: plain(x?.text) }))
        .filter((x) => {
          if (from.has(x.id) && x.text) return true;
          errors.push(`"${x.id}" is not one of the ${name} skills in the numbers`);
          return false;
        });
  const note = {
    clicked: pick(n.clicked, ids(facts.clicked), 'clicked'),
    shaky: pick(n.shaky, ids(facts.shaky), 'shaky'),
    home: plain(n.home),
    hello: plain(n.hello),
  };
  for (const t of [note.hello, ...note.clicked.map((x) => x.text), ...note.shaky.map((x) => x.text)])
    for (const m of t.match(/\d+(\.\d+)?/g) || [])
      if (!known.some((k) => close(k, +m) || close(Math.round(k), +m))) errors.push(`${m} is not in the numbers from the game`);
  for (const t of [note.hello, note.home, ...note.clicked.map((x) => x.text), ...note.shaky.map((x) => x.text)]) {
    const w = screenReply(t).stop.filter((x) => !/rules/.test(x));
    if (w.length) errors.push(w[0]);
    if (claims(t).some((c) => c.ok === false)) errors.push(`"${t.slice(0, 60)}" has a wrong number in it`);
  }
  if (!note.home) errors.push('"home" is empty');
  return { ok: !errors.length, errors: errors.slice(0, 6), note };
}
