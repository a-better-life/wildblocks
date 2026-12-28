// teacher-vocab.mjs: makes js/teacher/words.js, the words the AI teacher may use. Run it again after new lessons: node test/teacher-vocab.mjs
import fs from 'node:fs';
import * as gen from '../js/school/gen.js';
import { seeded } from './teacher-path.mjs';
const WEEKS = new URL('../js/school/weeks/', import.meta.url),
  OUT = new URL('../js/teacher/words.js', import.meta.url);
const seen = new Set();
const add = (t) => {
  for (const w of String(t)
    .replace(/<[^>]*>/g, ' ')
    .toLowerCase()
    .replace(/’/g, "'")
    .match(/[a-z]+(?:'[a-z]+)?/g) || [])
    if (w.length > 1 || /^[ai]$/.test(w)) seen.add(w.replace(/'s$/, ''));
};
const walk = (o) => {
  if (typeof o === 'string') {
    if (/ /.test(o) || /^[A-Z]/.test(o)) add(o);
  } else if (Array.isArray(o)) o.forEach(walk);
  else if (o && typeof o === 'object') Object.values(o).forEach(walk);
};
for (const f of fs.readdirSync(WEEKS)) if (/\.js$/.test(f)) walk(await import(new URL(f, WEEKS).href));
walk(await import('../js/school/lines.js'));
for (const name of Object.keys(gen.GENS))
  for (const args of gen.GENS[name].ex?.length ? gen.GENS[name].ex : [{}])
    for (let s = 1; s <= 12; s++) {
      const p = gen.make(name, args, seeded(s * 7919 + name.length));
      walk([p.ask, (p.steps || []).map((x) => x.say), (p.slips || []).map((x) => x.say), (p.opts || []).map((x) => x.t)]);
    }
// harmless things to count, places, looks and doings that a story problem, or a small talk about how things work, may need
const MORE = `
stand sum tidy knock
paw claw tail fin wing beak hoof tia mina zuri talia nadia hana aya lars finley riley
aaron adam aiden alex alice alma amir amy andy anika april aria asher aurora axel bea becca beth billy bobby brody bruno caleb cara carl cleo clara cody cora dana danny daisy dean diego dora drew
dylan eddie edith elena elijah
elsa emily eric erin esme ethan evan ezra fay felix fiona frank fred gabe gia gina grace greta gus gwen hank hannah harry hazel henry hugo ian ida ike imani ines ingrid isaac isla ivan ivy jackson
jade jake james jamal jane jasper
jen jenny jesse jill jim joe joey john jonah josh joy juan judy julia june kara kate katie keiko kenji kevin kira kofi kyle lara laura layla leah leila leon levi lia liam linda lisa liz logan lola
lou louis luis luke mabel maddie mae
maggie maja marco margo mario mark marta mary mateo matt mei mel mike mila mira molly mona nate ned nell nick nico nora olga olive oliver oscar otis otto pablo pam paul penny peter petra phoebe pia
piper priya quinn rafa raj rashid
raul remy rex rhea rita rob robin roger rohan ron rory rosie roy rudy ruth ryan sadie sally sammy sana sasha scott seth simon sky sol sonia sophie stella steve sue sunny suki sven tariq tasha
ted teo tess theo tina toby toni tony
tyler uma vera vic victor vince violet wally wanda wendy wes will willa winnie xander yara yuki yusuf zach zadie zane zara zed zeke zelda zia ziggy
shelf wolf calf half loaf sister brother cousin aunt uncle
ann anna ava bella ben bo carlos chloe dan ella eli emma eva finn jack jada jay jin jose kai kim lee leo lena lily lola lucas lucy luna maria max maya mia milo nia nina noah nora omar owen pam rosa
ruby sam sara sofia tara tim tom una zoe
camper lit candle tent
erase
snowmen snip twig borrow puff tock tick chop peek glance scoot nudge arrange label tidy tuck lower raise flat bumpy zigzag swap extra spare
able across add against ago ahead aim alike alive allow along also although among amount anyone anything anywhere apart area around aside attach avoid aboard above  adult adventure aloud
backward backwards barely basic became become beginning behave behind believe belong below beneath beside besides beyond blank blend blink bow branch branches brand breakfast brightly bring broad
buddy bunch
cage calm carve cause caution centimeter center chance change chat choice class classic clay climbed cling clip closely closer clue cluster coat code combine comfy common company complete contest
continue control copy
corner cost cotton country couple cover crack create creature crisp cross crossing curl curve cycle daily dash decide deck deep describe design detail differ different direction dirt discover
distance dollar door dot dozen drag drain
drawer dream dress drink drip drop during each earn easily edge effort either elf else empty enjoy enter equal erase event everyday everywhere example except explain eye fact factory fair family
famous far farther fast favorite
fence fewer field fill final find finger finish fit fix flake flat flavor float flock floor flow focus follow foot forget form forward frame free friendlier front full further future gap gate gentle
gently gift glue go grab grade gram
grand grass great greet group grow guard guess guide habit half hall hammer hand handful handle handy hang hard hardly  hay head heap hear heater height help helpful herd highest hint hold hole hour
house however hundred
idea important inch indeed indoor information ink inner invisible item jacket job join joke journey keep key kilogram kitchen knot known ladder lamp land lane large last late later lay layer lead
leaf lean least leave leg length less lesson
letter level lid line link list little load loop loose low machine main mark mass match material matter meal mean meaning measure melted member mess middle mile mind minute miss missing mistake
mixture model moment most motion move
much music must name narrow nature need needle neither nice nobody noise none normal nothing notice object odd offer office once only open opposite ordinary other ounce outer outside oval over own
pace pack pad pair palm part partner
pass past paste path pause pay perfect person piece pin pinch pipe place plain plan plaster plenty pocket point position possible pound powder power practice prepare press price problem promise
protect prove pull purpose push put quick quiz
rack raise range reach reason record recipe remain remember remove repeat reply rescue result return rhyme rim ripe rise rolled room rough route rub rule ruler rush sack safe same sample save scale
scene science second section
select sell sense sentence separate serve set seven several shape sharp shelf shift shop shore short shorten should shoulder shout show side sign signal simple since single size sketch skill slice
slight slope slow small snap soap
soon sort source space spare special speed spider spill split spot square squeeze stair stale stand start stay steady step stiff still stir store straight strange strap straw street strip student
study stuff style sudden suit
supper supply support surface surprise swap switch system tail take talk tap team thread tight till time tip title together tool top total touch town track trade tree trick trim trip true trust try
tube turn twice twig type
under unit unite unless until upon upper useful usual value vegetable view village voice wall watchful weigh weight wet whatever wheel whenever wherever whether whichever while whole whose winner
wire wise wish within without wonder
work world worth wrap wrist write yard yet yourself zero
mom mommy dad daddy parents grandma grandpa teacher died own halfway shade
ace actually afternoon aha ai air airplane alligator almost always amazing ancient animal animals ant anteater ape apple apricot april armadillo arrive artist astronaut ate august autumn avocado awake
awesome backpack badger bagel bagpipe bake baker balance ball balloon banana banner barber bark barrel base baseball bases basket basketball bat battery beach bead bean bear beaver became bee been
beet
beetle began begun bell belly bench bent berry bike birthday biscuit bison bit blackberry blanket blew blood blown blueberry bluebird boat bodies body boil bold bone bones boo book boot booth bottle
bought
bounce bouncy bouquet bow bowl bowling boy boys bracelet brain brave bravo bread breathe breathing brick bridge bridges bright broccoli broke broken broom brought brownie brush bubble bucket bug build
builder building buildings built bulb bump bumpy bun bunny burp burped burping burps burrito bus busy butter butterfly button buzz bye cabbage cabin cake calendar calf calm camel camp canary candy
canoe
cantaloupe canvas cape captain car caramel card cardinal careful carpenter carpet carrot carry cart cartwheel cashew castle castles catch caterpillar caught cave celebrate celery cell cells cereal
certain
chalk chart chase cheer cheerful cheese cheetah chef cherry chest chests chew chick chicken chilly chip chipmunk chips chirp chocolate chomp chomped chomps chose chosen chrysalis chubby cinnamon clam
clap
clean clear clever climb cloud clouds cloudy clown clubhouse clue coach coconut cocoon cold collect colorful colt comet computer computers cook cookie cool copper corn cow coyote cozy crab cracker
cranberry crane crawl crayon crazy cream creamy cricket croak crocodile croissant crow crowd crown crumb crumbs crunch crunchy crystal crystals cub cucumber cuddle cup cupcake curious curly curtain
curvy
cushion cushions custard cute damp dance dancer dark dash day december decorate deep deer delicious deliver desert desk detective diamond did dig dinosaur dip dish dive diver dizzy doll dolphin done
donkey
donut doughnut dove dragon dragonfly drawbridge drawn drew drift drip drive driven driver drop drove drum dry duck duckling dug dusty eager eagle ears earth east eat eaten eel egg eggs elbow
electricity
elegant elephant elk engine enormous envelope eraser evening evidence exactly excited explorer extra eyelid fairy falcon fall fan fancy farmer feather february fed ferret ferry fetch fig finch
firefighter
firefly fish fisherman flag flamingo flap flash flashlight flew flip float floats flower flown fluffy flute flutter fly foal foggy fold football forest fork fossil fossils found fountain fox freeze
fresh
friday friend friendly friends fries frog frosting froze frozen fruit funny furry fuzzy galaxy gallop garden gardener garland garlic gas gather gave gear gears gecko geese gentle gerbil germ germs
ghost
giant gigantic giggle ginger giraffe girl girls given glad glass glide glitter globe gloomy glove glow glowing glue goal goals goat gobble goblin gold golden goldfish golf gone goodbye gooey goofy
goose
gorilla grape grapefruit grasshopper gravity gravy grew grin growl grown grumpy guest guitar gulp gulped gulps gum gummy guppy gymnastics ha had haha halfway hamster happy hare harp hat hatch hawk
heart
heat heavy hedgehog hee held hello helmet helper hen hero heroes heron hi hid hidden hill hills hippo hive hmm hockey hollow home honey honeydew hoop hoops hooray hop horn hornet horse hose hot howl
hug
huge hum hummingbird hung hungry hunt hut ice icing icy igloo iguana imagine inning insect instead instrument internet invent inventor invite iron island itty jaguar jam january jar jelly jellyfish
jewel
jigsaw jolly judo juggle juggler juicy july jump jumpy june jungle jupiter kangaroo karate kayak kept ketchup kettle kick kid kids kind king kingdom kite kitten kittens kiwi knee knew knight knights
knit
known koala ladder ladybug lake lamb lantern lasagna laugh launch lava leaf league leap leaves led left lego lemon lemonade lemur lent leopard lettuce lever librarian library lift light lighthouse
lightning lime lion liquid listen lively lizard llama lobster locket log lollipop lost loud lovely lucky lung lungs lynx macaw machine machines magic magician magnet magnetic magnets mailbox mammal
manatee
mango map marble march marker mars marshmallow mask may maybe meatball medal meerkat melon melt mermaid met metal meter method methods mice microscope midnight mighty milk milkshake mini mirror misty
mitten mix moat mole monday monkey monster month moon moose morning mosquito moth motor mountain mountains mouse muddy muffin mug mule munch muscle muscles mustard mystery nap nearly neat necklace
needlepoint neighbor nest net never newt nibble nibbled night ninja noisy noodle noon north nose notebook november nut oar oatmeal ocean october octopus odd often ogre olive omelet onion ooh oops
orange
orbit orca ornament ostrich otter oven owl ox oxygen oyster paddle page pail paint painter painting palace pan pancake panda panther papaya paper parade park parrot party pasta pastry patch path
patient
pea peach peacock peanut pear pebble pedal peek peel pelican pen pencil penguin pepper perch perhaps petal phew photo piano pick pickle picnic pie pigeon piglet pillow pilot pineapple pinwheel pirate
pizza
planet planets plant plastic plate platypus play player playground please plum pocket pointy polar pole poles polite pond pony pop popcorn popsicle porcupine poster postman pot potato potion potions
pour
practice prance present pretty pretzel prince princess prize probably program proud psst pudding puddle puffin puffy pulley pump pumpkin pumps puppet puppy purple purr puzzle quail quarter queen quiet
quilt quite rabbit raccoon race races radish raft rail rain rainbow rainforest rainy raisin rake ram ramp ran rang ranger raspberry rather ravioli read really referee reindeer reptile rest rhino
ribbon
rice ridden ride ring river roar robin robot robots rock rocket rode roll roof rooster root roots rope rose round row royal rubber rug rumble rumbled rumbles rumbling rumbly run rust rusty said sail
sailor
salad salamander salmon salty sand sandbox sandcastle sandwich sang saturday saturn sauce saucer sausage saw scarf scientist scoop scoot scooter score scored scores scramble sea seagull seahorse seal
season seasons seat seed seeds seen sent september shade shaded shadow shady shaggy shake share shark sheep shelf shell shh shield shields shine shiny ship shiver shoe shook shortcut shovel shrimp
shy silky silver simply sing singer sink sinks sip sit skate skateboard skater skates skating skeleton skiing skin skip skunk sky skyscraper sled sledding sleep sleepy slept slide slimy slipper
slippery
slither sloth slurp slurps smell smile smooth smoothie snack snail sneeze sniff snore snow snowball snowflake snowman snowy soar soccer sock sofa soft soil sold solid sometimes sorry sound soup sour
south
spaghetti sparkle sparrow speedy spell spells spent spicy spiky spin spinach spinner splash spoke spoken spoon spotted spread spring springy sprinkle spun square squash squeak squeaky squeeze squid
squint
squirrel squirt squishy stack stage stamp star starfish stars statue steam steep stem stick sticker sticky stingray stomach stomp stone stood stool stork storm stormy strategies strategy strawberry
stream
stretch stretchy string striped stroll strong stuck sugar suitcase summer sun sunday sung sunlight sunny sunshine superhero sure surf surfer surfing swam swan sway sweet swept swift swim swimmer
swimming
swing swirl swum swung syrup table taco tadpole taken tall tambourine tame tangerine tap taste tasty taught team teapot teeth telescope tennis tent thank thanks thick thin thing thirsty thought threw
throne thrown thumb thumbs thunder thursday ticket tickle tide tides tidy tiger tile tiny tiptoe tire tired toad toast today toes toffee told tomato tomorrow tongue tonight took tooth tore tortilla
tortoise toss toucan touchdown touchdowns tower towers toy tractor trail train trampoline tray treasure treasures treehouse tricky troll trophy trot trout truck truly trumpet tub tuesday tug tulip
tumble
tummy tuna tunnel turkey turtle twin twinkle twins twirl twist umbrella understood unicorn unicycle unpack unsure usually valley vanilla vase vest vet violin visit visitor volcano waddle waffle wag
wagon
wait walk walnut walrus wand wander warm was wash wasp watch water watermelon wave waves wavy weasel web wednesday week weekend welcome went were west whale wheel wheelbarrow wheels whirl whisper
whistle
whoops wide wiggle wiggly wild wind windmill windy wing wink winter wizard wizards wobble wobbly woke wombat won wonder wonderful wood wooden woodpecker wool woolly wore world worm worn wow writer
written
wrote xylophone yak yarn yawn yay yell yesterday yogurt young yoyo yum yummy zebra zigzag zip zipper zoo zoom zucchini
`.split(/\s+/);
// words that the lessons use now and then, but that he should not put together himself
const NOT =
  'gun die dead kill knife fire poison drug beer wine hell damn hate stupid dumb ugly fat police jail war bomb church god bible santa president school'.split(
    ' ',
  );
const all = [...new Set([...seen, ...MORE])].filter((w) => w && !NOT.includes(w)).sort(),
  has = new Set(all);
const forms = (w) =>
  [/s$/, /es$/, /ed$/, /d$/, /ing$/].map((r) => w.replace(r, '')).concat(w.replace(/ies$/, 'y'), w.replace(/ing$/, 'e'), w.replace(/(.)\1(?:ed|ing)$/, '$1'));
const keep = all.filter((w) => !forms(w).some((x) => x !== w && x.length > 3 && has.has(x)));
const lines = keep.reduce((l, w) => (l.at(-1).length + w.length > 205 ? [...l, w] : [...l.slice(0, -1), `${l.at(-1)} ${w}`.trim()]), ['']);
fs.writeFileSync(
  OUT,
  `// words.js: the words Professor Burpington may use. Made from every word that the game's own lessons, problems and tips say to children,
// and a list of harmless things to count. A word that is not here sends his reply back once, and then our own steps take over.
// Made by test/teacher-vocab.mjs. s, es, ed and ing are understood, so only the plain form stands here.
const LIST = \`
${lines.join('\n')}
\`;
const WORDS = new Set(LIST.split(/\\s+/).filter(Boolean));
const plainForms = (w) => [
  w,
  w.replace(/s$/, ''),
  w.replace(/es$/, ''),
  w.replace(/ies$/, 'y'),
  w.replace(/ves$/, 'f'),
  w.replace(/ves$/, 'fe'),
  w.replace(/ed$/, ''),
  w.replace(/d$/, ''),
  w.replace(/ing$/, ''),
  w.replace(/ing$/, 'e'),
  w.replace(/(.)\\1(?:ed|ing)$/, '$1'),
  w.replace(/i(?:er|est)$/, 'y'),
  w.replace(/(?:er|est)$/, ''),
  w.replace(/(.)\\1(?:er|est)$/, '$1'),
];
// Words in a text that the game does not know. Names he was given (his hero) are passed in.
export function strangeWords(text, names = []) {
  const known = new Set(names.map((n) => String(n).toLowerCase()));
  const all = String(text).toLowerCase().replace(/[’\`]/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) || [];
  return all.map((w) => w.replace(/'(?:s|re|ll|ve|m|d|t)$|'$/, '')).filter((w) => w.length > 1 && !known.has(w) && !plainForms(w).some((x) => WORDS.has(x)));
}
`,
);
console.log(`${keep.length} words, ${fs.statSync(OUT).size} bytes`);
