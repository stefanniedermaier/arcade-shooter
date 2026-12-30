# Plan 11 – Prairie campaign (draft 1)

Status: **implemented** (2026-12-12, in 0.7.0; drafted the same day). The owner chose a seventh campaign to unlock the Tornadowolke
([plan 10](10-tornado-cloud.md) §7); the prairie was proposed with it. Everything marked *proposal* needs a decision
([§10](#10-open-items)). Numbers are starting values for playtests, in the units of [plan 03](03-city-campaign.md).
Design sketches: [`design/sketches/sketches-prairie.html`](../design/sketches/sketches-prairie.html).

## 1. Idea

Wide plains under a huge sky, ploughed into one endless field: a single crop in straight rows to the horizon, sprayed
from the air, watered by circling irrigation arms that pump the ground dry. The topsoil has nothing left to hold it,
and the wind lifts it in **dust fronts** that roll across the land (*Dust Bowl*).

The cloud rains the dust down and drives the machines off the field. Behind it the prairie comes back: tall grass,
flower strips and hedges between the fields, a pond where the irrigation pump stood. When the giant combine harvester
stops, warm air rises from the healed land into the cloud and starts it turning – the storm that the plains always
had, now on the cloud's side: the **Tornadowolke** is unlocked.

## 2. View and look

- **Side view, as in the City:** the cloud floats high in the sky; the land lies at the bottom of the field, the rows of
  the monoculture run towards a low horizon, a grain silo and an irrigation arm stand on it. Everything rises from the
  fields.
- **Paper:** pale **straw-yellow paper** with **dark outlines** (Forest rule: light paper, dark lines). The sky takes
  most of the field: a high, washed-out summer sky with a brown haze over the horizon.
- **Palette:** straw, wheat gold, dry brown soil, faded sky blue, dust beige; the chemicals a sickly **poison green**;
  ember orange **only** on evil things.
- **Progress (visual only):** the dust haze thins; section by section the uniform rows break up into tall prairie grass,
  flower strips and hedges; in section 4 a pond fills where the pump stood; at the end of section 5 the sky is clear
  and a herd of bison grazes on the horizon (a silhouette, harmless and not interactive).
- **Readability:** the player's shots are cold blue on yellow – they stand out. Dust enemies are brown with dark
  outlines, poison green only on drops and tanks.

## 3. Campaign mechanic: dust fronts (*Staubfronten*)

The bare soil blows away in walls of dust that rise through the field:

- A **dust front** is a horizontal band about 70 units high and the field's full width. It is announced **1.5 s before**
  by a brown wall on the horizon and dust streaks along the ground (telegraph), then it **rises from the bottom to the
  top** at about 70 units per second (≈ 8 s to cross).
- **The dust swallows the cloud's shots:** every shot that flies into the band is caught and **washes a gap** into it (since 2026-12-13 a gap from the band's top to its bottom; first drafted as round holes):
  about 16 units wide per shot, from the band's top to its bottom, that stays open; gaps that touch merge. Enemies
  inside or behind the band are hit only through the gaps. Area weapons (curtain, rings, funnel) wash a narrower gap
  (12 units) wherever they touch the band, once per damage tick.
- **Enemy shots fly through** the dust unchanged (the dust protects the enemies, it does not hurt the cloud). Enemies
  are drawn on top of the dust, so the player always sees them.
- A gap closes when the band leaves the field. Where the band was washed away the ground below turns green for the
  rest of the section (visual only).
- Frequency: none in section 1, one every ~15 s in S2–S3, one every ~10 s in S4–S5 (*proposal*).
- Why: it is a wall that the player cuts through, and it changes the targets for a few seconds – what is behind the
  dust must wait or be dug out. It favours a steady stream (rain cloud, funnel) over single strong shots, the opposite
  of the mine's gusts, which bend the enemy shots and favour quick dodging.

## 4. Avatars and cards in this campaign

- **All unlocked avatars may play.** No card is removed.
- Default card weights. Especially useful: the cards that make the cloud's fire denser (#1 *Starkregen*, the drop front)
  and the Tornadowolke's own cards once unlocked.

## 5. Enemy roster

All enemies have ember eye slits and carry the **monoculture / chemicals / machines** theme.

| Enemy (DE / EN) | From | HP | Movement | Attack | Notes |
| --------------- | ---- | -- | -------- | ------ | ----- |
| Spreuwirbel / Chaff Swirl | S1 | 1 | rises in loose groups of 5–7, drifting in a slow wave | none (contact only) | the swarm; a tuft of chaff and dust |
| Düngersack / Fertiliser Sack | S1 | 3 | rises slowly, tilts | none (contact only); bursts into 3 pellets that fly up when it is destroyed | the wall (smog puff's role) |
| Spritzkanister / Spray Can | S1 | 2 | rises, hovers | aimed shot of 2 poison drops every 1.8 s | the first shooter; a green tank with a nozzle |
| Feldspritze / Field Sprayer | S2 | 10 | **ground object**: a tractor with a long spray boom drives left and right along the bottom | every 4 s the boom sprays a fan of 7 slow poison drops upwards | the moving ground object; destroyed, its boom folds and grass grows over it |
| Sprühflugzeug / Crop Duster | S2 | 6 | flies **across** the field from one side to the other at a fixed height, once | trails a line of poison mist behind it: drops that sink slowly upwards from the trail for 3 s | the crossing enemy; the line it draws is the hazard |
| Stoppelfeuer / Stubble Fire | S3 | 3 | a patch of the ground glows for 1 s (telegraph), then a fire flares up | a ring of 6 embers and two tongues of flame that rise | the telegraph enemy; a drop on the glowing patch puts it out before it flares |
| Kreisberegner / Pivot Arm (elite) | S2 | 30 | an irrigation arm rises at the bottom and **turns** around its tower | its nozzles spray a turning spiral of slow drops; every 3rd turn a ring | once stopped, its water runs into a pond and reeds grow; card offer afterwards |

Rules from [plan 03 §3](03-city-campaign.md#3-enemy-roster) carry over (no spawns in the bottom strip, no point-blank
aimed shots, enemy shot budget about 60 / 120 / 200). The fertiliser sack's pellets count as enemies, not as shots.

## 6. Run structure

| Section | Length | Theme | New in this section | Shop after |
| ------- | ------ | ----- | ------------------- | ---------- |
| 1 | ~45 s | Morning over the fields | chaff swirl, fertiliser sack, spray can; no dust fronts yet | yes |
| 2 | ~50 s | The rows | field sprayer, crop duster; first dust fronts; pivot arm (elite, once) | yes, rare guaranteed after the elite |
| 3 | ~55 s | Midday haze | stubble fire | yes |
| 4 | ~60 s | Dust storm | everything mixed, fronts more often, pivot arm twice | yes |
| 5 | ~60 s | Harvest | denser mixes, two crop dusters crossing, no new enemy | yes, epic before the boss |
| Boss | 90–120 s | The giant combine | – | unlock |

## 7. Boss – Der Riesenmähdrescher / The Giant Combine

A combine harvester as wide as the field stands in the crop at the bottom, seen from the front: the **header** with its
turning **reel** across the whole width, above it the **cab** with its floodlights, on the right the folded **unloading
auger**, behind it the **threshing drum** in the body. It rolls slowly left and right. Three phases, each with its own
attacker and mechanic (as the other bosses since 2026-12-12); 3 × 4000 hit points, the phase changes on the marks 2/3
and 1/3 of the health bar.

| Phase | Target | Mechanic |
| ----- | ------ | -------- |
| 1: **Haspel / Reel** | the reel (2 halves, 2000 each) | The reel turns and throws **straw bales** up: every 2.5 s a **row of 5 bales** rises as a wall with **one gap**. A bale has 4 HP; shooting one opens a second gap. Between the rows the cutter bar flings chaff (3 shots aimed at the cloud). |
| 2: **Abtankrohr / Unloading Auger** | the auger (4000) | The auger swings out and pours a **stream of grain** – a continuous line of pellets that **sweeps slowly across the field** like a garden hose (one full sweep in 5 s, back and forth). It pours for 1 s, then stops for 0.4 s: the player slips through the gaps (see below). It pauses for 0.6 s at each end. Every 8 s a crop duster crosses above the combine. |
| 3: **Dreschwerk / Threshing Drum** | the drum, behind an open flap (4000) | The flap opens, the drum roars and blows the campaign's **dust front** out of its chute every 6 s – right in front of it, so the drum sits behind the dust: the cloud has to **wash a gap** first. From the chute: rings of 8 chaff shots. At 1/6 health the drum runs hot and fires every 4 s. |
| End | – | The drum stops, the dust settles. The crop falls into tall grass, the combine stands still in a meadow. Warm air rises from the land into the cloud and starts it turning: the **Tornadowolke** is unlocked. |

- **Fixed order** (like the Smoke Dragon): the auger is folded until the reel is down, the flap closed until the auger
  is down; the closed flap shows a dull grey ring when hit (plan 01 §4). The folded auger does not stop shots (owner,
  2026-12-15): they fly past it in phase 1.
- **Fewer shots in the waves** (owner, 2026-12-26, 0.12.3): the prairie fired a third more than the other worlds on *Normal* and a
  quarter more on *Schwer*, as its enemies fire fast in waves 4 and 5 and live long. (A) `SECTION_TUNING` fire from wave 3 on
  1.06 / 0.72 / 0.6 → 1.2 / 0.9 / 0.8. (B) On *Schwer* every extra spray can and every 3rd other one comes as a chaff swirl
  (`HARD_SWAP`, as in the forest). Bots with the rain cloud and a few cards, enemy shots per wave:

  | Wave | 3 | 4 | 5 | mean of the other worlds, wave 5 |
  | --- | --- | --- | --- | --- |
  | *Normal* | 125 → 122 | 223 → 192 | 372 → 312 | 243 |
  | *Schwer* | 251 → 164 | 480 → 356 | 744 → 467 | 594 |

  Waves 1 and 2 stay on *Normal*; on *Schwer* 52 → 37 and 234 → 190. Next to the City with little shot down it fires 0.70 to 0.77
  times as much from wave 3 on, so the band of `difficulty.test.ts` starts at 0.67 for the prairie (0.75 for the others).
- ***Schwer* 5–10 % easier** (owner, 2026-12-27, 0.13.1; `HARD_EASE`): hit points of the enemies ×0.93, time between volleys ×1.08, boss and
  mid-bosses ×0.92. Bots, waves 1 to 5: hit points −10/−7/−4/−2/−5 % (they are rounded to tens per enemy), enemy shots −12/−16/−6/−9/−8 %.
- **Half of that taken back on *Schwer*, all of it on *Extrem*** (owner, 2026-12-30, 0.15.0; `HARD_EASE`, `EXTREME_EASE`): *Schwer* hit points ×0.965, time between
  volleys ×1.04, boss and mid-bosses ×0.96; *Extrem* ×1 each. Bots that dodge, six runs per wave, shots a second (hits a minute) before → after:

  | | rain | thundercell | hail |
  | --- | --- | --- | --- |
  | *Schwer* | 3.4 → 3.5 (11.1 → 9.8) | 5.0 → 5.2 (15.4 → 16.0) | 3.6 → 3.7 (10.3 → 10.3) |
  | *Extrem* | 4.2 → 4.8 (16.0 → 17.9) | 6.6 → 7.3 (20.9 → 22.4) | 3.6 → 4.3 (12.6 → 15.0) |

  On *Schwer* that is within the noise of the hits. The spray cans that come as chaff swirls (`HARD_SWAP`) stay on both.
- **Gaps in the grain stream** (owner, 2026-12-26, 0.12.2): as first built, the player should cross at the pauses, but there the
  auger points out of the field already. Free space between two grains was 9 (near the spout) to 15 units (top), on Schwer 5 to
  11; the cloud is 26 wide and 18 high. A search over all paths found none that stays in the upper half longer than 5 to 6 s,
  only diving to the spout. With a stop after every second a path always exists, on Schwer, in the boss rush up to pass 3 and
  with crop dusters. Typical free space (normal / Schwer): stop 0.3 s 53 / 53, **0.4 s 68 / 67**, 0.5 s 90 / 84.
- **Phase 3 fights back** (owner, 2026-12-28, 0.14.0: harmless, also on *Schwer*). The rings turn and never aim, so a bot that dodged was never hit. Between
  them the drum throws fans of chaff at the cloud: 3 every 2.8 s (hot 2.2 s), on *Schwer* 5 every 2.2 s (1.6 s) (`DRUM_CHAFF`). Once hot (1/6 health),
  the header throws rows of bales with a marked gap again, every 5 s, through the dust. Hits per minute on a cloud that stands still: *Normal* 5 → 22,
  *Schwer* 4 → 31; a bot that looks 1.6 s ahead takes 2 and 4.5. Rejected: faster rings only (4 → 5, they still miss).
- **Telegraph:** the next bale row shows its gap 0.5 s before it is thrown (straw flies up there first); the auger
  flashes its tip before it starts a sweep; the chute puffs once before a dust front.
- **Why these three:** a wall with gaps to read (phase 1), a hazard that moves and must be timed (phase 2), and the
  campaign mechanic as a shield (phase 3). None repeats a mechanic of the other bosses.

## 8. The unlocked avatar

The **Tornadowolke** – base weapon, special and cards in [plan 10](10-tornado-cloud.md).

## 9. Unlock and progression

- Beating the combine unlocks the **Tornadowolke** (stored in `localStorage`, as the other unlocks).
- The campaign is **available from the start** like all others (plan 01 §2); its place in the menu is the seventh.
- The save's `cleared` table (plan/README, backlog *Rewards*) gains a column for the prairie and a row for the new
  cloud: 7 campaigns × 8 clouds.

## 10. Open items

1. The campaign mechanic: dust fronts that swallow the cloud's shots (§3), or something else (*proposal*).
2. The boss: the giant combine with reel, auger and drum (§7) (*proposal*).
3. The bison on the horizon at the end: decoration only (*proposal*).
4. Numbers (dust front speed and gap width, bale rows, the auger's sweep) – settled in playtests.
