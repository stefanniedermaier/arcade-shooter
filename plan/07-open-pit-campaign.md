# Plan 07 – Open-pit mine campaign (draft 1)

Status: **implemented** (see [§11](#11-implementation-notes)); the proposals below were taken as written. Based on the owner's choice of 2026-12-04 from ten new settings
(the Harbour felt too close to the Ocean and the City and was dropped): **a lignite open-pit mine**
(*Braunkohle-Tagebau*). Everything marked *proposal* needs a decision ([§10](#10-open-items)).
Numbers are starting values for playtests, in the units of [plan 03](03-city-campaign.md).
Design sketches: [`design/sketches/sketches-mine.html`](../design/sketches/sketches-mine.html).

## 1. Idea

A pit so big that villages disappeared into it: terraces of brown earth step down into the
depth, conveyor belts carry coal across the slopes, dust drifts over everything, and at the
bottom a **bucket-wheel excavator** eats into the coal seam – the biggest machine in the game.

The cloud rains the dust down, puts out the smouldering coal and drives the machines back.
Behind it the pit turns green: grass on the terraces, water collecting at the bottom (the future
lake of a recultivated mine). When the excavator stops, the wind that always blew out of the pit
is free – it gathers into the new avatar, the **Böenwolke** (gust cloud).

## 2. View and look

- **Side view, cross-section of the pit** – a perfect fit for the inverted layout: the cloud
  floats over the rim at the top, the pit opens below, the **terraces step down at both sides**
  of the field, the coal seam lies at the very bottom (in the control zone). Everything rises out
  of the depth.
- **Paper:** medium **brown-grey paper** (between the City's charcoal and the Forest's cream),
  **light outlines** (City rule).
- **Palette:** earth brown, ochre terraces, coal black, rust, dust beige; sky a pale dusty ochre;
  ember orange **only** on evil things (smouldering coal is evil here, so it keeps the ember look).
- **Progress (visual only):** the dust haze thins; grass and young birches appear on the upper
  terraces section by section; a lake starts to fill at the bottom; at the end of section 5 the
  sky is clear blue over a green pit.
- **Readability:** the player's shots are cold blue on brown – they stand out naturally. Coal is
  black with **light outlines and a grey glint**, so dark enemies never vanish into the dark seam.

- Enemy shots have a thin pale rim here (owner, 2026-12-24; `MINE_RIM` in `PlayField.vue`): their orange had only about
  1.1:1 against the mid-brown paper, the rim has at least 3:1.

## 3. Campaign mechanic: gusts out of the pit (*Grubenböen*)

Hot air rises out of the pit and comes in **gusts**:

- A gust lasts **2.5 s** and blows **left or right**. Since 2026-12-13 (owner) it **swells and dies down**: 3.3 s
  long, rising smoothly to full strength over the first 0.8 s and falling back to calm over the last 0.8 s, so it
  carries a shot about as far as before. It is announced **1 s before** by dust
  streaks and a windsock on the rim that turns and stiffens (telegraph).
- During a gust **enemy shots drift sideways** by about 60 units per second (decided
  2026-12-04: **only enemy shots**). The player's shots fly straight, and the cloud itself is
  **not** pushed – control and aim stay the player's.
- Light enemies (dust, swarm lumps) drift too; heavy ones (machines) do not. Since 2026-12-13 the field's sides are
  walls for them (owner: enemies kept vanishing out at the sides): a drifting plume stays at the edge, a flung lump
  bounces back at half its sideways speed. Before, about a third of the coal lumps and many plumes left the field.
- Frequency: none in section 1, one every ~12 s in S2–S3, one every ~8 s in S4–S5 (*proposal*).
- Why: it changes dodging without touching controls – a fan of embers bends while it flies, so
  the safe gap moves – and the windsock gives the player a second to read it.

## 4. Avatars and cards in this campaign

- **All unlocked avatars may play.** No avatar is locked (the restriction of this campaign is the
  wind, not an avatar).
- Gusts do not touch the player's weapons, so every avatar plays as usual.
- Default card weights. Especially useful: #16 *Böen* (keeps swarms away) and the Böenwolke's
  #45 *Windschatten* once unlocked.

## 5. Enemy roster

All enemies have ember eye slits and carry the **coal / dust / machine** theme.

| Enemy (DE / EN) | From | HP | Movement | Attack | Notes |
| --------------- | ---- | -- | -------- | ------ | ----- |
| Kohlebrocken / Coal Lump | S1 | 1 | flung up from the bottom in **arcs**: they rise, slow down and fall back (ballistic, new movement) | none (contact only) | the swarm; comes in volleys of 4–6 that fan out |
| Staubfahne / Dust Plume | S1 | 2 | rises slowly, stretches in gusts | none (contact only) | the wall (smog puff's role); drifts with gusts |
| Glutbrikett / Ember Briquette | S1 | 2 | rises, hovers | aimed fan of 3 embers every 1.6 s | the first shooter; a glowing briquette |
| Muldenkipper / Dump Truck | S2 | 10 | **ground object that drives** left and right along the lowest terrace (control zone) | tips its load every 4 s: a volley of coal lumps | the moving ground object; destroyed, it stays as a wreck that grass grows over |
| Sprengladung / Blast Charge | S3 | 3 | is laid on a terrace (a marked spot glows for 1 s) | then bursts: ring of 6 embers plus 4 coal lumps | the telegraph enemy; shooting it before it bursts defuses it |
| Förderband / Conveyor Belt | S3 | – | a belt crosses the field **diagonally** between two terraces for one wave | carries coal lumps along its line and drops them at its end | a hazard lane, not a target; the belt itself is harmless, only the lumps hurt |
| Glutflöz / Smouldering Seam (elite) | S2 | 30 | a burning block of coal seam rises, cracked and glowing | ring of 8 slow embers every 3 s; every 2nd time a volley of lumps | once put out it turns into grey rock with a tuft of grass; card offer afterwards |

Rules from [plan 03 §3](03-city-campaign.md#3-enemy-roster) carry over (no spawns in the control
zone, no point-blank aimed shots, enemy shot budget about 60 / 120 / 200). Coal lumps falling back
down count as enemies, not as shots, and stay inside the budget.

## 6. Run structure

| Section | Length | Theme | New in this section | Pick after |
| ------- | ------ | ----- | ------------------- | ---------- |
| 1 | ~45 s | The rim at dawn | coal lump, dust plume, ember briquette; no gusts yet | cards |
| 2 | ~50 s | Upper terraces | dump truck; first gusts; smouldering seam (elite, once) | cards, plus one after the elite |
| 3 | ~55 s | Conveyor slope | blast charge, conveyor belts | cards |
| 4 | ~60 s | Deep pit | everything mixed, gusts more often, seam twice | cards, plus one per elite |
| 5 | ~60 s | The coal seam | denser mixes, belts crossing each other, no new enemy | cards, at least one epic |
| Boss | 90–120 s | Bucket-wheel excavator | – | unlock |

## 7. Boss – Der Schaufelradbagger / The Bucket-Wheel Excavator

The excavator stands in the pit, much wider than the field: only its front part is visible – the
**bucket wheel** on a long boom on the left, the **discharge boom with its conveyor** on the right,
and between them the **operator's cab** high on the superstructure. It moves slowly left and right
on its crawlers (in the control zone, like the City's and the Forest's bosses).

### Three zones

| Zone | HP | Attacks |
| ---- | -- | ------- |
| **Schaufelrad** (bucket wheel) | 40 | the wheel turns and **throws coal lumps in arcs** from its buckets – a rotating fountain; when it speeds up, the arcs get flatter |
| **Abwurfausleger** (discharge boom with belt) | 40 | the belt runs and **pours a line of coal lumps** along its length; dust bursts from its end as a slow curtain of embers with gaps |
| **Führerhaus** (cab) | 40 | its floodlights sweep the field; **aimed bursts of 3 embers** from the cab |

- **Rule (as with the Smoke Dragon, decided):** the cab is the **last zone**; wheel and boom can be taken in
  either order. Before that a steel lid covers the cab and it takes no damage (a dust screen until 2026-12-12).
- **Telegraph:** the zone that attacks next lights up (warning lamps, a horn shown as sound lines).

| Phase | Trigger | Behaviour |
| ----- | ------- | --------- |
| 1 | start | wheel → boom → cab attack in turn; gusts every 10 s |
| 2 | wheel **or** boom down | the remaining arm and the cab attack as a pair; gusts every 7 s |
| 3 | both arms down | the lid over the cab swings open; the cab attacks faster, the excavator rolls faster; the broken arms spark |
| End | cab down | the machine stops, its lights go out, the dust settles; water runs into the pit, grass spreads over the terraces; the freed wind gathers above the rim – the **Böenwolke** is unlocked |

## 8. Böenwolke – the unlocked avatar

A **torn, streaming cloud**: long and stretched sideways, its edges frayed into streaks as if
it were always in strong wind. Pale grey-ochre. No face.

| | **Böenwolke** |
| - | ------------- |
| Base weapon | ***Böenfächer* / Gust Fan**: every 0.35 s a fan of 3 short, fast **gusts** (sickles of wind), damage 1 each, **limited range** (about half the field, then they fade). Hits **push small enemies back** (as *Verweht*). |
| Special | ***Orkan* / Hurricane**: 4 s; the fan widens to 7, the range to the full field, and every non-boss enemy on screen is slowly **pushed down** towards the pit |
| Cannot take as extra | – (first #16 *Böen*, its own weapon again; offered now) |
| Role | **close and mid range with knockback**: the strongest damage up close, nothing at long range; keeps swarms away from the cloud |

Pushing only moves enemies, never enemy shots (plan 02 §1).

### Böenwolke – avatar cards (numbering continues plan 06 §8)

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 44 | Fallböe / Downburst | C | gusts fly 25 % further and hit 5 % harder. L2: +50 % / +10 % | 2 |
| 45 | Windschatten / Slipstream | R | enemy shots directly below the cloud (within its width) fly 25 % slower | 1 |
| 46 | Sturmwarnung / Gale Warning | R | a pushed enemy that hits another enemy deals 5 damage to both | 1 |

## 9. Unlock and progression

- Beating the excavator unlocks the **Böenwolke** (stored in `localStorage`).
- New in code: ballistic enemies (coal lumps) that rise and fall back, a moving ground object, the
  gust system (a global sideways drift for enemy shots and light enemies, with a telegraph),
  diagonal hazard lanes (belts), a boss wider than the field.

## 10. Open items

1. Böenwolke numbers (fan of 3 every 0.35 s, range half the field) – settled in playtests.
2. Gust strength (60 units/s) and frequency (*proposal*) – settled in playtests.

Decided (owner, 2026-12-04):

- ~~Do gusts move the player's shots?~~ – **no, only enemy shots** drift (§3).
- ~~Cab last, or free order?~~ – **the cab stays the last zone** (§7).
- ~~Replacement for the Harbour?~~ – **yes**, the Harbour is dropped (plan 01 §9).

## 11. Implementation notes

- **Campaign:** `CampaignId` gains `'mine'`; every avatar may play it, no card is removed, the excavator unlocks `gustCloud` (also
  playable in City, Mountains and Ocean; not in the Forest).
- **Gusts** (`stepWind` in `sim.ts`): none in section 1, every 12 s in S2–S3, every 8 s in S4–S5, every 10 / 7 / 7 s in boss
  phases 1 / 2 / 3. A gust is announced 1 s (`WIND_TELE`) by dust streaks and a windsock on the rim (the side it blows to), blows 2.5 s
  at 60 units/s, in a random direction. It moves enemy shots and enemies with `light: true` (coal lumps, dust plumes), never the
  cloud, the player's shots or machines.
- **Enemies:** `coalLump` 1 hit, ballistic (`def.ballistic`: flung up at ~330 units/s, gravity 150, fans out by its place or the
  spawn's `vx`, leaves without a kill when it falls back), `dustPlume` 2, `briquette` 2 (aimed fan of 3 every 1.6 s), `dumpTruck`
  10 (ground, drives at 40 units/s along the lowest terrace, tips 3 lumps every 4 s, leaves after 18 s; the wreck with grass is not
  drawn), `blastCharge` 3 (laid at a height, bursts after 2 s into a ring of 6 embers and 4 lumps, shot first it is defused – the
  marker glow is the 2 s fuse, not 1 s), `conveyor` (a hazard lane, `def.belt`: for 8 s a diagonal belt of 110 units drop carries
  `beltLump`s at 90 units/s and lets them fall at its end), `smoulderingSeam` 30 (elite, ring of 8 every 3 s, lumps with every 2nd
  volley; it does not turn into rock with grass).
- **Sections:** `mine1`–`mine5` in `waves.ts` as planned (trucks from S2, seam once in S2 and twice in S4, charges and belts from
  S3, belts crossing in S5).
- **Bucket-Wheel Excavator** (`excavator.ts`): wheel, boom and cab with 4000 (×10) each, one health bar. Attacks announced by warning
  lamps for 0.8 s: wheel = fountain of 3–5 lumps, boom = a line of 5 lumps (plus a rising curtain of embers with two gaps, every 2nd
  time, and always from phase 2 on), cab = aimed burst of 3. Phase 1 in turn every 2.6 s, phase 2 (one arm down) the other arm and
  the cab as a pair every 3.2 s, phase 3 the cab every 1.3 s (*Schwer* 1.1 s; 1.8 s and alone until 0.13.3) and the machine rolls faster. Since 2026-12-28 (owner: too harmless) the cab's 3 shots are followed by a second, slower volley of 2 (*Schwer* 4), and with every 2nd attack the wrecked wheel throws its lumps, lamp included: hits per minute standing still 12 → 17, *Schwer* 14 → 27; a bot that looks ahead takes 4 in phase 3 as in phase 2. The cab sits under a steel lid (drawn so since 2026-12-12; `excavatorScreen`)
  until both arms are down. The floodlight sweep is not implemented; the excavator is not wider than the field in the drawing
  (its zones are at ±108 units).
- **Böenwolke:** a fan of 3 gusts every 0.35 s (`FAN_INTERVAL_FACTOR`), damage 1 each, range half the field (`FAN_RANGE`),
  small enemies (radius ≤ 14) are pushed back and made Verweht. *Orkan* (4 s): 7 gusts over the whole field and every non-boss
  non-ground enemy is pushed down at 90 units/s. A hovering drone (the Factory Stack's pipe drones too) stays at least
  30 units above the bottom edge, where it can still be hit, and flies back up to its height afterwards (fix 2026-12-07:
  pushed out of the field, the pipe drones could no longer be hit and phase 2 never ended). Cards #44 *Fallböe* (C, 2: range +25 % per level), #45 *Windschatten* (R, shots
  right below the cloud at 75 % speed), #46 *Sturmwarnung* (R, a pushed enemy that hits another one deals 3 hits to both). *Böen*
  was not offered to it at first; it is now.
- **Look:** brown-grey paper, ochre sky, terraces at both sides that turn green with the run (`bgTerracesGreen` fades in), dust haze.
  Sprites: `MINE` block in `lib.js`, seeds 106–122. Not done: the lake and the clear blue sky at the end.
- **Look pass of 2026-12-12 (after `design/sketches/sketches-mine.html`):** dark brown-grey paper, lighter dust at the rim
  (`SKY_PIT`, `SKY_DUST`); five earth terraces step down on both sides from the rim (y 170) to the coal seam (y 505),
  each 27 units wider than the one above, with light edges; the seam is a dark band with the dashed haul road the dump
  truck drives on (`PIT` in `lib.js`; `bgTerraces` and `bgTerracesGreen` are the whole field high). The green version only
  adds what grows: a strip of grass on every step and a young birch at each edge. The windsock stands on the rim. The
  excavator is yellow steel like the sketch: a yellow bucket wheel with eight buckets and a steel hub, the yellow arm to
  it, a grey superstructure with a tower and cables, dark crawlers, the yellow discharge boom with its dashed belt and
  two lumps, and a yellow cab with a dark window. Each belt box has a signal lamp on its roof: red while the gate
  is shut, green from 1 s before it opens (`BELT_LAMP_LEAD`) until it shuts (`beltLampGreen`).
- **Follow-up the same day:** the terraces' numbers live in `field.ts` (`PIT_TOP`, `PIT_SEAM`, `PIT_STEPS`, `PIT_STEP_W`,
  `pitStep`); a belt's height snaps to the nearest step 1–3 so its box stands on the step (`beltOnStep`, `BELT_BOX_FOOT`).
  The cab sits low at the foot of the tower (`dy` 35, was −50) under a steel lid that swings open on its hinge once both
  arms are down. The wheel arm hinges on a pivot on the superstructure and reaches past the hub; the boom's foot hinges
  on a bracket at the superstructure's top right; two cables run from the tower's A-frame head to each arm. No birch on
  the top left step, where the windsock stands.
