// report.js: what grown-ups see. School settings, this week, the year, every standard, last tests with the real questions, a report card to print.
//   schoolSection(save) -> html for the grown-ups page      wireSchool(element, save, redraw)
import { esc } from '../ui.js';
import * as st from './state.js';
import { weeks, week, load, STANDARDS, GRADES, GRADE_NAMES } from './plan.js';
import { SLIPS } from './gen/kit.js';
import { badge } from './map.js';
import { styles } from './css.js';
import { look, stateOf, link, shaky } from './facts.js';
import { paperDoor, openPaper } from './extra.js';
import { getBrain } from '../save.js';

const day = (n) => st.dateOf(n).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const opt = (k, list, on) => `<div class="opt" data-school="${k}">${list.map(([v, t]) => `<button data-v="${v}" class="${on(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
const pct = (r, n) => (n ? `${Math.round((r / n) * 100)}%` : 'none yet');
const minutes = (S, days) => { const t = st.dayNo(); return Math.round(Object.entries(S.time).filter(([d]) => t - d < days).reduce((a, [, s]) => a + s, 0) / 60); };

const box = (n, t) => `<div><b>${n}</b>${t}</div>`;
// "5 of 5", and a day more than planned is a day more, never "6 of 5".
function daysBox(S, wk) {
  const did = wk.filter((d) => d.secs > 60).length, plan = S.set.days.length, more = Math.max(0, did - plan);
  return plan ? box(`${did - more} of ${plan}`, `school days this week${more ? `, and ${more} extra` : ''}`) : box(did, 'school days this week');
}
const fold = (title, body, open) => `<details class="fold" ${open ? 'open' : ''}><summary>${title}</summary>${body}</details>`;

// The order is what a busy parent wants: how it stands, paper to print, the grade, this week, how it goes. The long lists are folded.
export function schoolSection(save) {
  const S = st.schoolOf(save), name = esc(save.name);
  if (S.g < 0) return before(S, name);
  const id = st.current(S) || S.at, w = week(id), r = st.peek(S, id), g = w.grade, prog = st.gradeProgress(S, g), wk = st.thisWeek(S), today = minutes(S, 1);
  return `<div class="sr"><h1>School: ${GRADE_NAMES[g]}</h1>
  <div class="stats">${daysBox(S, wk)}${box(today ? `${today} min` : 'not yet', 'today')}` +
    `${box(st.streak(S), 'school days in a row')}${box(minutes(S, 7), 'minutes, last 7 days')}</div>
  <div class="opt doors"><button class="big" data-paper="week">Print this week's pages</button><button data-print="card" data-g="${g}">Report card</button></div>
  <h2>Grade</h2>${gradePick(S)}<p>The program moves on by itself when an idea is there. You can jump to another grade; nothing gets lost.</p>
  <h2>Working on now</h2><p><b>Week ${w.week}: ${esc(w.title)}</b>, day ${Math.min(5, r.d)} of 5. ${esc(w.big)}</p>${advice(S, id)}${w.life ? `<p><b>Away from the screen:</b> ${esc(w.life)}</p>` : ''}
  <h2>How it is going</h2><p>${name} has finished <b>${prog.done - prog.placed} of ${prog.all}</b> weeks of this grade` +
    `${prog.placed ? ` and skipped ${prog.placed} with the Feed Blip game` : ''}. ${r.n ? `This week's idea: <b>${pct(r.r, r.n)}</b> right the first time.` : ''}</p>
  ${stillGrowing(S, prog.growing, name)}${amount(S)}${slips(S, name)}${tests(S, name)}
  <h2>School days</h2>${opt('days', [['1', 'Mon'], ['2', 'Tue'], ['3', 'Wed'], ['4', 'Thu'], ['5', 'Fri'], ['6', 'Sat'], ['0', 'Sun']], (v) => S.set.days.includes(+v))}
  <h2>Minutes a day</h2>${opt('mins', [[10, 'About 10, one school day'], [20, 'About 20, with a Field Trip'], [30, 'About 30, two school days']], (v) => S.set.mins === v)}
  <h2>The long lists</h2>
  ${fold(`The year, week by week: ${prog.done} of ${prog.all}`, year(S, g, id))}
  ${factGrid(S)}
  ${fold(`Every skill of ${GRADE_NAMES[g]}, by the Common Core standards: ${known(S, g)}`, `<p>"Got it" means the test is passed, with at least 8 of 10 on that idea itself. "Still got it later" means ` +
    `it also held up when it came back a week or more after. "Placed past it" means the Feed Blip game skipped it: probably fine, but not shown yet.</p>${standards(S, g)}`)}
  ${papers(S, g)}</div>`;
}
// Nothing played yet: what this is, paper for every grade, and where to start.
const before = (S, name) => `<div class="sr"><h1>School</h1>
  <p>A full math program for kindergarten to 5th grade: 36 weeks a year, 5 short days a week, 8 to 12 minutes a day. ${name} has not started yet. Tap School on the map.
    A little game called Feed Blip, 10 to 14 questions, finds the right place. Or pick a grade here.</p>
  <h2>Grade</h2>${gradePick(S)}
  <h2>Paper pages</h2><p>Every week also comes on paper: lessons, practice, a quiz and an answer key. Which grade?</p>
  <div class="opt doors">${GRADE_NAMES.map((n, i) => `<button data-paper="${i}">${n}</button>`).join('')}</div>
  ${factGrid(S)}</div>`;
const year = (S, g, id) => `<div class="wk">${weeks(g).map((q) => { const p = st.peek(S, q.id); return `<div class="${p.s >= 2 ? 'done2' : q.id === id ? 'now2' : ''}">` +
  `<b>Week ${q.week}${p.pl ? ', skipped' : st.growing(S, q.id) ? ', still growing' : p.sc ? `, ${p.sc}%` : ''}</b>${esc(q.title)}</div>`; }).join('')}</div>`;
const known = (S, g) => { const l = STANDARDS.filter((s) => s.grade === GRADES[g]); return `${l.filter((s) => [2, 3].includes(st.standing(S, s.code))).length} of ${l.length} got it`; };
// Report cards and certificates of other grades, when there are any.
function papers(S, now) {
  const l = GRADE_NAMES.map((n, i) => { const q = st.gradeProgress(S, i); return (i !== now && q.done ? `<button data-print="card" data-g="${i}">Report card, ${n}</button>` : '') +
    (q.finished ? `<button data-print="cert" data-g="${i}">Certificate, ${n}</button>` : ''); }).join('');
  return l ? `<h2>More to print</h2><div class="opt">${l}</div>` : '';
}
// Two tests that did not work out: he went on, and the idea is practiced along the way.
const stillGrowing = (S, ids, name) => (ids.length ? `<p><b>Still growing:</b> ${ids.map((id) => esc(week(id).title)).join(', ')}. ${name} went on to the next idea, and this comes back ` +
  `${ids.some((id) => st.peek(S, id).grow) ? 'in the warm-ups of the next school days and ' : ''}in the next review week. Eight right out of the last ten there, and it counts as got.</p>` : '');
// Lessons and Field Trips are one program: both count.
function amount(S) {
  const w = st.countOf(S, 7), all = w[0] + w[1] + w[2];
  return `<p><b>${all} problems</b> in the last 7 days: ${w[0]} in lessons, ${w[1]} on Field Trips, ${w[2]} extra practice. Plus ${w[
    3]} quick facts. ${all < 90 ? 'A lesson and a Field Trip a day comes to about 120 a week, which is a full year of practice.' : 'That is a full helping.'}</p>`;
}
// Every small fact and how well he knows it, from the Zoom races and from the islands.
function factGrid(S) {
  link.brain = getBrain();
  const dot = { new: '', again: 'r', slow: 's', near: 'y', sure: 'g' }, cell = (k) => dot[stateOf(look(S, k))], upTo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const tab = (rows, cols, sym, f) => `<div class="facts" style="grid-template-columns:repeat(${cols.length + 1},1fr)">` +
    `<i class="h">${sym}</i>${cols.map((c) => `<i class="h">${c}</i>`).join('')}${rows.map((r) => `<i class="h">${r}</i>` + cols.map((c) => { const q = f(r, c);
      return q ? `<i class="${cell(q[0])}">${q[1]}</i>` : '<i></i>'; }).join('')).join('')}</div>`;
  const ten = upTo(1, 10), two = upTo(2, 10);
  const list = [
    ['Adding', '', ten, ten, '+', (r, c) => [`${Math.min(r, c)}+${Math.max(r, c)}`, r + c]],
    ['Taking away', ', rows are the number at the start', upTo(3, 18), ten, '−', (r, c) => (c < r && r - c <= 10 ? [`${r}-${c}`, r - c] : null)],
    ['Times', '', two, two, '×', (r, c) => [`${Math.min(r, c)}x${Math.max(r, c)}`, r * c]],
    ['Dividing', ', columns are what we divide by, rows are the answer', two, two, '÷', (r, c) => [`${r * c}/${c}`, r * c]],
  ].map((l) => { const all = l[2].flatMap((r) => l[3].map((c) => l[5](r, c))).filter(Boolean).map((q) => cell(q[0])); return { l, met: all.filter(Boolean).length,
    sure: all.filter((q) => q === 'g').length, all: all.length }; });
  const met = list.filter((q) => q.met), not = list.filter((q) => !q.met).map((q) => q.l[0]);
  const body = met.length ? `<p>Green: known by heart. Blue: right, but slow, so probably still counting. Yellow: getting there. Red: missed lately. Blank: not asked yet. The quick Zoom race asks the red and blue ones most.</p>` +
    met.map(({ l, sure, all }) => `<p><b>${l[0]}</b>${l[1]}: ${sure} of ${all} known by heart</p>${tab(l[2], l[3], l[4], l[5])}`).join('') + (not.length ? `<p>Not asked yet: ${not.join(', ').toLowerCase()}.</p>` : '')
    : '<p>Nothing asked yet. The tables fill with color after the first Zoom races.</p>';
  return fold(`Number facts: ${list.reduce((n, q) => n + q.sure, 0)} of ${list.reduce((n, q) => n + q.all, 0)} known by heart`, body, met.length);
}
const gradePick = (S) => opt('grade', [['find', 'Find it with Feed Blip'], ...GRADE_NAMES.map((n, i) => [i, n])], (v) => v === S.g);
// One plain sentence about what to do next, only from real numbers.
function advice(S, id) {
  const r = st.peek(S, id), w = week(id), need = st.needFirst(S, id);
  if (r.k >= 2) return `<p><b>Worth ten minutes with you:</b> this idea needs a bit more time. Do this one together, away from the screen: ${esc(w.life || w.big)}</p>`;
  if (need.length) return `<p><b>Good to know:</b> this week is hard right now. It leans on <b>${esc(week(need[0]).title)}</b>, so the school offers that first.</p>`;
  if (r.k) return '<p><b>Good to know:</b> the first test showed what was missing, and now the week comes again with new numbers. That is how it is meant to work.</p>';
  const due = st.dueWeeks(S).length;
  return due > 6 ? `<p><b>Good to know:</b> ${due} older ideas are ready to come back. The Mix and Zoom day takes care of them.</p>` : '';
}
function tests(S, name) {
  if (!S.tests.length) return '<p>No tests yet. The first one is on day 5.</p>';
  const all = testList(S, name), more = all.slice(3);
  return `<p><b>Last tests</b>, tap one to see the questions</p>${all.slice(0, 3).join('')}${more.length ? fold(`${more.length} older ones`, more.join('')) : ''}`;
}
function testList(S, name) {
  const kind = { boss: 'Boss Test', unit: 'Unit Test', out: 'Tested out' };
  return S.tests.slice().reverse().map((t) => {
    const w = week(t.id), ok = t.ok ?? t.r / t.n >= st.PASS;
    return `<details class="fold"><summary>${day(st.dayNo(t.t * 1000))}: ${esc(w?.title || t.id)}, ${kind[t.kind] ||
      'Test'}, ${t.r} of ${t.n}${t.own ? `, this week's idea ${t.own[0]} of ${t.own[1]}` : ''} ${ok ? '(passed)' : st.growing(S, t.id) ? '(still growing, back in warm-ups)' : '(another look, then again)'}</summary>${t.miss.length ? `<table><tr>` +
        `<th>Question</th><th>${name} said</th><th>Answer</th></tr>${t.miss.map((m) => `<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td><td>${esc(m[2])}</td>` +
          `</tr>`).join('')}</table>` : '<p>Nothing missed.</p>'}</details>`;
  });
}
function slips(S, name) {
  const c = {};
  for (const l of S.log) if (l[2] && l[2] !== 'not-this') (c[l[2]] ||= []).push(l);
  const top = Object.entries(c).sort((a, b) => b[1].length - a[1].length).slice(0, 4);
  if (!top.length) return '';
  return `<p><b>What still trips ${name} up</b></p><table><tr><th>What happens</th><th>How often lately</th><th>Last time</th></tr>${top.map(([k, l]) => `<tr><td>${esc(SLIPS[k] || k)}</td><td>${l.length}</td>` +
    `<td>${esc(l.at(-1)[3])}<br>${name} said ${esc(l.at(-1)[4])}, it is ${esc(l.at(-1)[5])}</td></tr>`).join('')}</table>`;
}
const standards = (S, g) => `<table>${STANDARDS.filter((s) => s.grade === GRADES[g]).map((s) => { const k = st.standing(S, s.code); return `<tr><td style="white-space:nowrap"><i class="dot s${k}">` +
  `</i>${s.code}</td><td>${esc(s.plain || s.kid || s.text || s.title || '')}</td><td style="white-space:nowrap">${st.STANDING[k]}</td></tr>`; }).join('')}</table>`;

// Fills a place on the grown-ups page and keeps it fresh after every tap.
export async function schoolPage(e, save, o = {}) {
  await styles();
  const S = st.schoolOf(save), draw = () => { o.save?.(); e.innerHTML = schoolSection(save); wireSchool(e, save, draw, o); };
  await Promise.all([S.g >= 0 && load(S.g)]);
  draw();
}
export function wireSchool(e, save, redraw, o = {}) {
  const S = st.schoolOf(save);
  for (const b of e.querySelectorAll('[data-school] button')) b.onclick = async () => {
    const k = b.parentNode.dataset.school, v = b.dataset.v;
    if (k === 'days') { const d = +v; S.set.days = S.set.days.includes(d) ? S.set.days.filter((x) => x !== d) : [...S.set.days, d].sort(); S.set.t = Date.now(); }
    if (k === 'mins') { S.set.mins = +v; S.set.t = Date.now(); }
    if (k === 'grade') { if (v === 'find') { o.find?.(); return; } await load(+v); st.pickGrade(S, +v); }
    redraw();
  };
  for (const b of e.querySelectorAll('[data-paper]')) b.onclick = async () => {
    const g = b.dataset.paper;
    await paperDoor();
    if (g !== 'week') await load(+g);
    openPaper(g === 'week' ? st.current(S) || S.at : +g, { S, name: save.name, facts: shaky(S) });
  };
  for (const b of e.querySelectorAll('[data-print]')) b.onclick = () => printNow(b.dataset.print === 'cert' ? certificateHtml(save.name, +b.dataset.g, S) : reportCard(save, +b.dataset.g));
}

// ---------- paper ----------
export function certificateHtml(name, g, S) {
  const l = weeks(g), best = l.filter((w) => st.isDone(S, w.id)).map((w) => st.peek(S, w.id).sc || 0).filter(Boolean), last = Math.max(0, ...l.map((w) => st.peek(S, w.id).t || 0));
  return `<div class="cert"><h1>The Treehouse School</h1><p>This is to say, with a loud and proud BURP, that</p><div class="who">${esc(name)}</div>` +
    `<p>climbed the whole tree and finished all 36 weeks of</p><h1>${GRADE_NAMES[g]} Math</h1><div class="row9">${[0, 5, 11, 17, 23, 29, 35].map((i) => badge(i, 38)).join('')}</div>` +
      `<p>${best.length} tests beaten${best.length ? `, ${Math.round(best.reduce((a, b) => a + b, 0) / best.length)}% on average` : ''}</p><div class="sig"><span>Professor Burpington</span>` +
        `<span>${last ? new Date(last * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</span></div></div>`;
}
export function reportCard(save, g = Math.max(0, st.schoolOf(save).g)) {
  const S = st.schoolOf(save), list = weeks(g), names = [...new Set(list.map((w) => w.strand))], word = (p) => (p >= 0.9 ? 'Strong' : p >= 0.6 ? 'Growing well' : p > 0 ? 'Started' : 'Not started');
  const std = STANDARDS.filter((s) => s.grade === GRADES[g]).map((s) => [s, st.standing(S, s.code)]);
  const mean = (l) => { const q = l.filter(Boolean); return q.length ? `${Math.round(q.reduce((a, b) => a + b, 0) / q.length)}%` : '-'; }, prog = st.gradeProgress(S, g);
  const rows = names.map((n) => {
    const l = list.filter((w) => w.strand === n).map((w) => st.peek(S, w.id)), did = l.filter((q) => q.s >= st.PASSED && !q.pl), skipped = l.filter((q) => q.pl).length, grow = l.filter((q) => q.grow != null && q.s < st.PASSED).length;
    return `<tr><td>${STRAND[n] || n}</td><td>${did.length} of ${l.length}${skipped ? ` (${skipped} skipped)` : ''}${grow ? ` (${grow} still growing)` : ''}</td><td>${mean(did.map((q) => q.sc))}</td><td>${mean(did.map((q) => q.ow))}</td>` +
      `<td>${word(did.length / l.length)}</td></tr>`;
  }).join('');
  return `<div class="sr"><h1>${esc(save.name)}, ${GRADE_NAMES[g]} math report card</h1><p>The Treehouse School, ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long',
    day: 'numeric' })}. ${prog.done - prog.placed} of 36 weeks finished${prog.placed ? `, ${prog.placed} skipped by the Feed Blip game` : ''}. ${minutes(S, 400)} minutes of school in the last year.</p>` +
      `<table><tr><th>Part of math</th><th>Weeks passed</th><th>Best tests, average</th><th>On the new idea itself</th><th>In a word</th></tr>${rows}</table><h2>Standards</h2><p>${[3, 2, 4, 5, 1,
        0].map((k) => `${st.STANDING[k]}: ${std.filter((x) => x[1] === k).length}`).join('. ')}.</p><table>${std.filter((x) => x[1]).map(([s, k]) => `<tr><td>${s.code}</td><td>${esc(s.plain ||
          s.kid || s.text || s.title || '')}</td><td>${st.STANDING[k]}</td></tr>`).join('') || '<tr><td>Nothing finished yet.</td></tr>'}</table></div>`;
}
const STRAND = { number: 'Counting and place value', facts: 'Number facts', addsub: 'Adding and subtracting', muldiv: 'Multiplying and dividing', fractions: 'Fractions', decimals: 'Decimals',
  measure: 'Measuring', time: 'Time', money: 'Money', geometry: 'Shapes and space', data: 'Graphs and data', algebra: 'Patterns and unknowns' };
export function printNow(html) {
  let e = document.getElementById('printme');
  if (!e) { e = document.createElement('div'); e.id = 'printme'; document.body.append(e); }
  e.innerHTML = html;
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  try { window.print(); } catch { done(); }
  setTimeout(done, 60000);
}
