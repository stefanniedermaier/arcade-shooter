# 20 – Säurewolke / Acid Cloud

Status: **Fassung 2 implemented** in 0.11.1 (owner, 2026-12-23: the first version was too close to the rain cloud, and
its slowed shots clogged the field; of three variants the owner chose B, *Zersetzung*, with the splash of variant A as a
card). Fassung 1 (0.11.0: drops that slowed enemy shots and gained stages) is in the git history. Numbers are starting
values for bot runs and playtests. Fassung 1 came back in 0.12.0 as a cloud of its own, the *Rostwolke* ([plan 21](21-rust-cloud.md)). Sketch of the look: [sketches-new-clouds.html](../design/sketches/sketches-new-clouds.html).

## 1. Idea

Its *Ätzperlen* eat into whatever they hit. Every hit lays **Zersetzt**, and a corroded enemy takes more from
everything – the cloud's own pearls, sparks, element cards, splashes. The cloud asks: **whom do I corrode first?**
It marks targets for everything else rather than killing them fast itself.

## 2. Fit with the other clouds

No other cloud makes enemies take more damage from all sources. Blutschnee's *Schliff* is the nearest (stacks on an
enemy), but Schliff only adds to Blutschnee's own damage and bursts at the end of the special; Zersetzt multiplies every
hit. The rain cloud covers the field with drops; the acid cloud fires one narrow stream – it rewards aiming at the big
targets.

## 3. Look

- The cloud stays as in Fassung 1: round, pale yellow-green with an olive shade, no toxic green, no face.
- **Ätzperlen**: small round pearls in yellow-green with a pale highlight and a faint glow (sprite `acidBead`).
- **Zersetzt**: a green ring round the enemy, one piece per stack, starting at the top; the ring is the readout. The boss
  wears it round the part hit last (0.12.0).
- Since 0.12.0 the pearls are drawn larger and pull a fine thread of acid, and *Säurenebel* is visible: green hatched puffs
  (`fogPuff`) rise from the bottom with bubbles, behind everything that plays.
- Contrast (2026-12-24): at least 3:1 against the paper in every campaign, by the fill or the rim. On light paper the
  pearls and rings are dark green (`BEAD_TINT`, `ROT_RING`), also to keep them apart from the prairie's green spray; pearls
  have a rim (`BEAD_EDGE`), rings a contrasting line underneath, enemy shots a rim while the fog lasts (`ACID_RIM`).
- **Splash**: a short green burst that widens and fades, its rim in the colour of the Zersetzt ring (dark green on light paper).
- Enemy shots are never changed – a shot is either there or dissolved.

## 4. Base weapon, special

| | **Säurewolke** |
| - | -------------- |
| Base weapon | ***Ätzperlen* / Etching Beads**: one pearl per volley in a narrow, fast stream (a volley every **half** drop rhythm, 15 % faster than a drop), **0.42** of a drop's damage each (0.4 until 2026-12-27). *Breite Front* and similar add pearls side by side, 8 apart. |
| Status | ***Zersetzt* / Corroded**: +1 stack per hit, at most **5**. Each stack: **+8 % damage from every source** and **6 % slower fire** (at least half). **4 s** without a hit and all stacks are gone. A dying enemy passes **half** its stacks (rounded up) to its **two** nearest neighbours within 90. The boss keeps one stack count for all its parts. |
| Splash | since 2026-12-27 every kill splashes the enemies within **60**: **1** drop of damage and **1** stack, on top of the stacks a corroded enemy passes on (`SPLASH_BASE`); since 2026-12-29 only the **2** nearest and **0.5** drops (plan 02 §8) |
| Defence | a pearl that meets an enemy shot **dissolves** it and is used up. Since 0.12.1 this takes acid from a **store**: 2 shots, refilled by 1 a second; when it is empty, pearls fly through shots. Two dots over the cloud show the store. |
| Special | ***Säurenebel* / Acid Fog**: every enemy on screen and the boss at once at the most stacks; while the fog lasts (4 s) no stack wears off. The fire does not speed up. |
| Role | bosses and elites; strong with element cards (sparks, chill, wetness), weaker against wide, weak waves. |

## 5. Avatar cards

The card ids of Fassung 1 stay, so saves, runs and statistics keep them.

| # | Name (DE / EN) | id | R | Effect | Max |
| - | -------------- | -- | - | ------ | --- |
| 62 | Große Perlen / Big Beads | wideDrops | C | pearls 40 % bigger: they hit and catch shots more easily | 1 |
| 63 | Konzentrat / Concentrate | concentrate | C | +2 most stacks. L2: +4 | 2 |
| 64 | Zerfressen / Eat Through | corrode | R | a pearl that dissolves a shot flies on; the acid store refills 50 % faster (0.12.1) | 1 |
| 65 | Säurespritzer / Acid Splash | acidSplash | R | the splash of every kill (§4) gets stronger: within 75, 0.875 drops of damage (1.75 until 2026-12-29), 2 stacks, 3 neighbours (until 2026-12-27 the only splash: 70, 1.5 drops, 2 stacks) | 1 |

## 6. Synergies

| Card | Synergy (DE / EN) | Bonus |
| --- | --- | --- |
| Hagelschauer | Ätzhagel / Caustic Hail | a hailstone bursts on a corroded enemy: 50 % damage and a stack for all within 45 (since 2026-12-27; before: Nieselschleier → Saurer Niesel) |
| Unterkühlt | Saure Kälte / Acid Chill | a hit on a chilled enemy lays 2 stacks |
| Elektrisiert | Elektrolyse / Electrolysis | every enemy a spark hits gets a stack |
| Nässe | Säurebad / Acid Bath | wet enemies take 12 % instead of 8 % per stack |

## 6a. Balance

Bots (never hit), 2026-12-23: **0.97** of the rain cloud – **1.11** on single targets, **0.83** on waves. The
dissolved shots are not measured. Knobs: `BEAD_SHARE`, `ROT_BONUS`, `ROT_MAX`, `BEAD_INTERVAL_FACTOR` in `sim.ts`.

Acid store (owner, 2026-12-25). Every pearl dissolved a shot, so fire rate alone wiped the field; without cards the pearls
were spent on shots and the cloud was weak in waves. Bots with *Hochdruck* 3 and *Wucht* 2, five campaigns, waves / bosses:

| Variant | Shots removed | Hits a minute | Damage in waves |
| --- | --- | --- | --- |
| rain cloud | 0 / 0 % | 13.1 / 10.7 | 1.00 |
| before | 75 / 66 % | 3.5 / 4.5 | 0.85 |
| **1: store of 2, 1 a second (chosen)** | 29 / 41 % | 17.1 / 6.9 | 1.00 |
| 2: store of 3, 2 a second | 51 / 59 % | 9.1 / 5.3 | 0.97 |
| 3: every third pearl dissolves | 51 / 58 % | 9.5 / 6.1 | 0.94 |
| 4: two hits needed, 0.3 s apart | 25 / 26 % | 49.7 / 6.9 | 0.75 |

*Zerfressen* was nearly worthless with a store (32 / 41 % removed), hence the faster refill: 43 / 48 %, 11.9 / 5.3 hits. Pale
pearls as the readout were rejected: the stream switched about once a second and looked as if it did no damage. Known
cost: without cards the cloud is hit a little more in waves (76 instead of 67 a minute). Next step if too hard: variant 2.

Splash from the start (owner, 2026-12-27: improve the cloud, a weak Säurespritzer in the base attack, the card strengthens it). Bots with unsteady aim,
waves of seven campaigns at double hit points, damage a second (share of the hit points taken):

| Variant | no cards | Hochdruck 1, Wucht 1 |
| --- | --- | --- |
| rain cloud | 84 (72 %) | 106 (87 %) |
| before, without / with the card | 68 (61 %) / 88 (77 %) | 88 (75 %) / 120 (97 %) |
| reach 50, 0.75 drops, 1 stack | 73 | 97 |
| **reach 60, 1 drop, 1 stack (chosen)** | **78 (69 %)** | **103 (86 %)** |
| reach 70, 1 drop, 1 stack | 83 | 110 |
| **card now: 75, 1.75 drops, 2 stacks** | **100 (86 %)** | **124 (98 %)** |

The card had to grow: at its old values it would add 13 % instead of 30 %; now 29 %. Bosses alone in the field are not affected.

Pearls 5 % stronger (`BEAD_SHARE` 0.42, was 0.4; owner, 2026-12-27), with the splash above: waves 78 → 81 without cards and 103 → 107 with
*Hochdruck* 1 and *Wucht* 1 (rain cloud 84 and 106); bosses 124 → 121 s with few cards and the special (rain cloud 96 s).
The index of plan 02 §8 goes to 1.12 (`balance.test.ts`).

## 7. Unlock

Key achievement *Hart gesotten* (all 7 bosses on Schwer) or 24 achievements (plan 17; 26 until 0.11.1).

## 8. Risks

- Zersetzt multiplies every source: with many element cards it can run away. The 5-stack cap and the 4 s decay are the
  knobs; Konzentrat is capped at +4.
- Readability: the ring must not hide small enemies – it sits just outside their radius and is thin.
- Name: the tour already has the weather *Sauerregen*, hence *Ätzperlen*.
- Cost: pearls against shots is a check every frame, but there are few pearls (one stream) and they end at the first
  shot.
