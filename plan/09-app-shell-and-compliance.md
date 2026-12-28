# Plan 09 – App shell: UI, save data, PWA, privacy, imprint, SEO, accessibility (draft 3)

Status: **partly implemented** (see [§13](#13-implementation-notes)); draft 3, 2026-12-04 – the owner's decisions of 2026-12-04 are applied (see
[§10](#10-decisions-and-open-items)); wireframes of the main screens in [§12](#12-wireframes). Covers everything around the play field: menus, points and
high scores, save data and its export / import ([plan 01 §9](01-concept.md#9-open-items), open
item 3), the PWA, the legal pages (privacy notice, imprint), SEO, accessibility and proposals
for the subtitle (decided: **Clear Skies**). Everything still marked *proposal* needs a decision.

The legal pages follow **Riddles** (decided): same provider data, same structure, same way of
publishing. **Not legal advice** – the texts describe the usual reading of German law for a
free hobby site as of December 2026.

## 0. Starting point (code as of 2026-12-04)

| Area | Today | Gap |
| ---- | ----- | --- |
| Screens | One start screen (`App.vue`): avatar choice, Start, Boss test, settings toggle (input mode), language select. In the run: HUD (section, kills), pause, card offer, end overlays (`PlayField.vue`). | No campaign choice (decided order: Play → Choose campaign → Choose your cloud), no statistics, no about / legal links; the boss test level is visible to every player. |
| Score | Kills only. | No points, no high scores. |
| Save data | Three loose `localStorage` keys: `cumulo.unlocked`, `cumulo.avatar`, `cumulo.input` (`save.ts`, `settings.ts`). | No version, no export / import. The chosen **language is not remembered** (detected again on every start). |
| PWA | `vite-plugin-pwa`, `autoUpdate`, Workbox precache of js/css/html/svg/png, manifest with 192/512 icons, `display: fullscreen`, `orientation: portrait`. | Same PNG used as `any` and `maskable`; no Apple touch icon; no install button; an update can take over in the middle of a run; storage is not marked persistent. |
| Legal | – | No privacy notice, no imprint. |
| SEO | `<title>Cumulo</title>`, `lang="en"` fixed. | No description, canonical, Open Graph, structured data, robots.txt, sitemap; `/stress-test/` is indexable. |
| Accessibility | Buttons ≥ 44 px, `aria-pressed` on avatars, `aria-label` on pause; full keyboard play (arrows / WASD, Space, Esc / P). | `user-scalable=no` blocks zoom; `lang` does not follow the UI language; overlays are not dialogs (no focus handling); no reduced-motion / flash options. |

## 1. User interface

### 1.1 Screen map

Wireframes of these screens: [§12](#12-wireframes).

```
Start ──┬── Campaigns ──► Choose campaign ──► Choose your cloud ──► Loading ──► Run (HUD, pause, cards, end)
        ├── World tour / Boss rush (plans 13, 14) ──► Choose your cloud ──► Loading ──► Run
        ├── Records (points, high scores, unlocked avatars – §2)
        ├── Settings ──┬── Controls (touchpad / joystick, key help)
        │              ├── Language
        │              ├── Accessibility (§8.3)
        │              └── Your data (export, import, delete all – §3)
        └── About ─────┬── Version, "install app" (§4.3), link to Riddles
                       ├── Imprint · Privacy (§5, §6)
                       └── Licences (MIT + third-party)
```

- **No router dependency** (*proposal*): screens stay a small state machine in `App.vue`
  (`screen: 'start' | 'records' | 'settings' | 'about' | 'imprint' | 'privacy'`), with
  `history.pushState` so the Android back button / browser back closes a sub-screen instead
  of leaving the app. Imprint and privacy notice exist **twice** with the same texts: as
  in-app screens and as prerendered static pages (§5.3), like Riddles.
- **Footer on the start screen:** `Imprint · Privacy` always visible, small but readable.
- **Boss test level** only with `?debug=1` (or in dev builds), like the other test aids.
- **Look:** UI stays clean, not hatched (plan 01 §3), but uses the game's palette; one shared
  set of CSS custom properties for colours, radii, spacing and focus ring. **No web fonts from
  third parties** (privacy, §6); if a display font is wanted for the title, self-host it as
  `woff2` (already in the precache glob).
- **Safe areas:** `viewport-fit=cover` is set, so menus and HUD need
  `padding: env(safe-area-inset-*)` (notch, home indicator).
- **Update notice** (§4.2) and **install button** (§4.3) are UI, too: a small toast on menu
  screens, never during a run.
- **HUD in the run:** points instead of kills in the top left (`12 340`), the section next to it;
  a small "new high score" marker once the run's points pass the stored best.
- **Loading screen** (added 2026-12-06, `LoadingScreen.vue`): shown over the play field from the moment a run starts until the
  player starts it. The player's cloud shows its own attack
  (owner, 2026-12-24; `CloudAttack.vue`; still with reduced motion), a progress bar follows the sprites being drawn, and a
  tip card shows picture, name and a short hint for a random enemy of the section the run starts in (`tips.ts`; the boss in the
  boss fight). Once everything is drawn, a tap anywhere, the button, Enter or Space starts the run; until then the world does not
  move and input does not count. Texts in `foes` / `bossTips` (de, en), a test checks every enemy of every section has one.
- **End of run / boss defeated:** points, kills, section reached, rank in the high-score list
  ("2nd best run with the thundercell"), and any new unlock.

### 1.2 Work items

1. Split `App.vue` into `StartScreen`, `CampaignScreen`, `CloudScreen`, `RecordsScreen`, `SettingsScreen`, `AboutScreen`,
   `LegalScreen` components; keep `PlayField.vue` as is.
2. Remember the language (`settings.locale`, default: device language, fallback English) and
   set `document.documentElement.lang` on every change (also an a11y and SEO item).
3. Move the boss test behind `?debug=1`.
4. Turn the in-run overlays (pause, card offer, end of run) into proper dialogs (§8.2).
5. Lazy-load `PlayField` (and with it PixiJS) with `defineAsyncComponent`, so the start screen
   paints before the renderer is parsed (helps PWA start and SEO, §7).

## 2. Points, high scores and records

Decided: the records screen shows **points, high scores and unlocked avatars** (clouds).
Campaigns are not unlocked – all are playable from the start (plan 01 §2).

### 2.1 Points (accepted as starting values for playtests)

| Source | Points |
| ------ | ------ |
| Enemy destroyed | its HP in base-weapon hits × 10 (plan 03 §3): soot flake 10, smog puff 20, exhaust drone 20, plastic bag 30, plastic bottle 50, smokestack 120, oil drop (elite) 300 |
| Boss destroyed | 5000 (pipe drones of the Factory Stack: 50 each) |
| Section cleared | 250 × section number (250 … 1250) |
| Chain bonus | kills within 1 s of each other raise a multiplier by 0.1 per kill, up to ×2.0; it falls back to ×1.0 after 1.5 s without a kill. Shown next to the points. |

- Points are counted in the simulation (`sim.ts`), not in the view, so they are unit-tested
  and identical with and without rendering.
- Test aids (`?section`, `?cards`, `?bossHp`, boss test level) mark the run as a **test run**;
  test runs never enter the high-score list.
- Every later campaign gives its enemies points by the same rule (HP × 10), so lists are
  comparable across campaigns.

### 2.2 High scores

- **Top 10 per campaign and avatar** (City × rain cloud, City × thundercell, …), plus the overall
  best per campaign. Each entry: points, date, avatar, section reached (or "boss defeated"),
  kills, the cards picked (ids, for a small card row in the list).
- Local only – no online leaderboard (no backend, no accounts; plan README).

### 2.3 Records screen

- **High scores** per campaign, switchable by avatar.
- **Avatars:** unlocked ones with the boss that unlocked them and the date; locked ones greyed
  with the hint where to get them ("Defeat the Factory Stack").
- Small totals: runs played, bosses defeated, total points.

## 3. Save data, export and import

### 3.1 One versioned save

Replace the three loose keys by **one** key `cumulo.save` holding:

```jsonc
{
  "app": "cumulo",
  "version": 1,                         // schema version, for migrations
  "unlocked": { "thundercell": "2026-12-04" },   // rain cloud is implicit; value = unlock date
  "selected": { "avatar": "thundercell", "campaign": "city" },
  "settings": { "input": "touchpad", "locale": "en", "a11y": { /* §8.3 */ } },
  "highscores": { "city": { "rainCloud": [ { "points": 48210, "date": "2026-12-04",
      "reached": "boss", "kills": 412, "cards": ["heavyRain", "broadFront"] } ] } },
  "totals": { "runs": 12, "bossesDefeated": 1, "points": 301550 }
}
```

- `src/game/save.ts` becomes the only module that touches `localStorage`: `load()`,
  `save(patch)`, `migrate(raw)`, `validate(raw)`. `settings.ts` keeps the joystick maths only.
- **Migration v0 → v1:** on first load, read the old keys, write `cumulo.save`, delete the old
  keys (an avatar unlocked before v1 gets the migration date as unlock date). Unit-tested.
- All values are **whitelisted** on load (known avatar and campaign ids, known input modes,
  numbers ≥ 0 and capped, lists cut to 10). Unknown fields are dropped. A broken save falls back
  to defaults and never crashes.

### 3.2 Export

- Button *Export save* in Settings → Your data.
- File: `cumulo-save-YYYY-MM-DD.json` = the save object plus `exportedAt` (ISO date) and the
  app version. Pretty-printed, so it can be read.
- Delivery, in this order:
  1. **Web Share API with a file** (`navigator.canShare({ files })`) on phones – the only path
     that works reliably in an installed iOS PWA (save to Files, AirDrop, mail to oneself);
  2. download via `Blob` + `<a download>` on desktop and Android;
  3. fallback **"copy as text"** to the clipboard.

### 3.3 Import – replaces everything (decided)

- Button *Import save*: `<input type="file" accept=".json,application/json">`, plus a *paste
  text* field as fallback (clipboard from another device).
- Steps: size limit (64 KB) → `JSON.parse` → `app === "cumulo"` → `migrate` (older versions;
  a **newer** version than the app knows is refused with "please update the app") →
  `validate` → **preview** ("2 clouds unlocked, best 51 340 points (City)") →
  confirmation "This replaces all data on this device" → **complete replacement** of the save,
  settings included; the language switches to the imported one at once.
- Nothing is merged. As a safety net, the replaced save is kept under `cumulo.save.backup` until
  the next run starts, with an *Undo import* button on the Your-data screen.
- No cheat protection: single player, no online lists; an edited file is accepted if it passes
  validation.

### 3.4 Why export matters (and storage persistence)

- Safari deletes script-written storage of **websites** after 7 days without a visit (ITP);
  installed home-screen apps are exempt. Players who play in the browser can lose their
  unlocks and high scores – export is their backup. The Your-data screen says so in one sentence.
- Call `navigator.storage.persist()` once after the first finished run; show the result on the
  Your-data screen ("Storage kept permanently: yes / no").

### 3.5 Delete all data

Button *Delete all data* (with confirmation): removes all `cumulo.*` keys. The offline cache is
not personal data and stays. Referenced from the privacy notice (§6).

### 3.6 Tests

Vitest: migration from the old keys, round trip export → import, complete replacement (no
leftovers of the old save), rejection of foreign / too large / newer / malformed files,
whitelisting, high-score insertion and cut to 10, test runs not recorded. Playwright: export
download and import via file chooser on the built app.

## 4. PWA

### 4.1 Manifest and icons

- Add `id: '/'`, `lang: 'en'`, `dir: 'ltr'`, `categories: ['games']`, `scope: './'`; name and
  description in English (decided default language).
- **Separate maskable icon** with the motif inside the 80 % safe zone (today the normal icon is
  reused and will be cropped on Android). Generate with `@vite-pwa/assets-generator` from
  `public/icon.svg`, which also yields `apple-touch-icon-180x180.png` and a favicon set.
- `screenshots` (`form_factor: 'narrow'`, portrait) for the richer Android install dialog; made
  with Playwright.
- iOS: `<link rel="apple-touch-icon">`, `apple-mobile-web-app-capable`,
  `apple-mobile-web-app-status-bar-style: black-translucent`, `apple-mobile-web-app-title`.
  iOS ignores `display: fullscreen` and shows `standalone`; add `display_override:
  ['fullscreen', 'standalone']` to state that explicitly.
- `orientation: 'portrait'` **stays** (decided, see §8.1).

### 4.2 Updates

- Today `autoUpdate` activates a new service worker immediately; old precached chunks are
  cleaned up, which can break a run that lazy-loads code (and §1.2 item 5 adds lazy loading).
- `registerType: 'prompt'` with `virtual:pwa-register/vue`: when a new version is waiting, show
  a toast **on menu screens only** ("New version – reload"); also apply it silently on the next
  cold start. Periodic update check every 60 min while the app is open. (Riddles has the same
  in `src/core/update.ts` – reuse the approach.)
- Show the app version (from `package.json`, injected via `define`) in About; bump it with the
  release tag.
- Implemented (2026-12-06): Settings → *App* shows the version and a **Check for updates** button: it asks the server for a
  new service worker, waits until it is downloaded (at most 30 s) and then offers *Update now* (reload into the new
  version); otherwise "newest version", "no connection" or, without a service worker (dev server), "only in the
  published app".

Since 0.13.2 (owner, 2026-12-27) *What's new?* stands below the update button in the settings: the release notes of every version, as on the
About page.

### 4.3 Install

- Catch `beforeinstallprompt` (Chromium) and offer *Install app* in About and as a one-time
  hint after the first finished run; never during a run (Riddles: `src/core/install.ts`).
- iOS / Firefox: short instructions instead ("Share → Add to Home Screen").
- Hide the hint when running installed (`matchMedia('(display-mode: standalone)')`).
- Implemented (2026-12-06): the **start screen** shows an install box (*Install app* / *Later*) whenever the browser
  offers the install prompt, on iOS the Home Screen hint; *Later* hides it until the tab is closed
  (`sessionStorage`, `cumulo.installLater`). About keeps its button.

### 4.4 Offline and quality

- Playwright test on the built app: load once, `context.setOffline(true)`, reload, start a run,
  reach the first card offer.
- Precache budget check in CI (fail when the precache grows beyond e.g. 3 MB). The OG image
  (§7) is excluded from the precache.
- Lighthouse no longer has a PWA category; installability is checked with the Playwright test
  above plus Chrome DevTools → Application by hand before a release.

## 5. Imprint (decided: as in Riddles, private address)

### 5.1 Why

- § 5 DDG (Digitale-Dienste-Gesetz) applies to services usually offered for remuneration – a
  free game is arguably outside it; **§ 18 (1) MStV** still requires name and address for every
  telemedia service that is not purely personal or family use. Riddles publishes an imprint for
  the same reason; Cumulo does the same.

### 5.2 Content – the same as Riddles

- **Provider data in one place:** `src/legal.ts` with name, street, city, e-mail – the **same
  values as Riddles' `src/core/legal.ts`** (private address, decided), plus the repository URL
  of `arcade-shooter`. Imprint, privacy notice and the prerendered pages all read from it, so
  they can never differ.
- Sections as in Riddles: **Provider** (address block + "Cumulo is a private, non-commercial
  open-source project without advertising or paid features.") and **Contact** (e-mail is the
  quickest way; bug reports and suggestions welcome on the project page; link to the privacy
  notice).
- No "responsible for content under § 18 (2) MStV" (only for journalistic-editorial content).

### 5.3 Form and placement – bilingual (decided)

- Texts in `src/i18n/en.ts` and `de.ts` (`imprint.*`, `privacy.*`, keys as in Riddles), shown
  as in-app screens in the current language.
- **Prerendered static pages** after `vite build`, generated from the same i18n texts (small
  script like Riddles' `scripts/seo.ts` / `prerender.ts`, run with Node type stripping):

  | Page | English (default) | German |
  | ---- | ----------------- | ------ |
  | Imprint | `/imprint/` | `/de/imprint/` |
  | Privacy | `/privacy/` | `/de/privacy/` |

  Each page links to its other language (`hreflang`), back to the game and to the other legal
  page; they work without JavaScript, are precached for offline use and are listed in the
  sitemap. Same URL scheme as Riddles (`de/` prefix, same slugs).
- Linked from the start-screen footer and from About – at most two clicks from anywhere outside
  a run.

## 6. Privacy notice (decided: as in Riddles)

### 6.1 What actually happens with data

| Processing | Who | Data | Legal basis |
| ---------- | --- | ---- | ----------- |
| Hosting | GitHub Inc. (GitHub Pages), USA | IP address, time, URL, user agent in server logs | Art. 6 (1) (f) GDPR; transfer under the EU–US Data Privacy Framework and the standard contractual clauses (Art. 45, 46 GDPR) – same wording as Riddles |
| Save data | the player's device only | unlocked avatars, high scores, settings in `localStorage`; app files in the service-worker cache | § 25 (2) No. 2 TDDDG (strictly necessary for the service the player asked for) – **no consent banner** |
| Export file | the player | the JSON file stays wherever the player saves or shares it | – |
| E-mail contact | the provider | sender address, content | Art. 6 (1) (b) / (f) GDPR |

- **No** cookies, analytics, tracking, ads, accounts, external fonts, CDNs or embeds. This must
  stay true; a CI check fails the build when the built HTML / JS references an external origin
  (Riddles has `scripts/check-dist.mjs` and a CSP – reuse both ideas).

### 6.2 Sections – the same as Riddles, adapted

1. **In short** (highlighted box): Cumulo collects no personal data; no accounts, ads,
   analytics, tracking or cookies.
2. **What is stored – only on your device:** unlocked avatars, high scores
   and totals, settings (control, language, accessibility), the last app version; app files
   cached for offline use; § 25 (2) No. 2 TDDDG; stays until deleted.
3. **Hosting:** GitHub Pages text from Riddles, with link to the GitHub Privacy Statement.
4. **Backup files** (instead of Riddles' *Sharing*): export creates a file that only the player
   handles; import reads it locally; nothing is uploaded.
5. **Your control:** Settings → Your data: export, import (replaces everything), delete all;
   clearing site data or uninstalling removes everything as well.
6. **Your rights:** Art. 15–21 GDPR, complaint e.g. to the BayLDA.
7. **Right to object (Art. 21 GDPR)** as a separate, framed section (Art. 21 (4)).
8. **Responsible:** private, non-commercial open-source project; provider block (§5.2); link
   to the project page.

Also add a short `docs/privacy.md` in the repository, like Riddles, listing every `cumulo.*`
key; a unit test fails when `save.ts` uses a key that the document does not mention.

## 7. SEO

Realistic goal: the game is found for its name and subtitle, links look good when shared, the
legal pages are indexable. The play field is a canvas; there is little text to rank, and that
is fine. Default language **English** (decided); German only on the legal pages (*proposal*: a
German home page `/de/` like Riddles' phase 7 later, if Search Console shows German searches).

- `index.html`: `lang="en"`, `title` "Cumulo – Clear Skies" (§9), `meta description`
  (~150 characters, English), `link rel="canonical" href="https://cumulo.niedermaier.bayern/"`.
- **Open Graph / Twitter:** `og:title`, `og:description`, `og:url`, `og:type=website`,
  `og:locale=en_US` + `og:locale:alternate=de_DE`, `og:image` (1200×630 PNG with hatched key
  art from the sprites and the subtitle, made once with Playwright and committed, absolute URL),
  `twitter:card=summary_large_image`.
- **Structured data:** JSON-LD `VideoGame`: name, description, genre "Shoot 'em up",
  `gamePlatform: "Web browser"`, `applicationCategory: "GameApplication"`,
  `operatingSystem: "Any"`, `offers.price: 0`, `isAccessibleForFree: true`,
  `inLanguage: ["en", "de"]`, author, URL, image.
- **Static start content** inside `#app` (replaced when Vue mounts, as in Riddles): `h1`, one
  sentence, the campaigns as a short list, links to imprint and privacy. Same texts as the app –
  no hidden extra content.
- `public/robots.txt` (allow all, `Disallow: /stress-test/`, sitemap URL) and a generated
  `sitemap.xml` (home + the four legal pages with `hreflang` alternates; since 2026-12-10 written by
  `scripts/prerender.mjs` from every static page, the game guide and the Weather Guide included).
  `stress-test/index.html` gets `<meta name="robots" content="noindex">`.
- **Performance** (Core Web Vitals): start screen without PixiJS (§1.2 item 5), sprites only
  rasterised when a run starts. Target: LCP < 2.5 s on 4G.
- Google Search Console via DNS TXT verification; links from Riddles and from
  `niedermaier.bayern`.
- `scripts/check-dist.mjs` asserts title, description, canonical, `og:*`, valid JSON-LD and the
  static `h1` in `dist/index.html`.

## 8. Accessibility

### 8.1 Is WCAG conformance sensible?

- **Legal obligation: none.** BITV 2.0 covers public bodies; the BFSG (since 28 June 2025)
  covers consumer services of businesses such as e-commerce – a free private game is not one.
- **Full WCAG 2.2 AA for the whole app is not possible:** a reflex shooter needs fast reactions
  and time pressure (WCAG's own *real-time / essential* exceptions apply to the play field).
- **Target, split:**
  1. **Menus, overlays, settings, records, legal pages: WCAG 2.2 level AA**, with one known
     exception: **1.3.4 Orientation** is deliberately not met – the game is portrait only
     because a vertical shooter makes no sense in landscape (decided). The manifest lock stays.
  2. **Play field:** the WCAG criterion that applies to games as a safety rule – **2.3.1 Three
     flashes** – plus the basic level of the
     [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/) and selected
     intermediate items.
  3. A short **"Accessibility"** section in About stating exactly this and the known limits
     (portrait only, reaction game, no speed option).
- Already good: one-thumb play, automatic fire (no hold), full keyboard play, the run pauses for
  every card choice (no time pressure in menus), no sound (nothing to caption), blue vs. orange
  shots work for the common colour-vision deficiencies.

### 8.2 WCAG items for menus and overlays

| Criterion | Item |
| --------- | ---- |
| 1.4.4 Resize text, 1.4.10 Reflow | Remove `maximum-scale=1, user-scalable=no` from the viewport; zoom is prevented on the play field by `touch-action: none` alone. Menus work at 320 px width and 200 % text. |
| 1.3.4 Orientation | **Not met, deliberately** (§8.1); named in the accessibility section. |
| 3.1.1 / 3.1.2 Language | `<html lang>` follows the UI language (§1.2); legal pages carry their own `lang`. |
| 2.4.7 / 2.4.11 / 2.4.13 Focus | Visible focus ring (`:focus-visible`, 2 px, ≥ 3:1), never hidden under the HUD. |
| 2.4.3 Focus order, 4.1.2 Name/role/value | Overlays as `<dialog>` (or `role="dialog" aria-modal`), focus moves to the first card / primary button, Esc closes pause, focus returns on close. Special button exposes its charge ("Cloudburst, 60 % charged"). Card buttons read name, effect, level, rarity, synergy. High-score lists as real tables. |
| 4.1.3 Status messages | `aria-live="polite"` region for "Section cleared", "New high score", "Thundercell unlocked", import result. |
| 1.4.3 / 1.4.11 Contrast | Check all text and control borders against the palette; HUD text over the canvas gets a backing plate or outline. |
| 1.1.1 Non-text content | Canvas gets `role="img"` + `aria-label` ("Play field"); card pictures stay `alt=""` (the name is text next to them). |
| 2.5.7 Dragging, 2.5.8 Target size | Menus need no dragging; all targets ≥ 24 px (today ≥ 44 px, keep it). Dragging in the play field is essential, with the keyboard as alternative. |

### 8.3 Game options (settings → accessibility)

No game-speed option (decided) – "one hit ends the run" and the speed stay the same for
everyone, so high scores stay comparable.

| Option | Default | Notes |
| ------ | ------- | ----- |
| **Reduce flashing** | on if `prefers-reduced-motion` | Thundercell inner flicker, lightning arcs and hit flashes drawn without brightness jumps. Independently of the option, a **flash audit** (§8.4) keeps the default below 3 flashes/s. |
| **Reduce motion** | from `prefers-reduced-motion` | No shaking (boss collapse), slower hatching "boil" (e.g. 400 ms instead of 150 ms) or static. |
| **Stronger contrast** | off | Brighter halos on enemy shots, outline around the player cloud's hitbox, darker background paper. Purely visual – does not change hitboxes, so high scores stay comparable. |
| **Status markers** | off | Small symbols in addition to the colour tint for wet / chilled / gusted ("not colour alone"). |
| **Key bindings** (later) | – | Remappable keys for movement, special and pause. |

### 8.4 Testing

- `@playwright/test` + `@axe-core/playwright` in CI (already named in plan 01 §8): start,
  records, settings, your data, about, card offer, pause, end overlay, all four static legal
  pages – zero serious / critical violations.
- **Flash audit:** record 60 s of play with the thundercell and Unwetter (Playwright video),
  check with a photosensitivity analyser (e.g. PEAT or a frame-luminance script); fix before
  release.
- Manual before each release: keyboard-only run from start to card pick; TalkBack (Android)
  and VoiceOver (iOS) through menus, records and import / export; 200 % zoom on the start screen.

## 9. Subtitle – decided: Clear Skies

Plan 01 §10 asks for a subtitle that is the same in German and English. It should fit **all six
campaigns** – smog over the City, clear-cutting in the Forest, soot and ski crowds in the
Mountains, oil and plastic in the Ocean, coal dust in the open-pit mine, light pollution under
the starry night – not only the first. Their common thread: **weather fights back against
what people do to nature, and the sky gets clear again** (plan 01 §1: "the sky visibly gets
cleaner").

| # | Subtitle | Why | Concerns |
| - | -------- | --- | -------- |
| 1 | **Clear Skies** *(recommended)* | The goal of every campaign in two words, including the starry night (a dark, clear sky) and the visual mechanic of the cleaning sky; short, positive, works as an anglicism in German. | A common phrase – less distinctive in search; "Cumulo Clear Skies" together is distinctive enough. |
| 2 | **Weather Strikes Back** | Says the twist of the game: the weather is the hero, pollution the enemy; fits all six. | Long-ish; a German version ("Das Wetter schlägt zurück") would differ, so English only. |
| 3 | **Forecast: Clearing** | Weather-report tone, playful, positive; fits all six. | Colon in a subtitle after "Cumulo –" reads a little busy. |
| 4 | **Six Skies** | Names the structure: six campaigns, six different skies. | Ties the name to six; an endless mode or a seventh campaign would not fit. |
| 5 | **Smog Front** | Pun on *weather front* (and the card *Weather Front*). | Smog fits City, Mountains, mine – not Forest, Ocean, starry night. |
| 6 | **Rainmaker** | One word, active, about the starting cloud. | Thundercell, hail, rainbow, gust and aurora clouds are not rain; existing games and films share the title. |

**Decided (2026-12-04): Cumulo – Clear Skies.** The full name appears in the title tag, the
manifest (`name`; `short_name` stays "Cumulo"), the OG image, the start screen and About.

## 10. Decisions and open items

### 10.1 Decided by the owner (2026-12-04)

1. **Imprint and privacy notice like Riddles**, with the private address (same provider data).
2. **Default language English** (HTML, manifest, meta tags, fallback); German stays switchable.
3. **Portrait only**; WCAG 1.3.4 deliberately not met.
4. **No game-speed option.**
5. **Import replaces everything** (no merge).
6. **Records screen:** points, high scores and unlocked avatars ("unlocked campaigns" meant the
   clouds; campaigns stay open from the start).
7. **Subtitle: Clear Skies** (§9).
8. **Legal pages bilingual** (English and German).
9. **Points:** the numbers in §2.1 are accepted as starting values for playtests.
10. **Order after PLAY:** Choose campaign → Choose your cloud → run; the campaign choice is
    always shown, also with only one campaign (§12.2).
11. **No "coming later" placeholders:** only built campaigns are listed; all campaigns are
    finished before the release.

### 10.2 Open

1. German home page `/de/` for search (§7) – later, depending on Search Console?

## 11. Order of work

| Step | Content | Depends on |
| ---- | ------- | ---------- |
| 1 | Versioned save module + migration, remember language, `html lang`, zoom unlocked, boss test behind `?debug` | – |
| 2 | Points in the simulation, high scores, records screen, HUD points | 1 |
| 3 | Screen structure (Start / Records / Settings / About), focus ring, overlays as dialogs, live region | 1 |
| 4 | `src/legal.ts`, imprint + privacy notice (in-app, en + de), prerendered static pages, footer links, *delete all data*, `docs/privacy.md` | 3 |
| 5 | Export / import (replace, preview, undo), `storage.persist()` | 1, 3 |
| 6 | PWA: prompt updates, version display, icons / maskable / Apple meta, install button, offline test | 3 |
| 7 | SEO: meta, OG image, JSON-LD, static start content, robots / sitemap, stress test `noindex`, lazy PixiJS, `check-dist` | 4 |
| 8 | Accessibility options (§8.3), flash audit, axe in CI, accessibility section in About | 3 |

The release waits until all planned campaigns are finished (owner, 2026-12-04, tentative); the
app shell can be built in parallel with the campaigns. Steps 1, 3 and 4 should still land before
**any** public deploy (also a test tag on GitHub Pages): the legal pages are needed as soon as
the site is reachable.

## 12. Wireframes

Portrait phone, about 360 × 800 CSS px (frame = 38 characters wide). Structure only – colours,
hatching and exact spacing come from the CSS tokens (§1.1) and the design sketches. Texts in
English (default language); the German UI uses the same layout. `(…)` = picture or note,
`→` = opens a sub-screen, `↗` = external link. Every screen respects the safe areas, and every
control is at least 44 px high.

### 12.1 Start screen

```text
┌──────────────────────────────────────┐
│                                      │
│             C U M U L O              │
│             Clear Skies              │
│                                      │
│    (hatched rain cloud, drifting     │
│    over the dusk sky and skyline)    │
│                                      │
│   ┌──────────────────────────────┐   │
│   │             PLAY             │   │
│   └──────────────────────────────┘   │
│   ┌──────────────────────────────┐   │
│   │           Records            │   │
│   └──────────────────────────────┘   │
│   ┌──────────────────────────────┐   │
│   │           Settings           │   │
│   └──────────────────────────────┘   │
│   ┌──────────────────────────────┐   │
│   │            About             │   │
│   └──────────────────────────────┘   │
│                                      │
│   Best run: 48 210 · 2 of 2 clouds   │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ New version available   Reload × │ │
│ └──────────────────────────────────┘ │
│      Imprint · Privacy · v0.2.0      │
└──────────────────────────────────────┘
```

- The title area is the only decorated part: the hatched rain cloud (or the last chosen cloud)
  drifts slowly over the dusk sky; with *reduce motion* it stands still.
- **PLAY** is the primary button and gets the initial focus; Enter starts it.
- The summary line shows the best run and the unlocked clouds; it is hidden before the first run.
- The update toast appears only here and on the other menu screens (§4.2); the install hint
  (§4.3) uses the same toast after the first finished run.
- Footer: imprint and privacy are always visible (§5.3); the version links to About.

### 12.2 Campaign choice (after PLAY)

```text
┌──────────────────────────────────────┐
│ ← Back    Choose campaign            │
├──────────────────────────────────────┤
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ (dusk skyline, smog)             │ │
│ │ City                 last played │ │
│ │ Boss: Factory Stack              │ │
│ │ Best 51 340                      │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ (cream paper, trees)             │ │
│ │ Forest                           │ │
│ │ Boss: Clear-Cutter               │ │
│ │ Rain cloud only · no runs yet    │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ (dark sea from above)            │ │
│ │ Ocean                            │ │
│ │ Boss: Garbage Maelstrom          │ │
│ └──────────────────────────────────┘ │
│     … Mountains, Open-pit mine,      │
│        Starry night (scroll)         │
│                                      │
│ Tap a campaign to choose your cloud  │
└──────────────────────────────────────┘
```

- Always the first step after **PLAY** (decided 2026-12-04: *Play → Choose campaign → Choose
  your cloud*), also while only the City exists.
- All released campaigns are open from the start (plan 01 §2). Each card shows a small picture
  of the campaign's sky, the boss and the best score in it; restrictions ("Rain cloud only")
  are named. The campaign played last is marked and gets the initial focus.
- Tapping a card goes straight on to the cloud choice (§12.3) – no extra *Next* button.
- Only campaigns that are in the build are listed – no "coming later" placeholders. All six
  campaigns are being finished before the release (§11), so the list fills up during
  development; until then dev builds simply show fewer cards.

### 12.3 Cloud choice (after the campaign)

```text
┌──────────────────────────────────────┐
│ ← Back   Choose your cloud           │
│         City · Factory Stack         │
├──────────────────────────────────────┤
│                                      │
│ ┌────────────────┐ ┌────────────────┐│
│ │  (rain cloud)  │ │ (thundercell)  ││
│ │   Rain cloud   │ │  Thundercell   ││
│ │  ══selected══  │ │                ││
│ └────────────────┘ └────────────────┘│
│ ┌────────────────┐ ┌────────────────┐│
│ │  (grey, dim)   │ │  (grey, dim)   ││
│ │ Rainbow cloud  │ │   Hail cloud   ││
│ │ Locked: beat   │ │ Locked: beat   ││
│ │ Clear-Cutter   │ │ Smoke Dragon   ││
│ └────────────────┘ └────────────────┘│
├──────────────────────────────────────┤
│ Rain cloud                           │
│ Weapon   single drop stream,         │
│          widened by cards            │
│ Special  Cloudburst – faster and     │
│          wider fire for 4 s          │
│ Your best here   48 210              │
│                                      │
│   ┌──────────────────────────────┐   │
│   │          START RUN           │   │
│   └──────────────────────────────┘   │
└──────────────────────────────────────┘
```

- The line under the title names the chosen campaign and its boss; *Back* returns to the
  campaign choice (§12.2).
- A 2-column grid of cloud cards with the cloud's sprite; the selected one has a light frame and
  glow (today's `.avatar.selected`), `aria-pressed="true"`.
- Locked clouds are greyed with the boss that unlocks them. Only clouds whose campaign is in the
  build are shown (at release: all seven clouds of plan 01 §5).
- *Superseded 2026-12-09: every cloud may play every campaign.* In a campaign that limits the clouds (until then Forest and Ocean: no thundercell; night: no rainbow cloud), the others show
  "Not in this campaign" and cannot be selected; the allowed cloud is preselected.
- The detail panel shows base weapon, special and the best score with this cloud in this
  campaign; **START RUN** starts the run. Campaign and cloud are remembered
  (`selected.campaign`, `selected.avatar`) and preselected next time.

### 12.4 In the run – HUD

```text
┌──────────────────────────────────────┐
│ 48 210  ×1.4      Section 3   [ II ] │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░│░░░░░░│░░░░░░   │
│        (boss bar, boss only)         │
│                                      │
│             (rain cloud)             │
│                · · ·                 │
│                                      │
│                                      │
│     (play field: smog, enemies,      │
│      enemy shots ember orange,       │
│         own shots cold blue)         │
│                                      │
│                                      │
│                                      │
│ ─ ─ ─ ─ ─ ─ ─ (ground line) ─ ─ ─ ─ ─│
├──────────────────────────────────────┤
│       control zone (darkened)        │
│       drag anywhere / joystick       │
│                      ┌────────────┐  │
│                      │ Cloudburst │  │
│                      │ ████░░ 60% │  │
│                      └────────────┘  │
└──────────────────────────────────────┘
```

- Top left: points and the chain multiplier (§2.1; hidden at ×1.0); top right: section and
  pause button. The HUD text has a dark backing plate for contrast over the canvas.
- The boss bar with the phase marks (today's `.bossbar`) appears only in the boss fight.
- The control zone at the bottom stays as today; the special button shows its charge as a fill
  and as text for screen readers ("Cloudburst, 60 % charged").

### 12.5 Pause

```text
┌──────────────────────────────────────┐
│      (play field dimmed behind)      │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │              Paused              │ │
│ │   City · Section 3 · 21 740      │ │
│ │                                  │ │
│ │  ┌────────────────────────────┐  │ │
│ │  │          RESUME            │  │ │
│ │  └────────────────────────────┘  │ │
│ │  ┌────────────────────────────┐  │ │
│ │  │        Restart run         │  │ │
│ │  └────────────────────────────┘  │ │
│ │  ┌────────────────────────────┐  │ │
│ │  │        Quit to menu        │  │ │
│ │  └────────────────────────────┘  │ │
│ │                                  │ │
│ │  Your cards                      │ │
│ │  Heavy Rain ●●○  Broad Front ●○  │ │
│ │  Chilled ●       Sun Behind ●    │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

- A modal dialog: focus on **RESUME**, Esc / P resumes. *Restart run* and *Quit to menu* ask
  for nothing – a run is short – but quitting never saves a high score.
- *Your cards* lists the cards taken so far with their level pips, so the player can plan the
  next picks.

### 12.6 Card offer (after a section or an elite)

```text
┌──────────────────────────────────────┐
│           Section cleared            │
│             Pick a card              │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ (pic) Heavy Rain                 │ │
│ │       +20 % fire rate            │ │
│ │       ●●○ level 2/3 · common     │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ (pic) Chilled                    │ │
│ │       hits chill: enemies slower │ │
│ │       ●○ level 1/2 · rare        │ │
│ │       Completes synergy:         │ │
│ │       Freezing Rain              │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ (pic) Hail Shower                │ │
│ │       extra shot: hailstones     │ │
│ │       ● level 1/1 · epic         │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

- Three full-width card buttons, stacked (they fit in portrait at 200 % text with scrolling).
  Rarity shows as the frame colour **and** as text; a completed synergy as an extra line.
- Focus starts on the first card; arrow keys move between cards, Enter picks.

### 12.7 End of run (lost or boss defeated)

```text
┌──────────────────────────────────────┐
│                                      │
│        Factory Stack defeated        │
│                                      │
│              5 1 3 4 0               │
│                points                │
│                                      │
│     New high score – #1 with the     │
│        rain cloud in the City        │
│                                      │
│ Reached                         Boss │
│ Kills                            412 │
│ Cards                             11 │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ New cloud unlocked: Thundercell  │ │
│ │ (thundercell sprite)             │ │
│ └──────────────────────────────────┘ │
│                                      │
│   ┌──────────────────────────────┐   │
│   │          PLAY AGAIN          │   │
│   └──────────────────────────────┘   │
│   ┌──────────────────────────────┐   │
│   │         Choose cloud         │   │
│   └──────────────────────────────┘   │
│   ┌──────────────────────────────┐   │
│   │             Menu             │   │
│   └──────────────────────────────┘   │
└──────────────────────────────────────┘
```

- Lost: title "Run over", the section reached instead of "Boss". Won: the boss name.
- The points count up (instantly with *reduce motion*); the high-score line names the rank in the
  list of this campaign and cloud (§2.2) and is announced in the live region.
- The unlock box appears only when a new cloud was unlocked.
- **PLAY AGAIN** keeps campaign and cloud; *Choose cloud* opens §12.3 for the same campaign;
  *Menu* returns to the start screen.

### 12.8 Settings

```text
┌──────────────────────────────────────┐
│ ← Back        Settings               │
├──────────────────────────────────────┤
│ CONTROLS                             │
│ (•) Touchpad – drag anywhere         │
│ ( ) Virtual joystick                 │
│ Keyboard: arrows / WASD move,        │
│ Space special, Esc / P pause         │
│                                      │
│ LANGUAGE                             │
│ ┌──────────────────────────────┐     │
│ │ English                    ▾ │     │
│ └──────────────────────────────┘     │
│                                      │
│ ACCESSIBILITY                        │
│ Reduce flashing              [ on  ] │
│ Reduce motion                [ off ] │
│ Stronger contrast            [ off ] │
│ Status markers               [ off ] │
│ What works and known limits    →     │
│                                      │
│ YOUR DATA                            │
│ Export, import, delete all     →     │
└──────────────────────────────────────┘
```

- One scrolling page with four groups instead of sub-pages, so every option is one tap away;
  only *Your data* (§12.9) and the accessibility statement are sub-screens.
- Controls: radio group (today's fieldset), plus the keyboard help as text.
- Language: a native `<select>`; the change applies at once and sets `<html lang>`.
- Accessibility toggles are real switches (`role="switch"`, `aria-checked`), defaults from
  `prefers-reduced-motion` (§8.3).
- Settings are not reachable from the pause dialog (*proposal*): a run keeps its input mode,
  which keeps the run simple.

### 12.9 Your data

```text
┌──────────────────────────────────────┐
│ ← Back       Your data               │
├──────────────────────────────────────┤
│ Everything stays on this device.     │
│ Cumulo sends no data.                │
│                                      │
│ Storage kept permanently         yes │
│                                      │
│ Browsers (e.g. Safari) may delete    │
│ website data after 7 days without    │
│ a visit. Export a backup now and     │
│ then, or install the app.            │
│                                      │
│   ┌──────────────────────────────┐   │
│   │         Export save          │   │
│   └──────────────────────────────┘   │
│   ┌──────────────────────────────┐   │
│   │         Import save          │   │
│   └──────────────────────────────┘   │
│   ┌──────────────────────────────┐   │
│   │         Undo import          │   │
│   └──────────────────────────────┘   │
│   (only until the next run starts)   │
│                                      │
│   ┌──────────────────────────────┐   │
│   │       Delete all data        │   │
│   └──────────────────────────────┘   │
│      (red outline, asks first)       │
└──────────────────────────────────────┘
```

- The privacy promise in one sentence at the top, then the persistence status (§3.4).
- *Undo import* is only shown while a backup from the last import exists (§3.3).
- *Delete all data* has a red outline and opens a confirmation dialog like §12.10.

### 12.10 Import preview

```text
┌──────────────────────────────────────┐
│      (Your data dimmed behind)       │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ Import save?                     │ │
│ │                                  │ │
│ │ cumulo-save-2026-12-04.json      │ │
│ │ exported 4 Dec 2026, v0.2.0      │ │
│ │                                  │ │
│ │ • Clouds: Rain cloud, Thundercell│ │
│ │ • Best: 51 340 (City)            │ │
│ │ • 12 runs · language German      │ │
│ │                                  │ │
│ │ This replaces ALL data on this   │ │
│ │ device: clouds, high scores and  │ │
│ │ settings.                        │ │
│ │                                  │ │
│ │  ┌────────────┐  ┌────────────┐  │ │
│ │  │  Cancel    │  │  Replace   │  │ │
│ │  └────────────┘  └────────────┘  │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

- Opens after the file (or pasted text) passed validation (§3.3). A file that fails shows the
  reason instead ("Not a Cumulo save", "Made by a newer version – please update").
- Focus starts on **Cancel**; *Replace* replaces everything at once and closes the dialog with
  a short confirmation in the live region.

### 12.11 Records

```text
┌──────────────────────────────────────┐
│ ← Back        Records                │
├──────────────────────────────────────┤
│ ┌──────────┐                         │
│ │ City   ▾ │  campaign               │
│ └──────────┘                         │
│ [Rain cloud] [Thundercell]           │
│                                      │
│  #   Points  Reached  Date           │
│  1   51 340  Boss     04.12.2026     │
│  2   48 210  Boss     04.12.2026     │
│  3   31 990  S5       03.12.2026     │
│  …   (top 10)                        │
├──────────────────────────────────────┤
│ CLOUDS                               │
│ Rain cloud     from the start        │
│ Thundercell    Factory Stack,        │
│                04.12.2026            │
│ Rainbow cloud  locked – beat the     │
│                Clear-Cutter          │
├──────────────────────────────────────┤
│ TOTALS                               │
│ Runs 12 · Bosses 1 · 301 550 pts     │
└──────────────────────────────────────┘
```

- Campaign picker (only from the second campaign on) and avatar tabs (`role="tablist"`) above a
  real `<table>` of the top 10 (§2.2); tapping a row shows the cards of that run.
- *Clouds*: unlocked with boss and date, locked with the boss that unlocks them – the same
  wording as on the avatar choice.
- Empty state before the first run: "No runs yet – your best runs will appear here."

### 12.12 About

```text
┌──────────────────────────────────────┐
│ ← Back         About                 │
├──────────────────────────────────────┤
│                                      │
│         Cumulo – Clear Skies         │
│            Version 0.2.0             │
│                                      │
│ A small cloud fights pollution with  │
│ weather. Free, no ads, no tracking,  │
│ works offline.                       │
│                                      │
│   ┌──────────────────────────────┐   │
│   │         Install app          │   │
│   └──────────────────────────────┘   │
│     (hidden when installed; iOS:     │
│    "Share → Add to Home Screen")     │
│                                      │
│ Accessibility                  →     │
│ Imprint                        →     │
│ Privacy                        →     │
│ Licences                       →     │
│ Source code on GitHub          ↗     │
│ Riddles – puzzles, same author ↗     │
└──────────────────────────────────────┘
```

- *Install app* appears only when the browser offers installation (§4.3) and the app is not
  installed; on iOS it opens the short instructions instead.
- *Accessibility* opens the short statement (§8.1): what works, the known limits (portrait only,
  reaction game).
- *Licences*: MIT for Cumulo plus the licences of PixiJS, Vue and vue-i18n.

### 12.13 Legal pages (privacy notice; imprint likewise)

```text
┌──────────────────────────────────────┐
│ ← Back        Privacy                │
├──────────────────────────────────────┤
│ ┃ In short                           │
│ ┃ Cumulo collects no personal data.  │
│ ┃ No accounts, ads, analytics,       │
│ ┃ tracking or cookies.               │
│                                      │
│ WHAT IS STORED – ONLY ON YOUR DEVICE │
│ Clouds, high scores, settings …      │
│                                      │
│ HOSTING                              │
│ GitHub Pages (GitHub, Inc., USA) …   │
│ GitHub Privacy Statement ↗           │
│                                      │
│ BACKUP FILES · YOUR CONTROL ·        │
│ YOUR RIGHTS                          │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ Right to object (Art. 21 GDPR)   │ │
│ │ …                                │ │
│ └──────────────────────────────────┘ │
│                                      │
│ RESPONSIBLE                          │
│ Name · street · city · Germany       │
│ e-mail                (src/legal.ts) │
├──────────────────────────────────────┤
│ Deutsch · Imprint · Back to game     │
└──────────────────────────────────────┘
```

- In the app a sub-screen with the back link; as a static page (§5.3) the same body with a small
  header "Cumulo – Clear Skies" and a link back to the game instead of *Back*.
- Section order and the framed *right to object* box as in Riddles (§6.2). The imprint has the
  sections *Provider* (address block from `src/legal.ts`) and *Contact*.
- Footer: the other language (`hreflang`), the other legal page, back to the game.

## 13. Implementation notes

Status: implemented except the items listed under *Not done*.

- **Save** (`src/game/save.ts`): one versioned key `cumulo.save` with whitelisting, migration of the old loose keys, locale and
  accessibility settings, top-10 high scores per campaign and cloud, totals, export file, import with preview (replaces everything,
  backup + undo until the next run starts), delete all. `settings.ts` only keeps the joystick maths. `docs/privacy.md` lists every key;
  a test fails when the code uses an unlisted one.
- **Screens** (`src/App.vue`, `src/screens/`): Start → Campaign → Cloud → Run; Records, Settings, Your data, About, Imprint,
  Privacy, Accessibility, Licences; back button / browser back via `history.pushState`. `PlayField` (PixiJS) is lazy-loaded.
  In-run overlays are `role="dialog"` with focus on the first button and a polite live region.
- **Playtest** (hidden since 2026-12-10: `?debug=1` or `?playtest` shows it, and seven taps on the version in the start page's footer switch it on or off for this device; `PlaytestScreen.vue`): any campaign, any cloud (also locked ones; the campaign's own
  restriction still applies), start at any section or the boss, the boss test level, start cards with levels, *cannot be hit*,
  *special always charged*. Playtest runs, `?section=` / `?cards=` runs and the boss test are never recorded and unlock nothing.
- **Playtest statistics** (`src/game/runStats.ts`, `RunStatsPanel.vue`): a test run (as above) carries a log on its world
  (`World.log`; a normal run has none and pays nothing). It collects damage by source (drops, hail, flakes, drizzle, gusts,
  lightning, beams, rings, curtain, sparks, Sun Behind, whirlwind, Gale Warning, Heat Storm, Afterimage: dealt, rolled, hits,
  empty rolls, overkill, ice, boss, missed shots), per enemy kind spawned / defeated / saved / escaped, the average lifetime from
  first being visible and the damage taken, per section time, damage, DPS, kills and coins, every shop visit (purchases with
  rarity, price and level, rerolls and their cost, locks, coins before and after), coins dropped / collected / expired / spent,
  specials used, the cause of death and the cards at the end. After the run *Statistics* shows it; it exports as JSON (file or
  clipboard). The last 20 test runs are kept in `cumulo.playtestStats` and export together.
- **Language** is remembered and sets `<html lang>`; zoom is no longer blocked.
- **Legal:** provider data in `src/legal.ts` (same values as Riddles); imprint and privacy in-app and as prerendered static pages
  (`scripts/prerender.mjs` → `/imprint/`, `/privacy/`, `/de/imprint/`, `/de/privacy/`, with `hreflang`, listed in the sitemap).
  Hosting, rights and objection texts are taken from Riddles.
- **PWA:** `registerType: 'prompt'` (update toast on the start screen only, hourly check), install button / iOS hint in About,
  separate maskable icon, Apple touch icon, `display_override`, manifest `id`, `lang`, `categories`.
- **SEO:** title, description, canonical, Open Graph with `og-image.png` (not precached), JSON-LD, static start content,
  `robots.txt`, `sitemap.xml`, `noindex` on the stress test; `npm run check-dist` (run after `npm run build`) asserts all of it.
- **Accessibility options:** *Reduce motion* and *Reduce flashing* (no thundercell flicker, dimmer arcs, steady red at night),
  *Stronger contrast* (outlines around the cloud's hitbox and enemy shots), *Status markers* (small symbols for wet / chilled / gusted).

Not done: the offline Playwright test and axe tests in CI, the flash audit, a precache budget (it is about 7.6 MB because of the
sprite SVGs, far above the 3 MB of §4.4), static pages in the precache, a card-detail panel on the cloud choice, the
screenshots in the manifest, the German home page `/de/`.
