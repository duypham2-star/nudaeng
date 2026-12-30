// npm run pictures: draws every state and act of the chosen model as a looping GIF with a clear background, and the moving boards for the README, one for each group, as WebP. The results go to out/<model>/. With --boards it draws only the boards.
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { EDGES, GROUPS } from '../states.mjs';
import { VIEW, board, everything, still, svg } from './board.mjs';
import { ROOT, chosen, model } from './load.mjs';

const run = promisify(execFile), FPS = 25, AT_ONCE = 8, MARGIN = 6;
const name = chosen(process.argv), it = await model(name), out = join(ROOT, 'out', name), tmp = mkdtempSync(join(tmpdir(), 'desk-pet-')), ALL = !process.argv.includes('--boards'), names = !ALL ? [] : Object.values(GROUPS).flat().flatMap((state) => [state, ...Object.keys(it.acts?.[state] ?? {}).filter((name) => name !== state)]);
const [left, top, SIZE] = VIEW.split(' ').map(Number), EDGE = { edge: true };
mkdirSync(out, { recursive: true });

const each = async (list, work) => { const queue = [...list]; await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (queue.length) await work(queue.shift()); })); };
const input = (name) => ['-framerate', FPS, '-i', join(tmp, `${name}-%03d.png`)];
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
/** All pictures of a board in one file. As a GIF it would be more than twice as large. */
async function webp({ name, seconds, fps }) {
  const count = Math.round(seconds * fps), pictures = await Promise.all(Array.from({ length: count }, (_, i) => sharp(join(tmp, `${name}-${String(i).padStart(3, '0')}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true }))), { width, height } = pictures[0].info;
  await sharp(Buffer.concat(pictures.map(({ data }) => data)), { raw: { width, height: height * count, channels: 3, pageHeight: height }, limitInputPixels: false }).webp({ quality: 50, loop: 0, delay: Array(count).fill(1000 / fps) }).toFile(join(out, `${name}.webp`));
}
/** A GIF pixel is either solid or clear, so half-clear pixels are decided first. */
const gif = (name, crop) => run('ffmpeg', ['-v', 'error', '-y', ...input(name), '-filter_complex', `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y},format=rgba,lutrgb=a='if(gte(val,128),255,0)',split[a][b];[a]palettegen=max_colors=96:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128`, '-loop', 0, join(out, `${name}.gif`)]);

try {
  await render(names.map((state) => ({ name: state, seconds: it.seconds(state), width: SIZE, draw: (t) => svg(it, state, t, EDGE) })));
  const boxes = await Promise.all(names.map((state) => bounds(state))), boards = everything(it).map(([title, cells]) => board(`board-${title.toLowerCase().replaceAll(' ', '-')}`, [[title, cells]]));
  await render([...boards, ...(ALL ? EDGES : []).map((side) => ({ name: `edge-${side}`, seconds: 4.8, width: SIZE, draw: (t) => svg(it, `edge-${side}`, t, { ...EDGE, wall: false }) }))]);
  await each([...names.keys()], (i) => gif(names[i], boxes[i])); for (const one of boards) await webp(one); await still(it, out);
  await each(ALL ? EDGES : [], async (side) => gif(`edge-${side}`, await bounds(`edge-${side}`, side)));
  console.log(`Done: ${ALL ? `${names.length + EDGES.length} GIFs and ` : ''}the boards in ${out}`);
} finally { rmSync(tmp, { recursive: true }); }
