// Nudaeng (by namjag), redrawn as separate parts for private use on this Mac.
// `svg(state, t)` and `inside(state, t, hand)` draw one moment, `t` seconds into the loop. The standing dog uses the 554 x 554 coordinates of its reference picture.
const INK = '#120d08', FUR = '#e4c896', W = 6, TAU = 2 * Math.PI;

// ---- Time ----
export const clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };
const wave = (t, period, shift = 0) => Math.sin(TAU * (t / period + shift));
/** Eases through [time, value] pairs. */
export function keys(t, list) {
  const i = list.findIndex(([at]) => at > t);
  if (i < 0) return list.at(-1)[1];
  if (i === 0) return list[0][1];
  const [a, v] = list[i - 1], [b, w] = list[i], k = smooth((t - a) / (b - a));
  return Array.isArray(v) ? v.map((x, j) => x + (w[j] - x) * k) : v + (w - v) * k;
}
/** 1 at the given moments, for a blink or a twitch. */
const beat = (t, moments, half = 0.12) => Math.max(0, ...moments.map((m) => smooth(1 - Math.abs(t - m) / half)));

// ---- Drawing ----
/** How the fur is bent right now. Everything drawn inside `bent` follows it. Props do not. */
let bend = null;
const map = (x, y) => (bend ? bend(x, y) : [x, y]);
const bent = (how, make) => { const old = bend; bend = how; const out = make(); bend = old; return out; };
/** Paths use only M, L, C, Q and Z with absolute numbers, so every point can be bent. */
const path = (d) => !bend ? d : d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, x, y) => map(+x, +y).map((v) => v.toFixed(2)).join(' '));
export const line = (d, w = W) => `<path d="${path(d)}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d, c = FUR, extra = '') => `<path d="${path(d)}" fill="${c}" ${extra}/>`;
export const box = (d, c, w = W) => fill(d, c) + line(d, w);
const n = (v) => v.toFixed(2);
function dot(x, y, rx, ry, c = INK, turn = 0) {
  const [a, b] = map(x, y), [p, q] = map(x + 10, y), angle = turn + Math.atan2(q - b, p - a) * 360 / TAU;
  return `<ellipse cx="${n(a)}" cy="${n(b)}" rx="${n(rx)}" ry="${n(ry)}" fill="${c}" transform="rotate(${n(angle)} ${n(a)} ${n(b)})"/>`;
}
export const at = (x, y, turn, inner, size = 1) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${n(size)})">${inner}</g>`;
export const show = (opacity, inner) => opacity <= 0.01 ? '' : `<g opacity="${n(clamp(opacity))}">${inner}</g>`;
/** A smooth line through points, so measured points can be used as they are. */
function curve(p, closed = false) {
  const N = p.length, get = (i) => closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))];
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const a = get(i - 1), b = get(i), c = get(i + 1), e = get(i + 2);
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const poly = (...groups) => 'M' + groups.flat().map(([x, y]) => `${x} ${y}`).join('L') + 'Z';
/** Turns points around a pivot, more the further they hang below it. */
const flop = (points, [px, py], degrees, length) => points.map(([x, y]) => {
  const a = degrees * smooth((y - py) / length) * TAU / 360, c = Math.cos(a), s = Math.sin(a);
  return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c];
});

// ---- What a visitor's hand does to him ----
/** Added to whatever the state is doing. The page sets it, the GIFs leave it empty. */
let touch = {};
function felt(o) {
  const own = o.look ?? [0, 0], { follow = 0, look = [0, 0], ears = 0, blink = 0, bliss = false } = touch, sum = { ...o };
  for (const k of ['tilt', 'lean', 'stretch', 'belly', 'chew']) sum[k] = (o[k] ?? 0) + (touch[k] ?? 0);
  return { ...sum, look: own.map((v, i) => v * (1 - follow) + look[i] * follow), blink: Math.max(o.blink ?? 0, blink), asleep: o.asleep || bliss, earLeft: (o.earLeft ?? 0) + ears, earRight: (o.earRight ?? 0) - ears, ears: (o.ears ?? 0) + ears * 0.3 };
}

/** A loose black line. `edge` adds a white border, so it stays visible on a dark background. */
const mark = (d, w) => (touch.edge ? line(d, w + 6).replace(INK, '#fff') : '') + line(d, w);

// ---- The standing dog ----
const crown = [[140, 107], [152, 92], [164, 86], [190, 82], [210, 81], [250, 81], [266, 85], [277, 92], [286, 105], [294, 120]];
const earLeft = [[140, 107], [126, 110], [110, 122], [104, 138], [94, 166], [88, 188], [88, 200], [96, 209], [120, 197], [130, 180], [139, 153]];
const earRight = [[294, 121], [309, 129], [315, 140], [318, 160], [318, 176], [322, 198], [321, 216], [313, 223], [304, 220], [295, 207], [296, 194], [296, 156]];
const sideLeft = [[96, 210], [84, 224], [72, 240], [51, 270], [44, 310], [44, 370], [52, 430], [60, 452], [69, 474], [85, 485], [112, 497], [135, 502]];
const sideRight = [[295, 207], [290, 220], [290, 232], [307, 262], [317, 300], [314, 370], [297, 425], [290, 447], [275, 470], [260, 490], [236, 500]];
/** The side of the face, hidden behind an ear until the ear lifts. */
const cheekLeft = [[135, 113], [132, 135], [130, 160], [123, 181], [110, 197], [96, 210]], cheekRight = [[300, 126], [301, 142], [301, 165], [300, 190], [295, 207]];
const footLeft = [[135, 502], [144, 510], [150, 525], [160, 531], [171, 527], [177, 517], [177, 502], [165, 484]], footRight = [[194, 503], [195, 514], [207, 519], [225, 517], [236, 500]];

/** Breathing, leaning and tilting the head. The feet stay on the ground. */
const posture = ({ stretch = 0, belly = 0, lean = 0, tilt = 0, lift = 0 }) => (x, y) => {
  const a = tilt * smooth((268 - y) / 80) * TAU / 360, c = Math.cos(a), s = Math.sin(a), up = clamp((505 - y) / 420);
  let X = 213 + (x - 213) * c - (y - 240) * s, Y = 240 + (x - 213) * s + (y - 240) * c;
  X = 180 + (X - 180) * (1 + belly * Math.exp(-(((y - 390) / 95) ** 2))) + lean * up ** 1.4;
  return [X, (Y < 505 ? 505 + (Y - 505) * (1 + stretch) : Y) - lift];
};
/** Outlines that belong behind the body, collected while the arms are drawn. */
let behind = null;
/** A moving arm: shoulder, elbow, paw. Only the shoulder follows the body. The full outline goes behind the body, so both shapes join with one outline. In front, the outline starts at `from`, a share of the arm's length. */
function limb(shoulder, [ex, ey], [px, py], from = 0.3, w = 36) {
  const [sx, sy] = map(...shoulder), mid = (a, b) => a + (b - a) * from, ax = mid(sx, ex), ay = mid(sy, ey), bx = mid(ex, px), by = mid(ey, py);
  const whole = `M${n(sx)} ${n(sy)}Q${n(ex)} ${n(ey)} ${n(px)} ${n(py)}`, rest = `M${n(mid(ax, bx))} ${n(mid(ay, by))}Q${n(bx)} ${n(by)} ${n(px)} ${n(py)}`, s = (d, c, k, cap = 'round') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${k}" stroke-linecap="${cap}"/>`;
  behind?.push(s(whole, INK, w + W * 2));
  return s(rest, INK, w + W * 2, 'butt') + `<circle cx="${n(px)}" cy="${n(py)}" r="${w / 2 + W}" fill="${INK}"/>` + s(whole, FUR, w);
}
const armLeft = {
  rest: (swing = 0) => { const p = flop([[72, 240], [51, 270], [40, 297], [29, 325], [24, 355], [24.5, 392], [30, 417], [40, 427], [51, 430], [60, 417], [62, 397], [62, 377], [81, 351]], [72, 250], swing, 150); return fill(curve([[60, 262], ...p.slice(1), [90, 310]], true)) + line(curve(p)) + (swing ? '' : line('M93 350L105 344')); },
  up: (e, h) => limb([64, 292], e, h), desk: (e, h) => limb([50, 296], e, h),
};
const outer = [[290, 232], [307, 262], [319, 285], [326, 312], [331, 342], [332, 375], [336, 397]], inner = [[297, 425], [300, 405], [307, 362], [308, 342]];
const armRightFill = () => fill(curve([[296, 258], ...outer.slice(1), [336, 414], [316, 428], ...inner, [298, 300]], true));
const armRight = {
  rest: (swing = 0) => { const p = flop([...outer, [335, 412], [326, 424], [311, 429], ...inner], [298, 262], swing, 150); return fill(curve([[296, 258], ...p.slice(1), [298, 300]], true)) + line(curve(p)); }, grip: () => armRightFill() + line(curve([...outer, [336, 414]])) + line(curve(inner)),
  up: (e, h) => limb([298, 288], e, h), desk: (e, h) => limb([314, 296], e, h),
};
const eye = (cy, points, blink, [dx, dy]) => fill(curve(points.map(([x, y]) => [x + dx, cy + (y - cy) * (1 - 0.82 * blink) + dy + 3 * blink]), true), INK);
const eyes = (blink = 0, look = [0, 0]) => eye(150, [[166.4, 149], [170, 142], [179, 139], [192, 141], [200, 152], [193, 156], [181, 159.6], [170, 156]], blink, look) + eye(156, [[248, 154], [251, 146], [267, 145], [279, 156], [274, 164], [267, 166.6], [257, 162], [253, 155]], blink, look);
const asleep = () => line('M165 152Q181 161 198 151M249 157Q265 166 281 157', 5.5);
const muzzle = (chew = 0) => dot(220, 214.6 + chew * 1.5, 36.2 + chew * 2.5, 20 - chew * 1.5, '#8d7f66', 6) + fill(curve([[219, 191], [222, 188], [238, 188], [241.5, 192], [236, 199], [230, 203.4], [224, 200]], true), INK)
  + line(curve([[190, 212], [204, 218.5 + chew * 3], [220, 222 + chew * 5], [234, 223 + chew * 3], [248, 220]]), 5.6) + line(`M206 ${n(234 + chew * 4)}L226 ${n(234 + chew * 4)}`, 5.6);

/** One step takes STEP seconds for both feet. A foot on the ground moves back at the speed he walks, so it never slides. */
export const STEP = 0.6, STRIDE = 25, SPEED = 4 * STRIDE / STEP;
function leg(hip, phase) {
  const p = phase % 1, swing = (p - 0.5) * 2, x = hip + (p < 0.5 ? STRIDE - 4 * STRIDE * p : STRIDE * (2 * smooth(swing) - 1)), y = 511 - (p < 0.5 ? 0 : 17 * Math.sin(swing * Math.PI)), toe = p < 0.5 ? 0 : -7 * Math.sin(swing * Math.PI) * (swing > 0.5 ? 1 : -1);
  const d = `M${hip} 470L${n(x)} ${n(y)}L${n(x + 12)} ${n(y + toe)}`, s = (c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return s(INK, 40) + s(FUR, 28);
}
/** Everything the standing states share. `o` says what is special at this moment. Functions in it are drawn as part of the body. */
function stand(state) {
  const o = felt(state);
  const under = [[135, 502], [160, 507], [205, 507], [236, 500]], feet = o.legs ? [...under].reverse() : [...[...footRight].reverse(), [178, 502], ...[...footLeft.slice(0, 6)].reverse()];
  return (o.legs?.() ?? '') + bent(posture(o), () => {
    behind = [];
    const left = (o.armLeft ?? armLeft.rest)(), right = (o.armRight ?? armRight.rest)(), far = behind.join('');
    behind = null;
    return [o.back?.() ?? '', far,
    fill(poly(crown, cheekRight, sideRight, feet, [...sideLeft].reverse(), [...cheekLeft].reverse()), FUR, `stroke="${FUR}" stroke-width="3"`),
    line(curve(cheekLeft)), line(curve(cheekRight)), line(curve(sideLeft)), line(curve(sideRight)), o.legs ? line(curve(under)) : line(curve(footLeft)) + line('M178 502L214 500') + line(curve(footRight)),
    ...[[earLeft, [140, 107], o.earLeft], [earRight, [294, 121], o.earRight]].map(([ear, pivot, turn = 0]) => { const e = curve(flop(ear, pivot, turn, 90)); return fill(e + 'Z') + line(e); }),
    line(curve(crown)), muzzle(o.chew), touch.woozy !== undefined ? spirals(touch.woozy) : o.eyes?.() ?? (o.asleep ? asleep() : eyes(o.blink, o.look)), o.top?.() ?? '', bent(null, () => o.front?.() ?? ''),
    left, right, bent(null, () => o.over?.() ?? ''),
    ].join('');
  });
}

// ---- Props ----
const bat = (angle) => `<g transform="rotate(${n(angle)} 314 430)">${box('M318 416L470 408Q500 406 500 434Q500 464 470 462L318 443Z', touch.bat ?? '#f6edac')}${line('M473 420Q463 434 472 447', 5)}</g>` + box(curve([[297, 426], [311, 426], [322, 442], [315, 447], [294, 443]]) + 'Z', FUR) + line('M311 426L320 410');
const crumb = (x, y, r) => dot(x, y, r + 2.5, r * 0.85 + 2.5) + dot(x, y, r, r * 0.85, '#d9995a'), chip = (x, y, r) => dot(x, y, r, r * 0.9, '#5d3620');
/** The bite faces the dog. */
export const cookie = (x, y, turn) => at(x, y, turn, `<g transform="scale(-1 1)">${box('M10 -40C-14 -47 -40 -30 -41 -2C-42 26 -19 42 2 41C26 40 42 23 41 2C33 5 24 0 25 -9C16 -9 10 -17 15 -24C9 -28 7 -35 10 -40Z', '#d9995a')}${chip(-17, -16, 6)}${chip(-21, 10, 5.5)}${chip(3, 21, 6)}${chip(0, -4, 5)}${chip(23, 17, 4)}</g>`);
const fly = (x, y, flap, turn = 10) => at(x, y, turn, `<g transform="scale(1 ${flap})">${box('M-2 -5Q-20 -14 -12 -25Q-4 -26 -1 -7Z', '#dfeefa', 3)}${box('M2 -5Q20 -14 12 -25Q4 -26 1 -7Z', '#dfeefa', 3)}</g>` + dot(0, 0, 12, 8));
const laptop = (dy) => at(0, dy, 0, box('M98 352Q98 344 106 344L254 344Q262 344 262 352L272 444L88 444Z', '#d9dee6') + box('M74 444L286 444L279 458L81 458Z', '#bcc4d0') + at(180, 396, -18, box(BONE, '#fff', 3.4)));
const mug = (t) => at(-10, 500, 0, box('M-24 -24L20 -24L20 16Q20 26 10 26L-14 26Q-24 26 -24 16Z', '#fff') + dot(-2, -24, 25, 7) + dot(-2, -24, 19, 3, '#8a5a35') + line('M20 -12Q38 -12 36 2Q34 14 20 12') + [-12, 6].map((x, i) => mark(curve([0, 1, 2, 3, 4].map((k) => [x + 4.5 * Math.sin(k * 1.4 - TAU * t / 1.2 + i), -36 - k * 6])), 4)).join(''));
const hat = (dx, dy, turn) => at(212 + dx, 82 + dy, turn, box('M-32 2L2 -76L34 2Q0 13 -32 2Z', '#f58a8a') + line('M-19 -28L21 -26M-8 -52L12 -51', 4) + `<circle cy="-78" cx="2" r="10" fill="#ffd34d" stroke="${INK}" stroke-width="4.5"/>`);
/** Every piece falls from top to bottom once in a loop and fades at both ends, so the end meets the start. */
const confetti = (t, T) => Array.from({ length: 18 }, (_, i) => { const p = (t / T + i * 0.618) % 1; return show(9 * Math.min(p, 1 - p), at(2 + (i * 97) % 372 + 12 * Math.sin(TAU * (p * 2 + i * 0.3)), -74 + 610 * p, 360 * p * (i % 2 ? 1 : -1) + i * 40, box('M-6 -10L6 -10L6 10L-6 10Z', ['#ff8fa3', '#6fc3a5', '#ffd34d', '#6fa8f5'][i % 4], 3))); }).join('');
const bubble = (r) => { const [x, y] = map(240, 204), X = x + r * 0.9; return `<circle cx="${n(X)}" cy="${n(y)}" r="${n(r)}" fill="#cfe9f7" fill-opacity=".88" stroke="${INK}" stroke-width="4.5"/>` + bent(null, () => line(`M${n(X + r * 0.3)} ${n(y - r * 0.55)}Q${n(X + r * 0.6)} ${n(y - r * 0.35)} ${n(X + r * 0.6)} ${n(y)}`, 3.5)); };
const zzz = (t, T) => [0, 1, 2].map((i) => { const p = (t / T + i / 3) % 1; return show(2.4 * Math.sin(p * Math.PI), at(330 + 96 * p + 8 * Math.sin(p * 9), 170 - 150 * p, 6, mark('M-13 -14L13 -14L-13 14L13 14', 7), 0.55 + 0.6 * p)); }).join('');

// ---- The seated dog, in the 736 x 736 coordinates of its own reference picture ----
function seated(state) {
  const { lean, stretch, tilt, look, ears, tail = 0, shake = 0, asleep, blink: half } = felt(state), blink = asleep ? 1 : half;
  const w = 8, l = (p) => line(typeof p === 'string' ? p : curve(p), w), ink = (p) => fill(curve(p, true), INK);
  const top = [[168.6, 165.7], [173, 137], [183, 114], [200, 90], [223, 77], [260, 70], [300, 58.6], [343, 55.7], [374, 57], [408.6, 75.7], [440, 90], [455.7, 111]];
  const earL = flop([[167, 144], [140, 161], [127, 186], [123.4, 217], [125.7, 251], [124, 280], [120.6, 308.6], [133, 323], [154, 316], [168.6, 294], [174, 286]], [167, 144], ears, 130);
  const earR = flop([[430, 113], [454, 117], [474, 134], [483, 163], [487, 194], [493, 223], [494, 269], [487, 284], [474, 286], [451, 269], [439, 249], [433, 211], [427, 184]], [445, 113], -ears, 130);
  const back = [[484, 171], [520, 203], [555, 243], [580, 287], [594, 336], [603, 379], [601, 429], [589, 475], [576, 511], [556, 534]], front = [[186, 311], [184, 349], [179, 383], [178, 407], [180, 439], [189, 461], [201, 475]];
  const legL = [[201, 476], [189, 493], [189, 514], [199, 546], [214, 564], [231, 566], [239, 558], [240, 531]], legR = [[372, 486], [355, 495], [346, 518], [346, 543], [355, 559], [374, 561], [389, 554], [392, 533]];
  const wag = [[581, 511], [596, 518], [632, 524], [637, 533], [617, 543], [589, 541], [567, 529]].map(([x, y]) => { const a = tail * TAU / 360 * smooth((x - 566) / 40); return [574 + (x - 574) * Math.cos(a) - (y - 520) * Math.sin(a), 520 + (x - 574) * Math.sin(a) + (y - 520) * Math.cos(a)]; });
  const bowl = curve([[678, 375], [677, 496], [672.5, 543], [660, 575], [621, 600], [588, 617], [577, 640], [576, 681]]) + 'Q430 692 314 686L287 680L286 629Q284 616 270 609Q246 600 244 568L240 531';
  const pose = (x, y) => {
    const a = tilt * smooth((350 - y) / 120) * TAU / 360, up = smooth((527 - y) / 440), X = 330 + (x - 330) * Math.cos(a) - (y - 340) * Math.sin(a), Y = 340 + (x - 330) * Math.sin(a) + (y - 340) * Math.cos(a);
    return [X + (lean + shake) * up, y < 527 ? 527 + (Y - 527) * (1 + stretch) : y];
  };
  const see = (cy, p) => ink(p.map(([x, y]) => [x + look[0], cy + (y - cy) * (1 - 0.75 * blink) + look[1]]));
  return '<g transform="translate(-40 14) scale(.752)">' + box('M585 304L664 304Q684 304 686 326L692 362Q693 371 684 372L605 376Z', '#fff', w) + fill(bowl + 'L540 531L540 376Z', '#fff') + l(bowl) + l('M255 565L331 562.5') + fill(curve(wag, true)) + l(wag) + bent(pose, () => [
    fill(poly(top, [[484, 171]], back, [[392, 533], [342, 531], [240, 531]], [...front].reverse(), [[175, 283], [162, 262], [160, 200]])), l(back), l(front), l('M240 531L264 527.5L346 531M392 533L556 535'),
    fill(curve(legL) + 'L235 474Z'), l(legL), l('M201 476Q216 479 235 473'), fill(curve(legR) + 'Z'), l(legR),
    fill(curve(earL) + 'L170 200Z'), l(earL), fill(curve(earR) + 'Z'), l(earR), l(top), l('M173 206L172 226'), dot(418.6, 168, 5, 5),
    l([[168.6, 243], [175, 283], [186, 311], [208.6, 327], [234, 334]]), fill('M240 330C246 302 272 300 292 300C316 300 331 312 332 332Z', '#9c886a'),
    see(236, [[187, 236], [197, 226], [211, 224], [243, 234], [243, 240], [231, 241], [223, 247], [200, 246]]), see(230, [[312, 229], [323, 220], [349, 216], [371, 220], [380, 229], [369, 240], [343, 242], [327, 233], [317, 234]]),
    ink([[254, 296], [261, 291], [283, 291], [289, 296], [280, 310], [273, 314], [264, 309]]), l([[341, 339], [366, 334], [387, 324]]), l('M389 341L411 332'),
    fill('M214 349L237 334L266 329L294 326L320 334L343 353L340 400L230 400Z'), l([[197, 370], [214, 349], [237, 334], [266, 329], [283, 333], [290, 349], [286, 363], [271, 373], [254, 387]]), l([[274, 327], [294, 326], [320, 334], [343, 353], [371, 369]]), l([[281, 371], [306, 386], [313, 406], [317, 421], [331, 446], [356, 465], [390, 468]]),
  ].join('')) + '</g>';
}

/** A colored rod with a black outline. */
const tube = (d, c, w) => line(d, w + W * 2) + `<path d="${path(d)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** A loose black dot, with the same white border as `mark`. */
const spot = (x, y, rx, ry, turn = 0) => (touch.edge ? dot(x, y, rx + 3, ry + 3, '#fff', turn) : '') + dot(x, y, rx, ry, INK, turn);
const WOOD = '#d39c5a', DIRT = '#8a5a35', BONE = 'M-14 -5C-22 -15 -32 -4 -23 0C-32 4 -22 15 -14 5L14 5C22 15 32 4 23 0C32 -4 22 -15 14 -5Z';
const question = () => mark('M-15 -20C-15 -40 15 -40 15 -20C15 -7 0 -8 0 7', 8) + spot(0, 23, 5.5, 5.5);
const bulb = () => mark([-160, -125, -90, -55, -20].map((a) => { const r = a * TAU / 360; return `M${n(38 * Math.cos(r))} ${n(-14 + 38 * Math.sin(r))}L${n(50 * Math.cos(r))} ${n(-14 + 50 * Math.sin(r))}`; }).join(''), 5) + box('M-12 16C-14 4 -25 -2 -25 -16C-25 -32 -13 -41 0 -41C13 -41 25 -32 25 -16C25 -2 14 4 12 16Z', '#ffe27a', 5) + box('M-11 16L11 16L9 31L-9 31Z', '#bcc4d0', 4.5) + line('M-10 23L10 23', 3.5);
const note = () => mark('M7 9L7 -26C10 -14 24 -16 22 -2', 5) + spot(-1, 10, 9, 7, -20), notePair = () => mark('M-6 10L-6 -22L20 -28L20 4M-6 -14L20 -20', 5) + spot(-14, 11, 9, 7, -20) + spot(12, 5, 9, 7, -20);
const headphones = () => tube('M115 154C112 108 146 74 211 72C280 72 313 108 312 160', '#f58a8a', 7) + [[115, 162], [312, 168]].map(([x, y]) => dot(x, y, 21, 30) + dot(x, y, 15, 24, '#f58a8a') + dot(x, y, 7, 14, '#d96a6a')).join('');
const puff = (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#f3efe6" stroke="${INK}" stroke-width="4"/>`;
const broom = (x, y, turn) => at(x, y, turn, tube('M0 -72L0 190', WOOD, 8) + box('M-15 200L15 200C20 226 28 240 36 258L-36 258C-28 240 -20 226 -15 200Z', '#f0d27a') + line('M-12 236L-16 254M0 232L0 254M12 236L16 254', 4) + box('M-18 184L18 184L18 202L-18 202Z', '#f58a8a', 5));
const hole = () => dot(344, 524, 92, 15) + dot(344, 525, 86, 10, '#4a2c1a'), lip = () => box('M250 524C262 533 300 537 344 537C388 537 426 533 438 524C440 536 428 543 344 543C260 543 248 536 250 524Z', DIRT, 5), mound = () => box('M438 531C444 506 458 498 470 494C484 482 506 488 514 500C530 506 538 520 540 531Z', DIRT) + line('M470 512L478 510M496 516L506 519', 4);
const clod = (x, y, r, turn) => at(x, y, turn, box(`M${-r} ${-r * 0.4}L${r * 0.1} ${-r}L${r} ${-r * 0.1}L${r * 0.5} ${r}L${-r * 0.7} ${r * 0.8}Z`, DIRT, 3.5)), bone = () => box(BONE, '#fff', 3.4);
const hardHat = () => box('M138 106C132 58 170 38 214 38C260 38 296 60 296 112C240 96 190 96 138 106Z', '#ffcf3f') + line('M196 40C190 58 190 78 192 96M236 40C244 58 246 78 246 98', 5) + box('M118 112C160 88 270 88 334 124C338 134 330 138 322 135C262 112 180 108 126 124C116 126 112 118 118 112Z', '#ffcf3f');
const crate = () => box('M404 452L532 452L532 531L404 531Z', WOOD) + line('M404 478L532 478M404 505L532 505M430 452L430 531M506 452L506 531', 4) + box('M394 440L542 440L542 456L394 456Z', '#e2b478'), nail = (h) => h < 1 ? line('M470 440L486 440', 6) : line(`M478 440L478 ${n(440 - h)}M469 ${n(440 - h)}L487 ${n(440 - h)}`, 6);
const hammer = () => tube('M0 20L0 -84', WOOD, 8) + box('M-30 -106L24 -106L28 -102L28 -80L24 -76L-30 -76Z', '#9aa3b0');
const glasses = () => [[183, 150, 29], [264, 156, 28]].map(([x, y, r]) => { const [a, b] = map(x, y); return `<circle cx="${n(a)}" cy="${n(b)}" r="${r}" fill="#fff" fill-opacity=".28" stroke="${INK}" stroke-width="5"/>`; }).join('') + line('M212 149Q223 142 236 152M154 146L140 142M292 158L300 160', 5);
function newspaper(turn, lift) {
  const PAPER = '#fdfaf0', page = (s) => { const up = 8 * (1 - Math.abs(s)); return `M205 270L${n(205 + 142 * s)} ${n(256 - up)}L${n(205 + 150 * s)} ${n(424 - up)}L205 440Z`; }, print = (d) => `<path d="${d}" fill="none" stroke="#a9a498" stroke-width="5" stroke-linecap="round"/>`;
  return `<g transform="translate(0 ${n(-lift)})">` + box(page(-1), PAPER) + box(page(1), PAPER) + [['DOG', 136, 304, 3], ['NEWS', 275, 304, -3]].map(([w, x, y, a]) => `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" font-family="Helvetica" font-weight="900" font-size="35" text-anchor="middle" fill="${INK}">${w}</text>`).join('')
    + print('M84 328L186 334M84 350L186 356M84 372L186 378M84 394L160 398M226 396L322 390M226 414L300 409') + box('M228 326L326 320L327 374L228 380Z', '#cfe3f2', 4) + at(277, 350, -10, bone()) + (Math.abs(turn) < 0.995 ? box(page(turn), PAPER) : '') + line('M205 270L205 440', 4) + '</g>';
}
/** Drawn over a thing he holds, while the arm stays behind it. */
const paw = (x, y, turn = 0) => dot(x, y, 24, 20, INK, turn) + dot(x, y, 18, 14, FUR, turn);
/** Paws around an edge at (x, y). Turned 0 for an edge below him, 90 for an edge on his left. */
const grip = (x, y, size, turn = 0) => size < 0.05 ? '' : at(x, y, turn, dot(0, 0, 27, 25) + dot(0, 0, 21, 19, FUR) + line('M-7 -13L-7 0M7 -13L7 0', 4), size);
/** A front leg that reaches in around the left edge of the screen and holds on. */
const hook = (y, reach) => at(reach, y, -7, line('M-60 0L30 0', 52) + `<path d="M-60 0L30 0" fill="none" stroke="${FUR}" stroke-width="40" stroke-linecap="round"/>` + line('M36 -8L49 -7M36 8L49 9', 4));
/** Its right edge is at x = 0. The colors are those of the box. */
const door = () => box('M-146 8L0 8L0 531L-146 531Z', '#d8a870') + [[-126, 34, 200], [-126, 306, 200]].map(([x, y, h]) => box(`M${x} ${y}L-34 ${y}L-34 ${y + h}L${x} ${y + h}Z`, '#e4bb88', 5) + line(`M${x + 12} ${y + 24}L${x + 12} ${y + 12}L${x + 30} ${y + 12}`, 4)).join('') + dot(-19, 270, 13, 13) + dot(-19, 270, 8, 8, '#ffd34d') + line('M-146 522L0 522', 4);
const parcel = () => box('M-76 -60L76 -60L76 60L-76 60Z', '#d8a870') + box('M-83 -76L83 -76L83 -52L-83 -52Z', '#e4bb88') + fill('M-13 -73L13 -73L13 -22L-13 -22Z', '#f5e6c4') + line('M-13 -73L-13 -22L13 -22L13 -73', 4) + at(0, 20, -12, bone(), 1.15);
const star = () => box('M0 -20L6 -7L20 -6L9 3L13 17L0 9L-13 17L-9 3L-20 -6L-6 -7Z', '#ffd34d', 4.5);
const spirals = (turns) => [[183, 150, 1], [264, 156, -1]].map(([x, y, way]) => line(curve(Array.from({ length: 19 }, (_, i) => { const a = way * (i / 18 * 2.1 + turns) * TAU, r = 1 + 18 * i / 18; return [x + r * Math.cos(a), y + r * Math.sin(a)]; })), 4.8)).join('');
const impact = () => mark('M452 502L446 520M482 500L488 520M508 482L526 490M508 448L526 440', 5.5);

// ---- The states ----
const breath = (t, period = 2.4, size = 1) => ({ stretch: 0.012 * size * wave(t, period), belly: 0.02 * size * wave(t, period, -0.12) });
/** `seconds` is the length of the loop. Every movement must be back where it began by then. */
const all = {
  idle: { title: 'Nothing to do', when: 'No session is working', seconds: 4.8, draw: (t) => {
    const look = keys(t, [[1.1, 0], [1.3, -8], [2.4, -8], [2.65, 7], [3.7, 7], [3.95, 0]]);
    return stand({ ...breath(t), look: [look, 0], tilt: 0.5 * keys(t, [[1.2, 0], [1.6, -8], [2.5, -8], [3, 7], [3.8, 7], [4.3, 0]]), blink: beat(t, [1.2, 2.55, 3.85, 4.15]), earRight: -16 * beat(t, [3.1, 3.4], 0.14), earLeft: 14 * beat(t, [0.5], 0.16) });
  } },
  walk: { title: 'Walking', when: 'Strolls when you leave him alone', seconds: 2.4, draw: (t) => {
    const s = wave(t, STEP), phase = t / STEP;
    return stand({ lift: 18 + 4 * wave(t, STEP / 2, 0.1), lean: 7 + 9 * s, tilt: 2 - 3.5 * wave(t, STEP, -0.08), stretch: 0.012 * wave(t, STEP / 2, 0.1), look: [4, 0], blink: beat(t, [1.5]), earLeft: 9 * wave(t, STEP / 2, -0.15) + 4, earRight: 7 * wave(t, STEP / 2, -0.15) + 3,
      legs: () => leg(158, phase + 0.5) + leg(204, phase), armLeft: () => armLeft.rest(13 * s + 0.01), armRight: () => armRight.rest(-13 * s) });
  } },
  wave: { title: 'Has a question', when: 'Claude needs your answer', seconds: 1.6, draw: (t) => {
    const s = wave(t, 0.8), a = (17 + 23 * s) * TAU / 360, e = [376 + 4 * s, 286];
    return stand({ ...breath(t, 1.6), tilt: 3 + 2.5 * wave(t, 0.8, -0.1), lean: 3 * s, blink: beat(t, [1.1]), look: [5, -1], earLeft: 5 * wave(t, 0.8, -0.25), earRight: -5 * wave(t, 0.8, -0.25), armRight: () => armRight.up(e, [e[0] + 82 * Math.sin(a) - 8, e[1] - 82 * Math.cos(a)]) })
      + show(1.6 * s, mark('M474 190Q482 208 477 230M496 178Q508 206 501 238', 5.5));
  } },
  focus: { title: 'Working', when: 'Claude edits files or runs commands', seconds: 2.4, draw: (t) => {
    const busy = keys(t, [[1.4, 1], [1.5, 0], [2.3, 0], [2.4, 1]]), tap = (shift) => -11 * busy * Math.max(0, wave(t, 0.4, shift)), enter = keys(t, [[1.6, 0], [1.95, -40], [2.05, 2], [2.15, 0]]), jump = -5 * beat(t, [2.1], 0.08);
    return mug(t) + stand({ ...breath(t), tilt: -1 + 1.2 * busy * wave(t, 0.8), look: [3.5 * busy * wave(t, 0.8), 4], blink: beat(t, [1.6]), earLeft: 3 * wave(t, 0.8), earRight: -3 * wave(t, 0.8) - 8 * beat(t, [2.15], 0.12), front: () => laptop(jump),
      armLeft: () => armLeft.desk([12, 382], [84, 412 + tap(0) + jump]), armRight: () => armRight.desk([350, 382 + enter * 0.5], [276, 412 + tap(0.5) + enter + jump]) });
  } },
  toilet: { title: 'Working for a long time', when: 'One task takes over 10 minutes', seconds: 4.8, draw: (t) => {
    const strain = keys(t, [[2.3, 0], [2.6, 1], [3.5, 1], [3.7, 0]]), relief = keys(t, [[3.6, 0], [3.8, 1], [4.4, 1], [4.7, 0]]);
    const dots = [0.35, 0.75, 1.15].map((a, i) => show(keys(t, [[a, 0], [a + 0.15, 1], [2.1, 1], [2.3, 0]]), dot(28 + i * 26, 62, 7.5, 7.5))).join('');
    const drop = (x, y, from) => { const p = clamp((t - from) / 0.7); return show(p > 0 && p < 1 ? 1.5 * Math.sin(p * Math.PI) : 0, at(x, y + 46 * p, 12, box('M0 -14Q12 4 0 9Q-12 4 0 -14Z', '#9fd3f2', 3.5))); };
    return seated({ stretch: 0.008 * wave(t, 2.4) * (1 - strain) - 0.03 * strain + 0.022 * relief, tilt: 1.2 * wave(t, 4.8) + 3 * strain - 2 * relief, lean: -8 * strain + 4 * relief, shake: 3.2 * strain * wave(t, 0.1, 0.25), blink: Math.max(beat(t, [0.9, 1.8]), strain * 0.85, relief * 0.9), look: [keys(t, [[0.3, 0], [0.6, -5], [2.2, -5], [2.5, 0]]), 0], ears: 4 * relief * wave(t, 0.4) - 4 * strain, tail: 20 * relief * wave(t, 0.4) })
      + show(keys(t, [[0.15, 0], [0.35, 1], [2.1, 1], [2.3, 0]]), box('M8 34Q22 14 54 20Q92 10 106 36Q126 60 104 82Q84 100 54 92Q18 100 4 78Q-10 54 8 34Z', '#fff', 5) + `<circle cx="94" cy="108" r="7" fill="#fff" stroke="${INK}" stroke-width="4.5"/>`) + dots + drop(322, 92, 2.55) + drop(344, 124, 2.95);
  } },
  cheer: { title: 'Finished', when: 'Claude finished', seconds: 2.4, draw: (t) => {
    const u = (t % 0.6) / 0.6, air = clamp((u - 0.18) / 0.64), h = 4 * air * (1 - air), land = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : 0, up = 22 * h - 14 * land, side = Math.floor(t / 0.6) % 2 ? 1 : -1;
    return confetti(t, 2.4) + dot(182, 536, 92 - 26 * h, 7 - 2 * h, 'rgba(18,13,8,.13)') + at(0, -36 * h, 0, stand({ stretch: 0.05 * h - 0.09 * land, belly: 0.07 * land - 0.03 * h, tilt: 4 * side * h, blink: beat(t, [1.8]), earLeft: 24 * h, earRight: -24 * h,
      top: () => { const [x, y] = map(212, 82), [p, q] = map(240, 82); return bent(null, () => hat(x - 212, y - 82 - 5 * smooth(h), 5 + 5 * side * h + Math.atan2(q - y, p - x) * 360 / TAU)); }, armLeft: () => armLeft.up([-8, 292 - up * 0.3], [4 - 5 * h, 214 - up]), armRight: () => armRight.up([372, 290 - up * 0.3], [370 + 5 * h, 214 - up]) }));
  } },
  hungry: { title: 'Low on cookies', when: 'Your plan limit is almost used up', seconds: 4.8, draw: (t) => {
    const bite = keys(t, [[0.9, 0], [1.35, 1], [1.6, 1], [2.05, 0]]), chewing = keys(t, [[1.6, 0], [1.75, 1], [3, 1], [3.2, 0]]), sad = keys(t, [[3.2, 0], [3.6, 1], [4.4, 1], [4.75, 0]]), mix = (a, b) => a + (b - a) * bite;
    const hand = [mix(372, 282), mix(206, 262) + 14 * sad], elbow = [mix(376, 412), mix(286, 322) + 6 * sad], held = [hand[0] + mix(6, -18), hand[1] + mix(-40, -40)];
    const crumbs = [[-20, 0], [4, 0.08], [22, 0.03], [-6, 0.16], [14, 0.2], [-30, 0.12]].map(([x, d], i) => { const p = (t - 1.45 - d) / 0.8; return p > 0 && p < 1 ? crumb(256 + x + x * 0.8 * p, 226 + 290 * p * p, 5 - (i % 3)) : ''; }).join('');
    return stand({ ...breath(t), stretch: 0.01 * wave(t, 2.4) - 0.028 * sad, tilt: 5 * bite + 3 * sad + 1.4 * chewing * wave(t, 0.6), chew: chewing * (0.5 + 0.5 * wave(t, 0.3)), look: [7 * (1 - bite) * (1 - chewing), -2 + 2 * sad], blink: Math.max(beat(t, [0.6, 3.4, 4.3]), chewing * 0.55), earLeft: -5 * sad + 3 * chewing * wave(t, 0.6), earRight: 5 * sad - 3 * chewing * wave(t, 0.6),
      front: () => cookie(...held, mix(0, -14)), armRight: () => armRight.up(elbow, hand), over: () => crumbs });
  } },
  nap: { title: 'Out of cookies', when: 'Your plan limit is used up', seconds: 4.8, draw: (t) => {
    const b = wave(t, 2.4);
    return zzz(t, 4.8) + stand({ stretch: -0.02 + 0.02 * b, belly: 0.02 * wave(t, 2.4, -0.1), tilt: 7 + 2.5 * wave(t, 2.4, -0.15), asleep: true, earLeft: -4 + 2 * b, earRight: 6 * beat(t, [3.6, 3.85], 0.12), top: () => bubble(19 - 11 * wave(t, 2.4, 0.05)) });
  } },
  debug: { title: 'Hit an error', when: 'Claude stopped with an error', seconds: 4.8, draw: (t) => {
    const { bug } = touch;
    if (bug) return stand({ ...breath(t), tilt: 1 - bug.angle * 0.13, lean: bug.angle * 0.2, armRight: armRight.grip, over: () => bat(bug.angle) }) + show(1.5 * bug.hit, impact()) + (bug.flat ? fly(bug.x, 522, 0.4, 188) : fly(bug.x, bug.y, Math.floor(t * 25) % 2 ? 0.45 : 1));
    const angle = keys(t, [[0.8, 0], [1.6, -36], [2.05, -38], [2.17, 9], [2.35, 3], [2.6, 0]]), hit = clamp(1 - Math.abs(t - 2.3) / 0.22), sits = t > 2.7 && t < 4, buzz = sits || (t > 1.1 && t < 2) ? 0 : 1;
    const x = keys(t, [[0.7, 424], [1.1, 452], [2.02, 452], [2.3, 372], [2.7, 214], [4, 214], [4.25, 352], [4.5, 440], [4.8, 424]]), y = keys(t, [[0.7, 350], [1.1, 478], [2.02, 478], [2.3, 150], [2.7, 70], [4, 70], [4.25, 40], [4.5, 180], [4.8, 350]]);
    const loop = t < 0.7 ? [18 * Math.sin(TAU * t / 0.7), 14 * Math.sin(TAU * t / 0.35)] : [0, 0];
    return stand({ ...breath(t), tilt: keys(t, [[0.6, 1], [1.2, 5], [2.05, 6], [2.3, 1], [2.9, -2], [3.9, -2], [4.6, 1], [4.8, 1]]), lean: keys(t, [[0.9, 0], [1.7, -7], [2.05, -7], [2.2, 9], [2.7, 0]]), look: keys(t, [[0.6, [6, 0]], [1.1, [7, 4]], [2.1, [7, 4]], [2.35, [4, -3]], [2.8, [2, -5]], [3.9, [2, -5]], [4.4, [6, -1]], [4.8, [6, 0]]]), blink: beat(t, [3.2, 3.5]), earLeft: 14 * beat(t, [2.25], 0.2), earRight: -14 * beat(t, [2.25], 0.2), armRight: armRight.grip, over: () => bat(angle) })
      + show(1.5 * hit, impact()) + fly(x + loop[0] + buzz * 3 * wave(t, 0.15), y + loop[1] + buzz * 3 * wave(t, 0.2), sits ? 0.75 : Math.floor(t * 12.5 + 0.01) % 2 ? 0.45 : 1);
  } },
  think: { title: 'Thinking', when: 'You sent a prompt', seconds: 4.8, draw: (t) => {
    const idea = keys(t, [[2.8, 0], [3, 1], [4.4, 1], [4.8, 0]]), pop = keys(t, [[2.85, 0], [3.05, 1.2], [3.2, 1], [4.4, 1], [4.55, 0]]), mix = (a, b) => a + (b - a) * idea, s = (1 - idea) * wave(t, 0.4);
    return stand({ ...breath(t), tilt: mix(6, -3) + 1.2 * s, look: [mix(4, 5), -5], blink: beat(t, [0.9, 2.1, 3]), earLeft: 14 * beat(t, [3], 0.25), earRight: -14 * beat(t, [3], 0.25),
      armRight: () => armRight.up([mix(438, 384), mix(214, 288)], [mix(292, 398) + 9 * s, mix(100, 196) + 5 * s]) })
      + [[366, 34, 0], [408, 72, 0.35]].map(([x, y, d], i) => show(keys(t, [[0.3 + d, 0], [0.5 + d, 1], [2.5, 1], [2.7, 0]]), at(x, y, 10 + 6 * wave(t, 1.2, i / 3), question(), 1 - i * 0.3))).join('') + (pop > 0.01 ? at(318, 6, 8, bulb(), pop) : '');
  } },
  helper: { title: 'One helper', when: '1 subagent is running', seconds: 2.4, draw: (t) => {
    const b = wave(t, 0.6), s = wave(t, 1.2);
    return stand({ stretch: 0.014 * b, belly: -0.012 * b, tilt: 6 * s, lean: 9 * s, blink: 0.55, look: [0, 1], earLeft: 5 * b, earRight: -5 * b, armLeft: () => armLeft.rest(6 + 5 * b), armRight: () => armRight.rest(-6 - 5 * b), top: headphones })
      + [0, 1, 2].map((i) => { const p = (t / 2.4 + i / 3) % 1, left = i === 1; return show(2.6 * Math.sin(p * Math.PI), at((left ? 24 : 372) + (left ? -26 : 40) * p + 9 * Math.sin(p * 9), 150 - 170 * p, 8 * Math.sin(p * 9), i === 2 ? notePair() : note(), 0.8 + 0.3 * p)); }).join('');
  } },
  juggle: { title: 'Many helpers', when: '2 or more subagents are running', seconds: 2.4, draw: (t) => {
    // Three cookies, half a second in the air each way, and a short rest in each paw.
    const CYCLE = 1.2, FLY = 0.7, TOP = 262, y0 = 236, out = [-24, 416], into = [4, 388];
    const paw = (from) => { const w = (((t - from) / 0.4) % 1 + 1) % 1; return w < 0.45 ? [w / 0.45, 22 * Math.sin((w / 0.45) * Math.PI)] : [1 - smooth((w - 0.45) / 0.55), 0]; };
    const place = (side, [k, dy]) => [out[side] + (into[side] - out[side]) * k, y0 + dy], [lx, ly] = place(0, paw(0.22)), [rx, ry] = place(1, paw(0.02));
    const cookies = [0, 1, 2].map((i) => {
      const u = ((t / CYCLE + i / 3) % 1) * 2, from = u < 1 ? 0 : 1, v = u % 1, p = v / FLY, q = (v - FLY) / (1 - FLY), to = 1 - from;
      const [x, y] = v < FLY ? [into[from] + (out[to] - into[from]) * p, y0 - 4 * (TOP - 62 * from) * p * (1 - p)] : place(to, [q, 22 * Math.sin(q * Math.PI)]);
      return at(x, y, 0, cookie(0, 0, 360 * (t / CYCLE + i / 3)), 0.7);
    }).join('');
    return stand({ stretch: 0.012 * wave(t, 0.4), tilt: 4 * wave(t, 1.2), look: [7 * wave(t, 1.2, 0.1), -5], earLeft: 5 * wave(t, 0.4, 0.2), earRight: -5 * wave(t, 0.4, 0.2), armLeft: () => armLeft.up([-4, 342], [lx, ly + 40]), armRight: () => armRight.up([374, 342], [rx, ry + 40]), over: () => cookies });
  } },
  sweep: { title: 'Cleaning up', when: 'Claude compacts the conversation', seconds: 2.4, draw: (t) => {
    const s = wave(t, 1.2), a = 37 + 10 * s, r = a * TAU / 360, gx = 212 + 12 * s, gy = 506 - 258 * Math.cos(r), on = (d) => [gx + d * Math.sin(r), gy + d * Math.cos(r)];
    const dust = [0, 1, 2, 3].map((i) => { const p = ((t / 1.2 + 0.86 - i * 0.05) % 1) / 0.62; return p < 1 ? show(2.4 * (1 - p), puff(432 + (46 + i * 16) * p, 516 - (12 + 17 * i) * p, 5 + (13 - i * 1.5) * Math.sin(Math.min(1, p * 1.4) * 1.57))) : ''; }).join('');
    const scraps = ['#ff8fa3', '#fff', '#6fa8f5'].map((c, i) => { const p = ((t / 1.2 + 0.84 - i * 0.04) % 1) / 0.7; return p < 1 ? show(3 * (1 - p), at(430 + (70 + 12 * i) * p, 518 - (150 + 50 * i) * p * (1 - p), 300 * p + 40 * i, box('M-8 -6L8 -7L7 7L-7 6Z', c, 3.5))) : ''; }).join('');
    return stand({ ...breath(t), lean: 9 + 8 * s, tilt: 4 + 3 * s, look: [7, 5], blink: beat(t, [1.75]), earLeft: 5 * wave(t, 1.2, -0.12), earRight: 5 * wave(t, 1.2, -0.12),
      armLeft: () => armLeft.desk([8, 388], on(-22)), armRight: () => armRight.desk([380, 366], on(70)), over: () => broom(gx, gy, -a) + paw(...on(-22), -20) + paw(...on(70), 30) }) + dust + scraps;
  } },
  dig: { title: 'Searching', when: 'Claude searches files or the web', seconds: 4.8, draw: (t) => {
    const found = keys(t, [[2.7, 0], [3.1, 1], [4.25, 1], [4.7, 0]]), d = 1 - found, mix = (a, b) => a + (b - a) * found, f = TAU * t / 0.4;
    const right = [mix(372 + 26 * Math.cos(f), 398), mix(494 + 22 * Math.sin(f), 176)], left = [mix(306 - 26 * Math.cos(f), 62), mix(494 - 22 * Math.sin(f), 420)];
    const clods = Array.from({ length: 7 }, (_, i) => { const at0 = t / 0.8 + i / 7, p = at0 % 1, born = t - p * 0.8; return born < 2.6 && born > -0.75 || t > 4.7 ? clod(350 + (70 + (i * 37) % 70) * p * (i % 3 ? 1 : 0.55), 505 - (4 * (150 + (i * 53) % 110)) * p * (1 - p) + 16 * p, 6 + i % 4, i * 50 + 300 * p) : ''; }).join('');
    return stand({ lean: 46 * d + 2 * d * wave(t, 0.4), tilt: mix(11, -4), stretch: -0.07 * d + 0.012 * d * wave(t, 0.4) + 0.01 * found, look: [mix(6, 6), mix(5, -5)], blink: beat(t, [1.4, 3.3]), earLeft: 8 * d * wave(t, 0.4, 0.2) + 16 * beat(t, [3.1], 0.2), earRight: 8 * d * wave(t, 0.4, 0.2) - 16 * beat(t, [3.1], 0.2),
      front: () => hole(), armLeft: () => limb([mix(112, 64), mix(318, 292)], [mix(190, 14), mix(430, 360)], left, mix(0.12, 0.3)), armRight: () => armRight.up([mix(410, 386), mix(392, 290)], right),
      over: () => lip() + clods + mound() + (found > 0.35 ? at(right[0] + 2, right[1] - 20, -24, bone(), 1.75) : '') }) + show(keys(t, [[3.05, 0], [3.2, 1], [4.1, 1], [4.25, 0]]) * (0.65 + 0.5 * wave(t, 0.4)), mark('M448 92L462 76M464 128L484 124M398 88L396 68', 5.5));
  } },
  doze: { title: 'Falling asleep', when: 'You are away, then come back', seconds: 4.8, draw: (t) => {
    const yawn = keys(t, [[0.2, 0], [0.6, 1], [1.15, 1], [1.45, 0]]), nod = keys(t, [[1.4, 0], [1.95, 9], [2.1, 3], [2.6, 13], [2.78, 5], [3.3, 17], [3.8, 17], [3.88, -5], [4.5, 0]]), jump = clamp(1 - Math.abs(t - 4) / 0.16), shock = t > 3.82 && t < 4.4;
    return stand({ ...breath(t), lift: 34 * Math.sin(jump * Math.PI / 2), stretch: 0.035 * yawn - 0.0022 * nod + 0.03 * jump, tilt: nod - 7 * yawn, chew: 0.6 * yawn, asleep: (t > 2.95 && t < 3.82) || yawn > 0.7, blink: Math.max(yawn, keys(t, [[1.4, 0], [1.95, 0.9], [2.1, 0.35], [2.6, 1], [2.78, 0.5], [3, 1], [3.8, 1], [3.86, 0]]), beat(t, [4.55])), look: [0, shock ? -2 : 2],
      earLeft: 30 * jump, earRight: -30 * jump, top: () => (yawn > 0.05 ? dot(226, 224, 9 + 6 * yawn, 17 * yawn + W / 2) + dot(226, 224, 9 + 6 * yawn - 4, Math.max(0, 17 * yawn - 2), '#a8433f') + (yawn > 0.6 ? dot(226, 232, 8, 6, '#f58a8a') : '') : ''),
      ...(shock ? { armLeft: () => armLeft.up([-2, 306], [6, 238 - 16 * jump]), armRight: () => armRight.up([372, 304], [370, 238 - 16 * jump]) } : {}) })
      + [0, 1].map((i) => { const p = clamp((t - 2.9 - i * 0.35) / 0.9); return t < 3.82 ? show(4 * p, at(338 + 50 * p, 150 - 90 * p, 6, mark('M-13 -14L13 -14L-13 14L13 14', 7), 0.55 + 0.4 * p)) : ''; }).join('') + show(keys(t, [[3.84, 0], [3.9, 1], [4.4, 1], [4.55, 0]]), at(362, 36, 10, mark('M0 -34L0 2', 9) + spot(0, 20, 6, 6)));
  } },
  build: { title: 'Building', when: '3 or more sessions are working', seconds: 2.4, draw: (t) => {
    const BEAT = 0.8, u = (t % BEAT) / BEAT, k = Math.min(2, Math.floor(t / BEAT)), heights = [36, 24, 12, 0], after = u >= 0.5, h = heights[k + (after ? 1 : 0)] * (k === 0 ? keys(t, [[0, 0.05], [0.14, 1]]) : 1), y = 440 - heights[k + 1] - 30;
    const [hx, hy, a] = keys(u, [[0, [384, 320, 40]], [0.3, [366, 262, -14]], [0.5, [386, y, 92]], [0.62, [386, y - 5, 82]], [1, [384, 320, 40]]]), hit = clamp(1 - Math.abs(u - 0.56) / 0.12);
    return stand({ ...breath(t), stretch: 0.012 * wave(t, BEAT) - 0.02 * hit, lean: 5 + 7 * hit, tilt: 4 + 3 * hit, look: [7, 4], blink: hit, earLeft: 8 * hit, earRight: -8 * hit, top: hardHat, front: () => crate() + nail(h), armRight: () => bent(null, () => at(hx, hy, a, hammer())) + armRight.up([398, (288 + hy) / 2 + 18], [hx, hy]) })
      + show(1.6 * hit, mark('M450 424L434 430M506 424L522 430M510 402L526 394', 5.5));
  } },
  read: { title: 'Reading', when: 'Now and then, when nothing happens', seconds: 4.8, draw: (t) => {
    const turn = keys(t, [[3, 1], [3.7, -1]]), scan = keys(t, [[0, -6], [1, 6], [1.2, -6], [2.2, 6], [2.5, 0], [3.1, 6], [3.7, -6], [4.6, 6], [4.8, -6]]), rustle = 3 * beat(t, [3.05, 3.7], 0.2);
    return stand({ ...breath(t), tilt: 1.5 + scan * 0.25, look: [scan, 4], blink: beat(t, [1.1, 2.6, 4.6]), chew: 0.5 * beat(t, [2.4, 2.7], 0.15), earRight: -12 * beat(t, [4.1], 0.14), top: glasses, armLeft: () => armLeft.desk([24, 372], [76, 372 - rustle]), armRight: () => armRight.desk([374, 372], [338, 372 - rustle]), over: () => newspaper(turn, rustle) + paw(66, 372 - rustle, -20) + paw(346, 372 - rustle, 20) });
  } },
  carry: { title: 'Carrying', when: 'Claude makes a new worktree', seconds: 2.4, draw: (t) => {
    const s = wave(t, STEP), phase = t / STEP, dy = -14 - 5 * wave(t, STEP / 2, 0);
    return stand({ lift: 18 + 4 * wave(t, STEP / 2, 0.1), lean: -3 + 7 * s, tilt: -2 - 3 * wave(t, STEP, -0.08), look: [5, 0], blink: beat(t, [1.5]), earLeft: 8 * wave(t, STEP / 2, -0.15) + 3, earRight: 6 * wave(t, STEP / 2, -0.15) + 2,
      legs: () => leg(158, phase + 0.5) + leg(204, phase), armLeft: () => armLeft.desk([-4, 400], [104, 432 + dy]), armRight: () => armRight.desk([372, 400], [262, 432 + dy]), over: () => at(183, 372 + dy, 1.8 * s, parcel()) + paw(106, 434 + dy + 1.4 * -s, 10) + paw(260, 434 + dy + 1.4 * s, -10) });
  } },
  peek: { title: 'Peeking', when: 'Hides, then looks out', seconds: 4.8, draw: (t) => {
    // At the edge of the screen half of him always shows, and he leans out further. In a doorway he hides first and comes out almost whole.
    const { out, wall = true } = touch, [hidden, rest, most] = wall ? [296, 236, 62] : [168, 156, 88], edge = out === undefined ? keys(t, [[0, hidden], [0.35, rest], [1.2, rest], [1.6, most + 0.32 * (rest - most)], [2, most], [3.7, most], [4.2, rest], [4.8, hidden]]) : rest + 8 - (rest + 8 - most) * out, up = smooth(1.1 - 2 * (edge - most) / (rest - most)), mix = (a, b) => a + (b - a) * up;
    const s = wave(t, 0.8), a = (17 + 23 * s) * TAU / 360, e = [mix(334, 376), mix(340, 286)], dog = stand({ ...breath(t), tilt: 7 - 2 * up, lean: 12, look: [6, 0], blink: beat(t, [0.8, 1.45, 3.2]), earRight: -12 * beat(t, [0.6], 0.14), armRight: () => armRight.up(e, [mix(322, e[0] + 82 * Math.sin(a) - 8), mix(402, e[1] - 82 * Math.cos(a))]) });
    const paws = !wall ? hook(338, 8 + 10 * up) : up > 0.15 ? grip(0, 345, up, -90) : '';
    const scene = `<svg x="0" y="-78" width="520" height="640" viewBox="0 -78 520 640"><g transform="translate(${n(-edge)} 0)">${dog}</g>${wall ? '' : paws}</svg>`;
    return wall ? `<g transform="translate(92 0)">${scene}${door()}${paws}</g>` : scene;
  } },
  dizzy: { title: 'Dizzy', when: 'You shake him', seconds: 2.4, draw: (t) => {
    const stars = (front) => () => { const [x, y] = map(212, 62); return bent(null, () => [0, 1, 2, 3].map((i) => { const f = TAU * (t / 2.4 + i / 4), near = Math.sin(f); return near >= 0 === front ? at(x + 122 * Math.cos(f), y + 24 * near, 40 * Math.sin(f * 2), star(), 0.95 + 0.25 * near) : ''; }).join('')); };
    return stand({ lean: 17 * wave(t, 2.4), tilt: -8 * wave(t, 2.4, 0.08), stretch: 0.015 * wave(t, 1.2), earLeft: 9 * wave(t, 2.4, -0.15), earRight: 9 * wave(t, 2.4, -0.15), eyes: () => spirals(t / 1.2), armLeft: () => armLeft.rest(9 * wave(t, 2.4, -0.1)), armRight: () => armRight.rest(9 * wave(t, 2.4, -0.1)),
      back: stars(false), top: () => box('M214 224L238 225C241 250 215 252 214 224Z', '#f58a8a', 4.5) + stars(true)() });
  } },
};
/** What people see together on the board. */
export const GROUPS = { 'Free time': ['idle', 'walk', 'read', 'doze', 'peek'], 'At work': ['think', 'focus', 'toilet', 'build', 'wave', 'helper', 'juggle', 'dig', 'sweep', 'carry'], 'How it went': ['cheer', 'debug', 'hungry', 'nap'], 'Play with him': ['dizzy'] };
export const states = Object.fromEntries(Object.values(GROUPS).flat().map((name) => [name, all[name]]));

// ---- Holding on to an edge of the screen ----
/** Where each edge lies in his coordinates. Nothing is drawn past it, so the picture can sit right against the edge. */
export const EDGES = { left: 0, right: 508, top: 36, bottom: 531 };
const clip = (x, y, w, h, inner) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${inner}</svg>`;
function hang(t) {
  const loose = keys(t, [[2.4, 0], [2.8, 1], [4.1, 1], [4.5, 0]]), turn = 4 * wave(t, 2.4) + 7 * loose, kick = wave(t, 0.6), s = wave(t, 0.4), mix = (a, b) => a + (b - a) * loose, r = -turn * TAU / 360, y0 = EDGES.top;
  // His paws stay on the edge while the rest of him swings.
  const still = (x, y) => [200 + (x - 200) * Math.cos(r) - (y - y0) * Math.sin(r), y0 + (x - 200) * Math.sin(r) + (y - y0) * Math.cos(r)];
  const dangle = (hip, dx) => { const d = `M${hip} 470L${n(hip + dx)} 513L${n(hip + dx + 12)} 516`, w = (c, k) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${k}" stroke-linecap="round" stroke-linejoin="round"/>`; return w(INK, 40) + w(FUR, 28); };
  const dog = stand({ ...breath(t), lift: 16, tilt: -0.6 * turn, look: keys(t, [[0.4, [0, 5]], [0.7, [-7, 4]], [1.4, [-7, 4]], [1.7, [6, 4]], [2.4, [6, 4]], [2.8, [6, 0]], [4.2, [6, 0]], [4.6, [0, 5]]]), blink: beat(t, [0.55, 1.55, 3.4]), earLeft: 1.4 * turn, earRight: 1.4 * turn,
    legs: () => dangle(158, 9 * kick - 3) + dangle(204, -9 * kick + 3), armLeft: () => armLeft.up([4, 176], still(82, y0 + 8)), armRight: () => armRight.up([mix(392, 380), mix(176, 280)], ((a, b) => [mix(a[0], b[0]), mix(a[1], b[1])])(still(336, y0 + 8), [404 + 18 * s, 196 + 5 * Math.abs(s)])) });
  return clip(-58, y0, 624, 520, `<g transform="rotate(${n(turn)} 200 ${y0})">${dog}</g>`);
}
function popUp(t) {
  const { out } = touch, y0 = EDGES.bottom, down = out === undefined ? keys(t, [[0, 345], [0.4, 322], [1.5, 322], [1.9, 200], [3.7, 200], [4.2, 322], [4.8, 345]]) : 330 - 130 * out, up = smooth((280 - down) / 60), s = wave(t, 0.8), a = (17 + 23 * s) * TAU / 360, e = [376 + 4 * s, 286];
  const dog = stand({ ...breath(t), tilt: 3 * up + 2 * up * s, look: out === undefined ? keys(t, [[0.4, [0, -3]], [0.6, [-8, -2]], [0.95, [-8, -2]], [1.15, [8, -2]], [1.5, [8, -2]], [1.9, [4, 0]], [4.2, [4, 0]], [4.7, [0, -3]]]) : [0, -2], blink: beat(t, [0.5, 1.05, 3]), earRight: -5 * up * s,
    armRight: () => armRight.up(e, [e[0] + 82 * Math.sin(a) - 8, e[1] + (1 - up) * 120 - 82 * Math.cos(a)]) });
  return clip(-58, -78, 624, y0 + 78, `<g transform="translate(0 ${n(down)})">${dog}</g>` + grip(62, y0, 1) + grip(356, y0, 1 - up));
}
export const edges = {
  left: (t) => all.peek.draw(t), right: (t) => `<g transform="translate(${EDGES.right} 0) scale(-1 1)">${all.peek.draw(t)}</g>`, top: hang, bottom: popUp,
};

/** Square, with room above for the hat at the top of a jump. */
export const VIEW = '-58 -78 624 624';
/** Hanging by the scruff. Only the page uses it. */
const held = () => stand({ stretch: 0.07, belly: -0.05 });
export function inside(name, t = 0, hand = {}) { touch = hand; try { return name === 'held' ? held() : (edges[name] ?? states[name].draw)(t); } finally { touch = {}; } }
export const svg = (name, t = 0, hand = {}, view = VIEW) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${inside(name, t, hand)}</svg>`;
