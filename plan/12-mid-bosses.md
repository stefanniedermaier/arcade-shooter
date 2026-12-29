# 12 – Mid-bosses

Owner, 2026-12-19: every campaign gets a mid-boss that comes **between waves 3 and 4** – on *Normal* and *Schwer*,
never on *Einfach*. Each has its own look, attacks and mechanic, and one or two phases. The same day the owner made
it **a wave of its own, only on *Schwer***.

## Rules

- **When** (on *Extrem* two different ones, after waves 2 and 4: plan 23)**:** only on *Schwer*, as a wave of its own after wave 3 and its shop (`createMidWorld`: no script, its
  `section` stays 3 for the tuning). After a second of calm the mid-boss rises from below the field, its name shows for
  2.5 s (banner, screen-reader announcement), the HUD says *Zwischenboss* instead of the wave, and the wave bar becomes
  its health bar with its name under it. The wave ends once it is beaten, whatever else is on the field (since 0.12.3 the other
  enemies and all shots go with it, as with a boss; owner, 2026-12-26); its shop (*Zwischenboss besiegt*) follows,
  then wave 4. (The first version brought it at the end of wave 3 on *Normal* and *Schwer*.)
- **Phases:** a mid-boss with two phases turns at half its health (the bar's mark), with a short golden flash. The
  ghost net turns when its three buoys are gone instead.
- **Warnings:** every attack that is not a plain shot is announced first: a dashed, pulsing line (lasers, fishing
  lines, snow walls) or a lane / ring (something will race up here, the drill breaks through here). Only live lines hurt.
- **Hit points** (×10 scale, see `enemies.ts`): 2200–4800, about a fifth to a third of a boss (an aiming rain cloud with two cards needs about 40–50 s). Not scaled by the wave; on *Schwer*
  `HARD.bossHp` times as many and `HARD.bossPace` faster, like the bosses. Its minions are tuned like the wave's enemies.
- **Reward:** points (1500), a pile of 30 coins, and its shop is sure to offer a rare card.
- **Armour** marks the block like a dust front: the jam's cars (while hooked on), the ghost net (while a buoy holds it),
  the drill (underground it is not even there). Every mid-boss also shrugs off hits until it has reached its starting
  place (owner, 2026-12-20; `arriving`).
- **Not pushed:** gusts, funnels and rings hurt a mid-boss and its parts but never move them (`anchored`, 2026-12-25; the
  gust cloud had blown the beetle queen out of the field for good). *Eisschlot* does not freeze them either, and a stun
  does not stop one on its way in (0.12.2).

- **Two per campaign** (owner, 2026-12-26, 0.13.0): on *Schwer* one of the two is drawn when a campaign starts, half and half. The
  World Tour and the Boss Rush draw one per world; the next lap or pass brings the other one, the one after draws anew. The
  draw is saved with the run; runs saved before 0.13.0 keep the first seven. On *Normal* and *Einfach* none comes, as before.

## The first seven

| Campaign | Mid-boss | Phase 1 | Phase 2 |
| -------- | -------- | ------- | ------- |
| City | **Stauwurm** – a bus with four armoured cars in tow snaking through the lower field | *Hupkonzert*: a honk runs down the line, each vehicle a ring of six soot balls | *Auffahrunfall*: the last car breaks loose and races up its marked lane (now it can be shot); the bus fires aimed bursts of three |
| Forest | **Borkenkäfer-Königin** – a crowned queen beetle | *Gelege*: egg clutches that hatch into three bark beetles after 4 s unless shot; resin fans that arc back down, flung almost to the top edge (owner, 2026-12-20) | wings spread; *Sturzflug*: she marks a lane at the cloud and dives up it |
| Mountains | **Pistenwalze** – a snow groomer driving along the ground | soot snowballs from the roof cannon; *Schneewand*: a wall of black snow with one gap rises up the field, announced along the ground, every 4 s (owner, 2026-12-20: twice as often as the first 8 s) | two walls one after the other, with different gaps and 20 % more room between them (owner, 2026-12-20); every second snowball a big one |
| Ocean | **Geisternetz** – a ghost net held by three buoys, armoured while one is left | *Geisterleine*: a buoy casts a marked fishing line at the cloud that snaps tight; slow rings of microplastic | the net spins and sheds a double spiral; lines from the net itself |
| Mine | **Riesenbohrer** – a giant drill | digs underground (no target), a dust ring marks where it breaks through, flinging six coal lumps; up for 5 s with three volleys of drill bits (two beside the cloud, one straight at it; owner, 2026-12-26, was 3.6 s and two volleys: it vanished too soon), then it sinks; back up soon (0.5 s underground and a 1 s dust ring; owner, 2026-12-20, was 2 s and 1.2 s) | even shorter underground (0.3 s), and two blast charges each time it surfaces (it used to stand still after the turn – fixed) |
| Night | **Lasershow** – a laser rig | *Lichtfächer*: two opposite beams warm up, then sweep round it – 4 s at 0.75 rad/s, about 170° after 1.8 s of warning (owner, 2026-12-26, see below; 210° at 0.9 before, and 100° at first: far too harmless), in every pass of the rush and on *Schwer* alike (plan 14); a ring of light between sweeps. The night's mid-boss wave shows no constellation | *Raster*: lines along and across the cloud and a slanted one, marked, then they flash; aimed light shots; every third time a sweep |
| Prairie | **Ballenpresse** – a baler driving along the field | ejects hay bales that rise as cover and burst into chaff when shot | burning bales that burst into fire rings on their own after 2.4 s; a stream of grain at the cloud |

**Lasershow easier** (owner, 2026-12-26, 0.12.3: closer to the other mid-bosses). A beam burned almost half of the fight; no other
mid-boss but the ghost net (a fifth) has live lines. On *Schwer*, the only place where the campaigns have it, the beams also ran a fifth
faster: 62°/s after 1.2 s of warning. Slowest speed at which a cloud gets away from a sweep, in units per second, found by a
search over all paths (0.5 s to react, mean over the start places at that height):

| Cloud's height | *Schwer* before | Tour, rush before | Now, everywhere |
| --- | --- | --- | --- |
| 50 | 128 | 104 | 84 |
| 110 | 108 | 92 | 72 |
| 230 | 76 | 64 | 52 |

The grid of phase 2 is marked for 1.4 s instead of 1.1, and comes every 3.6 s instead of 3.2. Hit points stay.

## The second seven (0.13.0)

Owner, 2026-12-26: one more mid-boss with features of its own for each campaign; built from the approved design sheet.
The rules above hold for them too: phase 2 at half health with a golden flash, everything but plain shots announced first.

| Campaign | Mid-boss | Phase 1 | Phase 2 |
| -------- | -------- | ------- | ------- |
| City | **Abrissbirne** – a tower crane swinging an iron ball on a dashed circle | hits on the ball slow it; at a standstill it falls on the crane: 10 % of its health and 2 s without defence | the hammer throw: a marked line at the cloud, the ball flies out and back |
| Forest | **Glutfuchs** – a fox made of embers in three tree stumps, its eyes give it away | an empty stump spits sparks when hit; it jumps along a marked arc and takes double damage in the air | two phantoms without eyes jump along; after every third jump three marked columns burn |
| Mountains | **Lawinenkugel** – a sooty snowball rolling from edge to edge, the next stretch is marked | the smaller, the faster; it loses snowballs when it bounces | two in step; they grow again in snowdrifts, which the rain washes away |
| Ocean | **Müllkrake** – arms reach in from the edges, bubbles and a line mark the height | five hits push an arm back and cost the kraken 5 % | ink blots hide shots but for their outline; rain washes them away |
| Mine | **Sprengmeister** – a truck that lays a fuse to three blast charges, circles show their reach | the first charge always goes off; after it three hits on the spark send it back: the blast goes off at the truck, 12 % | two fuses at once, the second one 120–180 beside the cloud on the roomier side; dynamite in arcs |
| Night | **Riesenrad** – eight lit gondolas fire outwards, the hub can always be hit | three hits darken a gondola for 8 s: a gap that turns along | only the gondolas in the colour round the hub fire, but faster; an arrow announces a change of direction |
| Prairie | **Vogelscheuche** – mirrors the cloud's way | below the cloud only near the middle, where it fires densest | straw crows race up marked lanes; every 10 s it stands still |

**Measured** (bots, *Schwer*). *Pressure* is the share of the time in which standing still gets hit; the first seven have 14–31 %.

| Mid-boss | Hit points (×10 scale) | Pressure |
| --- | --- | --- |
| Abrissbirne | 3800 | 23 % |
| Glutfuchs | 3600 | 35 % |
| Lawinenkugel | 2100 | 27 % |
| Müllkrake | 5600 | 21 % |
| Sprengmeister | 5000 | 20 % |
| Riesenrad | 3800 | 22 % |
| Vogelscheuche | 2600 | 25 % |

All twelve clouds beat every one of them, in 20–154 s (first seven: 29–141 s), the rain cloud in 36–75 s. The Glutfuchs is the densest;
its shots come from the ground and spread, but it is the first one to look at if players find one too hard.

**Glutfuchs eased** (owner, 2026-12-27, 0.13.1: all dodging, no time to aim). More than half of its shots came from empty stumps, hit by
accident while dodging. Now a stump puffs at most every 1.8 s (was 0.9), the fox sits 2.4 / 2 s (1.7 / 1.25) and its tail loses an ember every
0.5 / 0.8 s (0.32 / 0.5). A dodging bot in phase 2: shots per second 4.0 → 2.7, time on target 63 → 70 %, hits per minute 3.5 → 1.7.

**Sprengmeister: the first charge always goes off** (owner, 2026-12-27, 0.13.2: 18 s with the thundercell, not one charge went off). Bolts never miss, so
all sparks went back, seven times 12 %. Now an iron ring guards the spark until its first charge has gone off (`sparkGuarded`). Rush, pass 1, before → after:
rain cloud 23 → 38 s, thundercell 15 → 29 s, rainbow 23 → 28, hail 25 → 44, gust 31 → 37, aurora 31 → 43, tornado 18 → 20, Blutschnee 20 → 38, Virga 20 → 21,
Säurewolke 26 → 35, Rostwolke 22 → 26 s. The rules behind such changes are in plan 22.

## The third seven (0.13.0)

Owner, 2026-12-26: seven more, one per campaign, and an achievement for all 21 (plan 17); built from the approved design sheet
into the same release. Three per campaign need a kinder draw: **those the player has never beaten come first** (`seen.mids`);
in the tour and the rush the next two laps or passes bring the other two, then all of them are drawn anew.

| Campaign | Mid-boss | Phase 1 | Phase 2 |
| -------- | -------- | ------- | ------- |
| City | **Schraubstock** – two steel jaws push in from the edges, never past 45 % of free width | while the nut of a jaw is bright (from half way in), hits turn it back; a jaw opened all the way costs 10 % | the jaws jerk in by turns after a second of warning; the resting one fires bolts in marked rows, one height stays free |
| Forest | **Pechspinne** – plucks her thread like a string (version 2, plan 22) | the thread trembles, a row of pitch with a marked gap flies up; then the knot at the far end glows: five hits tear the thread, she falls: 6 %, then 2.2 s on her back with double damage | a marked line through the cloud, she climbs it and hangs below; four hits shake her off. Every third time a wheel web with a marked slit rises, two hits on a knot make a hole |
| Mountains | **Grollhorn** – its own echo is the danger (version 2, plan 22) | the rock face throws every blast back mirrored, with a sound wave aimed at the cloud along a marked line; lured into the bell it chokes the horn: 7 %, then 2.4 s silent with double damage. Otherwise 65 % of the damage gets through | every third blast an avalanche in four of six marked lanes (until 0.13.2 the left wall answered too) |
| Ocean | **Dosenkrebs** – its can lets 30 % of the damage through | five hits break it (5 %); on its run to the next house it takes double damage; bucket and boot can be shot away first | an oil barrel (eight hits); marked oil films across the field |
| Mine | **Förderturm** – two cages on one rope, each fires at its own height | a cage that is hit sinks, the other rises; at the stop the tower loses 12 % and stands still for 2 s | coal pulls the heavy cage up again |
| Night | **Neonschlange** – crawls on a grid, its next cells are marked | lamps it eats make it longer, three hits put one out; near the cloud its head does not fire, very close it does not mind its body: a bite costs 10 % and 2 s | faster, and its links fire |
| Prairie | **Sämaschine** – sows as it drives | three hits water a seed: a sunflower that catches shots; dry after 4 s it is a thistle that fires | weedkiller down a marked strip; flowers in it wilt |

**Schraubstock, phase 1** (owner, 2026-12-27, 0.13.1: standing still wins). Its pairs of shots passed left and right of the middle, 0 hits per
minute there; now the second volley of a burst also aims at the cloud: 44 hits for who stands still, 0 for a dodging bot on *Normal* and *Schwer*.

Found while building: a hit that ends the hit part itself (a bead of a torn thread, a lamp) brought it back, as `hurt` wrote the old hit
points over it – invisible, but it went on catching lightning. And the snake bit itself 3–9 times a minute without being lured: after
a bite it now takes care for 9 s (`SNAKE.wary`).

**Measured** (bots as above, *Schwer*; the rain cloud's time without cards beyond the usual build):

| Mid-boss | Hit points (×10 scale) | Pressure | Rain cloud |
| --- | --- | --- | --- |
| Schraubstock | 3800 | 24 % | 37 s |
| Pechspinne (version 1; now 4600, plan 22) | 3800 | 22 % | 37 s |
| Grollhorn (version 1; now 4300, plan 22) | 3900 | 21 % | 37 s |
| Dosenkrebs | 3200 | 24 % | 41 s |
| Förderturm | 4600 | 29 % | 43 s |
| Neonschlange | 4800 | 28 % | 52 s |
| Sämaschine | 2600 | 27 % | 39 s |

All twelve clouds beat every one of them, in 17–128 s.

**Neonschlange, easier** (owner, 2026-12-29, 0.14.1: the hardest mid-boss). The dodging bot had it in the middle of the 21, but it reacts at once. What counts for a
player: 8–29 shots a fight came with less than a second to dodge, since the head follows the cloud and fired from right below it. Now it holds its fire within 150 units,
crawls a cell in 0.42 / 0.36 s (0.36 / 0.3), grows to 12 links (16), and its links fire less. And the lure works in phase 2 as well: `cd[2]` was both the
links' pause and the time it takes care after a bite; now `wary` is its own. Hit points stay. Bots on *Schwer*, 8 fights each:

| Before → after | Hits per fight, dodging | Shots with under 1 s | Time |
| --- | --- | --- | --- |
| Rain cloud | 4.8 → 2.6 | 20 → 1 | 33 → 30 s |
| Hail cloud | 5.2 → 3.0 | 18 → 1 | 32 → 31 s |
| Thundercell | 6.6 → 4.6 | 29 → 1 | 53 → 53 s |

**Dosenkrebs: the can protects again** (owner, 2026-12-27, 0.13.2: 19 s with the thundercell in the rush, far too easy). Its can broke after
five hits, one per 0.15 s at most: under a second for a fast cloud, and then it took double damage for 65 % of the fight. Now a shell loses one
knock per 0.4 s at most, so the can holds at least 1.6 s and the barrel 2.8 s. Bots with *Wucht*, *Rückenwind*, *Nässe*, *Dauertief*:

| Time to win, before → after | Rush, pass 1 | Rush, pass 2 | Tour, lap 1 | *Schwer* |
| --- | --- | --- | --- | --- |
| Thundercell | 16 → 24 s | 20 → 28 s | 27 → 35 s | 40 → 60 s |
| Rain cloud | 28 → 34 s | 36 → 39 s | 41 → 51 s | 41 → 52 s |
| Rainbow cloud (fastest) | 11 → 15 s | 13 → 21 s | 17 → 25 s | 20 → 32 s |
| Swirl cloud (slowest; close to the crab) | 32 → 38 s | 43 → 47 s | not measured | 48 → 60 s |

(*Schwer* with *Hochdruck* 1 and *Wucht* 1 only; pass 2 with *Hochdruck* 3, *Wucht* 3 and *Rückenwind* 2; the tour with *Hochdruck* 1 as well.)
Rejected: more hit points or less damage without the can – the crab would stay bare most of the time.

## Code

`src/game/midboss.ts` (state, arrival, armour, the seven step functions), hooks in `sim.ts` (`stepMid` after the
enemies moved, `midArmoured` in `hurt`, `midPop` in `addKill`, `midFxHits` with the player hits, `sectionDone` waits),
sprites in `scripts/sprites/lib.js` (`MID`), the lines and the HUD in `PlayField.vue`. Test aids: `?section=3&mid`
starts with the mid-boss wave on any difficulty, `&mid=ferrisWheel` with that one, `&midHp=0.4` in its second phase.

Since 0.13.0: shared types and helpers in `src/game/midkit.ts`, the second seven in `src/game/midbosses2.ts`, their drawing in
`src/game/midDraw.ts`, sprites in `lib.js` (`MID2`); the draw is `drawMid` in `midboss.ts` and
`RunState.mids` / `pastMids` in `modes.ts`. The third seven: `src/game/midbosses3.ts` and `MID3`.
