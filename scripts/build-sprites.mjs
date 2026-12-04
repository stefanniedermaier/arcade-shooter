/**
 * Writes the sprite SVG files in src/assets/sprites/ from the approved sketch generator.
 * Needs Playwright (not a project dependency): `npm i --no-save playwright` and a Chromium, then `npm run sprites`.
 * A Playwright installed globally (found through NODE_PATH or `npm root -g`) works too.
 * The output is deterministic: running it again without changes to lib.js or specs.js changes no file.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    const paths = [...(process.env.NODE_PATH ?? '').split(':').filter(Boolean)];
    try {
      paths.push(execSync('npm root -g', { encoding: 'utf8' }).trim());
    } catch {
      // no npm on the path
    }
    try {
      const entry = createRequire(import.meta.url).resolve('playwright', { paths });
      return await import(pathToFileURL(entry).href);
    } catch {
      console.error('Playwright not found: run `npm i --no-save playwright` first.');
      process.exit(1);
    }
  }
}
const pw = await loadPlaywright();
const chromium = pw.chromium ?? pw.default.chromium;

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'src', 'assets', 'sprites');
mkdirSync(out, { recursive: true });
const defs = readFileSync(join(here, 'sprites', 'defs.svg.txt'), 'utf8');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<body><svg width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg></body>`);
await page.addScriptTag({ path: join(here, 'sprites', 'lib.js') });
await page.addScriptTag({ path: join(here, 'sprites', 'specs.js') });

const files = await page.evaluate(
  ({ defs }) => {
    const A = window.ART;
    const result = [];
    const seen = new Set();
    for (const spec of window.SPECS) {
      if (!Number.isInteger(spec.seed) || seen.has(spec.seed)) throw new Error(`sprite ${spec.name}: seed missing or used twice`);
      seen.add(spec.seed);
    }
    window.SPECS.forEach((spec) => {
      for (let v = 0; v < spec.variants; v++) {
        // the seed and the id counter start afresh for every file, so a sprite never depends on the
        // ones generated before it
        A.setSeed(1000 + spec.seed * 97 + v * 53);
        A.resetIds();
        const inner = spec.build(A);
        let box = spec.box;
        if (!box) {
          // symmetric viewBox around (0, 0) so the sprite centre is the texture centre
          const b = A.bbox(inner);
          const hx = Math.ceil(Math.max(Math.abs(b.x), Math.abs(b.x + b.w)) + 6);
          const hy = Math.ceil(Math.max(Math.abs(b.y), Math.abs(b.y + b.h)) + 6);
          box = [-hx, -hy, 2 * hx, 2 * hy];
        }
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${box[2]}" height="${box[3]}"><defs>${defs}</defs>${inner}</svg>\n`;
        result.push({ name: `${spec.name}-${v}.svg`, svg });
      }
    });
    return result;
  },
  { defs },
);
for (const { name, svg } of files) writeFileSync(join(out, name), svg);
console.log(`${files.length} sprites written to ${out}`);
await browser.close();
