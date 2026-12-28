# 22 – Mid-boss playbook

Owner, 2026-12-27: collect what the mid-bosses have taught so far, then work out new versions from it. This plan holds the rules for
every new or reworked mid-boss; the mid-bosses themselves are in plan 12. The owner's feel counts more than any number here.

## What each lesson came from

| Rule | Came from |
| --- | --- |
| **Standing still is never safe**, in no phase and at no place. At least one attack aims at the cloud. | Schraubstock, phase 1: its shots passed left and right of the middle, 0 hits a minute for who did nothing; now 44 |
| **Leave time to aim.** Dodging alone must not fill the fight. | Glutfuchs: 4 shots a second, more than half from stumps hit by accident; now 2.7 |
| **An accidental hit never punishes.** Parts lie where the cloud shoots anyway. | Glutfuchs' stumps |
| **Count knocks by time, not by hits.** One knock per 0.3–0.4 s at most, or fast clouds skip the mechanic. | Dosenkrebs: its can broke in under a second |
| **A weak moment is a reward**, a third of the fight at most. | Dosenkrebs: double damage for 65 % of the fight |
| **A mechanic never wins the fight alone**, and every trap becomes dangerous at least once. | Sprengmeister: 7 of 7 sparks sent back, 84 % of its health by its own charges, none ever went off |
| **Think of lightning.** It never misses and takes what is nearest: a part between cloud and boss is hit without aiming. A part that must be aimed at is no target until its attack has been seen. | Sprengmeister with the thundercell; the threads of the Pechspinne |
| **Best: a mechanic of where the cloud stands.** Neither fire rate nor bolts can skip it, so it works the same for all twelve clouds. | Grollhorn: its bell was full in under a second, 14 blasts and 1 echo with the thundercell |
| **What is gone or hidden is no target.** | Pechspinne's torn threads and the drill went on catching lightning |
| **No long absence.** Hidden or out of reach for seconds is waiting, not playing. | Riesenbohrer sank before one could aim |
| **Announce every line** with a dashed marking for about 1 s, and every gap where it will be. | all; Lasershow: 1.8 s for a beam |
| **Gaps fit the cloud:** it is about 26 wide, a gap at least 60, and it can be reached from where the cloud is. | Giant Combine's stream, plan 11 |
| **The pace of a mode does not speed up what is dodged by moving** (sweeping beams). | Lasershow in pass 2 of the rush |
| **Boss, parts and shots stay in view.** | plan 02 §9 |
| **The fight ends with the boss**, whatever else is on the field. | plan 12 |
| **Readable without the guide:** what may be hit glows, what is guarded has an iron ring, knocks left are shown as dots. Contrast at least 3:1 on light and dark paper; nothing looks like an enemy shot. | Sprengmeister, plan 12 |

## Numbers to aim for

| Measure | Target |
| --- | --- |
| Boss rush, pass 1, common builds | 25–45 s, the par time is 45 s |
| Hits a minute for who stands still | more than 15 in every phase |
| Hits a minute for a dodging bot | less than 6 |
| Shots a second | 2–3, on *Schwer* up to 3.5 |
| Time on target (boss or the part that counts) | 70–85 % |
| Share of the fight in a weak moment | 15–35 % |
| Damage by its own trap | 40 % at most |

## Steps

1. Say the idea in one sentence: *what does the cloud do here besides aiming at the boss?* No other mid-boss of the campaign may ask the same.
2. One mechanic for phase 1; phase 2 turns it round rather than adding a second one.
3. Build a prototype outside the project. Measure: all twelve clouds, each at the height it works from; standing still, aiming and dodging; rush pass 1
   and *Schwer*. Always look at the thundercell and at one fast cloud.
4. Look at it on light and dark theme, then ask the owner before building it in.
5. Build: tests for every rule of the mechanic, texts, guide, plan 12. Afterwards the owner plays it.

## Pechspinne, version 2 (built in 0.13.2, approved by the owner 2026-12-27)

**What was wrong** (bots, rush pass 1, *Wucht*, *Rückenwind*, *Nässe*, *Dauertief*): two threads of ten beads each cross the whole field, so every
shot hits one by accident. 18–36 threads tear a minute, she falls 5–20 times a minute and lies on her back for up to half of phase 1, without the
player choosing anything. Phase 1 is over after 4–12 s. Phase 2 has nothing to do with it: she walks along the ground, a web rises and can mostly be
passed, and the sticky threads change little.

**Idea:** *her thread is an instrument.* She plucks it, and it throws pitch; the player has to choose between her and the knot that holds it.

- **Phase 1 – the plucked thread.** One thread instead of two, and only its **knot** at one edge can be hit; she sits in the other half. She plucks: the
  thread trembles for 1.1 s and two dashed green edges show a gap (76 wide), then a row of pitch drops flies up from the whole thread. The gap is never where
  the cloud is, but always within reach. With the first pluck the knot starts to glow: five knocks (one per 0.3 s) tear it, she falls, loses 6 % and
  lies on her back for 2.2 s with double damage. After three plucks she jumps to a new thread, the knot on the other side.
- **Phase 2 – the hunter.** She shoots a line through the cloud to the top edge (marked for 1 s), climbs it and hangs below the cloud, a ring of pitch
  around her, for 2.8 s. Four knocks shake her off: the fall as in phase 1. If not, she lets herself down again. Every third time the wheel web rises
  instead; its slit is never where the cloud is. No more sticky threads.
- **Hit points** 4600 (3800).

- **The end of phase 1** only drops her: no free seconds on her back.

**Measured as built.** Seconds to win in the rush, pass 1; before with a bot that only aims, after with one that dodges, goes for the knot and
uses her time on her back (the prototype's bot did not, so the numbers shown for approval were longer: 25–47 s):

| Cloud | Before | After | Hits a minute after (phase 1 / 2) |
| --- | --- | --- | --- |
| Rain cloud | 17 | 22 | 6 / 2 |
| Thundercell | 34 | 26 | 2 / 2 |
| Rainbow cloud | 21 | 32 | 1 / 3 |
| Hail cloud | 16 | 32 | 2 / 4 |
| Swirl cloud | 22 | 28 | 4 / 1 |
| Gust cloud | 26 | 21 | 5 / 0 |
| Tornado cloud | 10 | 16 | 7 / 4 |
| Aurora cloud | not measured | 29 | 2 / 5 |
| Blutschnee | not measured | 36 | 5 / 2 |
| Virga | not measured | 19 | 1 / 2 |
| Säurewolke | not measured | 22 | 1 / 0 |
| Rostwolke | not measured | 27 | 2 / 0 |

On *Schwer* the rain cloud needs 55 s. Standing still costs 30–36 hits a minute in phase 1 and 16–23 in phase 2. She is on her back for 11–24 % of phase 1
and 13–28 % of phase 2. Open: five clouds are below the 25 s of the target, and in the rush's first pass phase 2 is mostly over before the third move,
so only Blutschnee gets to see the web.

## Grollhorn, version 2 (built in 0.13.2, approved by the owner 2026-12-27)

Owner, 2026-12-27: too easy, and there is almost never an echo (thundercell, 20 s in the rush).

**What was wrong.** Six hits into the bell silence the next echo, one per 0.15 s: under a second of fire, while a blast comes every 1.8 s. The bell lies between the
cloud and the horn, so bolts find it on their own. Thundercell in the rush: 8 blasts and 1 echo in phase 1, 6 blasts and none in phase 2. The clouds whose drops miss the bell
do get their echoes, but hardly need to care: a dodging bot takes 0–3 hits a minute.

**Idea:** *do not silence the echo, send it back down the horn's throat.* It is about where the cloud stands, so neither fire rate nor bolts can skip it.

- **Every blast has an echo.** The bell cannot be filled any more. A blast every 3.1 s: one shot at the cloud, three to the sides. The rock face answers after 2 s from one of
  three heights, shown for 1.5 s: rings on the wall and a dashed line through the cloud that follows it and stands still for the last 0.35 s.
- **The echo** is the mirrored pattern with a big **sound wave** in the middle that flies along the line, straight at the cloud.
- **The way to win:** stand so that the line ends in the bell; line and bell turn green. Then get out of the way: the wave flies into the horn, it chokes, loses 7 % and is silent
  for 2.4 s with double damage. Otherwise its brass lets only 65 % of the damage through.
- **Phase 2:** every third blast brings the avalanche. Until 0.13.2 both walls answered, one after the other; the left wall's echo was removed in 0.13.3 (owner,
  2026-12-28), so there is one echo per blast in both phases, always from the right. The figures below were measured with both walls.
- **Hit points** 4300 (3900).

**Measured with a prototype,** rush pass 1, seconds to win: now with a dodging bot; new for one that only dodges and one that uses the echo:

| Cloud | Now | New, only dodging | New, using the echo |
| --- | --- | --- | --- |
| Thundercell | 28 | 48 | 27 |
| Rain cloud | 22 | 41 | 31 |
| Hail cloud | 28 | 49 | 38 |
| Gust cloud | 28 | 31 | 19 |
| Tornado cloud | 18 | 33 | 22 |
| Aurora cloud | 40 | 64 | 33 |

All twelve: 31–64 s only dodging, 19–39 s using the echo. *Schwer*, rain cloud: 86 and 50 s. Standing still costs 19–22 hits a minute in phase 1 and 30–38 in phase 2 (now 17–26 and 17–18). Using the echo it is
stunned for 5–37 % of phase 1 and 15–31 % of phase 2.
