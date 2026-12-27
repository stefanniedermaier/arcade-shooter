# 21 – Rostwolke / Rust Cloud

Status: **implemented** in 0.12.0 (owner, 2026-12-24: keep the rebuilt Säurewolke and bring its first version back; of the
proposals – a cloud of its own or a switch – the owner took the cloud, its name, the two fixes and the unlock as proposed).

## 1. Idea

The first Säurewolke (0.11.0, plan 20 Fassung 1) under a new name. Its drops fly **through** enemy shots, slow them and
grow stronger with each. The cloud asks: **do I rain where the shots are, or where the enemies are?** The best drop has
crossed the volley first. A switch on the Säurewolke was turned down: both versions would share card ids, records and
achievements.

## 2. What changed against the first version

| Old problem | Now |
| --- | --- |
| Too close to the rain cloud | one drop a volley instead of two, 35 % larger, 25 % faster; a rust cloud with a flatter outline |
| Slowed shots clogged the field | at least 50 % speed (was 35 %); the third hit dissolves a shot; the rust lasts 2.5 s, then the shot flies on at full speed (0.12.0: it was gone after 3 s) |
| 0.12.0: fire rate wiped the field (owner, 2026-12-25) | a hit counts towards dissolving a shot at most every 0.4 s (`RUST_GAP`) |

## 3. Look

- Cloud `rustCloud` (seed 234): broad and flat, rust tones, olive patches, rust runs below. Drop `rustDrop` (seed 232):
  a blunt, jagged, pitted clot with trailing flakes, pale, tinted by stage from copper to dark red (`RUST_TINT`; no green, that is the
  Säurewolke's) and drawn 8 % larger per stage.
- A slowed shot is a dull rust brown with a bright copper rim that fades (`RUST_RIM`); the rim is gone when the rust flakes off (the shot itself never fades: it stays dangerous).
- *Rostnebel*: brown hatched puffs (`fogPuff`, seed 235) sink from the top with tumbling flakes, behind everything that
  plays; every enemy shot turns rust brown while it lasts.
- Contrast (2026-12-24): at least 3:1 against the paper in every campaign, by the fill or the rim. The clots have a
  rim (`CLOT_EDGE`) and darker tones on light paper. Copper and orange stay close to the common orange enemy shots in hue;
  rim, size, jagged outline and trailing flakes tell them apart.

## 4. Numbers (`sim.ts`, `RUST_…`)

| | |
| --- | --- |
| *Rosttropfen* | 0.85 of a drop's damage, +40 % per stage, up to 4 stages; no pierce |
| Slowing | ×0.65 per hit, floor 0.5; dissolved on hit 3, a hit counts at most every 0.4 s; flakes off 2.5 s after the first hit |
| *Rostnebel* (4 s) | every enemy shot at half speed (the lower of fog and rust counts, they do not multiply), 2 more drops, drops start with 2 stages |

Bots: 0.99 of the rain cloud (0.86 on single targets, 1.12 on waves). Defence, a bot under fire in five campaigns (waves /
bosses), 2026-12-25:

| Build | Shots removed before → now | Hits a minute before → now | Rain cloud |
| --- | --- | --- | --- |
| no cards | 40 / 57 % → 11 / 10 % | 46 / 6.9 → 54 / 10.7 | 54 / 10.7 |
| *Hochdruck* 2, *Wucht* 1 | 66 / 60 % → 29 / 12 % | 8.8 / 5.6 → 15.9 / 10.9 | 20.7 / 10.7 |
| *Hochdruck* 3, *Wucht* 2 | 71 / 63 % → 34 / 14 % | 2.5 / 4.8 → 7.2 / 10.1 | 13.1 / 10.7 |
| and *Dauertief* | 74 / 66 % → 45 / 18 % | 0 / 5.1 → 1.7 / 9.6 | 7.1 / 10.7 |
| and *Durchgerostet*, *Weite Tropfen*, *Tiefer Rost* 2 | 79 / 70 % → 68 / 36 % | 0 / 3.7 → 0.5 / 5.9 | 5.2 / 10.1 |

Decision (owner, 2026-12-25), measured with *Hochdruck* 3 and *Wucht* 2 – shots removed / hits a minute, waves and bosses:

| Option | Shots removed | Hits a minute |
| --- | --- | --- |
| before | 71 / 63 % | 2.5 / 4.8 |
| **1: rust flakes off, a hit counts at most every 0.4 s (chosen)** | 34 / 14 % | 7.2 / 10.1 |
| 2: half the fire rate, twice the damage a drop | 52 / 53 % | 11.2 / 6.1 |
| 3: a drop rusts one shot only | 56 / 59 % | 5.6 / 6.1 |
| 4: option 1 with a third less fire rate, 50 % more damage a drop | 19 / 9 % | 12.1 / 11.2 |

The fire rate alone was not the cause: one hit was enough to make a shot vanish after 3 s. A gap of 1 s with rust that never
comes back was measured too: the cloud then lost its defence altogether. Next step if it still feels too strong: option 4.

## 5. Cards and synergies

| Card | Effect |
| --- | --- |
| *Weite Tropfen* `wideRust` (common) | catches shots in a 40 % larger radius |
| *Tiefer Rost* `deepRust` (common, 2 levels) | +1 / +2 most stages |
| *Durchgerostet* `rustThrough` (rare) | shots dissolve on the second hit |
| *Rostspritzer* `rustSplash` (rare) | a drop with 3+ stages splashes two neighbours within 90 (30 % each) |

| Synergy | With | Effect |
| --- | --- | --- |
| *Abendrot* `eveningGlow` | Sun Behind | enemy shots in the sun beam rust like after one hit (×0.65); they are not dissolved (since 2026-12-27; before: Drizzle Veil → *Rostniesel*) |
| *Festgerostet* `rustChill` | Chilled | ×0.5 per hit, floor 0.35 |
| *Galvanik* `galvanic` | Charged | coloured drops set off a spark with their full damage |
| *Rostbad* `rustBath` | Wetness | a coloured drop on a wet enemy gives the next volley a stage |

## 6. Unlock

Key achievement *Rostschutz* (beat the bosses of 3 campaigns with the Säurewolke on Normal or Schwer; counts
retroactively) or 30 achievements (plan 17).
