/**
 * Takes a portrait of every campaign's boss from the game itself, for the campaign screen:
 * src/assets/bosses/<campaign>.jpg. Build the game and start the preview first:
 *   npm run build && npx vite preview --port 4173
 *   npm run boss-portraits            (or: node scripts/build-boss-portraits.mjs http://localhost:4173)
 * Each boss fight starts through the boss test (`?section=6`); the picture is taken a moment after the start, cut to
 * the boss's part of the field. Needs Playwright like `npm run sprites`.
 */
import { mkdirSync } from 'node:fs';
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
const out = join(here, '..', 'src', 'assets', 'bosses');
mkdirSync(out, { recursive: true });
const base = process.argv[2] ?? 'http://localhost:4173';
const CAMPAIGNS = ['city', 'forest', 'mountains', 'ocean', 'mine', 'night', 'prairie'];
/** Optional third argument: only these campaigns (comma-separated), e.g. `mine`. */
const ONLY = process.argv[3]?.split(',');
/** The part of the 360 × 640 field each boss fills (y from, y to). */
const CROP = { city: [300, 600], forest: [380, 640], mountains: [330, 620], ocean: [250, 560], mine: [330, 620], night: [330, 600], prairie: [290, 610] };

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const c of CAMPAIGNS) {
  if (ONLY && !ONLY.includes(c)) continue;
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
  await page.addInitScript((campaign) => {
    localStorage.setItem('cumulo.save', JSON.stringify({ app: 'cumulo', version: 1, unlocked: {}, selected: { avatar: 'rainCloud', campaign }, settings: { input: 'touchpad', locale: 'en' }, totals: {} }));
    // no "What's new?" dialog over the campaign choice
    localStorage.setItem('cumulo.seenVersion', '999.0.0');
  }, c);
  await page.goto(`${base}/?section=6`);
  await page.locator('button', { hasText: 'Play' }).first().click();
  await page.locator('button.card').nth(CAMPAIGNS.indexOf(c)).click();
  // a tap on a cloud starts the run at once (the rain cloud is the first card)
  await page.locator('button.card').first().click();
  await page.locator('.start-btn').waitFor({ timeout: 60000 });
  await page.locator('.start-btn').click();
  await page.waitForTimeout(1600);
  // only the field: the HUD (buttons, bars) is hidden for the picture
  await page.addStyleTag({ content: '* { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  const box = await page.locator('canvas').boundingBox();
  // the field is fitted into the canvas like fitField() does it
  const k = Math.min(box.width / 360, box.height / 640);
  const fx = box.x + (box.width - 360 * k) / 2;
  const fy = box.y + (box.height - 640 * k) / 2;
  const [y0, y1] = CROP[c];
  await page.screenshot({ path: join(out, `${c}.jpg`), type: 'jpeg', quality: 78, clip: { x: fx, y: fy + y0 * k, width: 360 * k, height: (y1 - y0) * k } });
  await page.close();
  console.log(`boss portrait: ${c}`);
}
await browser.close();
