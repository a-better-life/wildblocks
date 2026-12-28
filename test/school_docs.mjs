// Writes js/school/BOARDS.md and js/school/GENS.md from the code, so the notes can never be out of date.
import fs from 'fs';
import { kinds, draw, read, checkSpec } from '../js/school/boards.js';
import { thingNames } from '../js/school/boards/things.js';
import { shapeNames } from '../js/school/boards/shape.js';
const J = (o) => '`' + JSON.stringify(o) + '`';
const WHICH = [
  'counting: pic, tens, where, and dots (a quick look)',
  'sorting and comparing: bins, match',
  'adding: tens, line, bonds, blocks, column, bar',
  'place value: blocks, place, chart',
  'equal groups: groups, array, bar',
  'fractions: fbar, fcircle, cut, line, array (frac)',
  'decimals: blocks (dec), place, line',
  'measuring: ruler, clock, coins, jugs, scale, poly (side lengths)',
  'the equal sign: balance, eq',
  'data: graph, table',
  'shapes: shapes, puzzle, angle, grid, mirror, cubes',
];
let t = `# Boards: the pictures you can touch
Made by \`node test/school_docs.mjs\` from the code. Do not edit by hand.

A **spec** is plain JSON. \`k\` names the kind, the other fields say what is on it. Use it anywhere a \`b\` is asked for.

\`\`\`js
import { board, checkSpec, fits } from './js/school/boards.js';
checkSpec({ k: 'tens', n: 8 });            // [] when it is fine, or a list of what is wrong in plain words
const b = board(element, { k: 'tens', n: 8, loose: 5 });
b.set({ k: 'tens', n: 10, b: 2, loose: 3 }); // same kind: every piece slides to its new place
b.set({ k: 'eq', t: '10 + 3 = 13' });       // other kind: swaps
b.flash('ones');                            // make a part jump (part names below)
b.read(); b.state;                          // what is on it now
b.on((state, spec) => {});                  // called after every touch
b.lock(true); b.type('7'); b.type('back'); b.blanks; b.full; b.destroy();
fits(b.read(), { t: 3, o: 8 });             // true when every named part matches. { any: [..] } allows several, null in a list means "do not care"
\`\`\`

Rules that hold for every kind
1. \`cap\`: a line under the picture (90 letters at most). \`title\`: a line above it. Both draw 3/4 as a stacked fraction, 10^3 with a small raised 3, and □ as an empty box.
2. \`hands\`: leave it out for a picture that is only for show. Give the name of a hands-on way (below), or \`true\` for the first one, and he can touch it.
3. When two learn steps use the same kind, the second one **moves** out of the first. Keep the kind and change one thing: 3 tens 18 ones to 4 tens 8 ones makes ten cubes fly together into a ten.
4. Steps with \`do\`: \`{ "say": "...", "b": <spec with hands>, "do": { "ask": "Make 38", "want": { "t": 3, "o": 8 } } }\`. \`want\` names only the parts of the state that matter.
5. Colours: ${['blue', 'orange', 'green', 'grape', 'pink', 'teal', 'yellow', 'red', 'white', 'grey', 'brown'].join(', ')}.
6. Things: ${thingNames.join(', ')}.
7. Shapes: ${shapeNames.join(', ')}.

Which kind for what
${WHICH.map((l) => `- ${l}`).join('\n')}
`;
for (const k in kinds) {
  const d = kinds[k];
  t += `\n## ${k}\n${d.about}\n\nFields\n${Object.entries(d.fields)
    .map(([f, v]) => `- \`${f}\`: ${v}`)
    .join('\n')}\n`;
  const h = Object.entries(d.hands || {});
  if (h.length) t += `\nHands-on\n${h.map(([f, v]) => `- \`"hands":"${f}"\` ${v}`).join('\n')}\n`;
  t += `\nState: ${d.state}. ${d.parts ? `Parts to flash: ${d.parts}.` : ''}\n\nExamples\n${[d.ex, ...(d.exs || []).slice(0, 5), d.exh]
    .filter(Boolean)
    .map((s) => `- ${J(s)}${s.hands ? ` starts as ${J(read(s))}` : ''}`)
    .join('\n')}\n`;
  for (const s of [d.ex, d.exh]) if (s && checkSpec(s).length) throw new Error(k + checkSpec(s));
  void draw;
}
fs.writeFileSync(new URL('../js/school/BOARDS.md', import.meta.url), t);
console.log('BOARDS.md', t.length);
try {
  const { genDoc } = await import('../js/school/gen.js');
  const g = genDoc();
  fs.writeFileSync(new URL('../js/school/GENS.md', import.meta.url), g);
  console.log('GENS.md', g.length);
} catch (e) {
  console.log('no GENS.md yet:', e.message);
}
