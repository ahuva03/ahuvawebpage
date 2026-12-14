// Lists each project's case-study media → projects/media.json ({ "<folder>": [name_1, name_2 … in number order] }).
// GitHub Pages can't list folders, so the page reads this file. Run: node tools/media.mjs (the GitHub Action runs it on push).
import { readdirSync, statSync, writeFileSync } from 'node:fs';

const root = 'projects', ok = /\.(png|jpe?g|gif|webp|avif|mp4|webm)$/i, out = {};
for (const d of readdirSync(root).sort()) {
  if (!statSync(`${root}/${d}`).isDirectory()) continue;
  const files = readdirSync(`${root}/${d}`).filter(f => ok.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));   // _2 before _10
  if (files.length) out[d] = files;
}
writeFileSync(`${root}/media.json`, JSON.stringify(out, null, 1) + '\n');
console.log(`projects/media.json: ${Object.keys(out).length} project(s)`);
