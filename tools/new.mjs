// npm run new -- <Name> <folder> [state=picture ...]: makes a model from any pile of pictures and chooses it. No picture of yours is changed.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import sharp from 'sharp';
import { STATES, canAct, stateOf } from '../states.mjs';
import { stills } from './board.mjs';
import { MODELS, ROOT, isName, isPicture, load, measure, model, plain } from './load.mjs';

const HELP = `Use: npm run new -- <Name> <folder with pictures> [state=picture ...]
  npm run new -- Miso ~/Downloads/miso
  npm run new -- Miso ~/Downloads/miso idle=IMG_1.png sleep=IMG_4.png walk=w1.png,w2.png,w3.png search=strip.png@6
Several pictures with commas become one animation. @6 says that the picture is a strip of 6 frames.
The states are: ${Object.keys(STATES).join(', ')}.
More than one picture for a state: work=IMG_2.png work.piano=IMG_3.png. He shows one of them at random.`;
/** Pictures are made smaller when they are larger than this. He is about 230 pixels tall on a sharp screen at the largest size. */
const LARGEST = 1024, WIDEST_STRIP = 8192, PIXEL_ART = 128;

const words = (text) => text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).filter(Boolean);
/** The state that a file name speaks of, if any. The file's own name counts before the folders it is in. */
export function guess(path) {
  const parts = path.split(/[\\/]/), find = (tokens) => {
    const joined = `-${tokens.join('-')}-`, whole = Object.keys(STATES).sort((a, b) => b.length - a.length).find((state) => joined.includes(`-${state}-`));
    return whole ?? Object.keys(STATES).find((state) => STATES[state].words?.split(' ').some((word) => tokens.includes(word)));
  };
  return [plain(parts.at(-1)), ...parts.slice(0, -1).reverse()].map((part) => find(words(part))).find(Boolean);
}
/** "Walk (3).png" is frame 3 of "Walk". */
const frame = (path) => { const found = plain(path).match(/^(.*?)[\s_.(-]*(\d+)\)?$/); return found && { series: join(dirname(path), found[1].toLowerCase()), number: +found[2] }; };

function pile(folder, inside = '') {
  return readdirSync(join(folder, inside), { withFileTypes: true }).filter(({ name }) => !name.startsWith('.') && name !== '__MACOSX').flatMap((entry) => { const path = join(inside, entry.name); return entry.isDirectory() ? pile(folder, path) : isPicture(path) ? [path] : []; }).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}
/** Which files show which state: what you say first, then what the names say. */
export function sort(files, said = {}) {
  const chosen = { ...said }, taken = new Set(Object.values(said).flatMap(({ files: list }) => list)), series = new Map();
  for (const file of files) {
    const state = guess(file); if (!state || taken.has(file)) continue;
    const part = frame(file), key = part ? part.series : file; series.set(key, [...(series.get(key) ?? []), { file, number: part?.number ?? 0, state }]);
  }
  // The shortest name is the plainest: "walk" before "walk with hat". The others are acts of the same state, so he shows one of them at random. For a state that you named yourself, nothing is added.
  const act = (state, file) => { const word = words(plain(file)).filter((one) => one !== state).join('-').slice(0, 40).replace(/-$/, '') || 'more'; let name = `${state}.${word}`; for (let i = 2; chosen[name]; i++) name = `${state}.${word}-${i}`; return name; };
  for (const [, list] of [...series].sort(([a], [b]) => a.length - b.length)) { const { state } = list[0], name = !chosen[state] ? state : canAct(state) && !said[state] ? act(state, list[0].file) : null; if (!name) continue; chosen[name] = { files: list.sort((a, b) => a.number - b.number).map(({ file }) => file) }; for (const { file } of list) taken.add(file); }
  const left = files.filter((file) => !taken.has(file));
  if (!chosen.idle && files.length === 1) { chosen.idle = { files }; delete chosen[guess(files[0])]; left.length = 0; }
  return { chosen, left };
}

/** Takes away a plain background: everything that has the color of the corners and touches the border. */
export async function clear(file) {
  const picture = sharp(file).rotate(), { data, info: { width, height } } = await picture.ensureAlpha().raw().toBuffer({ resolveWithObject: true }), size = width * height, NEAR = 30, SOFT = 60;
  let cleared = false; for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return { data, width, height, cleared, plain: true };
  const corner = [0, width - 1, size - width, size - 1].map((i) => [...data.subarray(i * 4, i * 4 + 3)]), far = (i, color) => Math.max(...color.map((v, k) => Math.abs(v - data[i * 4 + k])));
  const base = corner[0]; if (corner.some((color) => Math.max(...color.map((v, k) => Math.abs(v - base[k]))) > NEAR)) return { data, width, height, cleared, plain: false };
  const seen = new Uint8Array(size), queue = []; const reach = (i) => { if (!seen[i] && far(i, base) <= NEAR) { seen[i] = 1; queue.push(i); } };
  for (let x = 0; x < width; x++) { reach(x); reach(size - 1 - x); } for (let y = 0; y < height; y++) { reach(y * width); reach(y * width + width - 1); }
  while (queue.length) { const i = queue.pop(), x = i % width; if (x > 0) reach(i - 1); if (x < width - 1) reach(i + 1); if (i >= width) reach(i - width); if (i < size - width) reach(i + width); }
  const beside = (i) => { const x = i % width; return (x > 0 && seen[i - 1]) || (x < width - 1 && seen[i + 1]) || (i >= width && seen[i - width]) || (i < size - width && seen[i + width]); };
  // The pixels at the rim are a mix of him and the background, so they become partly clear and lose the background color.
  for (let i = 0; i < size; i++) {
    if (seen[i]) { data[i * 4 + 3] = 0; cleared = true; } else if (beside(i)) { const share = Math.max(0.25, Math.min(1, (far(i, base) - NEAR) / SOFT + 0.25)); data[i * 4 + 3] = Math.round(255 * share); for (let k = 0; k < 3; k++) data[i * 4 + k] = Math.max(0, Math.min(255, Math.round((data[i * 4 + k] - base[k] * (1 - share)) / share))); }
  }
  return { data, width, height, cleared, plain: true };
}

/** Writes one state into the folder and returns what model.json has to say about it. */
async function add(state, { files, frames }, target, scale, notes) {
  const [first] = files, type = extname(first).toLowerCase(), about = await sharp(first).metadata();
  const moving = about.pages > 1 || (about.format === 'png' && readFileSync(first).includes('acTL')); // An animated PNG has no pages for sharp.
  if (files.length === 1 && (type === '.svg' || moving)) { const file = `${state}${type}`; copyFileSync(first, join(target, file)); if (moving && !about.hasAlpha) notes.push(`${basename(first)} moves and has a background. I left it as it is.`); return { file }; }
  const cells = await Promise.all(files.map(clear)); if (cells.some((cell) => cell.cleared)) notes.push(`${files.map((file) => basename(file)).join(', ')}: took away the plain background.`); if (cells.some((cell) => !cell.plain)) notes.push(`${basename(first)} has a background with several colors, which stays. Use a picture with a clear background.`);
  const width = Math.max(...cells.map((cell) => cell.width)), height = Math.max(...cells.map((cell) => cell.height)), count = frames ?? files.length, extra = Math.min(1, WIDEST_STRIP / (width * files.length * scale));
  const across = Math.max(1, Math.round(width / (frames ?? 1) * scale * extra)) * (frames ?? 1), down = Math.max(1, Math.round(height * scale * extra)), file = `${state}.png`;
  const layers = await Promise.all(cells.map(async (cell, i) => ({ left: i * across, top: 0, input: await sharp(cell.data, { raw: { width: cell.width, height: cell.height, channels: 4 } }).resize(across, down, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer() })));
  await sharp({ create: { width: across * files.length, height: down, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers).png({ compressionLevel: 9 }).toFile(join(target, file));
  return { file, ...(count > 1 ? { frames: count, fps: 10 } : {}), ...(extra < 1 ? { size: +(1 / extra).toFixed(3) } : {}) };
}

export async function create(title, source, said = [], { models = MODELS, choose = true } = {}) {
  const name = title.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), target = join(models, name), folder = resolve(source.replace(/^~(?=\/)/, process.env.HOME ?? '~')), notes = [];
  if (!name) throw new Error(`"${title}" needs at least one letter from a to z or a digit, for the name of the folder. You can change "title" in model.json afterwards.`);
  if (existsSync(target)) throw new Error(`models/${name} exists already. Delete that folder first, or take another name.`);
  if (!existsSync(folder)) throw new Error(`There is no ${folder}.`);
  const root = statSync(folder).isDirectory() ? folder : dirname(folder), files = root === folder ? pile(root) : [basename(folder)]; if (!files.length) throw new Error(`${folder} has no pictures. These files work: svg, png, webp, gif, apng, jpg, avif.`);
  const spoken = Object.fromEntries(said.map((pair) => {
    const [, state, list, frames] = pair.match(/^([\w.-]+)=(.+?)(?:@(\d+))?$/) ?? []; if (!state) throw new Error(`I do not understand "${pair}".\n${HELP}`);
    if (!isName(state)) throw new Error(`There is no state "${state}". The states are: ${Object.keys(STATES).join(', ')}.`);
    return [state, { frames: frames && +frames, files: list.split(',').map((file) => { const path = isAbsolute(file) ? relative(root, file) : files.find((one) => one === join(file)) ?? files.find((one) => basename(one) === file); if (!path || !existsSync(join(root, path))) throw new Error(`There is no picture "${file}". The pictures are: ${files.join(', ')}.`); return path; }) }];
  }));
  const { chosen, left } = sort(files, spoken); if (!chosen.idle) throw new Error(`I cannot tell which picture shows him doing nothing. Say it: npm run new -- ${title} ${source} idle=${files[0]}\nThe pictures are: ${files.join(', ')}.`);
  mkdirSync(target, { recursive: true });
  try {
    const at = (file) => join(root, file), sides = await Promise.all(Object.values(chosen).filter(({ files: [one] }) => extname(one).toLowerCase() !== '.svg').map(async ({ files: [one], frames = 1 }) => { const { width, height, pageHeight } = await sharp(at(one)).metadata(); return Math.max(width / frames, pageHeight ?? height); })), scale = Math.min(1, LARGEST / Math.max(1, ...sides));
    const made = Object.fromEntries(await Promise.all(Object.entries(chosen).map(async ([state, { files: list, frames }]) => [state, await add(state, { files: list.map(at), frames }, target, scale, notes)])));
    const { width, height } = await measure(join(target, made.idle.file), made.idle.frames), small = extname(made.idle.file) !== '.svg' && Math.max(width, height) <= PIXEL_ART, more = Object.fromEntries(Object.entries(made).filter(([, { frames, size }]) => frames || size));
    writeFileSync(join(target, 'model.json'), `${JSON.stringify({ title, ...(small ? { pixelated: true } : {}), ...(Object.keys(more).length ? { pictures: more } : {}) }, null, 2)}\n`);
  } catch (error) { rmSync(target, { recursive: true }); throw error; }
  if (choose) writeFileSync(join(ROOT, 'pet.json'), `{ "model": "${name}" }\n`);
  return { name, chosen, left, notes };
}

if (process.argv[1] && resolve(process.argv[1]) === join(ROOT, 'tools/new.mjs')) {
  const [title, source, ...said] = process.argv.slice(2);
  try {
    if (!title || !source) throw new Error(HELP);
    const { name, chosen, left, notes } = await create(title, source, said), board = join(ROOT, 'out', name, 'board.png'); await load(name);
    mkdirSync(dirname(board), { recursive: true }); await stills(await model(name), dirname(board));
    console.log(`\n${title} is ready in models/${name}, and pet.json chooses it.\n`);
    for (const [state, { title: what }] of Object.entries(STATES)) { let from = state; while (!chosen[from] && from) from = STATES[from].instead; console.log(`  ${state.padEnd(14)} ${what.padEnd(24)} ${chosen[state] ? chosen[state].files.join(', ') : `(no picture, uses ${from ?? (/left|right/.test(state) ? 'idle, leaning in' : 'idle')})`}`); }
    for (const name of Object.keys(chosen).filter((one) => !(one in STATES))) console.log(`  ${name.padEnd(39)} ${chosen[name].files.join(', ')}  (another way to show "${STATES[stateOf(name)].title}")`);
    if (left.length) console.log(`\nNot used: ${left.join(', ')}\nTo use one, delete models/${name} and add for example  search=${left[0]}`);
    for (const note of notes) console.log(`Note: ${note}`);
    console.log(`\nLook at him: ${board}\nTry him in a browser: npm run page\nStart him on your desktop: npm start`);
  } catch (error) { console.error(`\n${error.message}\n`); process.exit(1); }
}
