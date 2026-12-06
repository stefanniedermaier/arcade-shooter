# Changelog

## Unreleased

- QA tools in CI: knip (unused code and dependencies), Playwright + axe accessibility tests of all screens and the
  static legal pages, Vitest coverage, SonarQube Cloud scan (runs once the `SONAR_TOKEN` secret is set).

## 0.2.0 – first playtest release

- Six campaigns (City, Forest, Mountains, Ocean, Open-pit mine, Starry night) with their bosses, seven clouds and 49 cards.
- App shell: start, campaign and cloud choice, records with top-10 high scores, settings, your data (export / import / delete),
  about, imprint and privacy (in-app and as static pages), versioned save, remembered language.
- PWA: offline use, update prompt, install button, maskable icon.
- Accessibility options: reduce motion / flashing, stronger contrast, status markers.
- **Playtest panel** on the start screen: any cloud, campaign, section or boss, start cards, invulnerability, charged special.
  Playtest runs are never recorded. Build with `VITE_PLAYTEST=off` to hide it.
