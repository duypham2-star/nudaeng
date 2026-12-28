// node build-nudaeng.mjs: draws every state as a looping GIF with a clear background in out/nudaeng/, all of them on one board, board.gif and board.png, and the page to play with him, play.html.
// Add --page to write only the page.
import { execFile } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { GROUPS, VIEW, edges, inside, states, svg } from './nudaeng.mjs';

const run = promisify(execFile), FPS = 25, AT_ONCE = 8, MARGIN = 6;
const out = fileURLToPath(new URL('out/nudaeng/', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'nudaeng-')), names = Object.keys(states);
const [left, top, SIZE] = VIEW.split(' ').map(Number), EDGE = { edge: true };
mkdirSync(out, { recursive: true });

const each = async (list, work) => { const queue = [...list]; await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (queue.length) await work(queue.shift()); })); };
const input = (name, fps = FPS) => ['-framerate', fps, '-i', join(tmp, `${name}-%03d.png`)];
async function render(jobs) {
  const frames = jobs.flatMap((job) => Array.from({ length: Math.round(job.seconds * (job.fps ?? FPS)) }, (_, i) => ({ job, i })));
  await each(frames, async ({ job, i }) => {
    const file = join(tmp, `${job.name}-${String(i).padStart(3, '0')}`);
    writeFileSync(`${file}.svg`, job.draw(i / (job.fps ?? FPS)));
    await run('rsvg-convert', ['-w', job.width, `${file}.svg`, '-o', `${file}.png`]);
  });
}
/** The smallest box that holds every frame. There is no margin on the side that touches the edge of the screen. */
async function bounds(name, flush) {
  const { stderr } = await run('ffmpeg', ['-hide_banner', ...input(name), '-vf', 'alphaextract,bbox=min_val=128', '-f', 'null', '-'], { maxBuffer: 1e8 });
  const found = [...stderr.matchAll(/x1:(\d+) x2:(\d+) y1:(\d+) y2:(\d+)/g)].map((m) => m.slice(1).map(Number)), side = (i, pick) => pick(...found.map((f) => f[i])), room = (at) => (flush === at ? 0 : MARGIN);
  const x = Math.max(0, side(0, Math.min) - room('left')), y = Math.max(0, side(2, Math.min) - room('top'));
  return { x, y, w: Math.min(SIZE, side(1, Math.max) + room('right') + 1) - x, h: Math.min(SIZE, side(3, Math.max) + room('bottom') + 1) - y };
}
/** A GIF pixel is either solid or clear, so half-clear pixels are decided first. */
const gif = (name, crop, fps) => run('ffmpeg', ['-v', 'error', '-y', ...input(name, fps), '-filter_complex', `${crop ? `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y},` : ''}format=rgba,lutrgb=a='if(gte(val,128),255,0)',split[a][b];[a]palettegen=max_colors=${crop ? 96 : 160}:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128`, '-loop', 0, join(out, `${name}.gif`)]);

/** Every state with its name and when it plays. Every loop length divides 4.8 seconds, so the board loops too. */
function board() {
  const CELL = 410, ART = 392, ROW = 494, HEAD = 92, PAD = 40, PER = 5, W = CELL * PER + PAD * 2, INK = '#120d08', SCREEN = { left: [0, -44, 520, 588], right: [-12, -44, 520, 588], top: [-46, 36, 540, 508], bottom: [-46, -44, 540, 575] };
  const text = (x, y, size, words, weight = 500, color = INK, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="Avenir Next, Helvetica" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" fill="${color}">${words}</text>`;
  const groups = Object.entries(GROUPS).map(([title, list]) => [title, list.map((name) => ({ title: states[name].title, when: states[name].when, draw: (t) => inside(name, t % states[name].seconds) }))]);
  groups.at(-1)[1].push(...Object.keys(edges).map((side) => ({ title: `Holds the ${side} edge`, when: `Drag him to the ${side} of the screen`, draw: (t) => { const [x, y, w, h] = SCREEN[side]; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#fff"/>${inside(side, t, { wall: false })}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${INK}" stroke-width="7"/>`; } })));
  let y = 26; const parts = [], live = [];
  for (const [title, cells] of groups) {
    parts.push(text(PAD + 22, y + 62, 46, title, 700, INK, 'start')); y += HEAD;
    cells.forEach((cell, i) => { const x = PAD + CELL * (i % PER), top = y + ROW * Math.floor(i / PER); live.push([cell, x + (CELL - ART) / 2, top]); parts.push(text(x + CELL / 2, top + ART + 34, 29, cell.title, 700), text(x + CELL / 2, top + ART + 64, 21, cell.when, 500, '#3f5a4e')); });
    y += ROW * Math.ceil(cells.length / PER);
  }
  const draw = (t) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${y + 10}"><rect width="${W}" height="${y + 10}" fill="#dcebe4"/>${parts.join('')}${live.map(([cell, x, top]) => `<svg x="${x}" y="${top}" width="${ART}" height="${ART}" viewBox="${VIEW}">${cell.draw(t)}</svg>`).join('')}</svg>`;
  return { name: 'board', seconds: 4.8, width: 1280, fps: 12.5, draw };
}

try {
  if (!process.argv.includes('--page')) {
    await render(names.map((name) => ({ name, seconds: states[name].seconds, width: SIZE, draw: (t) => svg(name, t, EDGE) })));
    const boxes = await Promise.all(names.map((name) => bounds(name))), all = board();
    await render([all]);
    await each([...names.keys()], (i) => gif(names[i], boxes[i])); await gif(all.name, null, all.fps);
    writeFileSync(join(tmp, 'still.svg'), all.draw(2.95)); await run('rsvg-convert', ['-w', 2130, join(tmp, 'still.svg'), '-o', join(out, 'board.png')]);
    await render([{ name: 'debug-wood-bat', seconds: states.debug.seconds, width: SIZE, draw: (t) => svg('debug', t, { ...EDGE, parts: { bat: 'wood' } }) }]); await gif('debug-wood-bat', boxes[names.indexOf('debug')]);
    await render(Object.keys(edges).map((side) => ({ name: `edge-${side}`, seconds: 4.8, width: SIZE, draw: (t) => svg(side, t, { ...EDGE, wall: false }) })));
    await each(Object.keys(edges), async (side) => { const b = await bounds(`edge-${side}`, side); await gif(`edge-${side}`, b); console.log(`edge-${side}.gif ${b.w}x${b.h}`); });
    names.forEach((name, i) => console.log(`${name}.gif ${boxes[i].w}x${boxes[i].h}`));
  }
} finally { rmSync(tmp, { recursive: true }); }
for (const name of names) writeFileSync(join(out, `${name}.svg`), svg(name));

/** All files in one script, because a browser refuses to load modules from disk. */
const source = (file) => readFileSync(new URL(file, import.meta.url), 'utf8').replace(/^import .*\n/gm, '').replace(/^export /gm, '');
const script = `${['draw.mjs', 'parts.mjs', 'models.mjs', 'nudaeng.mjs'].map(source).join('\n')}\n{\n${source('nudaeng-play.mjs')}\n}`;
/** The app loads the same files as they are. */
mkdirSync(new URL('app/ui/', import.meta.url), { recursive: true });
for (const file of ['app/index.html', 'app/host.mjs', 'claude.mjs', 'draw.mjs', 'parts.mjs', 'models.mjs', 'nudaeng.mjs', 'nudaeng-play.mjs']) copyFileSync(new URL(file, import.meta.url), new URL(`app/ui/${file.split('/').at(-1)}`, import.meta.url));
writeFileSync(join(out, 'play.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Nudaeng</title>
<style>
body{margin:0;height:100dvh;display:flex;flex-direction:column;background:#dcebe4;color:#120d08;font:500 16px/1.4 ui-rounded,"SF Pro Rounded",system-ui,sans-serif}
#stage{flex:1;min-height:0;width:100%;touch-action:none;user-select:none;-webkit-user-select:none}
#hint{margin:0;padding:20px 20px 0;text-align:center}
#states{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:14px 16px 18px;background:#c6dccf}
button{font:inherit;color:inherit;background:#fff;border:2.5px solid #120d08;border-radius:999px;padding:6px 14px;cursor:pointer}
button:hover{background:#f7ecd6}button[aria-pressed=true]{background:#e4c896}button:focus-visible{outline:3px solid #2f6d57;outline-offset:2px}
</style>
<p id="hint" aria-live="polite"></p><svg id="stage" role="img" aria-label="Nudaeng the dog"></svg><div id="states"></div>
<script type="module">
${script}
</script></html>`);
