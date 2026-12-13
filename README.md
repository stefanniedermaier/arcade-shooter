# Cumulo

A small cloud fights smog with weather: a vertical arcade shooter with roguelike runs, as a
free, offline-capable PWA. Concept and plans: [`plan/`](plan/README.md). Design sketches:
[`design/sketches/`](design/sketches/README.md).

Stack: Vue 3 (menus) + PixiJS (play field), TypeScript, Vite, vite-plugin-pwa, vue-i18n
(German / English), Vitest, ESLint.

```bash
npm install
npm run dev        # dev server, also reachable from a phone on the same network
npm run lint && npm run typecheck && npm test && npm run build
```

`npm run sprites` regenerates the sprite SVGs from the sketch generator (`scripts/sprites/`); it needs Playwright, which is not a project dependency (`npm i --no-save playwright`, or a global install found through `NODE_PATH`). The generated files are committed. The output is deterministic: every sprite has a fixed `seed` in `scripts/sprites/specs.js` and its own id counter, so a rerun without changes rewrites no file, and adding or removing a sprite leaves the others untouched.

`stress-test/` is the separate PixiJS performance test (see its README); it has its own
`package.json`.

## Deployment

GitHub Pages on the custom domain, built by `.github/workflows/deploy.yml` when a release tag
`v*` is pushed (or by hand from the Actions tab): the app at the site root, the stress test at
`/stress-test/`. One-time repository settings: *Pages → Source: GitHub Actions*, and in
*Settings → Environments → github-pages* allow deployments from `v*` tags.

```bash
git tag v0.1.0 && git push origin v0.1.0
```

Status: playable prototype with seven campaigns: the City (below), the **Prairie** ([plan 11](plan/11-prairie-campaign.md): monoculture plains on straw paper, dust fronts that swallow the cloud's shots until they are washed open, chaff swirls, fertiliser sacks that split, spray cans, field sprayers, crop dusters with a trail of poison mist, stubble fires, irrigation pivots, the Giant Combine boss – reel with rows of straw bales, unloading auger with a stream of grain, threshing drum behind its own dust; beating it unlocks the **tornado cloud** ([plan 10](plan/10-tornado-cloud.md)) whose funnel grows while the cloud stands still, the special *Superzelle* and four cards), the **Starry night** ([plan 08](plan/08-starry-night-campaign.md): light pollution over a hill village, searchlights that tint the cloud red until it is spotted, real constellations lit by switching off lamps, harmless moths, the Light Eater boss whose floodlight arms break and spray sparks before its billboard comes last; beating it unlocks the **aurora cloud** with a light curtain, the special *Sonnensturm* and three cards), the **Open-pit mine** ([plan 07](plan/07-open-pit-campaign.md): terraces, gusts that blow enemy shots sideways, coal lumps flung in arcs, blast charges, conveyor belts, the Bucket-Wheel Excavator boss with its cab last; beating it unlocks the **gust cloud** with a fan of gusts, the special *Orkan* and three cards), the **Ocean** ([plan 06](plan/06-ocean-campaign.md): the sea seen from above, no lightning, trapped animals to free, oil and plastic enemies, the Garbage Maelstrom boss in three phases – orbiting trash knots that freed animals ram, knots that surface where bubbles rise between rising oil rings, and an ember eye that sucks in animals; beating it unlocks the **swirl cloud** with swirl rings, the special *Wasserhose* and three cards), the **Mountains** ([plan 05](plan/05-mountain-campaign.md): snow and ice, enemies frozen in ice shells that only piercing shots and lightning crack at full damage, gondolas on cables, snow cannons, the soot yeti, the Smoke Dragon boss in three phases – a smoke coat on the wings that the wing beat blows off, a sweeping tail hit by washed snowballs, a throat that breathes in; beating it unlocks the **hail cloud** with piercing hailstones, the special *Blizzard* and three cards). The **Forest** ([plan 04](plan/04-forest-campaign.md): flowers that bloom when watered, ember sprites, matchsticks, disposable grills, glass shards, the Clear-Cutter boss, no lightning cards; beating it unlocks the **rainbow cloud** with a continuous beam, the special *Prisma* and three cards). A score is kept during a run; the device remembers which clouds have beaten which campaign and on which difficulty. Once every boss has fallen, the difficulty **Schwer** / *Hard* opens in the campaign choice: enemies fire a third more often, more small enemies, bosses take 1.5 times the damage and attack 15 % faster. The City campaign: Five sections (45–60 s each) with the City roster from
[plan 03](plan/03-city-campaign.md) – smog puff, soot flake, exhaust drone, plastic bag, plastic
bottle, smokestack and the oil drop elite – plus upgrade cards (one pick after every section
and after every elite), then the Factory Stack boss (one stack with side pipes as in the sketch, three phases, 2000 hits, most of them in phase 1; in phase 2 the stack is lidded and the pipe drones carry its health) whose defeat
unlocks the thundercell (remembered in `localStorage`). The rain cloud's special *Wolkenbruch* / Cloudburst (charges over time and by kills, button or Space,
faster and wider fire for 4 s) and three special cards exist. The start screen offers avatar choice: the thundercell (unlocked by the boss) fires chain lightning
(nearest target, then one jump, half damage per jump) with the special *Unwetter*, and has its own cards
(Chain Reaction, Flashover, Thunderclap). A settings panel on the start screen switches between touchpad and virtual joystick control (remembered on the device). The art follows the approved [design sketches](design/sketches/README.md): hatched coloured-pencil sprites as SVG files in `src/assets/sprites/` (two hatching variants each, swapped every 150 ms; three looks each for plastic bags and bottles; rain cloud and thundercell; shots with halos), the hatched dusk sky, the smog layer that thins out over the run, the skyline and the Factory Stack with its side pipes. The SVGs are rasterised at load time and packed into a few shared atlas textures. Lightning is drawn as one jagged arc with branches. The lowest fifth is darkened as the control zone. Statuses (wet, chilled, gusted) show as a tint on the enemy. The whole card pool of plan 02 for both avatars is in, including the six projectile cards (extra shot types on their own rhythm, two slots, three with Weather Front) and all eight synergies; the offer marks a card that completes a synergy. Damage and hit points use a ×10 scale (a drop does 10). Escape, P or the pause button pause the run. Not done yet: the hail cloud and the later campaigns (Mountains, Ocean, Open-pit mine, Starry night). Test aids: `?hitboxes=1` outlines all collision shapes; `?cards=sunBehind,whirlwind:3` starts a run with cards (test aid);  `?section=N` (1 to 6, 6 = boss)
starts there for testing; `?bossHp=0.3` starts the boss with that share of its hit points (to reach phases 2 and 3).
