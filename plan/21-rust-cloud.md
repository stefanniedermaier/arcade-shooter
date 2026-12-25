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
| Slowed shots clogged the field | at least 50 % speed (was 35 %); the third hit dissolves a shot; the rust lasts 2.5 s, then the shot flies on clean (0.12.0: it was gone after 3 s) |
| 0.12.0: fire rate wiped the field (owner, 2026-12-25) | at most one hit a second counts towards dissolving a shot (`RUST_GAP`); a shot whose rust has flaked off rusts no more |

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
| Slowing | ×0.65 per hit, floor 0.5; dissolved on hit 3, at most one hit a second counts; flakes off 2.5 s after the first hit |
| *Rostnebel* (4 s) | every enemy shot at half speed (the lower of fog and rust counts, they do not multiply), 2 more drops, drops start with 2 stages |

Bots: 1.00 of the rain cloud (0.86 on single targets, 1.14 on waves). Defence, a bot under fire in three campaigns (waves /
bosses), 2026-12-25:

| Build | Shots removed before → now | Hits a minute before → now | Rain cloud |
| --- | --- | --- | --- |
| no cards | 34 / 54 % → 1 / 0 % | 57 / 8.4 → 69 / 16 | 60 / 14 |
| *Hochdruck* 3, *Sprühregen* | 87 / 82 % → 7 / 17 % | 0 / 0.4 → 8.2 / 9.8 | 11 / 14 |
| and *Durchgerostet*, *Weite Tropfen*, *Tiefer Rost* 2, *Wucht* 2 | 86 / 84 % → 50 / 63 % | 0 / 0 → 1.3 / 4.9 | 4.2 / 13 |

## 5. Cards and synergies

| Card | Effect |
| --- | --- |
| *Weite Tropfen* `wideRust` (common) | catches shots in a 40 % larger radius |
| *Tiefer Rost* `deepRust` (common, 2 levels) | +1 / +2 most stages |
| *Durchgerostet* `rustThrough` (rare) | shots dissolve on the second hit |
| *Rostspritzer* `rustSplash` (rare) | a drop with 3+ stages splashes two neighbours within 90 (30 % each) |

| Synergy | With | Effect |
| --- | --- | --- |
| *Rostniesel* `rustDrizzle` | Drizzle Veil | the drizzle slows shots too; it gains no stages and does not count towards dissolving |
| *Festgerostet* `rustChill` | Chilled | ×0.5 per hit, floor 0.35 |
| *Galvanik* `galvanic` | Charged | coloured drops set off a spark with their full damage |
| *Rostbad* `rustBath` | Wetness | a coloured drop on a wet enemy gives the next volley a stage |

## 6. Unlock

Key achievement *Rostschutz* (beat the bosses of 3 campaigns with the Säurewolke on Normal or Schwer; counts
retroactively) or 30 achievements (plan 17).
