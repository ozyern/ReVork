// Asks SourceForge and GitHub whether every download on the site still exists.
// Needs the network, so it is separate from the smoke tests: `npm run links`.
import { readFileSync, readdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const links = new Map();
const add = (url, page) => links.set(url, [...(links.get(url) ?? []), page]);

for (const page of readdirSync('.').filter((f) => f.endsWith('.html'))) {
  for (const [, url] of readFileSync(page, 'utf8').matchAll(/href="(https:\/\/sourceforge\.net[^"]+)"/g)) add(url, page);
}
for (const [, file] of readFileSync('assets/js/downloads.js', 'utf8').matchAll(/asset\('([^']+)'\)/g)) {
  add(`https://github.com/ozyern/ReVork/releases/download/downloads/${file}`, 'downloads.js');
}

// Redirects are not followed: getting one means the file is there, and
// following it would start a 7 GB download. Three at a time, to be polite.
const queue = [...links.keys()];
const total = queue.length;
let bad = 0;

async function worker() {
  for (let url = queue.shift(); url; url = queue.shift()) {
    let code = 'no answer';
    // A timeout says nothing about the file, so that gets a second go.
    for (let go = 0; go < 2 && code === 'no answer'; go += 1) {
      try {
        ({ stdout: code } = await run('curl', ['-sS', '-m', '25', '-o', '/dev/null', '-w', '%{http_code}', url]));
      } catch {
        // Reported below.
      }
    }
    if (/^[23]/.test(code)) continue;
    bad += 1;
    console.error(`  x ${code} ${links.get(url).join(', ')}: ${decodeURI(url)}`);
  }
}

await Promise.all([worker(), worker(), worker()]);
console.log(`${total - bad} of ${total} downloads found`);
process.exit(bad ? 1 : 0);
