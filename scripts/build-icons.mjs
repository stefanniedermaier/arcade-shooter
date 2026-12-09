/**
 * Writes the app icons in public/ with the sprite generator's coloured-pencil look (scripts/sprites/lib.js):
 * the rain cloud with its drops over the dusk sky and the city skyline.
 * icon.svg (favicon), icon-192.png, icon-512.png, icon-maskable-512.png (content inside the safe zone) and
 * apple-touch-icon.png. Needs Playwright like `npm run sprites`; run it with `npm run icons`.
 * The output is deterministic: the hatching uses a fixed seed.
 * The PNGs are reduced to 256 colours with Python's Pillow when it is installed (the pencil grain makes a
 * full-colour 512 px icon about 550 KB, every PNG is precached by the service worker); without it they stay full colour.
 */
import { readFileSync, writeFileSync } from 'node:fs';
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
const pub = join(here, '..', 'public');
const defs = readFileSync(join(here, 'sprites', 'defs.svg.txt'), 'utf8');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<body><svg width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg></body>`);
await page.addScriptTag({ path: join(here, 'sprites', 'lib.js') });

/**
 * The picture is drawn in a 128-unit square, about the size the sprites are drawn at, and scaled up: the
 * hatching keeps the game's stroke weight relative to the cloud. `k` shrinks the cloud and drops around the
 * centre (the maskable icon keeps them inside the safe circle); the sky and skyline always fill the square.
 */
const svgs = await page.evaluate(
  ({ defs }) => {
    const A = window.ART;
    const build = (k) => {
      A.setSeed(4242);
      A.resetIds();
      const S = 128;
      const sky = A.sky(S, S, A.SKY_CITY(S, S));
      const skyline = A.pencil('<path d="M0 128V104h10v-8h9v11h7v-16h10v13h7v-9h13v18h8v-12h10v7h10v-14h9v21h11v-10h8v-6h9v18h9V128z"/>', {
        c: '#3a3546', d: '#211d29', ol: '#6c667c', gap: 2.2, sh: [0, -8], bg: '#17151c',
      });
      // a soft light behind the cloud so it reads on the dark sky, like the halo in the game
      const halo = A.glow(64, 52, 46, '#dfe8ff', 0.22);
      const cloud = A.cloud(64, 50, 1.05);
      const drops = A.drop(44, 90, 0.95) + A.drop(64, 98, 0.95) + A.drop(84, 90, 0.95);
      const front = `<g transform="translate(64 64) scale(${k}) translate(-64 -64)">${halo}${cloud}${drops}</g>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="512" height="512"><defs>${defs}</defs>${sky}${skyline}${front}</svg>\n`;
    };
    return { plain: build(1), maskable: build(0.8) };
  },
  { defs },
);

writeFileSync(join(pub, 'icon.svg'), svgs.plain);
async function png(svg, size, file) {
  const p = await browser.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<body style="margin:0">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body>`);
  await p.waitForTimeout(200);
  await p.screenshot({ path: join(pub, file) });
  await p.close();
}
await png(svgs.plain, 512, 'icon-512.png');
await png(svgs.plain, 192, 'icon-192.png');
await png(svgs.plain, 180, 'apple-touch-icon.png');
await png(svgs.maskable, 512, 'icon-maskable-512.png');
const pngs = ['icon-512.png', 'icon-192.png', 'apple-touch-icon.png', 'icon-maskable-512.png'].map((f) => join(pub, f));
try {
  const py = 'import sys\nfrom PIL import Image\nfor f in sys.argv[1:]:\n  Image.open(f).convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(f, optimize=True)';
  execSync(`python3 -c '${py}' ${pngs.map((f) => `"${f}"`).join(' ')}`, { stdio: 'pipe' });
} catch {
  console.warn('Pillow not found: the PNG icons stay full colour (pip install pillow to shrink them).');
}
console.log(`icons written to ${pub}`);
await browser.close();
