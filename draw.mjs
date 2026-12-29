// Tools for drawing: time, paths that can bend, and the marks around him. The parts and the states use them.
export const W = 6, TAU = 2 * Math.PI;
/** The parts that a model drawn by code wears now, by alias. Its own code fills it. */
export const part = { ink: '#120d08' };
/** What a visitor's hand does to him. The page and the app set it, the GIFs leave it empty. */
export let touch = {};
export const feel = (hand) => { touch = hand; };

// ---- Time ----
export const clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };
export const wave = (t, period, shift = 0) => Math.sin(TAU * (t / period + shift));
/** Eases through [time, value] pairs. */
export function keys(t, list) {
  const i = list.findIndex(([at]) => at > t);
  if (i < 0) return list.at(-1)[1];
  if (i === 0) return list[0][1];
  const [a, v] = list[i - 1], [b, w] = list[i], k = smooth((t - a) / (b - a));
  return Array.isArray(v) ? v.map((x, j) => x + (w[j] - x) * k) : v + (w - v) * k;
}
/** 1 at the given moments, for a blink or a twitch. */
export const beat = (t, moments, half = 0.12) => Math.max(0, ...moments.map((m) => smooth(1 - Math.abs(t - m) / half)));

// ---- Drawing ----
/** How the fur is bent right now. Everything drawn inside `bent` follows it. Props do not. */
let bend = null;
export const map = (x, y) => (bend ? bend(x, y) : [x, y]);
export const bent = (how, make) => { const old = bend; bend = how; const out = make(); bend = old; return out; };
/** Paths use only M, L, C, Q and Z with absolute numbers, so every point can be bent. */
export const path = (d) => !bend ? d : d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, x, y) => map(+x, +y).map((v) => v.toFixed(2)).join(' '));
export const line = (d, w = W) => `<path d="${path(d)}" fill="none" stroke="${part.ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** A line in any color, without an outline. */
export const stroke = (d, c, w) => `<path d="${path(d)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const fill = (d, c = part.fur, extra = '') => `<path d="${path(d)}" fill="${c}" ${extra}/>`;
export const box = (d, c, w = W) => fill(d, c) + line(d, w);
export const n = (v) => v.toFixed(2);
export function dot(x, y, rx, ry, c = part.ink, turn = 0) {
  const [a, b] = map(x, y), [p, q] = map(x + 10, y), angle = turn + Math.atan2(q - b, p - a) * 360 / TAU;
  return `<ellipse cx="${n(a)}" cy="${n(b)}" rx="${n(rx)}" ry="${n(ry)}" fill="${c}" transform="rotate(${n(angle)} ${n(a)} ${n(b)})"/>`;
}
export const at = (x, y, turn, inner, size = 1) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${n(size)})">${inner}</g>`;
export const show = (opacity, inner) => opacity <= 0.01 ? '' : `<g opacity="${n(clamp(opacity))}">${inner}</g>`;
/** A smooth line through points, so measured points can be used as they are. */
export function curve(p, closed = false) {
  const N = p.length, get = (i) => closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))];
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const a = get(i - 1), b = get(i), c = get(i + 1), e = get(i + 2);
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
export const poly = (...groups) => 'M' + groups.flat().map(([x, y]) => `${x} ${y}`).join('L') + 'Z';
/** Turns points around a pivot, more the further they hang below it. */
export const flop = (points, [px, py], degrees, length) => points.map(([x, y]) => {
  const a = degrees * smooth((y - py) / length) * TAU / 360, c = Math.cos(a), s = Math.sin(a);
  return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c];
});

// ---- Marks ----
/** A loose black line. `edge` adds a white border, so it stays visible on a dark background. */
export const mark = (d, w) => (touch.edge ? line(d, w + 6).replace(part.ink, '#fff') : '') + line(d, w);
/** A loose black dot, with the same white border as `mark`. */
export const spot = (x, y, rx, ry, turn = 0) => (touch.edge ? dot(x, y, rx + 3, ry + 3, '#fff', turn) : '') + dot(x, y, rx, ry, part.ink, turn);
/** A colored rod with a black outline. */
export const tube = (d, c, w) => line(d, w + W * 2) + stroke(d, c, w);

/** Words that stay readable when he is mirrored. */
export const written = (x, y, size, words, turn = 0, color = part.ink) => `<text transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)})${touch.flip ? ' scale(-1 1)' : ''}" font-family="Helvetica, Arial, sans-serif" font-weight="900" font-size="${size}" text-anchor="middle" fill="${color}">${words}</text>`;

// ---- What you give him ----
const chip = (x, y, r) => dot(x, y, r, r * 0.9, '#5d3620');
/** The same cookie for every model. whole(x, y, turn), with the bite facing him, and crumb(x, y, size). */
export const cookie = {
  whole: (x, y, turn) => at(x, y, turn, `<g transform="scale(-1 1)">${box('M10 -40C-14 -47 -40 -30 -41 -2C-42 26 -19 42 2 41C26 40 42 23 41 2C33 5 24 0 25 -9C16 -9 10 -17 15 -24C9 -28 7 -35 10 -40Z', '#d9995a')}${chip(-17, -16, 6)}${chip(-21, 10, 5.5)}${chip(3, 21, 6)}${chip(0, -4, 5)}${chip(23, 17, 4)}</g>`),
  crumb: (x, y, r) => dot(x, y, r + 2.5, r * 0.85 + 2.5) + dot(x, y, r, r * 0.85, '#d9995a'),
};
export const heart = () => box('M0 14C-26 -4 -16 -22 -4 -17C-1 -16 0 -12 0 -10C0 -12 1 -16 4 -17C16 -22 26 -4 0 14Z', '#ff8fa3', 4.5);
