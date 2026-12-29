# 19 – Virga

Status: **Fassung 2 implemented** in 0.12.1 (owner, 2026-12-25, after a tester's idea: salvos of three piercing drops that
shrink and burst); since 0.12.2 the drops of a salvo fall one after another (owner, 2026-12-25). Fassung 1 (0.11.0: dense rain in four streaks down to half the field) is in the git history. Sketch of
the cloud: [sketches-new-clouds.html](../design/sketches/sketches-new-clouds.html).

## 1. Idea

*Virga* are fall streaks: rain that evaporates on its way down and never reaches the ground. Evaporation cools the air,
and in reality that makes dry downbursts. Both become the mechanic. The cloud asks: **where do I draw my line?**

## 2. Fit with the other clouds

| Cloud | Range | What it rewards |
| --- | --- | --- |
| Böenwolke | half field, knockback | staying close |
| Polarlichtwolke | a fixed curtain below the cloud | staying close |
| Tornadowolke | grows while standing still | standing still |
| **Virga** | **63 % of the field (72 % at bosses), then a burst; leaves cold air there** | **lining up columns, timing salvos** |

## 3. Look

A high, bright cloud with a flat, smooth underside, cool blue-grey, no face. Its **big drops** get smaller the further they
fall. At the limit they **burst**: short strokes flying outwards. The **cold air** they leave is a patch of hatched mist
puffs with frost stars that spreads and thins out (`drawCold`; until 0.12.1 outlined capsules, which looked artificial).
Enemies in it get the known *Unterkühlt* mark.

## 4. Base weapon, special

| | **Virga** |
| - | --------- |
| Base weapon | ***Fallstreifen* / Fall Streaks**: every **1.1 s** a salvo of **3 big drops** that pierce everything (each hit halves the way left, §6c), **one after another**, 0.13 s apart, each from where the cloud is then (side by side, 17 apart, in 0.12.1). A higher fire rate shortens the pause between salvos, not the gap between drops (owner, 2026-12-26): but the pause always stays at least three gaps long (`VIRGA_PAUSE`, owner, 2026-12-27, §6b); from there on both shrink together, and no drop is lost. Each carries **4.18** drops (4.4 until 0.13.0) of damage under the cloud and shrinks to 35 % of its size and 60 % of its damage. |
| Burst | at **63 %** of the field height below the cloud (72 % in boss and mid-boss fights, never below the field) a drop **evaporates**: 1.425 drops of damage (1.5 until 0.13.0) within 45. |
| Cold air | stays there for **2 s**; enemies crossing it are chilled (*Unterkühlt*: slower). |
| Special | ***Trockene Fallböe* / Dry Downburst**: **stops every enemy in the lower half for 1 s** and lays cold air **across the full width**; for 4 s a salvo has **2 drops more**, bursts are **60 % wider** and the reach is 72 %. |
| Role | pierces columns; a missed salvo costs more than a missed drop. |

## 5. Avatar cards

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 58 | Feuchte Luft unten / Moist Air Below | C | +15 % range and burst radius per level (the limit stays inside the field) | 2 |
| 59 | Kaltluftsee / Cold Pool | R | the cold air lasts 3.5 s and is 30 % wider | 1 |
| 60 | Dichter Schleier / Dense Veil | C | +1 drop per salvo per level | 2 |
| 61 | Verdunstungskälte / Evaporative Cooling | R | every big drop that evaporates charges the special by 1.5 % (drizzle: 0.2 %) | 1 |

## 6. Synergies

| Card | Synergy (DE / EN) | Bonus |
| --- | --- | --- |
| Nässe | Feuchte Schicht / Damp Layer | above wet enemies a drop falls on after its burst and hits them too |
| Unterkühlt | Kaltfront / Cold Front | the layer chills twice as long and by 35 % instead of 20 % |
| Nieselschleier | Nieselstreifen / Drizzle Streaks | the drizzle evaporates at the same limit and thickens the layer (+50 % width) |
| Böen | Fallwind / Katabatic Wind | enemies in the layer are pushed down a little, out of the range and back in |

## 6a. Balance

Fassung 1 was rated 1.18 of the rain cloud by the bots of `balance.ts`, which stand close and give the rain cloud one drop
instead of its two. Measured as in play (unsteady aim, the real rain cloud), damage per second with *Hochdruck* 3 and
*Wucht* 2 (2026-12-25):

| Variant | Near (150) | Far (450) | Boss from the top | Boss from close |
| --- | --- | --- | --- | --- |
| rain cloud | 198 | 191 | 161 | 165 |
| Fassung 1 | 236 | **0** | 94 | 213 |
| Fassung 1, 43 % more damage | 334 | 0 | 119 | 296 |
| the same with 70 / 80 % reach | 334 | 314 | 289 | 296 |
| salvo every 1.5 s (the tester's idea) | 217 | 226 | 160 | 182 |
| salvo every 0.75 s | 213 | 220 | 158 | 183 |
| **salvo every 1.1 s (chosen, as implemented)** | 205 | 222 | 157 | 173 |

The owner found 1.5 s too harsh. In waves with two to three times the hit points Virga sits level with the swirl cloud,
well above a rain cloud without cards, because its drops pierce; `balance.test.ts` expects 1.95 there (1.8 until 0.12.2). If waves turn out too
easy, lower `VIRGA_BURST_SHARE` or `VIRGA_END_DAMAGE` first: bosses hardly notice.

One after another instead of side by side (0.12.2), damage per second before → after; swaying aim is closest to play:

| Cards | Perfect aim | Swaying, near | Swaying, far | Swaying widely | Waves (forest / city / mountains) |
| --- | --- | --- | --- | --- | --- |
| none | 78 → 95 | 59 → 62 | 77 → 81 | 34 → 33 | 163/158/156 → 165/161/156 |
| Hochdruck 3, Wucht 2 | 187 → 232 | 141 → 149 | 189 → 194 | 83 → 84 | 175/181/178 → 177/180/174 |
| Dichter Schleier 2 | 102 → 159 | 92 → 104 | 119 → 136 | 56 → 57 | 171/176/173 → 178/178/172 |
| Rückenwind 2 | 135 → 169 | 103 → 107 | 136 → 144 | 52 → 54 | 163/167/164 → 165/172/165 |

So the damage values stay. A steady hand gains most with *Dichter Schleier*, whose outer drops used to miss.
The other side of it: held still, a salvo leaves one patch of cold air 44 wide instead of about 78, and its bursts reach 45 to
each side instead of 62. Moving sideways during the salvo spreads both.

**Reach 10 % shorter** (owner, 2026-12-26: 70 → 63 %, bosses and downburst 80 → 72 %). Every boss and mid-boss can still be
hit from the top edge; bots with *Hochdruck* 2, *Wucht* 2 and *Nässe*, swaying aim, seconds on average before → after:

| Cloud's height | Bosses | Mid-bosses (Schwer) |
| --- | --- | --- |
| top edge (40) | 76 → 86 | 44 → 34 |
| 110 | 85 → 78 | 46 → 43 |
| 200 | 78 → 78 | 38 → 38 |

Waves lose about 1 %. Each value is seven single fights, so it scatters; the longest is the mountain boss from the top
edge (89 → 117 s).

*Rückenwind* loses its momentum after 1 s, shorter than the pause between salvos: for Virga it lasts 2.5 s and a hit counts
four times (`VIRGA_MOMENTUM`).

## 6b. Salvos at a high fire rate, damage −5 % (0.13.1)

Owner, 2026-12-27, with a video: at a high fire rate the salvos could not be told apart, it looked like a steady stream. The rule of
2026-12-26 (only the pause shrinks) left hardly a pause. Now the gap is min(0.13, time between salvos / (drops − 1 + 3)):

| Cards | Drops | Gap before → now | Pause before → now |
| --- | --- | --- | --- |
| none | 3 | 0.13 → 0.13 s | 0.84 → 0.84 s |
| Hochdruck 3 | 3 | 0.13 → 0.13 s | 0.43 → 0.43 s |
| Hochdruck 3, Dichter Schleier 2 | 5 | 0.13 → 0.10 s | 0.17 → 0.29 s |
| the same in the downburst | 7 | 0.10 → 0.08 s | 0.10 → 0.23 s |

Damage 5 % lower on single targets, as wished (bots: without cards 107 → 102, *Hochdruck* 3 and *Wucht* 2 256 → 242; the rain cloud 66 and
159); waves lose under 1 %, as the drops pierce. `balance.test.ts` expects 1.86 (was 1.95).

## 6c. Every hit costs range (0.14.1)

Owner, 2026-12-29: each hit shortens the way a big drop still falls, like the hailstones that only pass a limited number of enemies. Each enemy hit leaves a
drop **half** of its way to the limit (`VIRGA_HIT_KEEP`); it shrinks and evaporates that much sooner. Its burst loses **half** its damage per hit too (`VIRGA_HIT_BURST`). Harmless ones, mid-bosses and bosses cost nothing.

The shorter way alone weakened the cloud hardly at all, whatever the share: the drop then bursts in the middle of the swarm instead of below it. Index of `balance.ts` (rain cloud = 1):

| Way left after a hit | Burst as it is | Burst halved per hit |
| --- | --- | --- |
| 100 % (before) | 1.85 | – |
| 70 % | 1.84 | – |
| 50 % | 1.84 | **1.67 (chosen)** |
| 35 % | 1.86 | 1.66 |
| 20 % | 1.94 | – |

Dodging bots, with both changes, hits a minute in waves 1 / 2 / 4: *Extrem* 10.9 / 15.9 / 21.9 → 12.4 / 16.8 / 23.8, *Schwer* 9.7 / 14.5 / 17.4 → 9.0 / 14.6 / 20.0;
world tour, pass 1, waves 2 / 4: 18.6 / 20.8 → 18.8 / 24.1, and enemies live 6.0 instead of 4.4 s. Bosses last 0 to 18 % longer.

## 7. Unlock

Key achievement *Unterwegs* (lap 1 of the world tour) or 18 achievements (plan 17; 20 until 0.11.1).

## 8. Risks

- A missed salvo costs 1.1 s: the playtest decides whether that feels fair.
- *Verdunstungskälte* charges with every salvo now, as nothing stops the drops; 1.5 % keeps it at the old 4 % a second.
