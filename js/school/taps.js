// taps.js: a finger that is still on its way when the page turns must not count on the next page.
//   const g = guard(root)   g.turned()  a new page is there: touches on the card are not heard for a moment
//                           g.left(button)  this button pressed itself: a late finger on its old place is not heard a little longer
//                           g.born()  new buttons came up under his fingers: they do not listen yet
// A tap that was meant to skip the praise is followed by the next question, so the place of that tap stays deaf a bit longer, too.
const DEAF = 350, LATE = 1600, SKIP = 900; // milliseconds

export function guard(root) {
  let page = -1e9, foot = -1e9, down = 0, at = [0, 0], spot = null, long = LATE, drop = false;
  const over = (r, e) => r && e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20;
  const hear = (e) => {
    if (!e.isTrusted || (e.type === 'click' && !e.detail)) return; // a click made by code or by the Enter key is no finger
    const now = performance.now();
    if (e.type === 'pointerdown') {
      down = now;
      at = [e.clientX, e.clientY];
      drop = !!e.target.closest?.('.sc-card') && (now - page < DEAF || (now - page < long && over(spot, e)) || (now - foot < DEAF && !!e.target.closest('.sc-foot')));
      if (drop) wobble(e.target.closest('button')); else spot = null; // he is on the new page now
    }
    if (!drop && down >= page) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  for (const t of ['pointerdown', 'pointerup', 'click']) root.addEventListener(t, hear, true);
  return {
    turned() {
      const now = performance.now(), ago = now - down;
      if (!spot && ago > 180 && ago < SKIP) { spot = { left: at[0], right: at[0], top: at[1], bottom: at[1] }; long = SKIP; }
      page = now;
    },
    born() { foot = performance.now(); },
    left(button) { spot = button?.getBoundingClientRect() || null; long = LATE; },
  };
}
// "I felt that, but not yet."
export function wobble(e) {
  e?.animate?.([0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'ease-out' });
}
