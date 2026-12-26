# 14 – Boss rush

Owner, 2026-12-19: a second new mode besides the world tour (plan 13): **first all mid-bosses, then all bosses. Whoever
beats them all gets another pass with a higher difficulty.** The owner's decisions (same day): a **draft with 40
coins** to start (later the same day replaced by a start in the shop with 120 coins and two free rerolls), **time counts**, the **build is kept** into the next pass, and it opens once **every boss has
fallen**. Owner, the same day: build it and ship it in release 0.8.0 – **implemented** (see *Built* at the end).

## Idea

No waves, only the big fights: the seven mid-bosses (plan 12) as a warm-up, then the seven bosses. It is the mode for
players who know the bosses and want to test themselves against them – shorter than the tour (about 25 minutes for a
pass) and with a clear goal. The run ends with the first hit (Cloud Cover aside), as always.

## Access

- Opens together with the world tour: once **every campaign's boss has fallen** on *Normal* or *Schwer* – every fight
  in the rush has been seen before.
- A button **Bosskampf** on the start page next to *Weltreise* (first built as a tile in the campaign choice); then the cloud choice: any unlocked cloud.
- One difficulty of its own, like the tour (pass 1 at *Normal*'s values, see below); no slider.
- The Playtest panel gets *Bosskampf*, a start fight and a start pass.

## A pass

Fixed order, as the campaigns:

| # | Fight | World |
| - | ----- | ----- |
| 1–7 | Stauwurm, Borkenkäfer-Königin, Pistenwalze, Geisternetz, Riesenbohrer, Lasershow, Ballenpresse | City … Prairie |
| 8–14 | Factory Stack, Clear-Cutter, Smoke Dragon, Garbage Maelstrom, Bucket-Wheel Excavator, Light Eater, Giant Combine | City … Prairie |

Each fight takes place in its world (background, the world's mechanics such as the mine's wind or the prairie's dust
fronts, every card works everywhere since 2026-12-20). Between two fights:

1. the fight's reward: points and coins (mid-boss 30 coins, boss 60), the world heals for a moment;
2. the **shop** (from fight 7 on with a sure rare card, after fight 14 a sure epic one);
3. a short banner *Nächster Kampf: Borkenkäfer-Königin*, loading the next world's sprites.

Counting: *Durchgang 1 · Kampf 3/14*. A pass takes about 25 minutes (mid-bosses ~40 s, bosses ~1.5–2 min, shops).

## The build: a start without waves

The campaign builds the cloud over five waves; the rush has none. So it starts **in the shop with 120 coins and two
free rerolls**, a rare card sure among the offers (*Ausrüstung kaufen*, the next fight named below). After that the
coins of the fights pay for the shops. (The first draft – three free picks of 1 of 3 and 40 coins – was dropped by the
owner on 2026-12-19: buying with more coins and rerolling for free gives the same build with a real choice.)

## Difficulty

- **Pass 1** is meant to be beatable by a good player: the mid-bosses with their own hit points (plan 12), the
  bosses at *Normal*'s, both rising gently along the pass (×(1 + 0.05·(n − 1)) for fight n within its half), so the
  Combine is the hardest fight.
- **Further passes** (owner: whoever beats all of them gets another pass with a higher difficulty): after fight 14 a
  win screen *Bosskampf geschafft* with *Beenden* / *Nächster Durchgang*. The next pass keeps the build and coins and
  starts again with the Stauwurm, harder:

| Pass | Hit points | Pace | Extra |
| ---- | ---------- | ---- | ----- |
| 1 | ×1 | ×1 | – |
| 2 | ×1.5 | ×1.2 (as `bossPace`) | enemy shots +10 % faster; one weather modifier per fight; rewards ×0.75 |
| 3 | ×2.25 | ×1.35 | the bosses' minions (pipe drones, bales, sparks …) twice as tough; two modifiers; rewards ×0.5 |
| 4+ | ×1.5 per pass | +0.1 per pass (cap ×1.6) | – |

  (Owner, 2026-12-20: hit points were ×1.5, ×2.25, +50 % per pass, with no weather and full rewards – see *Later
  passes* below; ×2 per pass from 2026-12-20 until plan 16 brought back ×1.5 with card places and bonus pools.)

  From pass 2 on the **mid-bosses** have ×1.8 hit points on top (`RUSH_MID_HP`; owner, 2026-12-25: they fell too fast).
  They meet a build of a few cards in pass 1 but nearly the finished one in pass 2, while the bosses already met it.
  Bots (two runs each with eight clouds, real shops and coins, unsteady aim), seconds a fight takes once it can be hit:

  | | Pass 1 | Pass 2 | Pass 3 |
  | --- | --- | --- | --- |
  | Mid-bosses before | 26 | 16 | 23 |
  | ×1.5 (not taken) | 26 | 23 | 32 |
  | **×1.8** | 26 | 26 | 38 |
  | Bosses | 50 | 50 | 70 |

  The ghost net stays the shortest (16 s in pass 2): the factor does not count for its buoys.

  The pace does not count for the **Laser Show's** sweeping beams (owner, 2026-12-25: far too fast in pass 2): warning
  1.8 s, burning 4 s and 0.75 rad/s in every pass (1.4 s and 0.9 until 0.12.3, plan 12); its pauses and other attacks follow the pace. Not taken: half the pace.

  Every pass beaten counts as a record; there is no last pass.

## Score and records

- Points per fight as in the campaigns (bosses give their win bonus), times the pass (pass 2 ×1.5, pass 3 ×2, …),
  plus a **time bonus** per fight: faster fights give more points (a fight's par time from the balance bots).
- Saved per cloud: **furthest fight** (pass, fight), **best points**, **fastest full pass** (time of pass 1) and the
  date of the first full pass. New field `rush` in the save data, with the tour's migration (one save version for
  both modes). Since 0.12.2 also the number of finished passes (`passes`), as the furthest fight does not tell whether it
  was won; the start page and the choice of clouds show the same words: *Kampf 6/14, Durchgang 2*, or *Durchgang 2
  geschafft* only when nothing of the next pass is reached.
- The start page shows the record on the button, the statistics page a *Bosskampf* row per cloud, sharing gets a
  *Bosskampf* card (*Durchgang 2 geschafft*, *bis Kampf 11*).

## Checkpoint

As in the tour: after every shop (pass, fight, cards, coins, points, time). *Bosskampf fortsetzen* in the menu; a hit
deletes it. The time of a pass stops while the game is paused or closed.

## Code

Most of it is shared with the tour (plan 13), so the two modes are built together:

- `src/game/modes.ts`: the run's sequence as a list of steps – `{ kind: 'wave' | 'mid' | 'boss'; campaign; section }`
  – for the campaign, the tour (`TOUR_STEPS`) and the rush (`RUSH_STEPS`); the pass or lap counter and its factors.
- `sim.ts`: the creators take the run's factors (`hpScale`, `paceScale`); `createMidWorld` and `createBossWorld` exist.
- `PlayField.vue` / the run state: one run across several worlds (fresh PlayField per world with the run handed over),
  the start shop, the shop between fights, banners, win screens with *Weiter*.
- `save.ts`: `tour` and `rush` records, one checkpoint per mode.
- Tests: the rush's order (7 mid-bosses, then 7 bosses), factors per pass, rewards and shops between fights, records,
  checkpoint; a bot with a typical start build beats the mid-bosses of pass 1.

## Milestones

Built after milestone 1 of the tour (multi-world runs, sprite reloading, sleeping cards):

1. Rush sequence, start shop, shops between fights, HUD *Durchgang · Kampf*, win screen and next pass.
2. Balance of pass 1 (bot fights, par times), the time bonus.
3. Records, statistics, sharing, checkpoint.

## Decided (owner, 2026-12-19)

1. Start: a draft of three cards (1 of 3 each, one a sure rare card) plus 40 coins. *Changed by the owner the same
   day: no draft; the start shop with more coins (120) and two free rerolls.*
2. Time counts: a time bonus per fight and the fastest full pass as a record.
3. The next pass keeps the build and the coins.
4. Opens together with the world tour, once every campaign's boss has fallen.

## Built (0.8.0)

- The rush runs on the same run state as the tour (`src/game/modes.ts`, `RUSH_STEPS`: the seven mid-bosses in campaign
  order, then the seven bosses). It starts in the shop with **120 coins and two free rerolls** and a sure rare card
  (`RUSH_COINS.start`, `RUSH_FREE_REROLLS`; the reroll button shows *gratis ×2*, after them the usual fee from its
  start). Owner, 2026-12-20: after a fight the shop opens at once in the fight's field, and the next fight's sprites
  are drawn meanwhile (`preloadSprites`); leaving the shop starts the fight without a loading screen – it shows only
  if the drawing is not done 0.6 s later. Owner, 2026-12-19: the first build – a draft of three free cards plus 40 coins before the shop – made no
  sense; more coins and free rerolls instead. After every fight the shop opens (a sure rare card after a mid-boss).
- Since 0.13.0 (owner, 2026-12-26) every world has two mid-bosses (plan 12): a pass has one of them per world, drawn at the start of
  the run, and the next pass the other seven; pass 3 draws anew. The draw is saved with the run (`RunState.mids`).
- Rewards per fight: 30 coins after a mid-boss, 60 after a boss; the mid-bosses scatter no coins in the rush.
- Time: par 45 s for a mid-boss and 110 s for a boss, a time bonus of 20 points per second under par (`timeBonus`);
  the fight-won screen shows the time, the bonus and the coins. The record keeps the best points, the furthest fight
  and the fastest full pass.
- Pass 2+: boss hit points ×1.5 per pass (plan 16; ×2 from 2026-12-20, ×1.5 before); bosses act 20 % faster (up to 60 %), their shots 10 %
  faster, minions with twice the health from pass 3. Bosses later in the order have slightly more health (+5 % per
  place). Points rise per pass as in the tour. The build and the coins are kept.
- Checkpoint and *Fortsetzen*, records per cloud, sharing, Playtest panel (start fight and pass) as in the tour.
- The bot beat the seven mid-bosses of pass 1 with a modest start build (three cards) in 41–59 s each, so the par of 45 s is reachable
  with a good build.


## Later passes: balance (owner's video 2026-12-20 – decided and built the same day, the tornado lever included)

**What the video shows:** pass 3 with the tornado cloud – every shop tile reads *Gekauft*, and the bosses melt. The
shop is empty because all 29 cards with their 55 levels cost about **1850 coins**, and a pass pays **630** (7 × 30 +
7 × 60) plus what minions drop, on top of 120 to start: the build is complete early in pass 3. The *Überladung* cards
that keep the tour's shop full exist only in the tour.

**Why the bosses melt:** the build grows much faster than the bosses. Single-target damage measured with the bot
(`singleTargetDps`, 250 px, 20 s) against the same cloud with no card:

| Coins spent (random order) | 300 | 600 | 900 | 1200 | 1500 | all |
| --- | --- | --- | --- | --- | --- | --- |
| Rain cloud | ×2.3 | ×3.4 | ×8 | ×13 | ×27 | ×34 |
| Tornado cloud | ×1.0 | ×1.4 | ×2.5 | ×7.7 | ×9.2 | ×14.5 |
| Aurora cloud | ×1.6 | ×3.2 | ×5.3 | ×24 | ×34 | ×57 |

A player who buys with a plan is ahead of the random order. Boss health only rises ×1 → ×1.5 → ×2.25, so a pass-3 boss
falls in about a tenth of the time a pass-1 boss took. The tornado is a special case on top: a boss stands still and
is big, so the funnel stays at stage 3 – with no card it already deals 169 against 66 for the rain cloud (×2.6), the
most of all clouds; its build multiplies less (×14.5), so fully built it is level with the others (~2450).

**Built (four levers together, plus the tornado's):**

1. **The shop is never empty:** the four *Überladung* cards come to the rush too, and in both modes they fill the
   places as soon as fewer ordinary cards are left than places to fill (before: in the tour only once none was left;
   +damage, +rate, +charge, +coins; price 50 × 1.25ⁿ). The coins keep a use, and the
   price curve slows the build down by itself.
2. **Boss health ×2 per pass instead of ×1.5:** 1, 2, 4, 8, … (`passFactors.hp`), pace and shots as now. Compared
   with the table: time to kill stays roughly level in passes 1–3 (HP/damage ≈ 0.5 → 0.33 → 0.33) and rises from
   pass 4 (≈ 0.4, then 0.55, …), so a run ends there instead of never.
3. **Fewer coins in later passes:** the fight rewards ×0.75 in pass 2 and ×0.5 from pass 3 (`rushReward`; rush fights
   scatter no coins), so
   the build is complete in pass 4 at the earliest, not in pass 3.
4. **Weather from pass 2:** one modifier per fight from the tour's list in pass 2, two from pass 3 (fitting the
   world, as in the tour; `RUSH_MODS` leaves out *Sauerregen* and *Goldregen*, which work on waves and scattered
   coins). Later passes then differ in what they ask of the player, not only in
   numbers.

**Tornado (owner: built with the rest):** in the rush the funnel deals 20 % less to boss parts and mid-bosses
(`RUSH_FUNNEL_BOSS` 0.8); the campaigns and the tour are unchanged. Removed with plan 16.

**Rejected at first, built in plan 16 (2026-12-21):** a card limit (slots) and selling cards. **Still rejected:** health that follows the
player's build directly – opaque, and it punishes buying.

**Still to check:** bot runs of passes 1–4 with rain, tornado and aurora clouds and a planned buying order;
fight times against par; when the build is complete.
