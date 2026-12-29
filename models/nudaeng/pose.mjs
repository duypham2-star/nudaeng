// How he stands: one body for every state and act, with whatever is special at this moment. model.mjs and acts.mjs use it.
import { TAU, at, bent, curve, feel, fill, line, map, mark, part, poly, show, touch, wave } from '../../draw.mjs';
import { collect } from './parts.mjs';

/** Adds what a visitor's hand does to whatever the state is doing. */
export function felt(o) {
  const own = o.look ?? [0, 0], { follow = 0, look = [0, 0], ears = 0, blink = 0, bliss = false } = touch, sum = { ...o };
  for (const k of ['tilt', 'lean', 'stretch', 'belly', 'chew']) sum[k] = (o[k] ?? 0) + (touch[k] ?? 0);
  return { ...sum, look: own.map((v, i) => v * (1 - follow) + look[i] * follow), blink: Math.max(o.blink ?? 0, blink), asleep: o.asleep || bliss, earLeft: (o.earLeft ?? 0) + ears, earRight: (o.earRight ?? 0) - ears, ears: (o.ears ?? 0) + ears * 0.3 };
}
/** Everything the standing states share. `o` says what is special at this moment. Functions in it are drawn as part of the body. */
export function stand(state) {
  const o = felt(state);
  const { crown, cheekLeft, cheekRight } = part.head, { sideLeft, sideRight } = part.body, { left: footLeft, right: footRight, gap, seam, under } = part.legs;
  const feet = o.legs ? [...under].reverse() : [...[...footRight].reverse(), gap, ...[...footLeft.slice(0, 6)].reverse()];
  return (o.legs?.() ?? '') + bent(part.body.posture(o), () => {
    const [[left, right], far] = collect(() => [(o.armLeft ?? part.arms.left.rest)(), (o.armRight ?? part.arms.right.rest)()]);
    return [o.back?.() ?? '', far,
    fill(poly(crown, cheekRight, sideRight, feet, [...sideLeft].reverse(), [...cheekLeft].reverse()), part.fur, `stroke="${part.fur}" stroke-width="3"`),
    line(curve(cheekLeft)), line(curve(cheekRight)), line(curve(sideLeft)), line(curve(sideRight)), o.legs ? line(curve(under)) : line(curve(footLeft)) + line(seam) + line(curve(footRight)),
    part.ears.left(o.earLeft), part.ears.right(o.earRight),
    line(curve(crown)), part.muzzle(o.chew), touch.woozy !== undefined ? part.dizzyEyes(touch.woozy) : o.eyes?.() ?? (o.asleep ? part.closedEyes() : part.eyes(o.blink, o.look)), o.top?.() ?? '', bent(null, () => o.front?.() ?? ''),
    left, right, bent(null, () => o.over?.() ?? ''),
    ].join('');
  });
}
export const walking = (phase) => part.legs.step(part.body.hips[0], phase + 0.5) + part.legs.step(part.body.hips[1], phase);
export const zzz = (t, T) => [0, 1, 2].map((i) => { const p = (t / T + i / 3) % 1; return show(2.4 * Math.sin(p * Math.PI), at(330 + 96 * p + 8 * Math.sin(p * 9), 170 - 150 * p, 6, part.sleepMark(), 0.55 + 0.6 * p)); }).join('');
export const impact = () => mark('M452 502L446 520M482 500L488 520M508 482L526 490M508 448L526 440', 5.5);

export const breath = (t, period = 2.4, size = 1) => ({ stretch: 0.012 * size * wave(t, period), belly: 0.02 * size * wave(t, period, -0.12) });

/** Something stiff on top of his head, which goes along when the head moves: draw(x, y, turn). */
export const onHead = (draw) => () => { const [cx, cy] = part.head.top, [x, y] = map(cx, cy), [p, q] = map(cx + 28, cy); return bent(null, () => draw(x, y, Math.atan2(q - y, p - x) * 360 / TAU)); };
/** Makes the outlines of a drawing thicker, before it is made smaller. His limbs are a wide line on a wider one, so only the difference grows. */
const inked = (k, drawing) => drawing.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(w <= 8.5 ? w * k : w === '48' ? 36 + 12 * k : w === '40' ? 28 + 12 * k : +w).toFixed(2)}"`).replaceAll('r="24"', `r="${(18 + 6 * k).toFixed(2)}"`);
/** Him at another size, with his feet at (x, y) and lines `ink` wide. `reacts`: he follows the pointer. His helpers do not. */
export function sized(x, y, size, ink, make, reacts = false) {
  const hand = touch; if (!reacts) feel({ edge: hand.edge, flip: hand.flip });
  try { return at(x - 190 * size, y - 531 * size, 0, inked(ink / 6 / size, make()), size); } finally { feel(hand); }
}
/** One of his small helpers. */
export const helper = (x, y, o, size = 0.3) => sized(x, y, size, 3.6, () => stand(o));
