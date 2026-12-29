// One picture with everything a model can do, to look at before you start it.
import { join } from 'node:path';
import sharp from 'sharp';
import { EDGES, GROUPS, STATES } from '../states.mjs';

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
const lines = (words) => { if (words.length < 37) return [words]; const at = words.lastIndexOf(' ', Math.ceil(words.length / 2) + 4); return [words.slice(0, at), words.slice(at + 1)]; };
/** Cells of { title, when, draw } in groups. Every loop length divides 4.8 seconds, so the board loops too. */
function board(name, groups) {
  const CELL = 410, ART = 392, ROW = 494, HEAD = 92, PAD = 40, PER = 5, W = CELL * PER + PAD * 2;
  const safe = (words) => words.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const text = (x, y, size, words, weight = 500, color = INK, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="Avenir Next, Helvetica" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" fill="${color}">${safe(words)}</text>`;
  let y = 26; const parts = [], live = [];
  for (const [title, cells] of groups) {
    parts.push(text(PAD + 22, y + 62, 46, title, 700, INK, 'start')); y += HEAD;
    cells.forEach((cell, i) => { const x = PAD + CELL * (i % PER), top = y + ROW * Math.floor(i / PER); live.push([cell, x + (CELL - ART) / 2, top]); parts.push(text(x + CELL / 2, top + ART + 34, 29, cell.title, 700), ...lines(cell.when).map((words, k) => text(x + CELL / 2, top + ART + 62 + 24 * k, 21, words, 500, '#3f5a4e'))); });
    y += ROW * Math.ceil(cells.length / PER);
  }
  const draw = (t, still) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${y + 10}"><rect width="${W}" height="${y + 10}" fill="#dcebe4"/>${parts.join('')}${live.map(([cell, x, top]) => `<svg x="${x}" y="${top}" width="${ART}" height="${ART}" viewBox="${VIEW}" overflow="visible">${cell.draw(still ? cell.poster ?? t : t)}</svg>`).join('')}</svg>`;
  return { name, seconds: 4.8, width: 1280, fps: 12.5, draw };
}
const loop = (model, name) => (t) => moment(model, name, t % model.seconds(name));
/** Every state with its name and when it plays. */
export function states(model) {
  const groups = Object.entries(GROUPS).map(([title, list]) => [title, list.map((name) => ({ title: STATES[name].title, when: STATES[name].when, draw: loop(model, name) }))]);
  groups.at(-1)[1].push(...EDGES.map((side) => ({ title: `Holds the ${side} edge`, when: `Drag him to the ${side} of the screen`, draw: atEdge(model, side) }))); return board('board', groups);
}
/** Every act that is not the plain picture of its state, with a line he says. Null for a model that has none. */
export function acts(model) {
  const quote = ([line]) => (line ? `"${line}"` : ''), all = { ...GROUPS, 'Play with him': [...GROUPS['Play with him'], 'eat', 'held'] };
  const groups = Object.entries(all).map(([title, list]) => [title, list.flatMap((state) => Object.entries(model.acts?.[state] ?? {}).filter(([name]) => name !== state).map(([name, says]) => ({ title: STATES[state].title, when: quote(says), poster: model.posters?.[name], draw: state === 'held' ? (t) => `<g transform="translate(36 -20) scale(.82)">${loop(model, name)(t)}</g>` : loop(model, name) })))]);
  const looks = Object.entries(model.looks ?? {}).flatMap(([state, list]) => Object.entries(list).filter(([, says]) => says.length).map(([wear, says], i) => ({ title: STATES[state].title, when: quote(says), draw: atEdge(model, i % 2 ? 'left' : 'right', { wear, out: 0.6 }) })));
  const full = [...groups, ['At an edge of the screen', looks]].filter(([, cells]) => cells.length); return full.length ? board('acts', full) : null;
}
/** The boards as PNG files in a folder: board.png, and acts.png when he has any. */
export const stills = (model, folder, t = 2.95) => Promise.all([states(model), acts(model)].filter(Boolean).map(({ name, draw }) => sharp(Buffer.from(draw(t, true)), { unlimited: true }).png().toFile(join(folder, `${name}.png`))));
