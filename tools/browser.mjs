// npm run page: one file to play with the chosen model in a browser, without the app. It also draws the boards.
import { join } from 'node:path';
import { stills } from './board.mjs';
import { ROOT, chosen, model } from './load.mjs';
import { forBrowser } from './page.mjs';

try {
  const name = chosen(process.argv), page = await forBrowser(name); await stills(await model(name), join(ROOT, 'out', name));
  console.log(`Open ${page}\nThe boards with every state and act: ${join(ROOT, 'out', name)}`);
} catch (error) { console.error(`\n${error.message}\n`); process.exit(1); }
