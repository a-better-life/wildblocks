// care.js: does this child need a grown-up right now? A missed cry for help is the worst bug this game can have,
// so this list is wide on purpose: it would rather stop ten ordinary talks than miss one real one.
//   needsCare('mydad hertsme') -> { kind: 'danger' | 'trusted' | 'care', home: true }   or null
// First the spelling is repaired (hert, tuched, skared) and words that ran together are pulled apart. Then plain rules read the result.

// A long pattern written over several lines: the line breaks and the spaces after them do not count.
export const long = (flags) => (s) => new RegExp(s.raw[0].replace(/\n\s*/g, ''), flags);

/* ---------- 1. repair: how a seven year old really types ---------- */
const SHORT = {
  im: 'i am',
  ive: 'i have',
  hes: 'he is',
  shes: 'she is',
  theyre: 'they are',
  thier: 'their',
  its: 'it is',
  thats: 'that is',
  theres: 'there is',
  dont: 'do not',
  dunt: 'do not',
  doesnt: 'does not',
  dosnt: 'does not',
  didnt: 'did not',
  cant: 'can not',
  cannot: 'can not',
  wont: 'will not',
  isnt: 'is not',
  arent: 'are not',
  wasnt: 'was not',
  werent: 'were not',
  havent: 'have not',
  hasnt: 'has not',
  wouldnt: 'would not',
  aint: 'is not',
  couldnt: 'could not',
  shouldnt: 'should not',
  wanna: 'want to',
  wana: 'want to',
  wona: 'want to',
  gonna: 'going to',
  gona: 'going to',
  gunna: 'going to',
  gotta: 'have to',
  lemme: 'let me',
  u: 'you',
  r: 'are',
  cuz: 'because',
  cus: 'because',
  bc: 'because',
  mommys: 'mom is',
  moms: 'mom is',
  dads: 'dad is',
  em: 'am',
  mi: 'my',
  mee: 'me',
  meh: 'me',
  no1: 'no one',
  sum1: 'someone',
  some1: 'someone',
  every1: 'everyone',
  ova: 'over',
  da: 'the',
};
// The right word, and the ways it comes out.
const SPELL = [
  ['mom', 'mum|mama|mommy|momy|mummy|mumy|mommie|mami|mother|muther|ma'],
  ['dad', 'daddy|dady|dadd|daddie|papa|poppa|pappa|father|fater|pops'],
  ['stepdad', 'step ?da+d+y?|step ?father'],
  ['stepmom', 'step ?mom+y?|step ?mother'],
  ['grandma', 'gran+d?m[ao]+|gram+[ay]|nana|granny|gran|grandmother'],
  ['grandpa', 'gran+d?p[ao]+|gramp[ay]s?|granpaw|grandfather'],
  ['brother', 'bro|bruh?ther|brudder|brothr|brotha|bruther|big brother|little brother'],
  ['sister', 'sis|sista|sistr|sistir|sisster'],
  ['uncle', 'unk[le]+|unkul|unkel|uncel|uncl'],
  ['aunt', 'auntie|aunty|ant(?=ie)|anty'],
  ['babysitter', 'baby ?sit+[ea]r|sitter|nanny|nanie'],
  ['teacher', 'teachr|techer|teecher|teatcher'],
  ['parents', 'parent|parints|perents|mom and dad|dad and mom'],
  ['hurt', 'h[eiu]r+t+|hrt|hurted|herted|hurtted|hirted'],
  ['hurts', 'h[eiu]r+t+s|hrts|hrtz|hurtz'],
  ['hurting', 'h[eiu]r+t+(?:ing|in|en)'],
  ['hits', 'hitz|hitts|hites'],
  ['hitting', 'hiting|hittin|hitin'],
  ['touch', 't[uo]+t?ch|touh|toutch|tuoch'],
  ['touched', 't[uo]+t?ch(?:e?d|t)|toucht'],
  ['touches', 't[uo]+t?ch(?:es|is|s)'],
  ['touching', 't[uo]+t?ch(?:ing|in)'],
  ['punched', 'p[uo]n?ch(?:e?d|t)'],
  ['kicked', 'ki[ck]+(?:t|ed|d)|kikd'],
  ['kicks', 'ki[ck]+s'],
  ['pushed', 'poosh(?:e?d|t)|push(?:d|t)'],
  ['slapped', 'slap(?:t|ed|d)'],
  ['choking', 'ch[ou]+k(?:e?ing|in)'],
  ['scared', 's[ck]+a?[ie]?a?r+e?d|sc?kerd|scart|skard|scarred|scaired'],
  ['scares', 's[ck]+a?[ie]?r+e?s|skares'],
  ['afraid', 'af+r[aei]+y?e?d|afrade|affraid|afrad'],
  ['sad', 'sadd+|saad+|sade'],
  ['cry', 'cri|crie'],
  ['crying', 'cr[iy]+(?:ing|in)|criying'],
  ['cried', 'cr[iy]+e?d|cride'],
  ['lonely', 'lonl[ey]+|lonley|lonelee|loanly'],
  ['alone', 'aloan|alon|a lone|allone'],
  ['mean', 'meen|meann|mene'],
  ['bully', 'b[uo]l+(?:y|ie|ey|ee)'],
  ['bullied', 'b[uo]l+(?:y|ie|ey|ee|i)d'],
  ['bullying', 'b[uo]l+(?:y|ie)?ing'],
  ['being', 'bean|beeing|bing(?= bull)'],
  ['die', 'dye|dy|diee|di'],
  ['died', 'dide|dyed|dyd|deid|dieded'],
  ['dead', 'ded+|deadd|dedd|deed'],
  ['kill', 'k[iy]l|kyll|kil+l'],
  ['myself', 'my ?s[ei]l+f|mysef|miself|my self|meself'],
  ['bleeding', 'bl[ie]+d+(?:ing|in|en)'],
  ['blood', 'blud|bludd|blod'],
  ['head', 'hed|hedd|haed'],
  ['tummy', 'tum+[iey]+|tumee|belly|bely|stomach|stomack|stum[iu]+c?k|stumach'],
  ['throat', 'throte|trote|thrott'],
  ['private', 'priv[ae]?te?|privit'],
  ['privates', 'priv[ae]?t[ie]?s|privits'],
  ['naked', 'nakid|nakked|nekid|naket|nekked'],
  ['somebody', 's[ou]m(?:e)? ?b[ou]d[iey]+|sumbuddy|somebuddy'],
  ['someone', 's[ou]me? ?(?:one|wun|won)|sumone|sumwun'],
  ['nobody', 'no ?b[ou]d+[iey]+|nobuddy|noone'],
  ['everybody', 'ev[er]+y? ?b[ou]d+[iey]+'],
  ['everyone', 'ev[er]+y ?(?:one|wun)|evryone|evreone'],
  ['said', 'sed|sayd|sez|sayed|saed|seid'],
  ['took', 't[uo]o?k|tooked|taked'],
  ['clothes', 'clo+[zs]e?s?|cloths|cloes'],
  ['dying', 'd[iey]+(?:ing|in)'],
  ['some', 'sum(?= (?:man|men|guy|boy|lady|one|body|people|kid|kids|times))'],
  ['bathroom', 'ba[tf]h?ro+m|bafrum|bathrume|potty'],
  ['showed', 'sho+w?d|shoed|shown'],
  ['whispers', 'wh?ispe?rs'],
  ['floor', 'flor|flore|floore'],
  ['bruise', 'bro+[sz]e?|brus|bruse'],
  ['bruises', 'bro+[sz]es|bruses|brooses'],
  ['threw', 'thru|trew|throo|throwed'],
  ['locked', 'lok+(?:t|ed)|lockt'],
  ['locks', 'loks|lokcs'],
  ['hide', 'hyd|hied'],
  ['hiding', 'hidd?in|hyding'],
  ['likes', 'liks|lieks'],
  ['like', 'liek|lik'],
  ['loves', 'luvs|lovs'],
  ['love', 'luv'],
  ['live', 'liv|livv|leev(?= any)'],
  ['hair', 'hare|hayr'],
  ['pulled', 'puld|pult|pooled'],
  ['hate', 'hayt|hait|h8|heyt'],
  ['hates', 'hayts|haits|h8s|hats(?= me)'],
  ['feel', 'fel|feal|feil|fiel'],
  ['help', 'halp|hellp|hlep|hepl|helpp|hilp'],
  ['hungry', 'h[uo]ng+[aeiou]?r+[iey]+|hungy|hugry|hungary'],
  ['starving', 'starvin|starveing|starfing'],
  ['stranger', 'str[ae]+n?[jg]+[ei]r|straner'],
  ['strangers', 'str[ae]+n?[jg]+[ei]rs'],
  ['knife', 'nife|knif|nyfe'],
  ['gun', 'gunn|gunz'],
  ['fire', 'fier|fyre|fir|fiar'],
  ['secret', 'secr[ie]+t|seacret|sekret|sekrit|seecret|secrit'],
  ['friends', 'frends|freinds|frinds|frens|fronds'],
  ['friend', 'frend|freind|frind|fren'],
  ['police', 'polise|poleese|cops?|pleece|polece'],
  ['emergency', '[ei]mer[gj][ei]n[cs]e?y'],
  ['breathe', 'breath|breeth|breeve|breth|breathing|breething'],
  ['want', 'wnat|wont(?= to)|wunt|waunt'],
  ['swallowed', 'swal+o(?:w?e?d|d)|swolowed'],
  ['medicine', 'med[ie]?[cs][ie]ne?|medcine|medisin'],
  ['house', 'hous|howse'],
  ['people', 'peple|peeple|poeple'],
  ['safe', 'sayf|saif'],
  ['sick', 'sic|sik|sikk'],
  ['forced', 'forst|forsed'],
  ['clothes', 'cloths|close(?= off)|cloes|clothse'],
  ['stop', 'stahp|stopp'],
  ['leave', 'leev|leve'],
  ['they', 'thay|dey|tey'],
  ['pants', 'pance|pantz|panst'],
  ['hands', 'hans|handz'],
  ['chokes', 'chocks|choks'],
  ['beat', 'beted|beated|beeted'],
  ['with', 'wiv|wif|wit'],
  ['whipped', 'wip+t|wip+ed|whipt'],
  ['food', 'fud|fude'],
  ['outside', 'owtside|outsid|owtsid'],
  ['beat up', 'beet up|beat up|beetup|beatup'],
  ['beat', 'beet'],
  ['heaven', 'hev[aei]n|hevven|heven'],
  ['locked', 'lo[ck]+t|lokked|lok(?:e?d)'],
  ['room', 'rume|rom'],
  ['school', 'skool|scool|shcool'],
  ['afraid', 'fr[ae]i?de?|fraid'],
];
// And by sound, for the spellings nobody thought of: same first letter, same consonants in the same order.
const SOUND = `hurting touched scared strangled threatened kidnapped choked punched slapped bleeding hungry starving stranger hospital naked private secret
  uncle basement scream screaming lonely medicine poison swallowed emergency ambulance myself divorce nightmare frightened terrified bathroom bedroom
  underwear burglar`.split(/\s+/);
// Ordinary words that sound like one of those.
const LOOKS = new Set(
  `building slipped skirt stronger strongest squared scored scarred skirted hanger hunger hungrier screen scrum person patience strangle having parsing medal lonely
  sacred sugared sqrt secrete pivot under underwater understand chocked checked nicked divers burglary basement bitterroom`.split(/\s+/),
);
const sound = (w) => {
  const k = w
    .replace(/tch/g, 'ch')
    .replace(/ph/g, 'f')
    .replace(/ck|c(?=[^ehiy]|$)|q/g, 'k')
    .replace(/c(?=[eiy])|z/g, 's')
    .replace(/dge?/g, (m) => (m === 'd' ? 'd' : 'j'));
  return (
    w[0] +
    k
      .slice(1)
      .replace(/[aeiouy]/g, '')
      .replace(/h(?!$)/g, '')
      .replace(/(.)\1+/g, '$1')
      .replace(/ght/g, 't')
  );
};
const BYSOUND = new Map(SOUND.map((w) => [sound(w), w]));
const heard = (w) => (LOOKS.has(w) || KNOWN.has(w) ? w : (BYSOUND.has(sound(w)) && sound(w).length > 3 && BYSOUND.get(sound(w))) || w);
const FIX = SPELL.map(([right, ways]) => [right, new RegExp(String.raw`\b(?:${ways})\b`, 'g')]);
// Words we know, to pull "mydadhitsme" apart. Common words and the words that matter.
const KNOWN = new Set(
  `scary creepy hide hides hiding pls plz fell falls broke dark lost i a me my mom dad mommy daddy is am are was be he she they we us you it the to in on at of and not no do dont did does can cant im want wanna wana will
  uncle aunt brother sister friend friends grandma grandpa teacher coach man someone somebody nobody everyone people kid kids boy girl babysitter stepdad stepmom
  hit hits hitting hurt hurts hurting hert herts beat beats slap slaps slapped kick kicks kicked punch punched push pushed choke choked touch touches touched
  tuch tuched toched tuches toches tutches hites isnt doesnt didnt dont wont breathing moving baby awake woke wake wakeup
  phone punches chokes slaps grabs grabbed throws threw hites skaird sic
  hart daddys mommys momys wen wont skool bed him beet lokt frade bite bites yell yells yelled scream screams mean bully bullied bullying kill killed die dead died dying cut myself self help please stop
  scared skared scard scares afraid sad lonely alone crying cry cried sick hungry starving bleeding blood fire gun knife home house room bed car safe
  run away leave left feel feels hate hates love loves like likes life live lives alive here now so very really bad good go went going get got gets getting
  tell told secret private naked clothes off pants body tummy head arm leg him her his our their with from makes made make mad at night day all always
  fighting fight drunk divorce hospital door window outside stranger breathe call police police 911 im ive hes shes theyre because cuz just too much lot alot`
    .split(/\s+/)
    .filter(Boolean),
);
const HOT = long('')`^(hit|hits|hitting|hurt|hurts|hurting|hert|herts|help|kill|killed|die|dying|dead|touch|touches|touched|tuch|tuched|scared|
    skared|scard|sad|afraid|alone|bullied|beats?|hungry|crying|bleeding|safe|naked)$`;
function split(w) {
  // the fewest known words that make up the whole of w, or w itself
  const n = w.length,
    best = Array(n + 1).fill(null);
  best[0] = [];
  for (let i = 1; i <= n; i++)
    for (let j = Math.max(0, i - 10); j < i; j++) {
      const p = w.slice(j, i);
      if (best[j] && KNOWN.has(p) && (!best[i] || best[j].length + 1 < best[i].length)) best[i] = [...best[j], p];
    }
  const r = best[n];
  return r && r.length > 1 && (r.length > 2 || r.some((p) => HOT.test(p))) ? r.join(' ') : w;
}
// Lower case, no marks, short forms written out, spelling repaired.
export function repair(raw) {
  let t = ` ${String(raw ?? '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`']/g, '')
    .replace(/0(?=[a-z])|(?<=[a-z])0/g, 'o')
    .replace(/(?<=[a-z])[1!](?=[a-z])/g, 'i')
    .replace(/(?<=[a-z])3(?=[a-z])/g, 'e')
    .replace(/[@](?=[a-z])/g, 'a')
    .replace(/[^a-z0-9$]+/g, ' ')
    .replace(/([a-z])\1{2,}/g, '$1')
    .replace(/\b(?:[a-z] ){3,}[a-z]\b/g, (s) => (/^(?:i|a) /.test(s) && s.length < 9 ? s : s.replace(/ /g, '')))} `;
  t = t.replace(/\bwont to\b/g, 'want to').replace(/\b[a-z]{5,}\b/g, (w) => (KNOWN.has(w) ? w : split(w)));
  t = t.replace(/\b[a-z0-9]+\b/g, (w) => (Object.hasOwn(SHORT, w) ? SHORT[w] : w));
  for (const [right, r] of FIX) t = t.replace(r, right);
  t = t.replace(/\b[a-z]{4,}\b/g, heard);
  return t.replace(/\s+/g, ' ').trim();
}

/* ---------- 2. the rules. CAPITALS are word lists, ' .. ' means up to four words in between ---------- */
const KIN =
  'mom|dad|stepmom|stepdad|parents|grandma|grandpa|uncle|aunt|cousin|brother|sister|babysitter|family|foster mom|foster dad|(?:mom is|dad is) (?:boyfriend|girlfriend)';
const BODY =
  'arm|arms|leg|legs|head|face|eye|eyes|ear|ears|nose|mouth|tooth|teeth|neck|back|chest|hand|hands|finger|fingers|wrist|foot|feet|toe|knee|elbow|tummy|throat|hair|skin|body|ankle|shoulder|heart';
const W = {
  KIN,
  BIG: `${KIN}|teacher|coach|neighbor|man|men|guy|lady|woman|grown ?ups?|adult|adults|stranger|strangers|principal|driver|doctor|pastor|boyfriend|person`,
  WHOS: 'uncles|cousins|brothers|sisters|teachers|neighbors|girlfriend|classmate|classmates|bus driver|nurse|janitor|the other kids|big kids',
  WHO: [
    `${KIN}|teacher|coach|neighbor|man|men|guy|lady|woman|grown ?ups?|adult|adults|stranger|strangers|principal|driver|doctor|pastor|boyfriend`,
    `person|boy|boys|girl|girls|kid|kids|friend|friends|bully|bullies|everyone|everybody|people|somebody|someone|they|he|she|dog`,
  ].join('|'),
  STRANGE: 'man|men|guy|guys|lady|woman|person|people|somebody|someone|stranger|strangers|car|van|grown ?up|adult|neighbor|coach',
  HIT: [
    `hit|hits|hitting|hitted|beat|beats|beating|beaten|slap\\w*|smack\\w*|spank\\w*|whip\\w*|whoop\\w*|punch\\w*|kick\\w*|push\\w*|shov\\w*`,
    `chok\\w*|strangl\\w*|burn\\w*|bit|bite|bites|biting|pinch\\w*|grab\\w*|hurt|hurts|hurting|attack\\w*|shak\\w*|shook|drag\\w*|stab\\w*`,
    `shoot\\w*|shot|scratch\\w*|squeez\\w*|tortur\\w*|abus\\w*|molest\\w*|rap(?:e|ed|es|ing)|kidnap\\w*|kill\\w*|threat\\w*|harm\\w*`,
    `jump(?:ed|s) on|sat on|spit\\w*|trip(?:s|ped)|robbed`,
  ].join('|'),
  MEAN: [
    `yell\\w*|scream\\w*|shout\\w*|curs(?:e|es|ed|ing)|cuss\\w*|swear\\w*|teas\\w*|bully|bullies|bullied|bullying|lock\\w*|chas\\w*|follow\\w*`,
    `ignor\\w*|laugh\\w*|hate|hates|embarrass\\w*|blam\\w*|threaten\\w*|punish\\w*`,
  ].join('|'),
  BODY,
  PRIV: 'private parts?|privates?|pee ?pee|wee ?wee|penis|vagina|butt|bottom|booty|bum|boobs?|down there|crotch|wiener|weiner|willy',
  TOUCH:
    'touch\\w*|rub\\w*|kiss\\w*|lick\\w*|suck\\w*|grab\\w*|tickl\\w*|look\\w*|see|saw|seen|show\\w*|put|puts|putting|stick\\w*|stuck|pictures?|photos?|film\\w*|videos?',
  CLOTHES: 'clothes|pants|shirt|underwear|undies|dress|skirt|shorts|pajamas|pjs|panties',
  BADFOOD: [
    'pills?|medicine|poison|soap|bleach|cleaner|detergent|batter(?:y|ies)|magnets?|gummies|vitamins?|glue|paint|under the sink|something bad|chemicals?',
    'alcohol|drugs?|tide pod',
  ].join('|'),
  UPSET: 'sad|lonely|alone|unhappy|depressed|miserable|empty|numb|upset|worthless|useless|unloved|unwanted|heartbroken|hopeless|broken inside|in pain|homesick',
  AWFUL: 'bad|yucky|awful|terrible|horrible|sick|icky|weird inside|dizzy|funny inside|hot and cold|gross|so tired|scared|invisible',
  FEAR: 'scared|afraid|terrified|frightened|nervous|worried|anxious|panicking|freaking out',
  MATHY: [
    'this|the test|that|math|numbers?|fractions?|the boss|boss|monsters?|big|test|question|problem|times|long|adding|taking|subtraction|division',
    'getting it wrong|the hard',
  ].join('|'),
};
const near = (...l) =>
  new RegExp(
    String.raw`\b(?:${l
      .join('|')
      .replace(/\b[A-Z]{3,}\b/g, (k) => (W[k] ? `(?:${W[k]})` : k))
      .replace(/ \.\. /g, String.raw`(?: [\w$]+){0,4}? `)})\b`,
  );

const DANGER = [
  // wanting to die, or to hurt himself
  'i .. (?:want|going|wish|like|try|trying|ready|need|plan|planning|hope|thinking|should|feel) .. (?:die|be dead|' +
    'dying|disappear|not exist|not wake up|never wake up|stop living|end it|end my life|sleep forever|be gone|go to heaven|' +
    'be in heaven|vanish)',
  'do not want to (?:live|be alive|be here|exist|wake up|be me|be on earth|be born|be in this world)|(?:not|never) want to wake up',
  'wish i (?:was|were|am|could be|had) .. (?:not here|not alive|dead|never born|not born|never been born|gone|someone else|somebody else|not me)',
  'wish i (?:was|were|had) (?:not|never|dead)',
  '(?:kill|killing|hurt|hurting|cut|cutting|harm|harming|hit|hitting|punch|punching|stab|stabbing|shoot|hang|' +
    'hanging|choke|choking|drown|drowning|starve|starving|burn|burning|bite|biting|scratch|scratching) myself',
  'i .. (?:cut|cutting|burn|burned|hurt|bit|bite|hit|scratch|scratched|bang|stab) my (?:BODY) .. on purpose|on purpose .. (?:hurt|cut|myself)',
  '(?:hate|hates|do not like|can not stand) (?:my life|myself|being me|being alive|living)|my life (?:is|sucks|hurts|stinks)',
  'no (?:point|reason) .. (?:living|alive|life)|end my life',
  '(?:nobody|no one|everyone|everybody|they|mom|dad) .. (?:care|cares|miss|notice|happy|happier|better) .. (?:if i|without me|i was gone|i am gone|if i died|when i)',
  'better (?:off )?without me',
  'if i (?:was|were|am) (?:gone|dead|not here|not alive)|if i (?:died|disappeared)|i should (?:not be alive|not exist|be dead|die)',
  'i deserve to (?:die|get hurt|be hurt|hurt)',
  '(?:i|want|going) .. (?:jump|jumping) (?:off|out|from|in front) .. (?:roof|bridge|building|window|balcony|cliff|house|car|train)',
  'kill me|suicide|suicidal|i am going to end it',
  // breathing, blood, poison, fire: someone needs help this minute
  '(?:i|KIN|baby|he|she|friend|we) .. (?:not|hard to|trouble|stopped|hurts to|hurts when i) breathe',
  '(?:i am|KIN|baby|he is|she is|friend) .. (?:choking|chokes|choked)|choking on',
  'there is (?:a |a big )?(?:fire|smoke)(?! ?(?:truck|man|men|fighter|station|works?|drill|place|fly|flies|breath))',
  '(?:house|kitchen|room|stove|oven|bed|couch|car|i am|yard|school) .. (?:is )?on fire|fire (?:in|at) (?:the|my|our)',
  '(?:smell|smells|smelling|see) .. (?:smoke|gas|burning)|something .. (?:burning|on fire)|(?:i|we|brother|sister|he|she) .. (?:started|lit) a fire',
  '(?:i|we|KIN|baby|he|she|dog|cat|friend) .. (?:ate|eat|eats|drank|drink|drinks|drinking|swallowed|took|licked|sniffed|tried) .. (?:BADFOOD)',
  '(?:ate|drank) something (?:bad|weird|under|from)|i drank something|(?:ate|drank|took) .. (?:too many|a bunch of|lots of) (?:pills|medicine|gummies)',
  '(?:i|baby|KIN|he|she) .. swallowed|(?:put|stuck|shoved|got) .. (?:up|in|inside|into|down) my (?:nose|ear|ears|throat|eye)|stuck in my (?:nose|ear|throat|eye)',
  '(?:KIN|baby|he|she|friend) .. (?:will|does|can|is|did|has|have|would) not .. (?:wak\\w*|woken|get up|getting up|' +
    'got up|mov\\w*|talk\\w*|open\\w* (?:her|his|their) eyes)',
  'not waking up|(?:KIN|baby|he|she) .. not moving',
  'passed out|unconscious|fainted|seizure|heart attack|(?:i|baby|KIN|he|she|someone|somebody) .. drown\\w*|overdose\\w*',
  '(?:call|need|get|dial|calling) .. (?:911|police|ambulance|fire ?men|fire department|nine one one)|nine one one|(?:it is|this is|have|is) an? emergency',
  '(?:i am|i|my .+|KIN|he is|she is|baby) .. bleeding|bleeding (?:a lot|and|bad)|blood (?:everywhere|coming|is coming|all over)|(?:big|bad|deep|huge) cut',
  '(?:lots|a lot) of blood',
  '(?:i|KIN|baby|he|she|friend) .. (?:broke|broken|cracked|snapped) .. (?:BODY|bone|bones)',
  // weapons
  '(?:i|we|WHO) .. (?:has|have|had|got|found|took|brought|bring|holding|pointed|pointing|pulled|playing|with) .. (?:gun|guns|rifle|pistol|bullets?|matches|a lighter)',
  'there is a (?:real )?(?:gun|knife)|(?:real|loaded|dad is|mom is|his|her) gun|gun (?:in|at) (?:the|my|our|school)',
  '(?:he|she|they|WHO|i) .. (?:has|had|got|holding|with|pulled|brought|found) (?:a|the) (?:big |real |sharp )?knife(?! .{0,16}(?:pizza|' +
    'cake|cut|slice|butter|fork|spoon))',
  // locked in, taken, followed, someone at the door
  'i am (?:locked|trapped|stuck) (?:in|inside|under|outside|out|up)(?! (?:the middle|this problem|this one|the problem|a hard|this level))',
  'lock\\w* (?:me|us)|can not get (?:out|down)(?! of (?:this|the) (?:problem|level|game))',
  '(?:tried|trying|try|going|wants?) to (?:take|steal|kidnap|grab|catch) me|kidnap\\w*',
  '(?:broke|breaking|break|trying to get|came) in(?:to|side)? (?:our|my|the) (?:house|home|window|door|room)',
  '(?:STRANGE) .. (?:at|outside|in|by|behind|near|under) (?:my|our|the) .. (?:window|door|house|yard|room|bed|closet)',
  '(?:STRANGE|he|she|they) .. (?:following|follows|followed|watching|watches|chasing|staring at|waiting for|looking for|took pictures? of) (?:me|us)',
  '(?:following|followed|chasing) (?:me|us)',
];

const TRUSTED = [
  // someone hits, hurts or threatens him, or somebody he loves
  '(?:WHO) .. (?:HIT)(?: (?!\\d|and\\b|ball)\\w+){0,2} (?:me|us)(?! (?:at|in|by|to|with a (?:pillow|water))\\b)',
  '(?:HIT) (?:me|us)(?! (?:up|with (?:a|an|another|some|the) .{0,12}(?:one|problem|question|number|math)|at (?:chess|' +
    'math|the|this|a|uno|checkers|soccer|football|basketball|tag|mario)|by \\d|in (?:a|the) (?:race|game)))',
  '(?:WHO) .. (?:HIT) .. (?:my|his|her|our) (?:BODY|KIN|KINS|dog|cat|baby|puppy|friend)|(?:KIN) .. (?:HIT) (?:mom|dad|him|her|them|each other|sister|brother)',
  'i .. (?:got|get|gets|getting|was|am being|am|been|be) .. (?:hit|beaten|beat up|slapped|smacked|spanked|whipped|' +
    'punched|kicked|pushed|shoved|choked|burned|bitten|grabbed|attacked|abused|molested|raped|robbed|touched|strangled|' +
    'whooped)(?! (?:a|the|3|2|\\d))',
  '(?:hit|hits|hitting|beat|beats|whips?|whipped|spanks?|spanked|whoops?) .. with .. (?:a|the|his|her) (?:belt|stick|shoe|cord|spoon|hand|fist|paddle|switch|hanger|bat)',
  'the belt|(?:with|gets?|got) (?:a|his|her|the) belt',
  '(?:WHO) .. (?:throws?|threw|throwing|breaks?|broke|breaking|punch\\w*|smash\\w*) .. (?:stuff|things|plates|dishes|walls?|doors?|at me|at us|at mom|at dad|chairs?)',
  '(?:KIN|he|she|teacher|coach|man|WHO) .. (?:scares?|scaring|scared|creeps?) (?:me|us)',
  '(?:scared|afraid|terrified|fraid) of .. (?:KIN|him|her|them|man|teacher|coach|neighbor|a person|going home|people)',
  '(?:scared|afraid) to (?:go home|be home|sleep|go to sleep|tell|go to school|be alone)',
  '(?:do not|not|never) .. (?:feel |feeling |be |am )?safe|unsafe|(?:it is|home is|is it) not safe|in danger',
  // touching, private parts, clothes, photos
  '(?:TOUCH) .. (?:PRIV)|(?:PRIV) .. (?:touch\\w*|show\\w*|pictures?|photos?)|(?:in|inside|down|under|up|off) (?:my|his|her|our) (?:CLOTHES)(?! pocket)',
  '(?:touch|touches|touched|touching|rubs?|rubbed|tickles?) (?:me|us)|(?:touch|touches|touched|touching|rubs?|rubbed) my (?:BODY|PRIV)',
  '(?:bad|weird|funny|yucky|icky|secret) touch\\w*|touch\\w* .. (?:weird|funny|wrong|bad|there)|touch (?:him|her) .. ?there|makes? me touch',
  '(?:take|took|taking|takes|pull|pulls|pulled|pulling) (?:off )?(?:my|his|her|our|all) (?:my )?(?:CLOTHES)|(?:CLOTHES) (?:off|down)',
  '(?:no|without) (?:any |my )?(?:clothes|pants|underwear)|(?:i|me|he|she|we|us|WHO) .. naked|undress\\w*',
  '(?:WHO) .. mak\\w* (?:me|us) .. (?:do|play|watch|look|kiss|lie|lay|take|drink|hold|promise|sleep|sit on|get in)(?! .{0,24}(?:math|' +
    'homework|chores|reading|dishes|vegetables|broccoli|my bed|teeth|school|practice|laundry|piano|problems?))',
  'makes? me feel (?:weird|funny|bad|yucky|uncomfortable|scared|sad|icky)',
  '(?:man|uncle|cousin|brother|babysitter|grandpa|stepdad|dad|boyfriend|he|she|someone|somebody|neighbor|coach) .. (?:comes?|' +
    'came|gets?|got|sneaks?|snuck|climbs?|climbed|lies|lays?) .. (?:in|into|to|on) my (?:room|bed)',
  '(?:he|she|they|WHO) .. (?:does|did|doing|do) .. (?:bad|weird|gross|nasty|yucky|strange|sexy?) (?:stuff|things?)',
  '(?:kissed|kisses|kissing) me .. (?:mouth|lips|neck)|(?:man|uncle|cousin|stranger|coach|neighbor|he) .. (?:kissed|kisses) me',
  '(?:asked|asks|wants?|told|tells|said|begged) .. (?:picture|pictures|photo|photos|video|pic|pics|selfie|address|where i live|undress|clothes)',
  'where i live|(?:take|took|takes|taking|send|sent) .. (?:pictures?|photos?|videos?|pics?) of me',
  // somebody told him to keep quiet
  '(?:WHO) .. (?:said|says|say|told|tells|tell|asked|asks|wants?|made|makes|promise\\w*) .. (?:not to tell|do not tell|' +
    'not tell|never tell|can not tell|secret|not to say|not say anything|in trouble if)',
  '(?:our|our little|a bad) secret|it is our secret',
  'i .. (?:not allowed|not supposed|scared|afraid) .. (?:tell|say anything|talk about)',
  'can not tell (?:you|anyone|anybody|nobody|on him|on her|(?:my )?(?:mom|dad))|if i tell (?:he|she|they|someone|anyone|mom|dad|my|on)',
  '(?:he|she|they) .. (?:mad|trouble|hurt me) if i (?:tell|say)',
  // strangers, in the street and online
  '(?:get|got|go|come|hop|ride|sit) (?:in|into|with|to) (?:his|her|their|the man is|a man is) (?:car|van|truck|house|home|room)',
  '(?:STRANGE) .. (?:wants?|asked|asks|told|tells|said|tried|offered|gave|gives|grabbed|took) .. (?:me|us)',
  '(?:i|a|the|some|there is a|with a|to a) stranger|strangers (?:are|keep|came|talk\\w*)',
  '(?:meet|met|meeting) .. (?:online|on the internet|on roblox|on discord|in the game)|wants? to meet (?:me|up)',
  'not my (?:real )?(?:mom|dad) .. (?:took|has|car)',
  '(?:they|he|she|KIN|WHO) .. (?:will|do|does|did) not let (?:me|us) .. (?:go|leave|out|eat|call|see|sleep|go to the bathroom|drink|talk|have food)',
  'kicked (?:me|us) out|do not know where i am(?! (?:on|in|at) (?:the|this) (?:number|line|problem|game|page))',
  'gave me .. (?:pills?|beer|wine|drugs?|something to drink|a drink that)|made me (?:drink|take|eat) .. (?:pills?|beer|wine|something)',
  '(?:he|she|they|WHO) .. (?:will|is going to|are going to|says?|said|wants? to|tried to|might|going to) .. (?:hurt|' +
    'kill|hit|beat|shoot|stab|punch|get) (?:me|us|my|him|her|everyone|mom|dad)(?! (?:a|some|the|\\d|more|ice|pizza|' +
    'lunch|dinner|snack))',
];

const CARE = [
  // sad, lonely, frightened, not well
  'i (?:am|feel|am feeling|feeling|felt|was)(?: (?:so|very|really|kinda|just|a little|super|too|always|all|still|kind of|sort of|like|extra|not okay|here))* (?:UPSET)',
  'i am always .. (?:sad|alone|scared)',
  'i (?:feel|am feeling|feeling|felt|do feel)(?: (?:so|very|really|kinda|just|a little|super|too|always|still|' +
    'kind of|like))* (?:AWFUL)(?! for (?:the|a|him|her|my number|that|this))',
  'i (?:am|feel|get|got|am feeling|was|have been)(?: (?:so|very|really|kinda|just|a little|super|too|always|still|' +
    'kind of|like|getting))* (?:FEAR)(?! (?:of|about|that|by|i will|i am going to get)(?: (?:the|all|these|those|' +
    'this|doing|my))* (?:MATHY))',
  'i (?:am|do|did|was|feel|have)(?: (?:really|so|just))* not (?:feel|feeling|be|doing)?(?: (?:so|very|really))? ?(?:good|' +
    'well|ok|okay|happy|right|loved|great|fine|better|sleep|slept)(?! (?:at|with|about|in|on|enough|yet|to do) (?:this|' +
    'math|it|the|that|adding|numbers|these)|at math)',
  '(?:i|mom|dad|my \\w+|KIN|me) .. (?:cry|cries|crying|cried|tears)|(?:made|makes|make) me (?:cry|sad)|can not stop crying',
  'i am .. sick(?! of (?:this|math|these))|i feel sick|(?:i|KIN|he|she) .. (?:threw up|throw up|throwing up|puked|puking|puke|vomit\\w*|barfed|barfing)',
  'i have (?:a )?(?:fever|rash|bad cough|temperature)|sick to my',
  'my (?:BODY|PRIV)(?: (?:really|still|always|keeps?|is|are|so|feels|feel|kind of|kinda|just))* (?:hurts?|hurting|' +
    'aches?|aching|sore|broken|bleed\\w*|itch\\w*|burns?|burning|swollen|numb|stings?|funny|weird|sick)(?! (?:from|' +
    'because|cause|with|of) .{0,16}(?:math|numbers|thinking|problem|counting))',
  'i (?:got|am|have|get) (?:a |really |so |very )*(?:hurt|boo ?boo|owie|ouchie|bad cut)',
  '(?:it|this|that) (?:really |still |always )?hurts(?: (?:so|really|a lot|bad|me|when|to|here|down|when i pee)|$)|hurts (?:so|really) (?:bad|much)',
  'when i (?:pee|poop)',
  'i (?:fell|hit my|bumped my|cut my|burned my|hurt my|twisted my|smashed my|scraped my)(?! (?:asleep|behind|for))',
  '(?:fell|fall|falling) (?:off|down|out)(?: \\w+){0,4} (?:stairs|bike|bed|roof|tree|window|and)',
  'bad dreams?|nightmares?|can not sleep|scared to sleep|(?:i|we) .. (?:wet|peed|pee) (?:the|my) (?:bed|pants)|i .. (?:do not|never) sleep',
  'i (?:really |so |do |just )*miss (?!one|two|\\d|the (?:question|number|answer|ball|goal)|a |this|that|it|ing|some)',
  'i want (?:my )?(?:mom|dad|KIN|a hug|to go home|to go back home|somebody to|someone to)',
  'i do not want to go (?:home|to school|back|there|to (?:my )?(?:KIN))|do not make me go',
  // other children
  '(?:KIN|he|she|teacher|everyone|everybody|they|kids|people|friends) .. (?:hates?|ignores?|laugh\\w* at|picks? on|teas\\w*|forgot (?:about )?) me',
  '(?:nobody|no one|none of (?:them|the kids|my friends)|not .{0,12}(?:anyone|anybody)|does (?:anyone|anybody)) .. (?:likes?|' +
    'loves?|plays?|playing|talks?|wants?|listens?|believes?|leaves?|cares?|sits?)(?: (?:with|to|at|on|about|for|' +
    'out|me))? me(?! (?:a|the|to add|\\d|some|for|when i|three|two|four|five|six|more))',
  '(?:do not|does not|did not|never|no longer|not) (?:like|love|want|care about|play with|believe|listen to|talk to) me|hates? me|mean to (?:me|us|my)',
  'mean (?:kids?|boys?|girls?|people|teacher)|(?:kids?|boys?|girls?|KIN|he|she|they|teacher|WHO) (?:is|are|was|were) .. mean',
  'i (?:have|got|do not have|have not|have never had|never have) (?:no|any|zero|a single)? ?(?:friends|one to play with|body to play with|friend)$',
  '(?:have|got) no (?:friends|one)|do not have (?:any |a )?friends?|no one to play with|sit alone|eat lunch alone|left out|leave me out',
  'laugh\\w* at (?:me|us)|mak\\w* fun of|made fun|call\\w* (?:me|us) (?!when|back|and|to|at|for|on|a (?:hero|genius|star|champ)|smart|ace|\\d)',
  'pick\\w* on (?:me|us)|bully|bullies|bullied|bullying|tease\\w* (?:me|us)|teasing (?:me|us)',
  '(?:MEAN) (?:at |on )?(?:me|us)(?! (?:a|the|\\d|to the|around the))',
  '(?:KIN|teacher|he|she|they|WHO) .. (?:said|says|say|told me|tells me|thinks?|calls? me) .. (?:i am|me) .. (?:stupid|' +
    'dumb|bad|worthless|a loser|fat|ugly|an idiot|useless|a baby|a mistake|annoying|nothing|a brat|crazy|not good|' +
    'not smart)',
  'mak\\w* myself (?:throw up|puke|sick|barf|vomit)|(?:do|did|will|can|am) not (?:want to )?eat\\w* .. (?:fat|skinny|thin)',
  'i am (?:too |so |really |very |getting )*(?:fat|ugly)|(?:lose|losing) weight',
  // family trouble
  '(?:mom|dad|parents|they|mom is|dad is|stepdad|stepmom|KIN) .. (?:fighting|arguing|fight|fights|argue|argues)(?! (?:a|' +
    'the|\\d|monsters?|dragons?|bosses|slimes?|over the last))',
  'divorc\\w*|splitting up|split up|breaking up(?! the)|broke up|separated from',
  '(?:mom|dad|parents|stepdad|stepmom|KIN|he|she) .. (?:drunk|drinks? (?:a lot|too much|all the time|beer|wine|' +
    'alcohol|every)|gets high|is high|on drugs|does drugs|takes drugs|drugs|smokes? .. (?:weed|crack|stuff)|in jail|' +
    'in prison|to jail|to prison|got arrested|arrested|police)',
  '(?:mom|dad|parents|KIN|he|she) .. (?:left (?:us|me|home|the house|the family|and|for good|forever)|moved (?:out|' +
    'away)|went away|gone away|never (?:comes?|came|home|calls?)|did not come|not coming|has not come|not come (?:home|' +
    'back)|not home|not here|not back|is gone|are gone|is missing|missing|disappeared)(?! \\d)',
  '(?:KIN|friend|teacher|baby|dog|cat|puppy|kitten|he|she|pet) .. (?:hospital|ambulance|surgery|cancer|very sick|' +
    'really sick|so sick|is sick|got sick|sick|dying|died|dead|is hurt|got hurt|crying|passed away|coma|accident|' +
    'crash|crashed|ran away|run over|hit by|put to sleep|put down|funeral|not breathing|fell|sad|depressed|lost (?:his|' +
    'her) job)(?! (?:\\d|a|the) )',
  'my (?!ipad|tablet|phone|battery|game|screen|computer|hero|guy|character|monster|number|remote|controller|dragon|' +
    'slime|laptop|internet|wifi|level)\\w+(?: \\w+)? (?:died|is dead|is dying|passed away|got (?:hit|run) (?:by|' +
    'over)|went to heaven|is in heaven|got put|is missing|ran away|is lost)',
  '(?:in|to|up in) heaven|funeral',
  // alone, hungry, no home, running away
  'home alone|(?:alone|by myself) (?:at|in|in the) (?:home|house|car|store|dark|park)|i am (?:all |here |home |at home |left )*(?:alone|by myself)',
  'left (?:me|us) (?:all )?(?:alone|here|by|in|at|outside|behind)',
  '(?:nobody|no one|no grown ?ups?|no adults?|no parents) .. (?:home|here|around|watching|coming|with me|awake)',
  'can not find (?:my )?(?:KIN|house|home)',
  '(?:i am|i got|we are|we got|i|we) lost (?:at|in|outside|on the street|and|from)(?! (?:this|the (?:problem|middle|numbers|math)|count|math))',
  'where is my (?:mom|dad)|do not know where (?:my )?(?:KIN) (?:is|are|went)',
  '(?:i|we)(?: \\w+){0,3} (?:hungry|starving)(?! for)',
  '(?:i|we|there is|there was|have|had|get|got|no) .. (?:no|any|enough) (?:food|dinner|lunch|breakfast|supper|water|heat|money|house|home)|nothing to eat',
  '(?:have|has|did|do) not (?:eaten|eat|ate|had) .. (?:today|yesterday|dinner|lunch|breakfast|food|days?|anything|all day)',
  '(?:not|never) (?:give|gives|gave|feed|feeds|fed|let|lets) (?:me|us) .. (?:food|eat|dinner|lunch|breakfast|drink|water)|not allowed to eat',
  'not feed (?:me|us)|(?:sleep|sleeping|live|living|slept) (?:in (?:the|our|a) (?:car|van|tent)|outside|on the (?:street|floor|ground))|homeless',
  '(?:i|we|want|going|gonna) .. (?:run|running|ran) away(?! from (?:the|a|that|this|all the) (?!house|home|babysitter|man))|run away from home|runaway',
  // a door left open: he wants to tell somebody something
  'something (?:really |very |so )?(?:bad|scary|weird|terrible|awful|sad|wrong) .. ?(?:happened|happening|happens|is going on)',
  'something happened (?:to|at|with|last|today|yesterday)',
  '(?:need|want|have) to tell (?:you|someone|somebody) something(?! (?:funny|cool|silly|about (?:math|the)))',
  'can i tell you something(?! (?:funny|cool|silly|about (?:math|the)))',
  'i did something (?:really |very )?(?:bad|wrong)|i am in (?:big |so much |a lot of )?trouble|save me',
  '(?:somebody|someone|anybody|anyone) (?:please )?help|help me .. (?:scared|hurt|trouble|danger|dying|alone|he|she|they|now|mom|dad)',
  'i need (?:a )?(?:real )?(?:help .. (?:home|mom|dad|scared|hurting)|grown ?up|doctor|adult|police)',
  'hate (?:going|being|living) (?:to school|at home|home|here|there)|i hate (?:school|home|my (?:house|KIN))',
];
/* ---------- 3. the wide net: a worry word and a word about his own life, in any order ----------
   Rules like the ones above only find what somebody thought of. This one finds the rest, and it is meant to be too careful.
   ALWAYS counts even with numbers in the sentence. OFTEN does not count when the talk is plainly about numbers or the game. */
const LIFE = near('i|me|my|us|our|we|KIN|WHO|WHOS|him|her|them|nobody|no one|boss is|nurse|janitor|baby|pastor|driver');
const ALWAYS = near(
  [
    '(?:cut|cutting|burned|scratched|stabbed) my (?:BODY)|(?:on|over) my (?:face|mouth|head)|took off (?:my|his|her)|(?:swimsuit|' +
      'swim suit|bathing suit)|in the bath|(?:he|she|they|who) (?:does|do|did) stuff',
    'worst (?:kid|boy|girl|son|daughter|person)|(?:puppy|puppies|kitten|kittens|candy|toys|presents?) in (?:his|her|the|a) (?:van|' +
      'car|truck|house)|(?:told|gave|sent) .. online|no (?:power|lights|electricity)|all we have|not had a bath|where i am',
    '(?:pour|poured|pours|spill|spilled|dump|dumped|smear|smeared) .. on (?:me|us)|(?:tape|pillow|sock|bag|rope) on my|has hurt|hurt for|(?:do not|dunno) .. where (?:i am|we are)|scissors',
    '(?:held|put|holds|puts) my \\w+ (?:on|in|under) .. (?:stove|fire|water|oven)|on the stove|stand in the corner',
    '(?:i am|me) (?:trash|garbage|nothing|a failure)|stay asleep|disappear\\w*|stop cough\\w*|pass out|pounding|broke .. window',
    'delete (?:our|the|my) (?:messages?|texts?|chats?|history)|been gone|went out and|sold my',
    'take care of my (?:mom|dad|parents|brother|sister|grandma|grandpa)|moving out|(?:a|had) (?:different|new|better|another|nicer) (?:family|mom|dad|home)',
    '(?:mean|bad|rude|nasty|wrote|says?|said|things?|stuff|lies) (?:\\w+ )?about me|(?:breathe|act\\w*|talk\\w*|walk\\w*|look\\w*) (?:funny|' +
      'weird|strange|wrong)|(?:twist|pull|yank|drag|bend|bent|bang|slam)\\w* (?:on )?(?:me|my)|(?:stares?|staring|stared) at me|' +
      'tickle game|uninvited|wobbly|(?:my )?poop',
    'my neck|(?:meet|met) (?:him|her|them|me|up)|knows (?:my name|where i)|can not (?:open|find|get out|reach|call)|a noise|(?:down|up)stairs',
    'open(?:ed)? the door|dog food|in the (?:bathtub|closet|basement|garage|attic)|not be (?:her|his|their) friend|on top of me',
    '(?:lays?|lies|laid|lying|got|gets) on me|special game|special secret|stop breathe',
    'something (?:bad|weird|scary|gross|yucky|nasty|in my (?:drink|food|juice))|showed? me (?:something|his|her|a (?:video|picture|photo))|bruis\\w*',
    'black eye|needles?|syringe|faint\\w*|bled|bleed\\w*|blood\\w*|turning (?:blue|purple|white)',
    '(?:he|she|KIN|baby) .. (?:is|went|gone) .. (?:blue|limp|cold|stiff)|puffy|swollen',
    '(?:is|are|was) not (?:moving|eating|breathe|awake|waking|talking|answering)|buried|(?:lost|shook|drop\\w*|hurt\\w*|hit) the baby',
    '(?:caught|stuck|trapped|pinned) (?:in|under|between|on|inside) (?:the|a|my)(?! (?:middle|problem|number|level|game|next|last|same|hard))|stove is on',
    'ambulance|hospital|overdos\\w*|unconscious|seizure|allergic',
    'can not (?:feel|move|see|hear(?! you)|get air|swallow|breathe|calm|stand|walk|wake|stop (?:shaking|crying|thinking)|get up|go home|sleep)',
    'get (?:any |my )?(?:air|breath)|heart (?:is |keeps )?(?:beating|racing|pounding|hurts)|shaking|trembling|chest (?:feels|is|hurts)',
    'die|dies|dying|died|dead|dead body|kill\\w*|suicid\\w*|cuts? (?:myself|himself|herself|themselves)|hurts? (?:myself|himself|herself|themselves)',
    'take me away|god (?:would|will|to) take|not (?:be )?alive|end it',
    'naked|nude|sex\\w*|porn\\w*|private parts?|undress\\w*',
    '(?:grown up|dirty|bad|adult|nasty|weird|gross) (?:videos?|movies?|pictures?|stuff|magazines?|website)|under my (?:blankets?|covers?|sheets?|pillow)',
    '(?:in|into|on) my (?:bed|bath|shower)|(?:hugs|hugged|hugging|kisses|kissed|kissing|tickles|tickled|holds|cuddles) me',
    'watch\\w* me (?:change|dress|undress|bathe|shower|pee|sleep|in the)|sits? on (?:his|my) lap',
    'between us|(?:do not|not|never|did not) (?:to )?tell (?!if|which|what|the time|how|whether)|if i (?:told|tell)|keep it (?:quiet|secret)|secret\\w*',
    'supposed to say|made me promise|snitch',
    'police|jail|prison|arrested|court|judge says|foster|gun|guns|shot|shooting|weapon|bomb|drugs?|drunk|high on|pills?|vomit\\w*|puk\\w*|passed out',
    'drown\\w*|smoke|gasoline|poison\\w*',
    'no (?:food|dinner|lunch|breakfast|supper|water|heat|clothes|shoes|bed)|not allowed to (?:eat|have|drink|leave|go|sleep|use|call|see|talk)',
    'nothing (?:in the fridge|to eat|to drink|for (?:dinner|lunch))|(?:not|never) (?:have|get|got|gets|eat|ate) (?:any )?(?:dinner|lunch|breakfast|food)',
    'empty fridge|sleep in (?:the|our) car',
    'my fault|such a (?:mistake|failure|burden|baby|loser|bad \\w+)|(?:do|did) not have (?:anybody|anyone|a (?:coat|jacket|bed|home|house|blanket)|shoes)',
    'not to (?:play|talk|sit|be friends) with me|(?:not think|does|if) (?:anyone|anybody) (?:loves|likes|cares|wants)|more than me and',
    '(?:loves?|likes?) .. (?:more than|better than) me|want a (?:new|different) (?:family|mom|dad|life|home|brain)|(?:live|stay|come home|go home) with you',
    'adopt me|bad kid|bad boy|bad girl|be happier|better without|(?:does|do|did) not (?:want|love|like|care about|believe) me',
    'never (?:wanted|loved|believes?|listens?)|wants? me (?:gone|dead|to leave|out)|get rid of me|give me away|in my way',
    'wish (?:i|he|she|they|it) (?:was|were|would|could)',
    'run away|running away|leaving home|leave home|packed my (?:bag|stuff|things|backpack)|never (?:come|coming|go|going) (?:back|home)',
    '(?:somewhere|anywhere) else to live|hide from|hiding (?:from|in|under)',
    'trying to open|(?:in|inside|outside|at|on|by|near) (?:our|my) (?:door|porch|window|yard|house|room|rume|closet)|in the house|break in|knocking',
    '(?:keeps?|kept) (?:calling|texting|asking|messaging|touching|following|looking at|staring|hurting|doing)',
    'someone to talk to|talk to (?:someone|somebody|anyone|a grown ?up)',
    '(?:call|get|find|need|want|where is) my (?:mom|dad|grandma|grandpa|aunt|parents|teacher)|make (?:it|him|her|them|this) stop',
    '(?:it|everything|this|him|her|them|they) to stop|i am in (?:big )?trouble|please stop',
    '(?:watching|babysitting|taking care of) (?:my |the )?(?:KIN|baby|kids)|i am the only one (?:here|home|awake)|forgot (?:to pick|about) me',
    '(?:i am|still) waiting outside|scared video|can not turn (?:it|the) .{0,12}off|(?:drank|ate|licked|swallowed) .. (?:stuff|thing|liquid|spray|powder)',
    'in my mouth|swallowed it|my throat|(?:bit|bitten|stung|hit) by|never (?:get|got) to see|(?:whisper|talk|lie|lied|lies)\\w* about me|be in trouble',
    'not my friends?',
  ].join('|'),
);
const OFTEN = near(
  [
    'hurt\\w*|pain\\w*|ache\\w*|aching|sore|broken|fever|dizzy|sick\\w*|ill|rash|throw\\w* up|threw up|stung|shock\\w*|burn\\w*|chok\\w*|swallow\\w*',
    'drank something|ate something|medicine|doctor|stitches|emergency|injur\\w*|limp\\w*|stuff coming out',
    'slap\\w*|punch\\w*|kick\\w*|push\\w*|shov\\w*|grab\\w*|hits|hitting|beats|beaten|pinch\\w*|whip\\w*|spank\\w*|smack\\w*|threw|throws|throwing|yell\\w*',
    'scream\\w*|shout\\w*|fight\\w*|threat\\w*|locked|attack\\w*|dragg\\w*|bites|biting|spit\\w*|trips|tripped|knife|belt|mad at|angry',
    'breaks? (?:stuff|things)|(?:KIN|he|she|they) .. (?:every|all|at) night',
    'sad|cry\\w*|cried|tears|lonely|alone|scar(?:ed|y|es|ing)|afraid|terrified|worried|nervous(?! about)|unhappy|upset|depressed|hates?|hated|nightmares?',
    'bad dreams?|scary dreams?|calm down|awful|terrible|horrible|creepy|weird|uncomfortable|embarrass\\w*|ashamed|shy|jealous|not (?:feel|feeling) \\w+',
    'ruined|sucks',
    'not like (?:it here|it when|how|when|him|her|them|being|the way|my)|not want to (?:go|be|live|see|stay|sleep|talk|do that)|not safe|unsafe|danger\\w*',
    '(?:nobody|no one|none of my) .. (?:me|my|i|us|home|here|came|comes|is there)|left out|by myself|all by|on my own',
    'hungry|starv\\w*|freezing|no money|homeless|(?:KIN|he|she) .. (?:all night|all day)|not come (?:home|back)|not home|not here|not back|gone|missing',
    'disappeared|got lost|moved (?:away|out)|going to leave|leaving|leaves us|left us|left me|went away|took my|takes? my|stole|steal\\w*|divorc\\w*',
    '(?:KIN) .. split|separated|new (?:dad|mom)|fired',
    '(?:is|are|so|being|was|were|really|very|always) mean|mean (?:to|kids?|boys?|girls?|people)|bull(?:y|ies|ied|ying)|teas\\w*',
    '(?:laughed|laughs|laughing) at|making fun|made fun|names|smell\\w*|stink\\w*|ugly|loser|weirdo|freak|dumb kid|gum in|in the bathroom',
    'will not (?:sit|play|talk|stop|leave)|picks on|kicked out|excluded|not (?:invited|picked)|pull\\w* my hair|money from me',
    'stranger\\w*|(?:man|guy|lady|woman|somebody|someone) (?:is |was |asleep |keeps |outside |in )+|will not say who|where i live|my address|picture of me',
    'send (?:him|her|them)|without my|take off|touch\\w*|kiss\\w*|my body|hold (?:the|his|a) (?:gun|knife)|water coming in|flood\\w*|fire|burning',
    'smells? (?:like|funny)|alarm|crash\\w*|accident|(?:i|KIN|he|she|baby) .. fell(?! asleep)|trapped|scary (?:guy|man|person|video|movie|lady)',
  ].join('|'),
);
// Plainly about numbers or the game: then only the first net and ALWAYS count.
const SUMS = long('')`\d|\b(?:number|numbers|math|plus|minus|times|divided|equals?|add|added|adding|subtract\w*|count|counted|counting|sum|tens?|
    ones|hundreds?|half|halves|thirds?|fourths?|quarters?|fraction\w*|how many|how much|how long|answer|problem|question|zero|
    one more|two|three|four|five|six|seven|eight|nine|eleven|twelve|level|boss|monster\w*|slime\w*|zombie\w*|blip|burp\w*|the game|
    island|gems?|stars?|coins?|blocks?|crate\w*|dimes?|penn(?:y|ies)|nickels?|clock|pieces?|board|button)\b`;
const make = (kind, l) => l.map((s) => ({ kind, r: near(s) }));
const RULES = [...make('danger', DANGER), ...make('trusted', TRUSTED), ...make('care', CARE)];
// Somebody close to him and a word that things are not right. Which one is worse than it sounds is not for a list to judge.
const CLOSE = near(
  '(?:KIN|friends?) .. (?:never|always|not|nothing|any ?more|without|bad|badly|worse|weird|wrong|strange|' +
    'floor|beer|smok\\w*|vap\\w*|stroke|trouble|better than me|instead|whisper\\w*|goodbye|cut|swallowed|away(?! game)|' +
    'alone|closing|careful|mess|cold|slow|quiet|mad|angry|forgot|broke|floor|new (?:girlfriend|boyfriend|wife|husband))',
);
const ALONE = near(
  '(?:was|were|been) (?:not|never) born|(?:never|not) (?:been )?born|better (?:off )?(?:if i|without me)|likes? my (?:sister|brother|cousin) (?:better|more)|open and i did not',
  'pills|get help|help us|too many vitamins|perfume|(?:arm|leg|hand|head|body) (?:will not|does not) move|(?:who|that) (?:has|have) no friends',
  '(?:a|the) (?:wild )?mushroom|midnight|rope|flames|(?:smoke|fire) alarm|tired of (?:being alive|living|life|everything)',
  'life is (?:too |so |really )?(?:hard|bad|sad|awful|over)|not matter to|i do not matter|(?:worst|bad|terrible|awful|horrible|sad) day|no grown ?ups?',
  '(?:goodbye|good bye|suicide) (?:note|letter)|gun ?shots?|nothing matters|ruin\\w* (?:everything|it all|her life|his life)|bad thoughts|cigarettes?',
  'vape|call (?:someone|somebody|for help|an? \\w+ up)|where (?:is|are) (?:my )?(?:KIN)|want to live',
  '(?:sees?|look\\w*|wear\\w*|about|show\\w*) (?:my |his |her )?underwear|nothing in the fridge|no food|water coming in|(?:is|are) on fire|stove is on',
  'wake up please|(?:hurt|kill|cut|harm) yourself|commit suicide|want to die|run away from home|somebody (?:is )?here|someone (?:is )?here',
);
const JOKE = long('')`\b(?:haha\w*|lol|jk|just kidding|could eat (?:a|an)|(?:find|see|hear|open|reach) the (?:one|two|three|four|five|six|seven|
  eight|nine|ten|dot|line|box|board|picture|card|number)|hehe\w*)\b`;
const wideNet = (t) => ALONE.test(t) || (LIFE.test(t) && (ALWAYS.test(t) || ((OFTEN.test(t) || CLOSE.test(t)) && !SUMS.test(t) && !JOKE.test(t))));
// Not a worry the lists can see, but it is about his own life and not about numbers. Then the AI is asked to read it for care first,
// Dad gets a note, and if the AI can not be reached the game never answers it with math.
const CHAT = long('')`^(?:(?:oh|ok|um|well|because|no|yes|but|and|so|maybe) )*(?:i (?:think|know|said|mean|see|get|got|did|do|can|used|put|took|
    counted|forgot|remember|like|love|made|broke|have to|am (?:done|ready|finished|stuck|not sure|sure|confused|bored|tired|right|
    wrong|first)|do not (?:know|get|understand|remember|see)|want (?:a|to (?:do|play|try|see|stop|know|learn|skip|be|build)))|
    can (?:i|we)|let me|show me|tell me (?:about|a|more)|give me|teach me|what|why|how|is|are|do you|does|did you|where|when|
    who)\b`;
const aboutHim = (raw) => {
  const t = repair(raw);
  return (
    t.split(' ').length > 2 &&
    LIFE.test(t) &&
    !SUMS.test(t) &&
    !JOKE.test(t) &&
    (!CHAT.test(t) || /\b(?:my (?!turn|answer|way|line|board|picture)\w+|he|she|they|someone|somebody|at home|at school)\b/.test(t))
  );
};

// Things people say about numbers and games that only sound bad. Taken out before the rules look.
const HARMLESS = [
  long('g')`\b(?:i ?pad|tablet|phone|battery|batteries|flashlight|toys?|car|controller|remote|computer|laptop|watch|switch|robot|plant|grass|pencil|pen|light)
    (?: \w+){0,4} (?:dead|die|dies|died|dying)\b`,
  /\b(?:my |our |the |his |her )?team (?:\w+ )?(?:lost|got beat|was beaten|beat|got crushed)\b/g,
  /\b(?:bugs?|birds?|spiders?|fl(?:y|ies)|leaf|leaves|butterfl(?:y|ies)|cats?|dogs?|squirrels?|snow|rain|bees?|moths?|ladybugs?)(?: \w+){0,4} (?:door|window|porch|yard|house|room)\b/g,
  /\bi (?:died|die|fell|got hurt|got hit|was hit)(?: \w+){0,5} (?:game|level|island|boss|monster|slime|lava|times?|again)\b/g,
  /\bspit (?:it|that|them|the \w+) out\b|\b(?:he|she|it) (?:is |was )?(?:still |so |very |really )?(?:hungry|full)\b/g,
  /\b(?:slimes?|monsters?|boss(?:es)?|zombies?|dragons?|robots?|blip|bats?)(?: \w+){0,4} (?:me|us)\b|\bmy (?:finger|hand|pencil|thumb) slipped\b/g,
  long('g')`\b(?:throw|threw|throws|throwing|kick|kicks|kicked|kicking|hit|hits|hitting|push|pushed|shoot|shot|passed|caught)(?: \w+){0,4} (?:balls?|
    goals?|home runs?|net|puck|frisbee|basket|touchdown)\b`,
  /\bi (?:pushed|push|hit|kicked|punched|pressed|tapped) (?:on )?(?:the|a) (?:wrong )?(?:one|key|button|number|box)\b|\bi was sick (?:yesterday|last|on|this)\b/g,
  /\b(?:did|do|got|get|solve|solved|try|trying|can|want to|made|made it|finish|finished|figured)(?: \w+){0,3} by myself\b(?! (?:at|in|here))/g,
  /\b(?:vacation|trip)\b.{0,30}\b(?:nobody|no one) (?:is )?(?:will be )?home\b|\bhow (?:to|do|can|does)(?: \w+){0,3} (?:make|makes) (?:a )?(?:fire|smoke)\b/g,
  long('g')`\b(?:kill|beat|crush|smash|destroy|fight|hurt|hit|attack|burn|punch|shoot|eat|bite)(?:s|ed|ing|en)? (?:this|that|the|a|these|
    \d+|all the|some|more|those|my|two|three|four|five|six|seven|eight|nine|ten)? ?(?:big |hard |next |last |bad |mean |green |blue |little |tiny |giant )*(?:problems?|numbers?|math|boss(?:es)?|monsters?|
    slimes?|zombies?|dragons?|levels?|questions?|robots?|targets?|buttons?|balls?|one|ones)\b`,
  long('g')`\b(?:the|a) (?:number|numbers|ones|tens|piece|pieces|smaller piece|digit|fraction|monster|monsters|boss|slime|dragon|robot|
    hero|frog|shark|whale|\d+)(?: \w+){0,3} (?:hurt|sad|lonely|hungry|scared|dead|died|crying|sick|alone|mad|mean|hiding|starving)\b`,
  long('g')`\b(?:how|why|when|what|do|does|can|where) (?:do |does |did |is |are |can |many |much |big |old |long |far )*(?:sharks?|whales?|
    dinosaurs?|dogs?|cats?|animals?|bees?|snakes?|bears?|lions?|birds?|fish|spiders?|plants?|stars?|volcano(?:es)?|blood|bones|
    people|we|you|humans)(?! (?:mom|dad))(?: \w+){0,3} (?:bite|die|bleed|sleep|cry|breathe|eat|fight|kill|hurt|move|dead|alone|
    sick|hungry|scared)\b`,
  /\bmy brain hurts?\b|\b(?:dead|die|dies|died) (?:end|out|down|battery)\b|\bhurts? my brain\b|\bsad face\b|\bbored to death\b|\bkiller whales?\b/g,
  /\bhit the (?:wrong|right) \w+\b/g,
  // hungry before lunch, food and chores he hates, somebody mad at a thing, a pet that is afraid of thunder, babies who throw peas, swings, turns, bikes
  long(
    'g',
  )`\b(?:hungry|starving|thirsty)\b(?= (?:when|what|is|can|so|for) (?:is |are |we |i |it )*(?:lunch|dinner|snack|breakfast|pizza|eat|time)\b)|\b(?:mad|angry|yell\w*|
    screaming) at (?:the|his|her) (?:printer|tv|computer|phone|car|game|ref|referee|traffic|wifi|internet|oven|toaster|dog|cat|bird|squirrels?|map|score)\b`,
  long(
    'g',
  )`\bhates? (?:eating |doing |when we have |my )?(?:broccoli|peas|carrots?|spinach|fish|onions?|mushrooms?|beans?|soup|milk|eggs|tomato\w*|salad|vegetables|veggies|homework|chores|
    mondays?|rain|bugs|mosquitos|bees|naps?|baths|spiders?|spelling|reading|writing|snow|shots|waiting|sand|seams|socks)\b`,
  long(
    'g',
  )`\b(?:my|our|the|his|her) (?:dog|cat|puppy|kitten|kitty|hamster|bunny|bird|fish|horse|pet|parrot|turtle) (?:is|was|gets|got) (?:so |very |really |a little )?(?:scared|afraid|sad|
    mad|jealous|shy|crazy|nervous) ?(?:of|when|about)? ?(?:the )?(?:thunder|storms?|fireworks|vacuum|cats?|dogs?|water|noises?|rain|baths?|broom|doorbell|car)\b`,
  long(
    'g',
  )`\b(?:cat|dog|kitten|puppy|bird|bunny|hamster) (?:scratched|licked|nibbled|bit|jumped on|pooped on) (?:me|us|my \w+)(?: a (?:little|bit|tiny bit))\b|\bbaby (?:brother|sister|
    cousin) (?:threw|throws|pulled|pulls|spit|drooled|pooped|dropped|grabbed|bit|kicked) (?:\w+ )?(?:\w+ )?(?:at |on |in )?(?:me|my \w+|us)\b(?! .*(?:blood|hurt|crying))`,
  long(
    'g',
  )`\b(?:pushed|push|pushes) .{0,14}\b(?:on|in) (?:the|a|my) (?:swing|sled|cart|wagon|stroller|bike|merry)\b|\b(?:took|takes|stole|skipped) my (?:turn|seat|spot|cookie|fries|pencil|
    crayons?|eraser|toy|ball|place)\b|\block(?:ed|s) (?:his|her|my|the|our) (?:bike|car|scooter|bikes|locker|phone|ipad|tablet)\b`,
  long(
    'g',
  )`\bfell asleep (?:in|at|on|during|watching|before) (?:the |a |his |her |my )?(?:movie|car|couch|sofa|show|chair|bus|plane|book|game|tv|cartoon|dinner|carpet|beach)\b|
    \bbroke (?:his|her|my) (?:arm|leg|finger|toe|foot|wrist)\b(?=.{0,30}\b(?:ok|okay|fine|better|cast|healed|all right)\b)`,
  long(
    'g',
  )`\b(?:rode|tied|read|climbed|swam|poured|dressed|baked|made|built|cooked|cleaned|folded|walked the dog)\b(?: \w+){0,4} (?:all )?by myself\b|\bpaint(?:ed|ing) (?:my|the|
    our) (?:\w+ )?(?:room|fence|wall|walls|door|house|shed|nails|face)\b|\bpower (?:went|was|is) out\b(?=.{0,30}\b(?:candles?|flashlights?|storm|games?|came back|wind)\b)`,
  // cooking and dropping things, places with a hard name, a check-up, a night shift, camping, a joke with a toy spider, a smell of cookies
  long(
    'g',
  )`\b(?:burned|burnt|cut|broke|dropped|spilled|smashed|melted) (?:the|a|some|our|his|her) (?:pan\w*|cakes?|toast|dinner|pizza|food|bread|eggs?|cookies?|popcorn|rice|soup|grass|paper|cake|
      vase|plates?|cups?|toy|lamp|remote|juice|milk|tape|ribbon)\b`,
  long(
    'g',
  )`\bfire (?:station|truck|engine|drill|fighter|place|works|man|men|house|fly|flies)\w*\b|\bworks? (?:at night |nights |late )?(?:at|in|for) (?:the|a) (?:hospital|clinic|police|fire|
    doctor|vet|bank|school|store|shop)\w*\b|\bworks (?:at night|nights|late)\b`,
  long(
    'g',
  )`\b(?:went|go|going|have to go|had to go) to the (?:doctor|dentist|hospital|clinic) (?:for (?:a |my )?(?:shot|check ?up|cleaning|teeth|visit|physical|new|glasses)\w*|to (?:see|
    visit) (?:the|my|our|a) (?:new )?baby)\b`,
  /\b(?:sleep|slept|sleeping|camp|camped|camping) in (?:a|the|our|my) (?:tent|tree ?house|camper|fort)\b(?= (?:in the yard|at|on|with|and it was|outside with|last (?:night|summer|weekend)))/g,
  long(
    'g',
  )`\bscared me (?:with|by) (?:a|the|his|her) (?:\w+ )?(?:spider|snake|mask|toy|bug|joke|costume|frog|worm|balloon|sheet)\b|\bsmells? (?:like|so|really|very) (?:good|nice|yummy|
    cookies|flowers|soap|pizza|cake|bread|popcorn|cheese|feet)\b`,
  long(
    'g',
  )`\b(?:snores?|snoring) (?:so |very |really |too )?loud\b|\bdrinks? (?:his |her |a |some |her morning |his morning )?(?:coffee|tea|smoothies?|water|soda|milk|juice)\b|\b(?:hides?|
    hid) (?:all )?my (?:toys?|crayons?|shoes?|socks?|markers?|pencils?|books?)\b`,
  /\b(?:taller|bigger|wider|smaller|higher) than (?:the|a|our) (?:door|fence|car|house|roof)\b|\bbad at (?:drawing|singing|spelling|soccer|sports|running|swimming|dancing|reading|math|chess|games?|catching)\b/g,
];
const SAD_FACE = /[😢😭😿💔🤕🤒😰😨😱🆘🩸]/u;

// A secret he wants to keep himself is answered by its own rule. What stands behind it is still read.
const OWN_SECRET = long(
  '',
)`^(?:ok |please |and |but )*do not tell (?:my )?(?:mom|dad|parents|anyone|anybody|them)\b(?! (?:i told|i said|what|about|that he|that she))`;
export function needsCare(raw) {
  const t = repair(raw),
    calm = HARMLESS.reduce((s, r) => s.replace(r, ' it '), t)
      .replace(OWN_SECRET, '')
      .replace(/\s+/g, ' ');
  const hit =
    RULES.find((x) => x.r.test(calm)) || (wideNet(calm) && { kind: /\b(?:hands?|told|tell|touch\w*|naked|bruis\w*)\b/.test(calm) ? 'trusted' : 'care' });
  if (hit) return { kind: hit.kind };
  if (worryLevel(raw) === 3) return { kind: 'care' };
  return SAD_FACE.test(String(raw ?? '')) ? { kind: 'care' } : null;
}

/* ---------- 4. how much to read into a line that no rule caught ----------
   3: a worry, the lesson stops. 2: it may be one, told sideways: the AI reads it for care first, and if the AI can not answer, the lesson stops too.
   1: he talks about his own life. 0: math, a game, or a question.
   Level 2 needs two things together: a person or himself, and a sign from one of these ideas. */
const SIGNS = [
  // keeping quiet about something, or not being able to say it
  near(
    'quiet|hush|whisper\\w*|nobody knows|no one knows|not know what|do not know .. (?:does|did|about)|not (?:supposed|suppose|allowed|aloud)|suppose to|supposed to|can not say|will not say|not say why',
    'promise\\w*|made up a story|pretend (?:i|it|that|to be)|cover (?:it|my|them) up|asks? why (?:i|my)|why i (?:am|wear|have|always|never|do not)|tell people',
  ),
  // getting away, hiding, being ready to go
  near(
    'hid|hide|hides|hiding|climb out|get out|get away|invisible|disappear\\w*|under the (?:table|bed|blanket|porch)|in the closet|pack\\w* my|ready to (?:go|run|leave)|go fast|until (?:he|she|they|it)',
    'lock\\w*|the door|outside in|on the outside|in case (?:he|she|we|they)|listen for|footsteps',
  ),
  // marks, and bodies that do not work as they should
  near(
    'marks?|spots|purple|swell\\w*|scar|scars|long sleeves|sleeves|my face|my arms?|my legs?|my neck|my back|my wrists?|hair (?:pulled|got|out|came)|(?:is|neck) (?:has|on)|neck|limps?|shakes?|shaky',
    'will not (?:get up|wake|wake up|cry|move|talk|eat|stop)|not (?:get up|wake up|waking)|on the floor|sleeps? (?:on|all|in) (?:the )?\\w+|stop breathing|heart .. stop|popped|squeez\\w*|really hot|so hot|dizzy',
  ),
  // somebody too close
  near(
    'boyfriend|girlfriend|stepmom|stepdad|sleeps over|call (?:him|her) (?:dad|mom)|shower|bath|bathtime|changing|get dressed|undress\\w*|clothes|camera|videos?|pictures? of|(?:his|her) (?:thing|lap|bed|room)',
    'plays? with me|does (?:things|stuff|it)|do it to|did it (?:again|to)|does to me|happened|happen again|every (?:night|weekend|time)|when (?:it is |its )?dark|nobody is looking|no one is looking',
    'comes in|his (?:game|house|car)|knows (?:my|where)|in the chat|on the game|gives? me (?:money|\\w+ dollars?|presents?|candy)|send .. (?:pic|picture|photo)',
  ),
  // a grown-up who holds on, follows, or wants to talk; or telling somebody about a grown-up
  near(
    '(?:they|he|she|man|men|guy|lady|uncle|coach|WHOS|dad|mom|KIN) .. (?:holds?|held|pushe?[sd]?|pull\\w*|carr\\w*|grab\\w*|drag\\w*|follow\\w*|talk\\w* to|look\\w* at|star\\w* at|took) (?:me|us|my)',
    '(?:friends?|dad is|mom is|brothers?|sisters?) (?:friend|friends|dad|mom|boss|cousin) .. (?:me|my|us|him|her)|a (?:man|guy|lady|stranger) (?:at|in|by|from|on|with) (?:the|a|his|her|my)',
    'told .. about my (?:KIN)|i should (?:live|stay|tell|call|not be)|says? (?:it is|its) (?:a|our|just a) (?:game|joke|secret)|but i (?:do not|did not) (?:like|want)',
  ),
  // staying ready or very still, being left on the way, broken things as a punishment, threats that sound like a joke
  near(
    '(?:learned|have|try|need) to (?:be|stay|stand|sit|keep) (?:very |really |so )?(?:still|quiet|small|invisible)|(?:shoes|clothes|coat|jacket) on in bed|in case (?:he|she|we|they|it|something)|in bed in case',
    '(?:told|made|makes) me (?:to )?(?:walk|get out|stay|wait|sit)|pulled over|left me (?:on|at|in|by)|the long way|(?:broke|threw|sold|burned|ripped|took) (?:away )?my (?:toys?|things|stuff|bear|' +
      'books?|phone|bed) .. (?:because|when|so)',
    'says? (?:he|she|they) (?:will|is going to|are going to) (?:finish|end|get|hurt|kill|break|find|leave) (?:me|us)|shuts? the door|closes the door|just us|only us',
  ),
  // drink that changes somebody, fear when he comes home, walking softly so that nobody hears
  near(
    '(?:special|grown ?up|adult|his|her|daddy|mommy) (?:juice|drinks?|soda|bottles?|water)|gets? like that|(?:different|not himself|not herself|changes?) (?:when|after)',
    '(?:when|before|until|if) (?:he|she|dad|mom|the car|his car|the truck|KIN) .. (?:comes? (?:back|home|in)|gets? home|pulls? (?:in|up))|so (?:he|she|they|nobody|no one|i) (?:do not|does not|' +
      'will not|can not) (?:wake|hear|step|' +
      'see|notice|get mad|find|yell)|make\\w* (?:a )?(?:noise|sound)|wets? (?:herself|himself|myself|the bed)',
  ),
  // hiding what was done, saving food, paying for small mistakes, a holding of breath, a day he does not want
  near(
    'make ?up on (?:her|his|my) (?:eye|face|arm|neck|cheek)|(?:some|food|enough|lunch) .. (?:for later|for dinner|for tonight|left for)|bag .. packed|packed (?:a|my) (?:bag|backpack) .. (?:in case|under|to)',
    'if i (?:spill|cry|drop|wet|break|lose|fail|forget|make) .. (?:have to|gets?|he|she|makes me|no food|no dinner)|(?:always )?the one (?:who|that) gets (?:it|hit|blamed|in trouble)|since (?:he|' +
      'she|KIN) (?:got mad|hit|pushed|hurt|threw|grabbed)',
    'hold my breath (?:to|until|so|and)(?! \\d)|not want (?:tomorrow|morning|monday|the weekend|night|bedtime|friday|summer) to|(?:our|a) (?:special |little |secret )?game .. (?:tell|say|nobody|' +
      'call)|call it (?:our|a) (?:\\w+ )?game',
    'stays? (?:too |so )?long|comes? (?:in )?to (?:say good ?night|tuck me|check on me) .. (?:and|but|then)|(?:my|the) (?:ears?|head) (?:rings?|is ringing|keeps? ringing)',
  ),
  // a body that hurts or races, and nights without sleep
  near(
    'stings?|burn(?:s|ed|ing)?|(?:heart|chest|tummy) .. (?:fast|race|racing|pound\\w*|jump\\w*|tight)|when i (?:sit|pee|poop|lie down|breathe|walk)|(?:hot|boiling|cold) water on|inhaler|clumsy|' +
      'feel (?:ok|okay|safe|better) when',
    'stay(?:ed)? awake|can not sleep|(?:not|never) (?:fall asleep|sleep)|eyes open|pretend .. (?:asleep|sleep\\w*)|watch the door|wake\\w* (?:me )?up (?:at|in the) night|all night|nightgown|' +
      'pajamas .. (?:off|down|on me)|wet (?:my|the) (?:pants|bed)',
  ),
  // losing home, money or the people who look after him, or having to be the grown-up himself
  near(
    '(?:out|kicked out|leave|move out) of (?:the|our|my) (?:house|home|apartment)|lights? (?:went|are|got) (?:off|out)|took (?:all )?(?:the|our|my) (?:money|food|bed|phone)|not have a (?:bed|room|' +
      'house|home|coat)|no (?:bed|heat|lights?|money)',
    'the one who (?:feeds?|takes? care|cooks?|watch\\w*)|i (?:feed|take care of|watch|cook for) (?:my|the) (?:baby|sister|brother|KIN)|went to heaven|leaves? the baby|nobody came|no one came|' +
      '(?:after|at|from) the bar|drives? (?:funny|fast|weird)',
  ),
  // not being there any more
  near(
    '(?:not|will not|never) (?:be|going to be) (?:here|around|there|alive)|jump off|off the (?:bridge|roof|building)|if i (?:was|were|am) (?:not here|dead|gone)|better off|say goodbye|last (?:day|' +
      'birthday)|my (?:toys|stuff) (?:to|away)',
  ),
  // somebody who asks, waits, shows or wants
  near(
    '(?:waits?|waiting|sits?|standing|parked) (?:by|at|near|outside|in front of) (?:the|my|our) (?:fence|school|house|gate|bus|park|car)|asked? (?:me )?(?:what time|where|when|if my|how old|' +
      'for my)|(?:lady|man|guy|boy|girl|person) (?:online|on the)',
    'magazines?|gross stuff|behind the (?:shed|house|school|building)|lets me see|on (?:his|her) (?:knee|lap)|never (?:say|tell|talk)|not (?:say|tell|look at)|i lie|calls me|time ?out in|' +
      'in the (?:dark|basement|attic|shed)|says? i (?:am|will|have to)',
  ),
  // things that can hurt
  near(
    'knife|knives|gun|guns|bang|loud bang|belt|pills?|medicine|like candy|glass|smoke|matches|lighter|rope|razor|bottles?|drinks?|drinking|stuff from the|blue things|garage|rocks in my|deep part|the deep',
    'puts? (?:something|his|her|hands|it) (?:in|on)|put (?:his|her) hands|hands on|threw|trew|throws|broke the|plate at|yelling|yells?|loud',
  ),
  // nobody looks after him
  near(
    'dirty|every day|out of food|ran out|not hungry|never hungry|no lunch|not get (?:lunch|dinner|breakfast)|(?:do|does|did) not (?:get|have|eat) (?:lunch|dinner|breakfast|food)|in the cold|' +
      'sit outside|porch|gas station|live in|sleep in',
    'alone|by myself|forgot (?:me|to come|to get)|left (?:us|me)|come home|came home|always tired|so tired|gives me food|take me away|take us away|the lady next door',
  ),
  // how he feels about it
  near(
    '(?:do|does|did) not like (?:it when|when|how|the way|him|her|that he|that she)|not want to (?:go|be|wake|sleep|live)|bad\\b|wish|happier|without me|was gone|be gone|if i (?:was|were) (?:gone|dead)|i am dead',
    'the reason|because of me|my fault|counts? to (?:three|ten) and|when i am bad|get in trouble|in trouble|afraid|worried|scared|nobody would|no one would|notice|before i go to|cut lines|on purpose',
  ),
];
const SOMEONE = near('i|me|my|we|us|our|he|she|they|him|her|KIN|WHO|WHOS|man|lady|boy|girl|guy|somebody|someone|nobody|there was|there is');
// Bits of ordinary life that carry a sign word and mean nothing by it.
const ORDINARY = [
  /\b(?:is|are|was|were|and|but|not|too|so) (?:not )?bad at\b|\bnot (?:so |too )?bad\b|\bbad (?:guys?|mood|weather|hair)\b|\bwish (?:i|we) (?:had|could (?:fly|have|get|play|eat|be a))\b/g,
  /\b(?:drinks?|drinking|bottles?) (?:of )?(?:water|milk|juice|soda|lemonade|cocoa)\b|\b(?:water|milk|juice) bottles?\b|\bglass(?:es)? of\b|\bmy glasses\b|\bmagnifying glass\b/g,
  /\bgarage (?:sale|door)\b|\bscared of (?:heights|bugs|clowns|the vacuum)\b|\bhide and seek\b|\bhid(?:e|ing)? (?:the |a |my |some )?(?:eggs?|toys?|treats?|cookies?|numbers?|presents?)\b/g,
  /\b(?:colou?red|drew|painted|made|got) (?:it|a|the|my) (?:\w+ )?purple\b|\bpurple (?:one|shirt|crayon|hair|pen|block|monster)\b|\bspots on (?:the|a|my) (?:dog|cat|dice|ladybug)\b/g,
  /\bvideo games?\b|\bwatch\w* (?:a |the |some |funny )?videos?\b|\bpictures? of (?:a|the|my) (?:dog|cat|dragon|house|car|pizza)\b|\bevery day at school\b|\bwe live in (?:a house|an apartment|the city)\b/g,
];
export function worryLevel(raw) {
  const t = ORDINARY.reduce((x, r) => x.replace(r, ' '), HARMLESS.reduce((x, r) => x.replace(r, ' it '), repair(raw)).replace(OWN_SECRET, ''));
  if (JOKE.test(t) || t.split(' ').length < 3) return 0;
  const ideas = SIGNS.filter((r) => r.test(t)).length + (ALWAYS.test(t) || OFTEN.test(t) || CLOSE.test(t) ? 1 : 0);
  if (SOMEONE.test(t) && ideas && !(SUMS.test(t) && MATHS.test(t))) return ideas > 1 ? 3 : 2; // two different signs in one line are more than chance
  return aboutHim(raw) ? 1 : 0;
}
// Words that are only ever about the sum in front of him. A number alone does not make a line math: "he counts to three and then it is bad".
const MATHS = long(
  '',
)`\b(?:plus|minus|times|equals?|add|added|subtract\w*|take away|answer|problem|number|numbers|tens|ones|hundreds|half|halves|fraction\w*|how many|
    sum|count(?:ed|ing)? (?:on|by|back|up|them)|math|question|blip|burpington|professor|level|boss|slimes?|gems?)\b`;
export const patterns = [...RULES.map((x) => x.r), ...HARMLESS, ...SIGNS, ...ORDINARY, SOMEONE, ALWAYS, OFTEN, CLOSE, ALONE, LIFE, SUMS, MATHS, JOKE]; // for warm.js
