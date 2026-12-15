// Writes dist/licences.txt (licence check, 2026-12-15): Cumulo's own licence (LICENSE), then the licence of every
// third-party package that ships with the app. The packages are those the bundle contains (dist/bundled-packages.json,
// written by vite.config.ts and deleted here) plus those that reach the build another way: the Workbox runtime of the
// service worker and the Fredoka font, which the CSS loads as a file. The in-app licence page links to the file.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');
const EXTRA = ['@fontsource/fredoka', 'workbox-core', 'workbox-precaching', 'workbox-routing', 'workbox-strategies'];
const listFile = join(dist, 'bundled-packages.json');
const names = new Set([...JSON.parse(readFileSync(listFile, 'utf8')), ...EXTRA]);

const own = readFileSync(join(root, 'LICENSE'), 'utf8').trim();
/** The MIT terms after the copyright line, taken from Cumulo's own LICENSE. */
const MIT_TERMS = own.slice(own.indexOf('Permission is hereby granted'));
const parts = [];
for (const name of [...names].sort()) {
  const dir = join(root, 'node_modules', name);
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const file = readdirSync(dir).find((f) => /^licen[cs]e(\.(md|txt))?$/i.test(f));
  const head = `${pkg.name} ${pkg.version} – ${pkg.license}${pkg.homepage ? ` – ${pkg.homepage}` : ''}`;
  let text;
  if (file) text = readFileSync(join(dir, file), 'utf8').trim();
  else if (pkg.license === 'MIT' && pkg.author) {
    // an MIT package without a licence file (@vue/devtools-api): the MIT terms with the author from package.json
    text = `Copyright (c) ${pkg.author.name ?? pkg.author}\n\n${MIT_TERMS}`;
  } else throw new Error(`licences: ${name} ships no licence file; add its notice by hand`);
  parts.push(`${head}\n${'-'.repeat(head.length)}\n${text}`);
}
// the BOM: a plain-text file without a charset header would show its dashes and © garbled
writeFileSync(join(dist, 'licences.txt'), `\uFEFFCumulo – Clear Skies\n====================\n\n${own}\n\n\n`
  + `Third-party software and fonts shipped with Cumulo\n==================================================\n\n${parts.join('\n\n\n')}\n`);
rmSync(listFile);
if (!existsSync(join(dist, 'licences.txt'))) process.exit(1);
console.log(`licences.txt: ${parts.length} packages`);
