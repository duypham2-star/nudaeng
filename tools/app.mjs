// npm start and npm run build: gives the app the name and the icon of the chosen model, then calls Tauri. `--model=<name>` takes another model for once. Everything else goes to Tauri.
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import tauri from '@tauri-apps/cli';
import sharp from 'sharp';
import { ROOT, chosen } from './load.mjs';
import { forApp } from './page.mjs';

const [command, ...args] = process.argv.slice(2), SIDE = 512;

/** Without an icon of its own the model gets one from its idle picture: a square around the head. */
async function icon({ icon: own, idle, title }, folder) {
  if (own || !idle) { if (!own) throw new Error(`${title} is drawn by code, so its folder needs an icon.png of ${SIDE} x ${SIDE} pixels.`); return own; }
  const [left, top, right, bottom] = idle.box, side = Math.min(Math.max(right - left, Math.round((bottom - top) * 0.6)), bottom - top), file = join(folder, 'icon.png');
  const cut = { left, top, width: right - left, height: side }, clear = { r: 0, g: 0, b: 0, alpha: 0 };
  await sharp(await sharp(idle.path).extract(cut).png().toBuffer()).resize(SIDE, SIDE, { fit: 'contain', background: clear, kernel: 'lanczos3' }).png().toFile(file);
  return file;
}

try {
  const name = chosen(args), it = await forApp(name), folder = join(ROOT, 'app/gen', it.id), icons = join(folder, 'icons'), config = join(folder, 'tauri.json'); mkdirSync(folder, { recursive: true });
  const source = await icon(it, folder), made = join(icons, 'icon.ico');
  if (!existsSync(made) || statSync(made).mtimeMs < statSync(source).mtimeMs) await tauri.run(['icon', source, '--output', icons], 'tauri');
  writeFileSync(config, JSON.stringify({ productName: it.title, mainBinaryName: name, identifier: it.id, bundle: { icon: ['128x128.png', '32x32.png', '128x128@2x.png', 'icon.icns', 'icon.ico'].map((file) => join(icons, file)) } }));
  console.log(`Model: ${it.title} (models/${name})`);
  await tauri.run([command, '--config', config, ...args.filter((arg) => !arg.startsWith('--model='))], 'tauri');
} catch (error) { console.error(`\n${error.message ?? error}\n`); process.exit(1); }
