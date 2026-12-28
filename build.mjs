import { writeFileSync } from 'node:fs';
import { dogs, poses, svg } from './dog.mjs';
const out = new URL('./out/', import.meta.url), words = { idle: 'Nothing to do', wave: 'Has a question', focus: 'Working', cheer: 'Finished', hungry: 'Low on cookies', nap: 'Out of cookies', debug: 'Hit an error' };
const rows = Object.entries(dogs).map(([name, d]) => {
  for (const p of poses) writeFileSync(new URL(`${name}-${p}.svg`, out), svg(name, p));
  return `<h2>${d.title} <small>${d.note}</small></h2>${poses.map((p) => `<figure>${svg(name, p)}<figcaption>${words[p]}</figcaption></figure>`).join('')}`;
});
writeFileSync(new URL('preview.html', out), `<!doctype html><meta charset=utf-8><title>Desk dog</title><style>body{margin:0;padding:10px 14px;background:#fffaf3;color:#17120f;font:14px ui-rounded,system-ui;display:grid;grid-template-columns:repeat(7,1fr);gap:2px 6px;text-align:center}h2{grid-column:1/-1;margin:8px 0 0;font-size:19px;text-align:left}small{font-weight:400;font-size:15px}figure{margin:0}svg{width:100%}figcaption{margin-top:-4px}</style>${rows.join('')}`);
