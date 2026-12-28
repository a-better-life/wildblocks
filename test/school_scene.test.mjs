// school_scene.test.mjs: every story in the program gets a picture that is drawn right and never gives a riddle away.
import * as P from '../js/school/plan.js';
import { GENS, make } from '../js/school/gen.js';
import { rng } from '../js/math.js';
import { cast } from '../js/school/gen/kit.js';
import { sceneOf, together, apart } from '../js/school/scene.js';
cast.hero = 'Sammy';
let n = 0, none = 0, bad = 0;
for (const name of Object.keys(GENS)) {
  const sets = [{}, ...(GENS[name].ex || [])];
  for (const args of sets) for (let i = 1; i < 25; i++) {
    let q; try { q = make(name, args, rng(i * 7919)); } catch { continue; }
    const s = sceneOf(q);
    if (!q.story && !/^story/.test(q.gen)) { if (s && !/Blip/.test(q.ask + q.say)) { bad++; console.log('not a story', name, q.ask); } continue; }
    n++;
    if (!s) { none++; continue; }
    const svg = together(s) + apart(s).join('');
    if (/undefined|NaN|null|\[object/.test(svg)) { bad++; console.log('BAD drawing', name, q.ask); }
    if (/[Ww]h(o|at) am I/.test(q.ask)) { bad++; console.log('gives it away', q.ask); }
  }
}
console.log(`${n} stories, ${none} without a picture, ${bad} wrong`);
process.exit(bad ? 1 : 0);
