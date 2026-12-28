// One picture with everything a model can do, to look at before you start it.
import sharp from 'sharp';
import { EDGES, GROUPS, STATES } from '../states.mjs';

/** Square, with room above for the highest jump. */
export const VIEW = '-58 -78 624 624';
/** One moment as SVG. */
export const moment = (model, name, t = 0, hand = {}) => { const { move, picture } = model.draw(name, t, hand); return move ? `<g transform="${move}">${picture}</g>` : picture; };
export const svg = (model, name, t = 0, hand = {}, view = VIEW) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${moment(model, name, t, hand)}</svg>`;

/** The part of the drawing that lies on the screen while he holds this edge. */
const room = (model, side) => { const { line } = model.edges[side]; return { left: [line, -44, 520, 588], right: [line - 520, -44, 520, 588], top: [-46, line, 540, 508], bottom: [-46, line - 575, 540, 575] }[side]; };
/** Every state with its name and when it plays. Every loop length divides 4.8 seconds, so the board loops too. */
export function board(model) {
  const CELL = 410, ART = 392, ROW = 494, HEAD = 92, PAD = 40, PER = 5, W = CELL * PER + PAD * 2, INK = '#120d08', SCREEN = { left: [0, -44, 520, 588], right: [-12, -44, 520, 588], top: [-46, 36, 540, 508], bottom: [-46, -44, 540, 575] };
  const text = (x, y, size, words, weight = 500, color = INK, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="Avenir Next, Helvetica" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" fill="${color}">${words}</text>`;
  const groups = Object.entries(GROUPS).map(([title, list]) => [title, list.map((name) => ({ title: STATES[name].title, when: STATES[name].when, draw: (t) => moment(model, name, t % model.seconds(name)) }))]);
  groups.at(-1)[1].push(...EDGES.map((side) => {
    const [x, y, w, h] = SCREEN[side], [left, top, across, down] = room(model, side), frame = (fill, line) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}" stroke="${line}" stroke-width="7"/>`;
    return { title: `Holds the ${side} edge`, when: `Drag him to the ${side} of the screen`, draw: (t) => `${frame('#fff', 'none')}<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${left} ${top} ${across} ${down}">${moment(model, `edge-${side}`, t, { wall: false })}</svg>${frame('none', INK)}` };
  }));
  let y = 26; const parts = [], live = [];
  for (const [title, cells] of groups) {
    parts.push(text(PAD + 22, y + 62, 46, title, 700, INK, 'start')); y += HEAD;
    cells.forEach((cell, i) => { const x = PAD + CELL * (i % PER), top = y + ROW * Math.floor(i / PER); live.push([cell, x + (CELL - ART) / 2, top]); parts.push(text(x + CELL / 2, top + ART + 34, 29, cell.title, 700), text(x + CELL / 2, top + ART + 64, 21, cell.when, 500, '#3f5a4e')); });
    y += ROW * Math.ceil(cells.length / PER);
  }
  const draw = (t) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${y + 10}"><rect width="${W}" height="${y + 10}" fill="#dcebe4"/>${parts.join('')}${live.map(([cell, x, top]) => `<svg x="${x}" y="${top}" width="${ART}" height="${ART}" viewBox="${VIEW}" overflow="visible">${cell.draw(t)}</svg>`).join('')}</svg>`;
  return { name: 'board', seconds: 4.8, width: 1280, fps: 12.5, draw };
}
/** The board as a PNG file. */
export const still = (model, file, t = 2.95) => sharp(Buffer.from(board(model).draw(t)), { unlimited: true }).png().toFile(file);
