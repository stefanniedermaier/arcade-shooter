// Writes the static imprint and privacy pages into dist/ from the same i18n texts and provider data as the app
// (plan 09 §5.3): /imprint/, /privacy/, /de/imprint/, /de/privacy/. They work without JavaScript.
// Also the static game guide /guide/ and /de/guide/ for search engines and readers without JavaScript (2026-12-09).
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('..', import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), 'cumulo-prerender-'));
const out = join(tmp, 'texts.mjs');
await build({
  stdin: { contents: "export { default as en } from './src/i18n/en'; export { default as de } from './src/i18n/de'; export { LEGAL } from './src/legal';", resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', outfile: out, logLevel: 'silent',
});
const { en, de, LEGAL } = await import(pathToFileURL(out).href);

const SITE = 'https://cumulo.niedermaier.bayern';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// the design system's paper and graphite colours (src/theme.css, concept B), light and dark like the system
const THEME = ':root{color-scheme:light dark;--bg:#f4efe3;--surface:#fffdf7;--ink:#2a2833;--mute:#5f5a52;--link:#2a62c4;--line:#b9ae96;--primary:#2f6fd6;--on:#fff}'
  + '@media(prefers-color-scheme:dark){:root{--bg:#1d1c22;--surface:#29282f;--ink:#f1ecdf;--mute:#b9b2a3;--link:#a9c8ff;--line:#5b5866;--primary:#7fb0ff;--on:#14131a}}'
  + 'h1,h2,h3{font-family:Fredoka,system-ui,sans-serif;line-height:1.15}';
const address = `${esc(LEGAL.name)}<br>${esc(LEGAL.street)}<br>${esc(LEGAL.city)}<br>${esc(LEGAL.country)}`;

function body(t, kind) {
  const L = t.legalPage;
  if (kind === 'imprint') {
    return `<h2>${esc(L.provider)}</h2><address>${address}</address><p>${esc(L.projectNote)}</p>
<h2>${esc(L.contact)}</h2><p><a href="mailto:${esc(LEGAL.email)}">${esc(LEGAL.email)}</a></p><p>${esc(L.contactText)}</p>`;
  }
  const sec = (title, text) => `<h2>${esc(L[title])}</h2><p>${esc(L[text])}</p>`;
  return `<div class="box"><strong>${esc(L.inShort)}</strong><p>${esc(L.short)}</p></div>
${sec('storedTitle', 'stored')}${sec('hostingTitle', 'hosting')}${sec('backupTitle', 'backup')}${sec('controlTitle', 'control')}${sec('rightsTitle', 'rights')}
<div class="box"><h2>${esc(L.objectTitle)}</h2><p>${esc(L.object)}</p></div>
<h2>${esc(L.responsibleTitle)}</h2><p>${esc(L.responsible)}</p><address>${address}<br>${esc(LEGAL.email)}</address>`;
}

const pages = [];
for (const [lang, t, prefix] of [['en', en, ''], ['de', de, 'de/']]) {
  for (const kind of ['imprint', 'privacy']) {
    const other = kind === 'imprint' ? 'privacy' : 'imprint';
    const title = kind === 'imprint' ? t.legalPage.imprintTitle : t.legalPage.privacyTitle;
    const up = lang === 'de' ? '../../' : '../';
    const altLang = lang === 'de' ? ['en', `${up}${kind}/`, 'English'] : ['de', `${up}de/${kind}/`, 'Deutsch'];
    const url = `${SITE}/${prefix}${kind}/`;
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} – Cumulo – Clear Skies</title>
<meta name="description" content="${esc(title)} – Cumulo – Clear Skies">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}/${kind}/">
<link rel="alternate" hreflang="de" href="${SITE}/de/${kind}/">
<style>${THEME}body{margin:0 auto;max-width:40rem;padding:16px;font-family:system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.5}a{color:var(--link)}.box{border-left:4px solid var(--primary);padding:4px 12px;background:var(--surface);border-radius:8px}address{font-style:normal}nav{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}</style>
</head>
<body>
<header><a href="${up}">Cumulo – Clear Skies</a></header>
<main><h1>${esc(title)}</h1>
${body(t, kind)}
</main>
<nav><a href="${altLang[1]}" hreflang="${altLang[0]}" lang="${altLang[0]}">${altLang[2]}</a><a href="../${other}/">${esc(other === 'imprint' ? t.imprint : t.privacy)}</a><a href="${up}">← ${esc(lang === 'de' ? 'Zurück zum Spiel' : 'Back to the game')}</a></nav>
</body>
</html>
`;
    const dir = join(root, 'dist', prefix, kind);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
    pages.push(url);
  }
}

// the game guide: what the game is, controls, a run, the campaigns with their bosses, the clouds – with pictures
const CAMPAIGNS = ['city', 'forest', 'mountains', 'ocean', 'mine', 'night'];
const CLOUDS = ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud'];
const assets = join(root, 'dist', 'guide', 'img');
mkdirSync(assets, { recursive: true });
for (const c of CAMPAIGNS) copyFileSync(join(root, 'src', 'assets', 'bosses', `${c}.jpg`), join(assets, `${c}.jpg`));
for (const a of CLOUDS) copyFileSync(join(root, 'src', 'assets', 'sprites', `${a === 'rainCloud' ? 'cloud' : a}-0.svg`), join(assets, `${a}.svg`));

for (const [lang, t, prefix] of [['en', en, ''], ['de', de, 'de/']]) {
  const G = t.guide;
  const up = lang === 'de' ? '../../' : '../';
  const url = `${SITE}/${prefix}guide/`;
  const camps = CAMPAIGNS.map((c) => `<li><img src="/guide/img/${c}.jpg" alt="${esc(t.campaignBosses[c])}" width="240" height="192" loading="lazy">
<div><h3>${esc(t.campaigns[c])} – ${esc(t.campaignBosses[c])}</h3><p>${esc(t.bossTips[c])}</p></div></li>`).join('\n');
  const clouds = CLOUDS.map((a) => `<li><img src="/guide/img/${a}.svg" alt="" width="96" height="96" loading="lazy">
<div><h3>${esc(t.avatars[a])}</h3><p>${esc(G.cloudSpecial.replace('{name}', t.specials[a]))}${a === 'rainCloud' ? '' : ` · ${esc(t.locked[a])}`}</p></div></li>`).join('\n');
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: 'Cumulo – Clear Skies', description: G.intro, url: `${SITE}/`, inLanguage: lang, genre: "Shoot 'em up", gamePlatform: 'Web browser', isAccessibleForFree: true }).replace(/</g, '\\u003c');
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(G.title)}</title>
<meta name="description" content="${esc(G.intro.slice(0, 155))}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}/guide/">
<link rel="alternate" hreflang="de" href="${SITE}/de/guide/">
<meta property="og:title" content="${esc(G.title)}">
<meta property="og:description" content="${esc(G.intro.slice(0, 200))}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og-image.png">
<script type="application/ld+json">${ld}</script>
<style>${THEME}body{margin:0 auto;max-width:44rem;padding:16px;font-family:system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.5}a{color:var(--link)}
ul{list-style:none;padding:0}li{display:flex;gap:14px;align-items:center;margin:12px 0}li img{flex:none;border-radius:8px;max-width:40%;height:auto}h3{margin:0 0 4px}li p{margin:0}
.play{display:inline-block;margin:8px 0;padding:12px 24px;border-radius:12px;background:var(--primary);color:var(--on);text-decoration:none;font-weight:600}nav{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}</style>
</head>
<body>
<header><a href="${up}">Cumulo – Clear Skies</a></header>
<main><h1>${esc(G.title)}</h1>
<p>${esc(G.intro)}</p>
<p><a class="play" href="${up}">${esc(G.play)}</a></p>
<h2>${esc(G.controlsTitle)}</h2><p>${esc(G.controls)}</p>
<h2>${esc(G.runTitle)}</h2><p>${esc(G.run)}</p>
<h2>${esc(G.campaignsTitle)}</h2><ul>
${camps}
</ul>
<h2>${esc(G.cloudsTitle)}</h2><p>${esc(G.clouds)}</p><ul>
${clouds}
</ul>
<p><a class="play" href="${up}">${esc(G.play)}</a></p>
</main>
<nav><a href="${lang === 'de' ? '../../guide/' : '../de/guide/'}" hreflang="${lang === 'de' ? 'en' : 'de'}" lang="${lang === 'de' ? 'en' : 'de'}">${lang === 'de' ? 'English' : 'Deutsch'}</a><a href="../imprint/">${esc(t.imprint)}</a><a href="../privacy/">${esc(t.privacy)}</a></nav>
</body>
</html>
`;
  const dir = join(root, 'dist', prefix, 'guide');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  pages.push(url);
}
console.log(`prerendered ${pages.length} static pages`);
