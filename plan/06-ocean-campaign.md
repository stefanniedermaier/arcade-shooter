# Plan 06 – Ocean campaign (draft 1)

Status: **implemented** (see [§11](#11-implementation-notes)); the proposals below were taken as written. Based on the owner's brief of 2026-12-04:

- work out the **Ocean** campaign of [plan 01 §2](01-concept.md#2-setting-and-campaigns)
  (boss: *Garbage Maelstrom*), **including the avatar it unlocks and that avatar's skills**;
- give it **special rules like the forest** ([plan 04](04-forest-campaign.md)): **no lightning**.

The Ocean's unlock was decided on 2026-12-04 (plan 01 §9, an avatar; which one was open). This
plan proposes the **Wirbelwolke** (waterspout cloud). Everything marked *proposal* needs a
decision ([§10](#10-open-items)). Numbers are starting values for playtests, in the units of
[plan 03](03-city-campaign.md) (HP in hits of the base weapon). Design sketches:
[`design/sketches/sketches-ocean.html`](../design/sketches/sketches-ocean.html).

## 1. Idea

Out on the open sea, a carpet of plastic, oil and ghost nets drifts towards a giant
whirlpool of garbage – the **Müll-Mahlstrom**. Sea animals are caught in it: fish in six-pack
rings, turtles in nets, gulls in bags. The cloud rains on the sea, cuts the animals free and
breaks the maelstrom apart.

When the maelstrom collapses, the clean water spins one last time and rises to the sky as a
**waterspout**. The cloud catches it: the waterspout becomes the new avatar, the **Wirbelwolke**.

The story explains both rules:

- **No lightning** (lifted by the owner on 2026-12-20: every card is offered in every campaign): the sea is full of animals, and lightning that strikes the water hits all of
  them. The avatar choice shows the thundercell greyed out with the line *"Kein Blitz über dem
  Meer voller Tiere"* / *"No lightning over a sea full of animals"*.
- **Waterspout unlock:** whirlpool + clean water + cloud = waterspout.

## 2. Look: looking down onto the sea

The pencil technique of [plan 01 §3](01-concept.md#3-art-style) stays. New for this campaign:

| Element | Ocean |
| ------- | ----- |
| View | the only campaign seen **from above**: the whole field is sea surface, the cloud floats over it and **casts a soft shadow** on the water (helps to judge its position) |
| Paper | **deep sea-green paper**, mid-dark, so it uses the City rule: **light outlines** |
| Water at the start | murky brown-green with oily rainbow sheen, wave hatching broken by floating trash |
| Water as progress | the oil sheen thins, the water clears to **turquoise**, sunlight glints in the wave crests, fish shadows move under the surface (visual only) |
| Palette | sea green, petrol, turquoise, foam white, sand; oil black with a dull rainbow sheen; ember orange **only** on evil things |
| Mood | wide and calm under threat: the trash and oil are menacing, the animals are not |

Readability rules:

- **Eyes mean danger.** Every enemy has ember eye slits. **Animals have small dark dot eyes
  without glow** – that is the line between friend and foe.
- **Blue on blue:** the player's shots are cold blue and the sea is green-blue. So in this
  campaign player shots get a **white core and a light outline**, and the water stays green and
  desaturated, never the saturated blue of the shots. Enemy embers pop on the green.
- The plastic that holds an animal is drawn in **pale grey / dirty white**, never orange.
- The control zone is a dark petrol translucent band; UI stays clean.

## 3. Animals in need – harmless targets

The animals take the place of the forest's flowers: they drift up with the current and **soak up
drops**, but they are not enemies.

- **No contact damage.** The cloud floats over them.
- **Only the plastic takes damage.** A drop that hits a trapped animal hits its plastic (and is
  used up); once the plastic's HP are gone, the plastic tears and the animal is **free**: a short
  animation (it shakes the plastic off and swims or flies away), the torn plastic sinks.
- **Reward:** points and **4 % special charge** per freed animal (10 % for the dolphin) – the same
  playtest values as the forest's blooms (plan 04 §3).
- An animal that leaves the field still trapped simply drifts away – **no penalty**.
- **Why free them:** they drift between the cloud and the enemies and eat drops; freeing them
  opens the line of fire (the wall role, without danger).

| Animal (DE / EN) | From | Plastic HP | Movement | Freed | Notes |
| ---------------- | ---- | ---------- | -------- | ----- | ----- |
| Fisch im Sixpack-Ring / Fish in a six-pack ring | S1 | 2 | small groups, drift in a gentle S | darts away in a flash of silver | the basic animal |
| Möwe mit Tüte / Gull with a bag | S2 | 1 | flutters erratically, like the City's plastic bag | flies off upwards and out of the field | fast, fills gaps |
| Schildkröte im Netz / Turtle in a net | S3 | 5 | drifts up very slowly, large | swims off in a slow arc | a big wall that hides enemies |
| Delfin im Geisternetz / Dolphin in a ghost net | S4 | 8 | a wide net drifts across, the dolphin in its middle | jumps out of the water once | a horizontal fence; the biggest reward (10 % special charge) |

## 4. Evil enemies

All evil enemies carry the **oil / plastic** theme and have ember eye slits. None of them is an
animal, so "animal = friend" stays true.

| Enemy (DE / EN) | From | HP | Movement | Attack | Notes |
| --------------- | ---- | -- | -------- | ------ | ----- |
| Mikroplastik / Microplastics | S1 | 1 | fast V and wave formations of small coloured shards | none (contact only) | the swarm (soot flake's role) |
| Ölfleck / Oil Slick | S1 | 3 | drifts up slowly, wobbling, iridescent | none (contact only) | the wall (smog puff's role); the forest-style hazard of the sea |
| Quallentüte / Jelly Bag | S1 | 2 | a plastic bag that pulses up like a jellyfish | aimed fan of 3 embers every 1.6 s | the first shooter; turtles mistake such bags for food – here the bag is the villain |
| Giftfass / Toxic Drum | S2 | 6 | bobs up, turning | the lid pops (0.8 s telegraph), then a ring of 6 embers | teaches reading telegraphs (glass shard's role) |
| Bohrinsel / Oil Rig | S3 | 12 | ground object in the control zone | spits an oil slick upwards every 4 s; its flare throws 3 embers every 3 s | stationary (smokestack's role); destroyed, it leaves clear water where fish shadows appear |
| Plastikinsel / Plastic Islet (elite) | S2 | 30 | rises slowly, turning | ring of 8 slow embers every 3 s | a raft of fused trash; once broken it releases **3 fish** (free, points); card offer afterwards ([plan 02 §1](02-upgrade-cards.md#1-rules)) |

Rules from [plan 03 §3](03-city-campaign.md#3-enemy-roster) carry over: airborne enemies never
spawn inside the control zone, no aimed shot from closer than a fixed distance, enemy shot budget
about 60 / 120 / 200.

## 5. Run structure

One run = **5 sections + boss**, 45–60 s per section, one hit ends the run.

| Section | Length | Theme | New in this section | Pick after |
| ------- | ------ | ----- | ------------------- | ---------- |
| 1 | ~45 s | Surf off the coast | microplastics, oil slick, jelly bag; fish in rings | cards |
| 2 | ~50 s | Open sea | toxic drum; gull with a bag; plastic islet (elite, once) | cards, plus one after the elite |
| 3 | ~55 s | Oil field | oil rig; turtle in a net | cards |
| 4 | ~60 s | Edge of the maelstrom | dolphin in a ghost net; everything mixed, islet twice; the current starts to **turn slightly** (everything drifts in a gentle curve, visual hint of the boss) | cards, plus one per elite |
| 5 | ~60 s | Storm | denser mixes, high waves (visual only), no new enemy | cards, at least one epic |
| Boss | 90–120 s | Garbage Maelstrom | – | unlock |

Animals make up about **a third of all spawns in section 1** and about a quarter later on.

## 6. Boss – Der Müll-Mahlstrom / The Garbage Maelstrom

A giant whirlpool of trash fills the lower half of the field, seen from above: spiral arms of
plastic, nets and oil rotate around a dark centre. Each phase has its own targets, attack and
interaction (owner's revision of the draft, 2026-12-12, `design/sketches/sketches-ocean-boss.html`).

| Phase | Trigger | Targets | Behaviour |
| ----- | ------- | ------- | --------- |
| 1 – the spiral | start | three trash knots (2000 each) | the spiral turns slowly clockwise; the knots ride on it and throw embers outward along their arm every 2.6 s, since 2026-12-26 also at the cloud and more often (§6.1). Every 6 s a trapped animal rides on an arm **in front of** a knot (at most two); freed, it rams its knot: −10 % of the knot's hit points (dolphin double) and 2 s without throwing. All three knots must fall. |
| 2 – counter-current | third knot down | two deep knots (2500 each) | the spiral **reverses** and speeds up. The deep knots **surface where bubbles rise** (1 s warning; since 2026-12-14 at least 70° round the orbit from the other knot, up or bubbling) with a ring of 6 embers, and dive in turn (2.5 s under, never both). **Oil rings** rise from the centre every 6 s: half rings of 16 pieces with two gaps of two; two drops wash a piece away. Animals drift in around the rim. |
| 3 – the eye | both deep knots down | the ember eye (4000) | the eye opens: a turning **double spiral** of embers (direction flips every 4 s). Every 8 s a **pull** (1.2 s warning arrows, 2.5 s): the cloud is drawn towards the eye (never into the bottom third), drops bend into it, then it breathes out a ring of 10 with a gap. Every 5 s an animal comes in from the **left or right** and is **sucked in**: reaching the eye it heals 10 % and sets off an extra ring of 12 embers; freed in time it swims off. |
| End | eye down | – | the maelstrom collapses, the trash sinks, the water clears to turquoise; the clean water spins one last time and rises as a **waterspout** – the **Wirbelwolke** is unlocked |

As everywhere, every pattern leaves safe lanes and can be passed without special cards; the
spiral gaps are at least 2 cloud widths wide.

### 6.1 More pressure (owner, 2026-12-26, 0.12.3)

The owner beat the campaign on *Schwer* with three clouds at the first try. A bot that dodges (it looks 0.8 s ahead and
acts 0.2 s late; rain cloud, 3 to 8 runs) showed why: the waves are as hard as elsewhere, but nothing in the boss fight was
aimed at the cloud, and every ring had its gap right at it. Pressure = share of the time in which standing still gets hit:

| Boss | *Normal* | *Schwer* |
| --- | --- | --- |
| Factory Stack | 49 % | 57 % |
| Clear-Cutter | 24 % | 29 % |
| Smoke Dragon | 19 % | 24 % |
| Excavator | 9 % | 11 % |
| Light Eater | 15 % | 18 % |
| Giant Combine | 14 % | 14 % |
| **Maelstrom before → after** | **4 → 15 %** | **4 → 24 %** |

`PRESSURE` in `maelstrom.ts` (*Einfach*, the tour and the rush use *Normal*):
- every knot also throws at the cloud with each volley: one shot, on *Schwer* two (one straight, one beside it), 90 fast;
- the eye fires a fan of three at the cloud every 3 s, on *Schwer* every 2 s;
- the gap of every ring lies about 40° beside the cloud, left or right, and is a little narrower (0.7 rad);
- a fifth shorter pauses between the knots' volleys and the spiral's embers; on *Schwer* rings of 9 (a knot comes up) and 14
  (the eye's breath) instead of 6 and 10.

Hit points stay. **Waves:** at least 10 % on *Normal* too (owner), so waves 2 and 3 fire more often (`SECTION_TUNING` 2.3 / 2.3 → 2 / 1.8):
11 % and 12 %. Mid-boss 14 %, wave 4 15 %, wave 5 19 %. Wave 1 stays the gentle start at 6–7 %, as in every world (4–7 %): even with
almost twice the fire it reaches only 9 %.
Not taken: only more and faster shots (7 % on *Schwer*, as nothing aims), three aimed shots per knot and a third arm (28 %).

### 6.2 The waves on *Schwer* (owner, 2026-12-28, 0.14.0)

The owner asked for a little more on *Schwer*. Bots with the rain cloud, a build that grows with the waves and the special, hits per minute over the
five waves, one that only aims / one that dodges: City 10.7 / 8.4, Mountains 11.8 / 8.3, Mine 11.0 / 9.6, **Ocean 8.9 / 6.9**. Two reasons: fish,
gulls and turtles charge the special (2.8 a minute, City 1.6), and about 80 % of the hits come from jelly bags – the drums' rings point
anywhere and the oil slicks never fire. Now, only on *Schwer*:
- toxic drums throw a ring of 8 (6) and one shot of it flies straight at the cloud (`ringAim`), still after the lid's 0.8 s warning;
- every extra oil slick and every 4th other one comes as a jelly bag (`HARD_SWAP`), so the number of enemies stays;
- all enemies fire 11 % more often (`HARD_EASE.ocean`).

After: 9.8 / 9.4. Rejected: only 25 % more fire (9.2 / 7.2) and 10 % more hit points on top (11.7 / 10.0, harder than the others). The
special's charge from animals stays: freeing them should pay.

## 7. Avatars and cards in this campaign

- **No lightning** (decided with the brief): the **thundercell cannot play** this campaign; the
  lightning cards **#1 *Wetterleuchten*** and **#14 *Elektrisiert*** are **not offered** (and so
  no *Gewitterregen*, *Hagelgewitter* or *Hochspannung* synergy) – the same rule as the forest
  (plan 04 §7).
- **All other unlocked avatars may play**: rain cloud, rainbow cloud, hail cloud, and after the
  unlock the Wirbelwolke itself.
- Default card weights (as decided for the mountains, plan 05 §4).
- Especially useful here: #11 *Durchnässt* (pierce through animals to the enemies behind them –
  a pierced animal's plastic still takes the hit) and #5 *Windhose*.

## 8. Wirbelwolke – the unlocked avatar

A wide, flat **grey-green storm cloud** whose underside turns slowly; a short **funnel** hangs
from its middle and sways. No face.

| | **Wirbelwolke** |
| - | --------------- |
| Base weapon | ***Wirbelringe* / Swirl Rings**: every 0.6 s a spinning ring of water leaves the funnel, sinks at ≈ 0.5× drop speed and **grows** from a radius of 10 to 30 units over 1.4 s. Every enemy inside a ring takes 1 damage every 0.25 s, and **small enemies** (radius ≤ 14, like *Verweht*) are **pulled towards the ring's centre** – the rings herd swarms together. Since 2026-12-29 a ring hurts at most **2 different enemies** (plan 02 §8) |
| Special | ***Wasserhose* / Waterspout**: 4 s; a wide funnel reaches from the cloud to the bottom of the field and follows the cloud sideways; everything in it takes 3 damage per second, small enemies are lifted and thrown out (*Verweht*), the rings keep firing at double rate |
| Cannot take as extra | – (first #5 *Windhose*, a second vortex; offered now) |
| Role | **area and control**: weak against a single tough target, strong against swarms and groups – next to the rain cloud (wide), thundercell (chains), hail cloud (pierce, ice) and rainbow cloud (beam) |

Pulling only moves enemies; it never moves or blocks enemy shots (plan 02 §1: no projectile
type blocks shots unless a card says so).

### Wirbelwolke – avatar cards (numbering continues plan 05 §8)

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 41 | Strudel / Whirlpool | C | rings grow 25 % larger, hit one enemy more and pull harder. L2: +50 %, two more | 2 |
| 42 | Gischt / Sea Spray | R | when a ring ends it bursts into 6 droplets (1.6 drops each) | 1 |
| 43 | Auge des Sturms / Eye of the Storm | R | during *Wasserhose* the cloud's hitbox is 30 % smaller | 1 |

Synergies that fit: *Wirbelregen* (drops + whirlwind) is replaced for this avatar by
**Wirbelsturm / Cyclone** (*proposal*, new): rings + *Schneegestöber* – snowflakes caught in a ring
spin with it and make every enemy inside *Nass*.

## 9. Unlock and progression

- Beating the Garbage Maelstrom unlocks the **Wirbelwolke** (stored in `localStorage` like the
  other avatars).
- Unlike the thundercell, the Wirbelwolke can play its own campaign afterwards.
- All campaigns stay available from the start (plan 04 §8).
- New in code for this campaign: the top-down sea background with the cloud's shadow, animals
  whose plastic is the hitbox and that have no contact damage (the forest's flowers can share the
  code), the turning current in section 4, the orbiting boss targets, the ring weapon with pull,
  and an avatar-based ban list for campaigns (the forest's rain-cloud-only rule and this
  lightning ban as data, not special cases).

## 10. Open items

1. **Avatar:** is the Wirbelwolke the Ocean's unlock (proposal)? (The Harbour was dropped, plan 01 §9.)
2. Boss: does the ember eye in phase 3 have its own HP (30, proposal) or does the last knot end the
   fight?
3. Freed animals: points and 4 % / 10 % special charge – settled in playtests, as in the forest.
4. *Wirbelsturm* synergy (rings + snow flurry) – yes / no?
5. ~~Top-down view also for the Harbour?~~ – the Harbour was dropped; the top-down view stays the Ocean's own.
6. Wirbelwolke numbers (ring every 0.6 s, 1 damage per 0.25 s, radius 10 → 30) – settled in
   playtests.

## 11. Implementation notes

- **Campaign data:** `CampaignId` gains `'ocean'`; its def lists rain, rainbow, hail and swirl cloud, excludes `NO_LIGHTNING`
  (the thundercell is greyed out with *noLightningSea*) and unlocks `swirlCloud`. Since 2026-12-09 every cloud may play every
  campaign, the swirl cloud and the thundercell included (only the lightning cards stay out).
- **Animals** reuse the flower mechanism (`def.flower`): `fish` (plastic 2 hits, 4 %), `gull` (1, 4 %), `turtle` (5, 4 %), `dolphin`
  (8, 10 %). Freed animals are drawn with `<kind>Free` sprites, swim off (gulls fly up). No meadow in the ocean. The plastic islet
  uses the new `sproutKind: 'fish'` to release 3 fish.
- **Evil enemies:** `microplastic` 10, `oilSlick` 30, `jellyBag` 20 (fan of 3 every 1.6 s), `toxicDrum` 60 (new generic `telegraph`:
  lid up for 0.8 s, then a ring of 6), `oilRig` 120 (ground, spits oil slicks, aimed fan of 3), `plasticIslet` 300 (elite, ring of 8).
  Ember shots use the forest's smaller radius. The flare of the rig's destruction (clear water) is not implemented.
- **Current:** from section 4 on enemies drift sideways by up to 9 units/s (`OCEAN_DRIFT`, sine over time).
- **Sections:** `ocean1`–`ocean5` in `waves.ts`; animals are about 30 % of section 1 and a good deal less in section 5.
- **Garbage Maelstrom** (`maelstrom.ts`): 3 knots of 1500, 2 deep knots of 1900 and the eye of 3000 (11 300 since 0.12.0, a quarter fewer: it took about 1.5 times as long as the other bosses; first 2000, 2500 and 4000),
  one health bar of the sum with marks at 9000 and 4000. Knots orbit the centre (radius 92, squashed to 0.8); spin 0.35 rad/s,
  −0.55 in phase 2, 0.45 in phase 3. Riders and suckers are animals with `held` set: the sim skips their movement and the boss
  places them. Oil rings are checked in the boss step (drops) and in `sim.ts` (`inOil`, cause `boss:maelstrom:oil`). The eye is
  covered (stops shots) until every knot is down. When it falls every animal on screen is freed, as in the forest.
- **Wirbelwolke:** a ring every 0.6 s (`RING_INTERVAL_FACTOR` 4 × the drop rhythm; 0.54 s since 2026-12-09, 0.27 s since 2026-12-11), radius 10 → 30 over 1.4 s, sinking at 0.5× drop
  speed; one hit per 0.25 s for everything inside any ring (rings do not stack; since 2026-12-14 every ring keeps its own
  clock, hits the moment it appears and along the whole way it sank since its last tick, so nothing right below the cloud
  is skipped), small enemies (radius ≤ 14) are pulled to the
  ring's centre (60 units/s, shots are never touched). *Wasserhose*: 4 s, a funnel of ±30 units from the cloud to the bottom,
  3 hits per second, small enemies are thrown out sideways and gusted, rings at double rate. Cards #41 *Strudel* (C, 2: rings
  +25 % per level, pull +50 % per level), #42 *Gischt* (R, 6 droplets when a ring ends), #43 *Auge des Sturms* (R, hitbox ×0.7
  during *Wasserhose*). *Windhose* was not offered to it at first; it is now. **Wirbelsturm** (rings + *Schneegestöber*): everything inside a ring is wet.
- **Look:** dark sea paper (not the light theme), the oil haze (`bgOil`) clears to `bgSea` with the run and the freed animals,
  a soft shadow of the cloud on the water, rings in white with a light outline. Sprites: `SEA` block in `lib.js`, seeds 86–105.
  The sea's surface (2026-12-12, owner's wish): in the bottom third of the field, fading out upwards, a swell of long wave crests (a light crest, a soft lit
  band above it, dark strokes on the shadow side, foam at the tops) and finer ripples, two repeating tiles (`seaSwell`,
  `seaRipple`) that drift steadily towards the bottom at two speeds, the swell swaying a little; under the oil they are
  dulled to half, and they stand still with reduced motion. They replace the wave strip at the bottom (`bgWaves` is left
  for the side margins).
  Not done: fish shadows under the surface and glints in the wave crests, white-core player drops, the orbiting current's curve
  being visible in the background.
