# Plan 01 – Concept

Status: implemented (the game follows it; later changes are in the other plans and the CHANGELOG) – the decisions below were taken in a question round with the project owner on
2026-12-03. Items marked *proposal* are suggestions that still need a decision (see
[§9 Open items](#9-open-items)).

## 1. Pitch

A small cloud fights smog and pollution with weather: rain, lightning, hail and rainbows.
The cloud drifts along the **top** of the screen, smog, smokestacks and drones rise from
below. Each campaign is one roguelike run; defeating its boss unlocks a new cloud with its
own weapon and special.

Why this setting: it stays clear of the military jet / spaceship look of the genre
(Sky Force, AirAttack), weather weapons give unusual upgrades, and the sky visibly gets
cleaner as the player progresses.

## 2. Setting and campaigns

| # | Campaign | Boss              | Unlocks             |
| - | -------- | ----------------- | ------------------- |
| 1 | City     | Factory Stack     | Thundercell         |
| 2 | Forest ([plan 04](04-forest-campaign.md)) | Clear-Cutter | Rainbow cloud |
| 3 | Ocean ([plan 06](06-ocean-campaign.md)) | Garbage Maelstrom | Wirbelwolke (proposal) |
| 4 | Mountains (snow and ice, [plan 05](05-mountain-campaign.md)) | Smoke Dragon | Hail cloud |
| 5 | Open-pit mine (gusts, [plan 07](07-open-pit-campaign.md)) | Bucket-Wheel Excavator | Böenwolke (proposal) |
| 6 | Starry night (light pollution, [plan 08](08-starry-night-campaign.md)) | Light Eater | Polarlichtwolke (proposal) |

All campaigns are **available from the start** (decided 2026-12-04); the numbers above are an
order of development, not of unlocking. An **endless mode** is planned for a later release.

Rejected alternatives (decision template, 10 settings): deep sea, insects, microcosm, dragons,
witch, origami, dandelion, dream guardian and a rhythm-based "sound world". The sound world
was dropped after checking music options: Spotify cannot be used (encrypted stream, audio
analysis endpoints deprecated since Nov 2024, login and network required).

## 3. Art style

- **Hatched coloured pencil on dark paper, with light outlines.** Darker and more serious
  than a cartoon look: dense diagonal pencil hatching, a crossed darker hatching on the shadow
  side, paper grain, thin slightly uneven outlines in a lighter tone of the object's colour.
- Mood: dusk indigo above a brown smog layer; the indigo hatching replaces the smog as the
  cloud cleans a section. Exception: the **Forest** campaign is drawn on warm cream paper with
  darker outlines, in a lighter palette – friendlier than the City, not cute ([plan 04 §2](04-forest-campaign.md#2-look-lighter-but-still-a-threat)).
- Hatching may slightly overshoot an object's outline in places, like real pencil work.
- No faces on the player clouds; every enemy has evil, glowing ember eye slits.
- A projectile's halo has the projectile's own shape (a blurred, enlarged copy), not a circle.
- Clouds have an opaque base under their hatching: nothing behind them shows through (e.g. the
  sun of *Sonne im Rücken* only peeks out at the edge).
- **Lightning** is always one continuous jagged arc from the cloud to its target (and on to the
  next target for chain lightning), with small side branches; without a target it ends in a
  spark at its end point. Inside the thundercell, lightning flickers at irregular intervals.
- **Hail and snow look clearly different:** hailstones are heavy, dense grey-blue lumps with a
  dark shadow side, a white glint and fall streaks; snowflakes are light, white line crystals.
- Plastic bags and plastic bottles come in several variants (bags: carrier bag, knotted bag,
  torn film; bottles: water bottle, ribbed soda bottle, handled jug).
- Readability: hatching has less contrast than flat fills, so every projectile gets a soft
  halo (cold blue for the player, ember orange for enemies). UI controls stay clean, not hatched.
- Two hatching variants per sprite, swapped every 150 ms ("boiling" lines like hand-drawn
  animation) – implemented.
- Implemented: lightning flickers inside the thundercell at irregular intervals (every 0.35–1.75 s
  for about 0.1 s).
- **Assets, mixed**: player clouds, enemies, bosses and backgrounds as SVG files, rasterised
  into texture atlases at load time (sharp on high-DPI screens). Projectiles, particles, glow
  and hit effects are drawn in code so upgrades can change colour, size and count.

## 4. Screen and controls

- **Portrait only.** Tablets and desktop show decorated side margins.
- **Inverted vertical layout:** the cloud starts in the upper part of the field and fires
  downwards; enemies enter from below. Since 2026-12-07 it may fly over the whole field (before: the upper half only),
  28 units from every edge.
- **No control zone any more** (2026-12-06): the whole field is visible; the finger can drag anywhere. The ground line stays
  where it was (playtest 7), so a thumb at the bottom still hides neither threats nor the city.
- **HUD:** top left a progress bar of the current wave with its number ("Welle 2/5"; in the boss fight the boss's health
  with its phase marks), the score below it. Top right the special as a round icon (the avatar's cloud) with a ring that
  fills as it charges, the pause button next to it.
- Tablets and desktop: the dusk sky and the skyline continue dimmed in the side margins, with a
  thin pencil line along the field's edges – implemented.
- Input anywhere on the field, selectable in the settings:
  - **Touchpad** (default): relative dragging – the cloud moves by the finger's delta.
  - **Virtual joystick.**
- **Fire:** continuous and automatic, no button and no finger needed (decided after the first
  playtest, 2026-12-03); a tap on the **special icon** at the top right, on the **big special
  button** at the bottom left (for the left thumb, added 2026-12-06), or a short tap on the
  cloud itself, triggers the charged weather special.
- **Hit feedback** (2026-12-07): every hit shows whether it did damage. Damage: the enemy flashes red for 0.1 s and a
  small burst of light rays appears where the shot struck (a boss zone lights up as a whole). An ice shell chips pale
  splinters. No damage (a lid, shield or veil stopped the shot, or the damage roll came up empty): only a dull grey ring.
  At most one mark per target every 0.1 s; with *reduce flashing* there is no red flash and the marks are fainter.
- Keyboard (desktop): arrow keys / WASD, Space for the special, Escape or P to pause –
  implemented. A pause button sits at the top right, next to the special icon; leaving the window pauses too.

## 5. Runs and progression

- **Run-based campaigns:** one campaign = one run of 5 sections + boss. Dying restarts the run.
- **One hit ends the run.** The cloud is drawn at a third of its first size and its hitbox is
  its drawn shape, a flat ellipse (decided after playtest 6; the first version had a tiny
  bullet-hell hitbox). No checkpoints, no shield
  cushioning by design – balancing happens in playtests.
- **Roguelike upgrades:** defeated enemies drop coins; after every section a **shop** sells cards
  for coins (plan 02 §9). Cards combine into synergies (e.g. rain + lightning = conductive drops).
- **Permanent progression: avatars only.** Each avatar has its own **base weapon and special**:

  The **rain cloud** is the starting avatar; the Factory Stack (City) unlocks the **thundercell**,
  the Clear-Cutter (Forest, [plan 04](04-forest-campaign.md)) the **rainbow cloud**, the Smoke Dragon
  (Mountains, [plan 05](05-mountain-campaign.md)) the **hail cloud**.

  | Avatar (proposal) | Base weapon              | Special (proposal) |
  | ----------------- | ------------------------ | ------------------ |
  | Rain cloud        | single drop stream (cards widen it) | downpour           |
  | Thundercell       | lightning chains to next target | thunderstorm |
  | Hail cloud        | hailstones pierce        | blizzard (slows)   |
  | Rainbow cloud     | continuous beam; since 2026-12-14 two: the rainbow arcs over the cloud (drawn in the beams' own colour bands) and each foot casts a beam straight down, each for 65 % of the damage (55 % until 2026-12-27) and at half strength on through the first enemy (plan 02 §8); Prisma fans out from each foot, 4 beams outwards (Spectrum 5), 35 % each | prism burst        |
  | Wirbelwolke (proposal, [plan 06](06-ocean-campaign.md)) | swirl rings that pull small enemies | waterspout |
  | Böenwolke (proposal, [plan 07](07-open-pit-campaign.md)) | short-range gust fan with knockback | hurricane |
  | Polarlichtwolke (proposal, [plan 08](08-starry-night-campaign.md)) | light curtain: area damage around the cloud | solar storm |

## 6. Sound

None in the first release – no music, no sound effects. May be added in a later release.

## 7. First release

~~One campaign (City, Factory Stack boss) and two avatars: the starting cloud and one unlock.~~
Changed 2026-12-04 (tentative): all six campaigns (plans 03–08) are finished first; the release
follows when they are done, with all seven clouds. See [plan 09 §11](09-app-shell-and-compliance.md#11-order-of-work).

## 8. Tech stack

Same tooling as Riddles, separate repository:

| Area      | Choice                                                                 |
| --------- | ---------------------------------------------------------------------- |
| Rendering | **PixiJS (WebGL)** for the play field; verified with a stress test (§11) |
| UI        | **Vue 3** for menus, avatar choice, card choice, settings, overlays     |
| Build     | TypeScript, Vite, vite-plugin-pwa (offline via Workbox precache)        |
| Quality   | Vitest, Playwright (+ axe), ESLint, knip, SonarQube Cloud              |
| Delivery  | CI and GitHub Pages deploy on release tags, like Riddles                |
| Languages | German and English (device language by default, English as fallback and for HTML / manifest / SEO, switchable) |
| Data      | `localStorage` only (avatars, settings, high scores); export/import as JSON ([plan 09](09-app-shell-and-compliance.md)) |
| Licence   | MIT; docs and code comments in English                                 |

## 9. Open items

Decisions for the owner (nothing is waiting in code):

1. ~~Subtitle of the game~~ – decided 2026-12-04: **Clear Skies** ("Cumulo – Clear Skies", [plan 09 §9](09-app-shell-and-compliance.md#9-subtitle--decided-clear-skies)).
2. Unlocks of the new campaigns (*proposal*): Ocean → *Wirbelwolke* ([plan 06](06-ocean-campaign.md)),
   open-pit mine → *Böenwolke* ([plan 07](07-open-pit-campaign.md)), starry night →
   *Polarlichtwolke* ([plan 08](08-starry-night-campaign.md)).
3. Data export/import as JSON – decided 2026-12-04: import replaces everything; points, high scores and records are planned too. See [plan 09](09-app-shell-and-compliance.md) §2–3.
4. Stress test on an iPhone and a run at lower render resolution (§11); the weaker phone is done.

Done:

- ~~Harbour campaign~~ – **dropped** (owner, 2026-12-04: too close to Ocean and City). Two new
  settings were chosen from ten proposals instead: the open-pit mine ([plan 07](07-open-pit-campaign.md))
  and the starry night ([plan 08](08-starry-night-campaign.md)). The Harbour's Oil Kraken boss and
  its open unlock go with it.

- ~~Which boss unlocks the hail cloud~~ – the Smoke Dragon of the Mountains campaign (owner's
  brief 2026-12-04, [plan 05](05-mountain-campaign.md)).
- ~~Exact weapons and specials~~ – the whole card pool of [plan 02](02-upgrade-cards.md) for the
  rain cloud and the thundercell is in the game.
- ~~Enemy roster of the City campaign and the Factory Stack phases~~ – in the game, see
  [plan 03](03-city-campaign.md).
- ~~Section length and difficulty curve~~ – in the game, tuned in playtests ([plan 03](03-city-campaign.md)).
- ~~Glossy design sketches~~ – done and approved, see [`design/sketches/`](../design/sketches/README.md).
- ~~PixiJS stress test on the owner's phones~~ – done for two phones, see [§11](#11-stress-test-result).

## 10. Name and domain

- Name: **Cumulo – Clear Skies** (subtitle decided 2026-12-04, same in German and English).
- Domain: **cumulo.niedermaier.bayern** (set up by the owner on 2026-12-03), the *custom
  domain* of GitHub Pages like Riddles: DNS `CNAME` record `cumulo` →
  `stefanniedermaier.github.io`, *Enforce HTTPS* and domain verification once DNS has
  propagated. The site is deployed via GitHub Actions, so the build needs **no `CNAME` file**.
- The repository keeps its name `arcade-shooter`.

## 11. Stress test result

Tool: [`stress-test/`](../stress-test/README.md), deployed via GitHub Pages. Target was 500+
projectiles plus particles at 60 fps. Every stage uses 2× as many particles as projectiles.

Samsung Galaxy S21 FE, 2026-12-03, native resolution (3×), WebGL. Highest passing stage is
60 fps with p95 ≈ 16.8 ms in all runs; every run fails at the next stage, 12000 projectiles
(+24000 particles).

| ParticleContainer | Paper grain | Blur on glow | Passed up to | At 12000 |
| ----------------- | ----------- | ------------ | ------------ | -------- |
| on                | on          | on           | 8000         | 56 fps, p95 33.3 ms |
| on                | on          | off          | 8000         | 50 fps, p95 33.4 ms |
| on                | off         | off          | 8000         | 50 fps, p95 33.4 ms |
| off (sprites)     | off         | off          | 8000         | 41 fps, p95 33.4 ms |

- The ceiling lies between 8000 and 12000 projectiles, at least 16× the target, and none of the
  toggles moves it. PixiJS (WebGL) stays the renderer.
- Paper grain and a blur filter on the glow layer cost nothing measurable; plain sprites are only
  somewhat slower than a ParticleContainer. The limit is probably fill rate at 3× resolution
  (not tested yet: runs at 1× and 2×).
- One earlier blur run reported a failure at 6000; it is not reproduced by the runs above and
  is treated as an outlier.
- Limits of the result: one fairly strong phone; game logic (collisions, lightning arcs, Vue
  overlay, SVG atlas rasterising) is not included.
- Still open: an iPhone, plus a run at lower render resolution.

Xiaomi Redmi Note 8 (M1906G7G, Snapdragon 665, 6 GB, Android 11), 2026-12-06, native
resolution (2.75×), WebGL, phone on the charger. Every run fails at the stage after the one
it passed.

| ParticleContainer | Paper grain | Blur on glow | Passed up to | Next stage |
| ----------------- | ----------- | ------------ | ------------ | ---------- |
| on                | on          | on           | 6000         | 8000: 53 fps |
| on                | on          | off          | 3000         | 4000: 42 fps |
| off (sprites)     | off         | off          | 3000         | 4000: 42 fps |
| off (sprites)     | on          | off          | 1500         | 2000: 53 fps |

- Even the worst run (sprites with paper grain) holds 1500 projectiles, 3× the target; a
  ParticleContainer gives 3000–6000 (6–12×). PixiJS stays the renderer on weaker phones too.
- The ceiling is roughly 2–4× lower than on the S21 FE. The game keeps the ParticleContainer
  for projectiles and particles.
- Paper grain costs something here: with plain sprites it halves the ceiling. With a
  ParticleContainer it did not.
- The blur run scoring best is noise (single runs, charging, heat), not a gain from blur. Blur
  does not limit the ceiling.
- **The game itself did not start on this phone** (2026-12-07), although the stress test ran. Likely cause: memory
  at the start. The game drew all 260 sprite SVGs of every campaign at once, at 3 pixels per unit (about 130 MB of
  canvases plus the atlas copies), which the stress test does not do. Now a run draws only its campaign's sprites,
  at 2 pixels per unit below 8 GB of reported memory, 4 at a time, freeing each canvas once it is packed (about
  20–27 MB). A start that still fails shows a message with *Reload* instead of a stuck loading screen.
  First try on the phone: the game started, but the backgrounds, the cloud and the drops were empty, the sprites drawn
  first. Chrome on Android keeps 2D canvases on the GPU and may drop their pixels under memory pressure; the old
  blank check had read every canvas back, which moved it to main memory, the new 64×64 check did not. Now every
  canvas is created with `willReadFrequently` (main memory), each sprite goes onto its atlas page right away, and all
  textures are uploaded to the GPU before the run starts.

