// Every part of him, as `alias: { variant: drawing }`. models.mjs picks one variant for each alias. The states only use the alias, as `part.hat`.
// To add a variant: copy one that exists, give it a new name, change it, and pick the name in models.mjs. It must take and return the same things.
// Everything is drawn in the same 554 x 554 coordinates: the top of his head is near y = 80 and his feet are at y = 531.
import { TAU, W, at, bent, box, clamp, curve, dot, fill, flop, line, map, mark, n, part, path, poly, show, smooth, spot, tube } from './draw.mjs';

/** One step takes STEP seconds for both feet. A foot on the ground moves back at the speed he walks, so it never slides. */
export const STEP = 0.6, STRIDE = 25, SPEED = 4 * STRIDE / STEP;

/** Outlines that belong behind the body, collected while the arms are drawn. */
let behind = null;
export function collect(make) { behind = []; const front = make(), back = behind.join(''); behind = null; return [front, back]; }
/** A moving arm: shoulder, elbow, paw. Only the shoulder follows the body. The full outline goes behind the body, so both shapes join with one outline. In front, the outline starts at `from`, a share of the arm's length. */
function limb(shoulder, [ex, ey], [px, py], from = 0.3, w = 36) {
  const [sx, sy] = map(...shoulder), mid = (a, b) => a + (b - a) * from, ax = mid(sx, ex), ay = mid(sy, ey), bx = mid(ex, px), by = mid(ey, py);
  const whole = `M${n(sx)} ${n(sy)}Q${n(ex)} ${n(ey)} ${n(px)} ${n(py)}`, rest = `M${n(mid(ax, bx))} ${n(mid(ay, by))}Q${n(bx)} ${n(by)} ${n(px)} ${n(py)}`, s = (d, c, k, cap = 'round') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${k}" stroke-linecap="${cap}"/>`;
  behind?.push(s(whole, part.ink, w + W * 2));
  return s(rest, part.ink, w + W * 2, 'butt') + `<circle cx="${n(px)}" cy="${n(py)}" r="${w / 2 + W}" fill="${part.ink}"/>` + s(whole, part.fur, w);
}
const outer = [[290, 232], [307, 262], [319, 285], [326, 312], [331, 342], [332, 375], [336, 397]], inner = [[297, 425], [300, 405], [307, 362], [308, 342]];
const armRightFill = () => fill(curve([[296, 258], ...outer.slice(1), [336, 414], [316, 428], ...inner, [298, 300]], true));
/** An ear that hangs from its pivot and flops when he moves. */
const floppy = (points, pivot) => (turn = 0) => { const e = curve(flop(points, pivot, turn, 90)); return fill(e + 'Z') + line(e); };
/** An ear that stands up and turns around the middle of its foot. */
const pointed = (points, inner, [px, py]) => (turn = 0) => {
  const a = -turn * 0.6 * TAU / 360, c = Math.cos(a), s = Math.sin(a), shape = (list) => curve(list.map(([x, y]) => [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]));
  return fill(shape(points) + 'Z') + fill(shape(inner) + 'Z', '#f0b3a6') + line(shape(points));
};
const eye = (cy, points, blink, [dx, dy]) => fill(curve(points.map(([x, y]) => [x + dx, cy + (y - cy) * (1 - 0.82 * blink) + dy + 3 * blink]), true), part.ink);
const chip = (x, y, r) => dot(x, y, r, r * 0.9, '#5d3620');
const BONE = 'M-14 -5C-22 -15 -32 -4 -23 0C-32 4 -22 15 -14 5L14 5C22 15 32 4 23 0C32 -4 22 -15 14 -5Z';
const bat = (color) => (angle) => `<g transform="rotate(${n(angle)} 314 430)">${box('M318 416L470 408Q500 406 500 434Q500 464 470 462L318 443Z', color)}${line('M473 420Q463 434 472 447', 5)}</g>` + box(curve([[297, 426], [311, 426], [322, 442], [315, 447], [294, 443]]) + 'Z', part.fur) + line('M311 426L320 410');

export const PARTS = {
  // ---- Colors ----
  fur: { cream: '#e4c896', cocoa: '#b98a62' },
  ink: { black: '#120d08' },

  // ---- Body ----
  /** The outline of the head, and where the other parts find its top, eyes and nose. */
  head: {
    square: {
      crown: [[140, 107], [152, 92], [164, 86], [190, 82], [210, 81], [250, 81], [266, 85], [277, 92], [286, 105], [294, 120]],
      // The side of the face, hidden behind an ear until the ear lifts.
      cheekLeft: [[135, 113], [132, 135], [130, 160], [123, 181], [110, 197], [96, 210]], cheekRight: [[300, 126], [301, 142], [301, 165], [300, 190], [295, 207]],
      top: [212, 82], eyes: [[183, 150], [264, 156]], nose: [240, 204],
    },
  },
  /** left(turn) and right(turn). */
  ears: {
    floppy: {
      left: floppy([[140, 107], [126, 110], [110, 122], [104, 138], [94, 166], [88, 188], [88, 200], [96, 209], [120, 197], [130, 180], [139, 153]], [140, 107]),
      right: floppy([[294, 121], [309, 129], [315, 140], [318, 160], [318, 176], [322, 198], [321, 216], [313, 223], [304, 220], [295, 207], [296, 194], [296, 156]], [294, 121]),
    },
    pointed: {
      left: pointed([[137, 116], [130, 80], [134, 42], [142, 36], [170, 58], [196, 86]], [[149, 96], [146, 72], [149, 61], [163, 72], [174, 86]], [165, 98]),
      right: pointed([[240, 86], [266, 58], [292, 36], [300, 42], [304, 82], [297, 122]], [[262, 86], [274, 72], [287, 61], [290, 72], [287, 98]], [270, 100]),
    },
  },
  /** (blink from 0 to 1, look as [x, y]). */
  eyes: {
    sleepy: (blink = 0, look = [0, 0]) => eye(150, [[166.4, 149], [170, 142], [179, 139], [192, 141], [200, 152], [193, 156], [181, 159.6], [170, 156]], blink, look) + eye(156, [[248, 154], [251, 146], [267, 145], [279, 156], [274, 164], [267, 166.6], [257, 162], [253, 155]], blink, look),
    round: (blink = 0, [dx, dy] = [0, 0]) => part.head.eyes.map(([x, y]) => dot(x + dx, y + dy + 3 * blink, 13, 15 * (1 - 0.85 * blink)) + (blink < 0.5 ? dot(x + dx + 4, y + dy - 5, 4, 4.5, '#fff') : '')).join(''),
  },
  closedEyes: { calm: () => line('M165 152Q181 161 198 151M249 157Q265 166 281 157', 5.5) },
  /** (turns). */
  dizzyEyes: { spirals: (turns) => part.head.eyes.map(([x, y], side) => line(curve(Array.from({ length: 19 }, (_, i) => { const a = (side ? -1 : 1) * (i / 18 * 2.1 + turns) * TAU, r = 1 + 18 * i / 18; return [x + r * Math.cos(a), y + r * Math.sin(a)]; })), 4.8)).join('') },
  /** Nose and mouth. (chew from 0 to 1). */
  muzzle: {
    grey: (chew = 0) => dot(220, 214.6 + chew * 1.5, 36.2 + chew * 2.5, 20 - chew * 1.5, '#8d7f66', 6) + fill(curve([[219, 191], [222, 188], [238, 188], [241.5, 192], [236, 199], [230, 203.4], [224, 200]], true), part.ink)
  + line(curve([[190, 212], [204, 218.5 + chew * 3], [220, 222 + chew * 5], [234, 223 + chew * 3], [248, 220]]), 5.6) + line(`M206 ${n(234 + chew * 4)}L226 ${n(234 + chew * 4)}`, 5.6),
  },
  /** The open mouth. (how far, from 0 to 1). */
  yawn: { wide: (open) => dot(226, 224, 9 + 6 * open, 17 * open + W / 2) + dot(226, 224, 9 + 6 * open - 4, Math.max(0, 17 * open - 2), '#a8433f') + (open > 0.6 ? dot(226, 232, 8, 6, '#f58a8a') : '') },
  tongue: { pink: () => box('M214 224L238 225C241 250 215 252 214 224Z', '#f58a8a', 4.5) },
  /** The trunk, how it bends, and the places that the arms, the legs and your pointer need. */
  body: {
    pear: {
      sideLeft: [[96, 210], [84, 224], [72, 240], [51, 270], [44, 310], [44, 370], [52, 430], [60, 452], [69, 474], [85, 485], [112, 497], [135, 502]],
      sideRight: [[295, 207], [290, 220], [290, 232], [307, 262], [317, 300], [314, 370], [297, 425], [290, 447], [275, 470], [260, 490], [236, 500]],
      // Breathing, leaning and tilting the head. The feet stay on the ground.
      posture: ({ stretch = 0, belly = 0, lean = 0, tilt = 0, lift = 0 }) => (x, y) => {
        const a = tilt * smooth((268 - y) / 80) * TAU / 360, c = Math.cos(a), s = Math.sin(a), up = clamp((505 - y) / 420);
        let X = 213 + (x - 213) * c - (y - 240) * s, Y = 240 + (x - 213) * s + (y - 240) * c;
        X = 180 + (X - 180) * (1 + belly * Math.exp(-(((y - 390) / 95) ** 2))) + lean * up ** 1.4;
        return [X, (Y < 505 ? 505 + (Y - 505) * (1 + stretch) : Y) - lift];
      },
      shoulders: { left: [64, 292], leftLow: [50, 296], right: [298, 288], rightLow: [314, 296] }, hips: [158, 204],
      // For the pointer: where he is held, his feet, the line he turns around, his height, his face and mouth, and what counts as head and as body (left, right, top, bottom).
      neck: [215, 95], feet: 531, middle: 190, tall: 480, face: [222, 153], mouth: [235, 220],
      touch: { standing: [[85, 328, 72, 236], [20, 342, 236, 531]], sitting: [[45, 340, 45, 262], [45, 480, 262, 531]] },
    },
  },
  /** For each side: rest(swing), up(elbow, paw) and desk(elbow, paw). The right one also has grip() for the bat. limb() draws one from any shoulder. */
  arms: {
    long: {
      left: {
        rest: (swing = 0) => { const p = flop([[72, 240], [51, 270], [40, 297], [29, 325], [24, 355], [24.5, 392], [30, 417], [40, 427], [51, 430], [60, 417], [62, 397], [62, 377], [81, 351]], [72, 250], swing, 150); return fill(curve([[60, 262], ...p.slice(1), [90, 310]], true)) + line(curve(p)) + (swing ? '' : line('M93 350L105 344')); },
        up: (e, h) => limb(part.body.shoulders.left, e, h), desk: (e, h) => limb(part.body.shoulders.leftLow, e, h),
      },
      right: {
        rest: (swing = 0) => { const p = flop([...outer, [335, 412], [326, 424], [311, 429], ...inner], [298, 262], swing, 150); return fill(curve([[296, 258], ...p.slice(1), [298, 300]], true)) + line(curve(p)); }, grip: () => armRightFill() + line(curve([...outer, [336, 414]])) + line(curve(inner)),
        up: (e, h) => limb(part.body.shoulders.right, e, h), desk: (e, h) => limb(part.body.shoulders.rightLow, e, h),
      },
      limb,
    },
  },
  /** The feet while he stands, step(hip, phase) while he walks, hang(hip, swing) while he hangs. */
  legs: {
    short: {
      left: [[135, 502], [144, 510], [150, 525], [160, 531], [171, 527], [177, 517], [177, 502], [165, 484]], right: [[194, 503], [195, 514], [207, 519], [225, 517], [236, 500]],
      gap: [178, 502], seam: 'M178 502L214 500', under: [[135, 502], [160, 507], [205, 507], [236, 500]],
      step: (hip, phase) => {
        const p = phase % 1, swing = (p - 0.5) * 2, x = hip + (p < 0.5 ? STRIDE - 4 * STRIDE * p : STRIDE * (2 * smooth(swing) - 1)), y = 511 - (p < 0.5 ? 0 : 17 * Math.sin(swing * Math.PI)), toe = p < 0.5 ? 0 : -7 * Math.sin(swing * Math.PI) * (swing > 0.5 ? 1 : -1);
        const d = `M${hip} 470L${n(x)} ${n(y)}L${n(x + 12)} ${n(y + toe)}`, s = (c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
        return s(part.ink, 40) + s(part.fur, 28);
      },
      hang: (hip, dx) => { const d = `M${hip} 470L${n(hip + dx)} 513L${n(hip + dx + 12)} 516`, w = (c, k) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${k}" stroke-linecap="round" stroke-linejoin="round"/>`; return w(part.ink, 40) + w(part.fur, 28); },
    },
  },
  /** over(x, y, turn): on a thing he holds. grip(x, y, size, turn): around an edge, turned 0 for an edge below him and 90 for one on his left. hook(y, reach): a front leg that reaches in around the left edge. */
  paws: {
    round: {
      over: (x, y, turn = 0) => dot(x, y, 24, 20, part.ink, turn) + dot(x, y, 18, 14, part.fur, turn),
      grip: (x, y, size, turn = 0) => size < 0.05 ? '' : at(x, y, turn, dot(0, 0, 27, 25) + dot(0, 0, 21, 19, part.fur) + line('M-7 -13L-7 0M7 -13L7 0', 4), size),
      hook: (y, reach) => at(reach, y, -7, line('M-60 0L30 0', 52) + `<path d="M-60 0L30 0" fill="none" stroke="${part.fur}" stroke-width="40" stroke-linecap="round"/>` + line('M36 -8L49 -7M36 8L49 9', 4)),
    },
  },
  /** Sitting, in the 736 x 736 coordinates of its own reference picture. It has its own head, because he looks the other way. */
  seated: {
    thinker: (state) => {
      const { lean, stretch, tilt, look, ears, tail = 0, shake = 0, asleep, blink: half } = state, blink = asleep ? 1 : half;
      const w = 8, l = (p) => line(typeof p === 'string' ? p : curve(p), w), ink = (p) => fill(curve(p, true), part.ink);
      const top = [[168.6, 165.7], [173, 137], [183, 114], [200, 90], [223, 77], [260, 70], [300, 58.6], [343, 55.7], [374, 57], [408.6, 75.7], [440, 90], [455.7, 111]];
      const earL = flop([[167, 144], [140, 161], [127, 186], [123.4, 217], [125.7, 251], [124, 280], [120.6, 308.6], [133, 323], [154, 316], [168.6, 294], [174, 286]], [167, 144], ears, 130);
      const earR = flop([[430, 113], [454, 117], [474, 134], [483, 163], [487, 194], [493, 223], [494, 269], [487, 284], [474, 286], [451, 269], [439, 249], [433, 211], [427, 184]], [445, 113], -ears, 130);
      const back = [[484, 171], [520, 203], [555, 243], [580, 287], [594, 336], [603, 379], [601, 429], [589, 475], [576, 511], [556, 534]], front = [[186, 311], [184, 349], [179, 383], [178, 407], [180, 439], [189, 461], [201, 475]];
      const legL = [[201, 476], [189, 493], [189, 514], [199, 546], [214, 564], [231, 566], [239, 558], [240, 531]], legR = [[372, 486], [355, 495], [346, 518], [346, 543], [355, 559], [374, 561], [389, 554], [392, 533]];
      const wag = [[581, 511], [596, 518], [632, 524], [637, 533], [617, 543], [589, 541], [567, 529]].map(([x, y]) => { const a = tail * TAU / 360 * smooth((x - 566) / 40); return [574 + (x - 574) * Math.cos(a) - (y - 520) * Math.sin(a), 520 + (x - 574) * Math.sin(a) + (y - 520) * Math.cos(a)]; });
      const pose = (x, y) => {
        const a = tilt * smooth((350 - y) / 120) * TAU / 360, up = smooth((527 - y) / 440), X = 330 + (x - 330) * Math.cos(a) - (y - 340) * Math.sin(a), Y = 340 + (x - 330) * Math.sin(a) + (y - 340) * Math.cos(a);
        return [X + (lean + shake) * up, y < 527 ? 527 + (Y - 527) * (1 + stretch) : y];
      };
      const see = (cy, p) => ink(p.map(([x, y]) => [x + look[0], cy + (y - cy) * (1 - 0.75 * blink) + look[1]]));
      return '<g transform="translate(-40 14) scale(.752)">' + part.toilet() + fill(curve(wag, true)) + l(wag) + bent(pose, () => [
        fill(poly(top, [[484, 171]], back, [[392, 533], [342, 531], [240, 531]], [...front].reverse(), [[175, 283], [162, 262], [160, 200]])), l(back), l(front), l('M240 531L264 527.5L346 531M392 533L556 535'),
        fill(curve(legL) + 'L235 474Z'), l(legL), l('M201 476Q216 479 235 473'), fill(curve(legR) + 'Z'), l(legR),
        fill(curve(earL) + 'L170 200Z'), l(earL), fill(curve(earR) + 'Z'), l(earR), l(top), l('M173 206L172 226'), dot(418.6, 168, 5, 5),
        l([[168.6, 243], [175, 283], [186, 311], [208.6, 327], [234, 334]]), fill('M240 330C246 302 272 300 292 300C316 300 331 312 332 332Z', '#9c886a'),
        see(236, [[187, 236], [197, 226], [211, 224], [243, 234], [243, 240], [231, 241], [223, 247], [200, 246]]), see(230, [[312, 229], [323, 220], [349, 216], [371, 220], [380, 229], [369, 240], [343, 242], [327, 233], [317, 234]]),
        ink([[254, 296], [261, 291], [283, 291], [289, 296], [280, 310], [273, 314], [264, 309]]), l([[341, 339], [366, 334], [387, 324]]), l('M389 341L411 332'),
        fill('M214 349L237 334L266 329L294 326L320 334L343 353L340 400L230 400Z'), l([[197, 370], [214, 349], [237, 334], [266, 329], [283, 333], [290, 349], [286, 363], [271, 373], [254, 387]]), l([[274, 327], [294, 326], [320, 334], [343, 353], [371, 369]]), l([[281, 371], [306, 386], [313, 406], [317, 421], [331, 446], [356, 465], [390, 468]]),
      ].join('')) + '</g>';
    },
  },

  // ---- Things he wears ----
  /** (x, y, turn) at the top of his head. */
  hat: { party: (x, y, turn) => at(x, y, turn, box('M-32 2L2 -76L34 2Q0 13 -32 2Z', '#f58a8a') + line('M-19 -28L21 -26M-8 -52L12 -51', 4) + `<circle cy="-78" cx="2" r="10" fill="#ffd34d" stroke="${part.ink}" stroke-width="4.5"/>`) },
  hardHat: { yellow: () => box('M138 106C132 58 170 38 214 38C260 38 296 60 296 112C240 96 190 96 138 106Z', '#ffcf3f') + line('M196 40C190 58 190 78 192 96M236 40C244 58 246 78 246 98', 5) + box('M118 112C160 88 270 88 334 124C338 134 330 138 322 135C262 112 180 108 126 124C116 126 112 118 118 112Z', '#ffcf3f') },
  headphones: { pink: () => tube('M115 154C112 108 146 74 211 72C280 72 313 108 312 160', '#f58a8a', 7) + [[115, 162], [312, 168]].map(([x, y]) => dot(x, y, 21, 30) + dot(x, y, 15, 24, '#f58a8a') + dot(x, y, 7, 14, '#d96a6a')).join('') },
  glasses: { round: () => part.head.eyes.map(([x, y], side) => { const [a, b] = map(x, y); return `<circle cx="${n(a)}" cy="${n(b)}" r="${29 - side}" fill="#fff" fill-opacity=".28" stroke="${part.ink}" stroke-width="5"/>`; }).join('') + line('M212 149Q223 142 236 152M154 146L140 142M292 158L300 160', 5) },

  // ---- Things he uses ----
  /** (how far it is lifted). */
  laptop: { silver: (dy) => at(0, dy, 0, box('M98 352Q98 344 106 344L254 344Q262 344 262 352L272 444L88 444Z', '#d9dee6') + box('M74 444L286 444L279 458L81 458Z', '#bcc4d0') + at(180, 396, -18, box(BONE, '#fff', 3.4))) },
  /** (t), for the steam. */
  mug: { coffee: (t) => at(-10, 500, 0, box('M-24 -24L20 -24L20 16Q20 26 10 26L-14 26Q-24 26 -24 16Z', '#fff') + dot(-2, -24, 25, 7) + dot(-2, -24, 19, 3, '#8a5a35') + line('M20 -12Q38 -12 36 2Q34 14 20 12') + [-12, 6].map((x, i) => mark(curve([0, 1, 2, 3, 4].map((k) => [x + 4.5 * Math.sin(k * 1.4 - TAU * t / 1.2 + i), -36 - k * 6])), 4)).join('')) },
  /** whole(x, y, turn), with the bite facing him, and crumb(x, y, size). */
  cookie: {
    chocolate: {
      whole: (x, y, turn) => at(x, y, turn, `<g transform="scale(-1 1)">${box('M10 -40C-14 -47 -40 -30 -41 -2C-42 26 -19 42 2 41C26 40 42 23 41 2C33 5 24 0 25 -9C16 -9 10 -17 15 -24C9 -28 7 -35 10 -40Z', '#d9995a')}${chip(-17, -16, 6)}${chip(-21, 10, 5.5)}${chip(3, 21, 6)}${chip(0, -4, 5)}${chip(23, 17, 4)}</g>`),
      crumb: (x, y, r) => dot(x, y, r + 2.5, r * 0.85 + 2.5) + dot(x, y, r, r * 0.85, '#d9995a'),
    },
  },
  /** (angle), with the paw that holds it. */
  bat: { yellow: bat('#f6edac'), wood: bat('#c98f52') },
  /** (x, y, how open the wings are, turn). */
  fly: { house: (x, y, flap, turn = 10) => at(x, y, turn, `<g transform="scale(1 ${flap})">${box('M-2 -5Q-20 -14 -12 -25Q-4 -26 -1 -7Z', '#dfeefa', 3)}${box('M2 -5Q20 -14 12 -25Q4 -26 1 -7Z', '#dfeefa', 3)}</g>` + dot(0, 0, 12, 8)) },
  hammer: { steel: () => tube('M0 20L0 -84', '#d39c5a', 8) + box('M-30 -106L24 -106L28 -102L28 -80L24 -76L-30 -76Z', '#9aa3b0') },
  crate: { wood: () => box('M404 452L532 452L532 531L404 531Z', '#d39c5a') + line('M404 478L532 478M404 505L532 505M430 452L430 531M506 452L506 531', 4) + box('M394 440L542 440L542 456L394 456Z', '#e2b478') },
  /** (how far it sticks out). */
  nail: { steel: (h) => h < 1 ? line('M470 440L486 440', 6) : line(`M478 440L478 ${n(440 - h)}M469 ${n(440 - h)}L487 ${n(440 - h)}`, 6) },
  /** (x, y, turn). */
  broom: { straw: (x, y, turn) => at(x, y, turn, tube('M0 -72L0 190', '#d39c5a', 8) + box('M-15 200L15 200C20 226 28 240 36 258L-36 258C-28 240 -20 226 -15 200Z', '#f0d27a') + line('M-12 236L-16 254M0 232L0 254M12 236L16 254', 4) + box('M-18 184L18 184L18 202L-18 202Z', '#f58a8a', 5)) },
  /** hole() behind him, lip() and mound() in front, clod(x, y, size, turn) in the air. */
  soil: {
    brown: {
      hole: () => dot(344, 524, 92, 15) + dot(344, 525, 86, 10, '#4a2c1a'),
      lip: () => box('M250 524C262 533 300 537 344 537C388 537 426 533 438 524C440 536 428 543 344 543C260 543 248 536 250 524Z', '#8a5a35', 5),
      mound: () => box('M438 531C444 506 458 498 470 494C484 482 506 488 514 500C530 506 538 520 540 531Z', '#8a5a35') + line('M470 512L478 510M496 516L506 519', 4),
      clod: (x, y, r, turn) => at(x, y, turn, box(`M${-r} ${-r * 0.4}L${r * 0.1} ${-r}L${r} ${-r * 0.1}L${r * 0.5} ${r}L${-r * 0.7} ${r * 0.8}Z`, '#8a5a35', 3.5)),
    },
  },
  bone: { white: () => box(BONE, '#fff', 3.4) },
  /** (page from 1 to -1, how far it is lifted). */
  newspaper: {
    dogNews: (turn, lift) => {
      const PAPER = '#fdfaf0', page = (s) => { const up = 8 * (1 - Math.abs(s)); return `M205 270L${n(205 + 142 * s)} ${n(256 - up)}L${n(205 + 150 * s)} ${n(424 - up)}L205 440Z`; }, print = (d) => `<path d="${d}" fill="none" stroke="#a9a498" stroke-width="5" stroke-linecap="round"/>`;
      return `<g transform="translate(0 ${n(-lift)})">` + box(page(-1), PAPER) + box(page(1), PAPER) + [['DOG', 136, 304, 3], ['NEWS', 275, 304, -3]].map(([w, x, y, a]) => `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" font-family="Helvetica" font-weight="900" font-size="35" text-anchor="middle" fill="${part.ink}">${w}</text>`).join('')
        + print('M84 328L186 334M84 350L186 356M84 372L186 378M84 394L160 398M226 396L322 390M226 414L300 409') + box('M228 326L326 320L327 374L228 380Z', '#cfe3f2', 4) + at(277, 350, -10, part.bone()) + (Math.abs(turn) < 0.995 ? box(page(turn), PAPER) : '') + line('M205 270L205 440', 4) + '</g>';
    },
  },
  parcel: { cardboard: () => box('M-76 -60L76 -60L76 60L-76 60Z', '#d8a870') + box('M-83 -76L83 -76L83 -52L-83 -52Z', '#e4bb88') + fill('M-13 -73L13 -73L13 -22L-13 -22Z', '#f5e6c4') + line('M-13 -73L-13 -22L13 -22L13 -73', 4) + at(0, 20, -12, part.bone(), 1.15) },
  /** Its right edge is at x = 0. */
  door: { wood: () => box('M-146 8L0 8L0 531L-146 531Z', '#d8a870') + [[-126, 34, 200], [-126, 306, 200]].map(([x, y, h]) => box(`M${x} ${y}L-34 ${y}L-34 ${y + h}L${x} ${y + h}Z`, '#e4bb88', 5) + line(`M${x + 12} ${y + 24}L${x + 12} ${y + 12}L${x + 30} ${y + 12}`, 4)).join('') + dot(-19, 270, 13, 13) + dot(-19, 270, 8, 8, '#ffd34d') + line('M-146 522L0 522', 4) },
  /** In the coordinates of `seated`. */
  toilet: { white: () => { const l = (d) => line(d, 8), bowl = curve([[678, 375], [677, 496], [672.5, 543], [660, 575], [621, 600], [588, 617], [577, 640], [576, 681]]) + 'Q430 692 314 686L287 680L286 629Q284 616 270 609Q246 600 244 568L240 531'; return box('M585 304L664 304Q684 304 686 326L692 362Q693 371 684 372L605 376Z', '#fff', 8) + fill(bowl + 'L540 531L540 376Z', '#fff') + l(bowl) + l('M255 565L331 562.5'); } },

  // ---- Things around him ----
  /** (t, seconds of the loop). Every piece falls from top to bottom once in a loop and fades at both ends, so the end meets the start. */
  confetti: { paper: (t, T) => Array.from({ length: 18 }, (_, i) => { const p = (t / T + i * 0.618) % 1; return show(9 * Math.min(p, 1 - p), at(2 + (i * 97) % 372 + 12 * Math.sin(TAU * (p * 2 + i * 0.3)), -74 + 610 * p, 360 * p * (i % 2 ? 1 : -1) + i * 40, box('M-6 -10L6 -10L6 10L-6 10Z', ['#ff8fa3', '#6fc3a5', '#ffd34d', '#6fa8f5'][i % 4], 3))); }).join('') },
  star: { gold: () => box('M0 -20L6 -7L20 -6L9 3L13 17L0 9L-13 17L-9 3L-20 -6L-6 -7Z', '#ffd34d', 4.5) },
  bulb: { warm: () => mark([-160, -125, -90, -55, -20].map((a) => { const r = a * TAU / 360; return `M${n(38 * Math.cos(r))} ${n(-14 + 38 * Math.sin(r))}L${n(50 * Math.cos(r))} ${n(-14 + 50 * Math.sin(r))}`; }).join(''), 5) + box('M-12 16C-14 4 -25 -2 -25 -16C-25 -32 -13 -41 0 -41C13 -41 25 -32 25 -16C25 -2 14 4 12 16Z', '#ffe27a', 5) + box('M-11 16L11 16L9 31L-9 31Z', '#bcc4d0', 4.5) + line('M-10 23L10 23', 3.5) },
  question: { plain: () => mark('M-15 -20C-15 -40 15 -40 15 -20C15 -7 0 -8 0 7', 8) + spot(0, 23, 5.5, 5.5) },
  notes: { black: { one: () => mark('M7 9L7 -26C10 -14 24 -16 22 -2', 5) + spot(-1, 10, 9, 7, -20), pair: () => mark('M-6 10L-6 -22L20 -28L20 4M-6 -14L20 -20', 5) + spot(-14, 11, 9, 7, -20) + spot(12, 5, 9, 7, -20) } },
  /** The bubble at his nose. (radius). */
  snore: { blue: (r) => { const [x, y] = map(...part.head.nose), X = x + r * 0.9; return `<circle cx="${n(X)}" cy="${n(y)}" r="${n(r)}" fill="#cfe9f7" fill-opacity=".88" stroke="${part.ink}" stroke-width="4.5"/>` + bent(null, () => line(`M${n(X + r * 0.3)} ${n(y - r * 0.55)}Q${n(X + r * 0.6)} ${n(y - r * 0.35)} ${n(X + r * 0.6)} ${n(y)}`, 3.5)); } },
  sleepMark: { z: () => mark('M-13 -14L13 -14L-13 14L13 14', 7) },
  /** (x, y, radius). */
  dust: { grey: (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#f3efe6" stroke="${part.ink}" stroke-width="4"/>` },
  thought: { cloud: () => box('M8 34Q22 14 54 20Q92 10 106 36Q126 60 104 82Q84 100 54 92Q18 100 4 78Q-10 54 8 34Z', '#fff', 5) + `<circle cx="94" cy="108" r="7" fill="#fff" stroke="${part.ink}" stroke-width="4.5"/>` },
  sweat: { drop: () => box('M0 -14Q12 4 0 9Q-12 4 0 -14Z', '#9fd3f2', 3.5) },
};

/** Puts on a model: for every alias the name of a variant. */
export function wear(model) {
  for (const alias of new Set([...Object.keys(model), ...Object.keys(PARTS)])) {
    const variants = PARTS[alias];
    if (!variants) throw new Error(`models.mjs: there is no part "${alias}". The parts are: ${Object.keys(PARTS).join(', ')}.`);
    if (!Object.hasOwn(variants, model[alias] ?? '')) throw new Error(`models.mjs: "${alias}" is "${model[alias]}". Choose one of: ${Object.keys(variants).join(', ')}.`);
    part[alias] = variants[model[alias]];
  }
}
