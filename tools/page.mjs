// Puts the chosen model and the page together: for the app in app/ui/, or as one file for a browser.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { build } from 'esbuild';
import { ROOT, load } from './load.mjs';

/** Everything in one script. Only the chosen model is in it. */
async function script({ code, settings }, file, run) {
  const path = (name) => JSON.stringify(name.replaceAll('\\', '/'));
  const { outputFiles } = await build({ stdin: { contents: `import { make } from ${path(code)};\nimport { ${run} } from ${path(join(ROOT, file))};\n${run}(make(${JSON.stringify(settings)}));`, resolveDir: ROOT }, bundle: true, write: false, format: 'iife', charset: 'utf8', target: ['safari15', 'chrome100'], logLevel: 'warning' });
  return outputFiles[0].text;
}
export async function forApp(name) {
  const it = await load(name, { inline: false }), ui = join(ROOT, 'app/ui');
  rmSync(ui, { recursive: true, force: true }); mkdirSync(join(ui, 'model'), { recursive: true });
  for (const file of it.files) copyFileSync(file, join(ui, 'model', basename(file)));
  copyFileSync(join(ROOT, 'app/index.html'), join(ui, 'index.html')); writeFileSync(join(ui, 'host.js'), await script(it, 'app/host.mjs', 'host'));
  return it;
}
export async function forBrowser(name) {
  const it = await load(name), out = join(ROOT, 'out', name), file = join(out, 'play.html'); mkdirSync(out, { recursive: true });
  const page = readFileSync(join(ROOT, 'tools/play.html'), 'utf8').replaceAll('TITLE', () => it.title), code = (await script(it, 'play.mjs', 'start')).replaceAll('</script', '<\\/script');
  writeFileSync(file, page.replace('SCRIPT', () => code)); return file;
}
