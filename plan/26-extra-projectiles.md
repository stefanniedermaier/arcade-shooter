# 26 – Every attack as an extra, synergies between extras, and the Flock Cloud

Status: **implemented** for 0.16.0 (approved by the owner, 2026-12-30; finished 2027-01-02). §5 ends with the values as built.
Sketch: [sketches-flock-cloud.html](../design/sketches/sketches-flock-cloud.html). Open decisions are in §6.

The owner's three wishes, in the order they build on each other:

1. every base attack can also be taken as an extra projectile (§2),
2. more synergies, also between two extra projectiles (§3),
3. a further cloud without a base attack that deals damage with extra projectiles only (§4).

## 1. Where the game stands (0.15.0)

- 9 projectile cards, of which a cloud can take 8 or fewer; at most 2 types per run, 3 with *Großwetterlage*.
- 50 synergies, all "base weapon + one card". None joins two cards. That rule (plan 02 §5, plan 25) is **lifted for two extra projectiles only**.
- 13 base attacks (the Mammatuswolke's pouches included). Seven have an extra of their kind, six have none:

| Cloud | Extra of its kind | | Cloud | Extra of its kind |
| --- | --- | --- | --- | --- |
| Regenwolke | *Nieselschleier* | | Wirbelwolke | **missing** |
| Gewitterzelle | *Wetterleuchten* | | Böenwolke | **missing** |
| Regenbogenwolke | *Sonne im Rücken* | | Polarlichtwolke | **missing** |
| Hagelwolke | *Hagelschauer* | | Blutschneewolke | **missing** |
| Tornadowolke | *Windhose* | | Rostwolke | **missing** |
| Virgawolke | *Trockenschauer* | | Mammatuswolke | **missing** |
| Säurewolke | *Säureschauer* | | | |

*Schneegestöber* and *Eisregen* (hail cloud only) belong to no base attack and stay.

## 2. Six new extras

All rare, three levels, one projectile slot. As with the last two (plan 02 §5a), a cloud is not offered the extra of its own attack. Damage in base drops; every number is a **starting value**,
to be tuned to the gain of the present extras (level 1 about +25 to 50 % for the rain cloud).

| Card (working id) | Effect | Levels |
| --- | --- | --- |
| *Wirbelring* / Swirl Ring `swirlRing` | a small ring sinks slowly, pulls small enemies in and hurts 2 different ones at most | every 2.6 s · 2.1 s · 3 enemies |
| *Windstoß* / Blast of Wind `windGust` | three short gusts in a fan (1 drop each), push small enemies back; bosses only take the damage | every 2 s · longer reach · 5 gusts |
| *Lichtvorhang* / Light Curtain `lightCurtain` | a narrow curtain, 60 wide, hangs below the cloud and glows for 2 s in every 4 s; hurts all in it | 60 wide · 90 wide · glows 3 s |
| *Blutflocken* / Blood Flakes `bloodFlakes` | two fast, straight, aimed red flakes that lay one stack of *Schliff* each | every 1.4 s · 3 flakes · 2 stacks |
| *Rostschauer* / Rust Shower `rustShower` | a wide drop slows the first small enemy shots it meets to 65 % and hurts the first enemy | every 1.5 s, 1 shot · every 1.2 s · 2 shots |
| *Beutelguss* / Pouch Pour `pouchPour` | one small pouch fills in 5 s and bursts on its own once an enemy is below: a column 50 wide for 0.7 s | 5 s · 4 s · 70 wide |

**Built 2026-12-30** (`extras.ts`, `extrasView.ts`). *Lichtvorhang* was called *Lichtschleier* here first; the aurora cloud has a card of that name. Balance index against the plain
rain cloud (single target and wave, bots) at level 1 and level 3; the present eight for comparison:

| New | 1 | 3 | Present | 1 | 3 |
| --- | --- | --- | --- | --- | --- |
| *Beutelguss* (9 drops/s, was 11) | 1.37 | – | *Sonne im Rücken* | 1.62 | 1.74 |
| *Lichtvorhang* | 1.34 | 1.55 | *Hagelschauer* | 1.52 | 1.80 |
| *Blutflocken* | 1.18 | 1.26 | *Trockenschauer* | 1.36 | 1.49 |
| *Rostschauer* (2 drops, was 1.8) | 1.16 | – | *Säureschauer* | 1.34 | 1.45 |
| *Wirbelring* | 1.15 | 1.22 | *Nieselschleier*, *Wetterleuchten* | 1.19, 1.18 | 1.29, 1.28 |
| *Windstoß* (2 drops, was 1.6) | 1.14 at 1.6 | – | *Schneegestöber*, *Windhose* | 1.06, 1.02 | 1.13, 1.05 |

*Wirbelring*, *Windstoß* and *Rostschauer* stay below the +25 % aimed for on purpose: they also hold, push or slow, which the index does not see. On the other clouds an extra adds 4 to 42 %, least
on the tornado, Virga and mammatus clouds, whose own attacks are areas.

- ***Blutflocken* reverses a decision:** it was rejected on 2026-12-27 because it looked like *Schneegestöber*. The wish for *every* attack outranks that; the new version is aimed, fast
  and straight, has five red arms and lays *Schliff*, while the snow drifts in a wide cone and makes wet.
- **Areas stay limited** as since 0.14.1: ring, curtain and pour have a cap or a narrow width. *Rostschauer* never slows shots below 65 %, so they do not fill the field.
- **Look:** each uses the sprite of its cloud at about 60 % size, so an attack is known at a glance; 3:1 contrast on every background and unlike enemy shots.
  *Beutelguss* hangs one pouch below the cloud, which may not cover the Mammatuswolke's look.
- **Shop:** 14 types instead of 8 make a wished-for one rarer. §3 answers that with a partner bonus.

## 3. Synergies

### 3a. Between two extras: a ring of 14

91 pairs are possible with 14 types, far too many to learn. Instead the types form **one ring: each has exactly two partners**, so every extra is worth taking and the detail card can simply say
"goes with X and Y". They work on **every cloud**. *Eisregen* stands in for *Hagelschauer* on the hail cloud.

| # | Pair | Synergy (working name) | Effect |
| --- | --- | --- | --- |
| 1 | *Nieselschleier* + *Wetterleuchten* | Schauerblitz / Shower Bolt | the drizzle makes wet at every level; bolts jump once more between wet enemies |
| 2 | *Wetterleuchten* + *Rostschauer* | Funkenflug / Flying Sparks | a bolt also puts out one slowed enemy shot near its target |
| 3 | *Rostschauer* + *Säureschauer* | Korrosion / Corrosion | rust drops lay one stack of *Zersetzt* |
| 4 | *Säureschauer* + *Hagelschauer* | Splitterhagel / Splinter Hail | a stone breaks into 2 splinters on a corroded enemy |
| 5 | *Hagelschauer* + *Windstoß* | Hagelböe / Hail Gust | gusts speed up stones in their way: they pierce one enemy more |
| 6 | *Windstoß* + *Schneegestöber* | Schneetreiben / Driving Snow | gusts carry the flakes on; each can hit twice |
| 7 | *Schneegestöber* + *Lichtvorhang* | Polarschnee / Polar Snow | flakes that cross the curtain chill |
| 8 | *Lichtvorhang* + *Sonne im Rücken* | Nebensonne / Sun Dog | while the sun beam crosses the curtain, both deal 20 % more |
| 9 | *Sonne im Rücken* + *Beutelguss* | Regenbogenguss / Rainbow Pour | a pour in the beam sprays 4 coloured droplets sideways |
| 10 | *Beutelguss* + *Wirbelring* | Strudelguss / Whirl Pour | a pour pulls small enemies beside it into its column |
| 11 | *Wirbelring* + *Windhose* | Doppelwirbel / Twin Whirl | every ring swallows one small enemy shot |
| 12 | *Windhose* + *Trockenschauer* | Staubteufel / Dust Devil | the burst leaves a whirl for 1 s that blows small shots away |
| 13 | *Trockenschauer* + *Blutflocken* | Staubsturm / Dust Storm | the burst lays 2 stacks of *Schliff* |
| 14 | *Blutflocken* + *Nieselschleier* | Blutregen / Blood Rain | *Schliff* ticks 50 % faster on wet enemies |

**Built 2026-12-30** (`PAIR_DEFS`, partner bonus `PARTNER_WEIGHT` 3; index of the pair at level 1, both cards alone multiplied in brackets): *Nebensonne* 1.89 (2.17), *Splitterhagel* 1.92 (2.04),
*Regenbogenguss* 1.87 (2.22), *Hagelböe* 1.69 (1.73), *Korrosion* 1.57 (1.55), *Strudelguss* 1.56 (1.58), *Staubsturm* 1.56 (1.60), *Schauerblitz* 1.41 (1.42), *Polarschnee* 1.41 (1.42),
*Blutregen* 1.38 (1.42), *Staubteufel* 1.38 (1.39), *Funkenflug* 1.35 (1.37), *Schneetreiben* 1.22 (1.21), *Doppelwirbel* 1.18 (1.17). No pair runs away: areas overlap on the same enemies.

- Six of them control instead of hurting (2, 6, 7, 10, 11, 12), so a second synergy is not just more damage. None touches a boss's own shots.
- **How often without help** (random types): 2 types 15 %, 3 types 42 %, 4 types 71 %, 5 types 90 %. For the usual 2 slots 15 % is too rare. So once a run owns an extra,
  its **two partners are drawn with triple weight** within their rarity while a slot is free. Nothing else about the odds changes.
- A cloud that cannot take its own attack as an extra misses that type's two pairs (12 of 14 are left). Its own four synergies make up for it.

### 3b. With risk cards: the 13 of plan 25 §5

One more per cloud. They stay as designed there and come in the same release; what the owner's playtest of the risk cards shows goes into them first.

### 3c. Count

50 now, + 14 (ring) + 13 (risk) = **77**. *Synergetiker* keeps asking for the old ones, *Perfekter Sturm* asks for all; who has it keeps it. No existing id changes. *Dreiklang* (three at once) becomes
easier with the ring; it stays as it is.

## 4. The Schäfchenwolke / Flock Cloud (`flockCloud`)

**In one sentence:** *a shepherd without a weapon; its flock fights.* Fleecy clouds (altocumulus floccus) really do come in flocks of small tufts.

### Rules

- **No base attack.** Beside the cloud fly up to **4 little clouds** (5 with *Großwetterlage*). Each carries one extra projectile and fires it from where it flies.
- **The start:** before the first wave the player picks **2 of 4** offered extras, free of charge, in every mode. In the run modes the two take no card place and cannot be sold.
  *Windhose* is not on offer there, it hardly deals damage.
- **Every extra fires faster here**, each by its own factor, since they are unequally strong (§5).
- Only the cloud itself can be hit, not the flock. The little clouds follow a moment later; standing still they line up, about 36 units apart.
- **Special *Herdentrieb* / Stampede:** the flock spreads over the whole width for 4 s, every little cloud fires twice as fast, then it comes back. With one type it is weak, with four it covers the field.
  **Two guests** (owner, 2027-01-02): for these 4 s two extras the player does not own join at level 1, each a partner of one that is there, so at least two synergies of the ring are active. Never
  *Windhose*. They take no slot and count for no achievement.
- **Difference to the Mammatuswolke:** there one decides *when*, here *what*. The shop is the weapon, and no two runs look alike.

### Cards

| Own card | Effect |
| --- | --- |
| *Leittier* / Bellwether (rare) | the extra with the highest level fires 25 % faster |
| *Dichte Herde* / Tight Flock (common, 2 levels) | all extras 8 / 16 % faster |
| *Weite Weide* / Wide Pasture (common) | the little clouds fly 50 % further apart |
| *Wollknäuel* / Ball of Wool (rare) | each little cloud catches one small enemy shot every 12 s |

*Großwetterlage* is offered once all four places are taken. General weapon, element and special cards stay. Before building, each has to be checked for whether it reaches the extras at all; one
that does nothing here is left out or gets its own text (`cloudCards`).

### Synergies

It has no base weapon, so none of the "base weapon + card" kind. Its synergies **are the ring**: it reaches all 14, and with four types 71 % of random flocks have at least one, 0.9 on average.
The partner bonus raises that.

### Look

A round, fleecy white cloud with wool curls and a small bell; the little clouds are the same tuft in small. **The shot each one carries hangs below it**, small and pale while it reloads, large and
bright when loaded. Two versions of the sprites: light outline for dark paper, dark outline for light paper (forest, mountains, prairie). Reduced motion: they do not bob. As sketched.

To watch when building: *Rostschauer* is orange like many enemy shots, so its drop needs a clear shape or rim; the flock's shots together must not hide enemy shots.

### Unlock

Key achievement ***Dreiklang*** (three synergies at once in a run; it fits the cloud that lives on combining) or **40 achievements** (45 with its mastery).

## 5. Measured

Prototype outside the project: rain cloud without its drops, the present extras only, none of the new ones.

**One extra alone, share of the plain rain cloud** (`cloudDps`, half single target, half waves; level 1 → 3):

| Extra | Share | | Extra | Share |
| --- | --- | --- | --- | --- |
| *Hagelschauer* | 0.68 → 1.02 | | *Säureschauer* | 0.28 → 0.37 |
| *Trockenschauer* | 0.53 → 0.66 | | *Wetterleuchten* | 0.23 → 0.27 |
| *Sonne im Rücken* | 0.53 → 0.67 | | *Schneegestöber* | 0.19 → 0.27 |
| *Nieselschleier* | 0.34 → 0.44 | | *Windhose* | 0.15 → 0.19 |

The strongest is 4.5 times the weakest. Four types at level 3 reach 1.4 to 1.9.

**Dodging bots on *Schwer*** (city, forest, ocean; hits a minute, share of enemies shot down):

| | Wave 1 | Wave 2 | Wave 4 |
| --- | --- | --- | --- |
| rain cloud | 6.6 (96 %) | 11.6 (98 %) | 16.4 (97 %) |
| start with **one** type, all twice as fast | 26–27 (10–15 %) | 14–27 (45–96 %) | 14–26 (75–100 %) |
| start with **two**, all twice as fast | 10–23 (54–94 %) | 12–25 (79–97 %) | 14–27 (78–100 %) |
| start with **two**, a factor each, first set | 12–18 (79–94 %) | 15–21 (96–100 %) | 14–27 (98–100 %) |
| start with **two**, a factor each, 35 % higher | 4–16 (91–99 %) | 9–20 (99–100 %) | 12–25 (100 %) |

- **One type at the start fails:** nine in ten enemies get through wave 1. Hence two.
- **One common factor is not enough:** the choice at the start would decide the run.
- The last row is the starting point: *Wetterleuchten* ×4.9, *Schneegestöber* ×5.7, *Säureschauer* ×3.9, *Nieselschleier* ×3.2, *Trockenschauer* ×2.3, *Sonne im Rücken* ×2.2, *Windhose* ×2.2,
  *Hagelschauer* ×1.9. *Säureschauer* + *Sonne* and *Trockenschauer* + *Nieselschleier* are still hit too often and need more.
- The bots seldom keep up with the reach of short extras, and only two runs per campaign were played: the figures show a direction. Bosses, the run modes, *Extrem* and the special were not measured.

**Risks:** four types at once were kept from the game so far to keep the screen readable, and high rates mean many shots. Frame rate and readability have to be checked on a real, weaker phone.

### As built (2027-01-02)

Now with the little clouds in their real places, 36 units and more beside the cloud; the bot aims with the nearest one. Rate of each extra (`FLOCK_PACE`), and what it alone reaches at level 1 → 3,
as a share of the plain rain cloud (single target / waves):

| Extra | Rate | Level 1 | Level 3 | | Extra | Rate | Level 1 | Level 3 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| *Schneegestöber* | 4.8 | 0.16 / 0.83 | 0.36 / 1.33 | | *Nieselschleier* | 1.9 | 0.43 / 0.86 | 0.83 / 0.97 |
| *Wetterleuchten* | 3.2 | 0.40 / 0.74 | 0.53 / 1.10 | | *Trockenschauer* | 1.7 | 0.31 / 1.24 | 0.40 / 1.53 |
| *Blutflocken* | 3.1 | 0.59 / 0.72 | 0.76 / 0.99 | | *Beutelguss* | 1.6 | 0.28 / 1.28 | 0.28 / 1.57 |
| *Rostschauer* | 3.1 | 0.58 / 0.68 | 0.74 / 0.79 | | *Sonne im Rücken* | 1.5 | 0.26 / 1.05 | 0.52 / 1.32 |
| *Säureschauer* | 3 | 0.44 / 0.90 | 0.53 / 1.28 | | *Hagelschauer* | 1.2 | 0.41 / 1.14 | 0.68 / 1.64 |
| *Windstoß* | 2.9 | 0.35 / 1.00 | 0.56 / 1.42 | | *Lichtvorhang* | 1.15 | 0.29 / 1.13 | 0.43 / 1.67 |
| *Wirbelring* | 2.6 | 0.61 / 0.86 | 0.73 / 1.15 | | *Windhose* | 1 | 0 / 0.38 | 0 / 0.47 |

**Dodging bots** (hits a minute, share shot down; eight start pairs, two runs in each of three campaigns):

| | Wave 1 | Wave 2 | Wave 4 |
| --- | --- | --- | --- |
| *Schwer*: rain cloud | 6.6 (96 %) | 13.3 (96 %) | 13.5 (100 %) |
| *Schwer*: aurora cloud | 18.9 (94 %) | 23.1 (97 %) | 21.1 (100 %) |
| *Schwer*: flock cloud | 3–15 (87–100 %) | 6–15 (95–100 %) | 6–18 (99–100 %) |
| *Extrem*: rain cloud | 10.0 (91 %) | 16.9 (92 %) | 16.0 (99 %) |
| *Extrem*: flock cloud | 3–18 (80–97 %) | 8–17 (91–100 %) | 8–22 (99–100 %) |

- The best pair is *Wetterleuchten* + *Hagelschauer*, the weakest at the start *Sonne im Rücken* + *Wirbelring*.
- **Bosses** took 60–90 s against 45–55 s of the rain cloud, since side by side not every shot finds one target. Hence **40 % faster at bosses and mid-bosses** (`FLOCK.boss`): with four types mostly
  40–60 s in campaigns, and about as long as the rain and aurora cloud in the run modes. Staying with the two types of the start still takes twice as long: the cloud wants to be collected.
- *Lichtvorhang* + *Schneegestöber* + *Sonne* + *Nieselschleier* stays slow against the city's boss (138 s for a bot that does not seek gaps; the rain cloud's bot does not get through there at all).
- **The special's two guests** (bots that use the special): bosses fall about 10–15 % sooner on average (four types mostly 38–58 s), in the waves of *Schwer* mostly the same or up to two hits a minute fewer.
  The other tables of this section are without them.
- **Frame rate:** up to 176 shots in the air against 56 of the rain cloud, 50 against 51 frames a second in the same headless browser. Not checked on a real phone.

## 6. Decisions for the owner

| # | Question | Recommendation |
| --- | --- | --- |
| 1 | *Blutflocken* as an extra after all? | yes, in the new form of §2 |
| 2 | Ring of 14 pairs, or more pairs? | the ring; more can follow after a playtest |
| 3 | Slots of the other clouds | stay at 2 (3 with *Großwetterlage*) |
| 4 | Start of the Flock Cloud | pick 2 of 4 |
| 5 | Name | *Schäfchenwolke* / Flock Cloud |
| 6 | Unlock | *Dreiklang* or 40 achievements |

## 7. Order of work

All in 0.16.0; each step is a commit of its own with its tests, texts and measurements.

| Step | Content |
| --- | --- |
| 1 | the six extras, balance for all clouds |
| 2 | the ring of 14 and the partner bonus |
| 3 | the 13 risk synergies |
| 4 | the Flock Cloud |
| 5 | balance over everything (bosses, run modes, *Extrem*), frame rate, Weather Guide, docs |

The cloud comes last because it lives on steps 1 and 2: with today's 8 types and no pairs it would be the poorest of all. Counts afterwards: 14 clouds, 94 cards (84 + 6 + 4), 77 synergies,
45 achievements. *Kartenkenner* does not ask for the new cards (`LATE_CARDS`), *Volles Blatt* does. Each step brings its texts, icons, Weather Guide entries and tests.

**Rejected:** all 91 pairs (nobody could learn them), the present extras at one common higher rate for the new cloud (see §5), a fixed start flock (every run would begin the same),
little clouds that can be shot down (a run could lose its only weapon).
