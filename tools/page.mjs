// Puts the chosen model and the page together: for the app in app/ui/, or as one file for a browser.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { build } from 'esbuild';
import { ROOT, load } from './load.mjs';

/** Everything in one script. Only the chosen model is in it. */
async function script({ code, settings }, file, run) {
  const path = (name) => JSON.stringify(name.replaceAll('\\', '/'));
  const { outputFiles } = await build({ stdin: { contents: `import { make } from ${path(code)};\nimport { ${run} } from ${path(join(ROOT, file))};\n${run}(make(${JSON.stringify(settings)}));`, resolveDir: ROOT }, bundle: true, write: false, format: 'iife', charset: 'utf8', target: ['safari15', 'chrome100'], logLevel: 'warning' });
  return outputFiles[0].text;
}
/** Writes only what changed, so an app that is up to date does not compile again. */
const put = (file, data) => { if (!existsSync(file) || !readFileSync(file).equals(data)) writeFileSync(file, data); };
export async function forApp(name) {
  const it = await load(name, { inline: false }), ui = join(ROOT, 'app/ui'), pictures = join(ui, 'model'), wanted = it.files.map((file) => basename(file)); mkdirSync(pictures, { recursive: true });
  for (const file of readdirSync(pictures)) if (!wanted.includes(file)) rmSync(join(pictures, file));
  for (const file of it.files) put(join(pictures, basename(file)), readFileSync(file));
  put(join(ui, 'index.html'), readFileSync(join(ROOT, 'app/index.html'))); put(join(ui, 'host.js'), Buffer.from(await script(it, 'app/host.mjs', 'host')));
  return it;
}
export async function forBrowser(name) {
  const it = await load(name), out = join(ROOT, 'out', name), file = join(out, 'play.html'); mkdirSync(out, { recursive: true });
  const page = readFileSync(join(ROOT, 'tools/play.html'), 'utf8').replaceAll('TITLE', () => it.title), code = (await script(it, 'play.mjs', 'start')).replaceAll('</script', '<\\/script');
  writeFileSync(file, page.replace('SCRIPT', () => code)); return file;
}
