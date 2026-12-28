// weeks.test.mjs [grade] : is every lesson complete, readable, and made of pictures and problems that really work?
import { existsSync } from 'node:fs';
const here = new URL('../js/school/', import.meta.url), alt = process.env.SCHOOL ? new URL(`file://${process.env.SCHOOL}/js/school/`) : here;
const { checkSpec, fits, normal, read } = await import(new URL('boards.js', alt)), { checkGen, make, GENS, SLIPS } = await import(new URL('gen.js', alt));
const { rng } = await import(new URL('../math.js', alt));
const outline = (await import(new URL('weeks/outline.js', here))).default, only = process.argv[2] ? [+process.argv[2]] : [0, 1, 2, 3, 4, 5]; let errs = 0, n = 0, says = 0, chars = 0;
const O = Object.fromEntries((Array.isArray(outline) ? outline : outline.weeks).map(w => [w.id, w])), hooks = new Map();
const bad = (id, m) => { errs++; if (errs < 80) console.log(`${id}: ${m}`); };
function line(id, where, s, max) {
  if (typeof s !== 'string' || !s.trim()) return bad(id, `${where} has no words`); says++; chars += s.length;
  if (s.length > max) bad(id, `${where} is ${s.length} letters, at most ${max}: ${s}`); if (/[\u2014\u2013]/.test(s)) bad(id, `${where} has a long dash`); if (/[\u{1F000}-\u{1FFFF}]/u.test(s)) bad(id, `${where} has an emoji`); if (/[()\[\]{}]/.test(s)) bad(id, `${where} has brackets`);
}
function sums(id, where, s) { // every "a + b = c" style sentence in words or signs has to be true
  const t = s.replace(/,(\d{3})/g, '$1').replace(/ plus /g, ' + ').replace(/ (minus|take away) /g, ' - ').replace(/ times /g, ' x ').replace(/ divided by /g, ' / ').replace(/ (is|equals|makes) (?=\d)/g, ' = ');
  for (const m of t.matchAll(/(?<![\d./x+\-] ?)(\d+(?:\.\d+)?) ([+\-x/×÷]) (\d+(?:\.\d+)?) = (\d+(?:\.\d+)?)(?![\d/.]*\d*\/)/g)) { const [, a, op, b, c] = m, v = { '+': +a + +b, '-': a - b, x: a * b, '×': a * b, '/': a / b, '÷': a / b }[op]; if (Math.abs(v - c) > 1e-9 && !/blip|wrong|oops|not/i.test(where + s)) bad(id, `${where}: "${m[0]}" is not true`); }
}
// A picture with an empty box must have a way to answer: a keypad for the picture (hands fill, want fill), or a number, or a tap.
function blank(id, at, s) {
  const fill = s.b.hands === 'fill' && 'fill' in read(s.b), want = s.do?.want, box = JSON.stringify(s.b).includes('□');
  if (box && !s.do) bad(id, `${at} shows an empty box, but he cannot answer`);
  if (fill && s.do && s.do.num == null && !s.do.pick && !want?.fill && !want?.any && !want?.right) bad(id, `${at} wants him to type in the picture, so it needs want: { fill: [...] }`);
  if (fill && s.do?.num != null) bad(id, `${at} has two places to type: the picture and the number box. Keep one`);
  if (want?.fill && read(s.b).fill?.length !== want.fill.length) bad(id, `${at} wants ${want.fill.length} answers, but the picture has ${read(s.b).fill?.length} empty boxes`);
}
// The steps of a lesson: learn, or again (the same idea with another picture). Gives back how often he does something himself.
function lesson(id, name, L, lo, hi, cap) {
  if (!(L?.length >= lo && L.length <= hi)) bad(id, `${name} has ${L?.length || 0} steps, needs ${lo} to ${hi}`);
  let dos = 0;
  (L || []).forEach((s, i) => {
    const at = `${name} ${i + 1}`; line(id, at, s.say, cap); if (s.who !== 'blip') sums(id, at, s.say || '');
    if (!s.b) { if (i < L.length - 1) bad(id, `${at} has no picture`); } else { for (const e of checkSpec(s.b)) bad(id, `${at}: ${e}`); blank(id, at, s); }
    if (name === 'again' && s.b?.hands && !s.do) bad(id, `${at} can be touched, but nobody asks him to`);
    if (!s.do) return;
    dos++; line(id, at + ' ask', s.do.ask, 80);
    if (s.do.want) {
      if (!s.b?.hands) return bad(id, `${at} asks him to do something but the picture has no hands`);
      try {
        const now = read(s.b); if (fits(now, s.do.want)) bad(id, `${at} is already done before he starts`);
        for (const k of Object.keys(s.do.want)) if (!(k in now) && k !== 'any') bad(id, `${at} wants "${k}", but the picture never tells us "${k}" (it tells: ${Object.keys(now).join(', ')})`);
      } catch (e) { bad(id, `${at}: ${e.message}`); }
    } else if (s.do.pick) { if (!s.do.pick.includes(s.do.ans)) bad(id, `${at} answer is not one of the choices`); if (new Set(s.do.pick).size < 2) bad(id, `${at} needs two choices`); }
    else if (s.do.num == null) bad(id, `${at} do has no want, num or pick`);
  });
  return dos;
}
// Which kinds of pictures a lesson uses, without plain lines of text. Only above, below and beside (0-06) has just one picture.
const kinds2 = (L) => [...new Set((L || []).map((s) => (['bar', 'array', 'graph'].includes(s.b?.k) ? s.b.k + (s.b.type || s.b.as || '') : s.b?.k)).filter((k) => k && !['eq', 'word', 'table'].includes(k)))].sort().join();
// A line in why is only for the makers in its own list, and each of them must really give that mistake.
function whyFor(id, k, w) {
  const l = w.why[k].for, mine = [...w.together, ...w.solo];
  if (!Array.isArray(l) || !l.length) return bad(id, `why ${k} needs for: [the makers it is true for]`);
  for (const n of l) {
    const uses = mine.filter((g) => g[0] === n);
    if (!uses.length) bad(id, `why ${k} is for ${n}, but this week's together and solo do not use it`);
    else if (!uses.some(([m, a]) => Array.from({ length: 60 }, (_, i) => make(m, a || {}, rng(i * 31 + 7))).some((p) => p.slips.some((q) => q.why === k)))) bad(id, `why ${k} is for ${n}, but ${n} never gives that mistake`);
  }
}
const gens = (id, where, L, min) => { if (!Array.isArray(L) || L.length < min) return bad(id, `${where} needs at least ${min} problems, has ${L?.length || 0}`); L.forEach((g, i) => { if (!Array.isArray(g)) return bad(id, `${where} ${i + 1} is not [maker, args]`); for (const e of checkGen(g[0], g[1] || {})) bad(id, `${where} ${i + 1}: ${e}`); }); };
const isPick = (g) => { try { return make(g[0], g[1] || {}, () => .37).mode === 'pick'; } catch { return false; } };
for (const g of only) {
  const f = new URL(`weeks/g${g}.js`, here); if (!existsSync(f)) { bad(`g${g}`, 'no file yet'); continue; } const W = (await import(f)).default; if (W.length !== 36) bad(`g${g}`, `${W.length} weeks, needs 36`); const cap = g < 2 ? 125 : 160;
  for (const w of W) {
    n++; const id = w.id, o = O[id]; if (!o) { bad(id, 'is not in the outline'); continue; } for (const k of ['title', 'big', 'pic', 'codes', 'needs', 'words', 'hook', 'learn', 'together', 'solo', 'build', 'story', 'life', 'test', 'why', 'explain', 'blip', 'joke']) if (w[k] == null) bad(id, `missing ${k}`);
    for (const c of o.codes) if (!w.codes?.includes(c)) bad(id, `lost standard ${c}`); line(id, 'hook', w.hook, cap + 20); line(id, 'big', w.big, 140); for (const e of w.pic ? checkSpec(w.pic) : []) bad(id, `pic: ${e}`); if (w.pic?.hands || w.pic?.k === 'word') bad(id, 'pic must show the idea, not a word or a job'); line(id, 'life', w.life, 220); line(id, 'explain', w.explain, 150); line(id, 'joke', w.joke, 180); const h = (w.hook || '').split(' ').slice(0, 3).join(' '); if (hooks.has(h)) bad(id, `hook starts just like ${hooks.get(h)}: "${h}"`); hooks.set(h, id);
    const dos = lesson(id, 'learn', w.learn, 5, 9, cap); if (dos < 2) bad(id, `he only does something in ${dos} learn steps, needs 2 or more`);
    if (lesson(id, 'again', w.again, 3, 4, cap) < 1) bad(id, 'the second lesson (again) gives him nothing to do');
    if (id !== '0-06' && kinds2(w.again) === kinds2(w.learn)) bad(id, 'the second lesson (again) shows only the pictures of the first one');
    const unit = [6, 12, 18, 24, 30, 36].includes(o.week); gens(id, 'together', w.together, 2); gens(id, 'solo', w.solo, 3); gens(id, 'build', w.build?.items, 5); line(id, 'build', w.build?.say, cap); gens(id, 'story', w.story, 4); gens(id, 'test', w.test, unit ? 12 : 8); if (w.sprint) gens(id, 'sprint', [w.sprint], 1); if (w.blip) gens(id, 'blip', [w.blip], 1);
    const all = [w.together, w.solo, w.build?.items, w.story, w.test].flat().filter(Array.isArray), kinds = new Set(all.map(x => x[0])); if (kinds.size < 4) bad(id, `only ${kinds.size} kinds of problems (${[...kinds].join(', ')}), needs 4 or more`); const pk = all.filter(isPick).length; if (pk > all.length * .34) bad(id, `${pk} of ${all.length} problems are tap-a-choice, at most 3 in 10`);
    const ks = Object.keys(w.why || {}); if (ks.length < 2) bad(id, `why has ${ks.length} mistakes, needs 2 or more`); for (const k of ks) { if (SLIPS && !(k in SLIPS) && !(Array.isArray(SLIPS) && SLIPS.includes(k))) bad(id, `why: no slip called "${k}"`); line(id, `why ${k}`, w.why[k].say, cap); whyFor(id, k, w); if (w.why[k].b) for (const e of checkSpec(w.why[k].b)) bad(id, `why ${k}: ${e}`); }
  }
}
// A unit test asks about the idea of every week in its unit, within the first 14 questions (days.js never shows more).
const TALK = ['explain', 'blip', 'spot', 'spot_fix'], idea = (w) => new Set([...w.together, ...w.solo].map((x) => x[0]).filter((x) => !TALK.includes(x)));
for (const g of only) {
  const f = new URL(`weeks/g${g}.js`, here); if (!existsSync(f)) continue; const W = (await import(f)).default;
  for (let u = 5; u < W.length; u += 6) {
    const asked = W[u].test.slice(0, 14).map((x) => x[0]);
    if (W[u].test.length > 14) bad(W[u].id, `unit test has ${W[u].test.length} questions, only 14 are asked`);
    for (const w of W.slice(u - 5, u + 1)) if (!asked.some((x) => idea(w).has(x))) bad(W[u].id, `the unit test never asks about ${w.id} ${w.title} (${[...idea(w)].join(', ')})`);
  }
}
console.log(`${n} weeks, ${says} lines, ${chars} letters, ${errs} problems found`); process.exit(errs ? 1 : 0);
