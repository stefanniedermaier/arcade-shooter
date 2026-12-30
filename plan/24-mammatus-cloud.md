# 24 – Mammatuswolke / Mammatus Cloud

Status: **implemented** in 0.15.0 (owner, 2026-12-30: build it as in the concept). Sketch:
[sketches-mammatus-cloud.html](../design/sketches/sketches-mammatus-cloud.html).

## 1. Idea

A tester asked for a cloud without a standard attack that deals damage with its special only. Three pouches hang below the
cloud, like the bulges of real mammatus clouds. They fill on their own, and the player decides: **a small shower now or a big one later?**

It never fires on its own. *Sackregen* (Pouch Burst) empties **every full pouch at once**; what the next one holds already stays.

## 2. Numbers (`sim.ts`, `POUCH_…`, `POUR_…`)

| Pouches | Width | Time | Damage a target takes, standing still |
| --- | --- | --- | --- |
| 1 | 60 | 0.8 s | 20 drops |
| 2 | 110 | 1.1 s | 36 drops |
| 3 | 180 | 1.5 s | 61 drops |
| 4 (*Zweite Zelle*) | 240 | 1.9 s | 87 drops |

- 3 s per pouch, not while it rains; a run starts with one full pouch (`startCharge`). The fill carries over to the next wave and is kept in checkpoints.
- **Near misses:** an enemy shot within 26 units of the cloud's edge fills 6 % of a pouch, once per shot. A small blue drop flies into the cloud.
- The column follows the cloud, from below it to the ground. A boss counts as one target: the part nearest to the column's middle takes the rain.
- **Extra projectiles** fire only while it rains, as many as 3 s per emptied pouch would have brought. *Windhose* still shields the cloud from shots in between.
- Special triggers as with every cloud: button, a tap on the cloud, two fingers, space, gamepad A.
- **Option** (settings, only once the cloud is unlocked): burst on its own at 1, 2 or 3 full pouches when an enemy stands below; off by default (`controls.autoPour`).

## 3. Look

- Body `mammatusBody` (seed 287) and the pouches `pouchEmpty` / `pouchFull` (288, 289) are sprites of their own, so the game fills them one by one
  (`mammatusView.ts`): slack and grey when empty, longer and bluer while filling, bright with a highlight when full. The menus show `mammatusCloud` (286), all pouches full.
- **The flat layer** is the rain cloud's shelf. It grows with the pouches: with every full one it is as wide as the rain will be. That is the main gauge, since the pouches are small at play size.
- **The rain** lies behind enemies and shots, fades out softly at both sides (18 units on each side of the damage edge) and has small splashes on the ground.
- **The special button** has one segment per pouch instead of a ring (`pouchRing.ts`): blue fills, gold is full. While it rains the button's fill sinks.
- Reduced motion: the rain and the full pouches stand still, only the filling changes.

## 4. Cards

General cards that work differently here have their own texts (`cloudCards` in the i18n files, `cardText.ts`):

| Card | With this cloud |
| --- | --- |
| *Hochdruck* | pouches fill 20 % faster per level (runs 15 %) |
| *Schwüle* | 15 % faster per level instead of 25 % (`POUCH_HUMID`, §6) |
| *Aufladung* | a kill fills 10 % of a pouch per level, half a pouch per attack at most |
| *Nachhall* | pouches fill 50 % faster for 3 s after the attack |
| *Zweite Zelle* | a fourth pouch |
| *Rückenwind* | the momentum lasts 5 s (1 s) |
| *Dauertief* | not offered: it would take the only attack |

| Own card | Effect |
| --- | --- |
| #70 *Schwere Säcke* `heavyPouches` (common, 2 levels) | 20 / 40 % wider |
| #71 *Sog* `suction` (common, 2 levels) | near misses fill 9 / 12 % |
| #72 *Auswaschen* `washout` (rare) | from 3 pouches on, small shots of ordinary enemies are washed away, never a boss's or mid-boss's |
| #73 *Prall gefüllt* `bulging` (rare) | from 3 pouches on, 20 % more damage |

## 5. Synergies

| Synergy | With | Effect |
| --- | --- | --- |
| *Sturzflut* `flashFlood` | Wetness | small wet enemies are washed down |
| *Eissäcke* `icePouches` | Chilled | from 3 pouches on, small enemies freeze for 1 s |
| *Entladung* `discharge` | Charged | each enemy's first hit of an attack is sure to spark |
| *Fallwinde* `fallWinds` | Gusts | small enemies up to 60 units beside the column are blown aside and aim badly |

## 6. Balance

Bots that dodge, *Schwer*, city, forest, ocean and mine, two seeds each; cards as a player has them by then. Hits a minute, and the mean time of five bosses:

| | W1 | W2 | W4 | bosses |
| --- | --- | --- | --- | --- |
| rain cloud | 7.1 | 11.9 | 14.7 | 154 s |
| Mammatus, at 1 pouch | 6.0 | 10.2 | 10.7 | 155 s |
| at 2 | 7.2 | 9.9 | 11.6 | 158 s |
| at 3 | 8.7 | 9.2 | 9.9 | 148 s |
| thundercell | 4.7 | 14.2 | 18.6 | 180 s |
| swirl cloud | 4.0 | 6.1 | 9.0 | 171 s |

Every way to play it is worth about the same. On *Extrem* (W1 / W2 / W4): rain 8.9 / 14.7 / 20.5, Mammatus 9.7 / 8.8 / 15.1 at one pouch, 9.6 / 11.9 / 11.5 at three.

**With a full build** (lap 2 of the tour; two extras at level 3 and all of its cards) *Schwüle* stood out: it multiplies with *Hochdruck* like a second fire rate card. Bosses 93 s without it,
62 s with three levels at 25 %. At 15 % it is 72 s; the rain cloud needs 92 s, without its special, which the bots never fire.

`balance.test.ts` has it at 1.54 of the rain cloud: a quarter less on a single target, but its column takes whole groups at the test's triple hit points.
If it feels too strong with a full build, lower `POUR_DPS` for three and four pouches first.

## 7. Unlock

Key achievement *Ohne Spezial* (beat a campaign boss without firing the special in the boss fight; it fits the cloud that has nothing else) or 36 achievements (plan 17).
