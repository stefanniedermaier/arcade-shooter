# Plan 10 – Tornadowolke / Tornado Cloud (draft)

Status: **implemented** (owner's idea of 2026-12-12; first choices made in the wizard the same day, §9; built into
0.7.0 with the prairie campaign, plan 11). Numbers are
proposals for playtests.

## 1. Idea

The cloud is the **top of a tornado**: a dark, slowly turning cloud with a funnel hanging from it. The funnel is the
weapon. It hurts everything it touches, all the time, and it **grows the longer the cloud stands still**. Moving makes it
shrink again.

Every other cloud fires the same way wherever it flies. The Tornadowolke is the first one that pays for **holding a
position**: it plays like a turret that the player places, rather than a gun that the player steers. One hit still ends the
run (plan 01 §5), so standing still is the risk, and the cards of this cloud (§5) make it safer or longer.

## 2. Fit with the other clouds

| Cloud | Range | Shape | What it rewards |
| --- | --- | --- | --- |
| Regenwolke | full field | drop stream | aiming |
| Gewitterzelle | jumps | chain | groups |
| Hagelwolke | full field | piercing stones | lines of enemies |
| Regenbogenwolke | full field | thin beam | aiming at one target |
| Wirbelwolke | mid | sinking rings that pull | swarms |
| Böenwolke | half field | fan with knockback | staying close |
| Polarlichtwolke | 44 % of the field | wide curtain | staying close |
| **Tornadowolke** | **grows from 15 % to the whole field** | **narrow column, widening** | **standing still** |

- Nearest neighbour is the **Polarlichtwolke** (constant area damage below the cloud). The difference has to be clear:
  the curtain is wide, short and always the same; the funnel is **narrow, grows downwards in stages** and is weak while
  the cloud moves. The curtain rewards weaving between enemies, the funnel rewards picking a lane and holding it.
- The **Wirbelwolke** already has a short funnel in its drawing and the *Wasserhose* special. The Tornadowolke needs a
  look of its own (§3) so the two are never mixed up.
- Tone: Cumulo's clouds heal the landscape. A tornado is the most destructive weather there is, so this one should
  read as **tamed**: it destroys pollution and machines, never houses, trees or freed animals, and the unlock story
  (§7) should explain why it is on the good side.

## 3. Look

A **dark, low, round cloud** (slate blue-grey, darker than the thundercell), seen from the side, with a **slowly
turning underside** (a ring of streaks). From its middle hangs the **funnel**: wide under the cloud and tapering
towards its foot, made of curved pencil streaks that turn, swaying a little and translucent. At the bottom of the funnel,
dust and debris turn in a small cloud. Sketch: [sketches-tornado-cloud.html](../design/sketches/sketches-tornado-cloud.html).

- At stage 0 the funnel is a stub. Each stage it reaches further down and gets a little wider; at stage 3 it touches
  the ground line with a debris ring.
- Moving bends the funnel against the direction of travel (as the curtain trails), and it shrinks visibly.
- **The funnel shows the progress itself** (owner, 2026-12-12: no ring, it would cover the cloud): while the cloud stands
  still, the funnel's tip creeps slowly downwards (the hit area stays at the current stage), and a dotted trail runs
  from the tip to a faint dashed mark where the next stage will reach. When the time is up, the funnel snaps down to
  that mark with a puff of dust.
- No face, like the other unlocked clouds.

## 4. Base weapon, special

| | **Tornadowolke** |
| - | ---------------- |
| Base weapon | ***Rüssel* / Funnel**: a wide, short column below the cloud. Every enemy inside takes damage every 0.25 s. **Stages by standing still:** stage 0 (moving) 36 % of the field long, 1.3 cloud widths, 4.5 dps; stage 1 after 0.55 s still: 47 %, 1.5 widths, 7.2 dps; stage 2 after 1.4 s: 58 %, 1.75 widths, 11.7 dps; stage 3 after 2.4 s (until 2026-12-15: 0.8 / 2 / 3.5 s): 70 %, 1.95 widths, 16.2 dps, and **small enemies** (radius ≤ 14) inside are **lifted** (*Verweht*). Until 2026-12-13 it was narrow and long (15/35/60 % and down to the ground; ½–1 width); the owner asked for wider and shorter (10/20/32/45 %, 0.75–1.45 widths, 2/4/6/9 dps). On 2026-12-14 the owner found it far too weak: much longer, wider and stronger again; balance index 0.74 → 1.26. On 2026-12-15 it grows about 30 % sooner (balance index 1.35). On 2026-12-19 the owner made it stronger again: stage 0 as strong as stage 1 was (36 %, 1.3 widths, 5 dps), the damage of the other stages scaled by the same 5/3 (was 3/5/8/11 dps), their length and width spread evenly up to the unchanged stage 3 (was 20/36/52 % and 1/1.3/1.6 widths); with the slower shrinking balance index 2.2. On 2026-12-24 (0.12.0) the owner found the damage a little too high while growing and shrinking fit: 10 % less per stage (was 5/8/13/18 dps), balance index 2.02 (single target −10 %, waves −3 %, since the funnel already took most of their hit points; a first cut by a third was too much). |
| Standing still | The cloud counts as still while it moves slower than **20 % of its top speed**, so a touch that rests on the screen or a small correction does not reset it. The speed is **smoothed over about 0.15 s** (since 2026-12-13): on the touchpad the cloud moves only in frames that bring a pointer event, and the frames between them used to count as standing still, so the funnel hardly shrank. |
| Moving | The funnel **loses one stage every 0.7 s** of movement (0.5 s until 2026-12-19) (not all at once): a short dodge costs one stage, a crossing of the field costs all. The HUD shows the funnel under the coins (owner, 2026-12-16/17, `twisterLevel`): a funnel sign, the word *Rüssel* and one segment per stage, each a little wider like the funnel. Standing still fills the next segment towards the next stage; moving drains the top one in yellow (`twisterHold`), empty just as the stage goes; a stage Momentum keeps stays full, Supercell fills all three. The Weather Guide explains it under *Am Bildschirmrand* once the tornado cloud is unlocked. (A first version was a bare bar along the top edge, which did not say what it stood for.) |
| Special | ***Superzelle* / Supercell**: 4 s; the funnel jumps to stage 3 at once and **keeps stage 3 while the cloud moves**; it reaches the ground and is 2.4 widths wide (1.5 until 2026-12-13, 1.8 until 2026-12-14). Afterwards the funnel stays at stage 3 until the cloud moves, then loses its stages as usual (owner, 2026-12-15; before, it fell back to the stage the cloud had before the special). |
| Cannot take as extra | #5 *Windhose* (it would be a second vortex) |
| Role | **position and area**: the strongest steady damage in the game once it has grown, the weakest while moving. Strong against bosses and lanes of enemies, weak when the screen forces it to move all the time. |

- Like the curtain, the funnel moves enemies (lift) but never enemy shots (plan 02 §1) – unless a card says so (§5, #52).
- *Weapon* cards work as on the curtain: damage cards raise the funnel's damage, rate cards shorten the time per stage.
- The rain cloud's drop-front cards do not apply.

## 5. Avatar cards (numbering continues plan 08 §8)

The owner asked for cards that let the cloud **stand still longer**. Chosen in the wizard (2026-12-12): grow faster,
shrink slower, safer while still, and a stronger coin magnet – a cloud that stands still cannot fly to its coins.

| # | Name (DE / EN) | R | Effect | Max | Direction |
| - | -------------- | - | ------ | --- | --------- |
| 50 | Bodenkontakt / Touchdown | C | the stages come 25 % sooner. L2: 40 % | 2 | grow faster |
| 51 | Trägheit / Momentum | R | moving costs a stage only every 1.25 s (instead of 0.7 s; 0.9 s until 2026-12-19); the funnel keeps at least stage 1 | 1 | shrink slower |
| 52 | Mauerwolke / Wall Cloud | R | enemy shots inside the funnel fly 30 % slower; at stage 3 the funnel swallows one shot every 2 s | 1 | safer while still |
| 53 | Aufwind / Updraft | C | the coin magnet reaches 30 % further for each stage of the funnel; coins that touch the funnel fly to the cloud at once. L2: 50 % per stage | 2 | stronger coin magnet |

Not taken (wizard, 2026-12-12): *Ruhige Hand* (slow movement up to 40 % of top speed counts as still). Parked:
*Windstille* / Dead Calm (risk, epic: stage 3 +50 %, each stage 1 s later); *Nachbeben* (a funnel that loses a stage
leaves a small whirl behind that hurts for 1 s).

## 6. Synergies (base weapon + card, as plan 02 §5)

Four, like every cloud. Proposals:

| Card | Synergy (DE / EN) | Bonus |
| --- | --- | --- |
| Wetterleuchten | Feuerwirbel / Fire Whirl | bolts that strike inside the funnel set the funnel alight: +30 % damage for 2 s |
| Unterkühlt | Eisschlot / Ice Funnel | the funnel chills; an enemy that stays in it 1 s at stage 3 freezes for 1 s |
| Nässe | Wasserrüssel / Water Funnel | the funnel makes wet; wet enemies in it are lifted whatever their size |
| Schneegestöber | Schneeteufel / Snow Devil | snowflakes that cross the funnel are spun out sideways as 3 flakes |

## 7. Unlock

Every cloud so far is unlocked by a campaign boss (plan 01 §2), and all six campaigns already unlock one. Decided
(wizard, 2026-12-12): **a new, seventh campaign** whose boss frees the tornado; its own plan follows. The options were:

1. **A new campaign** whose boss frees the tornado, e.g. *Prärie / Prairie* (wide farmland, monoculture, crop dusters,
   a giant combine harvester as boss; tornado country fits the setting).
2. **A reward** from the backlog (plan/README: rewards for beaten bosses), e.g. after beating all six bosses with any
   cloud.
3. **Available from the start** as a second start cloud (simplest; no story).

## 8. Risks

- **Standing still against one-hit death:** in later sections and in boss phases with aimed fans, standing still may be
  impossible for long. The stages must be short enough that stage 2 is reachable in most sections; the playtests settle
  the numbers (§4).
- **Touch control:** with the touchpad mode a resting finger already stands still – good. With the joystick the threshold
  of 20 % must ignore a thumb that rests slightly off centre.
- **Boss fights:** a boss that hardly moves could become trivial (park the cloud above the open weak spot at stage 3).
  Each boss has moving attacks that force a dodge, so the stage cost of moving should hold it in check; check in playtests.
- **Readability:** a funnel down to the ground covers a lane of the field. It must be drawn translucent so enemy shots
  behind it stay visible.

## 9. Decisions and open questions

Wizard of 2026-12-12 (owner):

| Question | Decision |
| --- | --- |
| Unlock | a new campaign (§7) |
| Moving | the funnel loses one stage every 0.5 s (§4) |
| Special | *Superzelle* (§4) |
| Cards | grow faster (#50), shrink slower (#51), safer while still (#52), stronger coin magnet (#53) |

Still open:

1. The new campaign: setting (proposal *Prärie*: farmland, monoculture, crop dusters, combine-harvester boss), its
   campaign mechanic, enemies and boss – drafted in [plan 11](11-prairie-campaign.md) with sketches (2026-12-12).
2. The four synergies (§6) and the stage numbers (§4) – settled in playtests.
3. ~~A design sketch of the cloud and its four funnel stages~~ – done 2026-12-12
   ([sketches-tornado-cloud.html](../design/sketches/sketches-tornado-cloud.html)), waiting for the owner's review.
