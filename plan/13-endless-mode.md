# 13 – Endless mode: the world tour

Owner, 2026-12-19: a draft for an endless mode. First draft: one campaign in cycles. Owner, the same day: **all worlds
one after another, and a full pass must be possible.** Then the owner's decisions (same day): three waves per world
and **the mid-boss always**, **one difficulty of its own**, the **fixed order**, laps 2, 3, … after the full pass, and
a **checkpoint**. Owner, the same day: build both plans fully and ship them in release 0.8.0 – **implemented**
(see *Built* at the end). A second new mode, the boss rush, is plan 14.

## Idea

One run, one cloud, **all seven worlds in a row**: City → Forest → Mountains → Ocean → Open-pit mine → Starry night →
Prairie. The build carries over from world to world – cards, coins, points – so the run tells a story of its own: a
small rain cloud that ends up as a storm front over the whole map. The run ends with the first hit (Cloud Cover aside),
as always.

- **A full pass is the goal:** beating the Giant Combine at the end of the Prairie ends the **first lap** with a win
  screen of its own (*Weltreise geschafft*) and a record. A good player with a good build must be able to get there;
  the difficulty of lap 1 is tuned for that (see below).
- **Then it goes on, if the player wants:** after the win the player chooses *Beenden* or *Weiter*. *Weiter* starts
  **lap 2** in the City, harder and with weather modifiers – that is the endless part. Lap 2 is not meant to be
  finished often; lap 3 hardly ever.

## Access

- Opens once **every campaign's boss has fallen** on *Normal* or *Schwer* (`cleared`, any cloud) – the tour needs every
  world, and every boss should be known before. Until then the menu shows it locked with the hint *Besiege alle Bosse*.
- A button **Weltreise** on the start page under *Kampagnen* (owner, 2026-12-19: the modes are reached from the start
  page, and *Spielen* is called *Kampagnen*; first built as a tile in the campaign choice).
  The cloud choice follows as usual: any unlocked cloud.
- **One difficulty of its own** (owner): no slider. It starts at *Normal*'s values and rises along the tour (below);
  the *Schwer* factors do not apply.
- The Playtest panel gets *Weltreise*, a start world and a start lap.

## One world of the tour (a stage)

The full campaign is about 7 minutes; seven of them in a row would be 50+ minutes. A stage is shorter (owner: three
waves, the mid-boss always):

| Step | Content |
| ---- | ------- |
| Wave A | the world's wave 2 |
| Shop | |
| Wave B | the world's wave 4 |
| Shop | |
| Mid-boss wave | one of the world's three mid-bosses (plan 12), in every stage and every lap; drawn per world, those never beaten first, the next two laps bring the others (0.13.0) |
| Shop | |
| Wave C | the world's wave 5 |
| Shop | |
| Boss | the world's boss with all its phases |
| **World change** | the win picture of the world for a moment (the landscape heals), a banner *Nächste Welt: Wald*, loading, then the shop with a sure epic card |

A stage takes about 5 minutes, the whole first lap **about 35 minutes**. Waves 2, 4 and 5 are each campaign's most
characteristic waves (wave 1 is the gentle introduction, wave 3 is close to 2). Counting: *Welt 3/7 · Welle 2/3*.

The world's own rules stay: the Forest and the Ocean take no lightning cards, the Night no *Sonne dahinter*. In the
tour such a card is **kept but sleeps** in that world (greyed in the HUD card list and the shop's *Deine Karten*, no
effect), and the shop there does not offer it. The world's special mechanics (wind, dust fronts, constellations, the
current) work as in the campaign. *Owner, 2026-12-20: every card is allowed in every world – no card sleeps any
more.*

## Difficulty along the tour

Lap 1 must be winnable, so it rises gently and steadily:

- Each world plays with its own section tuning (`sectionTuning(campaign, section)`) – the worlds already differ.
- On top, enemy hit points ×(1 + 0.12·(k − 1)) for world k (City ×1, Prairie ×1.72): over 28 shops the build grows
  much faster than in one campaign, and without this the later worlds would melt away.
- Bosses and mid-bosses ×(1 + 0.1·(k − 1)) hit points, so the Combine is a real final boss (×1.6) but not a wall.
  The mid-bosses keep their own hit points (plan 12, tuned for wave 3 with about two cards) times this factor.
- Balance target: a bot with the typical cards of each point in the tour reaches the Prairie boss; checked in
  `balance.ts` like the clouds are now, with the same bot rules.

From **lap 2** the escalation of the first draft applies per lap: enemy hit points ×1.25, volleys ×0.9 (cap 0.6),
extra enemies like *Schwer* and more, bosses and mid-bosses ×1.3, and the **weather modifiers** below. Since 0.13.1 volleys get
faster and the extra enemies come within lap 1 already (plan 16). There is no
last lap (owner: laps 2, 3, …); the compound escalation ends every run some time.

## Weather modifiers (lap 2 and later)

At the start of each world in lap 2 one modifier is drawn for that world (in lap 3 two), announced at the world change
with a hatched pictogram and shown as a small sign in the HUD. Only modifiers that fit the world are drawn.

| Modifier | Effect | Counter-play |
| -------- | ------ | ------------ |
| **Nebelbank** (fog) | enemies further than 220 px from the cloud are drawn faint, their shots show 0.3 s later | stay close, read the warnings |
| **Föhnsturm** | the mine's wind in every world, enemy shots drift | aim with the wind |
| **Hitzeglocke** | enemy shots 15 % faster, the special charges 20 % faster | use the special more |
| **Sauerregen** | elites twice as often, with twice the coins | greed vs. risk |
| **Smogdecke** | a band of smog drifts down every 8 s; drops inside it do half damage | dodge sideways |
| **Gewitterfront** | every 12 s a marked lightning strike – it hits enemies too | lure enemies under it |
| **Kältewelle** | everything 15 % slower – enemies, their shots, the cloud | steadier, longer fights |
| **Goldregen** | coins worth +50 %, but they vanish after 5 s | collect actively |

## Cards and coins over a long run

28 shops in lap 1 (four per stage) are far more than one campaign's 5, so:

- Coins per wave stay as in the campaign (the stage has fewer waves, so the shop rhythm stays the same).
- **Überladung** (overcharge): once fewer cards are left than the shop has places to fill, *Überladung* fills them
  (owner, 2026-12-20, with the boss rush; first only once every card the shop could offer was at its last level) – – +8 % damage, +5 % fire rate, +6 % special charge, +5 % coin value – that stack without a cap but get 25 %
  dearer each time. Realistically from world 5 on.
- Rerolls get dearer by 1 coin per world.

## Score and records

- Points as in the campaigns; in lap 2 ×1.5, lap 3 ×2, …
- Saved per cloud (no longer per campaign): **furthest point** (lap, world, wave), **best points**, and the date of the
  **first full pass**. New field `tour` in the save data, a new save version with a migration.
- The start page shows the record on the *Weltreise* button (*Welt 5/7, Runde 1*, *Weltreise geschafft*, and since
  0.12.2 also how far later laps got); the
  statistics page gets a *Weltreise* row per cloud.
- The win screen after lap 1: the seven healed worlds as a strip, the points, the cards, *Beenden* / *Weiter*. Sharing
  gets a *Weltreise* card (the cloud, *Weltreise geschafft* or *bis Welt 5*).
- A full pass could later unlock something (a cloud look, a title) – see the rewards backlog in plan/README.md.

## Long runs and phones

- **Checkpoint:** after every shop the run is saved (lap, world, wave, cards, coins, points, modifiers). Leaving the
  app and coming back offers *Weltreise fortsetzen* (owner: wanted). One checkpoint; a hit deletes it, so it is a
  pause, not a second chance; a new tour asks before it overwrites it.
- **Sprites per world:** a run only loads its own campaign's sprites (`CAMPAIGN_SPRITES`, for weak phones). The tour
  frees the old world's textures at the world change and loads the next one's behind a short loading banner (the
  shop of the world change gives the time). The cloud, shots and effects stay loaded.
- **Enemy cap** for lap 2+ (many extras): extras wait while the field is full.

## HUD and texts

- HUD: *Welt 3/7 · Welle 2/3* (lap 2+: *Runde 2 · Welt 3/7 · Welle 2/3*), the modifier signs under the coins, sleeping
  cards greyed.
- Banners at the world change and the lap change, with the screen-reader announcement.
- Weather Guide: a section *Weltreise* (the stage, sleeping cards, the laps, the modifiers).
- i18n de/en; the static Weather Guide page gets the section.

## Code sketch

- `src/game/tour.ts`: `TOUR_ORDER`, `TOUR_STAGE` (which waves, where the mid-boss and the boss come), `tourTuning(world,
  lap)`, modifiers (`TOUR_MODS`, `pickMods`), overcharge cards, sleeping cards (`activeLevels(levels, campaign)`).
- `sim.ts`: `World.tour?: { lap: number; world: number; mods: ModId[] }`; the creators take it; tuning and boss factors
  read it; the cards' stats are computed from the active levels of the world; mod hooks in `step`.
- `PlayField.vue`: the run's sequence through the stages and worlds; reloading the sprites at a world change (today one
  PlayField is one campaign – the cleanest cut is a fresh PlayField per world with the run state handed over).
- `save.ts`: `tour` records, checkpoint, migration. `CampaignScreen.vue`: the tile and the record.
- Tests: the stage sequence and the world order; sleeping cards per world; tuning per world and lap with its caps;
  records and checkpoint; a bot tour with typical cards reaches the Prairie boss.

## Milestones

1. **Tour:** stages, world change with sprite reloading, sleeping cards, HUD, game over and win screen after lap 1.
2. **Balance of lap 1:** bot tours and playtests until a good run finishes in about 35 minutes.
3. **Records:** save data, campaign choice, statistics, sharing.
4. **Endless:** lap 2+, escalation, weather modifiers (four first), overcharge cards.
5. **Long runs:** checkpoint, enemy cap.

## Decided (owner, 2026-12-19)

1. Three waves and the boss per world; the mid-boss in every stage.
2. One difficulty of its own, no slider.
3. Fixed order, as the campaigns.
4. After the full pass: laps 2, 3, … without end.
5. Checkpoint after every shop.

## Built (0.8.0)

- `src/game/modes.ts` holds the run: `RunState` (mode, cloud, lap, step, cards, coins, points, kills, special charge,
  locked shop cards, modifiers, time), the step list (`TOUR_STAGE`: waves 2 and 4, the mid-boss, wave 5, the boss), the
  factors per world and lap (`tourFactors`), the modifier draw (`pickMods`, only fitting ones: no Föhnsturm in the mine,
  no Gewitterfront in the Forest and the Ocean, no Hitzeglocke in the Mountains, no Kältewelle on the Prairie),
  `advance` and the checks of a loaded checkpoint (`validateRun`). One play field per world: `App.vue` keeps the run and
  remounts the play field between worlds; the simulation gets the factors as `World.run`. Since 0.12.2 (owner, 2026-12-20)
  the next world's shop opens in the old play field while its sprites are drawn, as in the rush; the loading screen only
  shows if they are not ready 0.6 s after leaving the shop.
- Lap 2+: +25 % enemy hit points and +30 % boss hit points per lap (+15 % since 0.12.0, plan 16), enemies fire 10 % more often per lap (at most
  1.67×), the extra enemies of the campaigns' *Schwer* waves come along; one modifier per world in lap 2, two from lap
  3. Points ×1, then ×1.5, ×2, … per lap.
- All eight modifiers are built. **Nebelbank** is drawn as a veil of fog beyond 220 px around the cloud instead of
  delaying shots (a delay would hide warnings); the others as in the table.
- Sleeping cards: built first (greyed in *Meine Upgrades*, no effect), then dropped on 2026-12-20 – the owner allowed
  every card in every world.
- A beaten boss pays 100 coins straight onto the counter (`TOUR_BOSS_COINS`, owner 2026-12-20; it left none before:
  the boss fight has no coin budget and the world ends the moment it falls); the win screen shows *+100 Münzen*. Since plan 16 (2026-12-21) 80 coins, waves 50 and elites 15; lap 1's health follows `TOUR_HP` / `TOUR_BOSS_HP`.
- Overcharge cards (since plan 16: +4 % / +3 % / +5 % in the bonus pools, at most 5 levels, since 0.13.1 five more per lap, no *Glanz*; before: *Überladung*: damage +8 %, rate +5 %, special charge +6 %, coins +5 % per level, epic, 50 coins
  growing 25 % per level) are offered once the normal pool is spent; the reroll costs 1 more per world.
- An enemy cap of 36 on the field in laps with the extra enemies.
- Start page: *Kampagnen*, then *Weltreise* and *Bosskampf* side by side with the best record (locked: *Gesperrt · 4/7
  Bosse* and a hint), a *Fortsetzen* button per checkpoint, and a question before a new run overwrites one.
- Checkpoint after every shop (`resume` in the save, save version 2), the start page offers *Fortsetzen*; records
  per cloud (best lap, world and points). The Playtest panel has the mode, start world and start lap; `?mods=fog,smog`
  forces modifiers.
- Not yet done: a full bot tour for the balance of lap 1 – the factors are tested, the mid-bosses were played by the
  bot (milestone 2 stays open for playtests).

