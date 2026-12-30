# Plan 02 – Upgrade cards (draft 2)

Status: implemented; the cards were rebuilt on 2026-12-10 (names, merges, synergies of base weapon + card). All numbers are starting values for playtests, not final balancing.
German card names are the in-game names; English names are for the code and the English UI.

## 1. Rules

- **When:** since 2026-12-06 the cards are bought in the **shop** after each of the 5 sections
  (§9). Elite enemies drop a pile of coins instead of a free pick. (Before: 3 cards, take 1,
  after every section and every elite.)
- **Rarity:** common / rare / epic, weighted about 70 / 25 / 5; the weights shift slightly
  towards rare in later sections.
- **Before the boss:** the shop after the last section always holds **at least one epic**.
- **Reroll** for a growing fee, and offers can be **locked** (§9).
- **No unlockable cards:** the whole pool is available from the first run; only avatars are
  unlocked permanently (plan 01).
- **Levels:** many cards can be taken several times ("max N"). A card at its maximum level no
  longer appears.
- **No extra lives, no shields.** One hit ends the run. *Control* cards help the player avoid
  hits, they never absorb one, and no projectile type destroys or blocks enemy shots except
  where a card says so explicitly (*Löschwasser*, *Windhose*; since 2026-12-10 also *Blitzableiter*, *Fangring* and the
  synergy *Böenwalze*). Confirmed in the first playtest (2026-12-03): base
  drops fly through enemy shots.
- **Synergies:** since 2026-12-10 a synergy is always a cloud's **base weapon + one card**; it is active as soon as
  the cloud owns the card (§5). The offer marks a card that would complete a synergy; its detail card shows the recipe.
- The sky getting cleaner is **visual only**; no card depends on it.

## 2. Avatars and projectile types

Every avatar keeps its **own look, base weapon and special**; these never change. Cards can
add **further projectile types** on top, so one cloud can fire several kinds of shots at once.
Each extra projectile type **fires automatically on its own rhythm**, independent of the base
weapon.

| Avatar        | Base weapon (own)             | Special (own) | Cannot take as extra |
| ------------- | ----------------------------- | ------------- | -------------------- |
| Regenwolke | single drop stream, widened by cards (§4) | Wolkenbruch (EN: Cloudburst) | – |
| Gewitterzelle | chain lightning               | Unwetter      | – |
| Hagelwolke | hailstones, pierce            | Blizzard      | Hagelschauer |
| Regenbogenwolke | continuous beam             | Prisma        | – |
| Wirbelwolke | swirl rings, pull small enemies | Wasserhose | – |
| Böenwolke | gust fan, short range, knockback | Orkan | – |
| Polarlichtwolke | light curtain, area damage | Sonnensturm | – |
| Tornadowolke | funnel that grows while it stands still | Superzelle | Windhose |
| Blutschneewolke | narrow fan of blood flakes | Rote Lawine | – |
| Virgawolke | salvos of three big piercing drops | Trockene Fallböe | Trockenschauer |
| Säurewolke | narrow stream of etching beads | Säurenebel | Säureschauer |
| Rostwolke | rust drops that slow enemy shots | Rostnebel | – |
| Mammatuswolke | none, its pouches fill (plan 24) | Sackregen | – (*Dauertief* is left out) |

The last column is what the shop leaves out today (`requires` in `cards.ts`; corrected 2026-12-27). The first draft also kept *Nieselschleier*,
*Wetterleuchten*, *Sonne im Rücken*, *Windhose* and *Böen* from the clouds with a similar attack; those locks are gone, and several of the
pairs are synergies now (§5). `cardsFor` gives the Weather Guide a cloud's cards by the same rule as the shop.

- An extra projectile type looks the same on every avatar (small bolts are always small
  bolts), so the player learns one visual language.
- **Slots:** at most **2 extra projectile types** per run (a third only with *Großwetterlage*), so base weapon + 2. Once
  both slots are full, no further projectile cards are offered, only their level-ups. This
  keeps the screen readable. The cap holds on every buy (2026-12-12): a new type still on offer in the same shop, or
  locked from an earlier one, cannot be bought once the slots are full (the tile says *Geschoss-Plätze voll* /
  *Projectile slots full*), and a locked one keeps its place and lock (since 2026-12-15, owner: Weather Front may still open a slot; until then it was dropped at the next reroll or shop).
- **Drop front:** the rain cloud starts with **one drop** per volley; *Breite Front* (+1, max 2)
  and *Sprühregen* (+2, max 2) widen it to at most seven. The front may be wider than the cloud
  (decided after playtest 5): a flat, lighter and translucent **rain layer** is drawn behind and
  below the avatar, about 1.5× the cloud's width and much lower than the cloud; it grows with the
  drop front so the drops always seem to fall from it.
- *Weapon* cards (§4) apply to **all** projectile types the cloud fires, unless the card says
  "base weapon".

## 3. Status effects

| Status      | Effect on the enemy                                   | Caused by (examples)             |
| ----------- | ----------------------------------------------------- | -------------------------------- |
| Nass        | takes +25 % lightning damage                          | Schneegestöber, Nässe, Pfützen   |
| Unterkühlt  | it and its projectiles move 20 % slower               | Unterkühlt, Hagel with Eisregen  |
| Verweht     | pushed back, its aim is thrown off for 1 s            | Windhose, Böen                   |

Statuses show on the enemy as a coloured hatching overlay (blue, ice white, grey).

## 4. Card pool (release 1: rain cloud and thundercell; the rest is ready for later avatars)

Category colour = card frame colour: **Projectile** cyan · **Weapon** blue · **Element**
violet · **Control** green · **Special** yellow · **Risk** red. Rarity: C common, R rare, E epic.

### Projectile – adds a further projectile type (level 1 adds it, higher levels improve it)

| #  | Name (DE / EN)                  | R | Projectile                                                      | Not for          | Max |
| -- | ------------------------------- | - | --------------------------------------------------------------- | ---------------- | --- |
| 1  | Wetterleuchten / Heat Lightning | R | every 1.2 s a small bolt at the nearest enemy, jumps once. L2: every 0.9 s · L3: jumps twice | Gewitterzelle | 3 |
| 2  | Schneegestöber / Snow Flurry    | R | snowflakes drift down in a wide, slow cone and make enemies *Nass*. L2: more flakes · L3: flakes last longer; they fall far enough to reach enemies halfway down the field (playtest 8) | – | 3 |
| 3  | Sonne im Rücken / Sun Behind    | R | a small sun appears behind the cloud and adds a rainbow beam that turns to the nearest enemy (since 2026-12-27, §5a; before, it swept to and fro). L2: longer beam · L3: longest, turns faster | Regenbogenwolke | 3 |
| 4  | Hagelschauer / Hail Shower      | R | every 2 s a burst of 3 hailstones that pierce. L2: 4 stones · L3: every 1.5 s | Hagelwolke | 3 |
| 5  | Windhose / Whirlwind            | R | a small whirlwind circles the cloud, damages enemies it touches and makes them *Verweht*; it does not stop shots. L2: faster · L3: second whirlwind | – | 3 |
| 6  | Nieselregen / Drizzle Veil      | C | a fine, short-range drizzle straight down, very high rate, low damage. L2: longer range · L3: makes enemies *Nass* | Regenwolke | 3 |
| –  | Säureschauer / Acid Shower and Trockenschauer / Dry Shower (2026-12-27) | R | see §5a | Säurewolke, Virga | 3 |

### Weapon – improves all projectile types

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 7  | Starkregen / Heavy Rain     | C | +20 % fire rate                                           | 3   |
| 8  | Dicke Tropfen / Fat Drops   | C | +25 % damage (since 2026-12-11; before +20 % damage and 10 % larger) | 3   |
| 9  | Fallwind / Downdraft        | C | projectiles 30 % faster, +20 % damage (was +10 % until 2026-12-10) | 2   |
| 10 | Breite Front / Broad Front  | E | base weapon: +1 projectile in the spread, +1 jump or +1 hailstone | 2 |
| 11 | Durchnässt / Soaked Through | R | drops pierce 1 more enemy, keeping 50 % damage per enemy passed | 2   |
| 12 | Nachregen / Aftershower     | R | every 2nd volley splits into 3 droplets (80 % damage each) on hit | 1 |

### Element – adds a status to the shots

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 13 | Nässe / Wetness             | C | base weapon hits make enemies *Nass* for 3 s              | 1   |
| 14 | Elektrisiert / Charged      | C | 25 % chance per hit (any projectile): a spark with the hit's full damage jumps to 1 nearby enemy (was 15 % and half damage until 2026-12-08) | 2 |
| 15 | Unterkühlt / Chilled        | R | hits make enemies *Unterkühlt* for 2 s                    | 1   |
| 16 | Böen / Gusts                | R | hits make small enemies *Verweht*                         | 1   |

### Control – helps avoid hits

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 17 | Kompakt / Compact           | C | hitbox 15 % smaller                                       | 2   |
| 18 | Wolkendecke / Cloud Cover   | R | a shell takes one hit, back after 30 s (replaced Aufwind on 2026-12-11) | 1   |
| 19 | Löschwasser / Quench        | R | drops put out soot balls from a tank: 1 / 2 / 2 charges, one back every 4 / 3 / 2 s (2026-12-11) | 3   |
| 20 | Dunst / Haze                | R | enemy projectiles within 60 px of the cloud are 25 % slower | 1 |

### Special – the avatar's own special ability

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 21 | Feuchte Luft / Humid Air    | C | special charges 25 % faster                               | 3   |
| 22 | Aufladung / Static Build-up | C | each kill adds 3 % special charge                         | 2   |
| 23 | Nachhall / Afterglow        | C | for 3 s after the special: +50 % fire rate                | 1   |
| 24 | Zweite Zelle / Second Cell  | R | the special stores 2 charges                              | 1   |

### Risk – strong, with a drawback (epic)

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 25 | Sturmfront / Storm Front    | E | +60 % damage, but the hitbox is 25 % larger               | 1   |
| 26 | Dauerregen / Endless Rain   | E | fire rate ×2 (×3 before 2026-12-11), no special any more  | 1   |
| 27 | Hitzegewitter / Heat Storm  | R | enemies explode on death (area damage that grows with the damage cards since 0.15.0), but enemy projectiles are 15 % faster | 1 |
| 28 | Großwetterlage / Weather Front | R | a third slot and extra projectiles 20 % more often; offered once both slots are taken (2026-12-11) | 1 |

Since 0.15.0 also #74–77 *Tuchfühlung*, *Tiefflug* (epic), *Überspannung* and *Kopfgeld* (rare): [plan 25](25-risk-cards.md).

### Avatar: Regenwolke (rain cloud, start avatar)

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 29 | Sprühregen / Spray          | E | +2 drops per volley (each extra drop counts for 25 %)     | 2   |
| 30 | Platzregen / Downpour       | R | *Wolkenbruch* lasts 50 % longer                           | 1   |
| 31 | Pfützen / Puddles           | R | *Wolkenbruch* makes every enemy it hits *Nass*            | 1   |

### Avatar: Gewitterzelle (thundercell, unlocked by the Factory Stack)

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 32 | Kettenreaktion / Chain Reaction | C | the chain lightning jumps +2 times                    | 3   |
| 33 | Überschlag / Flashover      | R | jumps keep full damage (default: every jump 50 % of the first hit) | 1 |
| 34 | Donnerschlag / Thunderclap  | R | *Unwetter* stuns all enemies on screen for 1 s            | 1   |

Hagelwolke and Regenbogenwolke get three avatar cards each with their campaigns; the
Regenbogenwolke cards (#35–37) are drafted in [plan 04 §7](04-forest-campaign.md#7-cards), the Hagelwolke
cards (#38–40) in [plan 05 §8](05-mountain-campaign.md#8-hail-cloud--the-unlocked-avatar), the Wirbelwolke cards
(#41–43) in [plan 06 §8](06-ocean-campaign.md#8-wirbelwolke--the-unlocked-avatar), the Böenwolke cards (#44–46) in
[plan 07 §8](07-open-pit-campaign.md#8-böenwolke--the-unlocked-avatar), the Polarlichtwolke cards (#47–49) in
[plan 08 §8](08-starry-night-campaign.md#8-polarlichtwolke--the-unlocked-avatar), the Mammatuswolke cards (#70–73) in [plan 24 §4](24-mammatus-cloud.md#4-cards).

## 5. Synergies

Since 2026-12-10 (concept "Upgrade-Karten und Synergien", Fassung 3) every synergy is **base weapon + one card**:
four per cloud, 52 recipes, 50 names since 0.15.0 with thirteen clouds (48 and 46 in 0.13.0, 28 and 26 at first; Gewitterregen and Hagelgewitter stand twice, once from each side). The game
shows them as a recipe (base-weapon icon + card icon), never with a sign of their own. `SYNERGY_DEFS` in
`src/game/cards.ts` holds the pairs.

| Cloud | Card | Synergy (DE / EN) | Bonus |
| --- | --- | --- | --- |
| Regenwolke | Unterkühlt | Eisregen / Freezing Rain | drops make wet; a wet enemy that gets chilled freezes for 1 s |
| Regenwolke | Böen | Schauerböe / Squall | a drop that pushes an enemy back splashes 2 droplets (50 %) on its neighbours |
| Regenwolke | Wetterleuchten | Gewitterregen / Thundershower | drops make wet; bolts +50 % on wet enemies, jump only between them (up to 3) |
| Regenwolke | Sonne im Rücken | Sonnenregen / Sunshower | drops crossing the sun beam split into 3 coloured droplets |
| Gewitterzelle | Elektrisiert | Hochspannung / High Voltage | sparks jump as often as the chain lightning |
| Gewitterzelle | Säureschauer | Batteriesäure / Battery Acid | the bolt jumps to corroded enemies first and keeps its whole damage on them (since 2026-12-27; before: Nässe → Stromschlag, the same with wet enemies) |
| Gewitterzelle | Nieselschleier | Gewitterregen / Thundershower | drizzle makes wet; as above |
| Gewitterzelle | Hagelschauer | Hagelgewitter / Hailstorm | hailstones discharge a spark on hit |
| Regenbogenwolke | Unterkühlt | Halo | the beam hits chilled enemies 25 % harder |
| Regenbogenwolke | Elektrisiert | Lichtbogen / Arc | sparks from the beam jump once more |
| Regenbogenwolke | Sonne im Rücken | Doppelregenbogen / Double Rainbow | the sun beam reaches the whole field, +25 / 40 / 55 % by the sun's level |
| Regenbogenwolke | Nieselschleier | Sprühbogen / Spray Bow | every second the beam fans into 3 for 0.25 s (70 % each) |
| Hagelwolke | Unterkühlt | Glatteis / Black Ice | hail +25 % on chilled enemies |
| Hagelwolke | Böen | Hagelsturm / Hail Gale | a pushed enemy that hits another: both take 2 drops |
| Hagelwolke | Wetterleuchten | Hagelgewitter / Hailstorm | as above |
| Hagelwolke | Windhose | Hagelwirbel / Hail Swirl | stones leaving the whirlwinds' path pierce one enemy more |
| Wirbelwolke | Nässe | Sturmflut / Storm Surge | rings pull wet enemies 50 % harder |
| Wirbelwolke | Unterkühlt | Eiswirbel / Ice Swirl | rings hold chilled enemies of any size |
| Wirbelwolke | Schneegestöber | Schneewirbel / Snow Swirl | rings catch flakes and sling them round (+1 s) |
| Wirbelwolke | Nieselschleier | Wirbelregen / Rain Swirl | droplets through a ring are flung sideways and pierce |
| Böenwolke | Nässe | Schlagregen / Driving Rain | wet enemies fly twice as far |
| Böenwolke | Trockenschauer | Haboob | the burst reaches 70 instead of 45, blows enemy shots away and pushes small enemies back (since 2026-12-27; before: Elektrisiert → Gewitterböe) |
| Böenwolke | Schneegestöber | Schneesturm / Snowstorm | gusts make wet and carry flakes along |
| Böenwolke | Windhose | Böenwalze / Gust Roller | gusts pierce one enemy more and blow enemy shots away |
| Polarlichtwolke | Elektrisiert | Nordlichtfunken / Aurora Sparks | sparks from the curtain jump once more |
| Polarlichtwolke | Unterkühlt | Polarfrost / Polar Frost | chilled enemies in the curtain another 20 % slower |
| Polarlichtwolke | Sonne im Rücken | Sonnenwind / Solar Wind | the curtain +25 % |
| Polarlichtwolke | Schneegestöber | Diamantstaub / Diamond Dust | flakes in the curtain hit twice as hard |

Gone: Löschzug (Löschwasser + Durchnässt) and Wirbelsturm (now Schneewirbel). Freezing Rain, Snowstorm and Rain Swirl
keep their names with new partners.

**What one card adds** (bot, `cloudDps`, half single target and half waves, level 1, 2026-12-10). Control effects
(freeze, pull, slow, push) do not show in these numbers.

| Synergy | gain | Synergy | gain | Synergy | gain |
| --- | --- | --- | --- | --- | --- |
| Eisregen | +1 % | Halo | +18 % | Sturmflut | +2 % |
| Schauerböe | +5 % | Lichtbogen | +8 % | Eiswirbel | +4 % |
| Gewitterregen (Regen) | +18 % | Doppelregenbogen | +56 % | Schneewirbel | +5 % |
| Sonnenregen | +46 % | Sprühbogen | +23 % | Wirbelregen | +15 % |
| Hochspannung | +10 % | Glatteis | +13 % | Schlagregen | +0 % |
| Stromschlag | +32 % | Hagelsturm | +9 % | Gewitterböe | +12 % |
| Gewitterregen (Gewitter) | +36 % | Hagelgewitter (Hagel) | +28 % | Schneesturm | +5 % |
| Hagelgewitter (Gewitter) | +69 % | Hagelwirbel | +15 % | Böenwalze | +27 % |
| Nordlichtfunken | +6 % | Polarfrost | +3 % | Sonnenwind | +21 % |
| Diamantstaub | +9 % | | | | |

### 5a. Extra projectiles of the newer clouds, and a sun that aims (owner, 2026-12-27)

**Sonne im Rücken.** The beam swept blindly to and fro, reached 110 to 170 units and nothing at a distance of 250, level 3
was weaker than level 2, and *Hochdruck* and *Großwetterlage* did nothing for it. Now it turns to the enemy or boss part next to
it (1.4 rad/s, level 3: 2) and sweeps only while none is in reach (240 / 330 / 440). Because it hits far more often, a tick does
40 % of a drop instead of 80 %. *Hochdruck* and *Großwetterlage* speed up the sun and the *Windhose*.

**Two new cards** (both rare, 3 levels, extra slot; not offered to the cloud that has the attack itself):

| Card | Effect | Levels |
| --- | --- | --- |
| Säureschauer / Acid Shower `acidShower` | a thick drop bursts on the first enemy: 120 % damage and 2 stacks of *Zersetzt* on all within 45; boss too; the stacks last 4 s on every cloud | every 1.6 s · 1.3 s · reach 60 |
| Trockenschauer / Dry Shower `dryShower` | a big drop passes everything (220 %), chills for 2 s and bursts at 60 % of the field (150 %, reach 45); 72 % in boss fights | every 1.8 s · falls to 72 % · 1.4 s |

Rejected: *Blutflocken* (+14 / 24 %, looks like Schneegestöber) and a burning-glass sun (up to +79 %, no aiming visible).

**Gain** (bots, `cloudDps`, half single target and half waves, level 1 / 3, in %, synergies included; – = not offered):

| Cloud | Sun before | Sun | Säureschauer | Trockenschauer | Hagelschauer |
| --- | --- | --- | --- | --- | --- |
| Regenwolke | 47 / 47 | 62 / 75 | 35 / 45 | 36 / 49 | 53 / 79 |
| Gewitterzelle | 24 / 29 | 47 / 68 | 49 / 61 | 48 / 64 | 80 / 121 |
| Regenbogenwolke | 64 / 50 | 68 / 77 | 34 / 43 | 38 / 52 | 53 / 81 |
| Hagelwolke | 10 / 11 | 27 / 40 | 30 / 36 | 26 / 33 | – |
| Wirbelwolke | | 19 / 30 | 31 / 35 | 17 / 23 | 26 / 41 |
| Böenwolke | 9 / 13 | 32 / 47 | 36 / 44 | 34 / 44 | 47 / 71 |
| Polarlichtwolke | 22 / 25 | 49 / 65 | 36 / 43 | 31 / 41 | 45 / 71 |
| Tornadowolke | | 14 / 20 | 25 / 28 | 11 / 14 | 17 / 26 |
| Blutschnee | | 26 / 39 | 33 / 39 | 24 / 34 | 36 / 55 |
| Virga | 1 / 3 | 10 / 16 | 24 / 27 | – | 15 / 22 |
| Säurewolke | | 43 / 59 | – | 45 / 59 | 71 / 104 |
| Rostwolke | 17 / 19 | 34 / 48 | 37 / 43 | 35 / 48 | 53 / 79 |

*Hagelschauer* stays the strongest extra; next step if it is still taken every time: a fifth less damage.

**Synergies**: still four per cloud; four pairs changed – Batteriesäure and Haboob above, *Ätzhagel* (plan 20) and *Abendrot*
(plan 21). The ids of the retired ones (`shock`, `thunderGust`, `acidDrizzle`, `rustDrizzle`) are not used again.

## 6. Card look

- Portrait card, hatched in the category colour, light outline, a small hatched symbol
  (drop, bolt, snowflake, sun …), name, one line of effect text, level pips (●●○).
- Rarity: common plain frame, rare with a second inner line, epic with a glowing frame.
- Since 2026-12-10 every card shows a **pictogram** (`src/game/cardIcons.ts`): a base sign for what it affects (the
  cloud's own weapon, the cloud, the special, an enemy, an enemy shot; extra projectiles in a dashed slot frame) and up
  to two small discs for how (more, less, faster, larger, pierce, jump, wet, cold …). Drawn like the sprites: tint,
  hatching at -32°, rough graphite outline; colours from the theme, so light and dark mode work.
- The detail card explains the card in full, lists its levels and shows the synergies it completes on this cloud as
  recipes (base-weapon icon + card icon).

## 7. Decided (2026-12-03)

- No re-roll for now · the clean sky is visual only · the offer before the boss contains an
  epic · no unlockable cards.
- Avatars can fire several projectile types; look, base weapon and special stay unique.
- At most 2 extra projectile types, a third only with *Großwetterlage*; extra projectile types
  fire on their own rhythm.

## 8. Balance (2026-12-06)

Every cloud is measured in the simulation (`src/game/balance.ts`), not computed from its numbers, so aim, reach, area and
pierce all count. No special, no extra projectiles, the cloud cannot be hit.

- **Single target:** one tough enemy held 150, 250 and 400 units below the cloud (near / mid / far), average DPS.
- **Waves:** every section of City and Mountains with enemies at 3× hit points, played by a bot that keeps the cloud
  above the nearest enemy below it at a fixed height; damage per second over all sections.
- **Index:** half single target, half waves, next to the rain cloud (1.00). `balance.test.ts` keeps every cloud within
  ±8 %; `BALANCE=1 npx vitest run src/game/balance.report.test.ts` prints the table, `balance.cards.test.ts` the card
  gains (`CARDS=…`, `LEVEL=…`).

| Cloud | near / mid / far | single | waves | index |
| --- | --- | --- | --- | --- |
| Regenwolke | 66 / 66 / 65 | 65.3 | 69.6 | 1.00 |
| Gewitterzelle | 45 / 45 / 45 | 44.6 | 95.2 | 1.03 |
| Regenbogenwolke | 67 / 67 / 67 | 66.8 | 70.4 | 1.02 |
| Hagelwolke | 51 / 46 / 41 | 46.0 | 89.2 | 0.99 |
| Wirbelwolke | 34 / 41 / 43 | 39.6 | 95.0 | 0.99 |
| Böenwolke | 73 / 42 / 0 | 38.3 | 101.5 | 1.02 |
| Polarlichtwolke | 47 / 47 / 0 | 31.1 | 103.6 | 0.98 |

Rain and rainbow cloud are the single-target clouds; the others trade single-target damage for damage in waves.
**Rainbow cloud stronger** (owner, 2026-12-27). The table measures a wide target right below the cloud, which takes both beams (74 a second; rain cloud 82
with its two drops). Since the two beams of 2026-12-14 there is a gap of 50 units between the feet: a small enemy in the middle takes nothing, below one foot
one beam. With unsteady aim and no cards the cloud was tenth of twelve in waves, and eleventh against bosses with a few cards. The owner chose A and D of four:

| | waves, no cards | boss, few cards | boss, full build |
| --- | --- | --- | --- |
| before | 65 | 152 s | 66 s |
| A: 65 % a beam (55 %) | 73 | 137 s | |
| B: feet closer (15 instead of 25 units), 60 % | 70 | 106 s | |
| C: a third beam in the middle, 45 % each | 76 | 109 s | 53 s |
| D: on through the first enemy at 50 % | 83 | 152 s | |
| **A and D (built)** | **93** | **136 s** | **61 s** |
| rain cloud | 76 | 96 s | 62 s |

Waves: damage a second at double hit points; bosses: seconds with the special, mean of six campaigns. The gap stays; if small enemies still slip through, C closes it.
The index goes to 1.28 (`balance.test.ts`). `BEAM_TWIN_SHARE`, `BEAM_THROUGH`.

Numbers changed for this: bolt 1.33 drops (was 2), every jump 50 % of the first hit (was −20 % per jump, compounding);
hailstone 2.2 drops, pierces 1 (was 3 and 2); swirl ring 1.45 drops per tick (1.31 until 2026-12-08, raised because the playtest statistics showed a slow start; bots 1.05 of the rain cloud), lives 2.4 s, sinks at 35 % of a drop's speed;
gust 1.5 drops; curtain 1.16 drops per tick. The fire rhythm keeps the fraction of a frame it overshot, so +20 % fire rate is
really +20 %.

**Cards:** a card does the same for every cloud.

- Generic cards: *Starkregen* +20 % (it also speeds up the damage ticks of curtain and rings), *Dicke Tropfen* +25 %,
  *Fallwind* +10 % (rings sink at a fixed speed, so faster projectiles no longer weaken the swirl cloud), *Sturmfront* +60 % (+50 % until 0.14.0, plan 16).
  *Großwetterlage* has no damage malus any more: a card without a direct effect is drawback enough, above all early on.
- Each cloud's own weapon cards bring about +20 % per level (average of single target and waves; cards that only work on
  groups bring +25 to +40 % in waves): *Kettenreaktion* +2 jumps, *Nachregen* every 2nd volley (80 % droplets),
  *Durchnässt* keeps 50 % per enemy passed, *Breite Front* / *Sprühregen* each extra projectile 25 %, *Graupel* every 2nd
  hailstone (level 2: every one) with splinters of 3.5 drops, *Gischt* droplets of 1.6 drops, *Sturmwarnung* 5 damage,
  *Fallböe* also +5 % damage per level, *Korona* also +20 % damage per level, *Nachleuchten* trail 0.12 drops per tick.

## 9. Coins and the shop (2026-12-06)

Decided with the owner: coins are collected with a magnet, the shop replaces every free pick, 4 offers, coins only count
within a run, prices by rarity only, about 1–2 cards per shop when most coins are collected, reroll fee ×1.5 per reroll and
reset in every shop, offers can be locked.

- **Coins** (`src/game/coins.ts`): every section is worth **60 coins** (section 1: **80**, since 2026-12-08: most playtest runs died in section 2 after a first shop of one card), spread over its enemies in proportion to their
  points (flowers and animals are saved, not defeated: none). An elite adds **20**. A defeated enemy bursts into coins
  (at most 6 per enemy, bigger ones carry more); they drift up to the cloud's height and hover there, blink out after
  9 s. A coin that comes within **80 units** is caught: from then on it flies straight to the cloud, ever faster,
  follows it wherever it moves and is always collected (owner, 2026-12-07). A section only ends once its coins are collected or gone.
  Since 0.13.2 (owner, 2026-12-27) coins stay in view: the burst stops 10 units before every edge of the field. Enemies do, too
  (`keepInView`): at the sides they keep so far from the edge that their drawing and their whole sway fit. Measured over all campaigns
  before: gulls spent 7 % of their time partly and 3.5 % wholly outside, plastic bags 7 / 0.7 %, jelly bags 3.9 / 1.5 %; now none.
  Exceptions by design: cable cars and planes cross the field, locusts and the dust devil fly off at the end, mid-bosses keep their own moves.
  Since 2026-12-12 a section ends as soon as its last enemy is down (it no longer waits for its time to run out): every
  coin still out is caught at once and flies to the cloud, and the shop opens when the last one arrives.
- **Shop** (`src/game/shop.ts`): 4 different cards. **Prices:** common 25, rare 40, epic 60. Any number can be bought;
  a bought place shows *Bought* until the next reroll. **Reroll** replaces every offer that is not locked: 8 coins, each
  further one in the same shop 1.5× the one before (8, 12, 18, 27 …), back to 8 in the next shop. A **locked** offer
  stays through rerolls and opens the next shop in its old place (2026-12-12; unless it reached its maximum level).
- Measured with the balance bot, which chases enemies and never goes for coins: 25–64 coins per section (city, forest,
  ocean, mine). A player who collects on purpose gets more: 1–2 common cards or a rare one per shop, saving for an epic.
- HUD: the coins under the score. The boss test level keeps its free picks.
- The shop's title says *Abschnitt X von Y geschafft* / *Section X of Y cleared* (before the boss also *Der Boss wartet*).
  **Meine Upgrades** / *My upgrades*, in the shop and in the pause menu, lists every card of the run with its level and what
  that level does, and the active synergies as recipes (2026-12-12).

## 10. Card revision (2026-12-10)

- Renamed: Starkregen → **Hochdruck**, Dicke Tropfen → **Wucht**, Fallwind → **Rückenwind**, Feuchte Luft →
  **Schwüle**, Nieselregen → **Nieselschleier**, Dauerregen → **Dauertief**, Kettenreaktion → **Kettenblitz** (ids
  unchanged).
- Merged: **Sprühregen** (rain cloud, max 3: +2/+4/+6 drops) takes the rain cloud's Breite Front; **Breite Front** is
  the hail cloud's alone. **Platzregen** (max 2) takes Pfützen: level 1 Wolkenbruch 6 s, level 2 its drops make wet.
  Old runs that hold `puddles` still show its name in the statistics.
- No card is barred from a cloud any more (the `not` rule is gone): every projectile card pairs with some base weapon.
  The Night's campaign exclusion stays.
- New, rare, max 1: **Blitzableiter** (Gewitterzelle: each bolt destroys one enemy shot near its first target; since 2026-12-13 at most one every 0.8 s, at a high fire rate it cleared the field),
  **Blendung** (Regenbogenwolke: beam-hit enemies aim badly for 1 s), **Fangring** (Wirbelwolke: rings catch small
  enemy shots), **Sturmtief** (Böenwolke: Orkan 30 % longer), **Lichtschleier** (Polarlichtwolke: the curtain keeps
  hurting an enemy 1 s after it left). Each cloud now has 4 own cards.

### Feedback of 2026-12-10

- **Wucht vs. Rückenwind**: the bot measured Wucht at about +20 % per level and Rückenwind at +8 %. Now Wucht gives
  +20 % damage and 10 % size, Rückenwind +20 % damage and 30 % speed: both about +13 to +18 % per level (by cloud);
  Wucht keeps its third level.
- Shop tiles show the category by name over the card's name (a square in its colour); the left edge is part of the rarity frame, 6 px wide (2026-12-10).

## 11. Open questions

None at the moment; numbers are settled in playtests.

Implemented (first version of *Wolkenbruch*): full charge after 25 s or by kills, lasts 4 s, fire rate ×2.5 and +2 drops (front still within the cloud's width); cards 21, 22 and 30 are in the game.
Implemented (thundercell): bolt every 0.3 s (damage 2) hits the nearest visible target and jumps 2 times (−20 % per jump); *Unwetter* works like Wolkenbruch with 2 extra jumps; cards 32 to 34 are in the game. Drop-front cards (Broad Front, Spray, Soaked Through) and Downpour are offered to the rain cloud only.

Implemented (statuses): *Nass* (bolts do +25 %, 3 s), *Unterkühlt* (it and its shots 20 % slower, 2 s) and *Verweht* (small enemies pushed back by 14 units, aim thrown off, 1 s) with cards 13 to 16 (Charged: a spark with half damage to the nearest enemy within 80 units); bosses are not affected. 

Implemented (projectile cards 1 to 6 and Weather Front, card 28): every extra type fires on its own rhythm and Heavy Rain speeds it up; two slots, a third with Weather Front; once the slots are full only level-ups of owned types are offered. Heat Lightning (small bolt, jumps once or twice), Snow Flurry (4, 6, 8 flakes every 1.6 s, wet; 2.6 s lifetime at level 3), Sun Behind (rainbow beam, 110 / 170 units, wider sweep at level 3), Hail Shower (3 or 4 stones, pierce 2), Whirlwind (one, a second at level 3; 14 units contact range, Verweht), Drizzle Veil (a droplet every 0.05 s, wet at level 3; thundercell only). Synergies in the game: Gewitterregen (bolts +50 % on wet enemies and jump only between wet ones, up to 3 times), Eisregen (a wet enemy that gets chilled freezes for 1 s) and Wirbelregen (drops passing a whirlwind are flung sideways and pierce one more).

Implemented (2026-12-04, the rest of the pool and all synergies):

- Cards: *Nachregen* (rain cloud: every 5th volley's drops split into 3 droplets of 40 % damage on hit), *Löschwasser* (drops – base, droplets, Drizzle Veil – put out soot balls; bottle caps are not soot; only offered when the cloud has drops), *Dunst* (enemy shots within 60 units of the cloud move 25 % slower), *Nachhall* (3 s of +50 % fire rate after the special), *Zweite Zelle* (the special stores 2 charges; the button shows ×2), *Pfützen* (Wolkenbruch drops make enemies wet), *Dauerregen* (fire interval halved, no special: the button disappears and special cards are no longer offered), *Hitzegewitter* (a defeated enemy explodes: 10 damage within 38 units plus both radii, drawn as an ember ring; enemy and boss shots 15 % faster).
- Synergies: *Sonnenregen* (a base drop crossing the rainbow beam sheds a red and a yellow droplet of half damage), *Hagelgewitter* (a hailstone hit sends a spark of half its damage to the nearest enemy within 80 units), *Schneesturm* (whirlwind contact makes enemies wet; flakes it catches are flung outward and live 1 s longer), *Löschzug* (every quenched soot ball becomes a new drop), *Hochspannung* (a spark jumps on like chain lightning, 1 + Chain Reaction times, −20 % per jump unless Flashover).
- Offer: a card that would complete a synergy shows "Synergy: …"; the rarity weights shift by 3 points per section from common to rare (70/25/5 in section 1, 58/37/5 before the boss).
- Card look: level pips (●●○), rare cards with an inner line, epic cards with a glow, projectile cards show their projectile (Heat Lightning has no sprite, it is drawn in code). Still open: the hatched card background and a small symbol per category (needs art).

Rebalanced (2026-12-04, rarity follows strength): measured as damage per second against one target, Spray (×2.55 / ×3.61) and Broad Front (×2 / ×3) were far above every other card, while Afterglow (about +6 %), Charged (+7.5 % per level) and Wetness (only with bolts) were weak; Second Cell, Heat Storm and Weather Front add little raw power. Epic is now Broad Front, Spray, Storm Front and Endless Rain (fire rate ×3, because ×2 only cancelled the lost special); Afterglow, Charged and Wetness are common; Second Cell, Heat Storm and Weather Front are rare. The rarity is rolled first (70 / 25 / 5, shifting by section), then a card of that rarity, so the shares no longer depend on how many cards a rarity has (before: about 55 / 43 / 3 for the rain cloud).

### Balance pass of 2026-12-11 (owner's playtest)

- *Dauertief* / Endless Low: fire rate ×2 (was ×3). Three times the damage for 60 coins outdid three levels of
  *Hochdruck* (+60 % for 75 coins) by far.
- Lightning on bosses (owner, 2026-12-26, 0.12.2): the chain lightning and *Wetterleuchten* jump on to other boss parts with hit
  points of their own; until then the whole boss was one target and *Kettenblitz* did nothing there. Zones that share hit
  points count once, so nothing changes at the Factory Stack. Sparks still jump to enemies only. Bots, thundercell, seconds a
  boss of the campaigns lasts on average (rain cloud with the same cards: 81):

  | Cards | Before | **Other parts** | Every zone (not taken) |
  | --- | --- | --- | --- |
  | Hochdruck 2, Wucht 2 | 144 | **125** | 114 |
  | the same, Kettenblitz 3 | 137 | **118** | 101 |

  Every zone would hit one part several times: the combine with its ten zones fell in 85 instead of 147 s.
- Thundercell: the chain lightning jumps once from the start (was twice); *Kettenblitz* adds 1 jump per level as before
  (2 / 3 / 4 jumps).
- Swirl cloud: a ring every 0.27 s (`RING_INTERVAL_FACTOR` 1.8, was 3.6): twice as many rings.
- Rainbow cloud: the beam is 50 % wider (`BEAM_WIDTH` 1.5), in the hit test and in the drawing.
- Aurora cloud: the curtain is 20 % wider (1.8 cloud widths, 3 in the special) and 10 % longer (44 % of the field).
- The bots (`balance.report.test.ts`) now put the thundercell at 0.75 and the swirl cloud at 1.40 of the rain cloud;
  `balance.test.ts` keeps them there. Player feel outranks the bots: the thundercell's bolts never miss, and fast soot
  flakes slip between the swirl cloud's rings in play.

### Card pass of 2026-12-11 (owner's playtest)

- *Aufwind* is gone (a more direct cloud was next to useless). **Wolkendecke** / Cloud Cover takes its place (control,
  rare, max 1): a shell of cloud takes the next hit, from a shot (used up), an enemy, a boss hazard or a glass shard's
  focus; a second of grace follows, and the shell builds up again over 30 s. Drawn as a doubled pencil ellipse that
  shimmers around the cloud, a burst with eight shards when it breaks, and a dotted arc growing back from the top.
- *Löschwasser* / Quench is a tank: rare (was epic) and stackable, 1 / 2 / 2 charges, one back every 4 / 3 / 2 s. Each
  soot ball put out takes a charge; an empty tank puts out nothing.
- *Wucht* / Impact is a pure damage card: +25 % per level, the shots keep their size (larger shots helped only some
  clouds).
- *Großwetterlage* / Weather Front is offered only once both extra projectile slots are taken, and besides the third
  slot every extra projectile fires 20 % more often.
- *Rückenwind* stays as it is until a new idea that fits every cloud is chosen.

### Card pass of 2026-12-12

- *Rückenwind* / Tailwind is **Schwung** (momentum): each hit on the same target makes the next hits on it 5 % stronger,
  up to +50 % (level 2: +80 %); at most one step every 0.1 s, so beams, rings and curtains that hit every frame build no
  faster than a quick volley. Every enemy and boss part keeps its own momentum, so switching targets starts from
  nothing; a target not hit for 1 s loses it. The old +20 % damage and +30 % shot speed are gone.
- *Fangring* / Catch Ring works like Quench's tank: rare, stackable (max 3), 1 / 2 / 2 shots, one back every 4 / 3 / 2 s.
  Each small enemy shot a ring catches takes a charge.

### Balance pass of 2026-12-29 (0.14.1, owner: area clouds are easy on *Extrem*, thundercell and rain cloud overrun)

- **Swirl rings** hurt at most 2 different enemies in their whole life (`RING_TARGETS`), *Strudel* +1 per level. **Acid splash:** the 2 nearest neighbours,
  3 with *Säurespritzer*, half a drop of damage (was one), the card 0.875 (was 1.75). **Virga:** every hit halves a drop's way and
  its burst ([plan 19](19-virga.md) §6c). Harmless ones (flowers, animals, moths), mid-bosses and bosses do not count and are always hit.
- **Bolt** 1.6 drops (was 1.33). ***Extrem*, waves 1 and 2:** half of the extra small enemies ([plan 23](23-extreme.md)).
- Left alone: limits of 3 to 5 for the curtain and the tornado's funnel, and less pierce for Virga (first try), changed next to nothing.
- Dodging bots in City, forest, ocean and mine, hits a minute before → after; wave 1 without cards, waves 2 and 4 with a small build of shared cards:

  | | Extrem W1 | W2 | W4 | Schwer W1 | W2 | W4 |
  | - | - | - | - | - | - | - |
  | Wirbelwolke | 3.9 → 4.9 | 5.2 → 6.3 | 7.3 → 8.7 | 3.2 → 4.0 | 4.6 → 6.1 | 6.8 → 7.2 |
  | Säurewolke | 5.1 → 9.4 | 4.9 → 14.6 | 8.3 → 14.3 | 4.6 → 6.8 | 6.0 → 12.8 | 7.7 → 12.8 |
  | Gewitterzelle | 18.8 → 12.9 | 23.1 → 18.4 | 26.7 → 24.7 | 9.5 → 4.7 | 22.0 → 14.2 | 23.8 → 20.4 |
  | Regenwolke | 11.0 → 8.9 | 18.5 → 14.7 | 19.6 → 20.4 | 8.0 → 8.0 | 11.3 → 11.3 | 11.5 → 13.0 |

  Two seeds a figure (one for some), so a difference below about 2 means nothing; the rain cloud on *Schwer* did not change at all.
- The acid cloud with *Säurespritzer* on *Extrem*, waves 2 / 4: 2.9 / 3.9 with 1.75 drops, 5.0 / 5.3 with 0.875 (14.6 / 14.5 without the card).
- World tour, pass 1, waves 2 / 4: swirl cloud 10.2 / 13.9 → 13.3 / 17.2, acid cloud 17.6 / 21.5 → 20.0 / 25.1, thundercell 23.5 / 27.6 → 22.3 / 22.6.
- **Watch:** with *Wucht* a jump of the bolt now kills the smallest enemies at once. Together with one level of *Kettenblitz* the thundercell drops from
  21.5 to 5.0 hits a minute in wave 2 on *Extrem* (12.4 → 2.9 on *Schwer*). With a bolt of 1.5 it stays at 16.0, and 22.2 without the card.
