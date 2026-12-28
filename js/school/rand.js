// rand.js: chance that can be repeated. The same seed always gives the same day.
export { rng } from '../math.js';
export const hashSeed = (t) => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 2147483647; };
