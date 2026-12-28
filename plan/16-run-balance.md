# 16 – Run balance: card places, bonus pools and coins for the world tour and the boss rush

Status: implemented (owner, 2026-12-21; lap 1 harder, *Überladung* per lap and swap cards since 0.13.1, see the end). Concept artifact: *Lauf-Balance Konzept*.

## Why

The owner's playtest (0.9.0): from world 2 or 3 of the tour's lap 1 the thunder cell could hardly be stopped, enemies
and bosses "just melt". A full build of the campaign cards multiplies damage ×15 to ×30 (five cards that each multiply),
the tour pays about 390 coins per world and a full build costs about 1250, so the build was complete by world 3 or 4,
while lap 1 raised hit points only ×1.7. *Überladung* then added +8 % per level without a cap. The campaigns are fine and
stay as they are; the run modes get rules of their own.

## Owner's decisions

- **Card places: yes.** **Selling: yes.** **Spare clouds: no.** **Überladung: capped.**

## Rules (only in the tour and the rush, `w.run` / `computeStats(…, run = true)`)

1. **Card places** (`cardSlots`): a card takes one place at any level, *Überladung* none. The tour starts with 5 and
   gains one per beaten boss (11 in world 7), then one per further lap; the rush starts with 4 and gains one per fight,
   up to 10. With all places taken the shop only offers levels of owned cards and *Überladung* (`offerCards(…,
   places)`, `canTake`); a new card shows *Kein Platz frei*. The purse shows *Kartenplätze used/max*.
2. **Selling** (`sell`, `sellValue`): *Meine Upgrades* has a sell button per card; it pays back half of what its levels
   cost (at run prices) and frees the place. *Überladung* cannot be sold.
3. **Dearer levels** (`LEVEL_PRICE` [1, 1.5, 2]): level 2 costs ×1.5, level 3 ×2 of the card's price.
4. **Bonus pools** (`RUN_POOL`): cards that multiplied add up within their pool instead – damage: *Dicke Tropfen* +15 %
   per level, *Sturmfront* +60 % (+30 % until 0.14.0, see the end), *Überladung* +4 % per level; rate: *Starkregen* +15 % per level, *Dauerregen* +60 %,
   *Überladung* +3 % per level; special charge: *Schwüle Luft* +15 % per level, *Überladung* +5 % per level. The pools
   then multiply with each other and with the other cards.
5. **Rückenwind** caps at +30 % / +50 % (`RUN_MOMENTUM_CAP` [0, 6, 10]); **Überschlag** keeps 75 % per jump
   (`RUN_FLASHOVER`, the campaigns 100 %).
6. **Sparks** (*Elektrisiert*, *Hochspannung*) carry half the hit (`RUN_SPARK` 0.5), and only a bolt's first hit can
   set one off.
7. **Überladung**: at most 5 levels per card (`OVER_MAX`; since 0.13.1 five more per lap of the tour); *Glanz* (coins) is no longer offered. A
   checkpoint with more levels, or with *Glanz*, is paid back in coins (`validateRun`).
8. **Coins**: a wave pays 50 (the campaigns 60, `RUN_COINS.wave`), an elite 15 (20), a tour boss 80 (100, plan 13).
   Coins left when a run ends count 10 points each (`COIN_POINTS`), shown on the end screen.
9. **Run card texts**: the shop and *Meine Upgrades* show the run values (`runCards.*` in the i18n files).

## Enemy health

- Tour lap 1 (`TOUR_HP`, `TOUR_BOSS_HP`; enemies and mid-bosses until 0.13.0, now see the end): enemies 1, 1.4, 1.8, 2.4, 3, 3.6, 4.2; bosses and mid-bosses 1, 1.15, 1.35,
  1.6, 1.85, 2.1, 2.4 (until 0.12.0: up to 3.6). Later laps start at the end of lap 1, +4 % per world (`LAP_WORLD`),
  ×1.25 (`LAP_HP`; bosses ×1.15, `LAP_BOSS_HP`, ×1.3 until 0.12.0) per lap. Owner, 2026-12-24: the fights lasted too
  long; with perfect aim the bots took 60–80 s for the late bosses of lap 1 and 90–150 s in lap 2, now 40–65 s and
  55–75 s (players need roughly twice as long).
- Rush: boss hit points ×1.5 per pass again (`RUSH_PASS_HP`; ×2 since 2026-12-20). Since 0.12.0 every boss and mid-boss
  of the rush has 80 % of its hit points (`RUSH_BOSS_HP`; bots: bosses of pass 1 25–57 s instead of 30–65 s). The tornado's funnel no longer deals
  20 % less to bosses in the rush (`RUSH_FUNNEL_BOSS` removed); the pools and places keep it in check.
  Since 0.12.2 mid-bosses have ×1.8 on top from pass 2 on (`RUSH_MID_HP`, plan 14).

## Measurements (bots in `balance.ts`, `run` flag; test `runrules.test.ts`)

- Boss damage per second divided by the boss health factor, tour lap 1, a bot that buys with the tour's coins: world 7
  against world 1 is ×1.35 (rain cloud) to ×1.9 (thunder cell); before, ×4.5 to ×7.7. The test keeps worlds 3, 5 and 7
  between 0.75× and 2× of world 1.

## Deviations from the concept

- Rückenwind stays a factor of its own with a lower cap instead of joining the rate pool.
- Sparks: only a bolt's first hit sets one off (the concept said the first hit of a volley).
- No spare clouds (owner).
- The health curves were recalibrated after the bot runs: lap 1 ends at 4.2 / 3.6 instead of the concept's 2.8 / 2.4.
- *High Voltage* (owner's report, also in the campaigns): its sparks jump on once more instead of chaining further.

## Lap 1 harder, and a shop that never runs dry (0.13.1)

Owner, 2026-12-27: lap 1 soon gets too easy; in the forest of lap 2 the build was complete, with over 1000 coins and nothing to buy;
only wave 3 there was a threat again. Measured: in lap 1 only hit points rose, so hits per minute *fell* from world to world, and mid-bosses
went from 104 s in world 1 to 18 s in world 6. The build was complete at the start of lap 2, with about 320 coins more per world.

| Lap 1, world | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Enemy hit points (`TOUR_HP`), before | 1 | 1.4 | 1.8 | 2.4 | 3 | 3.6 | 4.2 |
| now | 1 | 1.6 | 2.3 | 3.2 | 4.2 | 5 | 6.2 |
| Time between volleys (`TOUR_FIRE`), before 1 | 1 | 1 | 0.95 | 0.9 | 0.85 | 0.85 | 0.8 |
| Extra enemies of *Schwer*, before from lap 2 | – | – | – | yes | yes | yes | yes |
| Mid-bosses on top (`TOUR_MID_HP`), before 1 | 1 | 1 | 1.15 | 1.3 | 1.6 | 1.9 | 1.9 |

Laps 2, 3, … start from the end of lap 1 as before (volleys ×0.8 · 0.9 per lap, still at most down to 0.6; mid-bosses ×1.6, `LAP_MID_HP`). Boss
hit points stay as they are. World 6 is a little below the first draft (5.2 and 0.8), where it stood out.

Bots that do not dodge, one run per cloud, all twelve clouds on average:

| World | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Hits per minute, lap 1 before / now | 36 / 36 | 22 / 25 | 25 / 28 | 14 / 29 | 18 / 39 | 15 / 34 | 11 / 16 |
| lap 2 before / now | 19 / 36 | 14 / 23 | 21 / 32 | 15 / 23 | 19 / 31 | 19 / 32 | 13 / 20 |
| Mid-boss in seconds, lap 1 before / now | 104 / 104 | 74 / 79 | 52 / 57 | 48 / 53 | 39 / 65 | 18 / 37 | 39 / 63 |
| lap 2 before / now | 77 / 57 | 42 / 54 | 41 / 54 | 32 / 45 | 48 / 62 | 45 / 70 | 34 / 59 |

The rain cloud alone in lap 1: 17/8/9/5/6/10/4 before, 17/5/12/8/12/11/8 now. Boss fights last as long as before (many ran into the measurement's
limit of 200 s, as the bot aims badly at some bosses).

- **Überladung** (rule 7): on the tour five more levels per card with every lap (`overMax`: 5, 10, 15, …); the rush keeps 5. This
  knowingly eases the cap of 2026-12-21. The bots bought about 5 of the 15 new levels in lap 2.
- **Swap cards:** what neither cards nor *Überladung* fill, random new cards of the cloud do (`swapOffers`), marked *Tausch*. Buying one asks
  which card goes; it is sold as in rule 2, so the build changes but does not grow. Only cards are listed that really make room (for a new
  projectile type with full projectile slots: the projectile cards), and only if the coins reach with what comes back. Also in the rush.
- An empty place that was not bought says so (`Shop.sold`).

## Sturmfront +60 % (0.14.0)

Owner, 2026-12-28: *Sturmfront* is too weak, above all in the world tour and the boss rush. In the damage pool its +30 % were worth exactly two
levels of *Wucht* (63 coins against 60), which have no drawback, and half of *Dauertief* (+60 % rate). Now it adds +60 % everywhere, in
the campaigns as a factor (before +50 %); the hitbox stays 25 % larger (`STORM_FRONT_DAMAGE`).

Dodging bot, rain cloud, all fights of the rush (without the city's and the prairie's boss), seconds and hits taken per fight:

| | Pass 1 | Pass 2, *Wucht* 3, *Hochdruck* 3, *Überladung* 3 |
| --- | --- | --- |
| without *Sturmfront* | 51 s, 5.6 | 82 s, 11.8 |
| +30 % (before) | 42 s, 5.3 | 72 s, 11.8 |
| +45 % | 38 s, 4.6 | – |
| **+60 %** | 36 s, 4.2 | 64 s, 10.4 |
| *Dauertief* instead | 35 s, 3.6 | – |

The bot build's boss damage per boss hit point, against world 1, peaks at 2.05 in world 5 of lap 1 (with *Dauertief* as well); the test's limit went
from 2 to 2.1 for it.

Campaigns, first card on the rain cloud: one target +47 → +58 %, waves +31 → +36 % (*Dauertief* +99 / +66 %).

Rejected: a factor ×1.4 of its own (about the same late, but damage cards add up in runs) and a hitbox only 15 % larger (hardly any difference).
