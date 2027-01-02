# Cumulo – Plans

**Cumulo – Clear Skies** – <https://cumulo.niedermaier.bayern/>. Repository: `arcade-shooter`.

A free, installable, offline-capable Progressive Web App: a vertical arcade shooter with
roguelike runs. No ads, no account, no tracking – progress is stored on the device only.
Fully independent of [Riddles](https://github.com/stefanniedermaier/riddles); the two apps may
link to each other, nothing more.

| #  | Plan                        | Status | Scope                                                        |
| -- | --------------------------- | ------ | ------------------------------------------------------------ |
| 01 | [Concept](01-concept.md)    | implemented | Setting, art style, controls, run structure, tech stack, open items |
| 02 | [Upgrade cards](02-upgrade-cards.md) | implemented | Card rules, status effects, card pool, shop, synergies |
| 03 | [City campaign](03-city-campaign.md) | implemented | Enemy roster, Factory Stack boss, section length and difficulty, projectile budget |
| 04 | [Forest campaign](04-forest-campaign.md) | implemented | No thundercell, bright palette, blooming flowers and evil enemies, Clear-Cutter boss, rainbow cloud unlock |
| 05 | [Mountain campaign](05-mountain-campaign.md) | implemented | Snow and ice, cold pale palette, soot and après-ski enemies, ice shells, Smoke Dragon boss, hail cloud unlock and its numbers and cards |
| 06 | [Ocean campaign](06-ocean-campaign.md) | implemented | Top-down sea on dark paper, animals to free and oil / plastic enemies, Garbage Maelstrom boss, Wirbelwolke unlock with its skills and cards |
| 07 | [Open-pit mine campaign](07-open-pit-campaign.md) | implemented | Side-view pit cross-section on brown-grey paper, gusts that drift enemy shots, coal / dust / machine enemies, Bucket-Wheel Excavator boss, Böenwolke unlock with its skills and cards |
| 08 | [Starry night campaign](08-starry-night-campaign.md) | implemented | Light pollution over a hill village, constellations, searchlights (seen / unseen), harmless moths, Light Eater boss, Polarlichtwolke unlock with its skills and cards |
| 09 | [App shell and compliance](09-app-shell-and-compliance.md) | implemented (open: CI tests, flash audit) | Menus, points and high scores, versioned save data with export / import, PWA hardening, imprint and privacy notice like Riddles, SEO, accessibility (WCAG for menus, game-accessibility options for play), subtitle (Clear Skies), wireframes of the main screens |
| 10 | [Tornado cloud](10-tornado-cloud.md) | implemented | Tornadowolke: a funnel that grows while the cloud stands still, Superzelle special, four avatar cards, synergies; unlocked by the prairie campaign (plan 11) |
| 11 | [Prairie campaign](11-prairie-campaign.md) | implemented | Monoculture plains on straw paper, dust fronts that swallow the cloud's shots, chemicals and machine enemies, Giant Combine boss with three phases, Tornadowolke unlock |
| 12 | [Mid-bosses](12-mid-bosses.md) | implemented | Three mid-bosses per campaign, one of them drawn per run (since 0.13.0), in a wave of its own between waves 3 and 4 (only on Schwer), unique attacks and looks, one or two phases, warnings for every line, coins and a sure rare card |
| 13 | [World tour (endless mode)](13-endless-mode.md) | implemented (lap 1 rebalanced in plan 16) | All seven worlds in a row with three waves, the mid-boss and the boss each, one difficulty, laps 2, 3, … with weather modifiers, overcharge cards, checkpoint, records |
| 14 | [Boss rush](14-boss-rush.md) | implemented | All mid-bosses, then all bosses; a start in the shop with 120 coins and two free rerolls, shops between fights, par times and a time bonus, harder passes with the build kept, checkpoint, records |
| 15 | [Hard-only enemies](15-hard-foes.md) | implemented | Two enemies of its own per campaign, only on *Schwer* and in the world tour from world 4: new mechanics (frozen shots, vines, reflections, frost, quakes, rails, motion sensor, swallowed shots …), no coins, not pushed, tips and guide entries |
| 16 | [Run balance](16-run-balance.md) | implemented | World tour and boss rush only: card places (tour 5 + 1 per boss, rush 4 + 1 per fight), selling for half, dearer levels, additive bonus pools, weaker sparks, Überladung capped at 5, fewer coins, coins left count as points, gentler tour health curve |
| 17 | [Achievements](17-achievements.md) | implemented | 44 achievements in six groups, 23 retroactive from the save, reported at the end of a run, an album of campaigns × clouds; key achievements or a number of achievements unlock the five newer clouds |
| 18 | [Blutschnee](18-blood-snow.md) | implemented | Cloud 9: *Blutflocken* in a narrow fan, rage from kills and boss phases (faster and piercing, weaker per hit), *Schliff* stacks, *Rote Lawine* special, cards, synergies |
| 19 | [Virga](19-virga.md) | implemented | Cloud 10: salvos of three big piercing drops that shrink and burst at 70 % of the field, leaving cold air (Fassung 2, 0.12.1), *Trockene Fallböe* special, cards, synergies |
| 20 | [Säurewolke](20-acid-cloud.md) | implemented (Fassung 2, 0.11.1) | Cloud 11: a narrow stream of *Ätzperlen* that lay *Zersetzt* (more damage from every source, slower fire) and dissolve enemy shots, *Säurenebel* special, cards incl. *Säurespritzer*, synergies |
| 21 | [Rostwolke](21-rust-cloud.md) | implemented (0.12.0) | Cloud 12: the Säurewolke's first version as a cloud of its own – *Rosttropfen* that slow enemy shots and gain stages, *Rostnebel* special, cards, synergies |
| 22 | [Mid-boss playbook](22-mid-boss-playbook.md) | in use; version 2 of Pechspinne and Grollhorn implemented (0.13.2) | Rules and target numbers for mid-bosses from feedback and measurements, steps for a new one, the reworked Pechspinne and Grollhorn |
| 23 | [Extrem](23-extreme.md) | implemented (0.14.0, 0.14.1) | Fourth difficulty after *Schwer*: two mid-bosses (after waves 2 and 4), twice as many small enemies that never fire, groups of them at bosses and mid-bosses, skull badge, second step of *Hart gesotten* |
| 24 | [Mammatuswolke](24-mammatus-cloud.md) | implemented (0.15.0) | Cloud 13: no attack of its own – three pouches fill, *Sackregen* empties every full one at once; near misses fill them, option to burst on its own, cards, synergies, cloud-specific card texts |
| 25 | [Risk cards](25-risk-cards.md) | implemented (cards 0.15.0, synergies 0.16.0) | Four cards whose risk lies in how one plays: *Tuchfühlung*, *Tiefflug*, *Überspannung*, *Kopfgeld*; a stronger *Hitzegewitter*; 13 synergies with risk cards |
| 26 | [Extra projectiles, pairs and the Flock Cloud](26-extra-projectiles.md) | implemented (0.16.0) | Six new extras so that every base attack can be taken, a ring of 14 synergies between two extras, and the *Schäfchenwolke*: no base attack, up to four little clouds that each carry an extra |
| 27 | [Marked target](27-marked-target.md) | implemented (0.16.0) | Thundercell: a tap on an enemy or boss part marks it, and every bolt strikes there first until it is beaten |
| 28 | [Randomizer](28-randomizer.md) | implemented (0.16.0) | Third run mode: ten *Extrem* waves with enemies of all campaigns, one more modifier per wave, mid-bosses by chance, a random boss; entered with tokens from campaign wins |

## Backlog

- **Rewards for beaten bosses** – partly answered by the achievements (plan 17, 2026-12-22): the cloud masteries are the album below, four achievements unlock clouds; further rewards are not decided (owner, 2026-12-22: none for now). Notes of 2026-12-10: The save keeps
  the first win per campaign and cloud since 2026-12-10 (`cleared`, also filled from older high scores), so rewards can be
  given retroactively. Ideas from the first draft (written for 6 campaigns × 7 clouds; now 7 × 8): a sticker album of campaigns × clouds; a full column (one cloud
  beats every campaign) could give a golden frame, a second look of the cloud, a chosen starting card or a harder
  master trial; a full row (one campaign with every cloud) could show the healed landscape in the menu, a boss
  sticker, a boss rush or a coin bonus; all of them a further cloud, an endless mode (now plan 13) or a closing sequence; a boss rush is plan 14.
