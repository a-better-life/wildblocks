// warm.js: a browser prepares each long pattern the first time it is used. All of them at once would hold the screen for a second or more
// on a tablet, just when he taps "Ask the Professor". So they are used once here, a few at a time, while nothing much is going on.
import { patterns as sums } from './plainly.js';
import { patterns as worries } from './care.js';
import { claims } from './reader.js';
import { screenChild, screenReply, sendsToGrownUp, patterns as gates } from './safety.js';
import { gapIn } from './look.js';

const SLICE = 8, // thousandths of a second of work, then the game goes on
  PAUSE = 50;
let begun = false;
export function warmUp() {
  if (begun) return;
  begun = true;
  const jobs = [
    ...[...sums, ...worries, ...gates].map((r) => () => {
      r.test('1 is 1');
      r.lastIndex = 0;
    }),
    () => screenChild('hello there my friend'),
    () => screenReply('Look at the frame.'),
    () => sendsToGrownUp('Go show Mom.', 0),
    () => claims('3 rows of 5 is 15.'),
    () => gapIn('4 tens make 40.'),
  ];
  const go = () => {
    const end = performance.now() + SLICE;
    while (jobs.length && performance.now() < end) jobs.shift()();
    if (jobs.length) setTimeout(go, PAUSE);
  };
  setTimeout(go, PAUSE);
}
