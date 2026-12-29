// The other things he does in a state. Each act is `'state.name': { seconds, says, draw }`: the length of its loop, the lines he says for it, and the picture at the time t. `poster` is its best moment, for the board.
// He picks one at random when a state begins, so an act must make sense from any moment. `seconds` has to divide 4.8, because the board loops in that time.
import { TAU, at, beat, bent, clamp, dot, keys, map, mark, part, show, smooth, touch, wave } from '../../draw.mjs';
import { SPEED, STEP } from './parts.mjs';
import { breath, helper, onHead, sized, stand, walking } from './pose.mjs';

const { sin, cos, PI, max, min, floor } = Math, mix = (a, b, k) => a + (b - a) * k;
/** Two places at once: k = 0 gives a, k = 1 gives b. */
const between = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const left = (elbow, paw) => () => part.arms.left.up(elbow, paw), right = (elbow, paw) => () => part.arms.right.up(elbow, paw), lowLeft = (elbow, paw) => () => part.arms.left.desk(elbow, paw), lowRight = (elbow, paw) => () => part.arms.right.desk(elbow, paw);
/** Musical notes that rise from (x, y). */
const notes = (t, x, y, across = 40) => [0, 1, 2].map((i) => { const p = (t / 2.4 + i / 3) % 1; return show(2.6 * sin(p * PI), at(x + across * (i - 1) + 10 * sin(p * 9), y - 130 * p, 8 * sin(p * 9), i === 1 ? part.notes.pair() : part.notes.one(), 0.8 + 0.25 * p)); }).join('');
const drops = (t, list) => list.map(([x, y, dx, late]) => { const p = ((t / 1.2) + late) % 1; return show(3 * (1 - p), at(x + dx * p, y - 40 * p + 90 * p * p, dx * 0.8, part.sweat(), 0.95)); }).join('');
const smoke = (t, x, y, i = 0, size = 1) => [0, 0.5].map((d) => { const p = (t / 2.4 + i * 0.31 + d) % 1; return show(2.4 * sin(p * PI), part.puff(x + 12 * sin(p * 7 + i), y - 90 * p, size * (0.5 + 0.6 * p))); }).join('');
/** One thing thrown out of something: it flies from (x, y) and is gone at the end of the loop. */
const thrown = (p, x, y, dx, high, inner) => (p <= 0 || p >= 1 ? '' : show(5 * (1 - p), at(x + dx * p, y - 4 * high * p * (1 - p) + 40 * p, dx * 2.4 * p, inner)));

export const ACTS = {
  // ---- Free time ----
  'idle.plant': { seconds: 4.8, says: ['You see nothing. I am a plant.', 'Please water me with cookies.'], draw: (t) => {
    const look = keys(t, [[0.9, 0], [1.1, -9], [2.1, -9], [2.4, 9], [3.5, 9], [3.8, 0]]), s = wave(t, 2.4);
    return stand({ ...breath(t), lean: 5 * wave(t, 4.8), tilt: 1.5 * s, look: [look, 0], blink: beat(t, [2.25, 4.3]), top: onHead((x, y, a) => part.flower(x, y - 2, a + 6 * wave(t, 2.4, -0.1))), front: part.pot,
      armLeft: () => part.arms.left.up([-12, 346], [2, 246]), armRight: () => part.arms.right.up([384, 342], [374, 240]), over: () => part.twig(0, 240, -10 + 4 * s) + part.twig(376, 234, 12 + 4 * s) + part.paws.over(2, 248, -20) + part.paws.over(374, 242, 20) });
  } },
  'idle.cat': { seconds: 4.8, says: ['Do not wake the cat.', 'I can never move again.'], draw: (t) => {
    const tail = keys(t, [[0.4, 0], [1.1, 74], [1.7, 92], [2.3, 30], [2.9, 84], [3.6, 0]]), tickle = beat(t, [1.5, 2.95], 0.3);
    return stand({ ...breath(t), stretch: -0.02 + 0.008 * wave(t, 2.4), look: [keys(t, [[0.5, 0], [0.9, 5], [3.4, 5], [3.8, 0]]), -5 + 4 * tickle], blink: max(0.25, tickle), chew: 0.7 * tickle, earLeft: 5 * tickle, top: onHead((x, y, a) => part.cat(x, y + 2, a, tail, 1 + 0.035 * wave(t, 2.4))) });
  } },
  'idle.yoga': { seconds: 4.8, poster: 1, says: ['Inner peace. Inner cookie.', 'Breathe in. Breathe cookie.'], draw: (t) => {
    const slip = keys(t, [[2.9, 0], [3.15, 1], [3.7, 1], [4.2, 0]]), s = wave(t, 0.3) * slip, sway = 5 * wave(t, 2.4) * (1 - slip);
    return stand({ ...breath(t), lift: 20, lean: sway + 24 * slip * wave(t, 0.8), tilt: -10 * slip * wave(t, 0.8, 0.1), asleep: slip < 0.5, look: [0, 3], earLeft: 16 * slip, earRight: -16 * slip,
      legs: () => part.legs.folded(30 * slip) + part.legs.hang(172, 6), armLeft: left([mix(24, -20, slip), mix(412, 250, slip) + 10 * s], [mix(166, -52, slip), mix(352, 216, slip) - 14 * s]), armRight: right([mix(350, 396, slip), mix(412, 250, slip) - 10 * s], [mix(208, 432, slip), mix(352, 216, slip) + 14 * s]), over: () => (slip < 0.1 ? part.prayer(187 + sway * 0.4, 322) : '') });
  } },
  'walk.moonwalk': { seconds: 2.4, says: ['Smooth.', 'Hee-hee.'], draw: (t) => {
    const s = wave(t, STEP), phase = 1 - (t / STEP) % 1;
    return `<g transform="translate(380 0) scale(-1 1)">${stand({ lift: 18, lean: 16 + 4 * s, tilt: 5 + 2 * s, look: [5, 2], blink: 0.3, earLeft: 4 * s, earRight: 4 * s, legs: () => walking(phase), armLeft: () => part.arms.left.rest(12 * s + 0.01), armRight: right([404, 246], [330 + 3 * s, 100]), top: onHead((x, y, a) => part.fedora(x + 6, y + 8, a + 7)) })}</g>`;
  } },
  'walk.skateboard': { seconds: 2.4, says: ['Out of my way!', 'I do my own stunts.'], draw: (t) => {
    const s = wave(t, 1.2), bump = 5 * beat(t % 1.2, [0.6], 0.12);
    return at(0, -bump, 0, part.skateboard(t * SPEED / (TAU * 15)) + at(0, -51, 0, stand({ stretch: -0.06 + 0.015 * wave(t, 0.6), lean: 14 + 10 * s, tilt: 3 - 4 * s, look: [7, 1], earLeft: 20 + 6 * wave(t, 0.3), earRight: 2 + 5 * wave(t, 0.3, 0.2), armLeft: left([-10, 312], [-44, 250 + 18 * s]), armRight: right([380, 300], [418, 250 - 18 * s]) })))
      + [[-40, 300, 0], [-52, 380, 0.4], [-34, 450, 0.7]].map(([x, y, d]) => { const p = (t / 0.6 + d) % 1; return show(2 * sin(p * PI), mark(`M${(x - 30 * p).toFixed(1)} ${y}L${(x + 34 - 30 * p).toFixed(1)} ${y}`, 5)); }).join('');
  } },
  'read.cats': { seconds: 4.8, says: ['Step one: push it off the table.', 'Know your enemy.'], draw: (t) => {
    const flip = keys(t, [[2.5, 0], [3.1, 1]]), scan = keys(t, [[0, -6], [1, 6], [1.2, -6], [2.2, 6], [2.5, 0], [3.1, -6], [4.2, 6], [4.8, -6]]), wow = beat(t, [3.75], 0.45);
    return stand({ ...breath(t), tilt: 1.5 + scan * 0.25, look: [scan, 4], blink: beat(t, [1.1, 2.6]), earLeft: 14 * wow, earRight: -14 * wow, top: part.glasses, armLeft: lowLeft([14, 372], [82, 372]), armRight: lowRight([384, 372], [326, 372]), over: () => part.book(204, 346, 0, flip > 0.98 || flip < 0.02 ? 0 : flip) + part.paws.over(78, 380, -20) + part.paws.over(330, 380, 20) });
  } },
  'read.phone': { seconds: 4.8, says: ['One more video.', 'My screen time is private.'], draw: (t) => {
    const swipe = [0.7, 1.9, 3.1, 4.3].map((a) => clamp(1 - Math.abs(t - a) / 0.25)).reduce((a, b) => a + b, 0), laugh = keys(t, [[2, 0], [2.2, 1], [2.9, 1], [3.1, 0]]);
    return stand({ ...breath(t), stretch: -0.02 + 0.012 * laugh * wave(t, 0.2), tilt: 7, look: [-2, 6], blink: 0.35 + 0.65 * laugh, chew: 0.7 * laugh, armLeft: lowLeft([20, 400], [152, 372]), armRight: lowRight([372, 400], [222, 372 - 34 * swipe]), over: () => part.phone(178, 338, 8) + part.paws.over(150, 366, -30) + part.paws.over(214, 376 - 40 * swipe, 20) })
      + [0, 1, 2].map((i) => { const p = (t / 2.4 + i / 3) % 1; return show(2.6 * sin(p * PI), at(378 + 30 * (i - 1) + 10 * sin(p * 8), 290 - 170 * p, 10 * sin(p * 9), part.like(), 0.8 + 0.3 * p)); }).join('');
  } },

  // ---- At work ----
  'think.clues': { seconds: 4.8, says: ['It is all connected.', 'The cat did it. I can prove it.'], draw: (t) => {
    const to = keys(t, [[0.8, [350, 176]], [1.1, [404, 122]], [2, [404, 122]], [2.4, [440, 208]], [3.3, [440, 208]], [3.7, [350, 176]], [4.8, [350, 176]]]), tap = 7 * (beat(t, [1.3, 1.6, 2.6, 2.9], 0.1));
    return part.clues() + stand({ ...breath(t), lean: 4, tilt: 5, look: [9, keys(t, [[0.9, -2], [1.2, -5], [2, -5], [2.4, 0], [3.3, 0], [3.7, -2]])], earLeft: 16, earRight: -16, blink: beat(t, [2.2, 4.2]), armRight: right([396, 296], [to[0] + tap, to[1]]) });
  } },
  'think.loading': { seconds: 4.8, says: ['99 percent since this morning.', 'Please do not turn off the dog.'], draw: (t) => {
    const share = keys(t, [[0, 0.02], [0.7, 0.3], [1.1, 0.34], [1.7, 0.8], [2.2, 0.99], [4.4, 0.99], [4.7, 0.02]]);
    return stand({ stretch: 0.004 * wave(t, 2.4), eyes: () => part.loadingEyes(t / 1.2) }) + part.progress(share, `${Math.round(share * 100)}%`);
  } },
  'think.egg': { seconds: 4.8, says: ['My head is hot. Do you want an egg?', 'Thinking makes breakfast.'], draw: (t) => {
    const p = clamp((t - 2.3) / 0.9), air = 4 * p * (1 - p), dip = keys(t, [[1.9, 0], [2.2, 1], [2.35, -0.6], [2.7, 0], [3.2, 0], [3.3, 0.8], [3.6, 0]]);
    return stand({ ...breath(t), stretch: -0.035 * dip, look: [0, -6 * (p > 0 && p < 1)], blink: max(beat(t, [0.8, 1.3, 4.2]), 0.3 * (p === 0)), earLeft: 10 * air, earRight: -10 * air, top: onHead((x, y, a) => part.egg(x + 6, y - 132 * air, a + 360 * smooth(p))),
      armRight: right([394, 284], [386, 190 - 10 * dip]), over: () => part.spatula(386, 182 - 10 * dip, -14 - 16 * (dip < 0 ? -dip : 0)) + part.paws.over(386, 190 - 10 * dip, 10) })
      + show(1 - air * 2, [[86, 0], [336, 0.4]].map(([x, d], i) => smoke(t, x, 112, i + d, 0.7)).join(''));
  } },
  'work.hacker': { seconds: 2.4, says: ['I am in.', 'It is a Unix system. I know this.'], draw: (t) => {
    const tap = (shift) => -13 * max(0, wave(t, 0.2, shift)), jolt = 1.5 * wave(t, 0.2);
    return stand({ ...breath(t), tilt: 1.2 * wave(t, 1.2) - 2, lean: jolt, earLeft: 3 * wave(t, 0.4), earRight: -3 * wave(t, 0.4), top: part.sunglasses, front: () => part.darkLaptop(0), armLeft: lowLeft([12, 382], [84 + 6 * wave(t, 0.6), 414 + tap(0)]), armRight: lowRight([350, 382], [276 + 6 * wave(t, 0.6, 0.3), 414 + tap(0.5)]) })
      + Array.from({ length: 6 }, (_, i) => { const p = (t / 2.4 + i * 0.41) % 1, side = i % 2; return show(2.6 * sin(p * PI), part.edged((side ? 372 : -8) + (i * 29) % 58, 330 - 250 * p, 30, (i * 7) % 3 ? '1' : '0', 0, '#3f9e5a')); }).join('');
  } },
  'work.piano': { seconds: 2.4, says: ['This one is in C sharp.', 'Now the part with the semicolons.'], draw: (t) => {
    const s = wave(t, 1.2), hit = (shift) => -16 * max(0, wave(t, 0.4, shift)), on = floor(t / 0.4) % 6, a = [1, 3, 2, 0, 2, 1][on], b = [6, 7, 5, 8, 6, 7][on];
    return stand({ ...breath(t), lean: 9 * s, tilt: 7 * s, asleep: true, earLeft: 8 * s, earRight: 8 * s, top: part.bowTie, front: () => part.keyboard([a, b]), armLeft: lowLeft([-2, 372], [60 + a * 24, 414 + hit(0)]), armRight: lowRight([384, 372], [60 + b * 29, 414 + hit(0.5)]) }) + notes(t, 366, 210, 38);
  } },
  'work.spaghetti': { seconds: 2.4, says: ['Homemade spaghetti code.', 'Mmm. No tests in this one.'], draw: (t) => {
    const up = keys(t, [[0.1, 0], [0.7, 1], [1.7, 1], [2.3, 0]]), slurp = keys(t, [[0.7, 0], [1.6, 1], [2.1, 1], [2.3, 0]]), chew = keys(t, [[0.7, 0], [0.9, 1], [2, 1], [2.3, 0]]), paw = between([316, 356], [304, 268], up), tip = between([262, 366], [248, 236], up);
    return stand({ ...breath(t), tilt: 5 * up, look: [3, 6 - 6 * up], blink: 0.7 * slurp, chew: chew * (0.5 + 0.5 * wave(t, 0.3)), earLeft: -3 * up, front: () => part.bowl(196, 408), armLeft: lowLeft([10, 400], [106, 418]), armRight: right([392, 372], paw),
      over: () => (up > 0.1 && slurp < 0.97 ? part.noodles(tip, [mix(tip[0], 232, 0.7), mix(372, tip[1] + 30, slurp)], t) : '') + part.fork(...between([300, 336], [292, 254], up), -50 + 4 * up) + part.paws.over(...paw, 10) + part.paws.over(104, 424, -20) });
  } },
  'long-work.beard': { seconds: 4.8, says: ['They said it was a quick fix.', 'When I started this, I was a puppy.'], draw: (t) => {
    const nod = keys(t, [[2.2, 0], [3.2, 1], [3.7, 1], [3.85, 0]]), down = keys(t, [[0, 0], [2.4, 1], [4.8, 0]]), shake = 1.2 * wave(t, 0.2);
    return stand({ ...breath(t), stretch: -0.04 - 0.012 * nod, lean: 10 + shake, tilt: 3 + 9 * nod, look: [keys(t, [[0.5, 0], [0.9, -6], [1.6, -6], [2, 0]]), 3], blink: max(0.45, nod, beat(t, [4.3])), earLeft: -3 - 2 * nod, earRight: 3, top: () => { const [x, y] = map(94, 206); return part.beard() + bent(null, () => part.spider(x, y, y + 70 + 110 * down)); }, armRight: right([388, 330], [388, 372 + shake]), over: () => part.cane(388, 372 + shake) + part.paws.over(390, 368 + shake, 10) });
  } },
  'long-work.treadmill': { seconds: 2.4, says: ['I ran 10 kilometers. I am still here.', 'Is this what progress feels like?'], draw: (t) => {
    const s = wave(t, STEP), phase = t / STEP;
    return part.treadmill(t) + at(0, -42, 0, stand({ lift: 18 + 7 * Math.abs(wave(t, STEP)), lean: 12 + 5 * s, tilt: 3 - 3 * s, look: [7, 1], blink: max(0.35, beat(t, [1.5])), earLeft: 12 * wave(t, STEP / 2) + 4, earRight: 10 * wave(t, STEP / 2) + 3, legs: () => walking(phase), top: () => part.headband() + part.tongue(), armLeft: left([10, 372], [44 + 40 * s, 366 - 14 * s]), armRight: right([366, 366], [344 - 34 * s, 352 + 14 * s]) }) + drops(t, [[96, 90, -70, 0], [116, 70, -44, 0.4], [80, 150, -62, 0.7]]));
  } },
  'many-sessions.arms': { seconds: 2.4, says: ['Six paws. Still not enough.', 'One paw for every session.'], draw: (t) => {
    const w = (i) => wave(t, 1.2, i / 6), places = [[-22, 150], [-40, 268], [-26, 384], [398, 142], [424, 262], [406, 380]].map(([x, y], i) => [x + 5 * w(i + 1), y + 10 * w(i)]);
    const things = [(x, y) => at(x, y - 4, 0, part.hammer(), 0.72), (x, y) => at(x - 4, y - 480, 0, part.mug(t)), (x, y) => at(x, y - 26, -8, part.bone(), 1.6), (x, y) => part.phone(x, y - 34, 10), (x, y) => part.cookie.whole(x + 4, y - 30, 10), (x, y) => part.fork(x, y - 6, 16)];
    const arm = (i) => { const [x, y] = places[i], side = i > 2, from = side ? [296, 296 + 14 * (i - 4)] : [68, 296 + 14 * (i - 1)]; return part.arms.limb(from, [side ? 380 : 0, [270, 330, 400][i % 3]], [x, y], 0); };
    return stand({ ...breath(t), tilt: 3 * wave(t, 2.4), look: [8 * wave(t, 2.4), 2 * wave(t, 1.2)], blink: beat(t, [0.6, 1.8]), earLeft: 4 * wave(t, 0.4), earRight: -4 * wave(t, 0.4), back: () => bent(null, () => [0, 1, 2, 3, 4, 5].map(arm).join('')), armLeft: () => '', armRight: () => '', over: () => places.map(([x, y], i) => things[i](x, y) + part.paws.over(x, y, i > 2 ? 20 : -20)).join('') });
  } },
  'many-sessions.plates': { seconds: 2.4, says: ['Nobody sneeze.', 'If one falls, it was not me.'], draw: (t) => {
    const s = wave(t, 1.2), q = wave(t, 2.4), l = [-8 + 5 * s, 268 + 5 * q], r = [388 + 5 * s, 262 - 5 * q];
    return stand({ ...breath(t), stretch: -0.05 + 0.01 * s, lean: 6 * q, tilt: -3 * q, look: [8 * q, -6], earLeft: 4 * s, earRight: 4 * s, armLeft: left([-22, 356], l), armRight: right([394, 356], r), top: onHead((x, y, a) => part.plate(x, y - 12, 62, t / 0.6 + 0.3, '#ffd34d', 7 * wave(t, 0.8) + a)),
      over: () => part.plate(...l, 118, t / 0.6, '#ff8fa3', 9 * s) + part.plate(...r, 150, t / 0.6 + 0.6, '#9fd3f2', -9 * wave(t, 1.2, 0.2)) + part.paws.over(...l, -10) + part.paws.over(...r, 10) }) + drops(t, [[84, 120, -34, 0.2]]);
  } },
  'question.sign': { seconds: 1.6, says: ['I made a sign.', 'I can stand here all day.'], draw: (t) => {
    const up = 16 * Math.abs(wave(t, 1.6)), a = 5 * wave(t, 1.6);
    return stand({ ...breath(t, 1.6), tilt: 2.5 * wave(t, 1.6), look: [3, 0], blink: beat(t, [1.1]), earLeft: 5 * wave(t, 0.8), earRight: -5 * wave(t, 0.8), armRight: right([396, 320], [396, 226 - up]), over: () => part.sign(396, 218 - up, 4 + a, 'HELLO?') + part.paws.over(396, 226 - up, 10) });
  } },
  'question.megaphone': { seconds: 1.6, says: ['HELLO? IS THIS THING ON?', 'ATTENTION, PLEASE!'], draw: (t) => {
    const loud = keys(t, [[0.1, 0], [0.25, 1], [0.95, 1], [1.15, 0]]), buzz = 2.5 * loud * wave(t, 0.1);
    return stand({ ...breath(t, 1.6), stretch: 0.03 * loud, lean: 7 - 10 * loud, tilt: -5 * loud, blink: loud * 0.7, earLeft: 14 * loud, earRight: -10 * loud, armRight: right([368, 356], [306, 268 + buzz]), over: () => part.megaphone(286, 212 + buzz, -8 - 4 * loud) + part.paws.over(306, 272 + buzz, 20) })
      + show(loud * 1.4, mark('M462 118Q488 172 470 226M494 98Q530 168 506 244', 6));
  } },
  'question.knock': { seconds: 1.6, poster: 0.75, says: ['Knock, knock. Is anyone in there?', 'I can see you.'], draw: (t) => {
    const k = keys(t, [[0.1, 0], [0.24, 1], [0.36, 0.3], [0.48, 1], [0.6, 0.3], [0.72, 1], [1.1, 1], [1.4, 0]]), hit = max(beat(t, [0.26], 0.12), beat(t, [0.5], 0.12), beat(t, [0.74], 0.14)), paw = between([346, 330], [336, 246], k);
    return stand({ ...breath(t, 1.6), lean: 4 * k, tilt: 5 * k, look: [6, 2], blink: beat(t, [1.25]), earLeft: 5 * hit, earRight: -5 * hit, armRight: right([398, 356], paw), over: () => part.pawPad(paw[0], paw[1], 0.72 + 0.42 * k) }) + show(1.5 * hit, mark('M394 200L412 184M404 236L428 232M384 176L390 154M396 276L416 288', 5.5));
  } },
  'stalk.box': { seconds: 1.6, says: ['Nobody looks inside a box.'], draw: (t) => {
    const creep = keys(t, [[0.75, 1], [0.95, 0], [1.5, 0], [1.6, 1]]), ready = 1 - creep, s = wave(t, 0.8);
    return (creep > 0.02 ? at(0, 0, 0, walking(t / 0.8)) : part.legs.step(158, 0.25) + part.legs.step(204, 0.25)) + at(190, 500, 1.5 * s * creep + 2 * ready * wave(t, 0.16), at(-190, -500 - 8 * creep - 4 * Math.abs(s) * creep, 0, part.hideout(8, 0.35 + 0.65 * ready))) + show(4 * ready - 2, part.edged(192, 196, 74, '!'));
  } },
  'stalk.bush': { seconds: 1.6, says: ['I am a bush. Bushes move sometimes.'], draw: (t) => {
    const creep = keys(t, [[0.75, 1], [0.95, 0], [1.5, 0], [1.6, 1]]), ready = 1 - creep, s = wave(t, 0.8), shake = 3 * ready * wave(t, 0.16);
    return at(0, -9, 0, stand({ stretch: -0.12 - 0.06 * ready, lean: 10 + shake, tilt: 4, look: [8, 1], blink: 0.1, earLeft: 12, earRight: -12, top: onHead((x, y, a) => part.twig(x - 40, y - 2, a - 24 + 3 * s) + part.twig(x + 34, y, a + 20 + 3 * s)) })) + at(0, -7 * Math.abs(s) * creep, 1.5 * s * creep, part.bush(shake));
  } },
  'pounce.hero': { seconds: 1.2, says: [], draw: (t) => {
    const fly = keys(t, [[0.2, 0], [0.36, 1], [0.84, 1], [0.98, 0]]), low = 1 - fly;
    return stand({ stretch: 0.09 * fly - 0.17 * low * (t < 0.1 || t > 1.1 ? 0.5 : 1), belly: 0.07 * low - 0.05 * fly, lean: 30 * low + 14 * fly, tilt: 6 * low - 9 * fly, look: [8, -2], earLeft: 26 * fly, earRight: -30 * fly, back: () => bent(null, () => part.cape(t, fly)), top: part.capeKnot,
      legs: fly > 0.4 ? () => part.legs.hang(part.body.hips[0], -22 * fly) + part.legs.hang(part.body.hips[1], -26 * fly) : undefined, armLeft: left([-4, 360], [70, 396]), armRight: right([392, 258 + 80 * low], [mix(420, 432, fly), mix(320, 140, fly)]) });
  } },
  'one-helper.boss': { seconds: 4.8, says: ['I call this management.', 'You are doing great, little me.'], draw: (t) => {
    const sip = keys(t, [[1, 0], [1.5, 1], [2.9, 1], [3.4, 0]]), drink = between([32, 292], [122, 300], sip);
    return stand({ ...breath(t), lean: -12 - 3 * sip, tilt: -4 + 6 * sip, chew: 0.5 * sip * (0.5 + 0.5 * wave(t, 0.4)), earLeft: -4, earRight: 4, top: part.sunglasses, armLeft: left([mix(-16, 14, sip), 372], drink), armRight: right([396, 340], [326, 404]), over: () => part.drink(drink[0] - 4, drink[1] - 26, mix(-8, 38, sip)) + part.paws.over(...drink, -10) })
      + helper(468, 531, { ...breath(t, 1.2), look: [-3, 4], tilt: -3, blink: beat(t, [1, 3.2]), earLeft: 5 * wave(t, 0.4), earRight: -5 * wave(t, 0.4), front: () => part.laptop(0), armLeft: lowLeft([12, 382], [84, 412 - 16 * max(0, wave(t, 0.3))]), armRight: lowRight([350, 382], [276, 412 - 16 * max(0, wave(t, 0.3, 0.5))]) }, 0.36) + drops(t, [[522, 352, 26, 0.1], [418, 356, -22, 0.6]]);
  } },
  'one-helper.tower': { seconds: 2.4, says: ['Together we are two dogs tall.', 'He does the work. I am the ladder.'], draw: (t) => {
    const s = wave(t, 1.2), b = wave(t, 0.6);
    return stand({ stretch: -0.03 + 0.016 * b, lean: 6 * s, tilt: 3 * s, look: [0, -5], blink: beat(t, [1.4]), earLeft: 5 * b, earRight: -5 * b, top: onHead((x, y, a) => at(x, y + 6, a - 4 * s, helper(0, 0, { stretch: 0.03 * b, tilt: 5 * wave(t, 1.2, 0.2), blink: beat(t, [0.5, 1.9]), armLeft: () => part.arms.left.up([-20, 300], [-14 - 14 * wave(t, 0.6), 206]), armRight: () => part.arms.right.up([384, 300], [386 + 14 * wave(t, 0.6), 206]) }, 0.31))) });
  } },
  'many-helpers.king': { seconds: 2.4, says: ['To the cookies, my friends!', 'I also helped. I sat.'], draw: (t) => {
    const s = wave(t, STEP), bob = 4 * Math.abs(s), w = wave(t, 1.2), phase = t / STEP, X = [62, 200, 338];
    return X.map((x, i) => helper(x, 531, { lift: 18, lean: 6 * wave(t, STEP, i / 3), look: [5, -3], blink: beat(t, [0.7 + i * 0.5]), legs: () => walking(phase + i / 3), armLeft: () => part.arms.left.up([-26, 170], [34, 8]), armRight: () => part.arms.right.up([392, 170], [336, 8]) }, 0.27)).join('')
      + at(0, -22 - bob, 1 * s, part.litter() + sized(202, 386, 0.7, 5.6, () => stand({ ...breath(t), lean: 4 * w, tilt: 3 * w, look: [4, -1], blink: 0.45, top: onHead((x, y, a) => part.crown(x, y + 2, a)), armRight: right([384, 300], [388 + 12 * w, 196]), armLeft: left([-10, 370], [30, 300]), over: () => part.cookie.whole(22, 268, 0) + part.paws.over(30, 304, -10) }), true));
  } },
  'many-helpers.choir': { seconds: 2.4, says: ['And one, and two, and deploy!', 'Tenors, please. The bug is in bar four.'], draw: (t) => {
    const s = wave(t, 1.2), q = wave(t, 0.6);
    return stand({ ...breath(t), lean: 7 * s, tilt: 5 * s, asleep: t % 2.4 < 1.5, look: [7, 2], earLeft: 6 * s, earRight: 6 * s, top: part.bowTie, armLeft: left([-22, 270 + 20 * s], [-30 - 12 * q, 180 + 34 * s]), armRight: right([386, 270 - 20 * s], [372 + 14 * q, 184 - 34 * s]), over: () => part.baton(374 + 14 * q, 176 - 34 * s, 24 + 26 * q) + part.paws.over(372 + 14 * q, 184 - 34 * s, 10) })
      + [[398, 518, 0.27], [522, 518, 0.27], [460, 531, 0.29]].map(([x, y, size], i) => { const sing = max(0, wave(t, 0.6, i / 3)); return helper(x, y, { stretch: 0.05 * sing, tilt: 5 * wave(t, 1.2, i / 3), blink: 0.6, top: () => part.yawn(0.25 + 0.75 * sing), armLeft: () => part.arms.left.desk([30, 400], [150, 372]), armRight: () => part.arms.right.desk([360, 400], [226, 372]) }, size); }).join('') + notes(t, 470, 356, 46);
  } },
  'search.detective': { seconds: 4.8, poster: 2.5, says: ['The cookie was here. I smell it.', 'Elementary, my dear human.'], draw: (t) => {
    const near = keys(t, [[1.7, 0], [2.2, 1], [3.7, 1], [4.2, 0]]), sway = wave(t, 1.6), lens = between([396 + 22 * sway, 380 + 10 * sway], [268, 160], near), a = mix(24, -34, near), r = a * TAU / 360, paw = [lens[0] - 104 * sin(r), lens[1] + 104 * cos(r)], blink = beat(t, [2.9, 3.2], 0.1);
    return stand({ ...breath(t), lean: 16 * (1 - near), tilt: 9 * (1 - near) - 2 * near, look: [mix(8, 2, near), mix(6, 0, near)], blink: max(beat(t, [0.9]), blink), earLeft: 6 * (1 - near), top: part.deerstalker, armRight: right([mix(400, 404, near), mix(400, 356, near)], paw),
      over: () => part.magnifier(...lens, a, near > 0.75 ? at(0, 0, -a, dot(2 + 9 * wave(t, 1.6), 2, 32, 27 * (1 - 0.85 * blink)) + (blink < 0.5 ? dot(13 + 9 * wave(t, 1.6), -9, 8, 8, '#fff') : '')) : '') + part.paws.over(...paw, 20) })
      + show(1 - 2 * near, [0, 1, 2].map((i) => part.print(420 + 44 * i, 520 - 10 * (i % 2), 70)).join(''));
  } },
  'search.box': { seconds: 2.4, says: ['Not here. Not here either.', 'It was here yesterday!'], draw: (t) => {
    const k = wave(t, 0.4), s = wave(t, 0.8), rim = 350, dog = at(0, 0, 0, `<g transform="rotate(${(180 + 4 * s).toFixed(2)} 190 340)">${stand({ stretch: 0.02 * k, legs: () => part.legs.hang(112, 20 * k - 12) + part.legs.hang(248, -20 * k), armLeft: () => part.arms.left.up([20, 260], [60, 200]), armRight: () => part.arms.right.up([340, 260], [300, 200]) })}</g>`) + part.tail(192, 222, 16 * wave(t, 0.3));
    const out = [[0, 150, 200, () => at(0, 0, 0, part.bone(), 1.5)], [0.33, -150, 230, () => part.sheet(0, 0, 0)], [0.66, 170, 170, () => part.cookie.whole(0, 0, 0)]].map(([d, dx, high, inner], i) => thrown((t / 2.4 + d) % 1 * 2.2, i === 1 ? 90 : 290, 330, dx, high, inner())).join('');
    return part.chest.back() + out + `<svg x="-58" y="-78" width="624" height="${rim + 78}" viewBox="-58 -78 624 ${rim + 78}">${dog}</svg>` + part.chest.front();
  } },
  'clean-up.robot': { seconds: 4.8, says: ['I supervise.', 'It works. I ride.'], draw: (t) => {
    const x = 34 * wave(t, 4.8), v = wave(t, 4.8, 0.25);
    return [0, 1, 2].map((i) => { const p = (t / 1.2 + i / 3) % 1; return show(2 * sin(p * PI), part.dust(mix(v > 0 ? 470 : -90, v > 0 ? 340 : 40, p) + x * 0.4, 520 - 5 * i, 9 - 5 * p)); }).join('')
      + at(x, 0, 0, part.robot(t % 1.2 < 0.6) + at(0, -46, 0, stand({ ...breath(t), stretch: 0.006 * wave(t, 0.2), lean: -8 * v, tilt: 3 * v, look: [7 * v, 1], blink: max(0.4, beat(t, [1.2, 3.6])), earLeft: -6 * v, earRight: -6 * v })));
  } },
  'clean-up.suitcase': { seconds: 2.4, says: ['It fits. It has to fit.', 'We only keep the good parts.'], draw: (t) => {
    const u = (t % 0.8) / 0.8, air = clamp((u - 0.2) / 0.62), h = 4 * air * (1 - air), land = u < 0.2 ? sin((u / 0.2) * PI) : u > 0.86 ? (u - 0.86) * 3 : 0, gap = 8 + 20 * smooth(clamp((u - 0.12) / 0.4)) * (u < 0.82 ? 1 : 1 - (u - 0.82) / 0.18), top = 484 - gap - 34;
    return part.suitcase(gap) + at(0, top - 531 - 36 * h, 0, stand({ stretch: -0.02 + 0.04 * h - 0.09 * land, belly: 0.06 * land, look: [0, 5], blink: 0.6 * land, earLeft: 22 * h, earRight: -22 * h, armLeft: left([-12, 330 - 20 * h], [-26, 268 - 40 * h]), armRight: right([380, 326 - 20 * h], [392, 262 - 40 * h]) })) + show(1.4 * land, mark('M22 446L2 436M16 470L-8 472M352 446L372 436M362 470L384 472', 5.5));
  } },
  'carry.tower': { seconds: 2.4, says: ['I cannot see anything.', 'Someone tell me where the wall is.'], draw: (t) => {
    const s = wave(t, STEP), phase = t / STEP, dy = -10 - 4 * wave(t, STEP / 2), boxes = [['#d8a870', 104, 60], ['#e2b478', 90, 54], ['#d39c5a', 98, 56], ['#e4bb88', 78, 50], ['#d8a870', 66, 44]];
    let y = 452 + dy; const tower = boxes.map(([color, w, high], i) => { y -= high; return at(150 + i * i * 1.3 * s, y + high / 2, (i + 1) * 0.9 * s, part.small(w, high, color, i % 2)); }).join('');
    return stand({ lift: 18 + 4 * wave(t, STEP / 2, 0.1), lean: 22 + 4 * s, tilt: 12 + 2 * s, look: [7, 1], blink: beat(t, [1.5]), earLeft: 6 * wave(t, STEP / 2), earRight: 6 * wave(t, STEP / 2), legs: () => walking(phase), armLeft: lowLeft([-14, 420], [84, 456 + dy]), armRight: lowRight([382, 420], [226, 456 + dy]), over: () => tower + part.paws.over(88, 458 + dy, 10) + part.paws.over(220, 458 + dy, -10) });
  } },
  'carry.house': { seconds: 2.4, says: ['Home is where the branch is.', 'I am moving out. All of it.'], draw: (t) => {
    const s = wave(t, STEP), phase = t / STEP, up = 20 + 4 * wave(t, STEP / 2, 0.1);
    return at(190, 480, 1.4 * s, at(-190, -480 - up + 18, 0, part.house.back())) + stand({ lift: 18 + 4 * wave(t, STEP / 2, 0.1), lean: 4 + 3 * s, tilt: 2 - 3 * s, look: [6, 0], blink: beat(t, [1.5]), earLeft: 7 * wave(t, STEP / 2), earRight: 7 * wave(t, STEP / 2), legs: () => walking(phase), armLeft: () => '', armRight: () => '' }) + at(190, 480, 1.4 * s, at(-190, -480 - up + 18, 0, part.house.front()));
  } },

  // ---- How it went ----
  'done.dab': { seconds: 2.4, says: ['Nailed it.', 'Too easy.'], draw: (t) => {
    const u = t % 1.2, k = keys(u, [[0.12, 0], [0.3, 1], [0.92, 1], [1.12, 0]]), low = beat(u, [0.12, 1.1], 0.1), flip = t >= 1.2, pose = stand({ stretch: 0.02 * k - 0.05 * low, lean: -14 * k, tilt: 10 * k, earLeft: 10 * k, earRight: -6 * k, top: part.sunglasses, armRight: right([mix(366, 392, k), mix(380, 246, k)], [mix(330, 474, k), mix(420, 128, k)]), armLeft: left([mix(6, 40, k), mix(380, 84, k)], [mix(46, 276, k), mix(420, 160, k)]) });
    return part.confetti(t, 2.4) + (flip ? `<g transform="translate(364 0) scale(-1 1)">${pose}</g>` : pose);
  } },
  'done.trophy': { seconds: 2.4, says: ['First place. Out of one.', 'I would like to thank my cookies.'], draw: (t) => {
    const up = 12 * Math.abs(wave(t, 1.2)), s = wave(t, 1.2);
    return part.confetti(t, 2.4) + stand({ ...breath(t), stretch: 0.02 * Math.abs(s), tilt: 3 * s, look: [5, -3], blink: 0.3, earLeft: 6 * s, earRight: 6 * s, top: part.medal, armLeft: left([-16, 370], [66, 408]), armRight: right([394, 316], [396, 226 - up]), over: () => part.trophy(396, 196 - up, 6 + 4 * s) + part.paws.over(396, 224 - up, 10) }) + [[340, 74, 0], [474, 64, 0.5]].map(([x, y, d]) => show(1.5 * max(0, wave(t, 1.2, d)), at(x, y - up, 0, part.star(), 0.7))).join('');
  } },
  'done.mic': { seconds: 4.8, poster: 1.42, says: ['Thank you. Good night.', 'No more questions.'], draw: (t) => {
    const out = keys(t, [[0.2, 0], [0.6, 1], [3.4, 1], [3.8, 0]]), p = clamp((t - 1.3) / 0.36), q = clamp((t - 1.66) / 0.3), paw = [mix(330, 446, out), mix(330, 262, out)], falling = t > 1.3, y = q > 0 ? 516 - 26 * 4 * q * (1 - q) : mix(262, 516, p * p), open = keys(t, [[1.2, 0], [1.35, 1], [3.3, 1], [3.6, 0]]);
    return stand({ ...breath(t), tilt: -10 * keys(t, [[1.7, 0], [2.1, 1], [3.6, 1], [4, 0]]), lean: -6 * out, look: [keys(t, [[0.3, 6], [1.8, 6], [2.1, -7], [3.6, -7], [4.1, 6]]), 0], blink: max(0.35, beat(t, [2.6])), earLeft: 14 * beat(t, [1.68], 0.15), earRight: -14 * beat(t, [1.68], 0.15), armRight: right([mix(372, 392, out), mix(392, 252, out)], paw), over: () => (falling ? '' : part.mic(paw[0] + 2, paw[1] - 22, 8)) + part.paws.over(...paw, 10 + 40 * open) })
      + (falling ? show(keys(t, [[4.2, 1], [4.7, 0]]), at(446, y, 90 * clamp(p * 1.1), part.mic(0, -20, 0))) : '') + show(2 * beat(t, [1.72], 0.3), mark('M392 508L372 498M400 486L386 470M500 508L520 498M492 486L506 470', 5.5)) + show(keys(t, [[1.66, 0], [1.76, 1], [2.6, 1], [2.9, 0]]), part.edged(470, 446, 38, 'BOOM', -8));
  } },
  'error.fine': { seconds: 2.4, says: ['This is fine.', 'It is only a little warm.'], draw: (t) => {
    const sip = keys(t, [[0.5, 0], [0.9, 1], [1.6, 1], [2, 0]]), mug = between([38, 336], [130, 262], sip);
    return [[-14, 170, 0], [70, 120, 1], [352, 150, 2], [436, 230, 3], [508, 130, 4]].map(([x, h, i]) => part.flame(x, 531, h, t, i)).join('') + smoke(t, 452, 220, 0, 1.3) + smoke(t, 4, 240, 1, 1)
      + stand({ ...breath(t), look: [3, 0], blink: 0.45 + 0.4 * sip, chew: 0.4 * sip, top: onHead((x, y, a) => at(x + 26, y + 6, a, part.flame(0, 0, 66, t, 5))), armLeft: left([mix(-14, 16, sip), 380], mug), over: () => at(mug[0] + 6, mug[1] - 14 - 480, 0, part.mug(t)) + part.paws.over(mug[0] - 6, mug[1], -20) })
      + [[-32, 84, 6], [44, 58, 7], [330, 70, 8], [400, 96, 9], [540, 72, 10]].map(([x, h, i]) => part.flame(x, 533, h, t, i)).join('');
  } },
  'error.table': { seconds: 4.8, poster: 1.4, says: ['Not today!', 'I will put it back. I am a good dog.'], draw: (t) => {
    const k = keys(t, [[0.9, 0], [1.15, -0.5], [1.35, 1], [2.1, 1], [2.6, 0]]), up = max(0, k), low = max(0, -k), p = clamp((t - 1.24) / 1), back = clamp((t - 3.7) / 0.45), puff = keys(t, [[1.8, 0], [2.1, 1], [3.3, 1], [3.6, 0]]);
    const table = p <= 0 ? part.table(432, 413, 0) : p < 1 ? part.table(432 + 90 * p, 413 - 560 * p + 120 * p * p, 330 * p) : back > 0 ? part.table(432, mix(-330, 413, back * back) - (back === 1 ? 14 * beat(t, [4.24], 0.1) : 0), 0) : '';
    return table + stand({ ...breath(t), stretch: 0.06 * up - 0.08 * low + 0.02 * puff * wave(t, 0.4), lean: 8 + 10 * low - 14 * up, tilt: 4 - 8 * up, look: [7, keys(t, [[1.2, 4], [1.5, -5], [2.4, -5], [2.8, 0], [3.7, -5], [4.2, 4]])], blink: max(beat(t, [0.5, 3]), 0.4 * puff), earLeft: 22 * up, earRight: -22 * up,
      armLeft: up > 0.02 || low > 0.02 ? left([mix(-6, -20, up), mix(380, 270, up)], [mix(60, 14, up), mix(424, 170, up)]) : undefined, armRight: right([mix(388, 396, up), mix(392, 262, up)], [mix(330, 418, up), mix(410 + 14 * low, 152, up)]) }) + show(puff, smoke(t * 2, 70, 116, 0, 0.7) + smoke(t * 2, 342, 116, 1, 0.7)) + show(2 * beat(t, [1.4], 0.25), mark('M340 330L322 320M352 300L338 284M530 330L548 320', 5.5));
  } },
  'hungry.sign': { seconds: 4.8, says: ['Will code for cookies.', 'Any cookie helps.'], draw: (t) => {
    const s = keys(t, [[2.6, 0], [3, 1], [4, 1], [4.4, 0]]);
    return part.tin(404, 531) + stand({ ...breath(t), stretch: -0.03 + 0.012 * wave(t, 2.4), tilt: 7 * wave(t, 4.8), earLeft: -6 - 3 * s, earRight: 6 + 3 * s, eyes: () => part.puppyEyes(t), armLeft: lowLeft([-6, 392], [58, 380]), armRight: lowRight([392, 392], [322, 380]), over: () => at(0, 3 * wave(t, 2.4), 0, part.plea()) + part.paws.over(56, 382 + 3 * wave(t, 2.4), -80) + part.paws.over(324, 382 + 3 * wave(t, 2.4), 80) });
  } },
  'hungry.crumb': { seconds: 4.8, says: ['Five courses. One crumb.', 'I will eat half and save half.'], draw: (t) => {
    const cut = keys(t, [[0.8, 0], [1.1, 1], [2.9, 1], [3.3, 0]]), saw = 9 * cut * wave(t, 0.4), l = [mix(64, 140, cut), mix(352, 372, cut)], r = [mix(338, 252, cut) + saw, mix(352, 368, cut)];
    return stand({ ...breath(t), tilt: 4 * cut, look: [0, 6], blink: beat(t, [0.4, 3.7, 4]), chew: 0, earLeft: -4, earRight: 4, top: part.bib, front: part.dinner, armLeft: left([-8, 384], l), armRight: right([392, 384], r), over: () => part.napkinCrumb(t) + part.fork(l[0], l[1] - 6, mix(-6, 150, cut)) + part.knife(r[0], r[1] - 6, mix(6, 212, cut)) + part.paws.over(...l, -10) + part.paws.over(...r, 10) });
  } },
  'sleep.charge': { seconds: 4.8, says: ['Charging. Do not unplug the dog.', 'Zero percent dog left.'], draw: (t) => {
    const b = wave(t, 2.4);
    return part.pillow(34, 494, -4) + `<g transform="translate(-116 550) rotate(-90)">${stand({ stretch: 0.004 * b, belly: 0.03 * b, asleep: true, earLeft: 0, earRight: 6 * beat(t, [3.6, 3.85], 0.12), top: () => part.snore(17 - 9 * wave(t, 2.4, 0.05)) })}</g>` + part.socket() + part.blanket(5 * b)
      + part.battery(1 + floor(t / 1.2) % 4 - 1, 300, 150) + [0, 1].map((i) => { const p = (t / 4.8 * 2 + i / 2) % 1; return show(2.4 * sin(p * PI), at(96 + 50 * p, 230 - 130 * p, 6, part.sleepMark(), 0.5 + 0.5 * p)); }).join('');
  } },
  'sleep.sheep': { seconds: 4.8, poster: 3.4, says: ['1023 sheep... 1024 sheep...', 'The sheep want cookies too.'], draw: (t) => {
    const b = wave(t, 2.4), u = (t % 2.4) / 2.4, count = t < 2.4 ? '1023' : '1024';
    return show(6 * min(u, 1 - u), at(mix(-40, 460, u), 120 - 4 * 118 * u * (1 - u), mix(-24, 24, u), part.sheep(0, 0, 0, count), 1.15)) + stand({ stretch: -0.02 + 0.02 * b, tilt: 6 + 2.5 * wave(t, 2.4, -0.15), asleep: true, earLeft: -4 + 2 * b, top: () => part.snore(15 - 9 * wave(t, 2.4, 0.05)) + onHead((x, y, a) => part.nightcap(x, y + 14, a, 5 * b))(), front: () => part.pillow(186, 356 - 2 * b, 6), armLeft: lowLeft([4, 396], [140, 372]), armRight: lowRight([376, 392], [236, 366]) });
  } },
  'dizzy.ducks': { seconds: 2.4, says: ['Why are there ducks?', 'Quack? Quack.'], draw: (t) => {
    const ducks = (front) => () => { const [cx, cy] = part.head.top, [x, y] = map(cx, cy - 20); return bent(null, () => [0, 1, 2, 3].map((i) => { const f = TAU * (t / 2.4 + i / 4), near = sin(f); return near >= 0 === front ? at(x + 126 * cos(f), y + 26 * near - 4 * Math.abs(wave(t, 0.6, i / 4)), 6 * sin(f * 3), `<g transform="scale(${near >= 0 ? 1 : -1} 1)">${part.duck()}</g>`, 1 + 0.2 * near) : ''; }).join('')); };
    return stand({ lean: 17 * wave(t, 2.4), tilt: -8 * wave(t, 2.4, 0.08), stretch: 0.015 * wave(t, 1.2), earLeft: 9 * wave(t, 2.4, -0.15), earRight: 9 * wave(t, 2.4, -0.15), eyes: () => part.dizzyEyes(t / 1.2), armLeft: () => part.arms.left.rest(9 * wave(t, 2.4, -0.1)), armRight: () => part.arms.right.rest(9 * wave(t, 2.4, -0.1)), back: ducks(false), top: () => part.tongue() + ducks(true)() });
  } },

  // ---- While you play with him ----
  'held.hero': { seconds: 2.4, says: ['Up, up and away!'], draw: (t) => stand({ stretch: 0.04, belly: -0.05, look: [6, -5], earLeft: 10, earRight: -10, back: () => bent(null, () => part.cape(t, 0)), top: part.capeKnot, armLeft: left([-22, 372], [62, 404]), armRight: right([392, 230], [372, 92]) }) },
  'held.long': { seconds: 2.4, says: ['I am a liquid.', 'There is more of me than you think.'], draw: (t) => `<g transform="translate(26 113) scale(.88 1)">${stand({ stretch: 0.275, belly: -0.08, look: [0, 3], blink: 0.3, legs: () => part.legs.hang(part.body.hips[0], 5 * wave(t, 2.4)) + part.legs.hang(part.body.hips[1], 5 * wave(t, 2.4)), armLeft: left([10, 330], [28, 396]), armRight: right([348, 326], [338, 392]) })}</g>` },
  'eat.catch': { seconds: 2.4, says: ['Watch this.'], draw: (t) => {
    const p = clamp((t - 0.25) / 0.6), wide = keys(t, [[0.3, 0], [0.5, 1], [0.84, 1], [0.92, 0]]), chew = keys(t, [[0.9, 0], [1, 1], [2, 1], [2.1, 0]]), paw = keys(t, [[0.1, [370, 300]], [0.26, [372, 200]], [0.6, [372, 220]], [1, [364, 330]]]);
    const flying = t >= 0.25 && p < 1 ? part.cookie.whole(mix(368, 226, p), mix(170, 214, p) - 4 * 190 * p * (1 - p), -400 * p) : '';
    return stand({ ...breath(t), stretch: 0.05 * wide - 0.05 * beat(t, [0.95], 0.12), tilt: -7 * wide, look: [6 * (1 - p), -6 * wide], chew: chew * (0.5 + 0.5 * wave(t, 0.3)), blink: chew * 0.6, belly: 0.03 * chew, earLeft: 10 * wide, earRight: -10 * wide, top: () => (wide > 0.05 ? part.yawn(wide) : ''), armRight: right([392, paw[1] + 70], paw), over: () => (t < 0.25 ? part.cookie.whole(paw[0] - 2, paw[1] - 34, 0) : '') + flying });
  } },
};

// ---- Where things are, for the acts that are not like the standing dog ----
/** Extra room for his bubble: how far up, or [how far to the right, how far up]. */
export const ABOVE = {
  'idle.plant': 80, 'idle.cat': 95, 'walk.moonwalk': 80, 'walk.skateboard': 40, 'think.clues': 20, 'think.loading': 85, 'think.egg': 55, 'long-work.treadmill': 30, 'many-sessions.arms': 10, 'many-sessions.plates': 95, 'question.sign': 45,
  'stalk.box': -80, 'stalk.bush': 60, 'one-helper.tower': 140, 'many-helpers.king': 110, 'search.detective': 60, 'search.box': [0, -90], 'clean-up.robot': 35, 'clean-up.suitcase': 120, 'carry.house': 135, 'done.dab': 20, 'done.trophy': 40,
  'error.fine': 60, 'sleep.charge': [90, -40], 'sleep.sheep': 130, 'dizzy.ducks': 55, 'held.long': 0, 'eat.catch': 90,
};
/** [middle, radius] of his shadow on the floor. */
export const SHADOW = {
  'idle.plant': [185, 122], 'walk.skateboard': [188, 160], 'think.clues': [270, 220], 'work.piano': [182, 130], 'long-work.treadmill': [206, 220], 'stalk.box': [190, 165], 'stalk.bush': [186, 210], 'one-helper.boss': [280, 230], 'many-helpers.king': [200, 200], 'many-helpers.choir': [310, 250],
  'search.box': [191, 160], 'clean-up.robot': [185, 170], 'clean-up.suitcase': [187, 150], 'carry.house': [193, 165], 'error.fine': [250, 300], 'error.table': [270, 210], 'hungry.sign': [230, 170], 'hungry.crumb': [192, 220], 'sleep.charge': [210, 260],
};
/** What counts as his head and his body for the pointer: left, right, top, bottom. */
export const TOUCH = {
  'many-helpers.king': [[118, 296, 0, 130], [80, 330, 130, 531]], 'clean-up.suitcase': [[85, 328, -30, 140], [20, 342, 140, 531]], 'long-work.treadmill': [[85, 328, 30, 194], [20, 342, 194, 531]], 'walk.skateboard': [[85, 328, 20, 190], [20, 342, 190, 531]], 'clean-up.robot': [[60, 360, 26, 190], [0, 370, 190, 531]],
  'search.box': [[0, 0, 0, 0], [48, 334, 150, 531]], 'stalk.box': [[0, 0, 0, 0], [28, 352, 230, 531]], 'sleep.charge': [[-36, 130, 210, 500], [130, 460, 190, 531]], 'carry.house': [[78, 330, 50, 230], [20, 366, 230, 531]],
};

// ---- At an edge of the screen ----
/** At an edge most of him is outside, so there he only wears something for what Claude does: `state: { name: { says, wears(t) } }`. `wears` returns what `stand` gets. There is no room for a `high` one at the top of the screen. */
export const LOOKS = {
  idle: { nothing: { wears: () => ({}) }, cat: { high: true, says: ['Do not wake the cat.'], wears: (t) => ({ top: onHead((x, y, a) => part.cat(x, y + 2, a, 40 + 40 * wave(t, 4.8), 1 + 0.035 * wave(t, 2.4))) }) }, flower: { high: true, says: ['I am a window plant.'], wears: (t) => ({ top: onHead((x, y, a) => part.flower(x, y - 2, a + 6 * wave(t, 2.4))) }) } },
  think: { loading: { says: ['99 percent since this morning.'], wears: (t) => ({ eyes: () => part.loadingEyes(t / 1.2) }) }, egg: { says: ['My head is hot. Do you want an egg?'], wears: () => ({ top: onHead((x, y, a) => part.egg(x + 6, y, a)) }) } },
  work: { sunglasses: { says: ['I am in.'], wears: () => ({ top: part.sunglasses }) }, headband: { says: ['Do not talk to me. I am in the zone.'], wears: () => ({ top: part.headband }) }, glasses: { says: ['I read every line. Trust me.'], wears: () => ({ top: part.glasses }) } },
  'long-work': { beard: { says: ['They said it was a quick fix.'], wears: () => ({ top: part.beard }) } },
  'many-sessions': { helmet: { says: ['Careful. This is a building site.'], wears: () => ({ top: part.hardHat }) } },
  question: { puppy: { says: ['Please?'], wears: (t) => ({ eyes: () => part.puppyEyes(t) }) } },
  'one-helper': { headphones: { says: ['He works. I listen to music.'], wears: () => ({ top: part.headphones }) }, tower: { high: true, says: ['He has the better view.'], wears: (t) => ({ top: onHead((x, y, a) => at(x, y + 6, a, helper(0, 0, { tilt: 5 * wave(t, 1.2), stretch: 0.03 * wave(t, 0.6) }, 0.29))) }) } },
  'many-helpers': { crown: { high: true, says: ['My helpers are on it.'], wears: () => ({ top: onHead((x, y, a) => part.crown(x, y + 2, a)) }) } },
  search: { detective: { says: ['Elementary, my dear human.'], wears: () => ({ top: part.deerstalker }) } },
  carry: { parcel: { high: true, says: ['Special delivery.'], wears: (t) => ({ top: onHead((x, y, a) => at(x, y, a + 2 * wave(t, 1.2), at(0, -26, 0, part.small(62, 52, '#d8a870', true)))) }) } },
  done: { party: { high: true, says: ['Party!'], wears: () => ({ top: onHead((x, y, a) => part.hat(x, y, a + 5)) }) }, medal: { says: ['First place. Out of one.'], wears: () => ({ top: part.medal }) }, sunglasses: { says: ['Too easy.'], wears: () => ({ top: part.sunglasses }) } },
  error: { flame: { high: true, says: ['This is fine.'], wears: (t) => ({ top: onHead((x, y, a) => at(x + 10, y + 6, a, part.flame(0, 0, 80, t, 5))) }) } },
  hungry: { puppy: { says: ['Any cookie helps.'], wears: (t) => ({ eyes: () => part.puppyEyes(t), top: part.bib }) } },
  sleep: { nightcap: { high: true, says: ['Wake me when there are cookies.'], wears: (t) => ({ asleep: true, top: onHead((x, y, a) => part.nightcap(x, y + 14, a, 5 * wave(t, 2.4))) }) } },
};
/** What he wears now. The app chose it by its full name, for example `work.sunglasses`. */
export function dressed(t) { const [state, look] = (touch.wear ?? '').split('.'); return LOOKS[state]?.[look]?.wears(t) ?? {}; }
