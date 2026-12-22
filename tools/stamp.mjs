// Puts a short hash of each stylesheet and script into the address the pages
// load it from. Browsers and Cloudflare keep those files for four hours but
// pages for ten minutes, so without it a visitor can get today's page with
// yesterday's script. Runs as part of `npm run build`.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8);

for (const page of readdirSync('.').filter((f) => f.endsWith('.html'))) {
  const before = readFileSync(page, 'utf8');
  const after = before.replace(
    /(href|src)="(\/?)(assets\/(?:revork\.css|js\/[\w-]+\.js))(?:\?v=\w+)?"/g,
    (_, attr, root, file) => `${attr}="${root}${file}?v=${hash(file)}"`
  );
  if (after !== before) writeFileSync(page, after);
}
