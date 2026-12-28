// npm run page: one file to play with the chosen model in a browser, without the app. It also draws the board.
import { join } from 'node:path';
import { still } from './board.mjs';
import { ROOT, chosen, model } from './load.mjs';
import { forBrowser } from './page.mjs';

try {
  const name = chosen(process.argv), page = await forBrowser(name); await still(await model(name), join(ROOT, 'out', name, 'board.png'));
  console.log(`Open ${page}\nThe board with every state: ${join(ROOT, 'out', name, 'board.png')}`);
} catch (error) { console.error(`\n${error.message}\n`); process.exit(1); }
