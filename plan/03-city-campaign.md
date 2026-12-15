# Plan 03 – City campaign (draft 1)

Status: implemented; decisions of 2026-12-03 applied (see §6). Covers open items 4 and 5 of [plan 01](01-concept.md#9-open-items):
the enemy roster of the City campaign, the Factory Stack boss and section length / difficulty.
All numbers are starting values for playtests. Everything marked *proposal* needs a decision.

## 1. Budget and readability

The stress test ([plan 01 §11](01-concept.md#11-stress-test-result)) shows that rendering is not
the limit: 8000 projectiles still ran at 60 fps on a mid-range phone. Readability is the limit,
so the budgets below come from the player's eyes, not from the GPU:

- **Enemy projectiles on screen:** about 60 in sections 1–2, about 120 in sections 3–5, at most
  about 200 in boss phases. Measured with a simple sweeping test pilot after playtests 2 and 3
  (peak of enemy shots): S1 39, S2 59, S3 71, S4 100, S5 145 – S5 is slightly over the target.
- **Player and extra projectiles:** no hard cap in code; the upgrade slots (plan 02 §2) keep it
  readable.
- **Particles:** purely cosmetic, up to a few thousand; they never carry damage.
- Enemy projectiles are always ember orange with a halo; player shots are cold blue (plan 01 §3).

## 2. Run structure

One run = **5 sections + boss**, one hit ends the run (plan 01 §5).

| Section | Length | Theme                 | New in this section                 | Pick after |
| ------- | ------ | --------------------- | ----------------------------------- | ---------- |
| 1       | ~45 s  | Rooftops at dusk      | smog puff, soot flake               | cards      |
| 2       | ~50 s  | Main road             | exhaust drone, plastic bag; oil drop (elite, once) | cards, plus one after the elite |
| 3       | ~55 s  | Bottling plant        | plastic bottle, smokestack          | cards      |
| 4       | ~60 s  | Industrial district   | everything mixed, oil drop twice    | cards, plus one per elite |
| 5       | ~60 s  | Factory yard          | denser mixes, no new enemy; hazard variants | cards, at least one epic (plan 02 §1) |
| Boss    | 90–120 s | Factory Stack       | –                                   | unlock       |

Sections are **45–60 s** (decided). A run is about **5–6 minutes** without deaths, plus card picks and the boss. *Proposal:* sections are
authored as a timeline of waves (spawn time, enemy, formation) and the difficulty curve is
adjusted by wave density, not by enemy hit points.

## 3. Enemy roster

Every enemy has ember eye slits (plan 01 §3). HP is in "rain-spread hits" of the base weapon (in code ×10: a plain drop does 10 damage, drop and hail damage rolls fractions of a hit as a chance of one more hit, all other damage rolls fractions of a point).

| Enemy         | From | HP | Movement                          | Attack                        | Notes |
| ------------- | ---- | -- | --------------------------------- | ----------------------------- | ----- |
| Smog puff     | S1   | 2  | rises slowly, gentle drift        | none (contact only)           | teaches dodging; fills the screen as a wall in later sections |
| Soot flake    | S1   | 1  | fast V or wave formations, sine path | none (contact only)        | swarm; satisfying to clear with spread shots |
| Exhaust drone | S1   | 2  | rises, then hovers briefly (1.2 s at 400 units) | aimed fan of 3 embers every 2.1 s (1.6 s after playtest 2, eased again after playtest 7; first version: one every 2 s) | first real shooter, the most dangerous enemy |
| Plastic bag   | S2   | 3  | erratic flutter, changes direction | none                         | hard to hit, easy to avoid; 3 variants (carrier bag, knotted bag, torn film) |
| Plastic bottle | S3  | 5  | straight rise, tilts                | burst of 3 caps one after another every 2.4 s (raised after playtest 3; a burst, not a fan, since playtest 8) | "shoots its cap"; 3 variants (water bottle, soda bottle, jug) shoot their caps 0.26 / 0.34 / 0.44 s apart |
| Smokestack    | S3   | 12 | ground object on the city's ground line | spits a smog puff upwards every 4 s | stationary; destroying it stops the spawns. The skyline and its ground line were raised above the control zone after playtest 7, so thumbs no longer cover them |
| Oil drop (elite) | S2 | 30 | rises tail-down, wobbling         | ring of 8 slow embers every 3 s | after its death the offer of 3 cards (plan 02 §1) |

Rules that keep the control zone fair (plan 01 §4): airborne enemies never spawn inside the
lowest part of the field, and no enemy aimed shot is fired at the control zone from closer than
a fixed distance.

Enemies never spawn inside each other (added 2026-12-06, all campaigns, `placeFree` in `spawn.ts`): a new enemy that would
touch one already there (10 units of room, measured where its sway puts it) moves sideways by at most 40 units so the wave
keeps its shape; if that is not enough, an enemy from below starts further down and enters a moment later. Ground objects
only move sideways. The same holds for sprouting buds, split snowballs and what the bosses send up; things that come out of
another enemy (smog puffs from a stack, thrown lumps) still start at it.

## 4. Boss – Factory Stack

Matched to the approved sketch (*Boss: Fabrikschlot* in
[sketches-v3](../design/sketches/sketches-v3.html)) after a playtest on 2026-12-04: **one stack** rising
from the bottom edge with a side pipe on each side, **one health bar**. The glowing opening at the top
is the weak point; in phase 1 the side pipes can be hit too. The first version (three chimneys of 40 hits each) fell within seconds with a
good build, so the stack now has **1400 hits** of the base weapon (14000 in code): 600 for phase 1
(raised from 400 to 1200 after the same day's playtest, where phase 1 lasted only 9 s; halved to 600 on
2026-12-08), 400 each for phases 2 and 3. The health bar marks the phase thresholds at 57 % and 29 %.

| Phase | Trigger               | Behaviour |
| ----- | --------------------- | --------- |
| 1 Qualm       | start            | fans of 7 soot balls rise from the stack (the lanes shift every 2 s); the side pipes take turns firing aimed bursts of 3. The opening and both side pipes can be hit, all on the one health bar |
| 2 Überdruck   | 40 % health left | a lid closes the opening (shots bounce off it); the side pipes break off and fly on as drones (aimed fans of 3, they hover at the sides and fire by turns: after one fires, the other waits at least half its interval, since 2026-12-14). Each drone carries half of this phase's health (200 hits each), and every point of damage to a drone comes off the boss's health bar; with both drones down, phase 3 starts. Meanwhile the stack blows smog walls – rows of soot balls with one gap of about 74 units – upwards every 2.3 s |
| 3 Kernschmelze | both drones down (20 % health left) | the lid is gone and the glow spreads over the whole stack, so all of it can be hit; spirals of three arms rise in rounds of 4 s with a short breather, every round faster (up to six times). Since 2026-12-15 (owner: it needed more and harder attacks) also a fan of 3 aimed embers at the cloud every 1.9 s (1.4 s from round 3 on), and in every breather a burst of 9 soot balls upwards with lanes between them |
| End   | health gone           | the stack collapses, the sky turns indigo, the thundercell is unlocked |

The boss pattern deliberately leaves safe lanes: every pattern can be passed with a small hitbox
without needing special cards. The health bar marks where phases 2 and 3 start. A single huge hit in phase 1 never skips the drones: at least half of phase 2 is always left for them. The offer before
the boss contains at least one epic card (as far as the pool has one). When the stack falls, the
field is cleared and the stack shakes, sinks and fades for 2 s while the smog clears completely;
then the run is won.

Implemented after playtest 7 (2026-12-04): about 10 % fewer enemies (every 6th puff, drone, bag
and bottle is left out), no spawns in the last 6 s of a section, a section ends only once every
enemy is defeated or gone (since 2026-12-12 at once, without waiting for the section's time; plan 02 §9), and the cloud cannot be hit for 2.5 s after every card pick (since 2026-12-06 the shop replaces the picks, plan 02 §9).

## 5. Difficulty curve

- Hit points stay roughly constant; **density, speed and mixing** rise from section to section.
- Section 1 is survivable by a first-time player who only dodges; section 5 asks for card
  synergies.
- No difficulty selector in release 1 *(proposal)*; balancing is by playtests.
- A "clean-up" meter (visual only) rises during a section and drives the sky colour
  (plan 01 §3); it never affects gameplay.

## 6. Decisions and open items

Decided on 2026-12-03:

- Start evaluation and tests with **3 chimneys** – replaced on 2026-12-04 by one stack with one health bar, as in the sketch (§4).
- Sections are **45–60 s** long.
- A destroyed smokestack drops **nothing**; stopping its spawns is reward enough.

Open (decisions for the owner or playtests; nothing is waiting in code):

1. Are 1200 / 400 / 400 hits for the three phases right (target 90–120 s, see §2)? To be checked in the next playtest.
2. ~~Which enemies appear in the Harbour campaign~~ – the Harbour was dropped (2026-12-04, plan 01 §9).
3. What the "hazard variants" of section 5 (§2) are – not defined yet; section 5 is a denser mix
   of the known enemies for now.
4. Proposals still to confirm: sections as a wave timeline (§2, implemented that way), no
   difficulty selector (§5).
