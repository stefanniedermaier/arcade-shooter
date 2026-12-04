# Plan 09 – App shell: UI, save data, PWA, privacy, imprint, SEO, accessibility (draft 1)

Status: draft for review, 2026-12-04. Covers everything around the play field: menus, save data
and its export / import ([plan 01 §9](01-concept.md#9-open-items), open item 3), the PWA,
the legal pages (Datenschutz, Impressum), SEO and accessibility. Everything marked *proposal*
needs a decision ([§9](#9-open-items)).

**Not legal advice.** §4 and §5 describe the usual reading of German law for a free hobby
site as of December 2026; the final texts should be checked with a generator for German legal
texts or a lawyer.

## 0. Starting point (code as of 2026-12-04)

| Area | Today | Gap |
| ---- | ----- | --- |
| Screens | One start screen (`App.vue`): avatar choice, Start, Boss test, settings toggle (input mode), language select. In the run: HUD, pause, card offer, end overlays (`PlayField.vue`). | No campaign choice, no statistics, no about / legal links; the boss test level is visible to every player. |
| Save data | Three loose `localStorage` keys: `cumulo.unlocked`, `cumulo.avatar`, `cumulo.input` (`save.ts`, `settings.ts`). | No version, no export / import, no statistics. The chosen **language is not remembered** (detected again on every start). |
| PWA | `vite-plugin-pwa`, `autoUpdate`, Workbox precache of js/css/html/svg/png, manifest with 192/512 icons, `display: fullscreen`, `orientation: portrait`. | Same PNG used as `any` and `maskable`; no Apple touch icon; no install button; an update can take over in the middle of a run; storage is not marked persistent. |
| Legal | – | No Datenschutz, no Impressum. |
| SEO | `<title>Cumulo</title>`, `lang="en"` fixed. | No description, canonical, Open Graph, structured data, robots.txt, sitemap; `/stress-test/` is indexable. |
| Accessibility | Buttons ≥ 44 px, `aria-pressed` on avatars, `aria-label` on pause; full keyboard play (arrows / WASD, Space, Esc / P). | `user-scalable=no` blocks zoom; `lang` does not follow the UI language; overlays are not dialogs (no focus handling); no reduced-motion / flash options. |

## 1. User interface

### 1.1 Screen map

```
Start ──┬── Play ──► Campaign choice* ──► Avatar choice ──► Run (HUD, pause, cards, end)
        ├── Statistics
        ├── Settings ──┬── Controls (touchpad / joystick, key help)
        │              ├── Language
        │              ├── Accessibility (§7.3)
        │              └── Save data (export, import, delete all – §2)
        └── About ─────┬── Version, "install app" (§3.3), link to Riddles
                       ├── Imprint · Privacy (static pages, §4, §5)
                       └── Licences (MIT + third-party)
* only once a second campaign exists
```

- **No router dependency** (*proposal*): screens stay a small state machine in `App.vue`
  (`screen: 'start' | 'settings' | …`), with `history.pushState` so the Android back
  button / browser back closes a sub-screen instead of leaving the app. The legal pages are
  separate static HTML files (§4.3), not Vue screens.
- **Footer on the start screen:** `Impressum · Datenschutz` always visible, small but readable
  (legal requirement "easily recognisable, directly reachable").
- **Boss test level** only with `?debug=1` (or in dev builds), like the other test aids.
- **Statistics** (*proposal*, small): runs started, bosses defeated per avatar, best kills per
  run, cards picked most often. Stored with the save data (§2), so they travel with an export.
- **Look:** UI stays clean, not hatched (plan 01 §3), but uses the game's palette; one shared
  set of CSS custom properties for colours, radii, spacing and focus ring. **No web fonts from
  third parties** (privacy, §5); if a display font is wanted for the title, self-host it as
  `woff2` (already in the precache glob).
- **Safe areas:** `viewport-fit=cover` is set, so menus and HUD need
  `padding: env(safe-area-inset-*)` (notch, home indicator).
- **Update notice** (§3.2) and **install button** (§3.3) are UI, too: a small toast on menu
  screens, never during a run.

### 1.2 Work items

1. Split `App.vue` into `StartScreen`, `SettingsScreen`, `AboutScreen`, `StatsScreen`
   components; keep `PlayField.vue` as is.
2. Remember the language (`settings.locale`, default: device language) and set
   `document.documentElement.lang` on every change (also an a11y and SEO item).
3. Move the boss test behind `?debug=1`.
4. Turn the in-run overlays (pause, card offer, end of run) into proper dialogs (§7.2).
5. Lazy-load `PlayField` (and with it PixiJS) with `defineAsyncComponent`, so the start screen
   paints before the ~0.5 MB renderer is parsed (helps PWA start and SEO, §6).

## 2. Save data, export and import

### 2.1 One versioned save

Replace the three loose keys by **one** key `cumulo.save` holding:

```jsonc
{
  "app": "cumulo",
  "version": 1,                       // schema version, for migrations
  "unlocked": ["thundercell"],        // rain cloud is implicit
  "selected": { "avatar": "thundercell", "campaign": "city" },
  "settings": { "input": "touchpad", "locale": "de", "a11y": { /* §7.3 */ } },
  "stats": { "runs": 12, "wins": { "rainCloud": 1 }, "bestKills": 412 }
}
```

- `src/game/save.ts` becomes the only module that touches `localStorage`: `load()`,
  `save(patch)`, `migrate(raw)`, `validate(raw)`. `settings.ts` keeps the joystick maths only.
- **Migration v0 → v1:** on first load, read the old keys, write `cumulo.save`, delete the old
  keys. Unit-tested.
- All values are **whitelisted** on load (known avatar ids, known input modes, numbers ≥ 0,
  capped). Unknown fields are dropped. A broken save falls back to defaults and never crashes.

### 2.2 Export

- Button *Spielstand exportieren* in Settings → Save data.
- File: `cumulo-spielstand-YYYY-MM-DD.json` = the save object plus `exportedAt` (ISO date)
  and the app version. Pretty-printed, so it can be read and edited.
- Delivery, in this order:
  1. **Web Share API with a file** (`navigator.canShare({ files })`) on phones – the only path
     that works reliably in an installed iOS PWA (save to Files, AirDrop, mail to oneself);
  2. download via `Blob` + `<a download>` on desktop and Android;
  3. fallback **"copy as text"** to the clipboard.

### 2.3 Import

- Button *Spielstand importieren*: `<input type="file" accept=".json,application/json">`,
  plus a *paste text* field as fallback (clipboard from another device).
- Steps: size limit (64 KB) → `JSON.parse` → `app === "cumulo"` → `migrate` (older versions;
  a **newer** version than the app knows is refused with "please update the app") →
  `validate` → **preview** ("2 clouds unlocked, 12 runs, language German") → confirm.
- Strategy (*proposal*): **replace**, not merge. Before replacing, the current save is kept
  under `cumulo.save.backup` and an *Undo import* button appears until the next run starts.
- No cheat protection: it is a single-player game without leaderboards; editing the JSON to
  unlock a cloud is accepted.

### 2.4 Why export matters (and storage persistence)

- Safari deletes script-written storage of **websites** after 7 days without a visit (ITP);
  installed home-screen apps are exempt. Players who play in the browser can lose their
  unlocks – export is their backup. The About / Save data screen says so in one sentence.
- Call `navigator.storage.persist()` once after the first unlock (Chromium grants it silently
  for installed PWAs); show the result in Save data ("Speicher dauerhaft: ja / nein").

### 2.5 Delete all data

Button *Alle Daten löschen* (with confirmation): removes `cumulo.*` keys, unregisters nothing
(the offline cache is not personal data). Also referenced from the privacy policy (§5).

### 2.6 Tests

Vitest: migration from the old keys, round trip export → import, rejection of foreign / too
large / newer / malformed files, whitelisting. Playwright: export download and import via file
chooser on the built app.

## 3. PWA

### 3.1 Manifest and icons

- Add `id: '/'`, `lang`, `dir: 'ltr'`, `categories: ['games']`, `scope: './'`.
- **Separate maskable icon** with the motif inside the 80 % safe zone (today the normal icon is
  reused and will be cropped on Android). Generate with `@vite-pwa/assets-generator` from
  `public/icon.svg`, which also yields `apple-touch-icon-180x180.png` and a favicon set.
- `screenshots` (one `narrow`, one `wide`) for the richer Android install dialog; can be made
  with the existing Playwright setup.
- iOS: `<link rel="apple-touch-icon">`, `apple-mobile-web-app-capable`,
  `apple-mobile-web-app-status-bar-style: black-translucent`, `apple-mobile-web-app-title`.
  iOS ignores `display: fullscreen` and shows `standalone`; add `display_override:
  ['fullscreen', 'standalone']` to state that explicitly.
- `orientation: 'portrait'` – see §7.1 (WCAG 1.3.4); *proposal*: drop the lock and letterbox
  the field in landscape, as on desktop.

### 3.2 Updates

- Today `autoUpdate` activates a new service worker immediately; old precached chunks are
  cleaned up, which can break a run that lazy-loads code (and §1.2 item 5 adds lazy loading).
- *Proposal:* `registerType: 'prompt'` with `virtual:pwa-register/vue`: when a new version is
  waiting, show a toast **on menu screens only** ("Neue Version – jetzt laden"); also apply it
  silently on the next cold start. Periodic update check every 60 min while the app is open.
- Show the app version (from `package.json`, injected via `define`) in About; bump it with the
  release tag.

### 3.3 Install

- Catch `beforeinstallprompt` (Chromium) and offer *App installieren* in About and as a one-time
  hint after the first finished run; never during a run.
- iOS / Firefox: short instructions instead ("Teilen → Zum Home-Bildschirm").
- Hide the hint when running installed (`matchMedia('(display-mode: standalone)')`).

### 3.4 Offline and quality

- Playwright test on the built app: load once, `context.setOffline(true)`, reload, start a run,
  reach the first card offer.
- Precache budget check in CI (fail when the precache grows beyond e.g. 3 MB).
- Lighthouse no longer has a PWA category; installability is checked with the Playwright test
  above plus Chrome DevTools → Application by hand before a release.
- Optional, later: Screen Wake Lock during a run (touch input keeps the screen on anyway;
  only needed for keyboard play on tablets).

## 4. Impressum (imprint)

### 4.1 Is one needed?

- **§ 5 DDG** (Digitale-Dienste-Gesetz, replaced the TMG in May 2024) applies to services
  "usually offered for remuneration". A free game without ads is arguably outside it.
- **§ 18 (1) MStV** (Medienstaatsvertrag) still requires **name and address** for every
  telemedia service that is not purely personal or family use – a public game is not.
- **Recommendation:** publish an Impressum. It costs one page and removes the risk of a
  warning letter (Abmahnung). If the owner already has one for `niedermaier.bayern` or Riddles,
  reuse the same text.

### 4.2 Content

- Full name, **ladungsfähige Anschrift** (street address, no PO box), e-mail address.
- "Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV" is only required for
  journalistic-editorial content – not needed for a game (*proposal*: leave out).
- Optional: note that the game is a free, non-commercial private project; link to the source
  code (MIT).
- Decision for the owner: publish the private home address or use a c/o address service
  (legally debated whether that is "ladungsfähig") – see §9.

### 4.3 Form and placement

- **Static pages** `impressum.html` and `datenschutz.html` (Vite multi-page build, same CSS
  tokens), *proposal*: German text binding, English summary underneath on the same page.
  Reasons: reachable and crawlable without JavaScript, readable offline (precached), linkable
  from Riddles and from other sites.
- Linked from the start-screen footer and from About – at most two clicks from anywhere
  outside a run.
- `noindex` is **not** set on these pages (they are harmless and support §6), *proposal*.

## 5. Datenschutz (privacy)

### 5.1 What actually happens with data

| Processing | Who | Data | Legal basis |
| ---------- | --- | ---- | ----------- |
| Hosting | GitHub Inc. (GitHub Pages), USA | IP address, time, URL, user agent in server logs | Art. 6 (1) (f) GDPR; transfer to the USA under the EU-US Data Privacy Framework (GitHub's certification to be checked when writing the text) |
| Save data | the player's device only | unlocks, settings, statistics in `localStorage`; app files in the service-worker cache | § 25 (2) No. 2 TDDDG (strictly necessary for the service the player asked for) – **no consent banner needed** |
| Export file | the player | the JSON file stays wherever the player saves or shares it | – |
| E-mail contact | the owner | sender address, content | Art. 6 (1) (b) / (f) GDPR |

- **No** cookies, analytics, tracking, ads, accounts, external fonts, CDNs or embeds. This must
  stay true; a CI check (*proposal*) fails the build when the built `index.html` / JS references
  an external origin other than the canonical domain.
- Links to Riddles or GitHub are plain links; nothing loads from there.

### 5.2 Content of the privacy policy

Controller (name, address, e-mail – same as Impressum) · hosting on GitHub Pages and its logs ·
local storage on the device (what, why, how to delete: in-app button §2.5 or browser
settings) · no cookies / tracking · export / import stays local · rights of the data subject
(Art. 15–21 GDPR) · right to lodge a complaint (for a private controller in Bavaria: the
**BayLDA**, Ansbach) · date of the version.

### 5.3 In the app

About → *Datenschutz* links to the static page; Settings → Save data shows one plain sentence:
"Alles bleibt auf diesem Gerät. Cumulo sendet keine Daten." – and the delete button.

## 6. SEO

Realistic goal: the game is found for its name (and the subtitle once chosen), links look good
when shared, and the legal pages are indexable. The play field is a canvas; there is little
text to rank, and that is fine.

- `index.html`: `lang` matching the default language (*proposal*: `de`), `title` "Cumulo –
  <subtitle>" (subtitle still open, plan 01 §9), `meta description` (~150 characters),
  `link rel="canonical" href="https://cumulo.niedermaier.bayern/"`.
- **Open Graph / Twitter:** `og:title`, `og:description`, `og:url`, `og:type=website`,
  `og:locale=de_DE` + `og:locale:alternate=en_GB`, `og:image` (1200×630 PNG, hatched key art
  from the sprites, absolute URL), `twitter:card=summary_large_image`.
- **Structured data:** JSON-LD `VideoGame` (+ `WebApplication`): name, description, genre
  "Shoot 'em up", `gamePlatform: "Web browser"`, `applicationCategory: "GameApplication"`,
  `operatingSystem: "Any"`, `offers.price: 0`, `inLanguage: ["de", "en"]`, author, URL.
- `<noscript>`: two sentences about the game plus links to Impressum and Datenschutz – this is
  also the text crawlers see first.
- `public/robots.txt` (allow all, `Disallow: /stress-test/`, sitemap URL) and
  `public/sitemap.xml` (index, impressum, datenschutz). `stress-test/index.html` gets
  `<meta name="robots" content="noindex">`.
- One URL serves both languages, so no `hreflang` (*proposal*; a `?lang=en` URL would need it).
- **Performance** (Core Web Vitals): start screen without PixiJS (§1.2 item 5), sprites only
  rasterised when a run starts, `fetchpriority` on nothing else. Target: LCP < 2.5 s on 4G.
- Google Search Console via DNS TXT verification (no meta tag in the page); links from Riddles
  and from `niedermaier.bayern`.

## 7. Accessibility

### 7.1 Is WCAG conformance sensible?

- **Legal obligation: none.** BITV 2.0 covers public bodies; the BFSG (since 28 June 2025)
  covers consumer services of businesses such as e-commerce – a free private game is not one.
- **Full WCAG 2.2 AA for the whole app is not possible:** a reflex shooter needs fast reactions
  and time pressure. WCAG itself has an exception for this (2.2.1 *real-time / essential*), but
  claiming conformance for the play field would be dishonest.
- **Recommendation – a split target:**
  1. **Menus, overlays, settings, legal pages: WCAG 2.2 level AA.** Achievable and testable.
  2. **Play field:** the WCAG criteria that do apply to games, above all **2.3.1 Three flashes**
     (a safety rule, also for games), plus the basic level of the
     [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/) and selected
     intermediate items.
  3. A short **"Barrierefreiheit"** section in About stating exactly this and the known limits.
- Already good: one-thumb play, automatic fire (no hold), full keyboard play, the run pauses
  for every card choice (no time pressure in menus), no sound (nothing to caption), blue vs.
  orange shots work for the common colour-vision deficiencies.

### 7.2 WCAG items for menus and overlays

| Criterion | Item |
| --------- | ---- |
| 1.4.4 Resize text, 1.4.10 Reflow | Remove `maximum-scale=1, user-scalable=no` from the viewport; zoom is prevented on the play field by `touch-action: none` alone. Menus work at 320 px width and 200 % text. |
| 1.3.4 Orientation | Menus and legal pages in both orientations; *proposal*: drop the manifest lock, letterbox the field in landscape (§3.1). |
| 3.1.1 / 3.1.2 Language | `<html lang>` follows the UI language (§1.2). |
| 2.4.7 / 2.4.11 / 2.4.13 Focus | Visible focus ring (`:focus-visible`, 2 px, ≥ 3:1), never hidden under the HUD. |
| 2.4.3 Focus order, 4.1.2 Name/role/value | Overlays as `<dialog>` (or `role="dialog" aria-modal`), focus moves to the first card / primary button, Esc closes pause, focus returns on close. Special button exposes its charge ("Wolkenbruch, 60 % geladen"). Card buttons read name, effect, level, rarity, synergy. |
| 4.1.3 Status messages | `aria-live="polite"` region for "Abschnitt geschafft", "Gewitterzelle freigeschaltet", import result. |
| 1.4.3 / 1.4.11 Contrast | Check all text and control borders against the palette; HUD text over the canvas gets a backing plate or outline. |
| 1.1.1 Non-text content | Canvas gets `role="img"` + `aria-label` ("Spielfeld"); card pictures stay `alt=""` (the name is text next to them). |
| 2.5.7 Dragging, 2.5.8 Target size | Menus need no dragging; all targets ≥ 24 px (today ≥ 44 px, keep it). Dragging in the play field is essential, with the keyboard as alternative. |

### 7.3 Game options (settings → accessibility)

| Option | Default | Notes |
| ------ | ------- | ----- |
| **Reduce flashing** | on if `prefers-reduced-motion` | Thundercell inner flicker, lightning arcs and hit flashes drawn without brightness jumps. Independently of the option, a **flash audit** (§7.4) keeps the default below 3 flashes/s. |
| **Reduce motion** | from `prefers-reduced-motion` | No shaking (boss collapse), slower hatching "boil" (e.g. 400 ms instead of 150 ms) or static. |
| **Game speed** (*proposal*) | 100 % | 100 / 85 / 70 %. Does not touch "one hit ends the run" (plan 02 §1); runs with reduced speed can be marked in statistics. Needs an owner decision (§9). |
| **Stronger contrast** | off | Brighter halos on enemy shots, outline around the player cloud's hitbox, darker background paper. |
| **Status markers** | off | Small symbols in addition to the colour tint for wet / chilled / gusted (1.4.1-style "not colour alone"). |
| **Key bindings** (later) | – | Remappable keys for movement, special and pause. |

### 7.4 Testing

- `@playwright/test` + `@axe-core/playwright` in CI (already named in plan 01 §8): start,
  settings, about, statistics, card offer, pause, end overlay, both legal pages – zero
  serious / critical violations.
- **Flash audit:** record 60 s of play with the thundercell and Unwetter (Playwright video),
  check with a photosensitivity analyser (e.g. PEAT or a frame-luminance script); fix before
  release.
- Manual before each release: keyboard-only run from start to card pick; TalkBack (Android)
  and VoiceOver (iOS) through menus and import / export; 200 % zoom on the start screen.

## 8. Order of work

| Step | Content | Depends on |
| ---- | ------- | ---------- |
| 1 | Versioned save module + migration, remember language, `html lang`, zoom unlocked, boss test behind `?debug` | – |
| 2 | Screen structure (Start / Settings / About / Stats), focus ring, overlays as dialogs, live region | 1 |
| 3 | Impressum + Datenschutz as static pages, footer links, *delete all data* | owner data (§9) |
| 4 | Export / import with preview, backup and undo; `storage.persist()` | 1, 2 |
| 5 | PWA: prompt updates, version display, icons / maskable / Apple meta, install button, offline test | 2 |
| 6 | SEO: meta, OG image, JSON-LD, noscript, robots / sitemap, stress test `noindex`, lazy PixiJS | 3 (legal pages in sitemap), subtitle |
| 7 | Accessibility options (§7.3), flash audit, axe in CI, "Barrierefreiheit" section | 2 |

Steps 1–3 should land before the first public release (`v0.1.0`): the legal pages are needed as
soon as the site is public.

## 9. Open items

Decisions for the owner:

1. **Impressum address:** private home address or a c/o service? Reuse an existing Impressum
   of `niedermaier.bayern` / Riddles?
2. **Default language** of `index.html`, manifest and meta tags: German (*proposal*) or English.
3. **Orientation:** drop the portrait lock and letterbox the field in landscape (*proposal*), or
   keep the lock (then WCAG 1.3.4 is knowingly not met in the installed app).
4. **Game speed option** (§7.3): allowed, and if so, are such runs marked?
5. **Import:** replace with undo (*proposal*) or merge (union of unlocks, maximum of stats)?
6. **Statistics:** which numbers are worth showing (§1.1)?
7. **Subtitle** (plan 01 §9 item 1) – needed for the title tag and the OG image.
8. Legal pages: German only, or German + English summary (*proposal*)?
