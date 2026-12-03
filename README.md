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

Status: project skeleton only – a title screen with language switch and an empty portrait play
field that scales to the screen. The game itself is not built yet.
