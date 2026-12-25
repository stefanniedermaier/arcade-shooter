# 16 – Run balance: card places, bonus pools and coins for the world tour and the boss rush

Status: implemented (owner, 2026-12-21). Concept artifact: *Lauf-Balance Konzept*.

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
   per level, *Sturmfront* +30 %, *Überladung* +4 % per level; rate: *Starkregen* +15 % per level, *Dauerregen* +60 %,
   *Überladung* +3 % per level; special charge: *Schwüle Luft* +15 % per level, *Überladung* +5 % per level. The pools
   then multiply with each other and with the other cards.
5. **Rückenwind** caps at +30 % / +50 % (`RUN_MOMENTUM_CAP` [0, 6, 10]); **Überschlag** keeps 75 % per jump
   (`RUN_FLASHOVER`, the campaigns 100 %).
6. **Sparks** (*Elektrisiert*, *Hochspannung*) carry half the hit (`RUN_SPARK` 0.5), and only a bolt's first hit can
   set one off.
7. **Überladung**: at most 5 levels per card (`OVER_MAX`, all modes); *Glanz* (coins) is no longer offered. A
   checkpoint with more levels, or with *Glanz*, is paid back in coins (`validateRun`).
8. **Coins**: a wave pays 50 (the campaigns 60, `RUN_COINS.wave`), an elite 15 (20), a tour boss 80 (100, plan 13).
   Coins left when a run ends count 10 points each (`COIN_POINTS`), shown on the end screen.
9. **Run card texts**: the shop and *Meine Upgrades* show the run values (`runCards.*` in the i18n files).

## Enemy health

- Tour lap 1 (`TOUR_HP`, `TOUR_BOSS_HP`): enemies 1, 1.4, 1.8, 2.4, 3, 3.6, 4.2; bosses and mid-bosses 1, 1.15, 1.35,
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
