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

Status: playable prototype with a complete first campaign. Five sections (45–60 s each) with the City roster from
[plan 03](plan/03-city-campaign.md) – smog puff, soot flake, exhaust drone, plastic bag, plastic
bottle, smokestack and the oil drop elite – plus nine upgrade cards (one pick after every section
and after every elite), then the Factory Stack boss (three chimneys, three phases) whose defeat
unlocks the thundercell (remembered in `localStorage`). The rain cloud's special *Wolkenbruch* / Cloudburst (charges over time and by kills, button or Space,
faster and wider fire for 4 s) and three special cards exist. The start screen offers avatar choice: the thundercell (unlocked by the boss) fires chain lightning
(nearest target, then two jumps, −20 % per jump) with the special *Unwetter*, and has its own cards
(Chain Reaction, Flashover, Thunderclap). A settings panel on the start screen switches between touchpad and virtual joystick control (remembered on the device). The art is a first pencil-style pass drawn in code (`src/game/art.ts`): hatched sprites with a crossed shadow hatching, light outlines, two hatching variants swapped every 150 ms, halos in the projectile's own shape, a hatched dusk sky with paper grain and a smog layer that thins out during a section. SVG sprite files, per-avatar looks and enemy variants are not done yet;  `?section=N` (1 to 6, 6 = boss)
starts there for testing.
