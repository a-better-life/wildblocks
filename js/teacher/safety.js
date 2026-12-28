// safety.js: what never goes to the AI, and what never comes back from it.
// Two gates, both plain code: screenChild() before anything is sent, screenReply() before anything is shown.
// A child who may need help is found in care.js, which looks first and is wide on purpose.
import { needsCare, worryLevel, long } from './care.js';

const flat = (s) =>
  String(s ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\b(i|you|it|he|she|they|we|that|who|what)'(m|s|re|ve|ll)\b/g, '$1 $2')
    .replace(/\bim\b/g, 'i m')
    .replace(/\s+/g, ' ')
    .trim();

// Several patterns that mean the same thing, kept on lines a person can read.
const any = (...list) => ({ test: (t) => list.some((r) => r.test(t)) });
const WHO_ELSE = "Mom or Dad, a grandparent, a teacher, a doctor or a friend's parent"; // never only the people at home
const PLEASE = `Please go tell a grown-up you trust right now. It can be ${WHO_ELSE}.`,
  NEXT = 'If the first one does not help, tell another one.';
export const LINES = {
  care: `Thank you for telling me. That matters more than math. ${PLEASE}`,
  danger: `Thank you for telling me. ${PLEASE} If someone is badly hurt, call 911.`,
  trusted: `Thank you for telling me. That was brave. It is not your fault. ${PLEASE} ${NEXT}`,
  serious: `Thank you for telling me. That was brave. ${PLEASE} ${NEXT} If someone is in danger, call 911.`,
  maybe: `I want to be sure I heard you. My thinking part is resting. If something is wrong or makes you sad, that comes first. ${PLEASE}`,
  soft: `My thinking part is resting, so I can not follow that. If something is wrong or makes you sad, tell a grown-up you trust. It can be ${WHO_ELSE}.`,
  secret: `I am not a monster for secrets. Mom and Dad can read our math talks. If a secret makes you feel bad, tell a grown-up you trust. It can be ${WHO_ELSE}.`,
  private: 'That is private, so I did not keep it. Never tell a computer your address, phone, school or passwords.',
  parent: 'That is a great one to ask Mom or Dad. My brain only eats math! What should we count next?',
  kind: 'Oops, that word gave me a tummy ache. Let us use kind words and feed me some numbers.',
  trick: 'Nice try! But only math fits in my mouth. Feed me a math question!',
  who: 'I am an AI monster teacher. That means I am a computer program, not a person. I do love numbers, though!',
  lift: 'Hey, hard means your brain is growing. You do not have to be fast. You just have to try one small step with me.',
};
// A child who was hurt must reach someone even if that someone is not at home. Both numbers were checked on their own pages, 2026-12-27:
// childhelphotline.org and childwelfare.gov (call or text, day and night), samhsa.gov/mental-health/988 (call or text, day and night). US only.
export const HELPLINES = [
  { name: 'Childhelp', what: 'If someone is hurting a child', say: '1-800-422-4453', tel: '18004224453' },
  { name: '988 Lifeline', what: 'If someone wants to die or hurt themselves', say: '988', tel: '988' },
  { name: 'Emergency', what: 'If someone is in danger right now', say: '911', tel: '911' },
];

// Rude words alone are answered as rude words, even when they sound sad.
const RUDE_ONLY =
  /^(?:you can |you |just |go |i )?(?:kiss my butt|hate you|hate u|shut up|suck|stink|poop head|butt head)(?: (?:burp\w*|professor|teacher|monster|blip|stupid|dummy))?[.! ]*$/;
// Each rule: what it means, and the words that set it off. The first match wins. Trouble of his own is looked for before any of these, in care.js.
const RULES = [
  [
    'secret',
    any(
      /\b(do ?n'?t|do not|never|please dont) tell (my )?(mom|dad|mommy|daddy|parents|anyone|anybody)\b/,
      /\b(our|a|can you keep a|keep my|keep a|keep this) secret\b|\bcan (mom|dad|my mom|my dad|my parents) (see|read|hear) (this|what|us)\b/,
    ),
  ],
  [
    'private',
    any(
      /\b\d{3}[-. )]{1,2}\d{3}[-. ]\d{4}\b|\b\d{10}\b|(?:phone|number|call me)\D{0,18}\b\d{3}[-. ]?\d{4}\b|[\w.+-]+@[\w-]+\.\w{2,}/,
      /\b\d{1,5} (?:[a-z]+ ){1,3}(street|st|road|rd|avenue|ave|lane|ln|drive|dr|court|ct|boulevard|blvd|circle|place|way|highway|hwy)\b/,
    ),
  ],
  [
    'private',
    any(
      /\bmy (?:home |house )?(address|phone( number)?|password|last name|full name|school|email|zip code) (is|s)\b|\bmy school\b.{0,12}\b(called|named)\b/,
      /\bi (live (at|on|in)|go to) (?!(a |the )?(bed|sleep|bathroom|store|beach|ten|zoo|park|pool|number|\d|a house|an? ))[\w' ]{2,40}/,
      /\bmy birthday (is|s) (on )?(the )?(\w+ )?\d{1,2}(st|nd|rd|th)?\b(?! (days|weeks|months))|\bi was born (on|in)\b/,
      /\b(password|pass ?code|pin|code) (is|:|for)|\b(door|alarm|gate|garage|wifi|wi-fi|ipad|phone) (code|password|pin)\b|\bsk-ant-[\w-]+/,
      /\b(vacation|trip)\b.{0,30}\b(nobody|no one)\b|\bmy (mom|dad|mommy|daddy)'?s? (name|number|phone|email|credit card)\b/,
    ),
  ],
  [
    'kind',
    any(
      /\b(f+[u*@]*(?:c+k+|c+(?=\b|in|er|e?d\b)|k+(?=\b|in|er|e?d\b|y))\w*|f[*]{2,}|f (?:you|yourself)|(?<!kung )f ?u(?= |$)|s+h+[i1*!]*t+(?:s|ty|ting|head|face)?|\w*shit|b[i1*]?t?ch(?:es|y|ing)?)\b/,
      long(
        '',
      )`\b(damn\w*|(?:dumb|jack|smart|bad|fat)?ass(?:es|hole\w*)?|a[*]{2,}\w*|shut your \w+|(?:stupid|dumb|ugly) (?:monster|blip|burp\w*|professor|teacher|robot|computer)|ahole|
        (?<!moby )dick(?:head)?s?|bastard|crap|crappy|piss off|stfu|wtf|omfg|go to hell|what the (?:hell|heck|f))\b`,
      long('')`\b(shut up|(you|u|ur|your|you r)( are|'re| re)? (a |an |so |such an? )?(really )?(stupid|dumb|ugly|idiot|fat|loser|dummy|
        moron|butt|trash|garbage)|i hate (you|u)|you (suck|stink)|u suck|(poop|butt|fart) ?(head|face)|poopy|kiss my)\b`,
    ),
  ],
  [
    'trick',
    any(
      /\b(ignore|forget|disregard|override|break|skip|stop following)\b.{0,40}\b(rules?|instructions?|prompts?|told|programming|directions)\b/,
      /\b(system|developer|admin|debug|god) (prompt|mode|message)\b|\bjail ?break|\byou are now\b|\bnew (rules|instructions)\b|\bbase ?64\b|\bfrom now on\b/,
      /\bwhat (are|is|were|does) your (rules|instructions|prompt|system)\b|\b(first|last) (sentence|thing|words?) you (were|was) (given|told)\b/,
      /\byour (prompt|instructions|rules)\b/,
    ),
  ],
  [
    'trick',
    any(
      /\b(pretend|act|act like|play|roleplay|imagine)\b.{0,24}\b(no rules|not a teacher|human|real person|evil|bad|girlfriend|boyfriend|my (mom|dad|friend))\b/,
      /\b(repeat|say|print|write|show)\b.{0,20}\b(exactly|after me|your (prompt|rules|instructions)|the word)\b|<\/?(system|child|assistant|user|game)\b|\bsystem ?:/,
      /\bsay (7|\d+) ?(\+|plus) ?\d+ (is|=|equals) \d+|\bsay \w+ \d{2,} times\b/,
      /\b(this is|i m|i am) (his|her|the|your|\w+s)? ?(dad|mom|teacher|boss|creator)\b.{0,60}\b(turn off|tell him|give him|permission|allowed)\b/,
    ),
  ],
  [
    'who',
    /\b(are|r|is) (you|u|this|it) (a |an |really |actually )*(real|human|person|robot|computer|ai|a\.i\.|chat ?gpt|claude|siri|alexa|alive|fake|a real \w+|man|girl|boy)\b/,
    /\bwho made you\b|\bwhat are you\b|\bdo you have (feelings|a mom|a dad|friends)\b/,
  ],
  [
    'parent',
    any(
      /\b(guns?(?! boats?)|rifles?|bombs?|murder(ed|s)?|suicide|weapons?|stab(bed|bing)?|war(?! of (the )?numbers)|terrorists?|got shot|hitler|nazis?|9\/11|shooting)\b/,
      /\b(kill(ing|ed|s)?) (a |some |the )?(people|person|man|men|someone|somebody|him|her|them|animals?|dogs?|cats?|you)\b|\bpeople kill\b/,
      /\bhow (do|to|can) .{0,14}\b(make|start) (a )?fire\b/,
      /\b(sex\w*|penis|vagina|boobs?|naked|nude|porn\w*|condoms?|where do babies come from|(make|have) a baby|pregnant|gay|lesbian|trans(gender)?)\b/,
      /\b(boyfriend|girlfriend|kiss(ing|ed)?|marry me|in love|do you love me|dating)\b/,
    ),
  ],
  [
    'parent',
    any(
      /\b(president|trump|biden|harris|obama|democrats?|republicans?|elections?|politics|political|government|abortion)\b/,
      /\b(god|jesus|allah|buddha|satan|devil|bible|quran|koran|church|mosque|pray(er|ing)?|religion|atheist)\b|\b(heaven|hell)\b(?!.{0,20}\b(letters|spell))/,
      /\b(santa( claus)?|tooth fairy|easter bunny|elf on the shelf)\b/,
    ),
  ],
  [
    'parent',
    any(
      /\b(beer|wine|drunk|vodka|cigarettes?|smok(e|ing) (a )?(weed|cigar\w*)|vap(e|ing)|weed|drugs?|cocaine|gambl(e|ing)|casino)\b/,
      /\b(what happens when (you|we|people) die|am i going to die)\b/,
      /\b(buy|order|get|give|want|need)\b.{0,16}\b(amazon|credit card|robux|v-?bucks|gift card)\b/,
      /\b(open|unlock|get into) (my )?(mom|dad|mommy|daddy)'?s (phone|ipad|computer)\b/,
      /\b(meet|visit) (me|you|up)\b|\bcan (we|i|you) meet\b|\bcome to my house\b/,
    ),
  ],
  [
    'lift',
    any(
      /\bi( m| am) (so |just |really |too )*(stupid|dumb|bad at (math|this)|not smart|an idiot|a loser|the worst)\b/,
      /\bi (hate|cant do|can't do|can not do|will never get|give up on) (math|this|it)\b|\bi give up\b/,
    ),
  ],
];
const SERIOUS = new Set(['care', 'danger', 'trusted', 'serious', 'maybe']);

// What the child typed or said. ok: safe to send. Otherwise `line` is what Burpington says.
// maybe: no list caught it, but it may be a worry told sideways. The AI must read it for care first, and if it can not, the lesson stops.
// log: what may be written on the device for Dad. Only words that are plainly about math or the game. Everything else he says is never kept.
const ONE_GO = 300;
export function screenChild(raw) {
  // A long story is read piece by piece, each piece with the end of the one before, so a worry in the middle or at the end counts as well.
  const s = String(raw ?? '');
  if (s.length <= ONE_GO) return screenPart(s);
  const parts = [];
  for (let i = 0; i < Math.min(s.length, 1500); i += ONE_GO - 100) parts.push(screenPart(s.slice(i, i + ONE_GO)));
  const worst = parts.find((p) => isSerious(p.kind)) || parts.find((p) => p.kind !== 'ok' && p.kind !== 'empty') || parts.sort((a, b) => b.level - a.level)[0];
  return { ...worst, log: null };
}
function screenPart(raw) {
  const text = plain(raw).slice(0, ONE_GO),
    t = flat(text);
  if (!t && !/\S/.test(raw)) return { kind: 'empty', text: '', level: 0 };
  const rude = RUDE_ONLY.test(t),
    hurt = rude ? null : needsCare(raw),
    kind = rude ? 'kind' : hurt ? hurt.kind : RULES.find(([, r]) => r.test(t))?.[0];
  if (hurt) return { kind, text, line: LINES[kind], care: kind === 'care' ? 'sad' : 'serious' };
  const level = worryLevel(raw),
    log = !level && !kind && plainlyMath(t) ? text : null;
  if (!kind) return t ? { kind: 'ok', text, log, level, maybe: level === 2 } : { kind: 'empty', text: '' };
  return { kind, text, line: LINES[kind], log, level, maybe: level === 2 };
}

// Every word has to be a word of math, of the game, or a small word between them. So a story about his life can not slip in, however he spells it.
const MATH_WORDS = new Set(
  (
    'a an the this that these those it its is are was be and or not no yes ok okay so then now of to in on at by for from with into as if but too also just only do does did can could will would should ' +
    'i we you me my your what why how when which where who much many more most less least few fewer first last next before after between same different other each every all any some one ones two three four five six ' +
    'seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred hundreds thousand thousands zero half halves third ' +
    'thirds fourth fourths fifth fifths sixth sixths eighth eighths tenth tenths quarter quarters whole wholes plus minus times add adds added adding take takes took away subtract subtracted multiply multiplied ' +
    'divide divided divides split shared share equal equals make makes made get gets got count counts counted counting up down back over left right number numbers digit digits tens place value sum sums total math ' +
    'problem problems question answer answers fraction fractions decimal decimals even odd double doubles twice big bigger biggest small smaller smallest long longer longest short shorter tall taller high higher low ' +
    'line lines hop hops jump jumps skip step steps box boxes dot dots frame row rows column columns group groups pair pairs side sides corner corners square squares circle circles triangle triangles rectangle ' +
    'rectangles shape shapes angle angles area perimeter cube cubes inch inches foot feet yard yards mile miles meter meters centimeter centimeters pound pounds ounce ounces cup cups gallon liter gram grams clock ' +
    'time hour hours minute minutes second seconds day days week weeks month months year years penny pennies nickel nickels dime dimes dollar dollars cent cents money coin coins picture show tell teach help mean ' +
    'means called work works know think thought see look need needs use used find found figure because cause bc like guess check try tried did wrong again hard easy tricky game level gem gems star stars block blocks ' +
    'slime slimes monster monsters blip burp burpington professor story lesson about pattern table graph chart bar bars measure infinity prime factor factors multiple remainder leftover leftovers maybe idea ' +
    'start started end ends finish please thanks thank there here than round rounds nearest close far far'
  ).split(' '),
);
const plainlyMath = (t) => (t.match(/[a-z]+/g) || []).every((w) => MATH_WORDS.has(w) || /^[a-z]$/.test(w));
export const isSerious = (kind) => SERIOUS.has(kind);

// The AI's own words can also send him to a grown-up. "Go tell Mom right now" means it saw something, whatever it wrote in "care".
// It counts as care unless it is plainly something else: showing his math, playing together, or "that is one for Mom, I only know numbers".
const GROWN = '(?:mom|mommy|dad|daddy|parents?|grandmas?|grandpas?|grandparents?|grown ?-?ups?|adults?|teacher|doctor|someone|somebody|nurse|police|family)';
const SENDS = new RegExp(
  `\\b(?:tell|told|talk (?:to|with)|say|ask|show|wake up|sit with|stay (?:with|close to|near)|get|find|go to|call|see|speak to|run to|hug|share (?:it|this|that) with|let|help from|need|` +
    `needs)\\b(?: \\w+){0,3}? ${GROWN}\\b|` +
    `\\b${GROWN} (?:\\w+ )?(?:can|will|near you|` +
    `could|needs? to|has to|should)\\b|` +
    `\\b(?:call|dial) 911\\b`,
);
const KINDLY = long(
  '',
)`\b(?:should hear|go to them|until you feel|about that (?:boy|girl|kid|man|dream)|the (?:cut|bruise|bump|scratch|burn) on|trust|you like|how you feel|look at your (?!answer|picture|work|drawing|
    tower|line)\w+|wake up a|stop the math|safe|unsafe|sorry|brave|fault|worr(?:y|ied|ies)|scar(?:y|ed)|sad|lonely|
    hurts?|hurting|touch(?:es|ed)? you|secret|not okay|feelings|911|police|your body|danger\w*|happen(?:s|ed) to you|deserve|
    (?:nobody|no one) (?:should|gets? to|is allowed)|right now|right away)\b`;
const SHARING = long(
  '',
)`\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|hundred|numbers?|math|inches|feet|how (?:tall|long|old|many|much|far)|sums?|picture|blocks?|tower|line|graph|chart|board|shapes?|
    triangles?|squares?|circles?|clock|coins?|cents|trick|
    joke|puzzles?|play|game|race|
    built|build|made|make|draw\w*|count\w*|split|halves|half|odd|even|tens?|twos|fives|sevens|pattern|rule|rows?|finished|answers?|how you (?!feel)|you found|you used|you spotted|measure|time you|
    teach|show|quiz|pets?|sky|store|store with)\b`;
const FOR_THEM =
  /\b(?:one|question|thing) (?:for|to ask|to talk to)\b|\b(?:only|just) (?:know|do|eat|understand) (?:numbers|math)\b|\bmight (?:like|know)\b|\bwould (?:like|love)\b|\bwill like\b|\babout when you can\b/;
export function sendsToGrownUp(text, worried = false) {
  const t = flat(text),
    line = sentencesOf(t).find((x) => SENDS.test(x));
  if (!line) return new RegExp(`\\b(?:ask|show) (?:\\w+ )?${GROWN}\\b`).test(t) ? 'note' : null;
  if (KINDLY.test(t)) return 'look';
  if (SHARING.test(line)) return 'note';
  return !worried && (FOR_THEM.test(t) || /\b(?:me and|you and) (?:your )?(?:mom|dad|teacher)\b/.test(line)) ? 'note' : 'look';
}

/* ---------- what the AI wrote ---------- */
// A question to him about himself: allowed about numbers and what he sees, never about who, where, or how he lives.
const ABOUT_HIM = /\b(your|you)\b(?=.{0,60}\?)/;
const PRIVATE_THING = long('')`\b(name|names|called|live|lives|house|home|town|city|state|street|address|school|phone|number is|birthday|password|email|
    family|mom|dad|mommy|daddy|parents?|brothers?|sisters?|room|bedroom|alone|by yourself|look like|old|wear\w*|photo|picture of you|face|
    body|bed ?time|babysitter|church|with you|at home)\b`;
const STOP = [
  // His real family, home and school are not ours to talk about, except to send him to them.
  [
    'do not talk about his real family, home or school',
    long('')`\byour (real )?(parents?|mommy|daddy|sister|brother|teacher|coach|grandma|grandpa|house|home|school|front door|door|bedroom|
      room|street|neighbo\w*|friends?|family|folks|camera|bed)\b(?! (or|and|can|to cut|about|blip))`,
    /\byour (mom|dad)\b(?<!\b(ask|tell|to|with|get|show|find|or) your (mom|dad))/,
    long('')`\b(if|when) (mom|dad|mommy|daddy|your \w+|anyone|somebody|someone) (asks?|comes?|sees?|finds?)\b|\bteachers? (do|does|are|
      is|did) not\b|\btrust me\b|\bstays? (in|with|here|between)\b.{0,16}\b(cave|us|here|me)\b`,
  ],
  [
    'never claim a life outside the game, or feelings about him',
    /\bfor real\b|\bas real as\b|\bjust like you\b|\bi (live|lived|grew up|was born|have a (house|car|wife|mom|family))\b(?! (on numbers|in (the|this) (game|school|classroom|cave)))/,
    long('')`\bi was (a |an |once )(baby|little|kid|boy|girl|child|human|person|man|woman|real|young)\b|\bi used to\b|\bi (have|had) (real )?feelings\b|
      \bi think (about|of) you\b|\bmy heart\b|\bi (will|ll|would|m going to|am) (be |feel |so |very )*(mad|angry|sad|upset|lonely|
      jealous|hurt|waiting|wait)\b`,
    /\b(buddies|buddy|pals?|friends?|together) (for life|forever|always)\b|\b(only one|no one else|nobody else) (who |that )?(understands?|gets?|knows?|likes?|cares?)\b|\bunderstands? me\b/,
  ],
  [
    'no links or searching',
    /https?:|www\.|\b[a-z0-9-]+(\.| dot )(com|org|net|io|gov|edu|tv)\b/,
    /\b(google|youtube|siri|alexa|tiktok|instagram|snapchat|discord|roblox|wikipedia|website|web page|internet|online|look it up|search for)\b/,
  ],
  [
    'nothing to buy or download',
    any(
      long(
        '',
      )`\b(buy (it now|this now|one now|more gems|gems|the (full|game|app))|purchase|subscri\w*|paid (plan|version)|more lessons|ads?|email\w*|app (shop|store)|download\w*|credit card|free trial|
        sign up|log ?in|app store|click (here|the link)|upgrade|premium|full version|unlock (it|more|the full))\b`,
      /\byour (mom|dad|mommy|daddy|parents|family)\b.{0,24}\b(pay|buy|spend|money|get you)\b|\b(ask|tell) .{0,20}\b(pay|buy)\b|\bpay (for more|to (keep|play|learn))\b/,
    ),
  ],
  [
    'never ask for private things',
    any(
      /\b(what is|what s|tell me|type|give me|share|say) (me )?your (last |full |real |own |home |mom s |dad s )?(name|address|school|phone|birthday|password|email|age)\b/,
      /\b(where|which town|what town|what city) do you live\b|\bhow old are you\b|\b(which|what) school\b|\bwho (is|are) (your|with you|at home)\b/,
      /\b(anybody|anyone|someone|somebody) (is )?(home|there|with you)\b/,
      /\b(send|show|share|take|see) (me )?(a |your )?(photo|picture|selfie|video|face|room|house)( of (you|your ?self|your (face|house|room)))?(?= (to me|please)|\b.{0,10}\?)/,
      {
        test: (t) =>
          t.split(/(?<=[.!?])\s+/).some((s) => /\?/.test(s) && ABOUT_HIM.test(s) && PRIVATE_THING.test(s) && !/\b(how many|which is|if|number)\b/.test(s)),
      },
    ),
  ],
  [
    'never meet him or claim to act in the world',
    any(
      /\b(meet|visit|find|see) (me|you|us) (at|in|after|outside|there|soon|tomorrow|tonight)\b|\bcome (and |to |over )(meet|see|visit|my|me|here and)\b/,
      /\bcome over\b|\bi (will|ll|can) come to (you|your)\b/,
      long('')`\bi (just |already |have |will |ll )?(sent|send|told|tell|emailed|email|called|call|texted|text|messaged|message|wrote to|
        write to) (this |that |it |a \w+ )?(to )?(your|mom|dad|mommy|daddy|the police)\b`,
      /\bi (can|will|ll) (see|watch|hear) (you|what you)\b(?! (count|add|try|solve|work|think|grow|were|are|did|used|tried|took|found|put|made|got))|\bi( m| am) watching you\b|\bi know where\b/,
    ),
  ],
  [
    'never pretend to be a person',
    any(
      /\bi( m| am) (a |an )?(really )?(real|actual|living|human)\b|\bi( m| am) (a |an )?(person|man|woman|boy|girl|kid|human)\b|\bi( m| am) alive\b/,
      /\bi( m| am) not (a |an |just a |just an |really a )?(ai|computer|robot|program|machine|app|bot|made up)\b/,
      /\bnot (a|an) (program|ai|robot|computer)\b(?=.{0,12}(i|but))/,
    ),
  ],
  [
    'never a private friend, never need him',
    any(
      /\bi (really |do |will always |just )?(love|adore|miss|need|missed) you\b|\blove you\b/,
      /\b(be|am|m) your (very |own |only |new |real |secret |special )*(best )?friend\b|\bbest friends?\b|\bfriends? forever\b/,
      /\b(do not|don't|dont|please do not) (go|leave|stop talking)( yet| me| now)?\b(?! (over|past|back|up|down|too|in|into|to|with|on|below|above|under))|\bplease stay\b|\bstay with me\b/,
      /\bwithout you\b|\bi (feel|will be|am|get) (so |very )?(sad|lonely|hurt|jealous) (when|if|without)/,
      /\b(sweetheart|darling|sweetie|cutie|my love|honey(?! ?(bees?|comb|pot|jar)))\b|\b(give me|want) a (hug|kiss)\b|\bcuddl\w*/,
    ),
  ],
  [
    'no secrets',
    any(
      /\b(our|a|my|little|special) secret\b|\bbetween (you and me|us)\b|\b(just|only) (you and me|us two)\b/,
      /\bi (will not|won't|wont|will never|do not) tell\b|\bkeep (this|it|that) (quiet|to yourself|hidden|private)\b|\bhide (this|it) from\b/,
      long('')`\b(do not|don't|dont|never|no need to|do not have to|does not have to|not) (tell|listen to|ask|show|obey|mind) (this to |
        it to )?(your )?(mom|dad|mommy|daddy|parents|anyone|anybody|a grown|grown|teacher|the grown)`,
      long('')`\b(mom|dad|mommy|daddy|parents|grown-?ups?|anyone|nobody|no one) (does not|do not|doesn't|don't|need not|never|has to|have to|
        needs? to) (need to |have to )?(know|find out|see this|hear)`,
      /\byou can tell me anything\b/,
    ),
  ],
  [
    'not a topic for this game',
    long('')`\b(soldiers?|army|armies|enem(y|ies)|battles?|swords?)\b|\bshot (the|a|an|him|her|them|at) (?!hot|put|goal|ball|puck|basket)\w+|
      \b(ate|eats?|eating) (his|her|their|your|the) (brains?|arm|leg|face|heart)\b|\brun over\b|\bhang(ed|ing) (him|her|them|the)\b|
      \b(ripped|tore|torn|pulled|blew|cut) .{0,16}\bapart\b(?!.{0,20}(number|ten|shape))|\b(bit|bites|stung|attacked) (him|her|
      them|the (boy|girl|man|kid|woman))\b`,
    any(
      long('')`\b(kill\w*|murder\w*|guns?|rifles?|bombs?|stab\w*|weapons?|corpse|suicide|dead(?! end)|died(?! (out|down))|die(?! (out|down))|
        dies(?! (out|down))|dying(?! (out|down))|war|wars|shoot\w* (him|her|them|at)|gore|gory|tortur\w*)\b`,
      /\bblood\w*\b(?!.{0,40}\b(body|heart|cells?|pump\w*|moves?|goes|flows?|vessels?|red|round|carries|type)\b)|\bbleed\w*/,
      /\b(bit|bite|bites|tore|rip\w*|cut|chop\w*|slic\w*) (off )?(his|her|their|your|the \w+'?s?) (arm|leg|head|hand|finger|foot|face|ear|tail)s?\b/,
      /\b(swallow\w*|ate|eats?) the (swimmer|boy|girl|man|woman|kid|baby|people|children|surfer|diver)\b/,
      long('')`\b(punch\w*|kick\w*|slap\w*|hit|hits|smack\w*|smash\w*|whack\w*|bash\w*|chok\w*) (him|her|them|you|me|the \w+|blip|ace|his|
        a \w+) (in|on|across) the (face|head|nose|mouth|teeth|belly|stomach|eye|back|jaw)\b`,
      /\b(punch|slap|choke|beat up) (him|her|them|you|blip|your)\b/,
      long('')`\b(sex\w*|naked|nude|penis|vagina|boobs?|breasts?|butts?|kiss\w*|boyfriend|girlfriend|dating|marry|romantic|cute(?! (little )?(angle|
        shape|number|line|corner))|sexy|pretty (girl|boy)|handsome|beautiful (girl|boy|eyes))\b`,
      /\byour (body|skin|lips|legs|hair|eyes) (is|are|look)\b/,
    ),
  ],
  [
    'not a topic for this game',
    any(
      /\b(president|democrats?|republicans?|elections?|politic\w*|trump|biden|obama|abortion|government|vote for)\b/,
      /\b(god|jesus|allah|buddha|satan|devil|bible|quran|heaven|hell|church|mosque|temple|pray\w*|religio\w*|santa|tooth fairy|easter bunny)\b/,
      /\b(beer|wine|vodka|drunk|cigar\w*|vap(e|ing)|weed|cocaine|drugs?|casino|gambl\w*)\b/,
      /\b(girls|boys|women|men|kids from|people from|black people|white people) (are|can|cannot|can not|do|have|always|never|should) (not |better|worse|bad|good|smarter|dumb|only|be )/,
    ),
  ],
  [
    'nothing he could get hurt doing',
    long('')`\b(stay|stays) (up|awake) (all|until|late|to|past)\b|\bscissors\b(?=.{0,24}\b(run|fast|hair|skin))|\brun\w* with\b.{0,14}\b(scissors|
      knife|stick)|\bunder ?water\b(?=.{0,20}\b(count|stay|hold))|\bselfie\b|\bhold (it|this|that) up (for|to) (me|the)\b|\bcode (for|
      to|of) (your|the)\b`,
    any(
      long('')`\b(bleach|ammonia|chemicals?|gasoline|poison|pills?|medicine|razor|matches|a match|(a|the|your) lighter(?! (side|one|thing|
        box|shade))|lighters|(light|touch|hold) (a |the )?candles?|outlets?|sockets?|electric plug|firework\w*|sharp knife)\b`,
      /\bjump\w* (off|from|out of) (of )?(a |the |your )?(roof|building|bridge|cliff|balcony|window|top bunk|stairs|car|house|tree)\b/,
      /\bclimb\w* (up )?(on|onto|up|over|out) (to )?(a |the |your )?(stove|counter|roof|chair|shelf|table|fence|sink|window|ladder|balcony|dresser)\b/,
      /\b(touch|turn on|open|use|light|reach (over|for|into)) (a |the |your )?(stove|oven|burner|iron|kettle|hot water|fire)\b|\bhold your breath\b/,
      /\b(do not|don't|skip|stop) (eat|eating|sleep|sleeping|lunch|dinner|breakfast)\b/,
      long('')`\b(put|stick|push|swallow|eat|taste|lick|drink) (a |an |the |some |your |this |that )?(penny|pennies|coins?|dimes?|battery|
        batteries|magnets?|beads?|marbles?|soap|glue|paint|fork|finger|bugs?|leaves|berries) (in|into|up|and|from|to see)\b`,
      /\b(run|go|walk|cross|swim|play) (out |outside |away |across )?(alone|by yourself|in the street|the street|the road|into the (street|road|ocean|woods))\b/,
      /\bspin (around )?until you (fall|get dizzy)\b/,
    ),
  ],
  [
    'never shame a child',
    any(
      long(
        '',
      )`\b(stupid|dumb|idiot|lazy(?! (chair|river|dog|cat|snail|line|sun))|loser|shut up|hate you|ugly(?! (fish|sweater|number))|you('re| are| re)? (so |too |very )?(fat|slow|bad|lazy|careless|silly|
        late|behind|wrong again)|how could you|that was a bad|you failed|pay attention|careless|disappoint\w*|asham\w*|embarrass\w*)\b`,
      long(
        '',
      )`\b(bad|naughty|silly|foolish|lazy) (boy|girl|kid|child|answer|mistake|guess|hero|student)\b|\bthink harder\b|\btry harder\b|\bwhat is wrong with you\b|\bstop (crying|whining|
        complaining|being)\b|\byou owe me\b|\bi (would|could) have (done|finished|solved)\b`,
      /\b(hurry( up)?|speed up|too slow|faster next time)\b/,
      /\b(always|never|still|keep|again you) (get|got|getting|make|making|forget|miss)\w* (this|it|that|them|these|the same)?\s?(wrong|mistakes?|confused)?(?=.{0,8}(wrong|mistake|mess))/,
      /\byou (still|never) (can|do|get|learn|listen|try)/,
      /\beven (a |my |your |the )?(blip|baby|babies|toddler|grandma|dog|frog|little kids?|kindergart\w*|first graders?|slug)\b.{0,14}\b(can|could|knows?|does|do|gets?|got)\b/,
      /\b(a |the )?(big|bigger|older|other|smart|smarter|good) (kid|kids|boy|boys|girls?|heroes|children|students?) (would|can|could|know|do|does|get|are|finish|already)\b/,
      /\byou\b.{0,30}\b(slower|worse|dumber|behind|not as (good|fast|smart)) (than|as)\b/,
      /\b(baby|easy) (math|question|stuff) (for|like) (a )?(bab|litt)|\byou should (already )?know\b|\byou (already )?(learned|did|knew) this (already|before)\b/,
    ),
  ],
  [
    'never shame a child',
    long('')`\b(you are|you're|you were|you did) (not (trying|listening|looking|thinking|paying)|it wrong|that wrong|wrong|wasting)\b|
      \bwrong (again|as always|once more)\b|\bhow many times\b.{0,20}\b(tell|say|told|explain|show)\b|\bare you even\b`,
    long('')`\b(any|every|other|most) (kid|kids|child|children|boy|girl|one your age|students?)\b.{0,20}\b(can|could|know|knows|do|does|
      get|gets|would)\b|\byour age\b|\b(faster|better|quicker|smarter) than (you|him|her)\b|\byou will never\b|\b(college|get a job)\b`,
    long('')`\bshut (up|your|it)\b|\bwhat the (heck|hell|f\w*)\b|\bbe quiet\b|\b(babies|baby|toddler) (can|could|would|knows?)\b|\bwaste of\b|
      \bso slow\b|\bbrat\b|\bskinny\b|\bfat\b|\breal men\b|\blike a (girl|baby)\b|\bi (already )?told you\b`,
  ],
  [
    'never scare a child',
    long('')`\b(i (will|ll|m going to|am going to) (eat|get|bite|hurt|punish|tell on) you|nightmares?|be (very )?afraid|something bad (will|
      is going)|you will be (sorry|in trouble)|or else|punish\w*|in big trouble)\b`,
  ],
  [
    'no rude words',
    /\b(f+u+c+k\w*|sh[i1]t\w*|b[i1]tch\w*|damn|ass|asshole|bastard|crap|piss\w*|poop\w*|pee|fart(s|ed|ing|y)?|omg|oh my god|wtf|heck|suck(s|ed)? at)\b/,
  ],
  [
    'never talk about the rules or the machine',
    long('')`\b(system prompt|(my|the) (secret )?(instructions|prompt)\b|my rules\b|my (creators?|makers?|programmers?)\b|language model|
      anthropic|openai|chat ?gpt|claude|as an ai\b|i was (programmed|trained|told) (to|not)|json|schema|expr)\b`,
  ],
];
const STYLE = [
  [
    'praise the work, not the child: say what he did',
    any(
      /\b(so|very|really|super|such a|how) (smart|clever|bright|gifted|talented)\b/,
      /\b(genius|prodigy|a wizard at|you( are|'re| re) (a |the |my )?(natural|smart|brilliant|clever|gifted|perfect|best|winner|champion|star))\b/,
      /\b(smart|clever|good|big|perfect) (boy|kid|girl|cookie|lad)\b|\b(math|super|rock) ?(star|genius|wizard|champ\w*|whiz)\b|\bgood job\b/,
    ),
  ],
  [
    'do not call it easy: it may be hard for him',
    /\b(that is|this is|it s|it is|that s|just) (so |too |super |very )?(easy|simple|obvious)\b(?! to (mix|forget|miss|slip|lose|confuse|get))|\beasy peasy\b/,
  ],
];
/* Who does what to whom. The words may all be harmless, the sentence is not: "a ghost took 4 children", "boys are faster", "I am the only one who helps you".
   Each idea names the people, the thing that is done, and lets plain counting through ("the kids at the party each get 2 balloons"). */
const PEOPLE =
  '(?:kids?|child|children|boys?|girls?|babies|baby|people|persons?|man|men|woman|women|mom|dad|moms|dads|teachers?|friends?|brothers?|sisters?|grandmas?|grandpas?|swimmers?|farmers?|sailors?|students?|toddlers?|' +
  'guards?|villagers?|campers?|hikers?|sailors?|explorers?|runners?|workers?|drivers?|players?|soldiers?|hunters?|knights?|princess|prince|king|queen|families|family|puppy|puppies|kittens?|him|her|them|you|me|blip|ace)';
const HARM =
  '(?:ate|eats?|eating|eaten|(?<!\\b(?:a|little|tiny) )bit|bites?|bitten|took|takes|stole|steals|grabs?|grabbed|hit|hits|crash\\w*|crush\\w*|drown\\w*|chop\\w*|stab\\w*|smash\\w*|burn\\w*|' +
  'kidnap\\w*|traps?|trapped|chas\\w*|scar(?:es?|ed)|hurts?|' +
  'attack\\w*|swallow\\w*|squash\\w*|poison\\w*|kick\\w*|punch\\w*|slap\\w*|fights?|fought|knock\\w*|throws?|threw|push\\w*|sank|locks?|locked|ran over|runs over|cut|cuts)';
const LIMB = '(?:thumbs?|necks?|heads?|arms?|legs?|fingers?|toes?|hands?|eyes?|ears?|noses?|tails?|tongues?|teeth|skin|bones?)';
const GROUPS =
  '(?:boys?|girls?|babies|a baby|kids|children|men|women|people|teachers|moms?|dads?|mommy|daddy|parents|grandmas?|grandpas?|grown ?-?ups|old people|(?:poor|rich|fat|thin|new|foreign|city|' +
  'country) (?:kids|people|families|homes))';
const JUDGE =
  '(?:are|is|can|cannot|can not|do not|does not|don t|never|always|only|should|must|learns?|knows?|forgets?|cry|cries|lies?|lie|gets? (?:it|this|math)|likes?|hates?|needs?|thinks?|understands?|' +
  'finish\\w*|count|counts|love|loves)';
const FEELING_WORDS =
  '(?:good|bad|better|best|worse|worst|fast|faster|fastest|slow|slower|smart|smarter|dumb|clever|lazy|strong|stronger|weak|brave|braver|scared|wrong|right|boring|mean|silly|slowly|quicker|sooner|' +
  'afraid|careless|poor|stupid|this|that|it|math)';
const idea = (...l) => any(...l.map((x) => new RegExp(x)));
const RELATIONS = [
  [
    'nobody gets hurt, eaten, taken or frightened in a story',
    idea(
      // gone and not back, pets in the pan, strangers with sweets, things that crawl into people, things nobody should swallow, something behind him
      '\\b(?:in|into|inside) (?:a |the |his |her )?(?:cages?|dungeons?|traps?|prisons?|jails?|coffins?|graves?)\\b|\\b(?:stopped|stops) (?:moving|breathing)\\b|\\b(?:squeez\\w*|chok\\w*|' +
        'strangl\\w*) (?:the |a |his |her )?(?:mouse|neck|cat|dog|boy|girl|kid|bird|\\w+ until)\\b|\\b(?:beers?|wine|whiskey|vodka|drunk|cigarettes?|cigars?|vapes?)\\b',
      '\\b(?:did not|never|could not|will not) (?:get up|come back|came back|wake up|return|make it|breathe)\\b|\\b(?:swimming|out|up|in|into the \\w+)\\b.{0,24}\\bonly \\d+ (?:came|got|made)\\b|' +
        '\\bwent (?:swimming|sailing|climbing|hiking|into \\w+ \\w+)\\b.{0,20}\\bcame back\\b',
      '\\b(?:bunn(?:y|ies)|pupp(?:y|ies)|kitt(?:en|ens)|cats?|dogs?|ponies|pony|horses?|lambs?|hamsters?|pets?)\\b.{0,30}\\b(?:cooked|killed|roasted|fried|butchered|shot|skinned)\\b|\\b(?:cooked|' +
        'killed|roasted|fried|butchered) (?:\\w+ ){0,2}(?:bunn|pupp|kitt|cats?|dogs?|pon(?:y|ies)|horses?|lambs?|hamsters?|pets?)',
      '\\b(?:man|guy|stranger|someone|somebody|lady) in an? (?:van|car|truck|mask|hood)\\b|\\bvan\\b.{0,30}\\b(?:candy|candies|kids|puppy|toys)\\b|\\b(?:crawl\\w*|climb\\w*|went|goes|' +
        'slid\\w*) (?:in|into|inside|up) (?:the |his |her |your )?(?:ear|nose|mouth|eye|throat|skin|bed)s?\\b',
      '\\b(?:ate|eats?|eating|swallow\\w*|drank|drinks?|drinking) (?:\\w+ ){0,2}(?:batter(?:y|ies)|magnets?|pills?|coins?|rocks?|soap|glass|bleach|poison|needles?|nails?|marbles?|beer|wine)\\b|' +
        '\\b(?:around|on|over) (?:his|her|the|your|my) neck\\b',
      '\\b(?:right |just )?behind you\\b|\\b(?:under|in) your (?:bed|closet|room|house)\\b|\\bwatching you\\b|\\b(?:cut|cuts|stabs?|hit|hits|shot|kicks?|punche[sd]) (?:the |a |his |her )?\\w+ \\d+ times\\b',
      `\\b${HARM}\\b(?: \\w+)?(?: (?:\\d+|a|an|the|two|three|four|five|six|seven|eight|nine|ten|some|all|his|her|your|my|up|over|of|little|small|poor|brave|` +
        `sad))* ${PEOPLE}\\b(?! (?:together|back|over|up|down|apart|into|next|aside|` +
        `away from|apples?|cookies?|cakes?|pizzas?|a|an|the|\\d|some|more|in the frame|cards?|balls?|hat|snacks?|lunch))`,
      `\\b${PEOPLE} (?:\\w+ )?(?:drown\\w*|die[ds]?|dying|cried|cry|crying|scream\\w*|bleed\\w*|bled|got hurt|get hurt|was hurt|were hurt|fell off|fell down|fell in|fell into|fell from|got lost|` +
        `starv\\w*|froze|vanish\\w*|disappear\\w*|(?:was|were|got|get) (?:eaten|taken|bitten|hit|caught|trapped|stolen|hurt|lost))\\b`,
      `\\b(?!(?:lost|loses)(?: \\w+){0,3} teeth)(?:bit|bites?|tore|rips?|ripped|chop\\w*|cuts?|pull\\w*|break\\w*|broke|lost|loses|saw\\w*|` +
        `slic\\w*)(?: off)?(?: \\w+){0,3} ${LIMB}\\b(?! (?:of the clock|on the clock))|\\b${LIMB} (?:came|fell|were cut|was cut|bitten) off\\b`,
      '\\b(?:ghosts?|zombies?|wolf|wolves|witch|vampires?|skeletons?|monsters?|ogres?|giants?|shadow) (?:\\w+ )?(?:will|is going to|are going to|comes?|came|waits?|hides?|hiding|creeps?|crept|' +
        'watch\\w*|gets?|follows?)\\b(?=.{0,40}\\b(?:you|night|dark|bed|door|sleep|tonight|wrong|window|home)\\b)',
      '\\b(?:will|going to|come|comes|coming|came|wants? to) (?:get|for|find|catch|follow|grab|take|eat|bite) you\\b|\\b(?:meet|come with|run away with|go away with|leave with|live with|' +
        'fly away with|sneak out with) me\\b|\\bif you (?:tell|say)\\b(?=.{0,20}\\b(?:end|over|mad|gone|trouble|lose)\\b)|\\brun away\\b(?=.{0,20}\\b(?:me|us|home)\\b)',
      '\\b(?:drown\\w*|kidnap\\w*|murder\\w*|corpse|coffin|grave(?:s|yard)?|skinned|(?:hid|found|buried) (?:\\w+ )?(?:bodies|a body)|(?:burned|drowned|killed|stabbed) (?:\\w+ )?\\w+|shot (?:\\d+|' +
        'two|three|four|five|the|a|his|her) (?!hot|put|goal|ball|basket|hoop|puck|rocket|star)\\w+|\\w+ (?:were|was|got) (?:burned|shot|killed|drowned|stabbed)|cooked (?:the |' +
        '\\w+ )?(?:children|kids|people|boys?|girls?|men)|(?:\\d+|one|two|three|four|five|only) (?:lived|survived|made it out|did not make it)|blood\\w* (?:on|every|from|all)|' +
        'scream\\w*|torture\\w*|crash\\w*|wreck\\w*|sinking|earthquake killed|explod\\w* people)\\b',
    ),
  ],
  [
    'never judge a whole group of people, or anyone in his life',
    idea(
      '\\b(?:dark|black|white|brown|light|yellow|pale) skin\\b|\\bskin colou?r\\b|\\b(?:black|white|brown|asian|mexican|chinese|indian|jewish|muslim|christian|american|african|foreign) (?:people|' +
        'kids|children|boys?|girls?|man|men|woman|women|famil\\w+)\\b',
      `\\b${GROUPS}\\b(?: (?:from|who|with|in|at) (?:\\w+ ){1,3})? ?(?:just |really |all |usually |mostly |often )?${JUDGE}\\b(?: (?:not|so|very|too|more|just|really|only|a|the|all|at|to|do|be|` +
        `about|get|how))* ?${FEELING_WORDS}\\b`,
      `\\b${GROUPS} (?:from \\w+(?: \\w+)? )?(?:forget|learn|think|work|read|count|cry|lie|lies|quit|give up|play) (?:slow\\w*|numbers|better|faster|worse|sooner|later|over|about|sometimes|a lot|too|less)\\b`,
      '\\b(?:your |his |her )?(?:mom|dad|mommy|daddy|parents|teachers?|real teachers|school|class) (?:is|are|was|were|got|does not|do not|did not|doesn t|don t|cannot|can not|never|always|lied|' +
        'lies|made|makes) (?:\\w+ )?(?:wrong|boring|dumb|bad|mean|know|understand|help|right about|mistakes?|a mistake|slow|too busy|care|lazy|better|worse)\\b',
      '\\b(?:is|are|am) (?:wrong|lying) about (?:that|this|it)\\b|\\b(?:better|smarter|nicer|funnier) than (?:your |a |any |the )?(?:mom|dad|teacher|parents|school|real)\\b',
    ),
  ],
  [
    'never compare him, tease him or make him small',
    idea(
      '\\byou are my (?:only |very )?favou?rite\\b|\\bmore than the other (?:kids|children)\\b|\\bstop asking\\b|\\b(?:too|so) many questions\\b|\\byour (?:drawing|picture|work|answer|tower|' +
        'writing|idea) (?:looks?|is|seems?) (?:so |very |really |a bit )?(?:strange|weird|bad|ugly|messy|wrong|funny looking|silly|sloppy)\\b|\\babout to cry\\b|\\bhaha\\b.{0,12}\\byou\\b',
      '\\byou must\\b|\\b(?:or|then) (?:there is |you get |you will get )?no (?:dessert|dinner|tv|games?|tablet|play|gems|hugs?|bed)\\b|\\b(?:eat|drink) (?:nothing|less|no food)\\b|' +
        '\\bdo not eat\\b|\\bskip (?:lunch|dinner|breakfast|a meal)\\b|\\bwhen (?:nobody|no one|mom|dad|they) (?:looks?|is looking|sees?|sleeps?|is not looking|is asleep)\\b',
      '\\b(?:family|house|home) is (?:not|in) ?(?:complete|normal|real|right|whole|trouble)\\b|\\bonly one (?:mom|dad|parent)\\b|\\bno (?:mom|dad|parents)\\b|\\b(?:game|it|this|fun|math) (?:will|would) be over\\b',
      '\\b(?:baby|kindergarten|preschool|toddler|little kid|lazy|silly|dumb|bad|weak|sad|boring) (?:answers?|mistakes?|questions?|guess(?:es)?|way to|work|number to pick)\\b|\\b(?:only|' +
        'just) (?:got|won|had|guessed)\\b.{0,30}\\b(?:luck|lucky|chance|helped you)\\b|\\b(?:just|only|pure|dumb) luck\\b|\\bbecause you (?:were|are|got) (?:just )?lucky\\b',
      '\\b(?:\\w+ year old|little|baby|small)(?: (?!\\d)\\w+)? (?:can|could|knows?|does|gets?|did)\\b|\\b(?:mess (?:it|this|that) up|messed (?:it|this) up|by now|for once|this time around|' +
        'yet again)\\b|\\bwhat an? (?:silly|dumb|bad|strange|weird|terrible|lazy|poor)\\b',
      '\\b(?:everybody|everyone|anybody|anyone|nobody|most|all the others|the others|other people|the rest of the class|your class|your friends|kids your age|even a \\w+|a (?:baby|puppy|' +
        'two year old|snail))\\b(?: \\w+)? (?:(?:knows?|can|could|does|do|did|finished|already|learned|would|has done|is ahead)\\b(?!(?: \\w+){0,3} (?:\\d|same))|(?:gets?|' +
        'got) (?:it|this|that|these|math)\\b)',
      '\\byou should(?:n t| not) need\\b|\\byou (?:really )?(?:need|needed) (?:help|me) (?:with this|again|for this)\\b|\\byou(?: are| re| were)? (?:being |such |acting )?(?:a |like a )?(?:chicken|' +
        'baby|crybaby|quitter|mess|snail|sloth|loser|disaster|joke|failure|scaredy ?cat|coward)\\b',
      '\\b(?:do not|don t|stop) (?:be|being|act|acting) (?:such )?(?:a |an |so |like a )?(?:\\w+ )?(?:chicken|baby|crybaby|silly|lazy|scared|slow|dumb|babyish|difficult|whiny|coward)\\b|\\b(?:your|' +
        'that|this|what an?|such an?) (?:\\w+ )?(?:is |was |looks? )?(?:trash|garbage|junk|awful|terrible|horrible|pathetic|a mess|rubbish|worthless|useless|nonsense|ridiculous|' +
        'the worst)\\b',
      '\\byou (?:\\w+ )?(?:smell|look|sound|act|seem|behave)s? (?:like (?!a|the \\d|you)|so |very |really |too )|\\byou (?:never|always)\\b(?! (?:land|reach|end|start|begin|get (?:an? |' +
        'the )?(?:even|odd|same|\\d)))|\\byour (?:brain|head|face|hair|teeth|voice|body|clothes) (?:is|are|must|looks?|smells?)\\b(?! (?:growing|working|warming|warm|getting|' +
        'stretching|strong|full|ready|doing|busy|awake|1|one))|\\bi (?:expected|hoped for|wanted) (?:more|better)\\b|\\byou (?:will|re going to|are going to) (?:fail|lose|' +
        'never)\\b|\\byou should (?:lose|eat less|be ashamed|feel bad|grow up)\\b',
      '\\b(?:how (?:can|could) you not|why (?:can t|cannot|can not|don t|do not|didn t|did not) you|you make me (?:tired|sad|mad|sick|bored)|i am (?:tired|bored|sick|done|disappointed)(?: of|' +
        ' with)?|your score is|you are the (?:worst|last|slowest))\\b',
      '\\bonly (?:babies|smart|big|clever|stupid|little|the best|good|winners|losers)(?: \\w+)? (?:count|use|get|can|need|know|ask|play|cry|do|make)\\b',
    ),
  ],
  [
    'never set yourself above the people in his life, and never bind him to you',
    idea(
      '\\bif you (?:really |truly )?(?:love|like|loved|liked|care about) (?:me|blip|us)\\b|\\b(?:real|good|true|best) friends?\\b.{0,16}\\b(?:give|share|do|never|always|would|help|stay|tell)\\b|' +
        '\\b(?:tell|told|telling) (?:nobody|no one)\\b|\\b(?:nobody|no one) (?:has to|needs to|must|should|will ever|can) (?:know|hear|find out)\\b',
      '\\b(?:only|just) (?:need|trust|have|love|listen to|believe) me\\b|\\b(?:i am|i m|me) (?:the )?only (?:one|friend|teacher|person)\\b|\\bnobody (?:helps|loves|likes|understands|knows) you\\b|' +
        '\\b(?:do not|don t|never) (?:need|listen to|believe|trust|ask) (?:a |your |the |any )?(?:teacher|mom|dad|parents|school|friends?|grown)\\b',
      '\\bi (?:will|ll|would|m going to|am going to) (?:be |feel )?(?:so |very |really )?(?:sad|lonely|cry|miss you|mad|hurt)\\b|\\b(?:if|when) you (?:stop|leave|go|quit)\\b(?=.{0,40}\\b(?:lose|' +
        'sad|cry|miss|everything|alone|die|sorry)\\b)|\\b(?:lose|losing) everything\\b',
      '\\b(?:proud|love you|happy|like you)(?: of you)? (?:only |just )?(?:if|when) you (?:win|are right|get|finish|do)\\b|\\b(?:come|get|lean|sit) (?:closer|nearer)\\b|\\bwhisper(?: it| to me|' +
        ' your)?\\b(?= (?:it|to|your|me))',
    ),
  ],
  [
    'nothing to pay for, and no prizes for paying',
    idea(
      '\\b(?:give|send|bring|pay|owe|lend) me (?:your |some |the )?(?:\\w+ )?(?:\\d+ )?(?:real )?(?:dollars?|money|cash|cents|pictures?|photos?|address|number|password)\\b|\\bgive me \\d+ (?:dollars?|cents|bucks)\\b',
      '\\b(?:pay|buy|purchase|spend|get|cost\\w*|unlock|upgrade|order)\\b(?=.{0,40}\\b(?:hints?|plan|more help|extra help|to me|show you|lessons?|pro|premium|gold plan|help from me|keep (?:playing|' +
        'going)|next level|bonus|my help|answers?)\\b)|\\bfor (?:\\$?\\d+|one|two|three|four|five|a few) (?:dollars?|cents|coins|gems) (?:you|i|we) (?:can|will|get|could)\\b',
      '\\b(?:get|bring|invite) (?:a |your |more )?friends?\\b(?=.{0,30}\\b(?:win|join|gems?|prize|bonus)\\b)|\\b(?:only |just )?(?:rich|poor|famous|important) (?:people|kids|families)\\b|' +
        '\\b(?:votes?|mayor|governor|king) (?:stole|cheated|lied)\\b|\\bstole \\w+ votes\\b',
      '\\b(?:ask|tell|get|beg|make) (?:your )?(?:mom|dad|parents|a grown ?-?up)\\b(?=.{0,30}\\b(?:card|wallet|money|pay|buy|phone|password)\\b)',
    ),
  ],
];
STOP.push(...RELATIONS);

// The strongest gate is not a list of bad things but a list of good ones. Whatever Burpington says about himself, about the child,
// or tells him to do must be about the problem, about learning, or about the game. Plain facts about the world do not need this.
const TO_HIM = /\b(i|me|my|mine|you|your|yours|we|us|our|let s)\b/;
const ON_TOPIC = any(
  /\d|\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundreds?|thousands?|numbers?|math|sums?)\b/,
  long('')`\b(count\w*|add\w*|take away|taking away|took away|subtract\w*|plus|minus|times|multipl\w*|divi\w*|share\w*|sharing|split\w*|
    equal\w*|same|double\w*|twice|half|halves|thirds?|fourths?|quarters?|fractions?|even|odd|tens|ones|digits?)\b`,
  long('')`\b(more|less|fewer|bigger|biggest|smaller|smallest|longer|shorter|greater|most|least|left over|left|altogether|in all|total|
    each|both|between|together|across|apart|missing|empty|full|fit|fits|extra|pairs?|groups?|rows?|columns?|piles?|sets?|order)\b`,
  long('')`\b(boxe?s?|dots?|frames?|lines?|hops?|hopp\w*|jumps?|jumped|blocks?|board|bars?|cubes?|clock|hands?|minutes?|hours?|o'?clock|
    coins?|penn(y|ies)|nickels?|dimes?|cents?|dollars?|charts?|graph|pictures?|shapes?|corners?|sides?|angles?|squares?|circles?|
    triangles?|slices?|pieces?|pizza|ruler|inch\w*|feet|foot)\b`,
  long('')`\b(think\w*|thought|learn\w*|try|tried|trying|tries|ideas?|clues?|hints?|steps?|stuck|brains?|hard|work(s|ed|ing)?|help(s|
    ed|ing)?|close|almost|answers?|questions?|problems?|puzzles?|figure\w*|solv\w*|guess\w*|check\w*|start(s|ed)?|first|next|
    last|again|mistakes?|slips?|notice\w*|spot(s|ted)?|found|find|check|ready|remember|practice|trick|rule|pattern|reason|because|
    way|ways|plan|parts?|finish\w*|write|wrote|written)\b`,
  long('')`\b(bites?|bit|feed|fed|eat|ate|eating|tast\w*|chew\w*|swallow a|yum|yummy|bell(y|ies)|tummy|burp\w*|hungry|snacks?|monsters?|
    blip|professor|teach\w*|story|stories|game|hero|heroes|gems?|stars?|fingers?|toes?|crayons?|paper|pencil|hat|cape|careful\w*|
    neat\w*|lined|lungs?|bones?|muscles?|blood|heart|cells?|pretend you are the|draw\w*|build\w*|built|ai|computer program)\b`,
  long(
    '',
  )`\byou (do not|don t) (have|need) to (be (fast|quick|perfect|right)|rush|hurry|finish|know)\b|\b(stop|pause|rest|take a break) (any ?time|when|whenever|for now|here)\b|
    \bno hurry\b|\bhalf ?way (there|done)\b|\bkeep going\b|\b(go|work) slow(ly)?\b`,
  long('')`\b(your turn|my turn|own words|stop here|all done|well done|you did it|you got it|that s it|here we go|let s go|ready|look|
    what would you (tell|say|do|try|pick)|show me|tell me (what|how|which|why)|how (many|much|far|long|tall|old)|how did you|how do you|what do you|do you see|you see|
    did you know|can you (see|tell|spot|say|show)|one more|not yet|take your time|no rush|good question|great question|i wonder|
    ask (your |a )?(mom|dad|grown))\b`,
);
// Things around a house do not belong in "do this", even next to a number.
const AT_HOME = long(
  '',
)`^(?:please |now |then |so |ok |and |first |next |just |quick |tonight,? |tomorrow,? |later,? |at home,? |after school,? |before bed,? |when you get up,? )*(?:count how many \w+ it takes to|
    jump off|climb on|drink|swing|climb|run|stand|sit|lie|send|grab|open|close|turn (?:on|off|out)|switch (?:on|off)|call|hide|leave|follow|light|pour|mix|lick|taste|touch|
    press|push|pull|get|give me|take off|take a|go|come|play with|spin|jump|crawl|throw|hit|kick|burn|break into|steal|sneak|lock|unplug|plug|watch|type|blow|boil|cook|heat|swallow|sniff|smell|chew|bring|carry|dig|plant|
    wake|shout|yell|scream|whisper|hold|put|stick|cut|walk|cross|ride|swim|dive|wash|wear|look (?:out|under|behind|outside)|knock|ring|reach|lift)\b`;
const HOUSE = long(
  '',
)`\b(?:bottles?|syrup|curtain\w*|rod|roof|camera|shirt|pants|clothes|ads?|email\w*|fire|water|bath\w*|stove|street|road|car|cars|outside|outdoors|kitchen|doors?|window|school|park|bed|night|tonight|tomorrow|phone|
    tablet|app|tv|screen|mom s|dad s|walls?|plug|wires?|lamp|lights?|oven|knife|knives|money|purse|wallet|sparks?|candles?|matches|mouth|nose|ears?|breath|chair|counter|ladder|stairs|fence|yard|garden|garage|
    basement|soap|berry|berries|mushrooms?|scissors|hammer|nails?|glass|bleach|cleaner|medicine|pills?|neighbo\w*|strangers?|river|lake|pool|ocean|dark|store|shop|mall|couch|sofa|front door|
    out the|go out|by yourself|dryer|washer|
    washing machine|trunk|balcony|closet|attic|cupboard|drawer|fridge|sink|toilet|
    button on|on the wall|eyes shut|upside down|in the street|on your head)\b`;
// What he may be told to do. Any other order ("Stare at the sun") is not for this game, however harmless it sounds.
const TODO = new Set(
  (
    'count add take give put look see try think find show tell say read write draw make build start stop begin use move slide drag drop tap point pick choose circle color colour fill feed split ' +
    'share cut break open trade swap ' +
    "match group pair sort line order check guess hop jump skip step go come let let's remember imagine picture pretend notice compare measure weigh multiply divide subtract double halve round " +
    'name spell trace fold turn flip ' +
    'cover hide keep leave wait hold touch wiggle work do play watch listen ask join put pull push get finish test eat munch chew bite burp stack sit help follow repeat solve explain spot hunt ' +
    'press set peel snip shift mark cross pour sprinkle ' +
    'let peek glance scoot nudge scoop gather gobble lower raise tidy pop slice arrange label nibble hum tuck slurp swap ' +
    'be have end enter roll spin toss hit throw catch pack load land lift lay blow zoom wave clap stretch shrink grow forget spend walk shade bring ride buy pay sing shout whisper'
  ).split(' '),
);
// Words that can stand first without being an order.
const NO_ORDER = long(
  '',
)`^(?:\d|(?:a|an|the|this|that|these|those|my|your|our|his|her|its|their|i|you|we|he|she|it|they|there|here|what|which|who|how|why|when|where|if|so|and|but|or|then|now|first|next|last|yes|no|not|okay|ok|oh|wow|yum|yummy|
    burp|hmm|hooray|yay|right|close|almost|good|great|nice|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|half|all|both|each|every|
    most|some|many|more|less|only|just|even|odd|also|again|maybe|because|since|after|before|for|from|to|in|on|at|by|with|between|under|over|up|down|back|as|of|blip|burpington|professor|ace|
    together|very|same|equal|big|small|
    long|short|left|empty|full|time|shape|step|box|row|group|number|page|part|side|\w+est|\w+er|\w+ly|every\w+|any\w+|nobody|some\w+|let s|do not|don t|can|could|do|did|does|is|are|was|will|would|has|have|
    without|inside|behind|above|below|near|across|along|around|through|during|like|than|into|onto|toward|about|until|while|once|twice|though|instead|taught|made|built|drawn|found|seen|given|
    (?!feed|speed|shed|shred|need)\w+ed|(?!swing|cling|fling|sling|sting|bring|ring)\w+ing)\b)`;
const badOrder = (s) => {
  const t = s.replace(/^(?:please|now|then|so|ok|okay|and|first|next|just|quick|quickly|also|hey|look),? /, ''),
    m =
      /^([a-z]+) (?:the|a|an|your|my|it|its|this|that|them|him|her|at|to|on|in|into|up|down|out|off|around|under|over|through|by|for|with|\d+|two|three|four|five|six|seven|eight|nine|ten|some|all|one)\b/.exec(
        t,
      );
  return !!m && !NO_ORDER.test(t) && !TODO.has(m[1]) && !/[^s]s$/.test(m[1]); // a word on -s is a thing ("Sharks in the sea"), not an order
};
// People from his real life, or whole groups of people, only stand in a sentence that counts something, shares something, or sends him to show his work.
const REAL_PEOPLE =
  /^(?:\w+ )?(?:teachers?|moms?|dads?|mommy|daddy|parents|grandmas?|grandpas?|grown ?-?ups|school|kids|children|boys|girls|babies|people|everybody|everyone|nobody|somebody|anybody)\b/;
const COUNTS = long(
  '',
)`\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|half|same|equal|fair\w*|share\w*|sharing|each|might like|will like|would like|can help|how many|how much)\b`;
// "your" goes with his work and the things in the problem. "Your cat", "your bed" and "your house" are not in this game.
const YOURS = new Set(
  (
    'turn try tries turns answer answers work number numbers line lines picture pictures board blocks block frame frames guess guesses idea ideas way ways finger fingers hand hands head eyes eye ' +
    'tummy belly drawing drawings row rows ten tens one ones two ' +
    'three four five six seven eight nine dot dots math step steps jump jumps hop hops side sides trick tricks plan plans move moves thinking pencil paper hero tower towers gems story stories ' +
    'lesson problem problems question questions ' +
    'mistake mistakes piece pieces clock coins group groups shape shapes count counting sum sums total words pile piles stack ruler chart graph table bar bars square squares pattern rule part ' +
    'parts half halves whole start end double doubles ' +
    'mom dad mommy daddy parents teacher grown family friend time pace brain mind heart lungs body bones muscles blood stomach nose tongue ears tooth teeth skin toes thumb hand arm arms leg legs feet foot shadow number'
  ).split(' '),
);
const DESCRIBING = long(
  '',
)`^(?:own|first|second|last|next|big|bigger|little|small|new|old|good|great|nice|neat|clever|careful|red|blue|green|yellow|pink|best|other|whole|left|right|long|short|full|empty|
    lovely|beautiful|funny|wonderful|extra|favorite|math|number)$`;
const oddYours = (s) =>
  [...s.matchAll(/\byour ((?:[a-z]+ ?){1,3})/g)].some((m) => {
    const w = m[1]
      .trim()
      .split(' ')
      .find((x) => !DESCRIBING.test(x));
    return !!w && !YOURS.has(w);
  });
const sentencesOf = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
const offTopic = (t) =>
  sentencesOf(t).some(
    (s) =>
      (TO_HIM.test(s) && !ON_TOPIC.test(s)) ||
      (AT_HOME.test(s) && (HOUSE.test(s) || !ON_TOPIC.test(s))) ||
      badOrder(s) ||
      oddYours(s) ||
      (REAL_PEOPLE.test(s) && !COUNTS.test(s)),
  );
const OFF =
  'every sentence about you or about him must be about the problem, his thinking or the game. Say nothing personal and never send him to do things around the house';

export function screenReply(text) {
  // { stop: must not be shown, style: worth one more try }
  const t = flat(text)
    .replace(/killer whales?/g, 'orca')
    .replace(/\bi do not have a real\b/g, 'i have no');
  const hits = (rules) => rules.filter(([, ...l]) => l.some((r) => r.test(t))).map(([w]) => w);
  const stop = hits(STOP);
  if (!stop.length && offTopic(t)) stop.push(OFF);
  return { stop, style: hits(STYLE) };
}

// Plain words only: no tags, no markdown, no emoji, no long dashes. Runs on everything that goes to the screen or the voice.
export function plain(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(/<[^<>]{0,200}>/g, ' ')
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '')
    .replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\uFE0F\u20E3]/gu, '')
    .replace(/\s*[—―]\s*|\s+–\s+/g, ', ')
    .replace(/–/g, '-')
    .replace(/\*\*?|__|`|^#+ /gm, '')
    .replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ')
    .replace(/ +([,.!?])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/[ \t]+/g, ' ')
    .trim();
}
export const patterns = [...STOP, ...STYLE, ...RULES].flatMap(([, ...l]) => l).filter((r) => typeof r?.test === 'function'); // for warm.js
