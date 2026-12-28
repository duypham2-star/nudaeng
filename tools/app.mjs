// npm start, npm run dev and npm run build: gives the app the name and the icon of the chosen model, then calls Tauri. `--model=<name>` takes another model for once. Everything else goes to Tauri.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import tauri from '@tauri-apps/cli';
import sharp from 'sharp';
import { ROOT, chosen } from './load.mjs';
import { forApp } from './page.mjs';

const [command, ...args] = process.argv.slice(2), SIDE = 512, MAC = process.platform === 'darwin', WINDOWS = process.platform === 'win32';

/** Without an icon of its own the model gets one from its idle picture: a square around the head. */
async function icon({ icon: own, idle, title }, folder) {
  if (own || !idle) { if (!own) throw new Error(`${title} is drawn by code, so its folder needs an icon.png of ${SIDE} x ${SIDE} pixels.`); return own; }
  const [left, top, right, bottom] = idle.box, side = Math.min(Math.max(right - left, Math.round((bottom - top) * 0.6)), bottom - top), file = join(folder, 'icon.png');
  const cut = { left, top, width: right - left, height: side }, clear = { r: 0, g: 0, b: 0, alpha: 0 };
  await sharp(await sharp(idle.path).extract(cut).png().toBuffer()).resize(SIDE, SIDE, { fit: 'contain', background: clear, kernel: 'lanczos3' }).png().toFile(file);
  return file;
}

const runs = (name) => (WINDOWS ? spawnSync('tasklist', ['/fi', `imagename eq ${name}.exe`, '/nh'], { encoding: 'utf8' }).stdout.toLowerCase().includes(`${name}.exe`) : spawnSync('pgrep', ['-x', name]).status === 0);
const until = async (done, seconds = 10) => { for (let i = 0; i < seconds * 5 && !done(); i++) await sleep(200); return done(); };
/** Opens the finished app. It keeps running after this command ends. A copy that runs already is closed first, because it may have older pictures. macOS refuses to open an app while its old copy is still closing. */
async function open(name, title) {
  const release = join(ROOT, 'app/target/release'), app = MAC ? join(release, 'bundle/macos', `${title}.app`) : join(release, WINDOWS ? `${name}.exe` : name);
  if (runs(name)) { spawnSync(WINDOWS ? 'taskkill' : 'pkill', WINDOWS ? ['/im', `${name}.exe`, '/f'] : ['-x', name]); await until(() => !runs(name)); await sleep(500); }
  if (MAC) spawnSync('open', [app]); else spawn(app, [], { detached: true, stdio: 'ignore' }).unref();
  if (!await until(() => runs(name))) throw new Error(`${title} is built but did not start. Open it yourself: ${app}`);
  console.log(`\n${title} is running. Right-click him to quit.`);
}

try {
  const name = chosen(args), it = await forApp(name), folder = join(ROOT, 'app/gen', it.id), icons = join(folder, 'icons'), config = join(folder, 'tauri.json'); mkdirSync(folder, { recursive: true });
  const source = await icon(it, folder), made = join(icons, 'icon.ico');
  if (!existsSync(made) || statSync(made).mtimeMs < statSync(source).mtimeMs) await tauri.run(['icon', source, '--output', icons], 'tauri');
  const settings = JSON.stringify({ productName: it.title, mainBinaryName: name, identifier: it.id, bundle: { icon: ['128x128.png', '32x32.png', '128x128@2x.png', 'icon.icns', 'icon.ico'].map((file) => join(icons, file)) } }); if (!existsSync(config) || readFileSync(config, 'utf8') !== settings) writeFileSync(config, settings);
  console.log(`Model: ${it.title} (models/${name})`);
  const rest = ['--config', config, ...args.filter((arg) => !arg.startsWith('--model='))];
  if (command !== 'start') await tauri.run([command, ...rest], 'tauri');
  else { await tauri.run(['build', ...(MAC ? ['--bundles', 'app'] : ['--no-bundle']), ...rest], 'tauri'); await open(name, it.title); }
} catch (error) { console.error(`\n${error.message ?? error}\n`); process.exit(1); }
