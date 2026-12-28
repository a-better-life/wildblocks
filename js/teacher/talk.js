// talk.js: talking with Professor Burpington. One component: mountTalk() sits inside a lesson, openTalk() covers the screen.
//   openTalk({ mode: 'explain', ctx: fromProblem(problem, 12, { hero, grade }), onClose })
//   mode: explain | ask | blip | story | lesson.   onClose({ solved, gotIt, turns, asked })
// The AI and the built-in teacher hand over the same kind of turn, so this file never knows which one he is talking to.
import { esc, I } from '../ui.js';
import { sfx, calmSound } from '../audio.js';
import { warmUp } from './warm.js';
import { cur, getBrain } from '../save.js';
import { newTalk, turn, listen, unheard, lesson, aiOn, settings, wake, keep, status, newFlags } from './ai.js';
import { HELPLINES } from './safety.js';
import { boardKit, loadBoards, builtRight, checkLesson, toSchool } from './verify.js';
import { amounts, evaluate, isRight, sameValue, show, solve } from './reader.js';
import { localTalk, localLesson, THINKING, FACTS, LISTENING, FRIENDLY } from './builtin.js';
import { professor, blip } from './face.js';
import { speak, quiet, hear, canHear, findTools } from './voice.js';

const $in = (r, s) => r.querySelector(s),
  pick = (l) => l[Math.floor(Math.random() * l.length)];
const el = (cls, html = '', tag = 'div') => {
  const e = document.createElement(tag);
  e.className = cls;
  e.innerHTML = html;
  return e;
};
const MIC = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.500" y="2" width="7" height="12" rx="3.500" fill="currentColor"/>
    <path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" stroke="currentColor" stroke-width="2.400" fill="none" stroke-linecap="round"/></svg>`;
const ABC = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.500" y="5" width="21" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2.200"/>
    <path d="M5 9h1M9 9h1M13 9h1M17 9h1M5 12h1M9 12h1M13 12h1M17 12h1M8 15.500h8" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>`;
const NEEDS_AI = { ask: 1, blip: 1, lesson: 1 }; // free words need somebody who understands them. Without AI there is no typing and no microphone anywhere
const TITLES = { explain: 'Help with this one', ask: 'Ask me anything', blip: 'Teach Blip', story: 'Story time', lesson: 'A special lesson' };
const IDEAS = ['Why is 0 an even number?', 'What is 6 times 7?', 'How do whales sleep?', 'Why do we have 60 minutes?'];

/* ---------- what a talk needs to know, from a school or island problem ---------- */
const text = (v) => (v == null || typeof v === 'object' ? '' : String(v));
const told = (v) => text(v) || (v ? JSON.stringify(v).slice(0, 120) : ''); // an answer he built on the board, like {"t":3,"o":8}
export function fromProblem(p, given, extra = {}) {
  // p: a Problem from gen.js, or { ask: '8 + 5', ans: 13 }
  const ask = text(p.ask || p.say).replace(/\s*=\s*\??\s*$/, ''),
    slip = (p.slips || []).find((s) => told(s.v) === told(given)),
    right = (p.opts || []).find((o) => o.v === p.ans)?.t || text(p.ans),
    built = p.ans && typeof p.ans === 'object' ? Object.values(p.ans).filter((v) => typeof v === 'number') : [], // "put in 6 blocks" hides nothing, "tap every cat" does
    number = evaluate(right) || (built.length === 1 ? evaluate(String(built[0])) : null);
  return {
    problem: ask,
    question: text(p.say || p.ask),
    answer: told(given),
    secret: right || told(p.ans),
    hide: number,
    hideText: !number && right.length > 2 && !`${p.ask} ${p.say}`.toLowerCase().includes(right.toLowerCase()) ? right : '',
    given: amounts(`${ask} . ${text(p.say)}`),
    board: p.b || null,
    slip: slip ? `${slip.why}. ${slip.say || ''}` : '',
    p,
    raw: given,
    ...extra,
  };
}

// While school is open, the talk happens in the classroom: on the wooden board, with the 3D Professor listening.
// school.js puts { host, teacher } here. Empty: the talk gets its own screen and the drawn Professor.
export const classroom = { now: null };
// What grade to talk to him in. School knows it. Before school has started, the game's own level does. Never "kindergarten" just because nobody asked.
export function gradeNow() {
  const g = cur()?.school?.g;
  if (g >= 0) return Math.min(5, g);
  let label = '';
  try {
    const b = getBrain();
    if (b.log.length >= 20) label = String(b.gradeLabel()); // before that nobody knows yet
  } catch {}
  return /\d/.test(label) ? Math.min(5, +/\d/.exec(label)[0]) : /kinder|\bK\b/i.test(label) ? 0 : 2;
}
export function openTalk(o = {}) {
  if (o.ctx && !(cur()?.school?.g >= 0)) o = { ...o, ctx: { ...o.ctx, grade: gradeNow() } };
  warmUp();
  const inClass = !o.host && classroom.now?.();
  if (inClass) o = { ...o, ...inClass };
  const host = el(o.host ? 'tk-full tk-in' : 'tk-full');
  (o.host || document.body).append(host);
  document.body.classList.add('tk-on');
  const t = mountTalk(host, {
    ...o,
    onClose: (r) => {
      host.remove();
      o.teacher?.done?.();
      document.body.classList.remove('tk-on');
      if (!r.swap) o.onClose?.(r);
    },
  });
  return t;
}

export function mountTalk(host, o = {}) {
  const mode = o.mode || 'explain',
    ctx = { hero: 'Hero', grade: 2, topics: settings().topics, ...(o.ctx || {}) },
    talk = newTalk(mode, ctx);
  const root = el(`tk tkm-${mode}${o.teacher ? ' tk-3d' : ''}`, page(mode)),
    q = (s) => $in(root, s);
  host.append(root);
  let local = null,
    now = null,
    board = null,
    busy = false,
    gone = false,
    typed = '',
    stopEar = null,
    abort = null,
    said = 0,
    waiting = [],
    plan = null,
    step = -1,
    misses = 0,
    tools = {},
    calm = null,
    calmAt = 0;
  if (aiOn()) findTools(); // the microphone is only looked for when somebody can understand him

  /* ---------- the teacher ---------- */
  const face = (m, who = '.tk-prof') => {
    const f = q(who);
    if (f) f.dataset.mood = m;
    o.teacher?.mood?.(m, who === '.tk-blip' ? 'blip' : 'prof');
  };
  const chat = (on, who = '.tk-prof') => {
    q(who)?.classList.toggle('chat', on);
    o.teacher?.talk?.(on, who === '.tk-blip' ? 'blip' : 'prof');
  };
  const words = (t) =>
    String(t)
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => `<span>${esc(w)}</span>`)
      .join(' ');
  async function read(target, t, who = 'burp') {
    // say it, and light up each word as it goes by
    if (!t || gone) return;
    const box = q(target),
      wrap = box.closest('.tk-bubble,.tk-q') || box;
    box.innerHTML = words(t);
    wrap.classList.add('on');
    const s = box.children,
      f = who === 'blip' ? '.tk-blip' : '.tk-prof';
    chat(true, f);
    await speak(t, {
      who,
      onWord: (i) => {
        for (let k = 0; k < s.length; k++) s[k].className = k === i ? 'hot' : k < i || i < 0 ? 'past' : '';
        if (i > 0) s[i]?.scrollIntoView?.({ block: 'nearest' });
      },
    });
    chat(false, f);
  }
  function think(on) {
    // never a dead spinner: a funny face, a line from him, and another one if it takes long
    for (const t of waiting) clearTimeout(t);
    waiting = [];
    root.classList.toggle('wait', on);
    if (!on) return;
    face('think');
    const l = pick(THINKING);
    q('.tk-say').innerHTML = words(l);
    q('.tk-bubble').classList.add('on');
    // his own answer is never one of the facts
    const told = talk.hide && typeof talk.hide === 'object' ? new RegExp(`\\b${show(talk.hide)}\\b`) : null,
      facts = FACTS.filter((f) => !told?.test(f)).sort(() => Math.random() - 0.5),
      lines = [l, facts[0], pick(THINKING), facts[1]];
    waiting = [2200, 8500, 15500, 22000].map((ms, i) =>
      setTimeout(() => {
        if (!busy) return;
        if (i) sfx('wob');
        face(i % 2 ? 'silly' : 'think');
        read('.tk-say', lines[i]);
      }, ms),
    );
  }
  function thinkQuietly() {
    // what he said may matter: no silly lines and no facts until the answer is there
    for (const t of waiting) clearTimeout(t);
    waiting = [];
    face('kind');
    read('.tk-say', LISTENING);
  }

  /* ---------- the board ---------- */
  function draw(spec, hands = !!spec?.hands, clear = false) {
    const kit = boardKit(),
      b = q('.tk-board');
    if (!spec && clear && board) {
      board.destroy?.(); // our own turns say exactly what is on the board. From the AI, "" means: leave it
      board = null;
      b.innerHTML = '';
    }
    if (!spec || !kit?.board) {
      if (!board) root.classList.add('nopic');
      return;
    }
    root.classList.remove('nopic');
    try {
      if (board) board.set(spec);
      else board = kit.board(b, spec);
      board.lock?.(!hands);
    } catch {
      root.classList.add('nopic');
    }
  }

  /* ---------- one turn ---------- */
  async function go(words_ = '', mark = null) {
    if (busy || gone) return;
    busy = true;
    quiet();
    ears(false);
    lock(true);
    const my = ++said;
    let early = '';
    think(true);
    try {
      const first = (s) => {
        if (my !== said || gone) return;
        early = s;
        think(false);
        face('happy');
        early = { t: s, p: read('.tk-say', s) };
      };
      const job = local || !aiOn() ? home(words_, mark) : ask(words_, mark, first);
      if (job.then && talk.level && !talk.over) thinkQuietly();
      const r = await job;
      if (gone || my !== said) return;
      if (!early) think(false);
      busy = false;
      if (r.kind !== 'reply') return aside(r);
      await tell(r.reply, early);
    } catch (e) {
      if (gone || e?.code === 'stopped') return;
      busy = false;
      think(false);
      if (e?.soft) await read('.tk-say', e.soft.line);
      if (gone) return;
      const h = home(words_, mark, true);
      if (h.kind !== 'reply') return aside(h);
      await tell(h.reply);
    }
  }
  async function ask(words_, mark, onFirst) {
    abort = new AbortController();
    return turn(talk, words_, mark, { onFirst, signal: abort.signal });
  }
  function home(words_, mark, fell = false) {
    // the built-in teacher takes over, and keeps the rest of this talk
    const heard = fell ? talk.over : listen(talk, words_, mark) || (words_ && !mark ? unheard(talk) : null);
    if (heard) return heard;
    const first = !local;
    if (first) {
      const why = status().why;
      local = localTalk(mode, ctx, { ...tools, boards: boardKit() });
      const r = { ...local.next('', null) };
      if ((fell || why === 'cap') && !r.done) r.say = `${why === 'cap' ? FRIENDLY.cap : FRIENDLY.rest} ${r.say}`;
      note(r);
      return { kind: 'reply', reply: r };
    }
    const r = local.next(words_, mark);
    note(r);
    return { kind: 'reply', reply: r };
  }
  const note = (r) => keep(talk, { who: 'burp', say: [r.say, r.ask?.text].filter(Boolean).join(' '), by: 'built in' });
  async function tell(r, early) {
    // show it, say it, then hand him the question
    now = r;
    misses = 0;
    const my = said;
    draw(r.board, r.ask?.mode === 'build', !!r.part);
    heading(r);
    face(r.mood || 'happy');
    root.classList.toggle('duo', !!r.blip);
    root.classList.remove('blipsays');
    q('.tk-bub2').classList.remove('on');
    answers(r.ask, r.done, r.last);
    lock(false);
    if (early?.t && r.say.startsWith(early.t)) {
      await early.p;
      const rest = r.say.slice(early.t.length).trim();
      if (my !== said || gone) return;
      if (rest) await read('.tk-say', rest);
      if (my === said && !gone) {
        q('.tk-say').innerHTML = words(r.say);
      }
    } else await read('.tk-say', early ? `Let me say that better. ${r.say}` : r.say);
    if (my !== said || gone) return;
    if (r.mood === 'burp') burp();
    if (r.blip) {
      root.classList.add('blipsays');
      await read('.tk-say2', r.blip, 'blip');
      if (my !== said || gone) return;
    }
    if (r.ask?.text) await read('.tk-ask', r.ask.text);
  }
  // "One like yours: 9 + 4 = ?" over the example, so he always knows whose problem he is looking at
  function heading(r) {
    root.dataset.part = r.part || '';
    const h = q('.tk-head');
    h.classList.toggle('long', (r.head || '').length > 34);
    h.textContent = r.part === 'like' ? `One like yours${r.head ? `: ${r.head}` : ''}` : ''; // his own problem already has its strip at the top
  }
  async function aside(r) {
    // the game answers this one itself, then goes back to where they were
    if (r.over) return stop(r);
    face('kind');
    lock(false);
    if (now?.ask) answers(now.ask, now.done);
    else if (mode === 'ask' || mode === 'lesson') start();
    await read('.tk-say', r.line);
  }
  // He told us something that matters more than math. No jokes, no sounds, no more questions: one line, and a way to a grown-up.
  async function stop(r) {
    if (calm) return;
    calm = r;
    calmAt = performance.now();
    now = { say: r.line, ask: null, done: true };
    said++; // nothing that was still on its way may arrive now
    abort?.abort();
    think(false);
    ears(false);
    calmSound(true); // a burp, a cheer or the music that is still sounding stops in the middle
    q('.tk-pop').classList.remove('on');
    q('.tk-pop').innerHTML = '';
    o.teacher?.still?.(); // the burp cloud in the classroom too
    face('kind');
    q('.tk-name').textContent = 'Professor Burpington';
    root.classList.add('calm', 'nopic');
    root.classList.remove('duo', 'blipsays', 'open');
    lock(false);
    q('.tk-q').classList.remove('on');
    q('.tk-ans').innerHTML = `<div class="tk-calm"><button class="btn huge" data-do="grown" data-quiet="1">Get a grown-up</button>
      <button class="btn plain sm" data-do="close" data-quiet="1">Close</button></div>`;
    root.dataset.ans = 'calm';
    await read('.tk-say', r.line);
  }
  const burp = () => {
    if (calm) return;
    face('burp');
    sfx('burp', 1.3);
    setTimeout(() => {
      if (!gone && !busy && !calm) face('happy');
    }, 1300);
  };
  const again = async () => {
    if (busy || !now) return;
    quiet();
    const my = ++said,
      r = now;
    root.classList.remove('blipsays');
    await read('.tk-say', r.say);
    if (my === said && r.blip) root.classList.add('blipsays');
    if (my === said && r.blip) await read('.tk-say2', r.blip, 'blip');
    if (my === said && r.ask?.text) await read('.tk-ask', r.ask.text);
  };

  /* ---------- his answer ---------- */
  function answer(t, by) {
    // a number, a choice, a picture he built, or his own words
    if (busy || (!now?.ask && !plan)) return;
    if (calm) return;
    const a = now.ask,
      ans = a?.ans;
    let right = null;
    const made = by === 'build' ? board?.read() : null;
    if (by === 'build') right = a.test ? a.test(made) : builtRight(board?.spec?.k, made, ans);
    else if (by === 'pick' && a.right) right = t === a.right;
    else if (ans && (by === 'key' || by === 'talk')) right = isRight(ans, t);
    if (by === 'build' && right == null) return;
    const mark = right == null ? null : { right, expr: a.expr, ans, whole: wholeOf(a), ...(a.tip && right === false ? { tip: a.tip(made) } : {}) };
    if (right) {
      sfx('yes', 2);
      face('wow');
      cheer();
    } else if (right === false) sfx('wob');
    typed = '';
    if (plan) return inLesson(t, right);
    go(t, mark);
  }
  const wholeOf = (a) =>
    !!(
      talk.hide &&
      a.ans &&
      typeof a.ans === 'object' &&
      sameValue(talk.hide, a.ans) &&
      (talk.turns > 2 || (talk.given || []).every((g) => amounts(a.expr).some((v) => sameValue(v, g))))
    );
  function cheer() {
    const c = q('.tk-pop');
    c.innerHTML = Array.from(
      { length: 14 },
      (_, i) => `<i style="--a:${i * 25.7}deg;--c:${['#ffc628', '#ff4b5f', '#2f9bff', '#2cc36b', '#8a5cff'][i % 5]}"></i>`,
    ).join('');
    c.classList.remove('on');
    void c.offsetWidth;
    c.classList.add('on');
  }

  /* ---------- the bottom part: big answers, number keys, microphone, typing ---------- */
  function answers(a, done, doneText) {
    const z = q('.tk-ans'),
      kind = done ? 'done' : a?.mode || 'talk';
    typed = '';
    root.dataset.ans = kind;
    q('.tk-ask').innerHTML = a?.text ? words(a.text) : '';
    q('.tk-q').classList.toggle('on', !!a?.text);
    z.innerHTML = '';
    if (kind === 'done') {
      const more = !doneText && mode !== 'explain' && mode !== 'lesson' && !local && aiOn();
      const moreText = { story: 'Another story', blip: 'Teach him more' }[mode] || 'Ask another one';
      const endText = doneText || (mode === 'explain' ? 'My turn!' : 'All done');
      z.innerHTML = `<div class="tk-row">${more ? `<button class="btn blue" data-do="more">${moreText}</button>` : ''}
        <button class="btn" data-do="close">${I.check} ${esc(endText)}</button></div>`;
      return;
    }
    if (kind === 'next') {
      z.innerHTML = `<div class="tk-row"><button class="btn huge" data-do="next">Next ${I.right}</button></div>`;
      return;
    }
    if (kind === 'num') keys(z, a.ans);
    else if (kind === 'pick')
      z.innerHTML = `<div class="tk-opts">${a.opts.map((t, i) => `<button class="tk-opt${a.optb ? ' pic' : ''}" data-opt="${i}" aria-label="${esc(t)}"><span>${esc(t)}</span></button>`).join('')}</div>`;
    else if (kind === 'build') z.innerHTML = `<div class="tk-row"><button class="btn huge" data-do="built">${I.check} Done</button></div>`;
    if (kind === 'pick' && a.optb) z.querySelectorAll('.tk-opt').forEach((b, i) => b.insertAdjacentHTML('afterbegin', boardKit()?.still?.(a.optb[i]) || ''));
    if (!local && aiOn()) speakRow(z, kind === 'talk');
    else if (kind === 'talk') z.innerHTML = `<div class="tk-row"><button class="btn" data-do="close">${I.check} Okay</button></div>`; // nobody here can follow free words
  }
  function keys(z, ans) {
    const extra = ans?.clock ? ':' : ans?.u === 'money' && ans.q.n % 100 ? '.' : ans?.rem ? 'R' : ans?.dec ? '.' : ans && ans.q.d !== 1 ? '/' : '';
    const unit = ans?.u === 'money' && !ans.dollars ? 'cents' : ans?.u === 'time' ? 'minutes' : '';
    const key = (k) =>
      k === 'back' ? `<button data-key="back" data-quiet="1" aria-label="Rub out">${I.undo}</button>` : `<button data-key="${k}" data-quiet="1">${k}</button>`;
    const pad = [1, 2, 3, 4, 5, 'back', 6, 7, 8, 9, 0].map(key).join('') + (extra ? key(extra) : '');
    z.innerHTML = `<div class="tk-pad"><output class="tk-num" aria-live="polite"><b></b>${unit && `<small>${unit}</small>`}</output>
      <div class="tk-keys">${pad}</div><button class="tk-go" data-do="go" aria-label="Eat it">${I.check}</button></div>`;
  }
  function speakRow(z, wide) {
    // always there: talk or type, whatever the question is
    const mic = canHear() && settings().mic !== 0;
    const r = el(
      `tk-speak${wide ? ' wide' : ''}`,
      `${mic ? `<button class="tk-mic" data-quiet="1" aria-label="Hold to talk, or tap">${MIC}</button>` : ''}<form class="tk-form">
        <input class="tk-text" type="text" maxlength="200" autocomplete="off" autocapitalize="sentences" enterkeyhint="send"
          placeholder="${mic ? 'Say it or type it' : 'Type it here'}" aria-label="Type to Professor Burpington">
        <button class="tk-send" aria-label="Send">${I.right}</button></form>${wide ? '' : `<button class="tk-abc" aria-label="Type words">${ABC}</button>`}`,
    );
    if (wide && mode !== 'ask' && now)
      r.append(chips(mode === 'blip' ? ['I am not sure', 'Show me the picture again'] : ['Yes', 'I am not sure', 'Show me again']));
    z.append(r);
    listenUp(r);
    const post = (e) => {
      e.preventDefault();
      const i = $in(r, 'input'),
        t = i.value.trim();
      if (!t || busy) return;
      i.value = '';
      i.blur();
      send(t);
    };
    $in(r, 'form').onsubmit = post;
    $in(r, '.tk-send').onpointerdown = post; // on the first touch: closing the keyboard moves the button away before a click lands
    const i = $in(r, 'input');
    i.onfocus = () => {
      root.classList.add('typing');
      fit();
    };
    i.onblur = () =>
      setTimeout(() => {
        if (document.activeElement !== i) root.classList.remove('typing');
        fit();
      }, 200);
    const abc = $in(r, '.tk-abc');
    if (abc)
      abc.onclick = () => {
        r.classList.add('open');
        i.focus();
      };
  }
  const chips = (l) => {
    const c = el('tk-chips');
    for (const t of l) {
      const b = el('tk-chip', esc(t), 'button');
      b.onclick = () => send(t);
      c.append(b);
    }
    return c;
  };
  function send(t) {
    if (busy || calm) return;
    if (mode === 'ask' && !talk.msgs.length && !local) return go(t);
    if (mode === 'lesson' && !plan) return learn(t);
    answer(t, 'talk');
  }
  function listenUp(r) {
    // hold it while talking, or tap once to start and once to stop
    const b = $in(r, '.tk-mic');
    if (!b) return;
    let at = 0;
    b.onpointerdown = (e) => {
      e.preventDefault();
      if (busy) return;
      if (stopEar) return ears(false);
      at = performance.now();
      ears(true, r);
      try {
        b.setPointerCapture(e.pointerId);
      } catch {}
    };
    b.onpointerup = () => {
      if (stopEar && performance.now() - at > 450) ears(false);
    };
    b.onclick = (e) => {
      if (e.detail === 0) {
        if (stopEar) ears(false);
        else ears(true, r);
      }
    };
  }
  function ears(on, r) {
    if (!on) {
      const s = stopEar;
      stopEar = null;
      s?.();
      root.classList.remove('hears');
      return;
    }
    said++;
    root.classList.add('hears');
    r.classList.add('open');
    const i = $in(r, 'input');
    i.value = '';
    face('wow');
    stopEar = hear({
      onText: (t) => {
        i.value = t.slice(0, 200);
      },
      onEnd: (t, why) => {
        stopEar = null;
        root.classList.remove('hears');
        if (gone) return;
        face('happy');
        if (why === 'no') {
          $in(r, '.tk-mic')?.remove();
          i.placeholder = 'Type it here';
          return;
        }
        if (!t) {
          i.placeholder = 'I did not hear that. Try once more';
          return;
        }
        i.value = '';
        send(t);
      },
    });
  }
  const lock = (v) => {
    root.classList.toggle('lock', v);
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || (root.classList.contains('lock') && !b.dataset.any)) return;
    if (calm && e.timeStamp - calmAt < 600) return; // the end of the tap that sent his words must not close the calm page
    const d = b.dataset;
    if (d.key) press(d.key);
    else if (d.opt) answer(now.ask.opts[+d.opt], 'pick');
    else if (d.do === 'go') {
      if (typed) answer(typed, 'key');
      else sfx('wob');
    } else if (d.do === 'built') answer('I built it', 'build');
    else if (d.do === 'next') {
      if (plan) nextStep();
      else go('', null);
    } else if (d.do === 'again') again();
    else if (d.do === 'got') {
      sfx('yes', 3);
      close(true);
    } else if (d.do === 'close') close(false);
    else if (d.do === 'grown') grownUpPage(ctx.hero);
    else if (d.do === 'more') restart();
    else if (d.do === 'belly') {
      if (calm) return;
      sfx('burp', 0.8);
      face('burp');
      setTimeout(() => {
        if (!calm) face(busy ? 'think' : 'happy');
      }, 700);
    }
  });
  function press(k) {
    sfx('click');
    if (k === 'back') typed = typed.slice(0, -1);
    else if (typed.length < 8) typed += k === 'R' ? ' R ' : k;
    const n = q('.tk-num b');
    if (n) n.textContent = typed;
    q('.tk-go')?.classList.toggle('ready', !!typed);
  }
  const onKey = (e) => {
    if (gone || e.target.closest?.('input,textarea') || !q('.tk-pad') || root.classList.contains('lock')) return;
    if (/^[\d/:.]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('back');
    else if (e.key === 'Enter' && typed) answer(typed, 'key');
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  document.addEventListener('keydown', onKey, true);
  // The iPad keyboard covers half the screen: shrink to what is left.
  function fit() {
    const v = window.visualViewport;
    root.style.height = v && root.classList.contains('typing') && v.height < innerHeight - 60 ? `${v.height}px` : '';
    root.style.top = root.style.height ? `${v.offsetTop}px` : '';
  }
  window.visualViewport?.addEventListener('resize', fit);

  /* ---------- a special lesson: five steps, marked by the game ---------- */
  async function learn(t) {
    if (busy) return;
    busy = true;
    quiet();
    lock(true);
    root.classList.add('making');
    think(true);
    let r = null;
    try {
      if (aiOn()) {
        abort = new AbortController();
        const job = lesson(t, ctx, { signal: abort.signal, talk });
        if (talk.level) thinkQuietly();
        r = await job;
      } else r = listen(talk, t) || unheard(talk);
    } catch (e) {
      if (gone || e?.code === 'stopped') return;
    }
    if (gone) return;
    if (r && r.kind !== 'lesson') {
      busy = false;
      think(false);
      root.classList.remove('making');
      return aside(r);
    }
    let L = r?.lesson;
    if (!L) L = checkLesson(localLesson(t), { grade: ctx.grade }).lesson;
    busy = false;
    think(false);
    root.classList.remove('making');
    talk.ctx.topic = L.title;
    if (o.onLesson) {
      close(false);
      return o.onLesson(toSchool(L));
    }
    plan = L;
    step = -1;
    now = { say: L.hook, ask: { mode: 'next', text: '' } };
    q('.tk-name').textContent = L.title;
    draw({ k: 'word', big: L.title.slice(0, 28), small: L.big.slice(0, 90) });
    face('silly');
    answers(now.ask);
    lock(false);
    keep(talk, { who: 'burp', say: `${L.title}. ${L.hook}`, by: 'ai' });
    read('.tk-say', L.hook);
  }
  function nextStep(lead = '') {
    quiet();
    said++;
    step++;
    const s = plan.steps[step];
    q('.tk-name').textContent = `${plan.title}, ${Math.min(step + 1, 5)} of 5`;
    if (!s) {
      keep(talk, { who: 'burp', say: plan.joke, by: 'ai' });
      return tell({
        say: `${lead} ${plan.joke}`.trim(),
        board: { k: 'word', big: 'You did it!', small: plan.big.slice(0, 90), thing: 'star' },
        ask: null,
        mood: 'burp',
        done: true,
      });
    }
    const r = { ...s, done: false, say: `${lead} ${s.say}`.trim(), ask: s.ask || { mode: 'next', text: '' } };
    note(r);
    tell(r);
  }
  function inLesson(t, right) {
    if (calm) return;
    const a = now.ask;
    const heard = right == null && t ? listen(talk, t, null) || unheard(talk) : null; // nobody reads his words here, so only plain talk goes on
    if (right != null) keep(talk, { who: 'child', say: String(t), right });
    if (heard?.kind === 'soft') return nextStep(heard.line);
    if (heard) return aside(heard);
    if (right !== false) return nextStep(right ? pick(['You worked that out.', 'You used the picture. Burp!', 'You kept at it.']) : '');
    if (++misses > 2) return nextStep(`It is ${show(a.ans)}. We will chew on it again soon.`);
    const m = misses;
    said++;
    read('.tk-say', pick(['Good try. Look at the picture and count it once more.', 'Good try. Touch each one while you count.'])).then(() => {
      misses = m;
    });
    answers(a);
  }

  /* ---------- beginning, again, and the end ---------- */
  function start() {
    if (NEEDS_AI[mode] && !aiOn()) {
      const r = { ...localTalk(mode).next(), last: 'Okay' };
      root.classList.add('nopic');
      return tell(r);
    }
    if (mode === 'ask' || mode === 'lesson') {
      const first = mode === 'ask' ? 'Ask me about numbers, shapes, time, or how things work.' : 'What do you want to learn about? I will cook up a lesson.';
      now = { say: first, ask: { mode: 'talk', text: '' } };
      root.dataset.ans = 'talk';
      face('happy');
      answers({ mode: 'talk', text: '' });
      const z = q('.tk-speak');
      $in(z, '.tk-chips')?.remove();
      z.append(chips(mode === 'ask' ? IDEAS : ctx.topics.slice(0, 6)));
      if (mode === 'ask') z.before(doors());
      root.classList.add('nopic', 'open');
      if (ctx.child) {
        const t = ctx.child;
        ctx.child = '';
        return send(t);
      }
      return read('.tk-say', first);
    }
    if (mode === 'explain' && ctx.problem) {
      const sum = /^[\d\s+×÷−/.,$-]{3,16}$/.test(ctx.problem);
      draw(ctx.board || (sum ? { k: 'eq', t: `${ctx.problem.trim()} = □` } : null), false);
      if (sum) q('.tk-name').textContent = `${TITLES.explain}: ${ctx.problem.trim()}`;
      showMine();
    } // his own problem stays in sight the whole time
    if (mode === 'blip') draw({ k: 'word', big: 'Blip is stuck!', small: 'You be the teacher.' });
    if (mode === 'story') draw({ k: 'word', big: 'Story time', small: 'He is making one up about you.' });
    go('', null);
  }
  // Two more things he can ask for, from the same button: a story problem about him, and a small lesson.
  function doors() {
    const d = el(
      'tk-row tk-doors',
      `<button class="btn grape" data-door="story">A story about me</button><button class="btn grape" data-door="lesson">Teach me something</button>`,
    );
    for (const b of d.querySelectorAll('button'))
      b.onclick = () => {
        const to = b.dataset.door,
          again = { ...o, mode: to, ctx: { ...ctx, ...(to === 'story' ? storyFor(ctx.grade) : {}) } };
        close(false, true);
        openTalk(again);
      };
    return d;
  }
  // A strip with his own problem and his own work on it, copied from the lesson behind this talk.
  function showMine() {
    const m = q('.tk-mine'),
      pic = ctx.pic || (ctx.board && boardKit()?.still ? el('', boardKit().still(ctx.board)).firstElementChild : null);
    $in(m, 'b').textContent = text(ctx.p?.ask) || ctx.problem;
    $in(m, 'i').replaceChildren(...(pic ? [pic] : []));
    m.classList.toggle('on', !!ctx.p);
    m.classList.toggle('long', (text(ctx.p?.ask) || '').length > 34);
  }
  function restart() {
    talk.msgs = [];
    talk.refs = [];
    talk.solved = false;
    now = null;
    ctx.n = (ctx.n || 0) + 1;
    talk.ctx = ctx;
    if (mode === 'story' || mode === 'blip') {
      ctx.old = [...(ctx.old || []), talk.last?.say].filter(Boolean).slice(-3);
      go('', null);
    } else {
      root.classList.remove('calm');
      start();
    }
  }
  function close(gotIt, swap = false) {
    // swap: another talk takes over at once, so whoever opened this one is not told yet
    if (gone) return;
    gone = true;
    said++;
    abort?.abort();
    quiet();
    ears(false);
    for (const t of waiting) clearTimeout(t);
    document.removeEventListener('keydown', onKey, true);
    window.visualViewport?.removeEventListener('resize', fit);
    board?.destroy?.();
    root.remove();
    if (calm) calmSound(false);
    o.onClose?.({ solved: talk.solved, gotIt: !!gotIt, turns: talk.turns, mode, care: calm?.kind || null, swap });
  }
  const makers = ctx.p?.gen ? import('../school/gen.js').then((gen) => (tools = { gen })).catch(() => {}) : null;
  Promise.all([loadBoards(), makers]).then(() => {
    if (!gone) start();
  });
  return {
    close,
    el: root,
    talk,
    get now() {
      return now;
    },
    get busy() {
      return busy;
    },
    get local() {
      return !!local;
    },
    get calm() {
      return calm;
    },
  };
}
const page = (mode) => `<header class="tk-top"><b class="tk-name">${TITLES[mode]}</b><small class="tk-open">Mom and Dad can read our math talks</small>
  <button class="tk-x" data-do="close" data-any="1" aria-label="Stop">${I.x}</button></header>
  <section class="tk-left"><div class="tk-bubble" aria-live="polite"><p class="tk-say"></p></div><div class="tk-bubble tk-bub2"><p class="tk-say2"></p></div><div class="tk-cast">
    <button class="tk-prof" data-do="belly" data-any="1" data-quiet="1" data-mood="happy" aria-label="Professor Burpington. Tap his belly">${professor()}</button>
  ${mode === 'blip' ? `<div class="tk-blip" data-mood="silly">${blip()}</div>` : ''}</div>
  <div class="tk-help"><button data-do="again" class="btn plain sm">${I.say} Again</button><button data-do="got" data-any="1" class="btn plain sm">${I.bulb} I get it now</button></div></section>
  <section class="tk-right"><div class="tk-mine"><small>Your problem</small><b></b><i></i></div><div class="tk-head"></div>
    <div class="tk-board"></div><div class="tk-q"><p class="tk-ask"></p></div><div class="tk-ans"></div><div class="tk-pop" aria-hidden="true"></div></section>`;

// What a story problem is about at each grade, when nobody said it.
const STORIES = [
  ['adding to 10', '3 + 4', 10],
  ['adding and taking away to 20', '8 + 5', 20],
  ['adding and taking away to 100', '38 + 27', 100],
  ['times and sharing', '4 × 6', 100],
  ['bigger times', '14 × 6', 1000],
  ['times and sharing with bigger numbers', '24 × 12', 1000],
];
const storyFor = (g) => {
  const [skill, like, max] = STORIES[Math.max(0, Math.min(5, g ?? 2))];
  return { skill, like, max, expr: like };
};

/* ---------- the message for a grown-up: plain, calm, and nothing he said is on it ---------- */
// It may be shown to the very person he talked about, so it never repeats his words. The help lines stand on every version of it.
// It is the same page every time, so the page itself does not tell what kind of worry it was.
export function grownUpPage(hero = '') {
  document.querySelector('.tk-grown')?.remove();
  const e = el('tk-grown'),
    who = hero && hero !== 'Hero' ? esc(hero) : 'This child';
  const lines = HELPLINES.map((h) => `<li><a href="tel:${h.tel}">${h.say}</a><span><b>${h.name}</b>${h.what}</span></li>`).join('');
  e.innerHTML = `<div role="dialog" aria-label="Message for a grown-up">
    <p class="tk-gk">You can show this to any grown-up you trust: Mom, Dad, a grandparent, a teacher, a doctor or a friend's parent.</p><h2>For a grown-up</h2>
    <p>${who} could use a grown-up right now, so the game stopped the lesson.</p>
    <p>Please sit down together now. Listen first, stay calm, and do not push for answers. You do not need to fix it in one talk.</p>
    <h3>If you need help right now (US, day and night)</h3><ul>${lines}</ul>
    <p class="tk-gs">Childhelp and 988 also take texts. This game does not call or message anyone by itself.</p>
    <button class="btn" data-quiet="1">Back</button></div>`;
  $in(e, 'button').onclick = () => e.remove();
  document.body.append(e);
  return e;
}

/* ---------- plugging into the school ---------- */
// js/school/player.js has empty places for a teacher: hooks.help(player, problem, given) and hooks.blip(player, question). Both wait for the talk to end.
// "Help me" always works. "Talk to Blip" is only there while the AI is on: the lesson looks at hooks.blip each time it needs it.
export function plugInto(hooks, { about = () => ({}), hush, slips } = {}) {
  const talkOver = (o) => {
    hush?.(); // the lesson stops talking before he starts
    return new Promise((done) => openTalk({ ...o, onClose: done }));
  };
  hooks.help = (player, p, given) => {
    const svg = p.b?.hands ? player?.pic?.querySelector('svg') : null, // a board he works on: a copy of it as it is now, with his own work
      seen = player?.side || player?.bd,
      shown = [...new Set([p.steps?.[0]?.b?.k, seen?.spec?.k].filter(Boolean))].join(', ');
    return talkOver({
      mode: 'explain',
      ctx: fromProblem(p, given, { ...about(player), pic: svg ? svg.cloneNode(true) : null, shown, slips: slips?.() || recent(p, given) }),
    });
  };
  const blipTalk = (player, question) => talkOver({ mode: 'blip', ctx: { topic: text(question), ...about(player) } });
  Object.defineProperty(hooks, 'blip', { configurable: true, enumerable: true, get: () => (aiOn() ? blipTalk : null), set() {} });
}
// The last few slips of this visit, so the teacher knows what keeps coming back. Names of slips only, never what he typed.
const SLIPS = [];
function recent(p, given) {
  const s = (p.slips || []).find((x) => told(x.v) === told(given));
  if (s) SLIPS.unshift(s.why.replace(/-/g, ' '));
  SLIPS.length = Math.min(SLIPS.length, 5);
  return [...new Set(SLIPS)];
}

/* ---------- small helpers for the pages that open a talk ---------- */
// False until Dad has switched the teacher on himself and it answered him. Inside Claude he does that each time the page is opened.
// Show "Ask the Professor", "A story about me", "A special lesson" and "Teach Blip by talking" only while this is true. "Help me" always works.
export const canAsk = () => aiOn();
// A red mark on the Grown-ups button until Dad has read what the teacher flagged. Call it whenever that button is drawn.
export function flagBadge(button) {
  if (!button) return 0;
  button.querySelector('.tk-flag')?.remove();
  const n = newFlags();
  if (n) button.insertAdjacentHTML('beforeend', `<span class="tk-flag" aria-label="${n} to read">!</span>`);
  return n;
}
// Called once when the game starts. It also keeps the red mark on the Grown-ups buttons (#grown on the title, #gr on the pause screen):
// screens.js draws those anew each time, so this looks whenever a new screen is up.
export function wakeTeacher() {
  const host = document.querySelector('#screen'),
    look = () => ['#grown', '#gr', '#aiteach'].forEach((s) => flagBadge(document.querySelector(s)));
  if (host && !wakeTeacher.eye) {
    wakeTeacher.eye = new MutationObserver(look);
    wakeTeacher.eye.observe(host, { childList: true });
    look();
  }
  setTimeout(warmUp, 12000); // after the world has been built
  return wake();
}
export { solve };
