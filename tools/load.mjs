// Reads a model from its folder in models/, checks it, and measures its pictures. Every mistake stops with a message that says what is possible.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { STATES, canAct, stateOf } from '../states.mjs';

export const ROOT = fileURLToPath(new URL('../', import.meta.url)), MODELS = join(ROOT, 'models'), TYPES = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.apng': 'image/apng', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.avif': 'image/avif' };
export const isPicture = (file) => extname(file).toLowerCase() in TYPES, plain = (file) => basename(file, extname(file));
const KEYS = ['title', 'author', 'id', 'size', 'head', 'walks', 'moves', 'pixelated', 'pictures', 'says', 'from', 'parts', 'code'], PICTURE_KEYS = ['file', 'frames', 'fps', 'size', 'moves'], json = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch (error) { throw new Error(`${file} is not valid JSON: ${error.message}`); } };
const known = (keys, given, where) => { for (const key of Object.keys(given)) if (!keys.includes(key)) throw new Error(`${where}: there is no setting "${key}". The settings are: ${keys.join(', ')}.`); };

/** Is this a state, or an act such as "work.piano"? */
export const isName = (name) => name in STATES || (/^[a-z-]+\.[\w-]+$/.test(name) && canAct(stateOf(name)));
/** Checks what he says for a state or an act: { "work.piano": ["This one is in C sharp."] }. */
const spoken = (says = {}, acts, where) => { for (const [name, lines] of Object.entries(says)) if (!canAct(name) && !acts.includes(name) || !Array.isArray(lines) || lines.some((line) => typeof line !== 'string')) throw new Error(`${where}: "says" needs a state or an act with a list of lines, for example { "done": ["We did it!"] }. "${name}" is not that. The states are: ${Object.keys(STATES).filter(canAct).join(', ')}. ${acts.length ? `The acts are: ${acts.join(', ')}` : 'He has no acts'}.`); return says; };
const onlyActs = (names) => names.filter((name) => !(name in STATES));

export const names = () => readdirSync(MODELS, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
/** The model in pet.json, or the one after --model=. */
export const chosen = (args = []) => args.find((arg) => arg.startsWith('--model='))?.slice(8) || json(join(ROOT, 'pet.json')).model;

/** The size of a picture, and the box around everything in it that is not clear, in all its frames. */
export async function measure(file, strip = 1) {
  const { data, info } = await sharp(file, { animated: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), width = info.width / strip, height = info.pageHeight ?? info.height;
  if (!Number.isInteger(width)) throw new Error(`${file} is ${info.width} pixels wide, which does not divide into ${strip} frames.`);
  let left = width, top = height, right = 0, bottom = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * info.channels + 3] > 24) { const u = x % width, v = y % height; if (u < left) left = u; if (u >= right) right = u + 1; if (v < top) top = v; if (v >= bottom) bottom = v + 1; }
  if (right <= left) throw new Error(`${file} is empty: every pixel is clear.`);
  return { width, height, box: [left, top, right, bottom] };
}

/** Returns { name, title, id, icon, code, settings, files }. `settings` go to the model's `make`. With `inline` the pictures are part of the settings, otherwise `files` has to be copied to the folder model/ of the page. */
export async function load(name, { inline = true } = {}) {
  const folder = join(MODELS, name ?? ''), about = join(folder, 'model.json');
  if (!name || !existsSync(folder)) throw new Error(`There is no folder models/${name}. The models are: ${names().join(', ')}.`);
  const own = existsSync(about) ? json(about) : {}; known(KEYS, own, `models/${name}/model.json`);
  const base = own.from ? json(join(MODELS, own.from, 'model.json')) : {}, title = (own.title ?? name[0].toUpperCase() + name.slice(1)).replace(/[\\/:*?"<>|]/g, '');
  const icon = [folder, own.from && join(MODELS, own.from)].filter(Boolean).flatMap((at) => [join(at, 'icon.png'), join(at, 'icon.svg')]).find(existsSync), id = own.id ?? `io.github.desk-pet.${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, shared = { name, title, id, icon, files: [] };
  const code = own.code ? join(folder, own.code) : base.code ? join(MODELS, own.from, base.code) : null;
  if (code) {
    // A wrong part or act stops here, and not later in the app.
    const parts = { ...base.parts, ...own.parts }, { acts = {} } = (await import(pathToFileURL(code))).make({ title, parts });
    return { ...shared, code, settings: { title, parts, says: { ...base.says, ...spoken(own.says, onlyActs(Object.values(acts).flatMap(Object.keys)), `models/${name}/model.json`) } } };
  }

  const images = readdirSync(folder).filter((file) => isPicture(file) && plain(file) !== 'icon'), pictures = Object.fromEntries(images.filter((file) => isName(plain(file))).map((file) => [plain(file), { file }]));
  for (const [alias, value] of Object.entries(own.pictures ?? {})) {
    if (!isName(alias)) throw new Error(`models/${name}/model.json: there is no state "${alias}". The states are: ${Object.keys(STATES).join(', ')}. An act has a dot and a word more, for example "work.piano".`);
    const more = typeof value === 'string' ? { file: value } : value; known(PICTURE_KEYS, more, `models/${name}/model.json, picture "${alias}"`);
    pictures[alias] = { ...pictures[alias], ...more };
    if (!pictures[alias].file || !existsSync(join(folder, pictures[alias].file))) throw new Error(`models/${name}/model.json: the picture "${alias}" needs a file. ${pictures[alias].file ? `There is no ${pictures[alias].file}` : 'It has none'}. The folder has: ${images.join(', ')}.`);
  }
  if (!pictures.idle) throw new Error(`models/${name} needs a picture for "idle", for example idle.png. ${images.length ? `The folder has: ${images.join(', ')}.` : 'The folder has no pictures.'}`);
  const used = new Set(Object.values(pictures).map(({ file }) => file)), unused = images.filter((file) => !used.has(file)), sizes = {};
  await Promise.all(Object.entries(pictures).map(async ([alias, { file, frames = 1 }]) => { sizes[alias] = await measure(join(folder, file), frames); }));
  const ready = Object.fromEntries(Object.entries(pictures).map(([alias, { file, ...more }]) => [alias, { ...more, ...sizes[alias], href: inline ? `data:${TYPES[extname(file).toLowerCase()]};base64,${readFileSync(join(folder, file)).toString('base64')}` : `model/${encodeURIComponent(file)}` }]));
  const { size, head, walks, moves, pixelated } = own, says = spoken(own.says, onlyActs(Object.keys(pictures)), `models/${name}/model.json`);
  return { ...shared, icon: icon ?? null, idle: { path: join(folder, pictures.idle.file), ...sizes.idle }, unused, code: join(ROOT, 'pictures.mjs'), files: [...used].map((file) => join(folder, file)), settings: { title, says, size, head, walks, moves, pixelated, pictures: ready } };
}
/** The finished model, for the tests and the pictures. */
export async function model(name) { const { code, settings } = await load(name), { make } = await import(pathToFileURL(code)); return make(settings); }
