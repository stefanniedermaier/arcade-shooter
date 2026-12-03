# Plan 02 – Upgrade cards (first draft)

Status: draft for review. All numbers are starting values for playtests, not final balancing.
German card names are the in-game names; English names are for the code and the English UI.

## 1. Rules

- **When:** after each of the 5 sections of a run, and after every elite enemy (e.g. the oil
  drop), the run pauses and offers **3 cards; the player takes 1**. That is about 8–12 picks
  per run.
- **Rarity:** common / rare / epic, weighted about 70 / 25 / 5. After an elite enemy at least
  one card is rare or better. The weights shift slightly towards rare in later sections.
- **Levels:** many cards can be taken several times (shown as "max N"). A card at its maximum
  level no longer appears.
- **Avatar cards** only appear when playing that avatar.
- **No extra lives, no shields.** The decision "one hit ends the run, no cushioning" stands;
  the *Control* cards help the player avoid hits, they never absorb one.
- **Synergies:** certain pairs unlock a named bonus as soon as both are owned (§4). The card
  offer shows a small marker when a card would complete a synergy.
- A run's cards are lost when it ends; only avatars are permanent (plan 01).

## 2. Status effects

Element cards put enemies into a status. Each lasts a few seconds and is shown on the enemy as
a coloured hatching overlay.

| Status      | Effect on the enemy                                   | Colour  |
| ----------- | ----------------------------------------------------- | ------- |
| Nass        | takes +25 % lightning damage                          | blue    |
| Unterkühlt  | it and its projectiles move 20 % slower               | ice white |
| Verweht     | pushed back, its aim is thrown off for 1 s            | grey    |

## 3. Card pool (release 1: rain cloud and thundercell)

Category colour = card frame colour: **Weapon** blue · **Element** violet · **Control** green ·
**Special** yellow · **Risk** red. Rarity: C common, R rare, E epic.

### Weapon – changes the base weapon of every avatar

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 1  | Starkregen / Heavy Rain     | C | +20 % fire rate                                           | 3   |
| 2  | Dicke Tropfen / Fat Drops   | C | +25 % damage, projectiles 15 % larger                     | 3   |
| 3  | Fallwind / Downdraft        | C | projectiles 30 % faster, +10 % damage                     | 2   |
| 4  | Breite Front / Broad Front  | R | +1 projectile in the spread (rain) or +1 jump (lightning) | 2   |
| 5  | Durchnässt / Soaked Through | R | projectiles pierce 1 more enemy                           | 2   |
| 6  | Nachregen / Aftershower     | R | every 5th shot splits into 3 droplets on hit              | 1   |

### Element – adds a status to the shots

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 7  | Nässe / Wetness             | R | hits make enemies *Nass* for 3 s                          | 1   |
| 8  | Elektrisiert / Charged      | R | 15 % chance per hit: a spark jumps to 1 nearby enemy      | 2   |
| 9  | Unterkühlt / Chilled        | R | hits make enemies *Unterkühlt* for 2 s                    | 1   |
| 10 | Böen / Gusts                | R | hits make small enemies *Verweht*                         | 1   |

### Control – helps avoid hits

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 11 | Kompakt / Compact           | C | hitbox 15 % smaller                                       | 2   |
| 12 | Aufwind / Updraft           | C | the cloud follows the input 15 % more directly            | 2   |
| 13 | Löschwasser / Quench        | R | own projectiles put out soot balls they touch             | 1   |
| 14 | Dunst / Haze                | R | enemy projectiles within 60 px of the cloud are 25 % slower | 1 |

### Special – the charged special ability

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 15 | Feuchte Luft / Humid Air    | C | special charges 25 % faster                               | 3   |
| 16 | Aufladung / Static Build-up | C | each kill adds 3 % special charge                         | 2   |
| 17 | Nachhall / Afterglow        | R | for 3 s after the special: +50 % fire rate                | 1   |
| 18 | Zweite Zelle / Second Cell  | E | the special stores 2 charges                              | 1   |

### Risk – strong, with a drawback (epic)

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 19 | Sturmfront / Storm Front    | E | +50 % damage, but the hitbox is 25 % larger               | 1   |
| 20 | Dauerregen / Endless Rain   | E | fire rate ×2, but no special any more                     | 1   |
| 21 | Hitzegewitter / Heat Storm  | E | enemies explode on death (area damage), but enemy projectiles are 15 % faster | 1 |

### Avatar: Regenwolke (rain cloud, start avatar)

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 22 | Sprühregen / Drizzle        | C | +2 drops in the spread, −15 % damage per drop             | 2   |
| 23 | Platzregen / Cloudburst+    | R | *Wolkenbruch* lasts 50 % longer                           | 1   |
| 24 | Pfützen / Puddles           | R | *Wolkenbruch* makes every enemy it hits *Nass*            | 1   |

### Avatar: Gewitterzelle (thundercell, unlocked by the Factory Stack)

| #  | Name (DE / EN)              | R | Effect                                                    | Max |
| -- | --------------------------- | - | --------------------------------------------------------- | --- |
| 25 | Kettenreaktion / Chain Reaction | C | the chain lightning jumps +1 time                     | 3   |
| 26 | Überschlag / Flashover      | R | jumps keep full damage (default −20 % per jump)           | 1   |
| 27 | Donnerschlag / Thunderclap  | R | *Unwetter* stuns all enemies on screen for 1 s            | 1   |

## 4. Synergies

| Synergy (DE / EN)          | Needs                            | Bonus                                                        |
| -------------------------- | -------------------------------- | ------------------------------------------------------------ |
| Gewitterregen / Thundershower | Nässe + Elektrisiert          | sparks always jump between *Nass* enemies, up to 3 times     |
| Eisregen / Freezing Rain   | Nässe + Unterkühlt               | *Nass* enemies that get *Unterkühlt* freeze for 1 s          |
| Sturmtief / Depression     | Böen + Breite Front              | pushed-back enemies hit their neighbours                     |
| Löschzug / Fire Brigade    | Löschwasser + Durchnässt         | every quenched soot ball becomes an own drop                 |
| Hochspannung / High Voltage | Elektrisiert + Kettenreaktion   | sparks count as chain lightning and can jump on              |

## 5. Card look

- Portrait card, hatched in the category colour, light outline, a small hatched symbol
  (drop, flash, snowflake …), name, one line of effect text, level pips (●●○).
- Rarity: common plain frame, rare with a second inner line, epic with a glowing frame.

## 6. Open questions

1. One free re-roll of the offer per run?
2. Should cleaning the sky have a game effect (cards that reward a clean sky), or stay
   purely visual?
3. Card offer after the last section before the boss: normal, or a guaranteed epic?
4. Which cards appear only after they have been unlocked (none in release 1, or a few as a
   small reward for the first boss)?
