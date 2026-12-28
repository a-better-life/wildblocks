// The yearly plan, checked: every standard is taught, nothing is needed before it is taught, limits of each grade hold.
// node test/plan.test.mjs           checks everything and prints the balance of the year
// node test/plan.test.mjs --write   first writes weeks/outline.js and STANDARDS.md again from weeks/outline.json (the one file to edit)
import fs from 'node:fs';
import { KINDS } from '../js/school/weeks/kinds.js';
import { STANDARDS, STANDARD, GRADES, MAJOR, inGrade } from '../js/school/standards.js';

const at = (p) => new URL(`../js/school/${p}`, import.meta.url);
const NAMES = ['Kindergarten', '1st grade', '2nd grade', '3rd grade', '4th grade', '5th grade'];
const W = JSON.parse(fs.readFileSync(at('weeks/outline.json'), 'utf8'));
let fails = 0; const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL', msg); } };

// ---------- the two files made from outline.json ----------
const HEAD = '// Made from outline.json by `node test/plan.test.mjs --write`. Edit the json, not this file. (A .js copy because older iPads cannot import json.)\n';
const asModule = () => `${HEAD}export default ${fs.readFileSync(at('weeks/outline.json'), 'utf8').trim()};\n`;
const cell = (s) => s.replace(/\|/g, '/');
function parentPage() {
  const L = ['# The six-year plan, week by week', '',
    'Made from `weeks/outline.json` by `node test/plan.test.mjs --write`. Do not edit by hand.', '',
    `Six grades, 36 weeks each, one big idea a week, 5 short days a week. It covers all ${STANDARDS.length} Common Core math standards for K to 5 ` +
    `(${GRADES.map((g) => `${g}: ${inGrade(g).length}`).join(', ')}).`, '',
    '## How to read this',
    '- From 1st grade on, every year starts with two easy weeks that wake up last year (5th grade with one). Every year ends with a project where he shows what he knows.',
    '- Weeks 6, 12, 18, 24, 30 and 36 (marked with a star) also have a unit test over the last six weeks, so their new idea is a lighter one.',
    '- The week number is a pace, not a rule. He moves on when he has it. A hard week can take two, an easy one can be tested out of in a day.',
    '- Old weeks keep coming back in short reviews, so nothing is taught once and forgotten.',
    '- This is our own order and our own wording. The standards say what to teach by the end of a grade, not in which week.', '',
    '## Words we use the same way every year',
    '- **Trade**: ten ones for a ten, a hundred for ten tens, a whole for four fourths. We never say borrow or carry.',
    '- **The same as**: what the equal sign means.',
    '- **Bottom number and top number**: the size of the pieces, and how many pieces.',
    '- **Leftover**: what a remainder is, before the word remainder.',
    '- **Hops and jumps**: number line moves, from counting on in 1st grade to fractions in 4th.', '',
    '## What should be quick and easy by the end of each grade',
    '| Grade | Quick and easy |', '|---|---|',
    '| K | Adding and subtracting up to 5 |', '| 1st | Adding and subtracting up to 10 |',
    '| 2nd | Every sum of two 1-digit numbers, subtracting up to 20, and 2-digit adding and subtracting |',
    '| 3rd | All the times tables to 9 x 9, and adding and subtracting up to 1,000 |',
    '| 4th | Adding and subtracting big numbers in columns |', '| 5th | Multiplying big numbers in columns |', ''];
  for (let g = 0; g < 6; g++) {
    L.push(`## ${NAMES[g]}`, '', '| Week | Title | What he will be able to do |', '|---|---|---|');
    for (const w of W.filter((x) => x.grade === g)) {
      const mark = w.unit ? ' *' : '', tag = w.kind === 'review' ? ' (review)' : w.kind === 'project' ? ' (project)' : '';
      L.push(`| ${w.week}${mark} | ${cell(w.title)}${tag} | ${cell(w.can)} |`);
    }
    L.push('', `### The ${NAMES[g]} standards and where they are taught`, '', '| Standard | In plain words | Weeks |', '|---|---|---|');
    for (const s of inGrade(GRADES[g])) L.push(`| ${s.code} | ${cell(s.text)} | ${W.filter((w) => w.grade === g && w.codes.includes(s.code)).map((w) => w.week).join(', ')} |`);
    L.push('');
  }
  return L.join('\n');
}
if (process.argv.includes('--write')) { fs.writeFileSync(at('weeks/outline.js'), asModule()); fs.writeFileSync(at('STANDARDS.md'), parentPage()); console.log('wrote outline.js and STANDARDS.md'); }
check(fs.readFileSync(at('weeks/outline.js'), 'utf8') === asModule(), 'weeks/outline.js is old, run: node test/plan.test.mjs --write');
check(fs.readFileSync(at('STANDARDS.md'), 'utf8') === parentPage(), 'STANDARDS.md is old, run: node test/plan.test.mjs --write');

// ---------- the standards themselves ----------
const COUNT = { K: [25, 22], 1: [24, 21], 2: [28, 26], 3: [37, 25], 4: [37, 28], 5: [40, 26] };
for (const g of GRADES) check(inGrade(g).length === COUNT[g][0] && inGrade(g).filter((s) => !s.part).length === COUNT[g][1], `grade ${g} has the wrong number of standards`);
for (const s of STANDARDS) { check(!s.part || STANDARD[s.parent], `${s.code} has no parent`); check(s.text.length > 15 && s.text.length < 160, `${s.code} text length`); }
for (const m of MAJOR) check(STANDARDS.some((s) => s.cluster === m), `major cluster ${m} does not exist`);

// ---------- every week is complete ----------
const STRANDS = ['number', 'facts', 'addsub', 'muldiv', 'fractions', 'decimals', 'measure', 'time', 'money', 'geometry', 'data', 'algebra'];
const BOARDS = ('tens groups pic chart cards blocks place bonds eq column table line ruler grid bar fbar fcircle array clock coins jugs scale balance graph shapes puzzle angle cubes where').split(' ');
const TEXT = { title: [4, 34], big: [20, 130], can: [30, 150], story: [25, 160], life: [25, 160], joke: [15, 130] };
const WARM = [0, 2, 2, 2, 2, 1]; // weeks that wake up last year. 5th grade has one, because decimals need the room
const by = new Map(W.map((w) => [w.id, w]));
check(W.length === 216 && by.size === 216, 'there must be 216 different weeks');
for (let g = 0; g < 6; g++) for (let n = 1; n <= 36; n++) check(by.has(`${g}-${String(n).padStart(2, '0')}`), `missing week ${g}-${n}`);
check(W.every((w, i) => !i || W[i - 1].id < w.id), 'weeks are out of order');
for (const w of W) {
  check(w.id === `${w.grade}-${String(w.week).padStart(2, '0')}`, `${w.id} id does not match`);
  for (const [k, [lo, hi]] of Object.entries(TEXT)) {
    const t = w[k] || ''; check(t.length >= lo && t.length <= hi, `${w.id} ${k} is ${t.length} letters`);
    check(!/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(t), `${w.id} ${k} has a long dash or an emoji`);
  }
  const words = [...Object.keys(TEXT).map((k) => w[k]), ...w.slips.map((x) => x[1])].join(' ');
  check(!/\bborrow|\bcarr(y|ies|ied)\b/i.test(words), `${w.id} says borrow or carry, we say trade`);
  check(STRANDS.includes(w.strand), `${w.id} strand ${w.strand}`);
  check(w.boards.length === 2 && w.boards[0] !== w.boards[1] && w.boards.every((b) => BOARDS.includes(b)), `${w.id} needs two different real boards: ${w.boards}`);
  check(w.gens.length >= 3 && w.gens.length <= 5 && w.gens.every(([k, a]) => KINDS[k] && a && typeof a === 'object'), `${w.id} gens`);
  check(new Set(w.gens.map((x) => JSON.stringify(x))).size === w.gens.length, `${w.id} asks for the same problems twice`);
  check(w.sprint === null || (KINDS[w.sprint[0]] && typeof w.sprint[1] === 'object'), `${w.id} sprint`);
  check(w.slips.length >= 2 && w.slips.length <= 4 && w.slips.every(([k, t]) => /^[a-z][A-Za-z0-9]+$/.test(k) && t.length >= 10 && t.length < 130), `${w.id} slips`);
  check(new Set(w.slips.map((s) => s[0])).size === w.slips.length, `${w.id} has the same slip twice`);
  check(w.unit === (w.week % 6 === 0), `${w.id} unit test flag`); check(w.minutes >= 8 && w.minutes <= 12, `${w.id} minutes`);
  check(w.kind === (w.grade && w.week <= WARM[w.grade] ? 'review' : w.week === 36 ? 'project' : 'new'), `${w.id} kind ${w.kind}`);
  check(w.codes.length > 0 && w.codes.every((c) => STANDARD[c]), `${w.id} codes ${w.codes}`);
  // Only the review weeks may teach last year's standards, and nothing may teach next year's early.
  for (const c of w.codes) check(GRADES.indexOf(STANDARD[c].grade) === w.grade || (w.kind === 'review' && GRADES.indexOf(STANDARD[c].grade) === w.grade - 1), `${w.id} teaches ${c}, which is another grade`);
}
for (const k of ['title', 'big', 'can', 'story', 'life', 'joke']) check(new Set(W.map((w) => w[k])).size === 216, `two weeks share the same ${k}`);
for (const k of Object.keys(KINDS)) check(W.some((w) => w.gens.some((g) => g[0] === k) || w.sprint?.[0] === k), `kind ${k} is described but never used`);

// ---------- every standard is taught, big ones more than once ----------
const on = (code) => W.filter((w) => w.codes.includes(code) && GRADES[w.grade] === STANDARD[code].grade);
for (const s of STANDARDS) check(on(s.code).length >= 1, `${s.code} is never taught`);
for (const s of STANDARDS) if (s.major && !s.part) check(on(s.code).length >= 2, `${s.code} is major work and is taught only once`);
const ANCHORS = { 'K.OA.A.2': 5, 'K.CC.B.5': 5, 'K.OA.A.3': 5, 'K.NBT.A.1': 3, '1.OA.A.1': 5, '1.OA.C.6': 8, '1.NBT.B.2': 5, '1.NBT.C.4': 4, '2.OA.A.1': 5, '2.NBT.A.1': 4, '2.NBT.B.5': 7, '2.NBT.B.7': 4,
  '3.OA.A.3': 5, '3.OA.C.7': 6, '3.OA.B.5': 5, '3.NF.A.3': 3, '4.NBT.B.5': 4, '4.NBT.B.6': 4, '4.NF.B.3': 2, '4.OA.A.3': 4, '5.NBT.B.7': 5, '5.NBT.B.5': 3, '5.NF.A.1': 2, '5.NF.B.4': 2, '5.NBT.B.6': 3 };
for (const [c, n] of Object.entries(ANCHORS)) check(on(c).length >= n, `${c} is an anchor: wants ${n} weeks, has ${on(c).length}`);

// ---------- needs: they exist, come earlier, make no loops, and tie the grades together ----------
for (const w of W) for (const n of w.needs) { check(by.has(n), `${w.id} needs ${n}, which does not exist`); check(n < w.id, `${w.id} needs ${n}, which is not earlier`); }
const state = new Map();
const loop = (id) => { if (state.get(id) === 1) return true; if (state.get(id) === 2) return false; state.set(id, 1); const bad = (by.get(id)?.needs || []).some(loop); state.set(id, 2); return bad; };
check(!W.some((w) => loop(w.id)), 'the needs go around in a circle');
for (const w of W) check(w.needs.length > 0 || w.id === '0-01', `${w.id} leans on nothing`);
for (let g = 1; g < 6; g++) check(W.filter((w) => w.grade === g && w.needs.some((n) => +n[0] < g)).length >= 10, `grade ${g} has weak links to the years before`);

// A week that uses one of these leans, near or far, on a week that taught it.
const TAUGHT = [[/lineplot/, ['2-33', '3-34', '4-32']], [/moneystory/, ['2-27']], [/graphread|graphmake/, ['0-31', '1-09', '1-30', '2-17', '3-18']], [/longdiv/, ['4-17']], [/subcol/, ['2-20']],
  [/"steps"/, ['2-22']], [/fline|fequiv/, ['3-26', '3-29']], [/marknum/, ['2-11']], [/elapsed/, ['1-18', '3-30']], [/areamodel/, ['4-10']], [/"pow10"/, ['5-07']]];
const under = (id, seen = new Set()) => { if (!seen.has(id)) { seen.add(id); (by.get(id)?.needs || []).forEach((n) => under(n, seen)); } return seen; };
for (const w of W) for (const [re, from] of TAUGHT) if (re.test(JSON.stringify(w.gens))) check(from.some((f) => under(w.id).has(f)), `${w.id} uses ${re} but leans on none of ${from}`);

// ---------- the limits of each grade ----------
const pairs = W.flatMap((w) => [...w.gens, ...(w.sprint ? [w.sprint] : [])].map(([k, a]) => ({ w, g: w.grade, k, a })));
const within = (list, ok) => list.every((x) => ok.includes(x));
for (const { w, g, k, a } of pairs) {
  const say = `${w.id} ${k} ${JSON.stringify(a)}`, max = a.max ?? 0, adds = /^(add|sub|addsub|missing|jump|story|bond)$/.test(k);
  if (g === 0 && adds) check(Math.max(max, a.total ?? 0) <= 10, `K works within 10: ${say}`);
  if (g === 1 && k === 'sub') check(max <= 20 || a.tens, `1st grade subtracts within 20 or whole tens: ${say}`);
  if (g === 1 && adds) check(max <= 100, `1st grade works within 100: ${say}`);
  if (g === 2 && (adds || k === 'steps')) check(max <= 1000, `2nd grade works within 1,000: ${say}`);
  if (g === 2 && k === 'arrayadd') check(a.rows <= 5 && a.cols <= 5, `2nd grade arrays go to 5 by 5: ${say}`);
  if (/^(setclock|clock)$/.test(k)) check(a.step >= [60, 30, 5, 1, 1, 1][g], `clock step: ${say}`);
  if (/^(graphread|graphmake)$/.test(k)) check(a.groups <= [3, 3, 4, 6, 6, 6][g] && (g > 2 || !a.scale), `graph size: ${say}`);
  if (a.parts && /share|cut/.test(k)) check(within(a.parts, [[], [2, 4], [2, 3, 4], [2, 3, 4, 6, 8]][g] || []), `equal shares: ${say}`);
  if (a.dens && g === 3) check(within(a.dens, [1, 2, 3, 4, 6, 8]), `3rd grade bottom numbers: ${say}`);
  if (a.dens && g === 4) check(within(a.dens, [2, 3, 4, 5, 6, 8, 10, 12, 100]), `4th grade bottom numbers: ${say}`);
  if (g === 4 && /^(fadd|fsub)$/.test(k) && !a.like) check(within(a.dens, [10, 100]), `4th grade adds unlike pieces only for tenths and hundredths: ${say}`);
  if (g === 4 && k === 'convert') check(a.dir === 'smaller', `4th grade changes big units to small ones only: ${say}`);
  if (g === 4 && /^(mulcol|areamodel)$/.test(k)) check(a.digits[1] === 1 ? a.digits[0] <= 4 : a.digits[0] === 2, `4th grade multiplying size: ${say}`);
  if (k === 'longdiv') check(a.digits[0] <= 4 && a.digits[1] <= (g === 5 ? 2 : 1), `long division size: ${say}`);
  if (/^dec(add|sub|mul|div)$/.test(k)) check(g === 5 && (a.dp ?? 1) <= 2, `decimals to hundredths: ${say}`);
  if (g === 3 && /^(mul|div)$/.test(k)) check(!a.max || max <= 100, `3rd grade tables: ${say}`);
  if (g < 5) check(max <= 1000000, `up to a million: ${say}`);
}

// ---------- fluency: sprints only use what was taught, and hit the target of the grade ----------
const sprints = (g, from, re) => W.filter((w) => w.grade === g && w.week >= from && w.sprint && re.test(JSON.stringify(w.sprint)));
for (const w of W.filter((x) => x.grade === 3 && x.sprint?.[1].tables)) {
  const met = new Set([1, ...W.filter((x) => x.grade === 3 && x.week <= w.week).flatMap((x) => x.gens.flatMap(([k, a]) => (/^(mul|div|splitarray)$/.test(k) ? a.tables || [] : [])))]);
  check(w.week < 5 || within(w.sprint[1].tables, [...met]), `${w.id} sprints a table that was not taught yet: ${w.sprint[1].tables}`);
}
check(sprints(0, 18, /"(add|sub|addsub)",\{"max":5\}/).length >= 8, 'K needs more practice within 5');
check(sprints(1, 3, /"(add|sub|addsub)",\{"max":(7|8|10)\}/).length >= 12, '1st grade needs more practice within 10');
check(sprints(2, 1, /"(add|sub|addsub)".*"max":(18|20)\}/).length >= 18, '2nd grade needs more practice within 20');
check(sprints(2, 20, /"digits":\[2,2\]/).length >= 5, '2nd grade needs 2-digit practice too');
check(sprints(3, 3, /"(mul|div)"/).length >= 26, '3rd grade needs more times tables');
check(sprints(4, 7, /"(addcol|subcol)"/).length >= 10, '4th grade needs more column adding and subtracting');
check(sprints(5, 9, /"mulcol"/).length >= 10, '5th grade needs more column multiplying');

// ---------- a year that is never dull ----------
const LIFE = new RegExp(['clock|ampm|elapsed|"time"|coins|payexact|money', 'graph|tally|lineplot|readtable|sortinto|evenout',
  'ruler|measure|scale|convert|comparethings|length|pickunit|lendiff|area|perim|cube|vol', 'shape|compose|symmetry|plot|angle|equalshares|cutshape|position|sides'].join('|'));
for (let g = 0; g < 6; g++) {
  const G = W.filter((w) => w.grade === g); let run = 1;
  for (let i = 1; i < G.length; i++) { run = G[i].strand === G[i - 1].strand ? run + 1 : 1; check(run <= 4, `${G[i].id}: ${run} weeks of ${G[i].strand} in a row`); }
  for (let i = 0; i + 4 <= 36; i++) check(G.slice(i, i + 4).some((w) => LIFE.test(JSON.stringify(w.gens))), `grade ${g} weeks ${i + 1} to ${i + 4}: no money, time, measuring, shapes or graphs`);
  const data = G.filter((w) => /graph|tally|lineplot|readtable|sortinto/.test(JSON.stringify(w.gens))).length, shapes = G.filter((w) => w.codes.some((c) => c.includes('.G.'))).length;
  check(data >= 3, `grade ${g} has only ${data} weeks with data`); check(shapes >= 3, `grade ${g} has only ${shapes} weeks with geometry standards`);
}

// ---------- plan.js does what it says ----------
const P = await import('../js/school/plan.js');
check(P.weeks('K').length === 36 && P.weeks(5)[35].id === '5-36' && P.week('K-07').id === '0-07' && P.week('9-99') === null, 'weeks and week');
check(P.needsOf('2-19').includes('2-16') && P.needsOf('2-19', true).includes('0-02') && P.needsOf('2-19', true).every((n) => n < '2-19'), 'needsOf');
check(P.standard('2.NBT.B.5').weeks.length >= 7 && P.standard('2.NBT.B.5').again.includes('3-01') && P.standard('nope') === null, 'standard');
check(P.coverage().missing.length === 0 && P.coverage().byGrade['3'].length === 37, 'coverage');
check(P.unitWeeks('2-08').map((w) => w.week).join() === '7,8,9,10,11,12' && P.nextWeek('1-36').id === '2-01' && P.nextWeek('5-36') === null, 'unitWeeks and nextWeek');
for (let g = 0; g < 6; g++) {
  const there = fs.existsSync(at(`weeks/g${g}.js`)), got = await P.load(g);
  check(got === there, `load(${g}) said ${got}, file there: ${there} ${P.loadTrouble(g) || ''}`);
  if (!there) continue;
  check(!P.loadTrouble(g), P.loadTrouble(g)); const w = P.weeks(g);
  console.log(`grade ${GRADES[g]}: ${w.filter((x) => x.hasLesson).length} of 36 lessons written`);
}

// ---------- the balance of the year ----------
const row = (name, f) => console.log(name.padEnd(12), [0, 1, 2, 3, 4, 5].map((g) => String(f(g) || '.').padStart(4)).join(''));
console.log('\nweeks by strand'); console.log(''.padEnd(12), GRADES.map((g) => g.padStart(4)).join(''));
for (const s of STRANDS) row(s, (g) => W.filter((w) => w.grade === g && w.strand === s).length);
row('standards', (g) => inGrade(GRADES[g]).length);
row('taught 2+', (g) => inGrade(GRADES[g]).filter((s) => on(s.code).length > 1).length);
row('links back', (g) => W.filter((w) => w.grade === g).flatMap((w) => w.needs).filter((n) => +n[0] < g).length);
console.log(fails ? `\n${fails} problems` : '\nplan: all good');
process.exit(fails ? 1 : 0);
