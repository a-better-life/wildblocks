// Writes every line that can be recorded, one file per grade: node test/school_lines.mjs [folder] [grade]
// [{ id, who: 'prof' | 'blip', text: as printed, say: how it should sound, pack: '2-13' or 'common' }]
// The same common line has the same id in every grade file, so it only has to be recorded once.
import fs from 'fs';
import { allLines } from '../js/school/lines.js';
const dir = process.argv[2] || 'out/voice', only = process.argv[3], all = new Map();
fs.mkdirSync(dir, { recursive: true });
let bad = 0;
for (const g of only ? [+only] : [0, 1, 2, 3, 4, 5]) {
  const l = await allLines(g), common = l.filter((q) => q.pack === 'common').length;
  for (const q of l) {
    const was = all.get(q.id);
    if (was && (was.text !== q.text || was.who !== q.who)) { bad++; console.log('two lines share a name:', was.text, '|', q.text); }
    all.set(q.id, q);
    if (/[<>{}\[\]_=+×÷−□]/.test(q.say)) { bad++; console.log('reads badly:', q.say); }
    if (/\binch(es)? (your|my|his|her|our|their|this|that|front|order|total|a|an|the|it|here|there)\b/.test(q.say) && !/\d+ inch(es)? (a|an|the) (day|week|hour|minute|side)/.test(q.say) && !/\b(in|inches|inch)\b/.test(q.text.replace(/\d in\b/g, ''))) { bad++; console.log('in is not inches:', q.say); }
  }
  fs.writeFileSync(`${dir}/lines_g${g}.json`, JSON.stringify(l, null, 1));
  console.log(`grade ${g}: ${l.length} lines (${common} common), ${l.reduce((a, q) => a + q.say.length, 0)} letters`);
}
const every = [...all.values()];
console.log(`${every.length} different lines, ${every.reduce((a, q) => a + q.say.length, 0)} letters, ${bad} problems`);
process.exit(bad ? 1 : 0);
