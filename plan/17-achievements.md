# 17 – Achievements (Erfolge)

Status: **implemented** in 0.11.0 (owner, 2026-12-22: concept *Neue Wolken und Erfolge*, Fassung 2, approved; build
it together with the three new clouds of plans 18–20 in one release). Numbers are starting values for playtests.

## Why

The seven campaign bosses unlock seven clouds; there is no boss left for a further cloud. The world tour and the boss
rush open only once every boss has fallen, so long-term goals were missing for players who have seen everything. The
backlog item *Rewards for beaten bosses* (plan/README) asked for a sticker album of campaigns × clouds. Achievements
answer all three: an album of 35 goals (38 since 0.12.0: *Wetterkundler* out; *Kein Taler verloren*, *Reine Luft*, *Rostschutz* and the Rostwolke's mastery in; 42 since 0.13.0: *Zwischen den Fronten*, *Ruhe nach dem Sturm*, *Volles Blatt*, *Perfekter Sturm*; 44 since 0.15.0: the Mammatuswolke's mastery; 47 since 0.16.0: the Schäfchenwolke's mastery, *Störungsfrei*, *Testbild*), five of which unlock clouds.

## Rules

- **Visible, no secrets, no pressure:** every achievement shows with its text and, where it can be counted, its
  progress (*5/7 Bosse*).
- **Retroactive** (owner: yes): what the save already proves counts at once – wins per campaign and cloud on every
  difficulty, totals, the tour's and the rush's records. 24 of the 40 (22 of 38 in 0.12, 21 of 35 before 0.11.1) can be derived from the save. The first start
  with this version evaluates them once, without a flood of messages: one notice *21 Erfolge aus deinem bisherigen
  Spiel*.
- **Reported at the end of a run only**, never during a fight: a strip *Neuer Erfolg: …* above the end screen (a live
  region). If one unlocks a cloud, the usual unlock picture with its share button follows.
- **"Normal" means Normal or Schwer**; *Einfach* never counts for *Normal* (as for *Schwer*'s unlock).
- No rewards besides the three clouds for now (owner).

- **Steps** (owner, 2026-12-27, 0.13.2): collections that build on each other are one achievement with two steps (`ACH_STEPS`): *Kartenkenner*
  (step 2 *Volles Blatt*), *Synergetiker* (*Perfekter Sturm*), *Zwischen den Fronten* (*Ruhe nach dem Sturm*). In the overview one badge with a dot per
  step and the progress of the next one; the details list both. Ids and dates in the save are unchanged, and **every step counts one** towards the
  clouds and in the counter, so 40 achievements make 44. The group *Sammeln*, and since 0.14.0 *Hart gesotten* with a second step for *Extrem* (plan 23); the other milestones of campaign, tour and rush stay apart.

## The list (44 since 0.15.0; 43 since 0.14.0; 42 since 0.13.0; 38 since 0.12.0; 35 in 0.11.0)

Gold: key achievements (they unlock a cloud; marked in the overview only until that cloud is unlocked). *R*: retroactive.

| Group | Id | Name (DE / EN) | Condition | |
| --- | --- | --- | --- | --- |
| Kampagne | `firstLight` | Erster Sonnenstrahl / First Sunbeam | beat a boss on Normal | R |
| | `sevenLands` | Sieben Landschaften / Seven Landscapes | beat all 7 bosses on Normal (opens *Schwer*) | R |
| | `firstHard` | Erster harter Sieg / First Hard Win | beat a boss on Schwer | R |
| | `hardBoiled` | **Hart gesotten / Hard-Boiled** | beat all 7 bosses on Schwer (or Extrem) – key of the **Säurewolke** | R |
| | `extremeAll` | Totgesagte leben länger / Not Dead Yet | beat all 7 bosses on Extrem; step 2 of *Hart gesotten*, added 0.14.0, owner 2026-12-28 | R |
| | `cloudVariety` | Wolkenvielfalt / Many Clouds | beat a boss on Normal with each of the 8 older clouds | R |
| | `gentle` | Ganz sanft / Gently Does It | beat a boss on Einfach | R |
| | `rustProof` | **Rostschutz / Rustproof** | beat the bosses of 3 campaigns on Normal with the Säurewolke – key of the **Rostwolke**; added 0.12.0 | R |
| Wolken-Meisterschaft | `master.<cloud>` | Meister … / Master of … | all 7 bosses on Normal with this cloud; one per cloud, 12 | R (8) |
| Weltreise | `halfWorld` | Halbe Welt / Half the World | reach world 4 of the world tour | R |
| | `onTheRoad` | **Unterwegs / On the Road** | finish lap 1 of the world tour – key of **Virga** | R |
| | `secondLap` | Zweite Runde / Second Lap | finish lap 2 | R |
| | `travelLight` | Mit leichtem Gepäck / Travelling Light | finish lap 1 with at most 6 card places used | |
| Bosskampf | `halftime` | Halbzeit / Half Time | beat all 7 mid-bosses of a pass | R |
| | `inTheBlood` | **Im Blut / In the Blood** | finish pass 1 of the boss rush – key of **Blutschnee** | R |
| | `againstClock` | Gegen die Uhr / Against the Clock | pass 1 in at most 18:05 of fighting time: the sum of the par times (7 × 45 s + 7 × 110 s, the same as for the time bonus); time in the shop does not count | R |
| | `secondPass` | Zweiter Durchgang / Second Pass | finish pass 2 | R |
| Können | `blitz` | Blitzsieg / Blitz | beat a boss in under 60 s (campaign, any difficulty but Einfach) | |
| | `noSpecial` | **Ohne Special / No Special** | beat a campaign boss without firing the special and without *Dauertief* (which takes the special away) – key of the **Mammatuswolke** (0.15.0) | |
| | `thrifty` | Sparfuchs / Penny Pincher | win a campaign buying at most 3 cards | |
| | `rock` | Fels in der Brandung / Rock in the Surf | with the Tornadowolke, end a wave with the funnel at stage 3, having held it for at least 20 s without losing a stage | |
| | `trio` | Dreiklang / Triad | three synergies active in one run | |
| | `coinMountain` | Münzberg / Coin Mountain | own 300 coins at once | |
| | `everyCoin` | Kein Taler verloren / Every Penny | win a campaign from wave 1 without losing a coin (not on *Einfach*); added 0.12.0, owner 2026-12-24 | |
| | `cleanSweep` | Reine Luft / Clean Sweep | win a campaign from wave 1 without letting an enemy of its waves get away (not on *Einfach*; flowers, animals, moths, hard-only enemies, charges and fires that go off on their own (`fuse`) and thrown lumps (`ballistic`) do not count, nor the boss and mid-boss fights; bot runs found these nearly impossible to catch all); added 0.12.0, owner 2026-12-24 | |
| Randomizer | `undisturbed` | Störungsfrei / Undisturbed | beat the Randomizer (plan 28); added 0.16.0 | R |
| | `testCard` | Testbild / Test Card | beat the Randomizer with 5 different clouds; added 0.16.0 | R |
| Sammeln | `cardExpert` | Kartenkenner / Card Expert | buy every card the rain cloud and the seven campaign clouds can get at least once: 60 (all 76 before 2026-12-27) | |
| | `fullDeck` | Volles Blatt / Full Deck | buy all 84 cards (76 before 0.15.0) at least once, the own cards of the five clouds from achievements included; added 0.13.0, owner 2026-12-27 | |
| | `synergist` | Synergetiker / Synergist | have every synergy of those eight clouds active once: 30 (all 46 before 2026-12-27) | |
| | `perfectStorm` | Perfekter Sturm / Perfect Storm | have all 50 synergies (46 before 0.15.0) active once; added 0.13.0, owner 2026-12-27 | |
| | `weatherproof` | Wetterfest / Weatherproof | meet every weather modifier of the world tour once | |
| | `allMids` | Zwischen den Fronten / Between the Fronts | beat 14 different mid-bosses (plan 12), no matter which, on Schwer, in the tour or the rush; added 0.13.0, owner 2026-12-26 | R (first 7) |
| | `afterStorm` | Ruhe nach dem Sturm / Calm After the Storm | beat each of the 21 mid-bosses at least once; added 0.13.0, owner 2026-12-26 (*Großwetterlage* was the first idea, but a shop card has that name) | R (first 7) |
| | ~~`weatherScholar`~~ | ~~Wetterkundler / Weather Scholar~~ | removed in 0.11.1 (owner, 2026-12-23); the counts below went down in return | |

## Unlocking the new clouds (route C, owner)

Key achievement **or** a number of achievements, whichever comes first:

| Cloud | Key | or |
| --- | --- | --- |
| Blutschnee (plan 18) | *Im Blut* | 12 achievements (was 14) |
| Virga (plan 19) | *Unterwegs* | 18 achievements (was 20) |
| Säurewolke (plan 20) | *Hart gesotten* | 24 achievements (was 26) |
| Rostwolke (plan 21) | *Rostschutz* | 30 achievements |
| Mammatuswolke (plan 24) | *Ohne Spezial* | 36 achievements |

The clouds go into `unlocked` as every other cloud. The cloud choice shows a locked new cloud as a dark silhouette with
a lock and both ways with their progress (*Im Blut: Kampf 8/14* · *12 Erfolge: 10/12*), the nearer one highlighted.

## Save (version 3)

- `achievements: Partial<Record<AchId, string>>` – the date each was earned.
- `seen: { cards: CardId[]; synergies: SynergyId[]; mods: ModId[]; mids: MidKind[]; guide: string[] }` – amounts only, no history.
  `mids` (0.13.0) is filled the moment a mid-boss falls. A save without it is from an older version, when every world had only
  its first mid-boss: the records and checkpoints of the tour and the rush and wins on *Schwer* since 2026-12-20 prove which
  of the first seven were beaten (`oldMids`).
- `achNotice: number` – earned on migration, still to be told (the start page shows the notice once).
- Evaluation is a **pure function** over the save and an optional run end (`evaluate(save, end?)`); tests check every
  achievement. Derived achievements are recomputed on every check, so an import or an older save never loses any.

## Run end (what PlayField reports)

`RunEnd`: mode, campaign, cloud, difficulty, won, boss fight time, special used, *Dauertief* owned, cards bought,
synergies active, most coins held, card places used (tour), a tornado wave held at stage 3, the tour's lap and world,
the rush's pass and fight, the modifiers met. Shops record cards bought and synergies reached into `seen` as they happen
(no message during the run).
The shop's detail card shows for the card and each synergy whether it is still missing or counts already (`collected`,
owner, 2026-12-24): for the smaller achievement while it is open and asks for it, else for the larger one.

The two collections were split (owner, 2026-12-27) because they needed the four clouds that achievements unlock, so they could not help
to unlock them. The counts that unlock clouds stay at 12 / 18 / 24 / 30.

## Interface

- Start page: a button *Erfolge* next to *Wetterkunde*, with a counter *12/42*.
- Screen: badges grouped as above in the hatched style of the card pictograms (gold when earned, grey with a progress
  bar when open); the masteries as an album of 7 campaigns × 12 clouds (the new clouds' columns appear once they are
  unlocked). Tapping a badge shows its text and date or progress; *Zwischen den Fronten* also lists
  the 21 mid-bosses by campaign with their picture (grey while open) and a tick for those beaten, for both steps
  (owner, 2026-12-26: they are drawn, so it says which are missing).
- End of a run: the strip and the unlock picture (above).
- Weather Guide: a short section *Erfolge*; the loading screen's tips may name the nearest open achievement.
- Prerendered guide page gets the section too.
