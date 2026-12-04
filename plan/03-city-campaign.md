# Plan 03 – City campaign (draft 1)

Status: draft; decisions of 2026-12-03 applied (see §6). Covers open items 4 and 5 of [plan 01](01-concept.md#9-open-items):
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

## 4. Boss – Factory Stack

A factory with **three chimneys** that are separate targets (decided for the first evaluation and tests); the base is invulnerable until all
chimneys are down. HP is split, about 40 / 40 / 40 hits of the base weapon (*proposal*).

| Phase | Trigger               | Behaviour |
| ----- | --------------------- | --------- |
| 1     | start                 | the chimneys fire alternating spreads of embers; the stack slowly sweeps left and right |
| 2     | first chimney down    | a conveyor belt feeds plastic bottles that rise in lines; remaining chimneys fire faster |
| 3     | second chimney down   | the last chimney spits dense smog that darkens the field (visual only, no gameplay effect); aimed bursts in between |
| End   | last chimney down     | the stack collapses, the sky cleans up, the thundercell is unlocked |

The boss pattern deliberately leaves safe lanes: every pattern can be passed with a small hitbox
without needing special cards.

Implemented (first version): three chimneys of 40 hits each at x ±110 around the sweeping stack;
phase 1 fires fans of 5 every 2.6 s per chimney, phase 2 every 2.0 s plus a line of 3 bottles
every 4.5 s, phase 3 fans of 7 every 1.6 s plus a ring of 6 every 3.2 s and a smog darkening.
The offer before the boss contains at least one epic card (as far as the pool has one).
When the last chimney falls, the field is cleared and the stack shakes, sinks and fades for 2 s
while the smog clears completely; then the run is won.

Implemented after playtest 7 (2026-12-04): about 10 % fewer enemies (every 6th puff, drone, bag
and bottle is left out), no spawns in the last 6 s of a section, a section ends only once every
enemy is defeated or gone, and the cloud cannot be hit for 2.5 s after every card pick.

## 5. Difficulty curve

- Hit points stay roughly constant; **density, speed and mixing** rise from section to section.
- Section 1 is survivable by a first-time player who only dodges; section 5 asks for card
  synergies.
- No difficulty selector in release 1 *(proposal)*; balancing is by playtests.
- A "clean-up" meter (visual only) rises during a section and drives the sky colour
  (plan 01 §3); it never affects gameplay.

## 6. Decisions and open items

Decided on 2026-12-03:

- Start evaluation and tests with **3 chimneys**.
- Sections are **45–60 s** long.
- A destroyed smokestack drops **nothing**; stopping its spawns is reward enough.

Open (decisions for the owner or playtests; nothing is waiting in code):

1. Are the three chimney HP values right, or should the boss have one health bar?
2. Is the one-thumb touchpad control fine with three targets? Fallback: a boss with two chimneys.
3. ~~Which enemies appear in the Harbour campaign~~ – the Harbour was dropped (2026-12-04, plan 01 §9).
4. What the "hazard variants" of section 5 (§2) are – not defined yet; section 5 is a denser mix
   of the known enemies for now.
5. Proposals still to confirm: sections as a wave timeline (§2, implemented that way), no
   difficulty selector (§5).
