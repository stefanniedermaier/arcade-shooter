# Cumulo – Clear Skies

A small cloud fights pollution with weather: a vertical arcade shooter with roguelike runs, as a free,
offline-capable PWA – no ads, no account, no tracking. Live at <https://cumulo.niedermaier.bayern/>.

- Concept and plans: [`plan/`](plan/README.md) · design sketches: [`design/sketches/`](design/sketches/README.md)
- Changes per release: [`CHANGELOG.md`](CHANGELOG.md) (the in-app *What's new?* lines live in `src/releaseNotes.ts`)
- What the app stores on the device: [`docs/privacy.md`](docs/privacy.md)
- Licence: MIT ([`LICENSE`](LICENSE)). The build writes `licences.txt` with the licence texts of every package and
  font that ships with the app (`scripts/licences.mjs`); the in-app licence page links to it.

## The game

The cloud drifts along the top of the field and fires on its own; pollution rises from below. A run is one
campaign: five sections, each followed by the shop (coins buy upgrade cards; a cloud's base weapon and a
matching card complete a synergy), then the boss. On *Schwer* a mid-boss wave of its own comes between sections 3
and 4, on *Extrem* one after section 2 and one after section 4 – each one of the campaign's three mid-bosses, drawn at the start of the run (those never beaten first), each with its own attacks and phases ([plan 12](plan/12-mid-bosses.md)). Beating a boss unlocks a new cloud with its own weapon,
special and cards; every cloud may play every campaign.

| Campaign | Boss (mid-bosses) | Unlocks | Plan |
| --- | --- | --- | --- |
| City | Factory Stack (Stauwurm, Abrissbirne, Schraubstock) | Thundercell (*Unwetter*) | [03](plan/03-city-campaign.md) |
| Forest | Clear-Cutter (Borkenkäfer-Königin, Glutfuchs, Pechspinne) | Rainbow cloud (*Prisma*) | [04](plan/04-forest-campaign.md) |
| Mountains | Smoke Dragon (Pistenwalze, Lawinenkugel, Grollhorn) | Hail cloud (*Blizzard*) | [05](plan/05-mountain-campaign.md) |
| Ocean | Garbage Maelstrom (Geisternetz, Müllkrake, Dosenkrebs) | Swirl cloud (*Wasserhose*) | [06](plan/06-ocean-campaign.md) |
| Open-pit mine | Bucket-Wheel Excavator (Riesenbohrer, Sprengmeister, Förderturm) | Gust cloud (*Orkan*) | [07](plan/07-open-pit-campaign.md) |
| Starry night | Light Eater (Lasershow, Riesenrad, Neonschlange) | Aurora cloud (*Sonnensturm*) | [08](plan/08-starry-night-campaign.md) |
| Prairie | Giant Combine (Ballenpresse, Vogelscheuche, Sämaschine) | Tornado cloud (*Superzelle*) | [11](plan/11-prairie-campaign.md), [10](plan/10-tornado-cloud.md) |

The rain cloud (*Wolkenbruch*) is there from the start. **Achievements** (43, four of them with two steps that count one each: 47 in all; plan [17](plan/17-achievements.md)) unlock
six more: the blood snow cloud (*Rote Lawine*, [18](plan/18-blood-snow.md)), the virga cloud (*Trockene Fallböe*,
[19](plan/19-virga.md)), the acid cloud (*Säurenebel*, [20](plan/20-acid-cloud.md)), the
rust cloud (*Rostnebel*, [21](plan/21-rust-cloud.md)), the mammatus cloud, whose special (*Sackregen*, [24](plan/24-mammatus-cloud.md)) is its only
attack, and the flock cloud, which has no attack but its extra projectiles, each on a little cloud of its own (*Herdentrieb*, [26](plan/26-extra-projectiles.md)),
each by its key achievement or by 12, 18, 24, 30, 36 or 40 achievements in all. Cards and synergies: [plan 02](plan/02-upgrade-cards.md);
menus, save data, PWA, legal pages, SEO and accessibility: [plan 09](plan/09-app-shell-and-compliance.md).

**Difficulty** (chosen in the campaign choice, `src/game/difficulty.ts`): *Einfach* / Easy – enemies fire less
often, bosses have less health, more coins, and after a hit the wave can be retried as it stood when it began;
*Normal*; *Schwer* / Hard – opens once every boss has fallen on Normal: tougher enemies that fire more often, more
small enemies and 15 % more regular ones, a mid-boss wave after section 3, bosses with more health that attack faster; *Extrem* / Extreme – opens once every boss has
fallen on Schwer: the same with two mid-boss waves, after sections 2 and 4, and up to twice as many small enemies that never fire, at bosses too; the two hard-only enemies of a campaign come from section 1 on ([plan 23](plan/23-extreme.md)). The device remembers which cloud beat which campaign
on which difficulty.

**More modes** (on the start page under *Kampagnen*; the first two open once every campaign's boss has fallen, `src/game/modes.ts`): the **Weltreise** / world tour –
all seven worlds in a row, three waves, one of the three mid-bosses and the boss each (the next two laps bring the others), the build carried over, each world harder than the last; after the full pass
laps 2, 3, … get harder and bring weather modifiers ([plan 13](plan/13-endless-mode.md)). The **Bosskampf** / boss
rush – a start in the shop with 120 coins and two free rerolls, then seven mid-bosses (one of three per world, the others in the next two passes) and all bosses against the clock, and a harder pass with the same
build for whoever beats them all (1.5 times the boss health per pass, less pay, weather) ([plan 14](plan/14-boss-rush.md)). The **Randomizer** – ten waves on *Extrem* with the enemies of all
campaigns mixed, one more modifier with every wave, mid-bosses by chance and a random boss; entering costs 3 tokens, which campaign wins earn (Normal 1, Hard 3, Extreme 5) and the boss's fall gives back
([plan 28](plan/28-randomizer.md)). All three save a checkpoint after every shop.

Controls: drag anywhere or a virtual joystick (settings), keyboard (arrows / WASD, Space, Esc / P) or gamepad. With the thundercell a tap on an enemy or boss part (E, gamepad X) marks the target its bolts strike first ([plan 27](plan/27-marked-target.md)).

## Development

Stack: Vue 3 (menus) + PixiJS 8 (play field), TypeScript, Vite, vite-plugin-pwa, vue-i18n (German / English),
Vitest, ESLint.

```bash
npm install
npm run dev        # dev server, also reachable from a phone on the same network
npm run lint -- --max-warnings 0 && npm run typecheck && npm test && npm run build && npm run check-dist
```

CI (`.github/workflows/ci.yml`) runs the same checks on every pull request. `npm run build` also prerenders the
static pages for search engines and readers without JavaScript (`scripts/prerender.mjs`: imprint, privacy, the
game guide with one page per campaign, the Weather Guide with one page per cloud, the sitemap);
`npm run check-dist` checks meta data, JSON-LD, the legal pages and the sitemap of the build.

Art: hatched coloured-pencil sprites as SVG files in `src/assets/sprites/`, rasterised at load time into shared
atlas textures. `npm run sprites` regenerates them from the sketch generator (`scripts/sprites/`); `npm run icons`
and `npm run boss-portraits` build the app icons and the boss pictures. These scripts need Playwright, which is
not a project dependency (`npm i --no-save playwright`, or a global install found through `NODE_PATH`). The
generated files are committed, and the output is deterministic: every sprite has a fixed `seed` in
`scripts/sprites/specs.js`, so a rerun without changes rewrites no file.

### Test aids

| Address | Effect |
| --- | --- |
| `?debug=1` (or seven taps on the version in the footer) | shows the playtest panel: campaign, cloud, section, boss test level, invulnerable, cards |
| `?section=N` | starts at section N (1–5, 6 = the boss) |
| `?bossHp=0.3` | starts the boss with that share of its health (to reach later phases) |
| `?section=3&mid` | starts with the mid-boss wave (on any difficulty), `&mid=ferrisWheel` with that one (ids: `MID_KINDS`); `&midHp=0.4` starts it in its second phase |
| `?cards=sunBehind,whirlwind:3` | starts the run with these cards |
| `?mods=fog,thunder` | forces these weather modifiers in a world tour started from the playtest panel (mode, start world / fight and lap / pass are chosen there) |
| `?hitboxes=1` | outlines every collision circle |

`stress-test/` is the separate PixiJS performance test (see its README) with its own `package.json`.

## Deployment

GitHub Pages on the custom domain, built by `.github/workflows/deploy.yml` when a release tag `v*` is pushed (or
by hand from the Actions tab): the app at the site root, the stress test at `/stress-test/`. One-time repository
settings: *Pages → Source: GitHub Actions*, and in *Settings → Environments → github-pages* allow deployments from
`v*` tags.

```bash
git tag v0.8.0 && git push origin v0.8.0
```
