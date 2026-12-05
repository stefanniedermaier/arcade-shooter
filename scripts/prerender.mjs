// Writes the static imprint and privacy pages into dist/ from the same i18n texts and provider data as the app
// (plan 09 §5.3): /imprint/, /privacy/, /de/imprint/, /de/privacy/. They work without JavaScript.
import { build } from 'esbuild';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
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
<style>body{margin:0 auto;max-width:40rem;padding:16px;font-family:system-ui,sans-serif;background:#0b0a14;color:#dfe6ff;line-height:1.5}a{color:#9fc4ff}.box{border-left:4px solid #5aa8ff;padding:4px 12px;background:#141a3a}address{font-style:normal}nav{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}</style>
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
console.log(`prerendered ${pages.length} legal pages`);
