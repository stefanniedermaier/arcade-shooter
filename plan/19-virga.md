# 19 – Virga

Status: **implemented** in 0.11.0 (owner, 2026-12-22: concept *Neue Wolken und Erfolge*, Fassung 2; range 50 % of
the field, 60 % in boss fights, as test values). Numbers are starting values for bot runs and playtests. Sketch:
[sketches-new-clouds.html](../design/sketches/sketches-new-clouds.html).

## 1. Idea

*Virga* are fall streaks: rain that evaporates on its way down and never reaches the ground. Evaporation cools the air,
and in reality that makes dry downbursts. Both become the mechanic. The cloud asks: **where do I draw my line?**

## 2. Fit with the other clouds

| Cloud | Range | What it rewards |
| --- | --- | --- |
| Böenwolke | half field, knockback | staying close |
| Polarlichtwolke | a fixed curtain below the cloud | staying close |
| Tornadowolke | grows while standing still | standing still |
| **Virga** | **50 % of the field (60 % at bosses); leaves cold layers where it was** | **holding a line, sweeping walls** |

## 3. Look

A high, bright cloud with a flat, smooth underside, cool blue-grey. Below it hang the **fall streaks**: rain that thins
and frays downwards; the drops get smaller the further they fall and vanish at the range. The **cold layer** is a pale
blue, wavy band with frost glints, as wide as the cloud; it fades over its life. Enemies in it get the known *Unterkühlt*
mark. No face.

## 4. Base weapon, special

| | **Virga** |
| - | --------- |
| Base weapon | ***Fallstreifen* / Fall Streaks**: very dense rain in **4 streaks** (each drop 0.35 of a rain drop; the bot runs put the cloud at 1.18 of the rain cloud), the strongest close-range damage of all clouds, but only down to **50 % of the field height** below the cloud (60 % in boss and mid-boss fights). |
| Cold layer | a drop that hit nothing **evaporates** at that limit into a *Kaltluftschicht*: a band as wide as the cloud that stays **2 s**. Enemies crossing it are chilled (*Unterkühlt*: slower) and run into the rain. Flying sideways leaves a trail of pieces: whoever sweeps, builds a wall. |
| Special | ***Trockene Fallböe* / Dry Downburst**: the gathered cold air drops to the ground under the cloud and runs out to both sides. The ground wave **stops every enemy in the lower half for 1 s**, leaves a cold layer **across the full width**, and the rain reaches **80 %** for 4 s. |
| Role | holds a line; must dodge what shoots from far below. |

## 5. Avatar cards

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 58 | Feuchte Luft unten / Moist Air Below | C | +15 % range per level | 2 |
| 59 | Kaltluftsee / Cold Pool | R | the layer lasts 3.5 s and is 30 % wider | 1 |
| 60 | Dichter Schleier / Dense Veil | C | +1 streak per level | 2 |
| 61 | Verdunstungskälte / Evaporative Cooling | R | every evaporated drop charges the special by 0.2 % | 1 |

## 6. Synergies

| Card | Synergy (DE / EN) | Bonus |
| --- | --- | --- |
| Nässe | Feuchte Schicht / Damp Layer | drops do not evaporate above wet enemies: the rain hits wet enemies below the limit too |
| Unterkühlt | Kaltfront / Cold Front | the layer chills twice as long and by 35 % instead of 20 % |
| Nieselschleier | Nieselstreifen / Drizzle Streaks | the drizzle evaporates at the same limit and thickens the layer (+50 % width) |
| Böen | Fallwind / Katabatic Wind | enemies in the layer are pushed down a little, out of the range and back in |

## 7. Unlock

Key achievement *Unterwegs* (lap 1 of the world tour) or 18 achievements (plan 17; 20 until 0.11.1).

## 8. Risks

- Short range: enemies come close; the layer must slow them enough.
- Enemies that shoot from far below (coal, fireworks): Virga must dodge instead of destroy – character, but may feel
  unfair; the playtest decides.
- Bosses often stand low: hence 60 % in boss fights (test value).
