// ai.js: the one door to the AI. Two ways to power it, one way to call it.
//   Inside Claude: window.claude.use('sample') uses the viewer's own plan. On the web page: Dad's own API key, straight to Anthropic.
// Rules: the key stays in this file and in its own storage entry; every reply is checked before anyone sees it; when anything fails,
// the caller gets a short code and uses the built-in help. Facts about the API are in API-NOTES.md, with links.
import { OPTIONS } from '../options.js';
import { strangeWords } from './words.js';
import { screenChild, screenReply, sendsToGrownUp, isSerious, LINES, plain } from './safety.js';
import { claims, sameValue, amounts } from './reader.js';
import { checkReply, checkLesson, checkNote, careIn, peekSay, parseReply, loadBoards, boardKit } from './verify.js';
import { systemFor, schemaFor, opening, answered, again, guessTokens } from './prompts.js';

const URL_ = 'https://api.anthropic.com/v1/messages',
  VERSION = '2026-10-21';
// Dollars for a million tokens: in, out, writing the cache, reading the cache. Checked 2026-12-26.
export const MODELS = [
  {
    id: 'claude-sonnet-5-6',
    label: 'Strong teacher, quick',
    note: 'The one we suggest. Smart enough to teach well and fast enough that he is not left waiting.',
    p: [2, 10, 2.5, 0.1],
    tier: 'default',
  },
  {
    id: 'claude-opus-5-6',
    label: 'Best teacher',
    note: 'The deepest thinker. A little slower and twice the price.',
    p: [4, 20, 5, 0.2],
    tier: 'complex',
  },
  {
    id: 'claude-haiku-5-5',
    label: 'Faster and cheaper',
    note: 'Costs almost nothing. Makes more slips, so the checker sends more of its answers back.',
    p: [0.1, 0.5, 0.125, 0.01],
    tier: 'default',
  },
];
export const modelOf = (id) => MODELS.find((m) => m.id === id) || MODELS[0];
export const TOPICS = ['whales', 'football', 'burps', 'dragons', 'pizza', 'space', 'sharks', 'treehouses'];

export class AiError extends Error {
  constructor(code, wait = 0) {
    super(`teacher: ${code}`);
    this.name = 'AiError';
    this.code = code;
    this.wait = wait;
  }
}

/* ---------- small storage, each thing in its own entry, never inside a player's save ---------- */
const KEY = 'wildblocks-ai-key',
  SET = 'wildblocks-ai-set',
  USE = 'wildblocks-ai-use',
  TALKS = 'wildblocks-ai-talks';
const get = (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  put = (k, v) => {
    try {
      localStorage.setItem(k, v);
      return true;
    } catch {
      return false;
    }
  },
  drop = (k) => {
    try {
      localStorage.removeItem(k);
    } catch {}
  };
const json = (k, d) => {
  try {
    return JSON.parse(get(k)) ?? d;
  } catch {
    return d;
  }
};

/* ---------- the key: typed once by Dad, never handed out again ---------- */
export const hasKey = () => !!get(KEY);
export const maskKey = () => {
  const k = get(KEY);
  return k ? `sk-ant-...${k.slice(-4)}` : '';
};
export function saveKey(raw) {
  // { ok } or { why } in words for Dad
  const k = String(raw || '').trim();
  if (!k) return { ok: false, why: 'Paste the key first.' };
  if (/^sk-ant-admin/.test(k))
    return { ok: false, why: 'That is an admin key. It can change your whole account and it cannot teach. Make a normal API key instead.' };
  if (!/^sk-ant-[A-Za-z0-9_-]{20,250}$/.test(k))
    return { ok: false, why: 'That does not look like a Claude API key. It starts with sk-ant- and has no spaces.' };
  if (!put(KEY, k)) return { ok: false, why: 'This browser will not let the game save anything, so the key was not kept.' };
  trouble(null);
  return { ok: true };
}
export function removeKey() {
  drop(KEY);
  trouble(null);
}
export const scrub = (s) => String(s ?? '').replace(/sk-ant-[\w-]+/g, '[key]');

/* ---------- settings and the daily meter ---------- */
// on: 0 until Dad switches it on himself on his page (testPower). v: a switch saved by an older version, which began switched on, does not count.
const FRESH = { v: 2, on: 0, stays: null, mic: 1, model: MODELS[0].id, capQ: 40, capUSD: 0.5, topics: TOPICS, trouble: null };
export const settings = () => {
  const s = json(SET, {});
  return { ...FRESH, ...s, v: FRESH.v, on: s.v === FRESH.v && s.on ? 1 : 0 };
};
export function setSettings(o) {
  const s = { ...settings(), ...o };
  s.capQ = Math.max(0, Math.min(500, Math.round(+s.capQ || 0)));
  s.capUSD = Math.max(0, Math.min(50, +s.capUSD || 0));
  s.topics = (Array.isArray(s.topics) ? s.topics : TOPICS)
    .map((t) => plain(t).slice(0, 30))
    .filter((t) => t && screenChild(t).kind === 'ok' && !screenReply(t).stop.length)
    .slice(0, 20);
  put(SET, JSON.stringify(s));
  return s;
}
const trouble = (code) => setSettings({ trouble: code ? { code, at: Date.now() } : null });
const day = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export function meter() {
  const u = json(USE, {}),
    z = { day: day(), q: 0, calls: 0, usd: 0, back: 0 };
  return { ...z, all: { q: 0, usd: 0, calls: 0 }, ...(u.day === z.day ? u : { all: u.all || { q: 0, usd: 0, calls: 0 } }) };
}
function count(o) {
  const u = meter();
  for (const k in o) {
    u[k] += o[k];
    if (k in u.all) u.all[k] += o[k];
  }
  put(USE, JSON.stringify(u));
}
export const overCap = () => {
  const u = meter(),
    s = settings();
  return u.q >= s.capQ || (power() === 'key' && u.usd >= s.capUSD);
};
export function priceOf(model, u) {
  const [a, b, c, d] = modelOf(model).p;
  return ((u.input_tokens || 0) * a + (u.output_tokens || 0) * b + (u.cache_creation_input_tokens || 0) * c + (u.cache_read_input_tokens || 0) * d) / 1e6;
}
// What one question should cost, from the real size of the real prompts, then from real use as soon as there is some.
export function perQuestion(model, grade = 2) {
  const m = modelOf(model),
    all = meter().all,
    n = 6,
    sys = guessTokens(systemFor('explain', grade, boardKit())) + 400,
    talk = 900,
    out = 520,
    [a, b, c, d] = m.p; // six turns a talk; the prompt is written to the cache once, then read
  if (all.q >= 20 && all.usd > 0 && settings().model === m.id) return { usd: all.usd / all.q, real: true };
  return { usd: (((sys * c + (n - 1) * sys * d) / n + talk * a + out * b) * 1.15) / 1e6, real: false }; // 15% more for replies sent back
}

/* ---------- which power is there ---------- */
let sample,
  asking = null,
  denied = false,
  granted = false, // Claude has answered since this page was opened, so its permission question is behind us
  trying = false, // Dad's own test is running
  fakeOn = true,
  restUntil = 0,
  fake = null;
export const useFake = (f) => {
  fake = f;
};
export function findClaude() {
  // asking for the tool shows nothing to anyone; only the first real call asks for consent, so that happens on a tap
  if (!asking)
    asking = (async () => {
      try {
        sample = (await globalThis.window?.claude?.use?.('sample')) || null;
      } catch {
        sample = null;
      }
      return sample;
    })();
  return asking;
}
export const power = () => (fake ? 'fake' : sample && !denied ? 'claude' : hasKey() ? 'key' : null);
const STICKY = { key: 1, credit: 1, limit: 1, scope: 1, retention: 1, model: 1 };
export function status() {
  // on: the child may see the AI buttons. why: for Dad's page
  const s = settings(),
    p = power();
  if (!p) return { on: false, why: denied ? 'denied' : 'none', power: null };
  if (!trying) {
    if (!(p === 'fake' ? fakeOn : s.on)) return { on: false, why: 'off', power: p };
    // Claude asks for permission at a first call, and a page can not see beforehand whether it will ask again after it was opened anew.
    // Dad tells us once (stays: 1, it did not ask again). Until then the child has the built-in help, so the question never meets him.
    if (p === 'claude' && !granted && s.stays !== 1) return { on: false, why: 'asleep', power: p };
  }
  if (overCap()) return { on: false, why: 'cap', power: p };
  if (p === 'key' && s.trouble && STICKY[s.trouble.code] && Date.now() - s.trouble.at < 36e5) return { on: false, why: s.trouble.code, power: p };
  if (Date.now() < restUntil) return { on: false, why: 'rest', power: p };
  if (p === 'key' && globalThis.navigator?.onLine === false) return { on: false, why: 'offline', power: p };
  return { on: true, why: '', power: p };
}
export const aiOn = () => OPTIONS.aiTeacher && !trying && status().on; // for the child it is not on before Dad's test has worked
export const TROUBLE = {
  key:
    'Anthropic did not accept the key. It may be mistyped, switched off or past its end date. Some accounts also do not allow calls from a web page. ' +
    'Check the key in the Claude Console, or make a new one and paste it here.',
  credit: 'The account is out of credit. Add some in the Claude Console.',
  limit: 'The monthly limit on the account has been reached. That limit is doing its job.',
  scope: 'This key is not tied to one workspace. Make a new key and choose one workspace for it.',
  retention: 'This model needs the 30 day data setting on the account. Pick another model.',
  model: 'This account cannot use that model yet. Pick another one.',
  rate: 'Too many requests at once. It works again in a minute.',
  busy: 'Anthropic is busy right now. It works again soon.',
  offline: 'This device is offline.',
  net: 'The call did not get through. A network filter or an ad blocker may be in the way.',
  timeout: 'No answer in time. Try once more.',
  unchecked: 'It answered, but the checker sent the answer back twice.',
  refused: 'The AI would not answer that one.',
  cap: "Today's limit is used up.",
  bad: 'The request was not accepted. The game may need an update.',
  denied: 'Claude was not allowed to answer on this page, so the AI teacher stays off. To be asked again, open the page anew and tap On.',
  closed: 'Claude cannot be used from this page or with this account.',
  signin: 'Claude wants you to sign in again. Then open this page anew.',
  off: 'The AI teacher is off.',
};

/* ---------- one call ---------- */
const limit = (ms, signal) => {
  const c = new AbortController(),
    t = { late: false, c, signal: c.signal };
  t.id = setTimeout(() => {
    t.late = true;
    c.abort();
  }, ms);
  t.off = () => {
    clearTimeout(t.id);
    signal?.removeEventListener('abort', t.stop);
  };
  t.stop = () => c.abort();
  if (signal?.aborted) c.abort();
  else signal?.addEventListener('abort', t.stop);
  return t;
};
async function call({ mode, system, messages, ms, onText, signal }) {
  // -> the whole text
  const p = power();
  if (!p) throw new AiError('off');
  const T = limit(ms, signal);
  try {
    if (p === 'fake') {
      count({ calls: 1 });
      return await fake({ mode, system, messages, onText, signal: T.signal });
    }
    if (p === 'claude') return await viaClaude({ system, messages, onText, signal: T.signal });
    return await viaKey({ mode, system, messages, onText, signal: T.signal });
  } catch (e) {
    if (signal?.aborted) throw new AiError('stopped');
    if (T.late) throw new AiError('timeout');
    if (e?.name === 'AiError') throw e;
    throw new AiError(globalThis.navigator?.onLine === false ? 'offline' : 'net');
  } finally {
    T.off();
  }
}
async function viaClaude({ system, messages, onText, signal }) {
  const [first, ...rest] = messages;
  count({ calls: 1 });
  try {
    const r = await sample([{ role: 'user', content: `${system}\n\n${first.content}` }, ...rest], {
      cache: false,
      signal,
      modelTier: modelOf(settings().model).tier,
      onText: (e) => onText?.(String(e?.text ?? '')),
    });
    granted = true;
    if (r?.truncated) throw new AiError('cut');
    return String(r?.text ?? '');
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e?.code === 'not_granted') {
      denied = true;
      setSettings({ on: 0, stays: null }); // a call was refused: from here on only Dad can start it again
      throw new AiError('denied');
    }
    if (/^(sampling_disabled|not_declared|capability_disabled|capability_removed)$/.test(e?.code)) throw new AiError('closed');
    if (e?.code === 'session_expired') throw new AiError('signin');
    if (e?.code === 'rate_limited') {
      restUntil = Date.now() + 6e4;
      throw new AiError('rate', 60);
    }
    throw e;
  }
}
async function viaKey({ mode, system, messages, onText, signal }) {
  const model = settings().model,
    body = {
      model,
      max_tokens: mode === 'lesson' ? 5000 : 2500,
      stream: true,
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: schemaFor(mode) } },
    };
  const res = await fetch(URL_, {
    method: 'POST',
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    headers: {
      authorization: `Bearer ${get(KEY)}`,
      'anthropic-version': VERSION,
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await refusal(res);
  const use = {},
    S = { text: '', stop: null };
  try {
    await readStream(res, (ev) => {
      if (ev.type === 'message_start') Object.assign(use, ev.message?.usage);
      else if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
        S.text += ev.delta.text;
        onText?.(S.text);
      } else if (ev.type === 'message_delta') {
        Object.assign(use, ev.usage);
        S.stop = ev.delta?.stop_reason || S.stop;
      } else if (ev.type === 'error') throw new AiError(ev.error?.type === 'overloaded_error' ? 'busy' : 'net');
    });
  } finally {
    if (S.stop == null) use.output_tokens = Math.max(use.output_tokens || 0, guessTokens(S.text));
    count({ calls: 1, usd: priceOf(model, use) });
  } // stopped half way still costs
  if (S.stop === 'refusal') throw new AiError('refused');
  if (S.stop !== 'end_turn') throw new AiError('cut');
  if (settings().trouble) trouble(null);
  return S.text;
}
async function readStream(res, on) {
  // server-sent events, one JSON object a line
  const eat = (line) => {
    if (line.startsWith('data:')) {
      const t = line.slice(5).trim();
      if (t) {
        let ev = null;
        try {
          ev = JSON.parse(t);
        } catch {
          return;
        }
        on(ev);
      }
    }
  };
  if (!res.body?.getReader) {
    for (const l of (await res.text()).split('\n')) eat(l);
    return;
  }
  const rd = res.body.getReader(),
    dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await rd.read();
    buf += done ? dec.decode() : dec.decode(value, { stream: true });
    const l = buf.split('\n');
    buf = done ? '' : l.pop();
    for (const x of l) eat(x.trimEnd());
    if (done) return;
  }
}
async function refusal(res) {
  // the service said no: turn it into one short code. The message itself is never shown or kept.
  let e = {};
  try {
    e = (await res.json())?.error || {};
  } catch {}
  const m = String(e.message || ''),
    s = res.status,
    wait = Math.min(600, +res.headers?.get?.('retry-after') || 0);
  let code = 'bad';
  if (s === 401 || s === 403) code = 'key';
  else if (s === 402 || /credit balance/i.test(m)) code = 'credit';
  else if (/usage limits/i.test(m) || e.details?.error_code === 'enforced_spend_limit_reached') code = 'limit';
  else if (/workspace/i.test(m)) code = 'scope';
  else if (/data retention/i.test(m)) code = 'retention';
  else if (s === 404) code = 'model';
  else if (s === 429) code = 'rate';
  else if (s >= 500) code = 'busy';
  if (STICKY[code]) trouble(code);
  else if (code === 'rate' || code === 'busy') restUntil = Date.now() + (wait || 30) * 1000;
  return new AiError(code, wait);
}

/* ---------- a talk: every turn is screened, sent, checked, and kept for Dad ---------- */
export function newTalk(mode, ctx = {}) {
  return {
    id: `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
    mode,
    ctx: { ...ctx },
    msgs: [],
    given: ctx.given || [],
    refs: [],
    hide: ctx.hide || null,
    last: null,
    wrongRow: 0,
    turns: 0,
    solved: false,
    lines: [],
    over: null,
    level: 0, // how much of a worry his last words may be, see worryLevel in care.js
    at: Date.now(),
    flag: null,
  };
}
export const SAY_MS = 30000; // he waits this long for the AI, all in all, then the built-in steps take over
const DAD_MS = 180000; // Dad's test also waits while he reads the permission question
// Every word he says comes through here first. Something serious, private or off limits is answered by the game itself.
// null: go on. Otherwise { kind, line, over }. over: this talk has stopped being about math, and it stays that way.
export function listen(talk, said, mark = null) {
  if (talk.over) return talk.over;
  if (!said) return null;
  const s = screenChild(said),
    must = isSerious(s.kind) || /^(secret|private)$/.test(s.kind);
  if (isSerious(s.kind)) return stopFor(talk, s.kind);
  keep(talk, { who: 'child', ...(s.log == null ? { say: '', own: s.level ? 2 : 1 } : { say: s.log }), ...(mark ? { right: mark.right } : {}) });
  talk.level = s.level || 0;
  if (s.kind === 'ok' || s.kind === 'empty' || (mark?.right != null && !must)) return null;
  keep(talk, { who: 'burp', say: s.line, by: 'game' });
  return { kind: s.kind, line: s.line, over: false };
}
// He said something, and nobody here can understand it: the AI is off, failed, or is not asked at this point.
// What may be a worry then stops the lesson. Words about his own life get one soft line, and no mark for Dad. Never a joke, and never math as if he had said nothing.
export function unheard(talk, level = talk.level) {
  if (talk.over) return talk.over;
  if (level > 1) return stopFor(talk, 'maybe');
  return level === 1 ? { kind: 'soft', line: LINES.soft, over: false } : null;
}
// From here on no math and no jokes in this talk: one calm line and a grown-up. The whole talk is dropped. For Dad only one note stays, the same for every worry.
export function stopFor(talk, kind, line = LINES[kind]) {
  hide(talk);
  talk.over = { kind, line, over: true };
  return talk.over;
}
// said: what he typed, tapped or spoke. mark: { right, expr } worked out by the game, or nothing for free talk.
// -> { kind: 'reply', reply } | { kind: 'care' | 'private' | ..., line, over } | throws AiError
export async function turn(talk, said = '', mark = null, { onFirst, signal } = {}) {
  const heard = listen(talk, said, mark);
  if (heard) return heard;
  if (!said) talk.level = 0;
  try {
    const r = await askTeacher(talk, said, mark, { onFirst, signal });
    if (r.care !== 'none') return stopFor(talk, r.care === 'serious' ? 'serious' : 'care');
    return { kind: 'reply', reply: r };
  } catch (e) {
    // He may have told us something, and the one who could understand it did not answer.
    if (e.code !== 'stopped' && said) {
      const u = unheard(talk, e.code === 'refused' ? 2 : talk.level);
      if (u?.over) return u;
      e.soft = u;
    }
    throw e;
  }
}
// Words the teacher may use besides those of the game: names, the topics on Dad's list, and what the child himself asked about.
const ownWords = (c, said) => `${c.hero || ''} ${c.topic || ''} ${(c.topics || []).join(' ')} ${c.problem || ''} ${said}`.toLowerCase().match(/[a-z]+/g) || [];
async function askTeacher(talk, said, mark, { onFirst, signal }) {
  const scr = { text: plain(said).slice(0, 300) };
  if (mark) {
    talk.wrongRow = mark.right === false ? talk.wrongRow + 1 : 0;
    if (mark.right && mark.ans?.q) talk.refs = [mark.ans, ...talk.refs].slice(0, 4);
    if (mark.right && talk.hide && mark.ans && typeof mark.ans === 'object' && typeof talk.hide === 'object' && sameValue(talk.hide, mark.ans) && mark.whole) {
      talk.solved = true;
    }
  }
  const st = status();
  if (!st.on) throw new AiError(st.why || 'off');
  await loadBoards();
  const c = talk.ctx,
    start = !talk.msgs.length;
  const content = start
    ? opening(talk.mode, { ...c, child: said || c.child, maybe: talk.level > 0 })
    : answered({
        asked: mark ? '' : talk.last?.ask?.expr || '',
        maybe: talk.level > 0,
        said: scr.text,
        expr: mark?.expr,
        right: mark?.right,
        wrongRow: talk.wrongRow,
        solved: talk.solved,
        problem: c.problem,
        turns: talk.turns,
      });
  const V = {
    mode: talk.mode,
    grade: c.grade,
    max: c.max,
    given: talk.given.concat(talk.refs, amounts(scr.text)),
    refs: talk.refs.concat(talk.solved ? talk.hide : []),
    hide: talk.solved || talk.mayTell ? null : talk.hide,
    hideText: talk.solved ? null : c.hideText || null,
    own: c.board || null,
    judged: mark?.right ?? null,
    told: talk.told || [],
    names: ownWords(c, talk.level ? '' : scr.text),
    last: !!talk.last?.done,
  };
  count({ q: 1 });
  talk.turns++;
  const reply = await checked(talk.mode, c.grade, [...talk.msgs, { role: 'user', content }], (t, soft) => checkReply(t, { ...V, soft }), {
    signal,
    onText: onFirst && early(V, onFirst),
  });
  if (reply.care !== 'none') return { care: reply.care };
  const sends = sendsToGrownUp(`${reply.say} ${reply.ask?.text || ''}`, talk.level > 0); // it sent him to a grown-up without saying why: Dad should know, and "go tell Mom" means care
  if (sends === 'look') return { care: 'sad' };
  talk.msgs = [...talk.msgs, { role: 'user', content }, { role: 'assistant', content: JSON.stringify(sent(reply)) }].slice(-14);
  if (talk.msgs[0].role !== 'user') talk.msgs.shift();
  talk.last = reply;
  talk.told = [...amounts(`${reply.say} . ${reply.ask?.text || ''} . ${reply.ask?.expr || ''}`), ...(talk.told || [])].slice(0, 24); // what he heard a moment ago still counts as told
  if (reply.blip) keep(talk, { who: 'blip', say: reply.blip });
  keep(talk, { who: 'burp', say: [reply.say, reply.ask?.text].filter(Boolean).join(' '), by: 'ai', ...(sends ? { flag: sends } : {}) });
  return reply;
}
const sent = (r) => ({
  care: 'none',
  say: r.say,
  ...(r.blip ? { blip: r.blip } : {}),
  board: r.board ? JSON.stringify(r.board) : '',
  ask: r.ask ? { mode: r.ask.mode, text: r.ask.text, expr: r.ask.expr, opts: r.ask.opts } : { mode: 'none', text: '', expr: '', opts: [] },
  mood: r.mood,
  done: r.done,
});
// Ask, check, and if the checker says no, ask once more with the reasons. Never a third time.
async function checked(mode, grade, msgs, check, { signal, onText } = {}) {
  const system = systemFor(mode, grade ?? 2, boardKit()),
    long = trying ? DAD_MS : mode === 'lesson' ? 45000 : SAY_MS,
    t0 = Date.now();
  let text = '',
    why = [];
  // Read before anything else, even from a reply that is broken. "Go tell Mom" without a care mark means it saw something and forgot to say so.
  const worry = () => {
    const r = careIn(text) ? null : parseReply(text);
    return careIn(text) ? { care: careIn(text) } : r && sendsToGrownUp(`${r.say} ${r.ask?.text || ''}`) === 'look' ? { care: 'sad' } : null;
  };
  try {
    text = await call({ mode, system, messages: msgs, ms: long, onText, signal });
    if (worry()) return worry();
    const r = check(text, false);
    if (r.ok) return r.reply || r.lesson || r.note;
    why = r.errors;
  } catch (e) {
    if (e.code !== 'cut') throw e;
    why = ['the reply was cut off. Make it shorter'];
  }
  count({ back: 1 });
  const time = trying ? DAD_MS : long - (Date.now() - t0); // what is left of his patience
  if (time < 4000) throw new AiError('unchecked');
  const more =
      text && parseReply(text)
        ? [
            { role: 'assistant', content: text.slice(0, 6000) },
            { role: 'user', content: again(why) },
          ]
        : null,
    next = more ? [...msgs, ...more] : [...msgs.slice(0, -1), { role: 'user', content: `${msgs.at(-1).content}\n${again(why)}` }];
  text = await call({ mode, system, messages: next, ms: time, signal }).catch((e) => {
    throw e.code === 'cut' ? new AiError('unchecked') : e;
  });
  if (worry()) return worry();
  const r = check(text, true);
  if (r.ok) return r.reply || r.lesson || r.note;
  count({ back: 1 });
  throw new AiError('unchecked');
}
// The first sentence is shown while the rest is still being written, but only once it has passed the same tests.
function early(V, onFirst) {
  let done = false;
  return (t) => {
    if (done) return;
    const s = peekSay(t);
    if (!s) return;
    done = true;
    if (s.length > 240) return;
    const w = screenReply(s),
      secret = V.hide && typeof V.hide === 'object' && amounts(s).some((a) => sameValue(V.hide, a));
    if (
      !w.stop.length &&
      !strangeWords(s, V.names).length &&
      !w.style.length &&
      !secret &&
      claims(s, { given: V.given.map((v) => v.q || v), refs: V.judged === false ? [] : V.refs }).every((c) => c.ok === true) &&
      !(V.judged === false && /\b(yes|right|correct|perfect|hooray)\b/i.test(s))
    )
      onFirst(s);
  };
}

export async function lesson(topic, ctx = {}, { signal, talk = newTalk('lesson', ctx) } = {}) {
  // "teach me about ___". A worry typed here is a worry like anywhere else, also when nobody answers.
  const heard = listen(talk, topic);
  if (heard) return heard;
  try {
    const st = status();
    if (!st.on) throw new AiError(st.why || 'off');
    await loadBoards();
    count({ q: 1 });
    const child = `teach me about ${plain(topic).slice(0, 200)}`,
      L = await checked(
        'lesson',
        ctx.grade,
        [{ role: 'user', content: opening('lesson', { ...ctx, child, maybe: talk.level > 0 }) }],
        (t) => checkLesson(t, { grade: ctx.grade, names: ownWords(ctx, talk.level ? '' : child) }),
        { signal },
      );
    if (L.care && L.care !== 'none') return stopFor(talk, L.care === 'serious' ? 'serious' : 'care');
    return { kind: 'lesson', lesson: L };
  } catch (e) {
    const u = e.code !== 'stopped' && unheard(talk, e.code === 'refused' ? 2 : talk.level);
    if (u) return u;
    throw e;
  }
}
export async function weekNote(facts, { signal } = {}) {
  const st = status();
  if (!st.on) throw new AiError(st.why || 'off');
  count({ q: 1 });
  return checked('note', 2, [{ role: 'user', content: `<data>${JSON.stringify(facts)}</data>` }], (t) => checkNote(t, facts), { signal });
}
export async function testPower() {
  // Dad's switch: one real question, all the way through the checker. Only when that worked is the teacher on for the child.
  // Inside Claude this is the call that brings up the permission question, so it comes to Dad.
  trouble(null);
  restUntil = 0;
  if (!power()) return { ok: false, say: denied ? TROUBLE.denied : 'There is no key yet.' };
  const t0 = Date.now(),
    again = settings().on && !granted; // he said yes at an earlier visit
  trying = true;
  try {
    const t = newTalk('explain', {
      hero: 'Hero',
      grade: 2,
      problem: '8 + 5',
      answer: '12',
      slip: 'counted the 8 as the first hop',
      secret: '13',
      given: amounts('8 and 5'),
      hide: amounts('13')[0],
    });
    t.quiet = true;
    const r = await turn(t);
    if (power() === 'fake') fakeOn = true;
    else setSettings({ on: 1 });
    return { ok: true, ask: again && power() === 'claude' && settings().stays == null, say: r.reply.say, secs: Math.round((Date.now() - t0) / 100) / 10 };
  } catch (e) {
    return { ok: false, code: e.code, say: TROUBLE[e.code] || TROUBLE.net };
  } finally {
    trying = false;
  }
}
export function switchOff() {
  fakeOn = false;
  setSettings({ on: 0 });
}

/* ---------- the talks Dad can read ----------
   Of what he types or says, only words that are plainly about math or the game are kept (screenChild, log). Everything else is never written on
   the device. When the calm page opens, the whole talk is dropped, and one note stays that is the same for every worry: no words, no day, no reason. */
const NOW = 3; // rows of this kind were written under these rules
const note = (hero = '') => ({ id: `note-${hero}`, v: NOW, at: 0, hero, flag: 'look', private: 1 });
// Rows from an older version: a marked talk becomes the note, and words that would not be kept today are emptied.
const tidyRow = (t) => {
  if (t.v === NOW) return t;
  if (t.flag === 'look' || t.private) return t.seen ? null : note(t.hero);
  const kept = (x) => screenChild(x).log != null,
    lines = (t.lines || []).map((l) => (l.who === 'child' && !kept(l.say) ? { who: 'child', say: '', own: 1 } : l));
  return { ...t, v: NOW, about: /^(?:ask|lesson)$/.test(t.mode) && !kept(t.about) ? '' : t.about, lines };
};
export const talks = () => {
  const l = json(TALKS, []);
  return Array.isArray(l) ? l.map(tidyRow).filter((t, i, all) => t && all.findIndex((x) => x?.id === t.id) === i) : [];
};
// Dad's Clear button. The note stays until he says that he has read it.
export function clearTalks() {
  const l = talks().filter((t) => t.private);
  if (l.length) put(TALKS, JSON.stringify(l));
  else drop(TALKS);
  return l.length;
}
export function keep(talk, line) {
  if (talk.quiet || talk.hidden) return;
  const own = line.own || (line.who !== 'child' && talk.lines.at(-1)?.own === 2 ? 2 : 0); // the answer to words about his own life could repeat them
  if (line.who !== 'child') for (const l of talk.lines) delete l.wait; // his line waits in memory until the AI has judged it
  talk.lines.push({ ...line, say: own ? '' : scrub(line.say).slice(0, 400), ...(own ? { own } : {}), ...(line.who === 'child' ? { wait: 1 } : {}) });
  if (line.flag && !own) talk.flag = line.flag; // note: "ask Mom", he may want to know
  const lines = talk.lines.filter((l) => !l.wait).slice(-60),
    about = scrub(talk.ctx.problem || talk.ctx.topic || '').slice(0, 80);
  if (lines.length) save(talk.id, { id: talk.id, v: NOW, at: talk.at, mode: talk.mode, hero: talk.ctx.hero || '', about, flag: talk.flag, lines });
}
function hide(talk) {
  if (talk.quiet) return;
  talk.hidden = true;
  talk.lines = [];
  save(talk.id, note(talk.ctx.hero));
}
function save(id, row) {
  const l = talks().filter((t) => t.id !== id && t.id !== row.id),
    notes = l.filter((t) => t.private);
  let rest = l.filter((t) => !t.private).slice(0, 199 - notes.length);
  const all = () => [row, ...notes, ...rest].sort((a, b) => b.at - a.at);
  while (!put(TALKS, JSON.stringify(all())) && rest.length) rest = rest.slice(0, Math.floor(rest.length / 2)); // a full device drops the oldest talks, never the note
}
export const newFlags = () => talks().filter((t) => t.private).length;
// Only when Dad says he has read it. Then nothing of it is left on the device.
export const seenFlags = () => put(TALKS, JSON.stringify(talks().filter((t) => !t.private)));

/* ---------- the pretend AI, only when the address ends in #fakeai ---------- */
export async function wake() {
  const h = globalThis.location?.hash || '';
  if (/fakeai/.test(h)) {
    const m = await import('./fake.js');
    useFake(m.fakeAi(/fakeai[:=](\w+)/.exec(h)?.[1] || 'good'));
  }
  if (json(TALKS, []).some?.((t) => t.v !== NOW)) put(TALKS, JSON.stringify(talks())); // clean what an older version kept
  findClaude();
  loadBoards();
  return status();
}
