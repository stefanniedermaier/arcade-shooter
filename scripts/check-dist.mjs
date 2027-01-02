// Checks the built site (plan 09 §6.1, §7): meta data, valid JSON-LD, static h1, no external origins, legal pages present.
import { existsSync, readFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const read = (p) => readFileSync(new URL(p, dist), 'utf8');
const html = read('index.html');
const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };

need(/<title>Cumulo – Clear Skies<\/title>/.test(html), 'title');
need(/<meta name="description" content="[^"]{80,}"/.test(html), 'meta description');
need(/<link rel="canonical" href="https:\/\/cumulo\.niedermaier\.bayern\/"/.test(html), 'canonical');
for (const p of ['og:image', 'og:title', 'og:description', 'og:url', 'og:type']) need(html.includes(`property="${p}"`), p);
need(/<h1>[^<]+<\/h1>/.test(html), 'static h1');
// the start page's static text names every cloud and counts them (it still said eight with twelve, 2026-12-24)
const clouds = existsSync(new URL('sitemap.xml', dist)) ? [...read('sitemap.xml').matchAll(/<loc>https:\/\/cumulo\.niedermaier\.bayern\/weather-guide\/([a-z-]+)\/<\/loc>/g)].map((m) => m[1].replaceAll('-', ' ')) : [];
for (const c of clouds) need(html.toLowerCase().includes(c), `start page does not name the ${c}`);
need(clouds.length === 14 && html.includes('Fourteen clouds'), `start page's number of clouds (${clouds.length} pages)`);
const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
try { need(ld && JSON.parse(ld[1])['@type'] === 'VideoGame', 'JSON-LD VideoGame'); } catch { errors.push('JSON-LD is not valid JSON'); }

// no external origin loaded by the start page (links to the own site and to GitHub are plain links, not loads)
for (const m of html.matchAll(/<(?:script|link|img|iframe)\b[^>]*\b(?:src|href)="(https?:)?\/\/([^/"]+)/g)) {
  if (m[2] !== 'cumulo.niedermaier.bayern' && !/rel="(canonical|alternate)"/.test(m[0])) errors.push(`external origin loaded: ${m[2]}`);
}
for (const p of ['imprint/index.html', 'privacy/index.html', 'de/imprint/index.html', 'de/privacy/index.html', 'guide/index.html', 'de/guide/index.html', 'weather-guide/index.html', 'de/weather-guide/rain-cloud/index.html', 'guide/img/city.jpg', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'sw.js']) need(existsSync(new URL(p, dist)), `missing ${p}`);
// the sitemap lists the Weather Guide and each of its cloud pages, in both languages
if (existsSync(new URL('sitemap.xml', dist))) {
  const map = read('sitemap.xml');
  for (const loc of map.matchAll(/<loc>https:\/\/cumulo\.niedermaier\.bayern\/([^<]*)<\/loc>/g)) need(!loc[1] || existsSync(new URL(`${loc[1]}index.html`, dist)), `sitemap lists a missing page: /${loc[1]}`);
  for (const p of ['weather-guide/', 'de/weather-guide/', 'weather-guide/aurora-cloud/', 'de/weather-guide/aurora-cloud/', 'guide/city/', 'de/guide/starry-night/', 'guide/prairie/', 'weather-guide/tornado-cloud/', 'weather-guide/rust-cloud/', 'de/weather-guide/rust-cloud/']) need(map.includes(`/${p}</loc>`), `sitemap misses /${p}`);
}
// every prerendered page names both languages and the default one
for (const p of clouds.length ? [...read('sitemap.xml').matchAll(/<loc>https:\/\/cumulo\.niedermaier\.bayern\/([^<]+)<\/loc>/g)].map((m) => m[1]) : []) {
  const page = read(`${p}index.html`);
  for (const l of ['en', 'de', 'x-default']) need(page.includes(`rel="alternate" hreflang="${l}"`), `/${p} misses hreflang ${l}`);
}
// the licence texts (scripts/licences.mjs): Cumulo's own, the engine's and the font's
if (existsSync(new URL('licences.txt', dist))) {
  const lic = read('licences.txt');
  for (const p of ['MIT License', 'pixi.js ', 'vue ', '@fontsource/fredoka ', 'SIL OPEN FONT LICENSE']) need(lic.includes(p), `licences.txt misses ${p}`);
} else errors.push('missing licences.txt');
if (existsSync(new URL('imprint/index.html', dist))) need(!/\[(Name|Straße|E-Mail)/.test(read('imprint/index.html')), 'imprint still has placeholders');

if (errors.length) {
  console.error('check-dist failed:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log('check-dist ok');
