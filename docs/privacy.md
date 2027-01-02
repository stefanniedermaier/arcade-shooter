# Privacy: what Cumulo stores

Cumulo collects no personal data and sends none anywhere (plan 09 §6). Everything below stays in the
browser's `localStorage` on the player's device; the app files are cached by the service worker for
offline use. A unit test (`src/game/save.test.ts`) fails when the code uses a key that is not listed here.

| Key | Content |
| --- | ------- |
| `cumulo.save` | The versioned save: unlocked clouds, last chosen cloud, campaign and difficulty, settings (control, language, accessibility), the campaigns beaten per cloud and difficulty, totals, records and checkpoints of the World Tour, the Boss Rush and the Randomizer, its tokens, achievements with their dates and what they count |
| `cumulo.save.backup` | The save that an import replaced; kept until the next run starts (for *Undo import*) |
| `cumulo.unlocked`, `cumulo.avatar`, `cumulo.campaign`, `cumulo.input`, `cumulo.best.` | Loose keys of older versions; read once for the migration and then deleted |
| `cumulo.playtestStats` | Only after playtest runs: the balancing statistics of the last 20 test runs (damage, enemies, shop, no personal data), for *Export all runs* |
| `cumulo.seenVersion` | The app version whose *What's new* notes the player last closed, so the notes show once after an update |
| `cumulo.playtest` | Only in `sessionStorage`, gone when the app is closed: the hidden playtest panel was switched on (an older lasting copy in `localStorage` is deleted) |
| `cumulo.installLater` | Only in `sessionStorage`, gone when the tab is closed: the player tapped *Later* on the start screen's install box |

- **Export** creates a JSON file that only the player handles; **import** reads it locally.
- **Delete all data** (Settings → Your data) removes every `cumulo.*` key.
- Hosting: GitHub Pages (server logs at GitHub); no cookies, analytics, ads, accounts, external fonts or CDNs.
