# Plan 03 – City campaign (draft 1)

Status: draft for review. Covers open items 4 and 5 of [plan 01](01-concept.md#9-open-items):
the enemy roster of the City campaign, the Factory Stack boss and section length / difficulty.
All numbers are starting values for playtests. Everything marked *proposal* needs a decision.

## 1. Budget and readability

The stress test ([plan 01 §11](01-concept.md#11-stress-test-result)) shows that rendering is not
the limit: 8000 projectiles still ran at 60 fps on a mid-range phone. Readability is the limit,
so the budgets below come from the player's eyes, not from the GPU:

- **Enemy projectiles on screen:** about 60 in sections 1–2, about 120 in sections 3–5, at most
  about 200 in boss phases.
- **Player and extra projectiles:** no hard cap in code; the upgrade slots (plan 02 §2) keep it
  readable.
- **Particles:** purely cosmetic, up to a few thousand; they never carry damage.
- Enemy projectiles are always ember orange with a halo; player shots are cold blue (plan 01 §3).

## 2. Run structure

One run = **5 sections + boss**, one hit ends the run (plan 01 §5).

| Section | Length | Theme                 | New in this section                 | Pick after |
| ------- | ------ | --------------------- | ----------------------------------- | ---------- |
| 1       | ~60 s  | Rooftops at dusk      | smog puff, soot flake               | cards      |
| 2       | ~70 s  | Main road             | exhaust drone, plastic bag; oil drop (elite, once) | cards, plus one after the elite |
| 3       | ~75 s  | Bottling plant        | plastic bottle, smokestack          | cards      |
| 4       | ~80 s  | Industrial district   | everything mixed, oil drop twice    | cards, plus one per elite |
| 5       | ~80 s  | Factory yard          | denser mixes, no new enemy; hazard variants | cards, at least one epic (plan 02 §1) |
| Boss    | 90–120 s | Factory Stack       | –                                   | unlock       |

A run is about **7–8 minutes** without deaths, plus card picks. *Proposal:* sections are
authored as a timeline of waves (spawn time, enemy, formation) and the difficulty curve is
adjusted by wave density, not by enemy hit points.

## 3. Enemy roster

Every enemy has ember eye slits (plan 01 §3). HP is in "rain-spread hits" of the base weapon.

| Enemy         | From | HP | Movement                          | Attack                        | Notes |
| ------------- | ---- | -- | --------------------------------- | ----------------------------- | ----- |
| Smog puff     | S1   | 2  | rises slowly, gentle drift        | none (contact only)           | teaches dodging; fills the screen as a wall in later sections |
| Soot flake    | S1   | 1  | fast V or wave formations, sine path | none (contact only)        | swarm; satisfying to clear with spread shots |
| Exhaust drone | S2   | 4  | rises, then hovers briefly        | one aimed ember every 2 s     | first real shooter |
| Plastic bag   | S2   | 3  | erratic flutter, changes direction | none                         | hard to hit, easy to avoid; 3 variants (carrier bag, knotted bag, torn film) |
| Plastic bottle | S3  | 5  | straight rise, tilts                | fan of 3 slow caps            | "shoots its cap"; 3 variants (water bottle, soda bottle, jug) change fan width |
| Smokestack    | S3   | 12 | ground object in the control zone | spits a smog puff upwards every 4 s | stationary; the only enemy near the thumb; destroying it stops the spawns |
| Oil drop (elite) | S2 | 30 | rises tail-down, wobbling         | ring of 8 slow embers every 3 s | after its death the offer of 3 cards (plan 02 §1) |

Rules that keep the control zone fair (plan 01 §4): airborne enemies never spawn inside the
lowest part of the field, and no enemy aimed shot is fired at the control zone from closer than
a fixed distance.

## 4. Boss – Factory Stack

A factory with **three chimneys** that are separate targets; the base is invulnerable until all
chimneys are down. HP is split, about 40 / 40 / 40 hits of the base weapon (*proposal*).

| Phase | Trigger               | Behaviour |
| ----- | --------------------- | --------- |
| 1     | start                 | the chimneys fire alternating spreads of embers; the stack slowly sweeps left and right |
| 2     | first chimney down    | a conveyor belt feeds plastic bottles that rise in lines; remaining chimneys fire faster |
| 3     | second chimney down   | the last chimney spits dense smog that darkens the field (visual only, no gameplay effect); aimed bursts in between |
| End   | last chimney down     | the stack collapses, the sky cleans up, the thundercell is unlocked |

The boss pattern deliberately leaves safe lanes: every pattern can be passed with a small hitbox
without needing special cards.

## 5. Difficulty curve

- Hit points stay roughly constant; **density, speed and mixing** rise from section to section.
- Section 1 is survivable by a first-time player who only dodges; section 5 asks for card
  synergies.
- No difficulty selector in release 1 *(proposal)*; balancing is by playtests.
- A "clean-up" meter (visual only) rises during a section and drives the sky colour
  (plan 01 §3); it never affects gameplay.

## 6. Open items

1. Are the three chimney HP values right, or should the boss have one health bar?
2. Length of a run: 7–8 minutes is a first guess; shorter sections would suit phone play better.
3. Which enemies appear in the Harbour campaign – out of scope for release 1.
4. Does the smokestack drop anything when destroyed (e.g. a clean-up bonus), or is stopping the
   spawns reward enough?
5. Are 3 chimneys too many targets for the one-thumb touchpad control? A reduced boss with two
   chimneys is the fallback.
