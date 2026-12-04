# Plan 07 – Open-pit mine campaign (draft 1)

Status: draft for review. Based on the owner's choice of 2026-12-04 from ten new settings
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

## 3. Campaign mechanic: gusts out of the pit (*Grubenböen*)

Hot air rises out of the pit and comes in **gusts**:

- A gust lasts **2.5 s** and blows **left or right**. It is announced **1 s before** by dust
  streaks and a windsock on the rim that turns and stiffens (telegraph).
- During a gust **enemy shots drift sideways** by about 60 units per second (decided
  2026-12-04: **only enemy shots**). The player's shots fly straight, and the cloud itself is
  **not** pushed – control and aim stay the player's.
- Light enemies (dust, swarm lumps) drift too; heavy ones (machines) do not.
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
  either order. Before that the cab has a dust screen and takes no damage.
- **Telegraph:** the zone that attacks next lights up (warning lamps, a horn shown as sound lines).

| Phase | Trigger | Behaviour |
| ----- | ------- | --------- |
| 1 | start | wheel → boom → cab attack in turn; gusts every 10 s |
| 2 | wheel **or** boom down | the remaining arm and the cab attack as a pair; gusts every 7 s |
| 3 | both arms down | the dust screen falls; the cab attacks faster, the excavator rolls faster; the broken arms spark |
| End | cab down | the machine stops, its lights go out, the dust settles; water runs into the pit, grass spreads over the terraces; the freed wind gathers above the rim – the **Böenwolke** is unlocked |

## 8. Böenwolke – the unlocked avatar

A **torn, streaming cloud**: long and stretched sideways, its edges frayed into streaks as if
it were always in strong wind. Pale grey-ochre. No face.

| | **Böenwolke** |
| - | ------------- |
| Base weapon | ***Böenfächer* / Gust Fan**: every 0.35 s a fan of 3 short, fast **gusts** (sickles of wind), damage 1 each, **limited range** (about half the field, then they fade). Hits **push small enemies back** (as *Verweht*). |
| Special | ***Orkan* / Hurricane**: 4 s; the fan widens to 7, the range to the full field, and every non-boss enemy on screen is slowly **pushed down** towards the pit |
| Cannot take as extra | #16 *Böen* (it would be its own weapon again) |
| Role | **close and mid range with knockback**: the strongest damage up close, nothing at long range; keeps swarms away from the cloud |

Pushing only moves enemies, never enemy shots (plan 02 §1).

### Böenwolke – avatar cards (numbering continues plan 06 §8)

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 44 | Fallböe / Downburst | C | gusts fly 25 % further. L2: +50 % | 2 |
| 45 | Windschatten / Slipstream | R | enemy shots directly below the cloud (within its width) fly 25 % slower | 1 |
| 46 | Sturmwarnung / Gale Warning | R | a pushed enemy that hits another enemy deals 3 damage to both | 1 |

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
