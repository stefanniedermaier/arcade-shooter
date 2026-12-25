# Plan 05 – Mountain campaign: snow and ice (draft 1)

Status: **implemented** (see [§11](#11-implementation-notes)); the open items of §10 were settled as recommended. Based on the owner's brief of 2026-12-04:

- campaign 5 gets a **snow and ice** theme (it is the *Mountains* slot of
  [plan 01 §2](01-concept.md#2-setting-and-campaigns));
- beating it **unlocks the hail cloud** (*Hagelwolke*).

This settles open item 2 of [plan 01 §9](01-concept.md#9-open-items) and of
[plan 04 §9](04-forest-campaign.md#9-decisions-and-open-items): the hail cloud is no longer the
Harbour's unlock. Everything marked *proposal* needs a decision ([§10](#10-open-items)). Numbers
are starting values for playtests, in the units of [plan 03](03-city-campaign.md) (HP in hits of
the base weapon). Design sketches: [`design/sketches/sketches-ice.html`](../design/sketches/sketches-ice.html).

## 1. Idea

High in the mountains a glacier is melting. Soot from snow cannons, snowmobiles and the
après-ski huts settles on the snow, turns it grey and lets the sun eat into it; warm exhaust
pushes a dirty föhn haze up the valley. On the summit sits the **Smoke Dragon** (*Rauchdrache*,
already named in plan 01), a beast of warm soot smoke whose breath thaws the ice.

The cloud brings back the cold. The further a section goes, the whiter the snow, the clearer
the frost sky. When the dragon falls, the cold returns all at once: the rain freezes in the air
and falls as **hail** – that frozen rain cloud becomes the new avatar, the **Hagelwolke**.

The story explains the unlock in one picture: rain + frost = hail (as the forest's rain + sun =
rainbow).

## 2. Look: cold paper, dirty snow turning white

The pencil technique of [plan 01 §3](01-concept.md#3-art-style) stays. The forest showed that
the technique works on light paper; the mountains use that rule set with a cold palette:

| Element | City | Forest | Mountains |
| ------- | ---- | ------ | --------- |
| Paper | dark charcoal | warm cream | **cool pale grey-blue** ("cold-pressed" paper) |
| Outlines | lighter tone | darker tone | **darker** tone of the object's colour (light paper) |
| Sky at the start | dusk indigo over smog | ochre heat haze | **föhn haze**: dirty yellow-grey over grey, soot-speckled snow |
| Sky as progress | indigo replaces smog | haze clears to sky blue | the haze clears to a **crisp frost blue**; the snow on the slopes turns from grey to white, fresh snow starts to fall in the background, the glacier shows turquoise again |
| Palette | indigo, smog brown, ember | leaf green, sky blue, blossom | snow white, ice turquoise, glacier blue, slate grey, pine green; **soot black-brown** as the dirt; ember orange **only** on evil things |
| Mood | dark, serious | brighter, threatened | **clear and cold, quiet**; the threat is dark soot on white snow – high contrast, easy to read |

Readability rules:

- **Eyes mean danger** (as everywhere): every enemy has the ember eye slits.
- **White vs. black snow:** snowflakes of the player (*Schneegestöber*) are white with a dark
  blue core line; the swarm enemy *Schwarzschnee* is soot-black. Light = friend, dark = foe.
- **Cold palette vs. player shots:** the player's shots are cold blue, the background is cold
  too. So the background hatching stays **desaturated and pale** (greys, very light blue), never
  the saturated blue of drops and hail halos. Every player projectile gets the forest's thin
  **dark outline** (deep blue).
- Enemy shots are **glowing embers** (*Glut*), the City shape – they pop on the cold background.
- Snow on white paper needs its dark outline; white objects (snowballs, glacier) get a
  slate-blue shadow hatching, never pure white areas.
- The control zone is a dark slate-blue translucent band; UI stays clean.

## 3. Campaign mechanic: ice shells (*Eispanzer*)

From section 3 on, some enemies come **frozen in an ice block**. The ice shell is a second
health bar in front of the enemy:

- Shell HP **4**. Drops, flakes and the rainbow beam do **half damage** to ice (decided);
  **piercing** projectiles (hailstones, *Durchnässt* drops) and lightning do full damage.
- The frozen enemy **does not shoot**, it only drifts up slowly. When the shell breaks, the
  enemy is free and stays *Unterkühlt* for 2 s (slower, its shots too).
- Visual: a translucent turquoise block with crossed white highlight strokes, the enemy dimly
  visible inside, its eyes glowing through.
- Why: it gives the campaign its own feel without a new control, it teaches "pierce matters",
  and it makes the hail cloud the natural pick when a player replays the campaign after the
  unlock (all campaigns stay open from the start, plan 04 §8).

## 4. Avatars and cards in this campaign

- **All unlocked avatars may play**, after the unlock the hail cloud itself (since 2026-12-09 every
  cloud may play every campaign).
- **Default card weights** (decided): no "frost weather", the cold cards are offered as often as
  everywhere else, and no card is removed.
- *Eisregen* (wet + chilled → frozen 1 s, `sim.ts`): an ice shell of 2 HP instead of the freeze was
  considered and **advised against** – it would make the campaign harder, not easier: drops do half
  damage to ice, so every frozen enemy would need about 4 extra drop hits (an enemy of 2 HP then
  takes 6), more enemies would stay on screen, and a synergy the player picked would work against
  them. Only the hail cloud and lightning would profit. *Proposal:* keep the 1 s freeze and only
  draw it as a thin ice crust (no HP).

## 5. Enemy roster

Every enemy has ember eye slits and carries the **soot / warmth / après-ski litter** theme.

| Enemy (DE / EN) | From | HP | Movement | Attack | Notes |
| --------------- | ---- | -- | -------- | ------ | ----- |
| Schwarzschnee / Black Snow | S1 | 1 | fast V and wave formations, sways like falling snow, but upwards | none (contact only) | the swarm (soot flake's role); a six-armed soot crystal, black-brown, tiny eyes |
| Rußschneeball / Soot Snowball | S1 | 3 | rolls upwards slowly, turning | none (contact only) | the wall (smog puff's role). Big variant from S4: HP 6, splits into 2 small ones |
| Einwegbecher / Disposable Cup | S1 | 2 | rises, hovers, steams | aimed fan of 3 embers every 1.6 s | the first shooter (exhaust drone's role); a litter cup of mulled wine, the steam forms the eye slits |
| Gondel / Gondola | S2 | 6 | runs **sideways** along a cable that is drawn across the field 1 s before it appears | a single aimed ember every 1.2 s while it runs | new movement: horizontal; the cable line is its telegraph and never hurts. 2 variants: open chair lift (fast), closed cabin (slow, HP 9) |
| Schneekanone / Snow Cannon | S3 | 12 | ground object in the control zone, turns its barrel | sprays a slow **sweeping arc** of 6 embers every 3.5 s | stationary (smokestack's role); destroyed, it leaves a patch of clean snow |
| Rußyeti / Soot Yeti (elite) | S2 | 30 | rises slowly with a heavy sway, pauses to throw | ring of 8 slow embers every 3 s; every second pause it throws a soot snowball upward | a figure of dirty snow, not an animal; when it falls it crumbles into **white** snow; card offer afterwards ([plan 02 §1](02-upgrade-cards.md#1-rules)) |

Ice shells (§3) appear on Black Snow (rarely, HP 1 + shell), Disposable Cup and Soot Snowball
from S3, and on everything mixed in S5. Rules from [plan 03 §3](03-city-campaign.md#3-enemy-roster)
carry over: airborne enemies never spawn inside the control zone, no aimed shot from closer than a
fixed distance, enemy shot budget about 60 / 120 / 200.

## 6. Run structure

One run = **5 sections + boss**, 45–60 s per section, one hit ends the run.

| Section | Length | Theme | New in this section | Pick after |
| ------- | ------ | ----- | ------------------- | ---------- |
| 1 | ~45 s | Valley station at dawn | black snow, soot snowball, disposable cup | cards |
| 2 | ~50 s | Ski slope | gondola (cable lines); soot yeti (elite, once) | cards, plus one after the elite |
| 3 | ~55 s | Snow-cannon slope | snow cannon; **ice shells** | cards |
| 4 | ~60 s | Glacier tongue | big snowballs that split; everything mixed, yeti twice | cards, plus one per elite |
| 5 | ~60 s | Summit ridge | denser mixes, crossing gondola cables, many shells; no new enemy | cards, at least one epic |
| Boss | 90–120 s | Smoke Dragon | – | unlock |

Difficulty rises by density, speed and mixing (plan 03 §5). The background scrolls up the
mountain: valley houses and pines in S1, bare rock and the glacier from S4, the summit and the
dragon's smoke in S5.

## 7. Boss – Der Rauchdrache / The Smoke Dragon

A classic dragon in silhouette – horned head with an open maw, two spread wings, a long tail
with a spade tip – sitting on the summit ridge at the bottom of the field, half in the control
zone (like the Factory Stack and the Clear-Cutter). Its **body is made of soot smoke**: hatched
grey-brown with a billowing outline, faint ember veins glowing through, and **ember hearths**
(*Glutherde*) burning inside. Revised after the owner's feedback of 2026-12-04 (first draft: a
coiling smoke serpent with three cores).

### Three zones and their projectiles

Each zone has its **own projectile shape**, so the player reads from the shape which zone is
attacking. All of them keep the orange enemy halo ([plan 01 §3](01-concept.md#3-art-style)):
orange still means danger.

| Zone | Hearth (target) | HP | Projectile | Attacks |
| ---- | --------------- | -- | ---------- | ------- |
| **Kopf / Maul** (head / maw) | in the throat, behind a smoke veil | 40 | **Rauchballen** / smoke ball: a dark, puffy soot ball with a glowing core; large and slow (≈ 0.6× ember speed) | fan of 5 smoke balls; from phase 2 the *Föhnvorhang*: a slow rising curtain of smoke balls with two gaps that move sideways |
| **Flügel** (wings) | one at each wing root; one zone (decided), 20 + 20 | 40 | **Windböe** / gust: a sickle of hot air, pale orange with swirl lines; fast (≈ 1.3×), flies in a sideways wave | per wing beat one gust from each wing tip, plus a V of *Schwarzschnee* shaken off the wings. Gusts are normal hits; since 2026-12-12 the **beat itself** pushes the cloud sideways (phase 1, see below) |
| **Schwanz** (tail) | at the spade tip | 40 | **Stachel** / spike: a thin soot-black thorn with a glowing tip, always pointing where it flies; the fastest (≈ 1.5×) but narrow | aimed bursts of 3 spikes from the spade; the spade slams the ridge and 2–3 soot snowballs roll up |

- The hearths are drawn as **ember nests** (changed 2026-12-06 from flat orange discs): a ragged patch of soot with about ten
  irregular coals that glow and flicker each on their own (deep red to orange to pale yellow), a soft warm haze and a few sparks
  drifting up. A nest about to attack glows hotter and wider; a nest that is out lies as grey ash with a faint red flicker.
- The smoke itself is **no target**; shots pass through it, only the hearths take damage. The
  dragon's outline is solid for the player's cloud (touching it ends the run), but it stays in
  the lower part of the field.
- **Telegraph:** the zone that attacks next lights up 0.8 s before (its hearth flares, the smoke
  around it glows orange) – and moves (see *Animation*).

### Three phases of their own (owner's draft, 2026-12-12)

Revised with `design/sketches/sketches-mountains-boss.html`: the zones fall in a **fixed order** – wings, tail, throat – and
each phase has its own mechanic and an interaction with the rain. The projectiles stay as above.

| Phase | Trigger | Target | Behaviour |
| ----- | ------- | ------ | --------- |
| 1 – wing beat | start | both wing hearths | maw (fan of 5) and wings in turn. **Smoke coat:** between beats a coat of smoke lies over the wing hearths, drops do half damage there; the beat blows it off for 2 s (full damage, the hearths glow). **Gust:** each beat pushes the cloud and its drops sideways for 1 s (60 units/s, alternating left and right), announced 0.8 s ahead by white wind lines. Tail and throat lie in smoke. |
| 2 – tail slam | both wings out | the tail hearth | the dragon crouches on the ridge (no more hop); maw (*Föhnvorhang*) and tail as a pair. **Tail sweep:** every third slam a fan of 9 spikes sweeps over 100° from left to right in 1.2 s, announced by a dashed arc. **Snowballs:** the two soot snowballs of each slam take 6 drops; washed white, a snowball rolls back down into the tail: −8 % and 1.5 s without slamming. |
| 3 – the throat | tail out | the throat hearth | the veil tears; maw alone, fan and curtain in turn, the dead hearths spit sparks, soot flakes drift off the torn wings every 3 s. **Breathing in:** every 7 s the dragon raises its head and breathes in for 1.5 s: the throat glows white and takes **double damage**, smoke balls and soot flakes are drawn into the maw; every flake it swallows heals it by 3 %. **Breath:** then a fan of smoke over 120° with a gap where the cloud was when it breathed in. |
| End | throat hearth out | – | the smoke tears apart, the soot falls as grey snow that turns white, the glacier shines turquoise, the cold returns: the rain freezes and falls as hail – the **hail cloud** is unlocked |

- A zone whose hearth goes out stops attacking; its smoke frays: the wings hang down as thin
  wisps, the tail only smoulders.

Combined attacks are authored as fixed pairs (maw + wings, maw + tail) so that the safe lanes
of both parts overlap; every pattern can be passed without special cards. The curtain's gaps are
at least 2.5 cloud widths wide and never move faster than the cloud can follow without cards.

### Animation

The movement is the telegraph, so it is part of the design, not decoration:

- **Head:** before the maw fires, the dragon **raises** its head (≈ 15° up, 0.4 s), holds it,
  then **swings** it forward as it breathes; between attacks it slowly turns from side to side.
  The fan of smoke balls follows the swing.
- **Wing beat (hop):** the wings lift (≈ −12°), the dragon **crouches** (the crouch is the hop's
  only warning, decided), then the downstroke
  (≈ +30°) lifts the whole dragon **off the ridge** (≈ a quarter of its height) and it lands
  again; the gusts leave the wing tips at the top of the downstroke. The body's outline moves
  with it, so the hop briefly narrows the space above the dragon.
- **Tail:** sways slowly all the time; before a spike burst it pulls back and the spade glows.
- In the game the parts are separate sprites (head, near wing, far wing, tail, body) rotated
  around their joints; the sketch page shows the same motion with CSS (it stops with *reduced
  motion*).

## 8. Hail cloud – the unlocked avatar

The hail cloud already has its frame in [plan 01 §5](01-concept.md#5-runs-and-progression) and
[plan 02 §2](02-upgrade-cards.md#2-avatars-and-projectile-types) (hailstones pierce, special
*Blizzard*, cannot take *Hagelschauer*). Draft of the numbers:

| | Rain cloud (for comparison) | **Hail cloud** |
| - | -------------------------- | -------------- |
| Base weapon | 1 drop every 0.15 s, damage 1, speed 520 (`cards.ts`) | **1 hailstone every 0.45 s, damage 3, pierces 2 enemies**, speed ≈ 420, ±3° scatter. Since 2026-12-14 (owner: too weak) **2 hailstones** side by side a volley; like the rain cloud's two drops the second counts 25 % (`dropShare`), and the bots measure the cloud with one stone (`botReference`). Since 2026-12-23 (owner: a little stronger) every 0.41 s (+10 % rate), and the stones of a volley keep a fixed gap of 18 (one offset, lag and angle per volley; before, each stone scattered on its own and they crossed) |
| Drop front cards | *Breite Front*, *Sprühregen* | *Breite Front* adds +1 hailstone (as plan 02 #10 says); *Sprühregen* is **not** offered |
| Special | *Wolkenbruch* | ***Blizzard***: 4 s; all non-boss enemies and **all enemy shots** move 40 % slower, hail fire rate ×2, white snow drives across the field |
| Look | light blue-grey cloud | heavy, cold **white-grey cloud with a slate-blue underside**, hailstones hanging in its lower edge like a fringe; no face |

Damage per second equals the rain cloud's on a single target (both ≈ 6.7), but the hail cloud
is strong against **rows and ice shells** and weak against **swarms** (low rate). That
gives it its own role next to the rain cloud (wide), the thundercell (chains) and the rainbow
cloud (beam).

### Hail cloud – avatar cards (numbering continues plan 04 §7)

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 38 | Graupel / Graupel | C | every 2nd hailstone shatters on its first hit into 4 ice splinters (3.5 drops each) and flies on (until 2026-12-23: on its last hit, which almost never came). L2: every one | 2 |
| – | Eisregen / Ice Pellets | R, projectile | the hail cloud's own projectile card in place of *Hagelschauer* (more hail on a hail cloud made no sense, owner 2026-12-23): every 2 s a fan of 5 small pellets (0.8 drops each) that chill. L2: 7 pellets, L3: every 1.5 s | 3 |
| 39 | Eiskern / Ice Core | R | hailstones pierce +1 and gain +20 % damage for every enemy they have passed | 1 |
| 40 | Weißer Sturm / Whiteout | R | *Blizzard* freezes every non-boss enemy on screen for 1 s when it starts | 1 |

Existing synergy that now has its natural avatar: *Hagelgewitter* (hailstones + bolts,
[plan 02 §5](02-upgrade-cards.md#5-synergies)).

## 9. Unlock and progression

- Beating the Smoke Dragon unlocks the **Hagelwolke** (stored in `localStorage` like the
  thundercell and the rainbow cloud).
- Unlike the forest, the hail cloud can play its own campaign afterwards.
- Implementation as in plan 04 §8: a **theme** per campaign (paper, palette, outline rule,
  background layers, roster, timeline). New in code for this campaign: the ice shell as a
  second HP pool on an enemy, the sideways-moving gondola with its cable telegraph, the split of
  the big snowball, the three-zone dragon (hearths as targets inside a smoke body, head last, zone telegraphs, paired attacks, three projectile shapes, jointed sprites for the head, wings and tail), and the hail cloud
  (pierce exists already for *Hagelschauer* in `sim.ts`).

## 10. Decisions and open items

Decided on 2026-12-04:

- The Smoke Dragon's **head is always the last zone**; whether the wings or the tail fall first is
  the player's choice.
- Each zone has its **own projectile**: smoke balls from the maw, gusts from the wings, spikes
  from the tail.
- The **wings are one zone** (two hearths, 20 + 20 hits).
- The **crouch is the only warning** for the hop on the wing beat; no extra marker on the field.

- **The Ocean gets an unlock** (which avatar: see plan 01 §9). The Harbour was dropped later (2026-12-04, plan 01 §9).
- Ice shell: drops, flakes and the beam do **half damage** to ice.
- **Default card weights**: no extra weight for the cold cards.
- The elite stays the **Soot Yeti**.

Open:

1. *Eisregen*: keep the 1 s freeze, drawn as an ice crust (recommended, §4) – or an ice shell?
2. Hail cloud numbers (rate 0.45 s, damage 3, pierce 2) – settled in playtests.

## 11. Implementation notes

Implemented in the game (campaign `mountains`, chosen on the start screen next to the City and the Forest; the choice is remembered):

- **Theme:** cool pale paper, dark outlines, the föhn haze (`bgFoehn`) clears to frost blue (`bgFrost`) with the run, the snow on the
  slopes turns from grey to white (`bgRidge` → `bgRidgeClean`, faded over each other), snowfall in the background grows with the
  run, the control zone is a dark slate-blue band, the rain cloud and the hail use the dark-outline sprites (`cloudI`, `dropF`,
  `hailI`), enemy shots are the City's glowing embers. Sprites are generated like the others (`scripts/sprites/`, seeds 61 to 85;
  the existing SVG files are unchanged). After the dragon falls the ridge is white, the glacier turquoise and hail falls.
- **Ice shells** (`ice` on an enemy): 40 hit points on the ×10 scale (= 4 hits). Damage rolls as for every fraction of a hit: a
  drop does half damage (a 50 % chance of a whole hit), flakes, the rainbow beam, the whirlwind, trails and blasts too; shots that
  pierce (hail, *Durchnässt* drops, also on their later hits) and lightning (bolts, sparks) do full damage. The block is 1.4× the
  enemy's radius (it is also the hitbox); frozen enemies drift up at 12 units/s and neither shoot, hover nor spawn. When the shell
  breaks the enemy is *Unterkühlt* for 2 s and ice splinters fly. Ice shells come from section 3 (every 3rd cup, snowball and a few
  black snow), in sections 4 and 5 more (up to every 2nd in section 5). *Eisregen* keeps its 1 s freeze (open item 1: no HP; the
  thin ice crust is not drawn).
- **Enemies** (`enemies.ts`, ×10 scale): black snow 10 HP, soot snowball 30, big snowball 60 (splits into two small ones), cup 20
  (fan of 3 every 1.6 s), gondola 60 (fast, one aimed ember every 1.2 s) and cabin 90 (slow), snow cannon 120 (ground, six embers
  over 1 s turning by 0.2 rad each, every 3.5 s, 16 s lifetime), soot yeti 300 (ring of 8 every 3 s, throws a snowball upward with
  every second volley, elite). Gondolas get a cable line one second before they come (`world.cables`, drawn dashed with an arrow at
  the edge they come from (owner, 2026-12-25; like the crop duster of plan 11), then faintly while they run); they run along it at a fixed height (190 to 330, never in the control zone) and only shoot while on screen. The
  snow cannon leaves no patch of clean snow and the yeti does not crumble into white snow (visual extras left out).
- **Sections** as in §6 (45 / 50 / 55 / 60 / 60 s): section 2 one yeti, gondolas every 7 s and a cabin; section 3 four snow cannons and
  the first shells; section 4 big snowballs, two yetis, cabins; section 5 two crossing cables every 8 s, many shells, one yeti.
  The cables run around the middle of the field, 290 to 400 (about 50 % height; changed 2026-12-06 from 190 to 330); the two
  crossing cables of section 5 stay at least 30 apart.
- **Boss – Smoke Dragon** (`dragon.ts`): four hearths (head, near wing, far wing, tail) with **4000 / 2000 + 2000 / 4000 hit
  points** (the plan's 40 hits were a placeholder as with the Clear-Cutter), one health bar made of their sum with marks at 8000
  and 4000. The smoke is no target. Fixed order (`dragonPhase`): wings, tail, throat; only the phase's hearths are zones, the
  throat sits behind a smoke veil (`bossLid`) until then. Phase 1: maw and wings in turn (every 1.7 s plus the 0.8 s telegraph);
  `dragonDamage` halves damage on the wings while `coated` and doubles it on the throat while breathing in; the gust moves the
  player and the drops in the boss step. Phase 2: maw (*Föhnvorhang*, two 76-unit gaps) and tail as a pair every 3 s; every third
  tail attack adds the sweep (`sweepAnnounced` for the arc); the tail's snowballs have 60 hit points and are tracked: killed by the
  player, they roll back at 150 units/s. Phase 3: maw alone every 1.6 s, fan of 3 and curtain in turn, sparks from the dead
  hearths, black snow every 3 s; the breath every 7 s pauses the other attacks, pulls enemy shots and black snow to the maw at 50
  units/s and ends in a fan of 9 smoke balls with a 34° gap. Shapes: smoke ball (speed 60, radius 8), gust (130, in a sideways
  wave), spike (150, narrow). When the head falls the field is cleared and the dragon collapses (2 s). The fresh white flakes in
  the safe lanes of phase 3 are not implemented.
- **Hail cloud** (unlocked by the boss, stored like the others; may play every campaign since 2026-12-09): one
  hailstone every 0.45 s (`HAIL_INTERVAL_FACTOR` 3 × the drop rhythm, so Heavy Rain speeds it up), damage 3 drops, pierces 2
  (+ *Durchnässt*), speed 420, ±3° scatter. *Breite Front* adds a hailstone, *Sprühregen* and *Hagelschauer* are not offered.
  The special *Blizzard* lasts 4 s: all non-boss enemies and every enemy shot (the dragon's too) are 40 % slower, fire rate ×2 (rain
  cloud: ×2.5 and two extra drops), white snow drives across the field. Cards #38 *Graupel* (C, 2 levels), #39 *Eiskern* (R) and
  #40 *Weißer Sturm* (R, freezes every enemy on screen for 1 s when Blizzard starts, the boss is no enemy) are offered to the hail
  cloud only. *Hagelgewitter* (hail + bolts) now also works with the hail cloud's own hail.
- **Avatars:** every avatar may play the mountains and no card is removed. The start screen shows the hail cloud as the fourth cloud.
- Test aids as for the forest: `?section=6` starts at the boss, `?bossHp=0.3`.
