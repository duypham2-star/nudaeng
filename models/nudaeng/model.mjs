// An unofficial redraw of Nudaeng, a character by namjag: which parts he wears, and what he does in every state. The parts are drawn in parts.mjs.
// This is a model drawn by code. A new pet does not need any of this, only pictures: see models/README.md. The standing dog uses the 554 x 554 coordinates of its reference picture.
import { TAU, at, beat, bent, box, clamp, dot, feel, keys, map, mark, n, part, show, smooth, spot, touch, wave } from '../../draw.mjs';
import { SPEED, STEP, wear } from './parts.mjs';
import { stateOf } from '../../states.mjs';
import { ABOVE, ACTS, LOOKS, SHADOW, TOUCH, dressed } from './acts.mjs';
import { breath, felt, impact, onHead, stand, walking, zzz } from './pose.mjs';

/** The variant he wears for every part: the alias that the code uses, and the name of a variant in parts.mjs. `parts` in a model.json changes them. */
export const PARTS_WORN = {
  // Colors
  fur: 'cream',
  ink: 'black', //            every outline, the eyes and the nose

  // Body
  head: 'square', //          outline of the head, and where hats, glasses and eyes go
  ears: 'floppy',
  eyes: 'sleepy',
  closedEyes: 'calm',
  dizzyEyes: 'spirals',
  muzzle: 'grey', //          nose and mouth
  yawn: 'wide', //            the open mouth
  tongue: 'pink',
  body: 'pear', //            the trunk, how it bends, and where you can touch him
  arms: 'long',
  legs: 'short',
  paws: 'round', //           paws that hold a thing or an edge
  seated: 'thinker', //       the whole sitting dog, with its own head

  // Things he wears
  hat: 'party', //            finished
  hardHat: 'yellow', //       building
  headphones: 'pink', //      one helper
  glasses: 'round', //        reading

  // Things he uses
  laptop: 'silver', //        working
  mug: 'coffee', //           working
  cookie: 'chocolate', //     low on cookies, many helpers
  bat: 'yellow', //           hit an error
  fly: 'house', //            hit an error
  hammer: 'steel', //         building
  crate: 'wood', //           building
  nail: 'steel', //           building
  broom: 'straw', //          cleaning up
  soil: 'brown', //           searching: the hole, the heap and what flies
  bone: 'white', //           searching, and on the laptop, the box and the newspaper
  newspaper: 'dogNews', //    reading
  parcel: 'cardboard', //     carrying
  door: 'wood', //            peeking
  toilet: 'white', //         working for a long time

  // Things around him
  confetti: 'paper', //       finished
  star: 'gold', //            dizzy
  bulb: 'warm', //            thinking
  question: 'plain', //       thinking
  notes: 'black', //          one helper
  snore: 'blue', //           out of cookies: the bubble at his nose
  sleepMark: 'z', //          out of cookies, falling asleep
  dust: 'grey', //            cleaning up
  thought: 'cloud', //        working for a long time
  sweat: 'drop', //           working for a long time

  // Things of his acts, by the first act that uses them (acts.mjs)
  flower: 'pink', pot: 'clay', twig: 'leafy', //                                           a plant
  cat: 'grey', //                                                                          the cat on his head
  fedora: 'black', skateboard: 'pink', //                                                  walking
  book: 'blue', phone: 'dark', like: 'pink', //                                            reading
  clues: 'cork', progress: 'green', loadingEyes: 'dots', egg: 'fried', spatula: 'steel', // thinking
  sunglasses: 'black', darkLaptop: 'green', edged: 'bold', //                              working: the hacker, and loose words
  keyboard: 'white', bowTie: 'red', bowl: 'red', noodles: 'long', fork: 'steel', //        working: the piano and the noodles
  beard: 'white', cane: 'wood', spider: 'small', treadmill: 'grey', headband: 'pink', //   working for a long time
  plate: 'spinning', //                                                                    many sessions
  sign: 'white', megaphone: 'red', pawPad: 'pink', //                                      a question
  hideout: 'cardboard', bush: 'green', cape: 'red', capeKnot: 'gold', //                   the hunt
  drink: 'orange', crown: 'gold', litter: 'wood', baton: 'white', //                       helpers
  deerstalker: 'brown', magnifier: 'round', print: 'paw', chest: 'cardboard', tail: 'short', sheet: 'paper', // searching
  robot: 'round', suitcase: 'blue', small: 'cardboard', house: 'dog', //                   cleaning up and carrying
  medal: 'gold', trophy: 'gold', mic: 'silver', //                                         finished
  flame: 'orange', table: 'wood', //                                                       hit an error
  plea: 'cardboard', puppyEyes: 'wet', tin: 'empty', bib: 'white', dinner: 'fine', knife: 'steel', napkinCrumb: 'tiny', // low on cookies
  pillow: 'white', blanket: 'blue', battery: 'cells', socket: 'white', nightcap: 'blue', sheep: 'cloud', // out of cookies
  duck: 'rubber', //                                                                       dizzy
  puff: 'grey', prayer: 'paws', stamp: 'paw', //                                           smoke, folded paws, a print on cloth
};

// ---- The states ----
/** `seconds` is the length of the loop. Every movement must be back where it began by then. */
const all = {
  idle: { seconds: 4.8, draw: (t) => {
    const look = keys(t, [[1.1, 0], [1.3, -8], [2.4, -8], [2.65, 7], [3.7, 7], [3.95, 0]]);
    return stand({ ...breath(t), look: [look, 0], tilt: 0.5 * keys(t, [[1.2, 0], [1.6, -8], [2.5, -8], [3, 7], [3.8, 7], [4.3, 0]]), blink: beat(t, [1.2, 2.55, 3.85, 4.15]), earRight: -16 * beat(t, [3.1, 3.4], 0.14), earLeft: 14 * beat(t, [0.5], 0.16) });
  } },
  walk: { seconds: 2.4, draw: (t) => {
    const s = wave(t, STEP), phase = t / STEP;
    return stand({ lift: 18 + 4 * wave(t, STEP / 2, 0.1), lean: 7 + 9 * s, tilt: 2 - 3.5 * wave(t, STEP, -0.08), stretch: 0.012 * wave(t, STEP / 2, 0.1), look: [4, 0], blink: beat(t, [1.5]), earLeft: 9 * wave(t, STEP / 2, -0.15) + 4, earRight: 7 * wave(t, STEP / 2, -0.15) + 3,
      legs: () => walking(phase), armLeft: () => part.arms.left.rest(13 * s + 0.01), armRight: () => part.arms.right.rest(-13 * s) });
  } },
  question: { seconds: 1.6, draw: (t) => {
    const s = wave(t, 0.8), a = (17 + 23 * s) * TAU / 360, e = [376 + 4 * s, 286];
    return stand({ ...breath(t, 1.6), tilt: 3 + 2.5 * wave(t, 0.8, -0.1), lean: 3 * s, blink: beat(t, [1.1]), look: [5, -1], earLeft: 5 * wave(t, 0.8, -0.25), earRight: -5 * wave(t, 0.8, -0.25), armRight: () => part.arms.right.up(e, [e[0] + 82 * Math.sin(a) - 8, e[1] - 82 * Math.cos(a)]) })
      + show(1.6 * s, mark('M474 190Q482 208 477 230M496 178Q508 206 501 238', 5.5));
  } },
  stalk: { seconds: 1.6, draw: (t) => {
    // He creeps on low legs, then stops and wiggles before the jump.
    const creep = keys(t, [[0.75, 1], [0.95, 0], [1.5, 0], [1.6, 1]]), ready = 1 - creep, s = wave(t, 0.8), wiggle = ready * wave(t, 0.16);
    return stand({ lift: 12 * creep, stretch: -0.15 - 0.07 * ready + 0.01 * s * creep, belly: 0.05 + 0.05 * ready, lean: 46 + 10 * ready + 9 * wiggle, tilt: 9 + 3 * ready - 2 * wiggle, look: [8, 1], blink: 0.12, earLeft: 14 + 5 * wiggle, earRight: -12 + 5 * wiggle,
      legs: creep > 0.02 ? () => walking(t / 0.8) : undefined, armLeft: () => part.arms.left.desk([6, 372], [70 + 10 * s * creep, 408]), armRight: () => part.arms.right.up([408 + 6 * wiggle, 352], [424 - 10 * s * creep, 292 + 10 * ready]) });
  } },
  pounce: { seconds: 1.2, draw: (t) => {
    // Low, through the air with both paws first, and down again.
    const fly = keys(t, [[0.2, 0], [0.36, 1], [0.84, 1], [0.98, 0]]), low = 1 - fly, high = clamp((t - 0.3) / 0.6), arc = 4 * high * (1 - high);
    return stand({ lift: 30 * arc, stretch: 0.09 * fly - 0.17 * low * (t < 0.1 || t > 1.1 ? 0.5 : 1), belly: 0.07 * low - 0.05 * fly, lean: 30 * low + 14 * fly, tilt: 6 * low - 9 * fly, look: [8, 2], earLeft: 26 * fly, earRight: -30 * fly,
      legs: fly > 0.4 ? () => part.legs.hang(part.body.hips[0], -22 * fly) + part.legs.hang(part.body.hips[1], -26 * fly) : undefined,
      armLeft: () => part.arms.left.up([-10 + 14 * low, 288 + 70 * low], [20 + 30 * low, 196 + 180 * low]), armRight: () => part.arms.right.up([400, 268 + 70 * low], [440 - 20 * low, 186 + 140 * low]) });
  } },
  work: { seconds: 2.4, draw: (t) => {
    const busy = keys(t, [[1.4, 1], [1.5, 0], [2.3, 0], [2.4, 1]]), tap = (shift) => -11 * busy * Math.max(0, wave(t, 0.4, shift)), enter = keys(t, [[1.6, 0], [1.95, -40], [2.05, 2], [2.15, 0]]), jump = -5 * beat(t, [2.1], 0.08);
    return part.mug(t) + stand({ ...breath(t), tilt: -1 + 1.2 * busy * wave(t, 0.8), look: [3.5 * busy * wave(t, 0.8), 4], blink: beat(t, [1.6]), earLeft: 3 * wave(t, 0.8), earRight: -3 * wave(t, 0.8) - 8 * beat(t, [2.15], 0.12), front: () => part.laptop(jump),
      armLeft: () => part.arms.left.desk([12, 382], [84, 412 + tap(0) + jump]), armRight: () => part.arms.right.desk([350, 382 + enter * 0.5], [276, 412 + tap(0.5) + enter + jump]) });
  } },
  'long-work': { seconds: 4.8, draw: (t) => {
    const strain = keys(t, [[2.3, 0], [2.6, 1], [3.5, 1], [3.7, 0]]), relief = keys(t, [[3.6, 0], [3.8, 1], [4.4, 1], [4.7, 0]]);
    const dots = [0.35, 0.75, 1.15].map((a, i) => show(keys(t, [[a, 0], [a + 0.15, 1], [2.1, 1], [2.3, 0]]), dot(28 + i * 26, 62, 7.5, 7.5))).join('');
    const drop = (x, y, from) => { const p = clamp((t - from) / 0.7); return show(p > 0 && p < 1 ? 1.5 * Math.sin(p * Math.PI) : 0, at(x, y + 46 * p, 12, part.sweat())); };
    return part.seated(felt({ stretch: 0.008 * wave(t, 2.4) * (1 - strain) - 0.03 * strain + 0.022 * relief, tilt: 1.2 * wave(t, 4.8) + 3 * strain - 2 * relief, lean: -8 * strain + 4 * relief, shake: 3.2 * strain * wave(t, 0.1, 0.25), blink: Math.max(beat(t, [0.9, 1.8]), strain * 0.85, relief * 0.9), look: [keys(t, [[0.3, 0], [0.6, -5], [2.2, -5], [2.5, 0]]), 0], ears: 4 * relief * wave(t, 0.4) - 4 * strain, tail: 20 * relief * wave(t, 0.4) }))
      + show(keys(t, [[0.15, 0], [0.35, 1], [2.1, 1], [2.3, 0]]), part.thought()) + dots + drop(322, 92, 2.55) + drop(344, 124, 2.95);
  } },
  done: { seconds: 2.4, draw: (t) => {
    const u = (t % 0.6) / 0.6, air = clamp((u - 0.18) / 0.64), h = 4 * air * (1 - air), land = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : 0, up = 22 * h - 14 * land, side = Math.floor(t / 0.6) % 2 ? 1 : -1;
    return part.confetti(t, 2.4) + dot(182, 536, 92 - 26 * h, 7 - 2 * h, 'rgba(18,13,8,.13)') + at(0, -36 * h, 0, stand({ stretch: 0.05 * h - 0.09 * land, belly: 0.07 * land - 0.03 * h, tilt: 4 * side * h, blink: beat(t, [1.8]), earLeft: 24 * h, earRight: -24 * h,
      top: onHead((x, y, turn) => part.hat(x, y - 5 * smooth(h), 5 + 5 * side * h + turn)), armLeft: () => part.arms.left.up([-8, 292 - up * 0.3], [4 - 5 * h, 214 - up]), armRight: () => part.arms.right.up([372, 290 - up * 0.3], [370 + 5 * h, 214 - up]) }));
  } },
  hungry: { seconds: 4.8, draw: (t) => {
    const bite = keys(t, [[0.9, 0], [1.35, 1], [1.6, 1], [2.05, 0]]), chewing = keys(t, [[1.6, 0], [1.75, 1], [3, 1], [3.2, 0]]), sad = keys(t, [[3.2, 0], [3.6, 1], [4.4, 1], [4.75, 0]]), mix = (a, b) => a + (b - a) * bite;
    const hand = [mix(372, 282), mix(206, 262) + 14 * sad], elbow = [mix(376, 412), mix(286, 322) + 6 * sad], held = [hand[0] + mix(6, -18), hand[1] + mix(-40, -40)];
    const crumbs = [[-20, 0], [4, 0.08], [22, 0.03], [-6, 0.16], [14, 0.2], [-30, 0.12]].map(([x, d], i) => { const p = (t - 1.45 - d) / 0.8; return p > 0 && p < 1 ? part.cookie.crumb(256 + x + x * 0.8 * p, 226 + 290 * p * p, 5 - (i % 3)) : ''; }).join('');
    return stand({ ...breath(t), stretch: 0.01 * wave(t, 2.4) - 0.028 * sad, tilt: 5 * bite + 3 * sad + 1.4 * chewing * wave(t, 0.6), chew: chewing * (0.5 + 0.5 * wave(t, 0.3)), look: [7 * (1 - bite) * (1 - chewing), -2 + 2 * sad], blink: Math.max(beat(t, [0.6, 3.4, 4.3]), chewing * 0.55), earLeft: -5 * sad + 3 * chewing * wave(t, 0.6), earRight: 5 * sad - 3 * chewing * wave(t, 0.6),
      front: () => part.cookie.whole(...held, mix(0, -14)), armRight: () => part.arms.right.up(elbow, hand), over: () => crumbs });
  } },
  sleep: { seconds: 4.8, draw: (t) => {
    const b = wave(t, 2.4);
    return zzz(t, 4.8) + stand({ stretch: -0.02 + 0.02 * b, belly: 0.02 * wave(t, 2.4, -0.1), tilt: 7 + 2.5 * wave(t, 2.4, -0.15), asleep: true, earLeft: -4 + 2 * b, earRight: 6 * beat(t, [3.6, 3.85], 0.12), top: () => part.snore(19 - 11 * wave(t, 2.4, 0.05)) });
  } },
  error: { seconds: 4.8, draw: (t) => {
    const { bug } = touch;
    if (bug) return stand({ ...breath(t), tilt: 1 - bug.angle * 0.13, lean: bug.angle * 0.2, armRight: part.arms.right.grip, over: () => part.bat(bug.angle) }) + show(1.5 * bug.hit, impact()) + (bug.flat ? part.fly(bug.x, 522, 0.4, 188) : part.fly(bug.x, bug.y, Math.floor(t * 25) % 2 ? 0.45 : 1));
    const angle = keys(t, [[0.8, 0], [1.6, -36], [2.05, -38], [2.17, 9], [2.35, 3], [2.6, 0]]), hit = clamp(1 - Math.abs(t - 2.3) / 0.22), sits = t > 2.7 && t < 4, buzz = sits || (t > 1.1 && t < 2) ? 0 : 1;
    const x = keys(t, [[0.7, 424], [1.1, 452], [2.02, 452], [2.3, 372], [2.7, 214], [4, 214], [4.25, 352], [4.5, 440], [4.8, 424]]), y = keys(t, [[0.7, 350], [1.1, 478], [2.02, 478], [2.3, 150], [2.7, 70], [4, 70], [4.25, 40], [4.5, 180], [4.8, 350]]);
    const loop = t < 0.7 ? [18 * Math.sin(TAU * t / 0.7), 14 * Math.sin(TAU * t / 0.35)] : [0, 0];
    return stand({ ...breath(t), tilt: keys(t, [[0.6, 1], [1.2, 5], [2.05, 6], [2.3, 1], [2.9, -2], [3.9, -2], [4.6, 1], [4.8, 1]]), lean: keys(t, [[0.9, 0], [1.7, -7], [2.05, -7], [2.2, 9], [2.7, 0]]), look: keys(t, [[0.6, [6, 0]], [1.1, [7, 4]], [2.1, [7, 4]], [2.35, [4, -3]], [2.8, [2, -5]], [3.9, [2, -5]], [4.4, [6, -1]], [4.8, [6, 0]]]), blink: beat(t, [3.2, 3.5]), earLeft: 14 * beat(t, [2.25], 0.2), earRight: -14 * beat(t, [2.25], 0.2), armRight: part.arms.right.grip, over: () => part.bat(angle) })
      + show(1.5 * hit, impact()) + part.fly(x + loop[0] + buzz * 3 * wave(t, 0.15), y + loop[1] + buzz * 3 * wave(t, 0.2), sits ? 0.75 : Math.floor(t * 12.5 + 0.01) % 2 ? 0.45 : 1);
  } },
  think: { seconds: 4.8, draw: (t) => {
    const idea = keys(t, [[2.8, 0], [3, 1], [4.4, 1], [4.8, 0]]), pop = keys(t, [[2.85, 0], [3.05, 1.2], [3.2, 1], [4.4, 1], [4.55, 0]]), mix = (a, b) => a + (b - a) * idea, s = (1 - idea) * wave(t, 0.4);
    return stand({ ...breath(t), tilt: mix(6, -3) + 1.2 * s, look: [mix(4, 5), -5], blink: beat(t, [0.9, 2.1, 3]), earLeft: 14 * beat(t, [3], 0.25), earRight: -14 * beat(t, [3], 0.25),
      armRight: () => part.arms.right.up([mix(438, 384), mix(214, 288)], [mix(292, 398) + 9 * s, mix(100, 196) + 5 * s]) })
      + [[366, 34, 0], [408, 72, 0.35]].map(([x, y, d], i) => show(keys(t, [[0.3 + d, 0], [0.5 + d, 1], [2.5, 1], [2.7, 0]]), at(x, y, 10 + 6 * wave(t, 1.2, i / 3), part.question(), 1 - i * 0.3))).join('') + (pop > 0.01 ? at(318, 6, 8, part.bulb(), pop) : '');
  } },
  'one-helper': { seconds: 2.4, draw: (t) => {
    const b = wave(t, 0.6), s = wave(t, 1.2);
    return stand({ stretch: 0.014 * b, belly: -0.012 * b, tilt: 6 * s, lean: 9 * s, blink: 0.55, look: [0, 1], earLeft: 5 * b, earRight: -5 * b, armLeft: () => part.arms.left.rest(6 + 5 * b), armRight: () => part.arms.right.rest(-6 - 5 * b), top: part.headphones })
      + [0, 1, 2].map((i) => { const p = (t / 2.4 + i / 3) % 1, left = i === 1; return show(2.6 * Math.sin(p * Math.PI), at((left ? 24 : 372) + (left ? -26 : 40) * p + 9 * Math.sin(p * 9), 150 - 170 * p, 8 * Math.sin(p * 9), i === 2 ? part.notes.pair() : part.notes.one(), 0.8 + 0.3 * p)); }).join('');
  } },
  'many-helpers': { seconds: 2.4, draw: (t) => {
    // Three cookies, half a second in the air each way, and a short rest in each paw.
    const CYCLE = 1.2, FLY = 0.7, TOP = 262, y0 = 236, out = [-24, 416], into = [4, 388];
    const rest = (from) => { const w = (((t - from) / 0.4) % 1 + 1) % 1; return w < 0.45 ? [w / 0.45, 22 * Math.sin((w / 0.45) * Math.PI)] : [1 - smooth((w - 0.45) / 0.55), 0]; };
    const place = (side, [k, dy]) => [out[side] + (into[side] - out[side]) * k, y0 + dy], [lx, ly] = place(0, rest(0.22)), [rx, ry] = place(1, rest(0.02));
    const cookies = [0, 1, 2].map((i) => {
      const u = ((t / CYCLE + i / 3) % 1) * 2, from = u < 1 ? 0 : 1, v = u % 1, p = v / FLY, q = (v - FLY) / (1 - FLY), to = 1 - from;
      const [x, y] = v < FLY ? [into[from] + (out[to] - into[from]) * p, y0 - 4 * (TOP - 62 * from) * p * (1 - p)] : place(to, [q, 22 * Math.sin(q * Math.PI)]);
      return at(x, y, 0, part.cookie.whole(0, 0, 360 * (t / CYCLE + i / 3)), 0.7);
    }).join('');
    return stand({ stretch: 0.012 * wave(t, 0.4), tilt: 4 * wave(t, 1.2), look: [7 * wave(t, 1.2, 0.1), -5], earLeft: 5 * wave(t, 0.4, 0.2), earRight: -5 * wave(t, 0.4, 0.2), armLeft: () => part.arms.left.up([-4, 342], [lx, ly + 40]), armRight: () => part.arms.right.up([374, 342], [rx, ry + 40]), over: () => cookies });
  } },
  'clean-up': { seconds: 2.4, draw: (t) => {
    const s = wave(t, 1.2), a = 37 + 10 * s, r = a * TAU / 360, gx = 212 + 12 * s, gy = 506 - 258 * Math.cos(r), on = (d) => [gx + d * Math.sin(r), gy + d * Math.cos(r)];
    const dust = [0, 1, 2, 3].map((i) => { const p = ((t / 1.2 + 0.86 - i * 0.05) % 1) / 0.62; return p < 1 ? show(2.4 * (1 - p), part.dust(432 + (46 + i * 16) * p, 516 - (12 + 17 * i) * p, 5 + (13 - i * 1.5) * Math.sin(Math.min(1, p * 1.4) * 1.57))) : ''; }).join('');
    const scraps = ['#ff8fa3', '#fff', '#6fa8f5'].map((c, i) => { const p = ((t / 1.2 + 0.84 - i * 0.04) % 1) / 0.7; return p < 1 ? show(3 * (1 - p), at(430 + (70 + 12 * i) * p, 518 - (150 + 50 * i) * p * (1 - p), 300 * p + 40 * i, box('M-8 -6L8 -7L7 7L-7 6Z', c, 3.5))) : ''; }).join('');
    return stand({ ...breath(t), lean: 9 + 8 * s, tilt: 4 + 3 * s, look: [7, 5], blink: beat(t, [1.75]), earLeft: 5 * wave(t, 1.2, -0.12), earRight: 5 * wave(t, 1.2, -0.12),
      armLeft: () => part.arms.left.desk([8, 388], on(-22)), armRight: () => part.arms.right.desk([380, 366], on(70)), over: () => part.broom(gx, gy, -a) + part.paws.over(...on(-22), -20) + part.paws.over(...on(70), 30) }) + dust + scraps;
  } },
  search: { seconds: 4.8, draw: (t) => {
    const found = keys(t, [[2.7, 0], [3.1, 1], [4.25, 1], [4.7, 0]]), d = 1 - found, mix = (a, b) => a + (b - a) * found, f = TAU * t / 0.4;
    const right = [mix(372 + 26 * Math.cos(f), 398), mix(494 + 22 * Math.sin(f), 176)], left = [mix(306 - 26 * Math.cos(f), 62), mix(494 - 22 * Math.sin(f), 420)];
    const clods = Array.from({ length: 7 }, (_, i) => { const at0 = t / 0.8 + i / 7, p = at0 % 1, born = t - p * 0.8; return born < 2.6 && born > -0.75 || t > 4.7 ? part.soil.clod(350 + (70 + (i * 37) % 70) * p * (i % 3 ? 1 : 0.55), 505 - (4 * (150 + (i * 53) % 110)) * p * (1 - p) + 16 * p, 6 + i % 4, i * 50 + 300 * p) : ''; }).join('');
    return stand({ lean: 46 * d + 2 * d * wave(t, 0.4), tilt: mix(11, -4), stretch: -0.07 * d + 0.012 * d * wave(t, 0.4) + 0.01 * found, look: [mix(6, 6), mix(5, -5)], blink: beat(t, [1.4, 3.3]), earLeft: 8 * d * wave(t, 0.4, 0.2) + 16 * beat(t, [3.1], 0.2), earRight: 8 * d * wave(t, 0.4, 0.2) - 16 * beat(t, [3.1], 0.2),
      front: () => part.soil.hole(), armLeft: () => part.arms.limb([mix(112, 64), mix(318, 292)], [mix(190, 14), mix(430, 360)], left, mix(0.12, 0.3)), armRight: () => part.arms.right.up([mix(410, 386), mix(392, 290)], right),
      over: () => part.soil.lip() + clods + part.soil.mound() + (found > 0.35 ? at(right[0] + 2, right[1] - 20, -24, part.bone(), 1.75) : '') }) + show(keys(t, [[3.05, 0], [3.2, 1], [4.1, 1], [4.25, 0]]) * (0.65 + 0.5 * wave(t, 0.4)), mark('M448 92L462 76M464 128L484 124M398 88L396 68', 5.5));
  } },
  doze: { seconds: 4.8, draw: (t) => {
    const yawn = keys(t, [[0.2, 0], [0.6, 1], [1.15, 1], [1.45, 0]]), nod = keys(t, [[1.4, 0], [1.95, 9], [2.1, 3], [2.6, 13], [2.78, 5], [3.3, 17], [3.8, 17], [3.88, -5], [4.5, 0]]), jump = clamp(1 - Math.abs(t - 4) / 0.16), shock = t > 3.82 && t < 4.4;
    return stand({ ...breath(t), lift: 34 * Math.sin(jump * Math.PI / 2), stretch: 0.035 * yawn - 0.0022 * nod + 0.03 * jump, tilt: nod - 7 * yawn, chew: 0.6 * yawn, asleep: (t > 2.95 && t < 3.82) || yawn > 0.7, blink: Math.max(yawn, keys(t, [[1.4, 0], [1.95, 0.9], [2.1, 0.35], [2.6, 1], [2.78, 0.5], [3, 1], [3.8, 1], [3.86, 0]]), beat(t, [4.55])), look: [0, shock ? -2 : 2],
      earLeft: 30 * jump, earRight: -30 * jump, top: () => (yawn > 0.05 ? part.yawn(yawn) : ''),
      ...(shock ? { armLeft: () => part.arms.left.up([-2, 306], [6, 238 - 16 * jump]), armRight: () => part.arms.right.up([372, 304], [370, 238 - 16 * jump]) } : {}) })
      + [0, 1].map((i) => { const p = clamp((t - 2.9 - i * 0.35) / 0.9); return t < 3.82 ? show(4 * p, at(338 + 50 * p, 150 - 90 * p, 6, part.sleepMark(), 0.55 + 0.4 * p)) : ''; }).join('') + show(keys(t, [[3.84, 0], [3.9, 1], [4.4, 1], [4.55, 0]]), at(362, 36, 10, mark('M0 -34L0 2', 9) + spot(0, 20, 6, 6)));
  } },
  'many-sessions': { seconds: 2.4, draw: (t) => {
    const BEAT = 0.8, u = (t % BEAT) / BEAT, k = Math.min(2, Math.floor(t / BEAT)), heights = [36, 24, 12, 0], after = u >= 0.5, h = heights[k + (after ? 1 : 0)] * (k === 0 ? keys(t, [[0, 0.05], [0.14, 1]]) : 1), y = 440 - heights[k + 1] - 30;
    const [hx, hy, a] = keys(u, [[0, [384, 320, 40]], [0.3, [366, 262, -14]], [0.5, [386, y, 92]], [0.62, [386, y - 5, 82]], [1, [384, 320, 40]]]), hit = clamp(1 - Math.abs(u - 0.56) / 0.12);
    return stand({ ...breath(t), stretch: 0.012 * wave(t, BEAT) - 0.02 * hit, lean: 5 + 7 * hit, tilt: 4 + 3 * hit, look: [7, 4], blink: hit, earLeft: 8 * hit, earRight: -8 * hit, top: part.hardHat, front: () => part.crate() + part.nail(h), armRight: () => bent(null, () => at(hx, hy, a, part.hammer())) + part.arms.right.up([398, (288 + hy) / 2 + 18], [hx, hy]) })
      + show(1.6 * hit, mark('M450 424L434 430M506 424L522 430M510 402L526 394', 5.5));
  } },
  read: { seconds: 4.8, draw: (t) => {
    const turn = keys(t, [[3, 1], [3.7, -1]]), scan = keys(t, [[0, -6], [1, 6], [1.2, -6], [2.2, 6], [2.5, 0], [3.1, 6], [3.7, -6], [4.6, 6], [4.8, -6]]), rustle = 3 * beat(t, [3.05, 3.7], 0.2);
    return stand({ ...breath(t), tilt: 1.5 + scan * 0.25, look: [scan, 4], blink: beat(t, [1.1, 2.6, 4.6]), chew: 0.5 * beat(t, [2.4, 2.7], 0.15), earRight: -12 * beat(t, [4.1], 0.14), top: part.glasses, armLeft: () => part.arms.left.desk([24, 372], [76, 372 - rustle]), armRight: () => part.arms.right.desk([374, 372], [338, 372 - rustle]), over: () => part.newspaper(turn, rustle) + part.paws.over(66, 372 - rustle, -20) + part.paws.over(346, 372 - rustle, 20) });
  } },
  carry: { seconds: 2.4, draw: (t) => {
    const s = wave(t, STEP), phase = t / STEP, dy = -14 - 5 * wave(t, STEP / 2, 0);
    return stand({ lift: 18 + 4 * wave(t, STEP / 2, 0.1), lean: -3 + 7 * s, tilt: -2 - 3 * wave(t, STEP, -0.08), look: [5, 0], blink: beat(t, [1.5]), earLeft: 8 * wave(t, STEP / 2, -0.15) + 3, earRight: 6 * wave(t, STEP / 2, -0.15) + 2,
      legs: () => walking(phase), armLeft: () => part.arms.left.desk([-4, 400], [104, 432 + dy]), armRight: () => part.arms.right.desk([372, 400], [262, 432 + dy]), over: () => at(183, 372 + dy, 1.8 * s, part.parcel()) + part.paws.over(106, 434 + dy + 1.4 * -s, 10) + part.paws.over(260, 434 + dy + 1.4 * s, -10) });
  } },
  peek: { seconds: 4.8, draw: (t) => {
    // At the edge of the screen half of him always shows, and he leans out further. In a doorway he hides first and comes out almost whole.
    const { out, wall = true } = touch, [hidden, rest, most] = wall ? [296, 236, 62] : [168, 156, 88], edge = out === undefined ? keys(t, [[0, hidden], [0.35, rest], [1.2, rest], [1.6, most + 0.32 * (rest - most)], [2, most], [3.7, most], [4.2, rest], [4.8, hidden]]) : rest + 8 - (rest + 8 - most) * out, up = smooth(1.1 - 2 * (edge - most) / (rest - most)), mix = (a, b) => a + (b - a) * up;
    const s = wave(t, 0.8), a = (17 + 23 * s) * TAU / 360, e = [mix(334, 376), mix(340, 286)], dog = stand({ ...breath(t), ...dressed(t), tilt: 7 - 2 * up, lean: 12, look: [6, 0], blink: beat(t, [0.8, 1.45, 3.2]), earRight: -12 * beat(t, [0.6], 0.14), armRight: () => part.arms.right.up(e, [mix(322, e[0] + 82 * Math.sin(a) - 8), mix(402, e[1] - 82 * Math.cos(a))]) });
    const paws = !wall ? part.paws.hook(338, 8 + 10 * up) : up > 0.15 ? part.paws.grip(0, 345, up, -90) : '';
    const scene = `<svg x="0" y="-78" width="520" height="640" viewBox="0 -78 520 640"><g transform="translate(${n(-edge)} 0)">${dog}</g>${wall ? '' : paws}</svg>`;
    return wall ? `<g transform="translate(92 0)">${scene}${part.door()}${paws}</g>` : scene;
  } },
  dizzy: { seconds: 2.4, draw: (t) => {
    const stars = (front) => () => { const [cx, cy] = part.head.top, [x, y] = map(cx, cy - 20); return bent(null, () => [0, 1, 2, 3].map((i) => { const f = TAU * (t / 2.4 + i / 4), near = Math.sin(f); return near >= 0 === front ? at(x + 122 * Math.cos(f), y + 24 * near, 40 * Math.sin(f * 2), part.star(), 0.95 + 0.25 * near) : ''; }).join('')); };
    return stand({ lean: 17 * wave(t, 2.4), tilt: -8 * wave(t, 2.4, 0.08), stretch: 0.015 * wave(t, 1.2), earLeft: 9 * wave(t, 2.4, -0.15), earRight: 9 * wave(t, 2.4, -0.15), eyes: () => part.dizzyEyes(t / 1.2), armLeft: () => part.arms.left.rest(9 * wave(t, 2.4, -0.1)), armRight: () => part.arms.right.rest(9 * wave(t, 2.4, -0.1)),
      back: stars(false), top: () => part.tongue() + stars(true)() });
  } },
};

// ---- Holding on to an edge of the screen ----
/** Where each edge lies in his coordinates. Nothing is drawn past it, so the picture can sit right against the edge. */
const EDGES = { left: 0, right: 508, top: 36, bottom: 531 };
const clip = (x, y, w, h, inner) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${inner}</svg>`;
function hang(t) {
  const loose = keys(t, [[2.4, 0], [2.8, 1], [4.1, 1], [4.5, 0]]), turn = 4 * wave(t, 2.4) + 7 * loose, kick = wave(t, 0.6), s = wave(t, 0.4), mix = (a, b) => a + (b - a) * loose, r = -turn * TAU / 360, y0 = EDGES.top;
  // His paws stay on the edge while the rest of him swings.
  const still = (x, y) => [200 + (x - 200) * Math.cos(r) - (y - y0) * Math.sin(r), y0 + (x - 200) * Math.sin(r) + (y - y0) * Math.cos(r)];
  const dog = stand({ ...breath(t), ...dressed(t), lift: 16, tilt: -0.6 * turn, look: keys(t, [[0.4, [0, 5]], [0.7, [-7, 4]], [1.4, [-7, 4]], [1.7, [6, 4]], [2.4, [6, 4]], [2.8, [6, 0]], [4.2, [6, 0]], [4.6, [0, 5]]]), blink: beat(t, [0.55, 1.55, 3.4]), earLeft: 1.4 * turn, earRight: 1.4 * turn,
    legs: () => part.legs.hang(part.body.hips[0], 9 * kick - 3) + part.legs.hang(part.body.hips[1], -9 * kick + 3), armLeft: () => part.arms.left.up([4, 176], still(82, y0 + 8)), armRight: () => part.arms.right.up([mix(392, 380), mix(176, 280)], ((a, b) => [mix(a[0], b[0]), mix(a[1], b[1])])(still(336, y0 + 8), [404 + 18 * s, 196 + 5 * Math.abs(s)])) });
  return clip(-58, y0, 624, 520, `<g transform="rotate(${n(turn)} 200 ${y0})">${dog}</g>`);
}
function popUp(t) {
  const { out } = touch, y0 = EDGES.bottom, down = out === undefined ? keys(t, [[0, 345], [0.4, 322], [1.5, 322], [1.9, 200], [3.7, 200], [4.2, 322], [4.8, 345]]) : 330 - 130 * out, up = smooth((280 - down) / 60), s = wave(t, 0.8), a = (17 + 23 * s) * TAU / 360, e = [376 + 4 * s, 286];
  const dog = stand({ ...breath(t), ...dressed(t), tilt: 3 * up + 2 * up * s, look: out === undefined ? keys(t, [[0.4, [0, -3]], [0.6, [-8, -2]], [0.95, [-8, -2]], [1.15, [8, -2]], [1.5, [8, -2]], [1.9, [4, 0]], [4.2, [4, 0]], [4.7, [0, -3]]]) : [0, -2], blink: beat(t, [0.5, 1.05, 3]), earRight: -5 * up * s,
    armRight: () => part.arms.right.up(e, [e[0] + 82 * Math.sin(a) - 8, e[1] + (1 - up) * 120 - 82 * Math.cos(a)]) });
  return clip(-58, -78, 624, y0 + 78, `<g transform="translate(0 ${n(down)})">${dog}</g>` + part.paws.grip(62, y0, 1) + part.paws.grip(356, y0, 1 - up));
}
const edges = {
  'edge-left': (t) => all.peek.draw(t), 'edge-right': (t) => `<g transform="translate(${EDGES.right} 0) scale(-1 1)">${all.peek.draw(t)}</g>`, 'edge-top': hang, 'edge-bottom': popUp,
};
/** Hanging by the scruff. */
const held = () => stand({ stretch: 0.07, belly: -0.05 });
/** A cookie from you: the bite and the chewing out of the longer state. */
const eat = (t) => all.hungry.draw(t + 1.05);

/** Every state with its acts and the lines he says for each. `says` in a model.json changes the lines. */
const acts = (says) => Object.fromEntries([...Object.keys(all), 'held', 'eat'].map((state) => [state, Object.fromEntries([state, ...Object.keys(ACTS).filter((name) => stateOf(name) === state)].map((name) => [name, says[name] ?? ACTS[name]?.says ?? []]))]));

let worn;
export function make({ title, parts = {}, says = {} }) {
  const own = { ...PARTS_WORN, ...parts }, dress = (set) => { if (worn !== set) { wear(set); worn = set; } };
  dress(own);
  return {
    title, acts: acts(says), looks: Object.fromEntries(Object.entries(LOOKS).map(([state, looks]) => [state, Object.fromEntries(Object.entries(looks).map(([name, { says: lines = [] }]) => [`${state}.${name}`, lines]))])),
    posters: Object.fromEntries(Object.entries(ACTS).filter(([, { poster }]) => poster !== undefined).map(([name, { poster }]) => [name, poster])),
    high: Object.entries(LOOKS).flatMap(([state, looks]) => Object.keys(looks).filter((name) => looks[name].high).map((name) => `${state}.${name}`)), speed: SPEED, body: { ...part.body, touch: { ...part.body.touch, ...TOUCH } }, crown: 210, swats: true, eating: 2.1,
    above: { done: 145, 'many-sessions': 65, think: 65, 'long-work': 80, 'one-helper': 50, dizzy: 50, ...ABOVE },
    // In `done` he jumps, so he draws his own shadow.
    shadow: { standing: [182, 104], 'long-work': [285, 125], done: null, ...SHADOW },
    edges: {
      left: { line: EDGES.left, mouth: (out) => [190 + 72 * out, 98] }, right: { line: EDGES.right, mouth: (out) => [EDGES.right - 190 - 72 * out, 98] },
      top: { line: EDGES.top, mouth: () => [200, 545] }, bottom: { line: EDGES.bottom, mouth: (out) => [210, 390 - 130 * out] },
    },
    seconds: (name) => (ACTS[name] ?? all[name])?.seconds ?? 4.8,
    /** `hand.parts` changes parts for this picture only, for example { bat: 'wood' }. */
    draw(name, t = 0, hand = {}) {
      dress(hand.parts ? { ...own, ...hand.parts } : own); feel(hand);
      try { return { move: '', picture: ({ held, eat }[name] ?? edges[name] ?? (ACTS[name] ?? all[name]).draw)(t) }; } finally { feel({}); }
    },
  };
}
