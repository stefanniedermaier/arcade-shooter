// Writes the static imprint and privacy pages into dist/ from the same i18n texts and provider data as the app
// (plan 09 §5.3): /imprint/, /privacy/, /de/imprint/, /de/privacy/. They work without JavaScript.
// Also the static game guide /guide/ and /de/guide/ for search engines and readers without JavaScript (2026-12-09),
// the static Weather Guide /weather-guide/ with one page per cloud (2026-12-10), and the sitemap of all these pages.
import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('..', import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), 'cumulo-prerender-'));
const out = join(tmp, 'texts.mjs');
await build({
  stdin: { contents: "export { default as en } from './src/i18n/en'; export { default as de } from './src/i18n/de'; export { LEGAL } from './src/legal';"
    + " export { CATALOGUE as CARDS, cardsFor, recipesFor } from './src/game/cards'; export { MODS as RUN_MODS } from './src/game/modes'; export { RANDOM_MOD_IDS } from './src/game/randomizer'; export { CAMPAIGN_DEFS } from './src/game/campaigns'; export { ALL_AVATARS } from './src/game/save'; export { campaignRoster } from './src/game/tips'; export { cardTextKey } from './src/game/cardText';"
    + " export { BASE_GLYPH, EXTRA_SIGNS, ICON_DEFS, MODS, SIGNS, baseIcon, cardIcon, glyphIcon, modIcon } from './src/game/cardIcons';", resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', outfile: out, logLevel: 'silent',
});
const T = await import(pathToFileURL(out).href);
const { en, de, LEGAL } = T;

/** A card's text as this cloud's players read it (a few cards work differently with one cloud). */
const at = (t, key) => key.split('.').reduce((o, k) => o?.[k], t);
const cardText = (t, cloud, id, field) => at(t, T.cardTextKey((k) => at(t, k) !== undefined, cloud, id, field));

const SITE = 'https://cumulo.niedermaier.bayern';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/** A description for search results: at most `max` characters, cut between words. */
const clip = (s, max = 155) => (s.length <= max ? s : `${s.slice(0, max).replace(/[\s,;:–-]+\S*$/, '')} …`);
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
${sec('storedTitle', 'stored')}${sec('hostingTitle', 'hosting')}${sec('backupTitle', 'backup')}${sec('shareTitle', 'share')}${sec('controlTitle', 'control')}${sec('rightsTitle', 'rights')}
<div class="box"><h2>${esc(L.objectTitle)}</h2><p>${esc(L.object)}</p></div>
<h2>${esc(L.responsibleTitle)}</h2><p>${esc(L.responsible)}</p><address>${address}<br>${esc(LEGAL.email)}</address>`;
}

const pages = [];
/** Sitemap entries: one per page, with its English and German address. */
const sitemap = [{ en: `${SITE}/` }];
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
<link rel="alternate" hreflang="x-default" href="${SITE}/${kind}/">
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
    if (lang === 'en') sitemap.push({ en: `${SITE}/${kind}/`, de: `${SITE}/de/${kind}/` });
  }
}

// the game guide: what the game is, controls, a run, the campaigns with their bosses, the clouds – with pictures
const CAMPAIGNS = ['city', 'forest', 'mountains', 'ocean', 'mine', 'night', 'prairie'];
const CAMPAIGN_SLUG = { city: 'city', forest: 'forest', mountains: 'mountains', ocean: 'ocean', mine: 'open-pit-mine', night: 'starry-night', prairie: 'prairie' };
const CLOUDS = ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud', 'tornadoCloud', 'bloodSnowCloud', 'virgaCloud', 'acidCloud', 'rustCloud', 'mammatusCloud', 'flockCloud'];
const SLUG = { rainCloud: 'rain-cloud', thundercell: 'thundercell', rainbowCloud: 'rainbow-cloud', hailCloud: 'hail-cloud', swirlCloud: 'swirl-cloud', gustCloud: 'gust-cloud', auroraCloud: 'aurora-cloud', tornadoCloud: 'tornado-cloud', bloodSnowCloud: 'blood-snow-cloud', virgaCloud: 'virga-cloud', acidCloud: 'acid-cloud', rustCloud: 'rust-cloud', mammatusCloud: 'mammatus-cloud', flockCloud: 'flock-cloud' };
const assets = join(root, 'dist', 'guide', 'img');
mkdirSync(assets, { recursive: true });
for (const c of CAMPAIGNS) copyFileSync(join(root, 'src', 'assets', 'bosses', `${c}.jpg`), join(assets, `${c}.jpg`));
for (const a of CLOUDS) copyFileSync(join(root, 'src', 'assets', 'sprites', `${a === 'rainCloud' ? 'cloud' : a}-0.svg`), join(assets, `${a}.svg`));

for (const [lang, t, prefix] of [['en', en, ''], ['de', de, 'de/']]) {
  const G = t.guide;
  const up = lang === 'de' ? '../../' : '../';
  const url = `${SITE}/${prefix}guide/`;
  const camps = CAMPAIGNS.map((c) => `<li><img src="/guide/img/${c}.jpg" alt="${esc(t.campaignBosses[c])}" width="240" height="192" loading="lazy">
<div><h3><a href="/${prefix}guide/${CAMPAIGN_SLUG[c]}/">${esc(t.campaigns[c])} – ${esc(t.campaignBosses[c])}</a></h3><p>${esc(t.bossTips[c])}</p></div></li>`).join('\n');
  const clouds = CLOUDS.map((a) => `<li><img src="/guide/img/${a}.svg" alt="" width="96" height="96" loading="lazy">
<div><h3><a href="/${prefix}weather-guide/${SLUG[a]}/">${esc(t.avatars[a])}</a></h3><p>${esc(G.cloudSpecial.replace('{name}', t.specials[a]))}${a === 'rainCloud' ? '' : ` · ${esc(t.locked[a])}`}</p></div></li>`).join('\n');
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: 'Cumulo – Clear Skies', description: G.intro, url: `${SITE}/`, inLanguage: lang, genre: "Shoot 'em up", gamePlatform: 'Web browser', isAccessibleForFree: true }).replace(/</g, '\\u003c');
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(G.title)}</title>
<meta name="description" content="${esc(clip(G.intro))}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}/guide/">
<link rel="alternate" hreflang="de" href="${SITE}/de/guide/">
<link rel="alternate" hreflang="x-default" href="${SITE}/guide/">
<meta property="og:title" content="${esc(G.title)}">
<meta property="og:description" content="${esc(clip(G.intro, 200))}">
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
<h2>${esc(G.difficultyTitle)}</h2><p>${esc(G.difficulty)}</p>
<h2>${esc(G.midsTitle)}</h2><p>${esc(G.mids)}</p>
<h2>${esc(G.modesTitle)}</h2><p>${esc(G.modes)}</p><p>${esc(G.random)}</p>
<h2>${esc(G.achievementsTitle)}</h2><p>${esc(G.achievements)}</p>
<h2>${esc(G.campaignsTitle)}</h2><ul>
${camps}
</ul>
<h2>${esc(G.cloudsTitle)}</h2><p>${esc(G.clouds)}</p><ul>
${clouds}
</ul>
<p><a href="/${prefix}weather-guide/">${esc(G.weatherLink)}</a></p>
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
sitemap.splice(1, 0, { en: `${SITE}/guide/`, de: `${SITE}/de/guide/` });

/*
 * The Weather Guide as static pages (2026-12-10): /weather-guide/ explains the signs (how to read a card, categories,
 * pictograms, statuses, the screen) and links one page per cloud with its cards and synergies. The texts and the
 * pictograms are the app's own (i18n, cardIcons.ts); the colours are the tokens of src/theme.css, light and dark.
 */
const css = readFileSync(join(root, 'src', 'theme.css'), 'utf8');
const block = (sel) => {
  const at = css.indexOf(sel);
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at)).split('\n').map((l) => l.trim()).filter((l) => l.startsWith('--')).join('');
};
const TOKENS = `:root{color-scheme:light dark;${block(':root {')}}@media(prefers-color-scheme:dark){:root{${block(":root:not([data-theme='light'])")}}}`;
const CATS = ['weapon', 'projectile', 'element', 'control', 'special', 'risk'];
const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const icon = (markup) => `<svg class="ic" viewBox="0 0 100 100" aria-hidden="true">${markup}</svg>`;
const WG_STYLE = `${TOKENS}h1,h2,h3{font-family:Fredoka,system-ui,sans-serif;line-height:1.15}
body{margin:0 auto;max-width:44rem;padding:16px;font-family:system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.5}a{color:var(--link)}
section{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:4px 16px 12px;margin:16px 0}
ul{list-style:none;padding:0}li{display:flex;gap:12px;align-items:center;margin:10px 0}li p{margin:0}.ic{flex:none;width:48px;height:48px;overflow:visible}.ic.small{width:30px;height:30px}
.sw{flex:none;width:16px;height:16px;border-radius:4px}.muted{color:var(--mute)}small{color:var(--mute)}.plus{flex:none;font-weight:700}
.clouds li img{flex:none;width:64px;height:64px}.foes li img{flex:none;width:56px;height:56px;object-fit:contain}.hero{display:flex;gap:16px;align-items:center}.hero img{flex:none;width:96px;height:96px}
.play{display:inline-block;margin:8px 0;padding:12px 24px;border-radius:12px;background:var(--primary);color:var(--on-primary);text-decoration:none;font-weight:600}
nav{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}.toc{margin:8px 0}`;

function weatherPage({ lang, t, path, title, desc, h1, body, crumbs }) {
  const url = `${SITE}/${lang === 'de' ? 'de/' : ''}${path}`;
  const other = lang === 'de' ? 'en' : 'de';
  const otherHref = `/${other === 'de' ? 'de/' : ''}${path}`;
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(clip(desc))}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}/${path}">
<link rel="alternate" hreflang="de" href="${SITE}/de/${path}">
<link rel="alternate" hreflang="x-default" href="${SITE}/${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(clip(desc, 200))}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og-image.png">
<style>${WG_STYLE}</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${T.ICON_DEFS}</defs></svg>
<header><a href="/${lang === 'de' ? 'de/' : ''}guide/">Cumulo – Clear Skies</a>${crumbs ?? ''}</header>
<main><h1>${esc(h1)}</h1>
${body}
<p><a class="play" href="/">${esc(t.guide.play)}</a></p>
</main>
<nav><a href="${otherHref}" hreflang="${other}" lang="${other}">${other === 'de' ? 'Deutsch' : 'English'}</a><a href="/${lang === 'de' ? 'de/' : ''}guide/">${esc(t.guide.title)}</a><a href="/${lang === 'de' ? 'de/' : ''}imprint/">${esc(t.imprint)}</a><a href="/${lang === 'de' ? 'de/' : ''}privacy/">${esc(t.privacy)}</a></nav>
</body>
</html>
`;
  const dir = join(root, 'dist', lang === 'de' ? 'de' : '', path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  pages.push(url);
  if (lang === 'en') sitemap.push({ en: url, de: `${SITE}/de/${path}` });
}

for (const [lang, t] of [['en', en], ['de', de]]) {
  const g = t.glossary, G = t.guide, pre = lang === 'de' ? '/de' : '';
  const row = (pic, text) => `<li>${pic}<p>${text}</p></li>`;
  const named = (name, text) => `<b>${esc(name)}</b> – ${esc(text)}`;
  const hub = [
    `<p>${esc(g.intro)}</p>`,
    `<p class="toc"><a href="#clouds">${esc(G.cloudPages)}</a></p>`,
    `<section><h2>${esc(g.readCard)}</h2><ol>${['band', 'edge', 'icon', 'pips', 'synergy', 'price', 'lock', 'info'].map((k) => `<li>${esc(g.parts[k])}</li>`).join('')}</ol></section>`,
    `<section><h2>${esc(g.categories)}</h2><ul>${CATS.map((c) => row(`<span class="sw" style="background:var(--cat-${c})"></span>`, named(g.cat[c].name, g.cat[c].text))).join('')}</ul><p class="muted">${esc(g.rarities)}</p></section>`,
    `<section><h2>${esc(g.signs)}</h2><p class="muted">${esc(g.signsIntro)}</p><ul>${T.ALL_AVATARS.map((a) => row(icon(T.baseIcon(a)), named(fill(g.weaponOf, { cloud: t.avatars[a] }), g.weapons[T.BASE_GLYPH[a]]))).join('')}${T.SIGNS.map((s) => row(icon(T.glyphIcon(s, s === 'star' ? 'special' : s === 'cloud' ? 'control' : s === 'foe' ? 'element' : 'weapon')), named(g.sign[s].name, g.sign[s].text))).join('')}</ul></section>`,
    `<section><h2>${esc(g.extras)}</h2><p class="muted">${esc(g.extrasIntro)}</p><ul>${T.EXTRA_SIGNS.map((s) => row(icon(T.glyphIcon(s, 'projectile')), `<b>${esc(g.extra[s])}</b>`)).join('')}</ul></section>`,
    `<section><h2>${esc(g.mods)}</h2><p class="muted">${esc(g.modsIntro)}</p><ul>${T.MODS.map((m) => row(icon(T.modIcon(m)).replace('class="ic"', 'class="ic small"'), esc(g.mod[m]))).join('')}</ul></section>`,
    `<section><h2>${esc(g.statuses)}</h2><ul>${['nass', 'chill', 'gust', 'ice', 'rot'].map((s) => `<li><p>${named(g.status[s].name, g.status[s].text)}</p></li>`).join('')}</ul></section>`,
    `<section><h2>${esc(g.hud)}</h2><ul>${['wave', 'score', 'coins', 'funnel', 'rage', 'special', 'pause'].map((h) => `<li><p>${named(g.hudItem[h].name, g.hudItem[h].text)}</p></li>`).join('')}</ul></section>`,
    `<section><h2>${esc(g.runModes.title)}</h2>${['intro', 'tour', 'rush', 'rules', 'over'].map((k) => `<p>${esc(g.runModes[k])}</p>`).join('')}<p>${esc(g.runModes.weather)}</p><ul>${T.RUN_MODS.map((m) => `<li><p>${named(t.mods[m].name, t.mods[m].text)}</p></li>`).join('')}</ul><p>${esc(g.runModes.random)}</p><p>${esc(g.runModes.tokens)}</p><p>${esc(g.runModes.glitches)}</p><ul>${T.RANDOM_MOD_IDS.map((m) => `<li><p>${named(t.random.names[m], t.random.texts[m])}</p></li>`).join('')}</ul><p class="muted">${esc(g.runModes.save)}</p></section>`,
    `<section><h2>${esc(g.achievements.title)}</h2>${['intro', 'clouds', 'when'].map((k) => `<p>${esc(g.achievements[k])}</p>`).join('')}</section>`,
    `<section id="clouds"><h2>${esc(G.cloudPages)}</h2><ul class="clouds">${T.ALL_AVATARS.map((a) => `<li><img src="/guide/img/${a}.svg" alt="" width="64" height="64" loading="lazy"><p><a href="${pre}/weather-guide/${SLUG[a]}/">${esc(fill(G.cloudHeading, { cloud: t.avatars[a] }))}</a></p></li>`).join('')}</ul></section>`,
  ].join('\n');
  weatherPage({ lang, t, path: 'weather-guide/', title: G.weatherTitle, desc: g.intro, h1: g.title, body: hub });

  for (const a of T.ALL_AVATARS) {
    const cloud = t.avatars[a];
    const own = T.cardsFor(a);
    const weapon = t.glossary.weapons[T.BASE_GLYPH[a]], special = G.cloudSpecial.replace('{name}', t.specials[a]);
    const cat = (id) => T.CARDS.find((c) => c.id === id).category;
    const body = [
      `<div class="hero"><img src="/guide/img/${a}.svg" alt="" width="96" height="96"><p>${esc(fill(G.cloudIntro, { cloud }))} ${esc(G.cloudSpecial.replace('{name}', t.specials[a]))}${a === 'rainCloud' ? '' : ` · ${esc(t.locked[a])}`}</p></div>`,
      `<section><h2>${esc(fill(g.weaponOf, { cloud }))}</h2><p>${esc(weapon[0].toUpperCase() + weapon.slice(1))}</p><h2>${esc(special)}</h2><p>${esc(t.specialText[a])}</p></section>`,
      `<section><h2>${esc(fill(g.synergies, { cloud }))}</h2><p class="muted">${esc(g.synergiesIntro)}</p><ul>${T.recipesFor(a).map((r) => `<li>${icon(r.left ? T.cardIcon(r.left, cat(r.left), a) : T.baseIcon(a))}<span class="plus" aria-hidden="true">+</span>${icon(T.cardIcon(r.card, cat(r.card), a))}<p><b>${esc(t.synergies[r.id].name)}</b> <small>(${esc(r.left ? t.cards[r.left].name : cloud)} + ${esc(t.cards[r.card].name)})</small><br>${esc(t.synergies[r.id].desc)}</p></li>`).join('')}</ul></section>`,
      `<section><h2>${esc(g.allCards)}</h2>${CATS.map((c) => {
        const list = own.filter((d) => d.category === c);
        return list.length ? `<h3>${esc(g.cat[c].name)}</h3><ul>${list.map((d) => row(icon(T.cardIcon(d.id, d.category, a)), `<b>${esc(t.cards[d.id].name)}</b> <small>${esc(t.rarity[d.rarity])} · ${esc(fill(g.max, { n: d.max }))}</small><br>${esc(cardText(t, a, d.id, 'more'))}<br><small>${esc(G.levels)}: ${esc(cardText(t, a, d.id, 'levels'))}</small>`)).join('')}</ul>` : '';
      }).join('')}</section>`,
    ].join('\n');
    weatherPage({
      lang, t, path: `weather-guide/${SLUG[a]}/`, title: fill(G.cloudTitle, { cloud }),
      // its own text for every cloud: the weapon's first clause, the special, what the page lists
      desc: `${cloud} – ${weapon.split(/[.;] /)[0].replace(/\.$/, '')}. ${special}. ${G.cloudAll}`,
      h1: fill(G.cloudHeading, { cloud }), body, crumbs: ` › <a href="${pre}/weather-guide/">${esc(G.back)}</a>`,
    });
  }
}

/*
 * One page per campaign (2026-12-10): what it is about, its enemies with a picture and a tip each, the boss with its
 * portrait and tip, the cloud it unlocks and the cards the shop leaves out there. /guide/<campaign>/ in both languages.
 */
const foeImg = join(root, 'dist', 'guide', 'img', 'foes');
mkdirSync(foeImg, { recursive: true });
const sprites = join(root, 'src', 'assets', 'sprites');
/** Kinds without a sprite of their own show what the game draws: the web's knots are thread, the bell is part of the horn. */
const PIC_OF = { conveyor: 'beltBox', webKnot: 'spiderThread', hornBell: 'grumbleHorn' };
const foePic = (k) => {
  const file = [`${k}-0.svg`, `${k}0-0.svg`, `${PIC_OF[k]}-0.svg`].find((f) => existsSync(join(sprites, f)));
  if (!file) throw new Error(`no picture for ${k} on the campaign pages`);
  copyFileSync(join(sprites, file), join(foeImg, `${k}.svg`));
  return `<img src="/guide/img/foes/${k}.svg" alt="" width="56" height="56" loading="lazy">`;
};
/** In the order of the texts (owner, 2026-12-20: from `campaignRoster` – it was a slice of the texts by campaign, which
 * put the moths into the prairie). */
const roster = (c) => {
  const kinds = T.campaignRoster(c).foes;
  return Object.keys(en.foes).filter((k) => kinds.includes(k));
};
for (const [lang, t] of [['en', en], ['de', de]]) {
  const G = t.guide, pre = lang === 'de' ? '/de' : '';
  for (const c of CAMPAIGNS) {
    const campaign = t.campaigns[c], boss = t.campaignBosses[c], unlock = T.CAMPAIGN_DEFS[c].unlocks;
    const others = CAMPAIGNS.filter((o) => o !== c).map((o) => `<a href="${pre}/guide/${CAMPAIGN_SLUG[o]}/">${esc(t.campaigns[o])}</a>`).join(' · ');
    const body = [
      `<p>${esc(G.campaignText[c])}</p>`,
      `<section><h2>${esc(fill(G.bossHeading, { boss }))}</h2><div class="hero"><img src="/guide/img/${c}.jpg" alt="${esc(boss)}" width="240" height="192" style="width:min(240px,45%);height:auto;border-radius:8px"><p>${esc(t.bossTips[c])}</p></div>
<p>${esc(fill(G.unlocks, { boss, cloud: t.avatars[unlock] })).replace(esc(t.avatars[unlock]), `<a href="${pre}/weather-guide/${SLUG[unlock]}/">${esc(t.avatars[unlock])}</a>`)}</p></section>`,
      `<section><h2>${esc(G.foesHeading)}</h2><ul class="foes">${roster(c).map((k) => `<li>${foePic(k)}<p><b>${esc(t.foes[k].name)}</b><br>${esc(t.foes[k].tip)}</p></li>`).join('')}</ul></section>`,
      ((r) => `<section><h2>${esc(G.hardHeading)}</h2><ul class="foes">${r.hard.map((k) => `<li>${foePic(k)}<p><b>${esc(t.foes[k].name)}</b><br>${esc(t.foes[k].tip)}</p></li>`).join('')}</ul></section>`)(T.campaignRoster(c)),
      `<section><h2>${esc(G.midsHeading)}</h2><p>${esc(G.midsText)}</p></section>`,
      ((r) => r.mids.map((m) => `<section><h2>${esc(fill(G.midHeading, { name: t.mid.names[m.id] }))}</h2><ul class="foes"><li>${foePic(m.id)}<p>${esc(t.midTips[m.id])}</p></li>${m.parts.map((k) => `<li>${foePic(k)}<p><b>${esc(t.foes[k].name)}</b><br>${esc(t.foes[k].tip)}</p></li>`).join('')}</ul></section>`).join('')
        + (r.features.length ? `<section><h2>${esc(G.featuresHeading)}</h2><ul class="foes">${r.features.map((f) => `<li><p><b>${esc(t.features[f].name)}</b><br>${esc(t.features[f].tip)}</p></li>`).join('')}</ul></section>` : ''))(T.campaignRoster(c)),
      `<p>${esc(G.allCampaigns)}: ${others}</p>`,
    ].join('\n');
    weatherPage({
      lang, t, path: `guide/${CAMPAIGN_SLUG[c]}/`, title: fill(G.campaignTitle, { campaign }), desc: G.campaignText[c],
      h1: fill(G.campaignHeading, { campaign }), body, crumbs: ` › <a href="${pre}/guide/">${esc(G.title)}</a>`,
    });
  }
}

// the sitemap of every static page, with its English and German address (hreflang)
const alt = (e) => (e.de ? `<xhtml:link rel="alternate" hreflang="en" href="${e.en}"/><xhtml:link rel="alternate" hreflang="de" href="${e.de}"/><xhtml:link rel="alternate" hreflang="x-default" href="${e.en}"/>` : '');
writeFileSync(join(root, 'dist', 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemap.flatMap((e) => [e.en, e.de].filter(Boolean).map((loc) => `  <url><loc>${loc}</loc>${alt(e)}</url>`)).join('\n')}
</urlset>
`);
console.log(`prerendered ${pages.length} static pages, sitemap with ${sitemap.length * 2 - 1} addresses`);
