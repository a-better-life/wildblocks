// family.js: one family code, typed once on each device, and every player's game follows him. Only on the web page: inside Claude the page has its own database.
import { OPTIONS } from './options.js';
const KEY = 'wildblocks-family', URL_ = '/api/save';
const W = 'ACORN ALIEN ANCHOR APPLE ARROW BACON BADGE BAGEL BAKER BANANA BANJO BARN BASKET BEACH BEAR BEAVER BELL BERRY BIKE BIRD BISON BLOCK BOAT BONGO BOOK BOOT BOTTLE BRAVE BREAD BRICK BRIDGE BROOM BUBBLE BUCKET BUNNY BURGER BUTTON CABIN CACTUS CAKE CAMEL CAMP CANDLE CANDY CANOE CARROT CASTLE CHALK CHEESE CHERRY CIRCUS CLAY CLOCK CLOUD CLOVER COCOA COMET COOKIE CORAL CORN COTTON COWBOY CRAB CRAYON CROWN CUPCAKE DAISY DANCE DESERT DINGO DINNER DOLLAR DONKEY DONUT DOOR DRAGON DRUM DUCK EAGLE EARTH ELBOW EMU ENGINE FALCON FARM FEATHER FERRY FIDDLE FINGER FISH FLAG FLUTE FOREST FOSSIL FOX FROG GARDEN GARLIC GECKO GIANT GIRAFFE GLOBE GLOVE GOAT GOOSE GRAPE GUITAR HAMMER HARBOR HAT HAWK HEDGE HELMET HERO HIPPO HONEY HORSE HOTEL ICE IGLOO INSECT ISLAND JACKET JAGUAR JELLY JEWEL JUICE JUNGLE KAYAK KETTLE KITE KIWI KOALA LADDER LAKE LAMP LASSO LEMON LEOPARD LETTER LIGHT LION LIZARD LLAMA LOBSTER MAGIC MAGNET MANGO MAPLE MARBLE MEADOW MELON MITTEN MONKEY MOON MOOSE MOUSE MUFFIN MUSIC NAPKIN NEEDLE NEST NICKEL NOODLE OCEAN OLIVE ONION ORANGE ORBIT OTTER OWL OYSTER PADDLE PAINT PALACE PANCAKE PANDA PAPER PARADE PARROT PEACH PEANUT PEBBLE PENCIL PENGUIN PEPPER PIANO PICKLE PICNIC PILLOW PILOT PIRATE PIZZA PLANET POCKET PONY POPCORN POTATO PUDDLE PUMPKIN PUPPET PUZZLE RABBIT RACCOON RADIO RAINBOW RIVER ROBIN ROBOT ROCKET SADDLE SAILOR SALAD SAND SEAL SHARK SHELL SILVER SKATE SNAIL SOCCER SPIDER SPOON STAR STORM SUMMER SUNSET TABLE TACO TENT TIGER TOAST TOMATO TRAIN TULIP TUNNEL TURTLE VALLEY VIOLIN WAFFLE WAGON WALRUS WHALE WINDOW WINTER WIZARD WOLF YOGURT ZEBRA ZIPPER'.split(' ');
const rnd = (n) => { const a = new Uint32Array(1), top = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; };
export const makeCode = () => { const w = []; while (w.length < 4) { const x = W[rnd(W.length)]; if (!w.includes(x)) w.push(x); } return `${w.join('-')}-${10 + rnd(90)}`; };
// However it is typed (small letters, spaces, dots), it becomes the same code. null: this can not be one.
export const tidy = (t) => { const p = String(t).toUpperCase().match(/[A-Z]+|\d+/g) || []; return p.length === 5 && p.slice(0, 4).every(x => W.includes(x)) && /^\d\d$/.test(p[4]) ? p.join('-') : null; };
export const wrongWord = (t) => (String(t).toUpperCase().match(/[A-Z]+/g) || []).find(x => !W.includes(x)) || '';
export const familyCode = () => { try { return tidy(localStorage.getItem(KEY) || ''); } catch { return null; } };
export const keepCode = (c) => { try { c ? localStorage.setItem(KEY, c) : localStorage.removeItem(KEY); return true; } catch { return false; } };
export const canShare = () => OPTIONS.familySave && !globalThis.window?.claude?.use && /^https?:$/.test(globalThis.location?.protocol || ''); // the page itself decides, the server only answers
async function call(o) {
  const body = JSON.stringify(o), r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: new Blob([body]).size < 60000 }); let j = {}; try { j = await r.json(); } catch { /* not our server */ }
  if (!r.ok) throw Object.assign(new Error(j.error || 'http ' + r.status), { status: r.status, why: j.error }); return j;
}
export const startFamily = async () => { for (let k = 0; k < 4; k++) { const c = makeCode(); try { await call({ op: 'new', code: c }); return c; } catch (e) { if (e.why !== 'taken') throw e; } } throw new Error('taken'); };
export const findFamily = async (code) => { try { return (await call({ op: 'all', code })).slots; } catch (e) { if (e.status === 404 && e.why === 'none') return null; throw e; } };
// The same small set of calls that save.js knows from the page's own database.
export function familyDb(code) {
  const tag = {}, snap = (d) => ({ exists: !!d, data: () => d }); let both = null; // one trip fetches everybody
  const all = () => both ||= call({ op: 'all', code }).then(r => { for (let i = 0; i < 6; i++) tag[i] = r.slots[i]?.t || null; return r.slots; }).finally(() => setTimeout(() => { both = null; }, 400));
  return { web: true, doc(path) { const i = +path.split('-').pop(); return {
    get known() { return i in tag; }, async get() { return snap((await all())[i]); },
    async set(v) { try { tag[i] = (await call({ op: 'put', code, i, t: tag[i] || null, doc: v })).t; } catch (e) { if (e.status === 409) { delete tag[i]; both = null; } throw e; } },
    async delete() { await call({ op: 'del', code, i }); tag[i] = null; both = null; },
  }; } };
}
