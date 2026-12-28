// Draws the dog as separate parts, so every arm, ear and eye can move on its own later.
const INK = '#17120f', W = 8;
const line = (d, w = W, gaps) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${gaps ? ` pathLength="100" stroke-dasharray="${gaps.join(' ')}"` : ''}/>`;
const fill = (d, c, extra = '') => `<path d="${d}" fill="${c}" ${extra}/>`;
const dot = (x, y, rx, ry, c = INK, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" transform="rotate(${turn} ${x} ${y})"/>`;
const part = (name, pivot, inner) => `<g data-part="${name}" data-pivot="${pivot}">${inner}</g>`;

/** A soft arm: shoulder, elbow, paw. The cover hides the outline where the arm grows out of the body. */
function arm(name, [sx, sy], [ex, ey], [px, py], w, c, [cx, cy, rx, ry, turn = 0], paw = c) {
  const d = `M${sx} ${sy}Q${ex} ${ey} ${px} ${py}`, s = (color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  return part(name, `${sx},${sy}`, s(INK, w + W * 2) + s(c, w) + (paw !== c ? dot(px, py, w / 2, w / 2, paw) : '') + dot(cx, cy, rx, ry, c, turn));
}
const foot = (name, x, y, c) => part(name, `${x},${y}`, fill(`M${x - 19} ${y - 16}L${x - 18} ${y + 14}Q${x - 14} ${y + 31} ${x + 3} ${y + 30}Q${x + 20} ${y + 29} ${x + 20} ${y + 10}L${x + 20} ${y - 16}Z`, c) + line(`M${x - 19} ${y}L${x - 18} ${y + 14}Q${x - 14} ${y + 31} ${x + 3} ${y + 30}Q${x + 20} ${y + 29} ${x + 20} ${y + 10}L${x + 20} ${y + 2}`));

const BODY = 'M236 200C234 238 214 262 192 288C152 334 134 384 137 432C141 492 192 526 246 530C306 535 372 528 404 490C442 446 438 378 416 322C402 288 388 262 388 206C392 140 366 100 312 98C258 97 232 134 236 200Z';
const EARS = { left: 'M250 116C218 112 200 146 192 188C184 228 186 254 206 253C228 251 244 216 247 176', right: 'M374 116C404 118 420 152 426 196C432 236 426 262 410 260C392 258 386 222 384 180' };
const at = (x, y, turn, inner) => `<g transform="translate(${x} ${y}) rotate(${turn})">${inner}</g>`;
const box = (d, c, w = 7) => fill(d, c) + line(d, w);

const prop = {
  swatter: (c) => part('swatter', '462,398', line('M452 408L558 350', 10) + at(590, 334, -29, box('M-34 -38H34V38H-34Z', c) + line('M-17 -28V28M0 -28V28M17 -28V28M-26 -12H26M-26 12H26', 3.5))) + at(592, 250, 14, dot(-9, -13, 8, 13, '#dfeefa', -30) + dot(9, -13, 8, 13, '#dfeefa', 30) + line('M-2 -5Q-22 -16 -13 -27Q-4 -28 -1 -7M2 -5Q22 -16 13 -27Q4 -28 1 -7', 3.5) + dot(0, 0, 13, 9)),
  laptop: (c) => part('laptop', '300,506', box('M206 404Q206 394 216 394H392Q402 394 402 404L414 500H194Z', '#d9dee6') + box('M180 500H428L420 516H188Z', '#bcc4d0') + at(304, 448, -18, fill('M-15 -5C-24 -16 -34 -4 -25 0C-34 4 -24 16 -15 5H15C24 16 34 4 25 0C34 -4 24 -16 15 -5Z', c))),
  mug: () => at(110, 508, 0, box('M-26 -26H22V18Q22 28 12 28H-16Q-26 28 -26 18Z', '#fff') + line('M22 -14Q42 -14 40 2Q38 16 22 14', 7) + line('M-14 -42Q-20 -52 -13 -62M6 -42Q0 -52 7 -62', 5)),
  hat: (c) => at(318, 98, 9, box('M-34 2L2 -82L36 2Q0 14 -34 2Z', c) + line('M-20 -30L22 -28M-8 -56L12 -55', 5) + dot(2, -84, 11, 11, '#ffd34d') + line('M-9 -84a11 11 0 1 0 22 0a11 11 0 1 0 -22 0', 5)),
  confetti: () => [[132, 150, '#ff8fa3', 20], [96, 232, '#6fc3a5', -30], [186, 72, '#ffd34d', 45], [452, 78, '#6fa8f5', -20], [560, 150, '#ff8fa3', 35], [596, 236, '#ffd34d', 10], [404, 34, '#6fc3a5', 60]].map(([x, y, c, r]) => at(x, y, r, fill('M-6 -11H6V11H-6Z', c))).join(''),
  cookie: () => part('cookie', '498,200', at(504, 186, 0, box('M12 -46C-16 -54 -46 -34 -47 -2C-48 30 -22 48 2 47C30 46 48 26 47 2C38 6 28 0 29 -10C18 -10 12 -20 17 -28C10 -32 8 -40 12 -46Z', '#d9995a') + dot(-20, -18, 7, 6, '#5d3620') + dot(-24, 12, 6, 7, '#5d3620') + dot(4, 24, 7, 6, '#5d3620') + dot(0, -4, 6, 6, '#5d3620') + dot(26, 20, 5, 5, '#5d3620'))) + dot(560, 168, 5, 4, '#d9995a') + dot(574, 190, 3.5, 3.5, '#d9995a') + dot(562, 214, 4, 3.5, '#d9995a'),
  bubble: () => part('bubble', '312,216', `<circle cx="342" cy="232" r="25" fill="#cfe9f7" fill-opacity=".85" stroke="${INK}" stroke-width="5"/>` + line('M350 219Q358 224 358 232', 4)) + line('M432 116H456L432 142H458', 7) + line('M480 66H512L480 100H514', 8),
};

/** What each mood of Blobkin looks like. The face hardly changes: arms and props do the talking. */
const POSES = {
  idle: {}, wave: { right: 'up', back: () => line('M544 214Q556 236 552 262M572 202Q588 236 582 270', 7) },
  focus: { left: 'desk', right: 'desk', front: (o) => prop.laptop(o.prop), side: prop.mug },
  cheer: { left: 'up', right: 'up', top: (o) => prop.hat(o.prop), side: prop.confetti },
  hungry: { right: 'up', over: prop.cookie },
  nap: { shut: true, squash: true, top: prop.bubble },
  debug: { right: 'hold', back: (o) => prop.swatter(o.prop) },
};
const ARMS = {
  left: { rest: [[172, 344], [134, 404], [160, 448], [196, 356, 32, 62, 14]], up: [[184, 350], [90, 340], [100, 240], [208, 352, 34, 36]], desk: [[176, 344], [128, 420], [206, 462], [196, 344, 28, 40, 10]] },
  right: { rest: [[414, 348], [444, 408], [412, 450], [390, 360, 30, 62, -14]], up: [[404, 350], [506, 344], [498, 244], [386, 352, 34, 38]], desk: [[412, 346], [468, 420], [400, 464], [390, 344, 26, 36, -10]], hold: [[410, 352], [458, 378], [462, 398], [388, 356, 32, 52, -20]] },
};

/** One slouching pear with everything the dogs share. `o` is what makes each dog its own. */
function pear(o, pose) {
  const { c, left = c, right = c, paw = c } = o, id = `clip-${o.id}-${pose}`, p = POSES[pose];
  const limb = (side) => { const [s, e, h, cover] = ARMS[side][p[side] ?? 'rest']; return arm('arm-' + side, s, e, h, 41, c, cover, paw); };
  const draw = (k) => p[k]?.(o) ?? '';
  const eyes = p.shut ? o.at.map(([x, y]) => line(`M${x - 16} ${y + 4}Q${x} ${y + 14} ${x + 16} ${y + 3}`, 7)).join('') : o.eyes;
  const dog = [
    part('tail', '420,470', fill('M418 452C446 452 462 432 474 438C482 450 462 482 420 486Z', c) + line('M424 452C446 452 462 432 474 438C482 450 462 480 424 486')),
    foot('foot-left', 262, 528, paw), foot('foot-right', 322, 530, paw),
    `<clipPath id="${id}"><path d="${BODY}"/></clipPath>`, fill(BODY, c), `<g clip-path="url(#${id})">${o.marks ?? ''}</g>`,
    fill('M250 116C284 92 340 90 374 116L392 136H238Z', o.top ?? c), line('M394 250C400 280 408 300 416 322C438 378 442 446 404 490C390 508 372 518 350 524'), line('M196 283C152 334 134 384 137 432C140 482 178 516 236 528'), line('M286 532L300 532'),
    part('ear-left', '248,120', fill(EARS.left + 'Z', left) + line(EARS.left)), part('ear-right', '376,120', fill(EARS.right + 'Z', right) + line(EARS.right)),
    line('M250 116C284 92 340 90 374 116', W, o.crown), part('eyes', '310,190', eyes), part('muzzle', '302,225', o.face), draw('top'),
    draw('front'), draw('back'), limb('left'), draw('over'), limb('right'),
  ].join('');
  return draw('side') + (p.squash ? `<g transform="translate(290 560) scale(1.1 .8) translate(-290 -560)">${dog}</g>` : dog);
}

const nose = (x, y, k = 1) => fill(`M${x - 13 * k} ${y - 5 * k}Q${x} ${y - 13 * k} ${x + 13 * k} ${y - 6 * k}Q${x + 11 * k} ${y + 7 * k} ${x} ${y + 9 * k}Q${x - 11 * k} ${y + 7 * k} ${x - 13 * k} ${y - 5 * k}Z`, INK);
/** Half shut and unimpressed. */
const sleepy = (x, y, w, h) => fill(`M${x - w} ${y}Q${x} ${y - h * 0.45} ${x + w} ${y - 2}Q${x + w * 0.8} ${y + h} ${x} ${y + h}Q${x - w * 0.8} ${y + h} ${x - w} ${y}Z`, INK) + line(`M${x - w - 3} ${y + 1}Q${x} ${y - h * 0.5} ${x + w + 6} ${y - 3}`, 6);
/** Looks away, as if it has nothing to do with the bug. */
const sideways = (x, y, w, h, look) => `<path d="M${x - w} ${y}H${x + w}Q${x + w} ${y + h} ${x} ${y + h}Q${x - w} ${y + h} ${x - w} ${y}Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` + dot(x + look, y + h * 0.46, w * 0.44, h * 0.46) + line(`M${x - w - 4} ${y}H${x + w + 5}`, 8);

export const dogs = {
  oat: { title: 'A. Oat', note: 'cream, one brown ear, brown sitting-spot', o: { id: 'oat', c: '#f3e4c8', right: '#b07f55', prop: '#f5a3a3', crown: [46, 4, 50, 0],
    marks: fill('M356 414C400 392 450 420 450 470C450 520 400 540 366 520C330 498 322 432 356 414Z', '#b07f55'),
    at: [[272, 186], [346, 182]], eyes: sleepy(272, 186, 17, 13) + sleepy(346, 182, 18, 13), face: nose(300, 218) + line('M300 228Q298 240 280 240M300 228Q304 242 324 238', 6) + line('M362 238L374 232', 6) } },
  sock: { title: 'B. Sock', note: 'warm tan, white socks and belly, worried brows', o: { id: 'sock', c: '#e3b885', paw: '#fffaf0', prop: '#a8d8c0', crown: [70, 4, 26, 0],
    marks: dot(304, 446, 74, 92, '#fffaf0'),
    at: [[270, 188], [350, 184]], eyes: dot(270, 192, 8, 10) + dot(350, 188, 8, 10) + line('M254 172L280 162M340 158L368 167', 7), face: nose(306, 214, 1.1) + line('M284 240Q304 230 328 238', 6) + line('M300 252L314 251', 6) } },
  crust: { title: 'C. Crust', note: 'golden, burnt-toast cap and ears, side-eye, one tooth', o: { id: 'crust', c: '#f0c988', left: '#a4693a', right: '#a4693a', top: '#a4693a', prop: '#9cc4f0', crown: [30, 4, 66, 0],
    marks: fill('M220 80H410V150Q384 168 362 150Q338 132 314 152Q290 170 268 150Q246 136 220 160Z', '#a4693a'),
    at: [[276, 188], [346, 186]], eyes: sideways(276, 184, 17, 19, -7) + sideways(346, 182, 18, 19, -8), face: nose(302, 222) + line('M274 246Q304 252 334 240', 6) + `<path d="M314 248L320 262L328 244Z" fill="#fff" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>` } },
};
export const poses = Object.keys(POSES);
export const svg = (name, pose) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="50 0 600 580">${pear(dogs[name].o, pose)}</svg>`;
