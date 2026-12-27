# 18 – Blutschnee / Blood Snow

Status: **implemented** in 0.11.0 (owner, 2026-12-22: concept *Neue Wolken und Erfolge*, Fassung 2; rage numbers
approved, status *Schliff*, shots as *Blutflocken* with five arms). Numbers are starting values for bot runs and
playtests. Sketch: [sketches-new-clouds.html](../design/sketches/sketches-new-clouds.html).

## 1. Idea

Snow that Saharan dust has tinted red (in German *Blutschnee* is also snow reddened by snow algae – the name fits
both). The owner's wish from a playtest: *a rage system that works with boss phase changes and kills, raising fire rate
and piercing but lowering damage.* The cloud asks a question no other cloud asks: **how do I keep my rage up?**

## 2. Fit with the other clouds

| Cloud | Shape | What it rewards |
| --- | --- | --- |
| Hagelwolke | 2 heavy stones that pierce | lines of enemies |
| Regenwolke | drop stream | aiming |
| **Blutschnee** | **3 small fast flakes in a narrow fan; piercing only by rage** | **keeping up the kills** |

Against groups the cloud grows much stronger with rage, against a single target only a little.

## 3. Look

A flat, wide snow cloud, pale pink like firn with Saharan dust, fine ochre dust dots. **Rage tints it**: redder and
darker with each stage, one steam curl above it per stage, short trembling strokes at its edges from stage 2. No face,
like the other unlocked clouds.

- ***Blutflocken*:** pale pink snowflakes with **five evenly spread arms** and a red, faintly glowing core, slightly
  turning. (Hailstones are round and grey; the flakes of *Schneegestöber* are plain white without a core.)
- ***Schliff* on an enemy:** red scratch marks, one more per stack, up to six drawn. No drops, no blood.

## 4. Base weapon, rage, special

| | **Blutschnee** |
| - | -------------- |
| Base weapon | ***Blutflocken***: volleys of **3 small, fast flakes** in a narrow fan, each 0.3 of a drop, 5 % fewer volleys than the rain cloud since 0.13.1 (owner, 2026-12-27), each flake 1/0.95 stronger, so the damage per second stays (bots on one target 47.1 → 47.0, index 1.20 → 1.19); no piercing at rest. Every hit lays one stack of *Schliff*. |
| Rage | **0 to 100.** Kill +6, elite +15, a destroyed boss part or a mid-boss phase +25, a boss phase change +40. After **2 s** without gain it decays at **−8/s**. |
| Stages | *Ruhig* 0–24: base values · *Gereizt* 25+: fire rate +15 %, damage −15 % · *Wütend* 50+: +30 %, pierce +1, −30 % · *Raserei* 75+: +45 %, +1, −40 %. In the world tour and the boss rush the rate bonuses are two thirds (Raserei +30 %), like Rückenwind's lower cap (plan 16). Bot runs (2026-12-22): with the first numbers (+25/55/90 %, pierce +1/+2/+3) the cloud measured twice the rain cloud, because the bots keep the rage up and the pierce runs through whole columns; trimmed to 1.2. |
| Schliff | each hit +1 stack, **at most 6**; **0.1 damage per second per stack** (first 0.6, trimmed in the bot runs) (scaled with the damage cards); every stack is lost after **3 s** without a hit. |
| Special | ***Rote Lawine* / Red Avalanche**: 4 s of instant *Raserei*, every hit lays 2 stacks; at the end the *Schliff* on every enemy bursts – each stack deals 2 damage once. Afterwards the rage returns to where it was before. |
| HUD | under the coins, like the tornado's funnel: a flake sign, the word *Wut* and **three segments**; the one filling pulses, decay drains it. The cloud changes colour too. No ring around the cloud. |
| Role | groups and long fights; weak in quiet stretches (bosses give rage through phases and parts, their helpers count as kills). |

## 5. Avatar cards (numbering continues plan 10 §5)

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 54 | Siedepunkt / Boiling Point | C | rage decays 40 % slower and only after 3 s. L2: 70 % slower | 2 |
| 55 | Kaltes Blut / Cold Blood | R | the damage penalty of rage is halved | 1 |
| 56 | Tiefer Schliff / Deep Scour | C | *Schliff* up to 9 stacks. L2: 12 | 2 |
| 57 | Splitterbruch / Shatter | R | in *Raserei* a defeated enemy bursts into 4 flakes | 1 |

## 6. Synergies

| Card | Synergy (DE / EN) | Bonus |
| --- | --- | --- |
| Elektrisiert | Staubgewitter / Dust Thunder | sparks lay *Schliff*; in *Raserei* they jump once more (thunder in dust storms is real) |
| Böen | Sandsturm / Sandstorm | pushed-back enemies get 2 stacks of *Schliff* |
| Unterkühlt | Frostbrand / Frostburn | *Schliff* ticks twice as fast on chilled enemies |
| Schneegestöber | Saharaschnee / Sahara Snow | flakes lay *Schliff*, their kills give rage |

## 7. Unlock

Key achievement *Im Blut* (pass 1 of the boss rush) or 12 achievements (plan 17; 14 until 0.11.1).

## 8. Risks

- Quiet stretches without kills (before a boss): weak. Bosses give rage through phases and parts.
- Rage multiplies the fire rate; in runs it adds with a lower cap (above).
- Kills make faster, faster makes more kills: the bots measure the loop against dense waves.
