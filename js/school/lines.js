// lines.js: everything the Professor and Blip say outside of the lessons. All fixed text, so all of it can have a recorded voice.
// Rules: short, warm, funny, plain. Praise the work and the thinking, never the speed or being smart.
import { spoken } from './gen/kit.js';

export const LINES = {
  hello: ['Good to see you! My brain was getting hungry.', 'You are here! Now school can start.', 'Welcome back to the treehouse!', 'There you are! I saved you the comfy seat.',
    'Hello, hello! I ate a book for breakfast. BURP!'],
  resume: ['Let us go on where we stopped.'],
  words: ['Here is a new word.', 'A new word for your pocket!'],
  together: ['Let us do some together. I help, you think.', 'Now you and me. Team Burp!', 'Together now. Two heads, one big burp.'],
  mine: ['I start, you finish.', 'Watch how I begin. Then it is your turn.'],
  solo: ['Your turn! I will hold my burps and watch.', 'Now you try. The bulb is there if you get stuck.', 'You are ready to try some on your own.'],
  blip: ['Blip tried this one. Uh oh. Can you help him?', 'My nephew Blip got mixed up again. You be the teacher!'],
  story: ['Story Day! I read, you think.', 'Story time! These ones really happened. Almost.'],
  review: ['Old friends are back! Do you still know them?', 'Let us wake up some older ideas.'],
  boss: ['Here comes the boss, and he is hungry! Feed him your answers. No hints today.', 'Boss Test time! Fill up his belly with answers. Take your time.'],
  unit: ['Unit Test! Six weeks of ideas in one go. You have met them all before.'],
  out: ['You know this one already? Show me! 5 questions.'],
  other: ['Here is another way to look at it.', 'Same idea, brand new pictures. Ready?'],
  extra: ['Extra practice! Ten fresh ones, just because you can.'],
  puzzleup: ['A Monster Puzzle! These are for thinking, not for hurrying.'],
  puzzle: ['You cracked it! That one made my brain burp.'],
  puzzleno: ['That is a tough one! Good thinking. It will wait for you on the tree.'],
  watch: ['Watch how I do it.', 'I will show you. Watch!'],
  again: ['Let us look at the tricky ones once more. A new picture helps.'],
  yes: ['Yes!', 'That is it!', 'You got it!', 'Yum! That is right.', 'Exactly right!', 'BURP! I mean, yes!', 'That is the one!', 'Yes! How tasty!', 'Right! I can feel a burp coming.', 'Oh yes!',
    'Perfect landing!', 'Correct! My tummy says thank you.'],
  yesHard: ['You stuck with it and got it!', 'You got unstuck! That is the best part of math.', 'You fixed it yourself. Look at you go!', 'That was a tricky one, and you kept going.',
    'Now you know why it works. That is real learning.'],
  oops: ['Not quite. Look here.', 'Close! Let me show you something.', 'Hmm, not yet. Look at the picture.', 'Good try. Something sneaky happened here.', 'Almost! Watch this.'],
  look: ['Let us look at it together.', 'Let us slow down and look.'],
  walk: ['Let us work it out, step by step.', 'No problem. We do this one together, slowly.'],
  fresh: ['Now a new one, a lot like that one.', 'Here comes its twin. You know the trick now.'],
  like: ['Here is another one like it.'],
  retry: ['Now you try.', 'What do you think now?', 'Go on, give it another try.'],
  next: ['Thank you! Next one.', 'Okay! On we go.', 'Got it. Here is another.', 'Mm hmm. Next!', 'Thanks! Keep going.'],
  yum: ['Chomp! He likes that one.', 'Gulp! Down it goes. Next!', 'Look at that belly! On we go.', 'He ate it whole! Keep feeding him.'],
  passed: ['You did it! You beat the Boss Test! Mega burp time!', 'Boss Test done! You really know this now.'],
  notyet: ['Nice work. A few of these want one more look. I will show you.', 'You got a lot of these. Let us fix the rest together.'],
  tough: ['That was a tough one! I will show you a trick for these.'],
  outyes: ['Well, well! You do know this. Off to the next idea!'],
  outno: ['Good to know! There is something new for you in here after all.'],
  dayend: ['That is it for today. Your brain grew. I heard it!', 'School is out! You worked hard today.', 'All done! I am proud of how you kept going.', 'Done for today! Go tell somebody what you learned.'],
  explain: ['Now you are the teacher. Say it out loud to Blip!'],
  explained: ['What good teaching! Blip is nodding.', 'If you can teach it, you know it.'],
  life: ['Here is a mission for the real world!'],
  lifeyes: ['Mission done! Tell me about it at dinner.'],
  lifelater: ['No hurry. It will wait for you.'],
  joke: ['Psst. Do you want to hear a joke?'],
  sprint: ['Zoom time! Try to beat your own best. Ready?'],
  sprintend: ['Zoom! That was fun to watch.'],
  record: ['A new best! You beat you!'],
  trip: ['Field Trip! The monsters out there want to hear about this.'],
grow: ['We will keep practicing this one in warm-ups. On we go!'],
  warm: ['A little warm-up first! This idea is still growing.'],
  grown: ['Look what grew! This idea is yours now.'],
  tripend: ['You are back! Did the monsters behave?', 'Welcome back! I could hear those burps from here.'],
  need: ['Let us warm up with an older idea first. It makes this one much easier.'],
  bulb: ['Here is a hint.'],
  meet: ['Hello! I am Professor Burpington. I teach math, and I burp when it gets exciting. BURP!'],
  meet2: ['This is my nephew Blip. He gets mixed up a lot. You can help him.'],
  place: ['Blip is hungry, and he only eats answers! Feed him until he burps. Some are easy, and a few are hard on purpose.'],
  'grade?': ['What grade are you in?'],
  placehard: ['That one was a stretch. Good try!', 'Do not worry. I have not taught you that yet.', 'Ooh, that is a tricky one. Thank you for trying.'],
  placeyes: ['You know that one!', 'Ha! Too easy for you.', 'Good. Let us try a bigger one.'],
  placed: ['Now I know just where to start. Let us go!'],
  grade: ['You finished the whole year! Every single week. I need a very big burp for this. BURP!'],
  badge: ['Look! A new piece for your treehouse!', 'Thump! Your treehouse just grew.'],
  cabin: ['The whole treehouse is finished! You built that with your brain!'],
};
export const BLIP = {
  hi: ['Hi! I am Blip!', 'Hi hi hi!'],
  oops: ['Oops! That was me.', 'Oh! I see it now.'],
  thanks: ['Thank you! Now I get it.', 'Ohhh! That makes sense.', 'You are a good teacher!'],
  stuck: ['Is this right? I am not so sure.', 'I think I did it. Did I?'],
  why: ['But why?', 'Can you tell me why?'],
  cheer: ['Woo hoo!', 'Yay! You did it!'],
};
const last = {};
// Picks a line, never the same one twice in a row.
export function line(key, who = 'prof', r = Math.random) {
  const l = (who === 'blip' ? BLIP : LINES)[key], free = l.length > 1 ? l.filter((t) => t !== last[who + key]) : l;
  return (last[who + key] = free[Math.floor(r() * free.length)]);
}

// ---------- names for lines, and the list of everything that can be recorded ----------
// A short name that stays the same as long as the words stay the same.
export function lineId(text, who = 'prof') {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (const c of `${who}|${String(text).trim().replace(/\s+/g, ' ')}`) {
    a = Math.imul(a ^ c.charCodeAt(0), 0x01000193) >>> 0;
    b = Math.imul(b ^ c.charCodeAt(0), 0x5bd1e995) >>> 0;
  }
  return a.toString(36).padStart(7, '0') + (b % 46656).toString(36).padStart(3, '0');
}
// How a line sounds: "4 x 6" is "4 times 6", "3/4" is "three fourths".
export const sayable = (t) => spoken(String(t).replace(/(\d) x (?=\d)/g, '$1 times ').replace(/ [$¢] /g, ' ')).replace(/dollars (bill|coin|note)/g, 'dollar $1').replace(/\d{4,}/g, (d) => (+d).toLocaleString('en-US'));
export const wordLine = (w, means) => `${w[0].toUpperCase() + w.slice(1)} means ${means}.`;

// Every fixed line of a grade: [{ id, who, text, say, pack }]. pack is the week, or 'common' for lines that many weeks share.
// Lines with changing numbers are left out: the browser voice reads those.
export async function allLines(grade) {
  const [{ load, weeks }, { SLIPS }, { OOPS, WHYS }, { make }, { rng }] = await Promise.all([import('./plan.js'), import('./gen/kit.js'), import('./gen/whys.js'), import('./gen.js'), import('./rand.js')]);
  await load(grade);
  const out = new Map(), upper = (t) => (/^[a-z]/.test(t) ? t[0].toUpperCase() + t.slice(1) : t);
  const add = (text, who, pack) => { if (!text || !/[a-z]/i.test(text)) return; const id = lineId(text, who); if (!out.has(id)) out.set(id, { id, who, text, say: sayable(text), pack }); };
  for (const l of Object.values(LINES)) l.forEach((t) => add(t, 'prof', 'common'));
  for (const l of Object.values(BLIP)) l.forEach((t) => add(t, 'blip', 'common'));
  for (const t of Object.values(SLIPS)) add(upper(t), 'prof', 'common');
  add('What did Blip do?', 'prof', 'common');
  const gens = new Map(), note = (g) => g && gens.set(JSON.stringify(g), g);
  for (const w of weeks(grade)) {
    if (!w.hasLesson) continue;
    const say = (t, who = 'prof') => add(t, who, w.id);
    say(w.hook);
    for (const [q, means] of w.words || []) say(wordLine(q, means));
    for (const s of [...w.learn, ...(w.again || [])]) { say(s.say, s.who || 'prof'); say(s.do?.ask); }
    say(w.build.say);
    say(w.explain, 'blip');
    for (const t of [w.big, w.life, w.joke, ...Object.values(w.why || {}).map((q) => q.say)]) say(t);
    [...w.together, ...w.solo, ...w.build.items, ...w.story, ...w.test, w.blip].forEach(note);
  }
  for (const [name, args] of gens.values()) for (const t of steady(make, rng, name, args)) add(t, 'prof', 'common');
  void OOPS; void WHYS;
  return [...out.values()];
}
// Lines a problem maker says again and again, word for word, whatever the numbers are.
function steady(make, rng, name, args) {
  const seen = {}, N = 24;
  for (let i = 0; i < N; i++) {
    let p;
    try { p = make(name, args || {}, rng(i * 97 + 5)); } catch { return []; }
    const l = [p.say, ...p.steps.map((s) => s.say), ...p.slips.map((s) => s.say), ...(p.then?.opts || []).map((o) => o.say)];
    for (const t of new Set(l)) if (t) seen[t] = (seen[t] || 0) + 1;
  }
  return Object.keys(seen).filter((t) => seen[t] >= N / 4);
}
