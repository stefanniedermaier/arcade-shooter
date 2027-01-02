# 23 – Difficulty *Extrem*

Owner, 2026-12-28: a further difficulty, harder than *Schwer*, **mainly by more enemies: small, simple ones that do not fire**. The additional shots
come on their own, because the shooters that are there anyway live longer. The badge is a **skull**.

## Rules (`EXTREME` in `src/game/difficulty.ts`)

- **Everything of *Schwer* holds** (`isHard`, `World.hard`): hit points, fire, pace, hard-only enemies.
  Only the prairie does without what makes it easier on *Schwer* (`EXTREME_EASE`, owner, 2026-12-30; plan 11).
- **Two mid-bosses** instead of the one after wave 3: after wave 2 and after wave 4, each with its shop, never the same one twice, those never beaten first
  (`MID_AFTER`, `drawMids`; owner, 2026-12-28).
- **Hard-only enemies from wave 1 on** (owner, 2027-01-02): both of the campaign's (plan 15), once each in waves 1 to 3 at about 35 % and 65 % of the wave (`EXTREME_FOE_AT`); *Schwer* has the first from
  wave 2 and the second from wave 4. They still take the place of an extra enemy, so the number stays. Waves 4 and 5 are those of *Schwer*.
- **Crowd:** every small enemy without a weapon (`isHarmlessSmall`) comes twice (`crowd: 1`; in waves 1 and 2 only half as many
  more, `early: 0.5`, since 0.14.1), up to 1.3 s later and spread over the width.
- **Bosses and mid-bosses:** a group of 4 of the campaign's `CROWD` kinds every 2.5 s, the first after 5 s; none once the boss has fallen.
- **Coins:** the budget of a wave stays and is spread over more enemies; companions of a boss drop none.
- **Cap:** with 45 enemies on the field the crowd waits; the shooters come on time.
- **Open** once every boss has fallen on *Schwer*. A win counts on *Schwer* and *Normal* too.
- **Not in the world tour and the boss rush.**

## Measured

Hits per minute, waves 1–5, bots (one that only aims, one that dodges). Bots show a direction only; the owner's feel decides.

Rain cloud, all seven campaigns, from a prototype:

| | Hits/min | Shots/s | Shooters live |
| --- | --- | --- | --- |
| Normal | 5.3 | 1.3 | 1.9 s |
| Schwer | 8.8 | 2.3 | 2.1 s |
| +50 % crowd | 9.8 | 2.4 | 2.3 s |
| **+100 %** (built: 10.6) | 10.8 | 2.5 | 2.3 s |
| +150 % | 11.4 | 2.7 | 2.5 s |

- 20 % more hit points instead changed nothing for the rain cloud.
- **By cloud** (built, Schwer → Extrem): hail 9.8 → 12.8; **thundercell 11.5 → 24.8**: its shooters live 5.5 s instead of 2.5 s. The bot's build has none of its own cards.
- **Bosses:** companions hardly change them. Mid-bosses about 20 % more hits and 5 % longer, bosses 6 % more and no longer. Groups of 5 every 2 s were no harder.

- **Mid-bosses by place** (all 21, rain cloud, dodging bot, growing build): *Schwer* after wave 3 31 s; *Extrem* after wave 2 48 s (28–85) and after wave 4 28 s.
  With the same hit points the first one was the harder one, so it has **25 % fewer** (`firstMid: 0.75`; owner, 2026-12-28): 38 s (25–60), hits per fight
  8.6 → 6.4 (*Schwer* 4.9). The second keeps those of *Schwer*.

- **Hard-only enemies from wave 1 on** (2027-01-02; dodging bot, all seven campaigns, three runs each, hits a minute before → after):

| | Wave 1 | Wave 2 | Wave 3 |
| --- | --- | --- | --- |
| rain cloud | 8.9 → 10.0 | 16.4 → 17.2 | 20.1 → 20.1 |
| thundercell | 14.8 → 16.6 | 21.3 → 21.1 | 24.7 → 24.2 |
| hail cloud | 7.6 → 7.9 | 8.9 → 10.0 | 11.6 → 10.9 |
| aurora cloud | 19.9 → 19.2 | 23.5 → 24.6 | 26.5 → 25.5 |

  Only the first of the two in wave 1 came out the same within the bots' spread, so both come.

Since 0.14.1 the area clouds are limited, the thundercell's bolt is stronger and waves 1 and 2 bring half of the extra crowd; figures in
[plan 02](02-upgrade-cards.md), balance pass of 2026-12-29. Open: whether bosses should get more than companions.
