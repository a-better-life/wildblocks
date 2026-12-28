// juice.js: things that fly across the page. An answer goes into a monster's mouth, a gem goes to the counter. Everything eases, nothing pops.
import { sfx } from '../audio.js';
import { voice } from './voice.js';

export const GEM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l5 7-10 11L2 10z" fill="#38c8f5" stroke="#1c2340" stroke-width="2" stroke-linejoin="round"/><path d="M7 3l5 7 5-7M2 10h20M12 10v11" fill="none" stroke="#1c2340" stroke-width="1.300" stroke-opacity=".45"/><path d="M7.500 5L5 9h4z" fill="#fff" opacity=".75"/></svg>';
export const middle = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Throws a little piece of page from one place to another in a high curve. ends: how big it is at the start, on top and at the end.
export function fly(root, html, from, to, o = {}) {
  const e = document.createElement('div'), ms = (o.ms || 620) * Math.min(1, voice.pace * 2), [a, b, c] = o.sizes || [0.7, 1.15, 0.3], up = o.up ?? 90;
  e.className = `sc-fly ${o.cls || ''}`;
  e.innerHTML = html;
  root.append(e);
  const at = (x, y, s, r = 0) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${r}deg) scale(${s})`, top = Math.min(from[1], to[1]) - up;
  const mx = from[0] + (to[0] - from[0]) * 0.42;
  const go = e.animate([
    { transform: at(...from, a), opacity: 0, easing: 'cubic-bezier(.2,.8,.4,1)' },
    { transform: at(from[0] + (mx - from[0]) * 0.35, from[1] + (top - from[1]) * 0.62, b, -8), opacity: 1, offset: 0.22, easing: 'cubic-bezier(.3,.5,.6,1)' },
    { transform: at(mx, top, b, 6), opacity: 1, offset: 0.52, easing: 'cubic-bezier(.5,0,.8,.6)' },
    { transform: at(...to, c, 20), opacity: 1 },
  ], { duration: calm() ? 1 : ms, delay: o.wait || 0, fill: 'both' });
  return go.finished.then(() => e.remove(), () => e.remove());
}
// Gems to the counter, one after the other. The number goes up when each one lands.
export function gemsTo(root, counter, n, from, total) {
  const to = middle(counter.querySelector('svg')), few = Math.min(4, n), b = counter.querySelector('b'), was = total - n;
  return Promise.all(Array.from({ length: few }, (_, i) => fly(root, GEM, from, to, { cls: 'gem', wait: i * 95, sizes: [0.5, 1.1, 0.62], up: 60 }).then(() => {
    b.textContent = Math.round(was + ((i + 1) / few) * n);
    counter.classList.remove('bump'); void counter.offsetWidth; counter.classList.add('bump');
    sfx('gem', i);
  })));
}
