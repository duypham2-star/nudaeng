// One picture with everything a model can do, to look at before you start it.
import { join } from 'node:path';
import sharp from 'sharp';
import { TAU, at, clamp, heart, show } from '../draw.mjs';
import { EDGES, GROUPS, STATES, stateOf } from '../states.mjs';

/** Square, with room above for the highest jump. */
export const VIEW = '-58 -78 624 624';
/** One moment as SVG. */
export const moment = (model, name, t = 0, hand = {}) => { const { move, picture } = model.draw(name, t, hand); return move ? `<g transform="${move}">${picture}</g>` : picture; };
export const svg = (model, name, t = 0, hand = {}, view = VIEW) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${moment(model, name, t, hand)}</svg>`;

/** The part of the drawing that lies on the screen while he holds this edge. */
const room = (model, side) => { const { line } = model.edges[side]; return { left: [line, -44, 520, 588], right: [line - 520, -44, 520, 588], top: [-46, line, 540, 508], bottom: [-46, line - 575, 540, 575] }[side]; };
const SCREEN = { left: [0, -44, 520, 588], right: [-12, -44, 520, 588], top: [-46, 36, 540, 508], bottom: [-46, -44, 540, 575] }, INK = '#120d08';
/** How he looks at an edge, in a frame that is the screen. */
const atEdge = (model, side, hand = {}) => (t) => {
  const [x, y, w, h] = SCREEN[side], [left, top, across, down] = room(model, side), frame = (fill, line) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}" stroke="${line}" stroke-width="7"/>`;
  return `${frame('#fff', 'none')}<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${left} ${top} ${across} ${down}">${moment(model, `edge-${side}`, t, { wall: false, ...hand })}</svg>${frame('none', INK)}`;
};
/** A long line goes on two lines. */
const lines = (words) => { if (words.length < 31) return [words]; const at = words.lastIndexOf(' ', Math.ceil(words.length / 2) + 4); return [words.slice(0, at), words.slice(at + 1)]; };
/** A drawing of groups [title, cells], with cells of { title, when, draw }. Every loop length divides 4.8 seconds, so the board loops too. */
export function board(name, groups) {
  const CELL = 410, ART = 392, ROW = 526, HEAD = 96, PAD = 40, PER = 5, W = CELL * PER + PAD * 2;
  const safe = (words) => words.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const text = (x, y, size, words, weight = 500, color = INK, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="Avenir Next, Helvetica" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" fill="${color}">${safe(words)}</text>`;
  let y = 26; const parts = [], live = [];
  for (const [title, cells] of groups) {
    parts.push(text(PAD + 22, y + 62, 50, title, 700, INK, 'start')); y += HEAD;
    cells.forEach((cell, i) => { const x = PAD + CELL * (i % PER), top = y + ROW * Math.floor(i / PER); live.push([cell, x + (CELL - ART) / 2, top]); parts.push(text(x + CELL / 2, top + ART + 36, 32, cell.title, 700), ...lines(cell.when).map((words, k) => text(x + CELL / 2, top + ART + 69 + 30 * k, 26, words, 500, '#3f5a4e'))); });
    y += ROW * Math.ceil(cells.length / PER);
  }
  const draw = (t, still) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${y + 10}"><rect width="${W}" height="${y + 10}" fill="#dcebe4"/>${parts.join('')}${live.map(([cell, x, top]) => `<svg x="${x}" y="${top}" width="${ART}" height="${ART}" viewBox="${VIEW}" overflow="visible">${cell.draw(still ? cell.poster ?? t : t)}</svg>`).join('')}</svg>`;
  return { name, seconds: 4.8, width: 1280, fps: 12.5, draw };
}

/** What he does when you touch him, as numbers for `hand` that change in time like in play.mjs. All of it repeats after 4.8 seconds. */
const swing = (t, times) => Math.sin(TAU * times * t / 4.8), jolt = (t) => clamp(1 - (t % 1.6) / 0.3);
const TOUCHED = [
  ['Watching you', 'Move the pointer around him', 'idle', (t) => ({ follow: 1, look: [9 * swing(t, 1), 5 * swing(t + 1.2, 1)], tilt: 5 * swing(t, 1), lean: 7 * swing(t, 1) })],
  ['Petted', 'Stroke his head', 'idle', (t) => ({ follow: 1, bliss: true, tilt: 4, lean: 4 * swing(t, 5), ears: 7 * swing(t, 10) })],
  ['Poked', 'Click him', 'idle', (t) => ({ blink: jolt(t), ears: 14 * jolt(t), stretch: -0.07 * Math.sin(Math.PI * jolt(t)), tilt: 6 * jolt(t) })],
  ['Smells a cookie', 'Hold a cookie at his mouth, in a browser', 'idle', (t) => ({ follow: 1, look: [7, 3], tilt: 4, lean: 5, chew: 0.5 + 0.5 * swing(t, 11) })],
  ['Shaken', 'Move him to and fro', 'held', (t) => ({ woozy: t / 1.2, sway: 15 * swing(t, 6) })],
];
const hearts = ({ crown, body }, t) => [0, 1, 2, 3].map((i) => { const u = (t / 2.4 + i * 0.27) % 1; return show(3 * (1 - u), at(crown + [-60, 45, -10, 80][i] + 10 * Math.sin(TAU * u), body.feet - body.tall + 40 - 130 * u, [-14, 10, 4, -8][i], heart(), Math.min(1, u * 8))); }).join('');

/** Everything he can do: each state with all its acts, what he does when you touch him, and the edges with all his costumes. */
export function everything(model) {
  // In your hand he hangs from his neck and swings.
  const loop = (name, hand = () => ({})) => (t) => { const drawn = moment(model, name, t % (name === 'eat' ? 2.4 : model.seconds(name)), hand(t)); return stateOf(name) === 'held' ? `<g transform="translate(36 -20) scale(.82) rotate(${(hand(t).sway ?? 6 * swing(t, 2)).toFixed(2)} ${model.body.neck.join(' ')})">${drawn}</g>` : drawn; };
  const quote = ([line]) => (line ? `"${line}"` : ''), plain = (name) => ({ title: STATES[name].title, when: STATES[name].when, draw: loop(name) });
  const cells = (name) => [plain(name), ...Object.entries(model.acts?.[name] ?? {}).filter(([act]) => act !== name).map(([act, says]) => ({ title: STATES[name].title, when: quote(says), poster: model.posters?.[act], draw: loop(act) }))];
  const touched = TOUCHED.map(([title, when, name, hand]) => ({ title, when, draw: title === 'Petted' ? (t) => loop(name, hand)(t) + hearts(model, t) : loop(name, hand) }));
  const looks = Object.entries(model.looks ?? {}).flatMap(([state, list]) => Object.entries(list).filter(([, says]) => says.length).map(([wear, says], i) => ({ title: STATES[state].title, when: quote(says), draw: atEdge(model, i % 2 ? 'left' : 'right', { wear, out: 0.6 }) })));
  return [
    ...Object.entries(GROUPS).map(([title, names]) => [title, [...(title === 'Play with him' ? [...touched, ...['eat', 'held'].flatMap(cells)] : []), ...names.flatMap(cells)]]),
    ['At an edge of the screen', [...EDGES.map((side) => ({ title: `Holds the ${side} edge`, when: `Drag him to the ${side} of the screen`, draw: atEdge(model, side) })), ...looks]],
  ];
}
/** The board as board.png in a folder. */
export const still = (model, folder, t = 2.95) => sharp(Buffer.from(board('board', everything(model)).draw(t, true)), { unlimited: true }).png().toFile(join(folder, 'board.png'));
