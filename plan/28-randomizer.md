# 28 – Randomizer

Status: **implemented** for 0.16.0. A tester's wish; concept by the owner, 2027-01-02, approved the same day with both recommendations (credit for earlier wins, two achievements).

## Decisions of the owner

- **Run:** ten waves on *Extrem* with enemies of all campaigns mixed, then a random boss. Shop after **every** wave, checkpoint there. **A hit ends the run**, the tokens are gone.
- **Tokens:** every campaign win pays, repeats too: *Einfach* 0, *Normal* 1, *Schwer* 3, *Extrem* 5. Entering costs **3**; the boss's fall gives them back and marks the cloud as done.
- **Access:** with tokens only, no campaigns needed. The tile is always there: locked with a hint at 0 tokens, "1 more token" at 2, open from 3.
- **Modifiers:** each wave keeps those so far and brings a new one; mostly hard, some with two sides, few a help.
- **Mid-boss:** not one of the modifiers but an extra at the end of a wave; its chance rises with every wave and starts again after one.
- **Credit:** wins from before 0.16.0 count once, each cloud's highest win per campaign, at most 15 tokens.
- **Look:** rifts into the other worlds (*AC Shadows*), tokens as dice. **Name:** *Randomizer* in both languages.

## Rules (`randomizer.ts`, `modes.ts`, `glitch.ts`)

- **One seed** decides everything (`randomPlan(seed)`), the checkpoint keeps only that: reloading or resuming never draws anew.
- **Wave w** plays the script of section ⌈w/2⌉ of its home world's *Extrem* waves; every enemy is swapped for a drawn one of the same role (`ROLES`), about a dozen kinds from at least four campaigns.
- **Tuning:** enemies keep the tuning of their own campaign's section, 80 % of their hit points (`MIX_HP`) and 1.8 times the pause between volleys (`MIX_FIRE`).
- **Modifiers** (19, each at most once a run, per run 5 or 6 hard ones, at most 4 with two sides and 1 help; never *Kleinformat* with *Großformat* or *Nebelbank* with *Smogdecke*):

| Side | Modifiers |
| --- | --- |
| hard | *Übertaktet* +25 % speed, *Panzerung* +15 % HP, *Schnelllader* 15 % shorter pauses, *Große Geschosse* +35 %, *Schnelle Geschosse* +20 %, *Doppelbild*, *Letzter Gruß*, *Ruckler*, *Nebelbank*, *Smogdecke* |
| two sides | *Kleinformat* (−30 % size, −20 % HP), *Großformat* (+35 % size, +25 % HP), *Kleinvieh*, *Hitzeglocke*, *Gewitterfront*, *Föhnsturm*, *Sauerregen* |
| help | *Goldregen*, *Kältewelle* |

- Shots that can be washed away stay so with *Große Geschosse* (radius at most 9). At the boss only modifiers that do something there hold and are counted in the HUD (`randomMods`).
- **Mid-boss:** 10 % in wave 2, 10 points more per wave, 0 in the wave after one; any of the 21, none twice. On average 1.5 to 2 a run.
- **Boss:** one of the seven in its own world, 1.3 times *Extrem*'s hit points: the build comes from ten shops instead of five. It does not count as a campaign win.
- **Card places:** 5, one more every second wave, 10 at the boss. An epic is sure in the shop before the boss, a rare after a mid-boss.
- **Achievements:** *Störungsfrei* (first win), *Testbild* (wins with five clouds). No cloud depends on them, but they count towards the clouds opened by a number of achievements.
- **Sprites** load per wave (`mixNeed`, test: every kind that shows up is covered); all campaigns together would take about 360 MB. Enemies from the light campaigns get a pale rim on the dark ground.

## Measured (dodging bot, hits a minute, all modifiers so far, weapon cards bought on the way)

| Wave | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rain cloud | 5.8 | 7.5 | 8.4 | 11.6 | 12.4 | 9.6 | 14.0 | 13.9 | 18.0 | 16.7 |
| Swirl cloud | 2.5 | 3.2 | 5.6 | 6.3 | 6.5 | 8.0 | 10.8 | 8.9 | 10.4 | 12.9 |
| Thundercell | 10.1 | 9.6 | 15.7 | 17.2 | 18.7 | 14.0 | 19.9 | 17.3 | 22.8 | 22.9 |
| Virga cloud | 10.6 | 11.0 | 13.2 | 14.4 | 17.1 | 12.8 | 17.2 | 16.7 | 19.6 | 20.0 |

For comparison the rain cloud in the campaigns on *Extrem*: 7.6 / 10.2 / 12.9 / 12.3 / 13.0 (sections 1 to 5). Early waves are easier than there, the last three harder. The clouds stand to each other as in the campaigns.
One modifier alone moves wave 5 by at most a few hits (13.7 without; 15.6 with *Panzerung*, 7.6 in the wave of *Kleinvieh*). Mid-bosses 10.5 to 11.2. Bosses 5 to 23, as on *Extrem*.

The bots do not aim at bosses. By damage on one target a build of ten shops with mostly damage cards does about twice that of five: the boss then falls in about 60 to 70 % of the time it takes on *Extrem*.

## Open

- Nobody has played it through by hand yet: the length of a run (aimed at about 15 minutes) and the feel of the last waves are the owner's to judge.
- Frame rate on weaker phones in waves 9 and 10.
