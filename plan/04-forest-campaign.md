# Plan 04 – Forest campaign (draft 2)

Status: draft; decisions of 2026-12-04 applied (see [§9](#9-decisions-and-open-items)). Based on the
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

- **Rain cloud only:** the forest needs water, and lightning (thundercell) would start a
  forest fire. The avatar choice shows the thundercell greyed out with the line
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
| Durstige Knospe / Thirsty Bud | S1 | 2 | rises slowly, droops and sways | opens into a five-petal flower (pink, violet or white) | the basic flower; groups and rows |
| Glockenblumen-Ranke / Bellflower Vine | S2 | 3 per bell | a vine with 3 bells rises in a slight curve | each bell opens on its own, violet | a horizontal "fence" of three targets |
| Pusteblume / Dandelion | S3 | 1 | drifts sideways like seed fluff | bursts into white seed fluff that drifts up and off the field (visual only) | fast, satisfying, fills gaps |
| Sonnenblume / Sunflower | S4 | 8 | rises very slowly, large | the head turns up and opens into a big pale-yellow sun disc (lemon, not orange) | big wall that hides enemies behind it; blooming it gives more points (and 10 % special charge in the playtest) |

## 4. Evil enemies

All evil enemies have ember eye slits and carry the fire / litter theme. None of them is a plant,
so "flower = friend" stays true.

| Enemy (DE / EN) | From | HP | Movement | Attack | Notes |
| --------------- | ---- | -- | -------- | ------ | ----- |
| Borkenkäfer / Bark Beetle | S1 | 1 | fast V or wave formations, short straight dashes | none (contact only) | the swarm of this campaign (soot flake's role) |
| Glutfunke / Ember Sprite | S1 | 2 | rises, hovers briefly, bobs | aimed fan of 3 sparks every 1.6 s | the first shooter (exhaust drone's role) |
| Zündholz / Matchstick | S2 | 3 | rises upright, tilts towards the cloud | flicks a fan of 3 sparks every 2.4 s; the head flares before each shot | 3 variants: single match, crossed pair, burnt match (fan width) |
| Einweggrill / Disposable Grill | S3 | 12 | ground object in the control zone | lets an ember sprite rise every 4 s | stationary; the only enemy near the thumb; destroying it stops the spawns (the smokestack's role); its spot turns into a puddle where buds sprout |
| Glasscherbe / Glass Shard | S3 | 4 | rises and spins slowly | every 3 s a short **sun glint**: a thin line telegraphed for 0.8 s, then a fast row of 5 sparks along it | litter that focuses sunlight; teaches reading telegraphs |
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
**two saw arms** and a **burner** on its back. These three parts are separate targets (as the
three chimneys of the Factory Stack); the cab is invulnerable until all three are down. HP about
40 / 40 / 40 (*proposal*).

| Phase | Trigger | Behaviour |
| ----- | ------- | --------- |
| 1 | start | the saw arms swing up in turn and throw fans of 5 sparks (flying sawdust); the machine rolls slowly left and right |
| 2 | first saw arm down | the burner lights the undergrowth: lines of 3 ember sprites rise; the remaining arm throws faster |
| 3 | second target down | heat shimmer over the field (visual only), aimed bursts plus a slow ring of 6 sparks; buds sprout in the safe lanes as a hint where to fly |
| End | last target down | the machine stalls, the last rain puts out every glow, all flowers on screen bloom at once, the sun breaks through and a **rainbow** forms – the rainbow cloud is unlocked |

As in the City, every pattern leaves safe lanes and can be passed with the small hitbox and no
special cards.

## 7. Cards

The card rules of [plan 02](02-upgrade-cards.md) apply unchanged, with one forest exception
(decided): cards whose projectile or effect is **lightning** are not offered here, because
there is no lightning in the dry forest:

- not offered: #1 *Wetterleuchten*, #14 *Elektrisiert* (and so no *Gewitterregen* or
  *Hochspannung* synergy); the thundercell cards #32–34 are out anyway (rain cloud only).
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
- The rainbow cloud cannot play the forest campaign itself (rain cloud only), but it can play
  every other campaign.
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
