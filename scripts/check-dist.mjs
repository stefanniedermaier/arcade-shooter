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
const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
try { need(ld && JSON.parse(ld[1])['@type'] === 'VideoGame', 'JSON-LD VideoGame'); } catch { errors.push('JSON-LD is not valid JSON'); }

// no external origin loaded by the start page (links to the own site and to GitHub are plain links, not loads)
for (const m of html.matchAll(/<(?:script|link|img|iframe)\b[^>]*\b(?:src|href)="(https?:)?\/\/([^/"]+)/g)) {
  if (m[2] !== 'cumulo.niedermaier.bayern' && !/rel="(canonical|alternate)"/.test(m[0])) errors.push(`external origin loaded: ${m[2]}`);
}
for (const p of ['imprint/index.html', 'privacy/index.html', 'de/imprint/index.html', 'de/privacy/index.html', 'guide/index.html', 'de/guide/index.html', 'guide/img/city.jpg', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'sw.js']) need(existsSync(new URL(p, dist)), `missing ${p}`);
if (existsSync(new URL('imprint/index.html', dist))) need(!/\[(Name|Straße|E-Mail)/.test(read('imprint/index.html')), 'imprint still has placeholders');

if (errors.length) {
  console.error('check-dist failed:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log('check-dist ok');
