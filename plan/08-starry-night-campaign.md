# Plan 08 – Starry night campaign: light pollution (draft 1)

Status: **implemented** (see [§11](#11-implementation-notes)); the proposals below were taken as written. Based on the owner's choice of 2026-12-04 from ten new settings:
**a starry night over a village with an observatory, drowned by light pollution**. Everything
marked *proposal* needs a decision ([§10](#10-open-items)). Numbers are starting values for
playtests, in the units of [plan 03](03-city-campaign.md). Design sketches:
[`design/sketches/sketches-night.html`](../design/sketches/sketches-night.html).

## 1. Idea

A small village on a hill, an old observatory with a dome – and nobody has seen a star there for
years. Floodlights, giant LED billboards, searchlights for a club, light-show drones and sky
lanterns bleach the night into an orange-grey **dome of light**. Moths circle the lamps until
they drop.

The cloud switches the lights off. With every light that goes out, **a star comes back**; at the
end of the campaign the Milky Way stands over the hill. When the boss goes dark, the sky is so
clear that an **aurora** appears – it becomes the new avatar, the **Polarlichtwolke**.

This is the only campaign about a pollution you cannot touch: **light**.

## 2. Look: night on dark-blue paper

- **Side view** like the City: the hill with the village and the observatory at the bottom, the
  sky above.
- **Paper:** deep **night-blue paper**, light outlines (City rule).
- **At the start:** a dirty orange-grey **light dome** over the horizon, no stars, the hatching
  washed out by glare.
- **Progress (visual only):** the dome sinks and fades with every light put out; **stars appear
  one by one** at fixed places (see §3); in section 5 the Milky Way band shows; after the boss the
  aurora.
- **Palette:** night blue, ink, star white, cold LED white, neon magenta and cyan for the
  enemies' lights; ember orange **only** for enemy shots.
- **Readability rule:** enemy lights are **cold white, magenta or cyan – never orange or warm
  yellow**, so "orange = shot" stays true in a campaign full of lights. Every enemy also has the
  ember eye slits. The player's cold blue shots get a **white core** (as in the ocean) so they read
  on dark blue.

## 3. Campaign mechanics

### Constellations (*Sternbilder*)

- Every enemy that **carries a light** (all except the moths) leaves a **star** at a fixed place
  in the sky when it goes out.
- Each section has one **constellation** of 5 stars drawn faintly as a dotted outline. When all
  five are lit, the constellation **connects with lines** and gives **15 % special charge** plus
  bonus points (*proposal*).
- The stars a section needs come from specific enemies (marked with a small star glint), so the
  constellation is a small optional goal, never a requirement.

### Searchlights (*gesehen / ungesehen*)

- **Searchlight beams** sweep across the field (from the ground object *Skybeamer*, §5, and in the
  boss fight).
- **Being spotted takes a moment** (owner's idea, 2026-12-04): while the cloud is inside a beam,
  the **whole cloud turns light red** – its hatching and its rim – getting stronger over **0.8 s**
  (*proposal*). Fully red, the cloud is *seen* (*erkannt*): it **blinks red** (about 3 times a second)
  and shooters fire **aimed** shots at it.
- A beam that only sweeps across the cloud therefore does not spot it at once – a quick dodge out
  of the cone resets the colour, which fades back over 0.8 s.
- After leaving the beam the cloud stays *seen* for **0.5 s** (it keeps blinking, then the red fades);
  after that it is *unseen*: shooters fire at its **last seen position** (or straight up if they
  never saw it). The cloud is never invisible and never safe – it just rewards staying in the dark.
- **Colour rule:** the light red (about `#ff6a6a`) is used **only** for this colouring of the player's
  cloud, never for enemies or shots, and stays clearly apart from ember orange. With reduced motion
  the blinking becomes a steady, stronger red.
- Beams are drawn as soft cold-white cones; they never hurt.

### Moths – harmless

- **Nachtfalter** (moths) circle some lamps. They have no contact damage and shots pass through
  them. When their lamp goes out, they **fly off free**: points and **3 % special charge**.

## 4. Avatars and cards in this campaign

- **No rainbow at night** (decided 2026-12-04): the **rainbow cloud
  cannot play** here – a rainbow needs the sun. The avatar choice shows it greyed out with *"Kein
  Regenbogen ohne Sonne"* / *"No rainbow without the sun"*.
- For the same reason card **#3 *Sonne im Rücken*** is **not offered** (and so no *Sonnenregen*
  synergy). *Lifted by the owner on 2026-12-20: every card is offered in every campaign.*
- All other unlocked avatars may play, **including the thundercell** (decided 2026-12-04: lightning
  at night is fine), and the Polarlichtwolke after the unlock.

## 5. Enemy roster

All enemies carry a light (cold white, magenta, cyan) and ember eye slits.

| Enemy (DE / EN) | From | HP | Movement | Attack | Notes |
| --------------- | ---- | -- | -------- | ------ | ----- |
| Showdrohne / Show Drone | S1 | 1 | swarms that **form shapes** (arrow, ring, line) before they dash | none (contact only) | the swarm; a small dark drone with a coloured LED |
| Himmelslaterne / Sky Lantern | S1 | 2 | rises slowly, sways | none (contact only) | the wall (smog puff's role); paper lantern with a cold flame – litter and a fire hazard |
| Reklamedrohne / Ad Drone | S1 | 2 | rises, hovers, its small screen flickers | fan of 3 embers every 1.6 s (aimed only when the cloud is *seen*) | the first shooter |
| Blitzlicht / Flash Camera | S2 | 4 | rises, turns towards the cloud | charges for 0.8 s (a growing white glow), then a **flash**: a fast line of 5 embers | the telegraph enemy |
| Skybeamer / Searchlight | S2 | 12 | ground object in the control zone | its **beam sweeps** the field (§3); every 4 s a short burst of 3 embers along the beam | the searchlight mechanic's source; destroyed, its beam dies and a star appears |
| Diskokugel / Mirror Ball (elite) | S2 | 30 | rises, spinning | a **rotating ring** of 8 embers every 2.5 s, the ring turns with the ball | glitters in all colours; once broken it leaves 3 stars at once; card offer afterwards |

Moths (§3) appear from S1 around ad drones and lanterns, from S3 also around the searchlight.

## 6. Run structure

| Section | Length | Theme | New in this section | Pick after |
| ------- | ------ | ----- | ------------------- | ---------- |
| 1 | ~45 s | Village square | show drone, sky lantern, ad drone; moths; constellation *Kleiner Wagen* | cards |
| 2 | ~50 s | Main road with billboards | flash camera, searchlight; mirror ball (elite, once) | cards, plus one after the elite |
| 3 | ~55 s | Football ground | floodlight masts at the sides (scenery that dims as the section goes on) | cards |
| 4 | ~60 s | Hill below the observatory | everything mixed, mirror ball twice, two searchlights at once | cards, plus one per elite |
| 5 | ~60 s | Observatory | denser mixes, no new enemy; the Milky Way appears | cards, at least one epic |
| Boss | 90–120 s | The Light Eater | – | unlock |

## 7. Boss – Der Lichtfresser / The Light Eater

A giant **LED billboard** on a pole next to a stadium, as wide as the field: a big **central billboard** with two
**lattice arms** that carry floodlight boxes on the left and right. It stands in the control zone. Three phases of
its own after the owner's draft of 2026-12-12 (`design/sketches/sketches-night-boss.html`): each phase has its own
attacker.

### Three zones

| Zone | HP | Attacks |
| ---- | -- | ------- |
| **Linker Scheinwerferarm** (left floodlight arm) | 40 (20 lit, 20 broken) | lit: its searchlight sweeps; while the cloud is *seen*, aimed bursts of 3. Broken: a fan of sparks |
| **Rechter Scheinwerferarm** (right floodlight arm) | 40 (20 lit, 20 broken) | the same, mirrored; both lit arms together form crossing beams |
| **Reklametafel** (billboard) | 40 | **shows the next attack as a picture** – arrows, a ring, a curtain – before it comes (a telegraph you can read like a picture); the attacks are fans, rings and curtains with gaps. Fires in every phase; between attacks it shows its ad (*MEHR LICHT! / MORE LIGHT!*) |

- **The billboard is the last zone** (the same rule as dragon and excavator): its glass is protected
  until both arms have fallen.
- **An arm breaks at half its hit points:** the lamps shatter, the beam goes out, the arm kinks and the box hangs
  from its cable, a little lower. It stays a target. Every 1.6 s the torn cable sprays a **fan of 6 sparks**
  upward (the cable end flashes white 0.4 s before); the sparks slow down, fall back and burn out after 3.6 s
  (2.5 s and slower before 2026-12-14), so they reach up to about 320 units, well above the middle of the field. Sparks are small, yellow-white with a short trail – unlike the orange
  embers. They do not aim: without its beam the arm does not see the cloud.
- Each arm switches on its own: a broken arm already sprays sparks while the other still shines.
- **Stars:** 3 above an arm when it breaks, 3 more when it falls, 6 above the billboard.

| Phase | Trigger | Behaviour |
| ----- | ------- | --------- |
| 1 | start | the lit arms sweep their beams and fire when they see the cloud; the billboard plays its ad and fires a simple fan every 4 s |
| 2 | both arms broken (2/3 of the health bar) | the broken arms spray sparks; the ad loses letters and flickers; the billboard's previews get faster: fan, ring, curtain every 3 s |
| 3 | both arms fallen (1/3) | the arms break off, their boxes drop onto the hill; the glass cracks and the billboard attacks every 1.4 s (*Schwer* 1.1 s; 1.8 s and alone until 0.14.0), and the torn cables take turns shooting 3 sparks at the cloud, every 2.6 s (*Schwer* 1.5 s), after a flash (owner, 2026-12-28: too harmless; hits per minute standing still 13 → 27, *Schwer* 14 → 34; a bot that looks ahead takes 1 to 2); between attacks static, through which the stars already shine |
| End | billboard dark | every light goes out, the Milky Way stands over the hill, and a green **aurora** unfolds – the **Polarlichtwolke** is unlocked |

## 8. Polarlichtwolke – the unlocked avatar

A thin, high cloud with **light curtains** hanging from it in green and violet, waving slowly.
No face.

| | **Polarlichtwolke** |
| - | ------------------- |
| Base weapon | ***Lichtvorhang* / Light Curtain**: a waving curtain of light hangs below the cloud, about **1.5 cloud widths wide** (1.8 since 2026-12-11) and **40 % of the field long** (44 % since 2026-12-11); every enemy inside takes 1 damage every 0.25 s. It moves with the cloud and trails behind a little when the cloud moves fast. Since 2026-12-28 it shines brighter on a target the longer it stays inside: up to **+30 % after 2 s**, fading as slowly outside (below) |
| Special | ***Sonnensturm* / Solar Storm**: 4 s; the curtain reaches the bottom of the field and widens to 2.5 cloud widths; enemies in it are *dazzled*: their aim is thrown off (as *Verweht*, without the push) |
| Cannot take as extra | – (first #3 *Sonne im Rücken*, a second beam of light; offered now, it completes *Sonnenwind*) |
| Role | **close-range area denial**: constant damage to everything near the cloud, no reach – the opposite of the rainbow cloud's long single beam |

**Brighter on what stays inside** (owner, 2026-12-28; `SHINE_BONUS`, `SHINE_TIME`). The cloud was good in waves but slow against bosses: the curtain is short, so it has
to fly low. Bots, waves of seven campaigns without cards (damage a second) and bosses of five campaigns with a few cards and the special:

| Variant | waves | boss |
| --- | --- | --- |
| before | 105 | 141 s |
| 10 % more damage | 109 | 128 s |
| curtain 52 % of the field long (44 %) | 111 | 137 s |
| glows on for 0.5 s (a weak *Lichtschleier*) | 116 | 141 s |
| **up to +30 % after 2 s on the same target (built)** | **109** | **116 s** |
| rain cloud / hail cloud | 84 / 101 | 74 / 119 s |

The boss counts as one target, so changing parts costs nothing. A halo and upright rays in the curtain's colours grow on the target, steady, without flicker;
they lie over the curtain, so its light does not cover them. The index of plan 02 §8 goes to 1.17.

### Polarlichtwolke – avatar cards (numbering continues plan 07 §8)

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 47 | Korona / Corona | C | the curtain is 20 % wider and hurts 20 % more. L2: +40 % / +40 % | 2 |
| 48 | Sternenstaub / Stardust | R | an enemy defeated inside the curtain adds 2 % special charge | 1 |
| 49 | Magnetsturm / Magnetic Storm | R | the curtain is 30 % longer, and enemies inside move 15 % slower | 1 |

## 9. Unlock and progression

- Beating the Light Eater unlocks the **Polarlichtwolke** (stored in `localStorage`).
- New in code: the star layer and constellations (stars tied to enemies), the searchlight system
  (cone hit-test for the cloud, a spotting meter that tints the cloud red, *seen / unseen* aim per shooter,
  last seen position), a boss screen
  that renders previews of its own patterns, the curtain weapon (an area that follows the cloud with
  a little lag), and an avatar ban list (rainbow cloud) as data (as for forest and ocean).

## 10. Open items

1. Spotting times (0.8 s to be seen, 0.5 s grace after leaving the beam) – settled in playtests.
2. Constellations: 15 % special charge and bonus points per finished constellation – settled in
   playtests.
3. Polarlichtwolke numbers (curtain 1.5 × 40 %, 1 damage per 0.25 s) – settled in playtests.

Decided (owner, 2026-12-04):

- ~~Rainbow cloud at night?~~ – **locked**, and #3 *Sonne im Rücken* is not offered (§4). *Both lifted on 2026-12-20.*
- ~~Thundercell at night?~~ – **allowed** (§4).
- ~~Marker for *seen*?~~ – the **whole cloud** (hatching and rim) turns increasingly **light red**
  until it is spotted, then blinks (§3).

## 11. Implementation notes

- **Campaign:** `CampaignId` gains `'night'`; the rainbow cloud cannot play (`playableAvatar` falls back to the rain cloud, the avatar
  list shows *Kein Regenbogen ohne Sonne*), card #3 *Sonne im Rücken* is excluded (and *auroraCloud* could not take it either; both lifted since, see §4 and §8), the
  thundercell may play. The Light Eater unlocks `auroraCloud` (playable in every campaign that allows it).
- **Searchlights** (`beams`, `inBeam`, `stepSpot` in `sim.ts`): a cone hit-test against the cloud's hitbox; the spotting meter `w.spot`
  fills over 0.8 s, *seen* holds for 0.5 s after leaving; `aimPoint` gives seen → cloud, else last seen place, else straight up.
  The cloud is tinted `#ff6a6a` by the meter and blinks about 3 Hz when seen (steady with `prefers-reduced-motion`).
- **Constellations** (`night.ts`): five stars per section at fixed places; marked lamps (`Spawn.star`, 5 per section) light one, the
  mirror ball three; a finished constellation gives +15 % special charge and 500 points.
  The five are real constellations (sections 1–5: Kleiner Wagen, Kassiopeia, Schwan, Orion, Leier) at their projected star
  positions; `CONSTELLATION_ART` adds the fainter stars, the lines, star sizes, a pencil-hatched figure sprite (`con*` in
  `scripts/sprites`) and the name, which shows with the gold lines once the constellation is finished. Moths orbit every second ad drone / sky
  lantern (searchlight from section 3), are never hit, and fly off free (points, 3 % charge) when their lamp goes out.
- **Light Eater** (`lighteater.ts`): zones of 4000 HP each (×10 scale); an arm breaks at 2000 (`BREAK_HP`: beam off, the box
  hangs `HANG` lower, sparks from `cableEnd` every `SPARK_GAP`), `lightPhase` is 1 once both arms are broken and 2 once both
  have fallen; the billboard's glass is locked until then. Sparks are enemy shots with `shape: 'spark'`, a gravity (`grav`) and
  a `life`. The previews (fan / ring / curtain) are drawn on the billboard 1 s (0.8 s, 0.7 s in later phases) before the
  attack; the ad text is `lightEaterAd` in the locale files.
- **Aurora cloud:** the curtain follows the cloud with a lag (`stepCurtain`), damages every 0.25 s; Sonnensturm widens it to 2.5 cloud
  widths and extends it to the bottom; cards #47 Korona, #48 Sternenstaub, #49 Magnetsturm.
- **Deviations:** HP and damage use the ×10 scale; the flash camera's glow and the sky/aurora are visual only; floodlight masts in
  section 3 are part of the hill sprite rather than separate scenery.
- **Fewer shots in the waves** (owner, 2026-12-26, 0.12.3): `SECTION_TUNING` fire from wave 3 on 1.8 / 1.25 / 1.15 → 2.1 / 1.45 / 1.3.
  Bots with the rain cloud and a few cards, enemy shots per wave (mean of the other worlds): *Normal* wave 3 132 → 123 (100),
  wave 4 197 → 176 (166), wave 5 278 → 255 (249); *Schwer* 218 → 207 (175), 371 → 331 (352), 652 → 601 (563). Searchlights
  and enemies stay. Swapping ad drones on *Schwer*, as in the forest, would have gone well below the others.
