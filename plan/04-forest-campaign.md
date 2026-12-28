# Plan 04 – Forest campaign (draft 2)

Status: **implemented** (see [§10](#10-implementation-notes)); decisions of 2026-12-04 applied (see [§9](#9-decisions-and-open-items)). Based on the
owner's brief of 2026-12-04:

- a campaign in a **forest**, with a **lighter, friendlier colour tone** than the City – friendlier than the
  dark City, **not** a friendly or cute campaign;
- playable **only with the rain cloud**;
- instead of smog puffs, **flowers** appear that **bloom when they "die"**, plus **evil enemies**;
- beating it **unlocks the rainbow cloud**.

Everything still marked *proposal* needs a decision ([§9](#9-decisions-and-open-items)). Numbers are starting values
for playtests, in the units of [plan 03](03-city-campaign.md) (HP in hits of the base weapon).

## 1. Idea

A dry summer forest is threatened by fire: litter, embers and a clear-cutting machine. The rain
cloud – the only cloud that can soak the ground – waters the thirsty flowers and puts out the
fire. When the boss falls, sun and rain meet and a **rainbow** rises over the forest: that
rainbow becomes the new avatar, the **Regenbogenwolke**.

The story explains both fixed rules:

- **No lightning cards** (lifted by the owner on 2026-12-20: every card is offered in every campaign.): lightning would start a forest fire. Every other cloud may play (owner, 2026-12-07; until then
  the forest allowed the rain cloud only), and since 2026-12-09 the thundercell too – only the lightning cards stay out. The avatar choice shows the thundercell greyed out with the line
  *"Kein Blitz im trockenen Wald"* / *"No lightning in a dry forest"*.
- **Rainbow unlock:** rain + sun after the boss = rainbow.

## 2. Look: lighter, but still a threat

The pencil technique of [plan 01 §3](01-concept.md#3-art-style) stays (diagonal hatching,
crossed shadow hatching, paper grain, slightly overshooting strokes). What changes:

| Element | City (plan 01) | Forest |
| ------- | -------------- | ------ |
| Paper | dark charcoal paper | **warm cream paper** |
| Outlines | lighter tone of the object's colour | **darker** tone of the object's colour (light lines vanish on light paper) |
| Sky at the start | dusk indigo over brown smog | **hazy late-summer morning**: pale ochre heat haze over fresh green |
| Sky as progress | indigo hatching replaces the smog | the haze clears to **light sky blue**, sunbeams fall through the canopy, the meadow at the edges fills with blossoms |
| Palette | indigo, smog brown, ember orange | leaf green, moss, birch white, sky blue, blossom pink / violet / white; ember orange **only** on evil things |
| Mood | dark, serious | brighter and less gloomy, but **not cute**: a dry, threatened forest; fire, embers and the machine are menacing, only the flowers are friendly |

Readability rules on light paper:

- **Eyes mean danger.** Every evil enemy keeps the glowing ember eye slits; flowers have **no
  eyes**. That is the one rule a player needs to tell friend from foe at a glance.
- **Flowers never use orange, red or yellow-orange petals** – those colours belong to enemy shots.
  Petals are pink, magenta, violet, white and light blue.
- Halos stay (cold blue for the player, ember orange for enemies), but every projectile gets a
  thin **dark outline** in its own colour (deep blue / dark brown), because a soft halo alone does
  not stand out on cream paper.
- Enemy shots in the forest are **sparks** (*Funken*): the ember shape of the City shots, a bit
  smaller, so the language "orange = dangerous" carries over.
- The control zone stays a darker translucent band (now dark moss green) with the same clean UI.

## 3. Flowers – harmless targets

Flowers take the place of the smog puff: they rise slowly from the forest floor, they **soak up
drops** (a drop that hits a flower is used up), and they are everywhere. But they are not
enemies:

- **No contact damage** (decided). The cloud floats over them. Flowers are **points and
  obstacles only**: they cost drops and they give points, they never end a run.
- **Watered = bloomed:** when a flower's HP reach zero it does not burst, it **opens** – a short
  bloom animation (petals unfold, a small puff of pollen and a few petals drifting down), then it
  sinks back to the floor and stays there as a coloured spot in the meadow at the field's edge.
- **Reward:** every bloom gives **points** (a sunflower more) and fills the visual "bloom meter"
  that drives the sky (§2). The game has no score yet; it needs one for this and for the later
  endless mode (§9). Playtest value on top: **4 % special charge** per bloom (10 % for a
  sunflower) – to be tested, and dropped if blooms should be points only.
- A flower that leaves the field unwatered simply wilts away – **no penalty**.
- **Why water them at all:** they stand between the cloud and the evil enemies. A thick bed of
  buds is a living wall that eats the drops; blooming it opens the line of fire. That is the
  smog puff's role ("wall") without the danger.

| Flower (DE / EN) | From | HP | Movement | Bloom | Notes |
| ---------------- | ---- | -- | -------- | ----- | ----- |
| Durstige Knospe / Thirsty Bud | S1 | 1 (was 2) | rises slowly, droops and sways | opens into a five-petal flower (pink, violet or white) | the basic flower; groups and rows |
| Glockenblumen-Ranke / Bellflower Vine | S2 | 2 per bell (was 3) | a vine with 3 bells rises in a slight curve | each bell opens on its own, violet | a horizontal "fence" of three targets |
| Pusteblume / Dandelion | S3 | 1 | drifts sideways like seed fluff | bursts into white seed fluff that drifts up and off the field (visual only) | fast, satisfying, fills gaps |
| Sonnenblume / Sunflower | S4 | 5 (was 8) | rises very slowly, large | the head turns up and opens into a big pale-yellow sun disc (lemon, not orange) | big wall that hides enemies behind it; blooming it gives more points (and 10 % special charge in the playtest) |

## 4. Evil enemies

All evil enemies have ember eye slits and carry the fire / litter theme. None of them is a plant,
so "flower = friend" stays true.

| Enemy (DE / EN) | From | HP | Movement | Attack | Notes |
| --------------- | ---- | -- | -------- | ------ | ----- |
| Borkenkäfer / Bark Beetle | S1 | 1 | fast V or wave formations, short straight dashes | none (contact only) | the swarm of this campaign (soot flake's role) |
| Glutfunke / Ember Sprite | S1 | 2 | rises, hovers briefly, bobs | aimed fan of 3 sparks every 1.6 s | the first shooter (exhaust drone's role) |
| Zündholz / Matchstick | S2 | 3 | rises upright, tilts towards the cloud | flicks a fan of 3 sparks every 2.4 s; the head flares before each shot | 3 variants: single match, crossed pair, burnt match (fan width) |
| Einweggrill / Disposable Grill | S3 | 12 | ground object in the control zone | lets an ember sprite rise every 4 s | stationary; the only enemy near the thumb; destroying it stops the spawns (the smokestack's role); its spot turns into a puddle where buds sprout |
| Glasscherbe / Glass Shard | S3 | 4 | rises and spins slowly | every 3 s a **magnifying glass**: a cone of sunlight gathers for 0.9 s, then its focus burns where the cloud was | litter that focuses sunlight; teaches reading telegraphs |
| Glutzapfen / Ember Cone (elite) | S2 | 30 | rises tail-down, wobbling, glowing scales | ring of 8 slow sparks every 3 s | once put out it drops **3 seeds** that sprout into thirsty buds; card offer afterwards ([plan 02 §1](02-upgrade-cards.md#1-rules)) |

Rules from [plan 03 §3](03-city-campaign.md#3-enemy-roster) carry over: airborne enemies never
spawn inside the control zone, and no aimed shot is fired at the control zone from closer than a
fixed distance. Enemy shots follow the City budget (about 60 / 120 / 200 on screen).

## 5. Run structure

One run = **5 sections + boss**, 45–60 s per section, one hit ends the run – as in the City.

| Section | Length | Theme | New in this section | Pick after |
| ------- | ------ | ----- | ------------------- | ---------- |
| 1 | ~45 s | Forest edge in the morning | thirsty bud, bark beetle, ember sprite | cards |
| 2 | ~50 s | Clearing | bellflower vine, matchstick; ember cone (elite, once) | cards, plus one after the elite |
| 3 | ~55 s | Picnic place | dandelion, disposable grill, glass shard | cards |
| 4 | ~60 s | Deep forest | sunflower; everything mixed, ember cone twice | cards, plus one per elite |
| 5 | ~60 s | Fire break | denser mixes, no new enemy; big flower beds as walls with shooters behind them | cards, at least one epic |
| Boss | 90–120 s | Clear-Cutter | – | unlock |

Difficulty rises by density, speed and mixing, as in plan 03 §5. Flowers make up about **half of
all spawns in section 1** and about a third later on, so the screen stays brighter than the City
even when it gets busy.

## 6. Boss – Der Kahlschläger / The Clear-Cutter

A big forest machine rolls along the floor of the field, half hidden in the control zone, with
**two saw arms**, a **burner** on its back and a **cab** under an armoured, riveted roof: the cab is never a
target. The fight runs in three phases (changed 2026-12-10; before, the third phase had the cab as target with
spark walls and exhaust rings). Every attack is announced for 0.7 s, the flame for 1.4 s.

| Phase | Target | Attacks |
| ----- | ------ | ------- |
| 1 *Sägen* | the two saw blades – they do not break yet: each keeps at least 25 % of its hit points; further hits on a blade at that floor go to the other one, so both stay targets | the arms take turns, often (every 0.95 s): the arm shakes and throws a **fan of 5 sawdust sparks**. Ends when both blades together are down to half their hit points (boss bar mark at 2/3). |
| 2 *Sägewurf* | the two saw blades, which now break | sawdust fans, and every third attack the arm draws back, a dashed line and a ring show where it aims, and it **hurls its blade like a boomerang** (out and back, 1.6 s). The flying blade hurts the cloud – and can be hit, its zone flies along. The last saw attacks faster. |
| 3 *Brandrodung* | the burner (cold and grey until now, now lit) | **flame**: a narrow orange cone (0.5 rad, aimed at the cloud) fills up for 1.4 s, its edges flickering faster, then fire fills the whole cone out to 520 for 2 s (since 2026-12-12; was a stream of flame shots turning through the cone for 1.1 s): the cloud inside it is struck, Cloud Cover takes the hit once; the fire is drawn in coloured pencil (orange strokes, sparser red ones, a yellow core, a doubled red outline flaring into tongues), its strokes swapping with the sprites' hatching variant; **undergrowth fire**: the ground glows in three spots, then a line of 3 ember sprites rises. Heat shimmer over the field. |
| End | last target down | the machine stalls, the last rain puts out every glow, all flowers on screen bloom at once, the sun breaks through and a **rainbow** forms – the rainbow cloud is unlocked |

As in the City, every pattern leaves safe lanes and can be passed with the small hitbox and no
special cards.

## 7. Cards

The card rules of [plan 02](02-upgrade-cards.md) apply unchanged, with one forest exception
(decided): cards whose projectile or effect is **lightning** are not offered here, because
there is no lightning in the dry forest:

- not offered: #1 *Wetterleuchten*, #14 *Elektrisiert* (and so no *Gewitterregen* or
  *Hochspannung* synergy); the thundercell cards #32–34 are out anyway (no thundercell).
- especially strong here: #2 *Schneegestöber*, #29 *Sprühregen* and #19 *Löschwasser* – which in the forest also puts out **sparks** it touches (the explicit card
  exception of plan 02 §1, extended from soot balls to sparks).

### Rainbow cloud – avatar cards (plan 02 asks for three with its campaign)

The rainbow cloud is unlocked here, so its three avatar cards are drafted here as well
(numbering continues plan 02):

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 35 | Lichtbrechung / Refraction | C | the beam bends to a second enemy behind its first target | 2 |
| 36 | Spektrum / Spectrum | R | *Prisma* fans out into 9 beams instead of 7 | 1 |
| 37 | Nachleuchten / Afterimage | R | the beam leaves a fading colour trail that keeps damaging for 0.5 s | 1 |

## 8. Unlock and progression

- Beating the Clear-Cutter unlocks the **Regenbogenwolke** (stored in `localStorage` like the
  thundercell).
- The rainbow cloud can play the forest too (since 2026-12-07; before, the forest allowed the rain cloud only).
- **All campaigns are open from the start** (decided); the forest can be the first run. The
  numbering in [plan 01 §2](01-concept.md#2-setting-and-campaigns) is only an order of
  development. An **endless mode** is planned for later.
- *Proposal for the implementation:* the play field takes a **theme** (palette, paper, outline
  rule, background layers, enemy roster, wave timeline) per campaign, so the City code is reused
  and the forest is mostly data – rosters in `enemies.ts`, timelines in `waves.ts`, a second boss
  module next to `boss.ts`.

## 9. Decisions and open items

Decided on 2026-12-04:

- Flowers are **harmless**: points and obstacles only (they soak up drops).
- **All campaigns are available from the start**; an endless mode follows later.
- **No lightning cards** in the forest (#1 *Wetterleuchten*, #14 *Elektrisiert*).
- The bloom reward (points, 4 % / 10 % special charge) is **settled in playtests**.
- Matchstick, ember sprite, grill and the Clear-Cutter stay. The tone is **friendlier than the
  dark City, not friendly**: the threat stays visible.

Open:

1. **Score:** how many points per bloom and per enemy, where the score is shown, and whether it
   is stored (best run per campaign, later the endless mode).
2. ~~Which campaign unlocks the hail cloud~~ – the Mountains, see [plan 05](05-mountain-campaign.md).
   The Ocean gets an unlock too (decided 2026-12-04, plan 01 §9); the Harbour was dropped.

## 10. Implementation notes

Implemented in the game (campaign `forest`, chosen on the start screen next to the City; the choice is remembered):

- **Theme:** cream paper, darker outlines, hazy ochre morning that clears to sky blue with the run and with every bloom (the
  "bloom meter" is `world.blooms / 80`, 35 % of the clearing), trees and forest floor at the bottom, the control zone in dark
  moss green, the rain cloud, drops and sparks with the darker outline (`cloudF`, `dropF`, `flameShot`). Sprites are generated like
  the City's (`scripts/sprites/`, seeds 29 to 60; the existing SVG files are unchanged).
- **Flowers** (`bud` in 3 colours, `bellflower`, `dandelion`, `sunflower`; hit points 1 / 2 / 1 / 5 hits, see below): harmless, soak up
  drops, bloom instead of bursting. A bloom gives points (bud 50, bell 40, dandelion 30, sunflower 300) and special charge
  (4 % / 3 % / 2 % / 10 %, to be settled in playtests), is drawn for 1.2 s (the opened flower fades and sinks) and leaves a spot in the
  meadow along the ground – only every 5th flower, 30 fixed slots in two staggered rows that never overlap (changed 2026-12-06). A vine is three `bellflower` bells spawned side by side. Flowers are no
  kills and never explode with Heat Storm.
- **Evil enemies:** bark beetle, ember sprite, matchstick (a salvo of 3 aimed sparks on one line like the City's bottles, 0.3 / 0.22 / 0.4 s apart for single / pair / burnt – changed 2026-12-06 from a fan; the head tints
  before each shot), disposable grill (ground object, an ember sprite every 4 s, two buds sprout where it is put out – not when it
  burns down), glass shard (a magnifying glass: a faint cone of sunlight gathers for 0.9 s towards where the cloud was, at most
  300 px away, then its focus burns for 0.45 s with radius 12 – changed 2026-12-06 from a dashed line and a row of 5 sparks),
  ember cone (elite, 3 buds sprout). Enemy shots are sparks of radius 5 (City: 6), drawn as small flames whose tip trails behind
  them (`flameShot`, seed 138; changed 2026-12-06 from the star-shaped `spark`).
- **Flowers open sooner** (owner, 2026-12-26, 0.12.2: the forest a little easier): bud 2 → 1 hit, bell 3 → 2, sunflower 8 → 5;
  points and charge unchanged. The section's knob for hit points (`SECTION_TUNING`) counts for flowers too, so a bud of wave 1
  took 3 hits and now takes 1; a sunflower of wave 4 took 9, now 6. More drops reach the shooters behind. Bots with the rain
  cloud, enemy shots per wave (mean of three runs):

  | Wave | 1 | 2 | 3 | 4 | 5 |
  | --- | --- | --- | --- | --- | --- |
  | normal | 46 → 30 | 147 → 121 | 98 → 97 | 176 → 180 | 253 → 221 |
  | Schwer | 119 → 118 | 409 → 400 | 267 → 224 | 800 → 576 | 1246 → 1054 |

  A milder step (bud 2, bell 2, sunflower 6) changed next to nothing on normal. Shots next to the City: 0.84 to 1.02, within the band.
- **Fewer shots on *Schwer*** (owner, 2026-12-26, 0.12.2: "reduce the shots, change the type of a few enemies if need be"): ember
  sprites fired about three quarters of the forest's shots, and *Schwer* brought 30 to 40 % more of them. Now each extra sprite
  comes as a bark beetle, and every 3rd of the script's own as a bark beetle or (from wave 3 on) in turn a glass shard
  (`HARD_SWAP` in `difficulty.ts`). As many enemies as before, the sprites keep their rhythm. Bots with the rain cloud and a few
  cards, on *Schwer* (mean of five runs):

  | Wave | 1 | 2 | 3 | 4 | 5 |
  | --- | --- | --- | --- | --- | --- |
  | enemy shots | 114 → 47 | 406 → 217 | 230 → 156 | 602 → 439 | 1047 → 716 |
  | on screen at once, at most | 30 → 16 | 73 → 41 | 47 → 32 | 90 → 70 | 148 → 98 |

  Coins and enemies that get away stay about the same. With every 2nd sprite swapped, *Schwer* hardly fired more than
  *Normal*, so every 3rd it is. The World Tour's later laps use the same waves.
- **Sections:** the same lengths as the City (45 / 50 / 55 / 60 / 60 s). Flowers are 40 to 60 % of the spawns in section 1 and
  22 to 45 % later; ember cones: one in section 2, two in section 4, none elsewhere (picks: 1 + 2 + the section picks).
  Section 5 has beds of six buds across the field with two ember sprites right behind them.
- **Score** (open item 1): enemies give their hit points on the ×10 scale (beetle 10, sprite 20, grill 120, cone 300), flowers
  their bloom points, a won boss 2000. The HUD shows it; the best score per campaign is stored on the device
  (`cumulo.best.<campaign>`, set when a run ends, not in the boss test level).
- **Boss – Clear-Cutter** (`cutter.ts`): saw arms, burner and cab, each with **4000 hit points (400 hits)**, one health bar with marks
  at 1/2 and 1/4. Phases follow the targets (changed 2026-12-06, see §6): 1 saws (attack every 1.5 s, the last saw every 1.05 s;
  sawdust fans of 5 at 90, every third attack a thrown blade, radius 16, at most 360 px out); 2 burner (attack every 2.1 s: flame
  sweep of 1.3 rad over 1.3 s, a flame every 0.075 s at 150, alternating with 3 ember sprites); 3 cab (attack every 1.9 s: a wall
  of sparks every 22 px rising at 58 with an 84 px gap, two buds in the gap while it is announced, alternating with an exhaust ring
  of 9 at 64 plus an aimed pair; the machine rolls 115 units instead of 50). A new phase begins with a 1.4 s breath. The cab stops
  shots until phase 3. `?bossHp=` fills the parts that fall last first (0.4 starts in phase 2). When the last part falls the field
  is cleared, every flower on screen blooms at once and the rainbow rises while the machine collapses (2 s), then the run is won.
- **Cards:** *Wetterleuchten* and *Elektrisiert* (`heatLightning`, `charged`) are never offered in the forest
  (`CAMPAIGN_DEFS.forest.excluded`); *Löschwasser* puts out sparks as it does soot balls. The forest only lets the rain cloud
  play: the avatar choice greys out the thundercell with *"Kein Blitz im trockenen Wald"* and the rainbow cloud with a note.
- **Rainbow cloud** (unlocked by the boss, stored like the thundercell, playable in every other campaign): the base weapon is a
  continuous beam straight down (since 2026-12-14 two; since 2026-12-27 they go on through the first enemy, plan 02 §8) that stops at the first thing it touches (enemies, boss parts; the cab and the lid stop it). It hits
  twice as often as the rain cloud's drops fall for half a drop, so one target takes the same damage per second; fat drops
  widen it. The special *Prisma* fans it out into 7 beams (each 40 % damage) for 4 s. Cards #35 *Lichtbrechung* (the beam bends on
  to another enemy within 110 units for 60 %; level 2 a third for 36 %), #36 *Spektrum* (9 beams) and #37 *Nachleuchten* (a trail that
  hurts for 0.5 s at 20 % of a drop per 0.1 s) are in the pool, offered to the rainbow cloud only.
- Test aids: `?section=6` starts at the boss, `?bossHp=0.3` sets every part to that share of its hit points.
