# Changelog

## 0.16.0 – every attack as an extra, synergies between extras, the flock cloud, the Randomizer

- **New run mode: the Randomizer** (a tester's wish, owner, 2027-01-02; plan 28). Ten waves on *Extrem* whose enemies are drawn from all seven campaigns, one more modifier with every wave, a mid-boss by
  chance and a random boss. A shop and a checkpoint after every wave; one hit ends the run.
  - Everything a run draws follows from one number, `RunState.seed` (`randomizer.ts`, `randomPlan`), so a checkpoint never draws anew. A wave keeps the script of a campaign's wave and swaps each enemy
    for a drawn one of the same role; enemies keep the tuning of their own campaign (`homeTuning`), fire with 1.8 times the pause and have 80 % of their hit points.
  - 19 modifiers, each at most once a run: 11 of its own (`glitch.ts`: *Übertaktet*, *Panzerung*, *Schnelllader*, *Große Geschosse*, *Schnelle Geschosse*, *Doppelbild*, *Letzter Gruß*, *Ruckler*,
    *Kleinformat*, *Großformat*, *Kleinvieh*) and the run modes' eight weathers. Pause menu and loading screen say what they do.
  - Tokens: a campaign win earns 0 / 1 / 3 / 5 by difficulty, every time; entering costs 3, the boss's fall pays them back. Wins from before are credited once, at most 15 (`tokenCredit`). Paying and the first
    checkpoint are one write (`enterRandom`).
  - Background with rifts into other campaigns' worlds (`riftView.ts`). Sprites load per wave (`mixNeed`): all campaigns together would take about 360 MB.
  - Achievements *Störungsfrei* and *Testbild*: 43 (47 with steps). No cloud hangs on them.
- **Start page:** it scrolls where it does not fit, and the links at the bottom stand below the menu. They lay over the last button on small phones and in landscape, which a third mode made worse.
- **Six new extra projectiles** (owner, 2026-12-30; plan 26 §2), so every cloud's attack exists as an extra: *Wirbelring* / *Swirl Ring*, *Windstoß* / *Blast of Wind*, *Lichtvorhang* /
  *Light Curtain*, *Blutflocken* / *Blood Flakes*, *Rostschauer* / *Rust Shower* and *Beutelguss* / *Pouch Pour*. Rare, three levels, one slot each; a cloud is not offered its own attack.
  - Rules in `extras.ts`, drawing in `extrasView.ts`. *Schliff* and rusted shots now work on every cloud that owns the card (`stepScour`, `stepRust`). Six damage sources of their own.
  - *Kartenkenner* does not ask for them (`LATE_CARDS`), *Volles Blatt* does.
- **14 synergies between two extras** (plan 26 §3a): the 14 types form a ring, each goes with exactly two others, on every cloud (`PAIR_DEFS`; *Eisregen* stands in for *Hagelschauer*).
  - An extra whose partner is in the build is offered three times as often within its rarity while a slot is free (`PARTNER_WEIGHT`): by chance two extras match in only 15 % of runs.
  - The shop's detail card names the partners; detail card, upgrades panel, swap list, Weather Guide and its static pages show recipes of two cards (`recipesFor`).
  - The swap list names only synergies that really end with the card (before: also ones another card still kept, or that were not active).
- **13 synergies with a risk card**, a fifth for every cloud (plan 25 §5): *Landregen*, *Wärmegewitter*, *Farbenspiel*, *Steinschlag*, *Sogtrichter*, *Grundböe*, *Protuberanz*,
  *Feuersturm*, *Blutrausch*, *Wolkenbank*, *Ätzdampf*, *Thermit*, *Unterdruck*. 77 synergies in all; *Synergetiker* still asks for its 30, *Perfekter Sturm* for all.
- **New cloud: *Schäfchenwolke* / Flock cloud** (owner, 2026-12-30; plan 26 §4), number 14: no base attack; every extra rides on a little cloud of its own, up to four at once (five with *Großwetterlage*).
  Opens with *Dreiklang* or 40 achievements.
  - Before the first wave the player picks 2 of 4 extras for free (`HerdPick.vue`, `startOffer`); in the run modes these two take no card place and cannot be sold. *Windhose* is never offered there.
  - Rules in `flock.ts`, drawing in `flockView.ts`. Each extra has a rate of its own (`FLOCK_PACE`), since they are unequally strong and carry the whole damage. In the waves of *Schwer* the cloud is about
    level with the rain cloud; against bosses it needed half as long again, so there it fires 40 % faster (`FLOCK.boss`).
  - Special *Herdentrieb* / Stampede: the herd spreads over the field for 4 s and fires twice as fast. Two more extras join for that time (owner, 2027-01-02): at level 1, each a partner of one that is
    already there, so that the pair's synergy works too (`pickGuests`). They live in `World.guests`, not in `levels`: no effect on the shop, the save or achievements such as *Dreiklang*.
  - Cards *Leittier*, *Dichte Herde*, *Weite Weide*, *Wollknäuel*; its synergies are the 14 pairs. 94 cards, 41 achievements (45 with steps) before the Randomizer's two.
  - Fixed on the way: a loading tip and the guide still spoke of five clouds opened by achievements; it is six.

- ***Extrem*: the hard-only enemies from wave 1 on** (owner, 2027-01-02; plan 23). Both of a campaign come once in each of waves 1 to 3 (`EXTREME_FOE_AT`); *Schwer* keeps the first from wave 2 and the
  second from wave 4. They replace an extra enemy as before. Measured: up to two hits a minute more in wave 1. The loading tips know them there too.
- **Thundercell: marking a target** (owner, 2027-01-02; plan 27, `mark.ts`). A tap on an enemy or boss part (E, gamepad X) marks it; every bolt strikes there first until it is beaten or gone. The bolt always
  took the nearest target, and on *Extrem* the small ones soaked it up. With the thundercell a two-finger tap on an enemy marks instead of firing the special; everywhere else it fires as before.
  Measured with a bot that marks every 1.5 to 3 s: up to a third fewer hits in wave 1, about a tenth later on.

## 0.15.0 – the mammatus cloud

- **New cloud *Mammatuswolke* / *Mammatus cloud*** (a tester's wish, owner 2026-12-30; plan 24). It has no attack of its own: three pouches fill in 3 s each, and its special
  *Sackregen* / *Pouch Burst* empties every full one at once – the more, the wider, longer and harder it rains (`startPour`, `stepMammatus`). Shots that just miss the cloud fill
  the pouches (`GRAZE_FILL`). Extra projectiles fire only while it rains. A run starts with one full pouch (`startCharge`). Four cards (#70–73), four synergies, damage source `pour`.
  - Drawn from sprites of their own for body and pouches; the rain cloud's flat layer below shows how wide it would rain (`mammatusView.ts`). The special button has a segment per
    pouch (`pouchRing.ts`), the loading screen shows the attack.
  - Unlock: *Ohne Spezial* / *No Special* or 36 achievements. 44 achievements with its mastery, 84 cards with the risk cards below, 50 synergies: *Volles Blatt* and *Perfekter Sturm* ask for the new ones too, unless already earned.
  - Setting: burst on its own at 1, 2 or 3 full pouches, off by default (`controls.autoPour`); shown once the cloud is unlocked.
- **Card texts per cloud** (`cloudCards`, `cardText.ts`): *Hochdruck*, *Schwüle*, *Aufladung*, *Nachhall*, *Zweite Zelle* and *Rückenwind* say what they do with the Mammatuswolke, in the
  shop, the upgrades panel, the Weather Guide and its static pages. *Dauertief* is not offered to it.
- Balance (dodging bots on *Schwer*): level with the rain cloud, bosses 148–158 s (154 s). *Schwüle* gives it 15 % per level instead of 25 %: with *Hochdruck* it was by far its best card.
- **Four risk cards** (owner, 2026-12-30; plan 25) whose risk lies in how one plays: *Tuchfühlung* / *Close Call* (near misses add damage), *Tiefflug* / *Low Pass* (more damage nearby,
  less beyond), *Überspannung* / *Overvoltage* (faster special that blows when left full for 6 s) and *Kopfgeld* / *Bounty* (two more elites per wave with twice the coins).
  - The damage of the first two adds to *Sturmfront*'s in one pool (`riskFactor`, `damagePool`), so the three together give ×2.7, not ×3.8.
  - The shop can bar cards that would do nothing (`ShopContext.barred`): *Kopfgeld* before a campaign's boss and in the boss rush. *Überspannung* and *Dauertief* exclude each other.
  - Only two epic cards existed before, so each came up in 68 % of the campaigns; now about 39 %. *Kartenkenner* does not ask for the new cards (`LATE_CARDS`), *Volles Blatt* does.
- *Hitzegewitter*: its explosion grows with the damage cards; the fixed 10 damage was not worth 15 % faster enemy shots.
- **The prairie is harder again** (owner, 2026-12-30; plan 11): *Schwer* loses half of its easing from 0.13.1 (hit points ×0.965 instead of ×0.93, time between volleys ×1.04 instead of
  ×1.08, bosses ×0.96 instead of ×0.92), *Extrem* all of it (`EXTREME_EASE`). Bots on *Extrem*: 10 to 19 % more shots, 7 to 19 % more hits; on *Schwer* 1 to 4 % more shots.
- Settings: a group no longer grows wider than the screen at 320 px (`min-width` of the fieldsets).

## 0.14.1 – clouds closer together, a gentler start on Extreme, an easier Neon Snake

- **Area clouds limited** (owner, 2026-12-29; plan 02 §8). On *Extrem* the swirl cloud took a fifth of the thundercell's hits. More than three enemies at once
  a ring hardly ever touched, but it lives for 2.5 s and hurt everything on its way. Now it hurts at most **2 different enemies** (`RING_TARGETS`), one more per level of
  *Strudel*. A kill of the acid cloud splashes the **2 nearest** neighbours, 3 with *Säurespritzer* (`most`), and deals half a drop instead of a whole one
  (`SPLASH_BASE`; the card 0.875 instead of 1.75). Every enemy a big drop of Virga hits halves the way it still falls (`VIRGA_HIT_KEEP`)
  and its burst (`VIRGA_HIT_BURST`; plan 19 §6c). Flowers, animals, moths, mid-bosses and bosses do
  not count and are always hit. The curtain and the funnel stay: limits of 3 to 5 changed next to nothing for them.
- **Thundercell:** bolts deal 20 % more (`BOLT_DAMAGE` 1.6, was 1.33), in every mode. One jump more was too much together with *Kettenblitz*.
- ***Extrem*, waves 1 and 2:** only half of the additional small enemies (`EXTREME.early`; plan 23).
- **Neonschlange easier** (owner, 2026-12-29: the hardest mid-boss; plan 12). It hunts the cloud and fired from right below it: about 20 shots a fight left less than a
  second to dodge. Its head now holds its fire within 150 units (`SNAKE.hold`); it is about 15 % slower, grows to 12 links (16), and in phase 2 every 4th link fires every
  3 s (every 3rd, 2.4 s). Fixed: the links' fire and its care for its body shared a timer, so in phase 2 it could hardly be lured into biting itself.

## 0.14.0 – the difficulty Extreme, a stronger Storm Front, and bosses with a real finale

- **New difficulty *Extrem* / *Extreme*** (owner, 2026-12-28; plan 23), open once every boss has fallen on *Schwer*. It is *Schwer* plus a crowd: every small enemy that
  never fires comes twice (`EXTREME`, `withCrowd`), and groups of four join bosses and mid-bosses every 2.5 s (`stepCompanions`). They soak up shots, so the
  shooters live longer and fire more. The coins of a wave stay the same. With 45 enemies on the field the crowd waits, for weak phones.
  - **Two mid-bosses** instead of one: after waves 2 and 4, never the same one twice (`MID_AFTER`, `drawMids`; owner, 2026-12-28). *Schwer* keeps its one after wave 3.
    The first has 25 % fewer hit points (`EXTREME.firstMid`; owner, 2026-12-28), as a build is still small after wave 2: 48 → 38 s with the rain cloud.
  - The slider has a fourth stop in violet, and its badge is a skull (`difficultyIcon`). On phones the names under the slider are smaller, so all four fit.
  - Save: `clearedExtreme`; a win counts on *Schwer* and *Normal* too. *Hart gesotten* has a second step, *Totgesagte leben länger* (`extremeAll`): 43 achievements.
- **Sturmfront / Storm Front:** +60 % damage everywhere (campaigns before +50 %, world tour and boss rush +30 %); the hitbox stays 25 % larger
  (owner, 2026-12-28; `STORM_FRONT_DAMAGE`, plan 16). In the damage pool it was worth no more than two levels of *Wucht*, which cost about the same and
  have no drawback. Bots in the boss rush, seconds per fight: pass 1 42 → 36, pass 2 72 → 64.
- **Ocean on *Schwer*, a little harder** (owner, 2026-12-28; plan 06 §6.2). Its animals charge the special almost twice as often as the City's kills, and four fifths of
  the hits came from jelly bags alone. Now toxic drums throw rings of 8 (6) with one shot at the cloud (`ringAim`), every extra oil slick and every 4th other one comes as
  a jelly bag (`HARD_SWAP`), and all fire 11 % more often (`HARD_EASE`). *Normal*, world tour and boss rush stay.
- **Grollhorn:** the left wall no longer answers in phase 2 (owner, 2026-12-28; plan 22). One echo per blast in both phases, always from the right wall.
- **Phase 3 of three bosses** (owner, 2026-12-28: harmless, also on *Schwer*). Their attacks fell away with their parts and nothing new came. In every mode, weaker on *Normal*:
  - **Giant Combine:** its rings never aimed. Now fans of chaff at the cloud come in between (`DRUM_CHAFF`), and once the drum runs hot rows of bales with a marked gap.
  - **Bucket-Wheel Excavator:** the cab fires sooner and sends a second, slower volley (`CAB_SECOND`); every second time the wrecked wheel throws coal lumps, with its warning lamp.
  - **Light Eater:** the screen attacks sooner, and the torn cables take turns shooting three sparks at the cloud (`CABLE_GAP`), announced by a flash.
  - Bots standing still, hits per minute on *Schwer*: 4 → 31, 14 → 27, 14 → 34; on *Normal* 5 → 22, 12 → 17, 13 → 27.

## 0.13.2 – mid-bosses that hold out longer, three stronger clouds, coins and enemies stay in view

- **Settings → App:** *Was ist neu?* / *What's new?* below the update button opens the release notes of every version (owner, 2026-12-27). It is
  the same dialog as on the About page: in the app's language and offline, unlike a link to this file.
- **Coins and enemies stay in view** (owner, 2026-12-27; `keepInView`, `COIN_EDGE`). Outside the mine nothing held them at the sides: sway, the
  ocean's current, whirlwinds and starting places near the edge took plastic bags, gulls and the small fast enemies out of the field, some for good,
  and coins burst over the edge. Now an enemy keeps so far from the edge that its drawing and its whole sway fit, and coins stop 10 units before every edge.
  Enemies still come from below and leave at the top; cable cars and planes still cross the field, locusts and the dust devil still fly off at the end.
- **Achievements with steps** (`ACH_STEPS`; owner, 2026-12-27; plan 17): *Kartenkenner* and *Volles Blatt*, *Synergetiker* and *Perfekter Sturm*, *Zwischen den
  Fronten* and *Ruhe nach dem Sturm* are now one achievement with two steps each. Ids, dates and saves stay; every step counts one towards the clouds as before.
- **Dosenkrebs:** its shell loses one knock per 0.4 s at most (`CRAB.tap`, was 0.15; owner, 2026-12-27: the thundercell won in 19 s; plan 12). Fast
  clouds broke the can in under a second, so the crab took double damage for 65 % of the fight; now for about a third.
- **Sprengmeister:** the first charge of every fuse always goes off (`sparkGuarded`; owner, 2026-12-27: 18 s with the thundercell, and no charge ever
  went off; plan 12). Bolts always found the spark, and sending it back seven times took 84 % of its health. An iron ring now shows that the spark cannot be sent back yet.
- **Pechspinne, version 2** (owner, 2026-12-27; plan 22). Two threads across the whole field were torn by accident up to 36 times a minute. Now she plucks
  one thread: a row of pitch with a marked gap flies up, then its knot at the far end can be hit (`SPIDER.tap`: one knock per 0.3 s) and she falls. In phase 2 she
  climbs a marked line up to the cloud and hangs there until four knocks shake her off; every third time the wheel web rises. 4600 hit points (3800). The sticky threads are gone.
- **Grollhorn, version 2** (owner, 2026-12-27: too easy, almost never an echo; plan 22). Six hits silenced the echo, which bolts did on their own: 14 blasts and
  1 echo with the thundercell. Now every blast has an echo with a sound wave aimed at the cloud (`Wave`, no enemy shot, so nothing dissolves or slows it). Lured into the
  bell it chokes the horn (7 %, 2.4 s of double damage); otherwise 65 % of the damage gets through (`HORN.through`). 4300 hit points (3900).
- **Rainbow cloud stronger** (owner, 2026-12-27; plan 02 §8). Few enemies are wide enough for both beams, so it was one of the weakest clouds without a full build.
  Each beam deals 65 % (55 %; `BEAM_TWIN_SHARE`) and goes on through the first enemy at half its damage to the next target (`BEAM_THROUGH`), drawn thinner and
  paler; boss parts and lids stop it. *Prisma* and *Sprühbogen* go through too. Bots: waves 65 → 93, bosses 152 → 136 s with few cards.
- **Säurewolke:** every kill now splashes the enemies within 60 from the start: a drop's damage and one stack of *Zersetzt* (`SPLASH_BASE`; owner, 2026-12-27;
  plan 20). The card *Säurespritzer* makes it stronger: reach 75, 175 % and two stacks (`SPLASH_CARD`; was 70, 150 %, two), so it is worth as much as before.
  The burst's rim takes the colour of the *Zersetzt* ring; on light paper it was hard to see. The pearls deal 5 % more (`BEAD_SHARE` 0.42,
  was 0.4). Bots: waves without cards 68 → 81 (rain cloud 84).
- **Aurora cloud:** the curtain shines brighter on a target the longer it stays inside, up to 30 % more damage after 2 s, and fades as slowly outside (`SHINE_BONUS`,
  `SHINE_TIME`; the boss counts as one target; owner, 2026-12-28; plan 08 §8). It took longest against bosses, since its short curtain has to come close.
  Rays and a halo on the target show it. Bots: bosses 141 → 116 s with few cards, waves 105 → 109.
- **Prairie:** the aurora cloud's curtain shows its green and violet there too. It was still added to the paper as on dark ground, which made it nearly white.
- **Plan 22:** a playbook with what the mid-bosses have taught so far.

## 0.13.1 – a harder world tour, a shop that never runs dry, and Virga in clear salvos

- **World tour, lap 1 harder from world to world** (owner, 2026-12-27: it got too easy soon; plan 16). Only hit points used to rise,
  so the build outgrew the enemies and most fell before they fired. Now `TOUR_HP` ends at ×6.2 (was 4.2), the time between volleys
  falls to ×0.8 from world 3 on (`TOUR_FIRE`), the extra enemies of *Schwer* come from world 4 on (`TOUR_EXTRAS_FROM`, was lap 2), and
  mid-bosses take up to ×1.9 (`TOUR_MID_HP`, lap 2 on ×1.6 `LAP_MID_HP`). Boss hit points stay. Later laps start where lap 1 ends.
  Bots, twelve clouds, hits per minute in worlds 1–7 of lap 1: 36/22/25/14/18/15/11 before, 36/25/28/29/39/34/16 now; lap 2
  19/14/21/15/19/19/13 before, 36/23/32/23/31/32/20 now.
- **Überladung grows by five levels with every lap of the tour** (`overMax`; owner, 2026-12-27): 5 in lap 1, 10 in lap 2, … The boss rush keeps 5.
  A saved run keeps the levels its lap allows.
- **Swap cards** (owner, 2026-12-27): places of the shop that nothing fills any more hold random new cards in the tour and the rush. Tapping one asks
  which card of the build goes for it (`SwapPanel.vue`, `swappable`, `swap`); that one is sold as usual for half of what it cost. A
  locked new card without a place can be swapped in too.
- **Fixed:** an empty place of the shop said *Gekauft* / *Bought* though nothing had been bought there; it now says that nothing is left to offer.
- **Virga always fires in salvos** (owner, 2026-12-27, with a video: with *Hochdruck* and *Dichter Schleier* it looked like a steady stream; plan 19).
  The pause between two salvos is now never shorter than three gaps between drops (`VIRGA_PAUSE`); a higher fire rate shortens the pause
  first, then pause and gaps together. *Hochdruck* 3 and *Dichter Schleier* 2: pause 0.29 s (was 0.17), gap 0.10 s (was 0.13). As many drops as before.
- **Virga's damage −5 %** (drops 4.18, burst 1.425) and **Blutschnee's fire rate −5 %** with the same damage per second: each flake carries as much more (`FLAKE_INTERVAL_FACTOR`).
- **The prairie on *Schwer* is 5–10 % easier** (`HARD_EASE`; owner, 2026-12-27; plan 11): enemies 7 % fewer hit points and 8 % longer between
  volleys, boss and mid-bosses 8 % fewer hit points. *Normal*, *Einfach*, the tour and the rush are unchanged.
- **Schraubstock, phase 1:** every burst has one shot at the cloud. Its pairs passed left and right of the middle, so standing still was safe there.
- **Glutfuchs:** it sits longer (2.4 / 2 s, was 1.7 / 1.25), an empty stump puffs at most every 1.8 s (was 0.9), and its tail loses about a third fewer
  embers. More than half of its shots came from stumps hit by accident while dodging.
- **Fixed:** pale green dots stood still in the field (owner's screenshot): the rims of *Säureschauer* drops were only updated while the build had the card,
  so those on screen when a run ended stayed for the next run without it (or after selling the card).
- **GitHub Actions on Node.js 24** (2026-12-27): GitHub warned that `checkout` and `setup-node` still target the deprecated Node.js 20; the three
  Pages actions did too. Now `checkout` 7.0.1, `setup-node` 7.2.0, `configure-pages` 6.0.0, `upload-pages-artifact` 5.0.1 and
  `deploy-pages` 5.0.1, pinned by commit as before. The app itself is still built with Node.js 22.

## 0.13.0 – fourteen new mid-bosses, and which one comes is drawn; two new extra projectiles and a sun that aims

- **A second mid-boss for every campaign** (owner, 2026-12-26; plan 12): *Abrissbirne* (city), *Glutfuchs* (forest), *Lawinenkugel*
  (mountains), *Müllkrake* (ocean), *Sprengmeister* (mine), *Riesenrad* (night), *Vogelscheuche* (prairie). Two phases each, a way of
  their own to be beaten, own sprites (MIT), and everything but plain shots is announced first. Bots on *Schwer*: standing still
  gets hit 20–35 % of the time (the first seven 14–31 %); all twelve clouds beat every one of them, the rain cloud in 36–75 s.
- **A third mid-boss for every campaign** (owner, 2026-12-26; plan 12): *Schraubstock* (city), *Pechspinne* (forest), *Grollhorn*
  (mountains), *Dosenkrebs* (ocean), *Förderturm* (mine), *Neonschlange* (night), *Sämaschine* (prairie), on the same terms. Bots on *Schwer*:
  pressure 21–29 %; all twelve clouds beat every one of them, the rain cloud in 37–52 s. In `midbosses3.ts`.
- **Drawn at random** (owner, 2026-12-26), those never beaten first: on *Schwer* when a campaign starts; in the World Tour and the Boss Rush once per world, and the
  next two laps or passes bring the others. The draw is saved with the run (`RunState.mids`, `pastMids`); older saved runs keep their mid-bosses.
- Loading tip, Weather Guide, the static campaign pages, the playtest panel and `?mid=<id>` know all three mid-bosses of a campaign.
- **New achievement *Zwischen den Fronten* / *Between the Fronts*** (owner, 2026-12-26; plan 17): beat 14 different mid-bosses,
  no matter which. It shows its progress, and its details list all of them by campaign with a tick for those beaten; what an older save proves about the first seven counts (`seen.mids`, `oldMids`).
- **New achievement *Ruhe nach dem Sturm* / *Calm After the Storm*** (owner, 2026-12-26; plan 17): beat all 21. The details of both show
  the mid-bosses with their picture, grey while open. 42 achievements now, with the two below; the counts that unlock clouds stay.
- **Card and synergy collections split** (owner, 2026-12-27; plan 17): *Kartenkenner* / *Card Expert* and *Synergetiker* / *Synergist* now ask only
  for what the rain cloud and the seven campaign clouds can get (60 cards, 30 synergies), as the other four clouds are unlocked by
  achievements themselves. New *Volles Blatt* / *Full Deck* (all 76 cards) and *Perfekter Sturm* / *Perfect Storm* (all 46 synergies). Earned ones
  stay; the shop's detail card names the smaller achievement first, then the larger.
- **Fix – a part ended by the hit itself came back**: `hurt` wrote the hit points from before the hit over it. It showed on the
  *Pechspinne*'s torn threads, which went on catching lightning unseen; the parts of older mid-bosses go through the same line.
- **Sun Behind aims** (owner, 2026-12-27; plan 02 §5a): the beam turns to the nearest enemy or boss part and sweeps only while there is
  none; reach 240 / 330 / 440 instead of 110 / 170 / 170, level 3 also turns faster (it was weaker than level 2), 40 % damage a tick
  instead of 80 %. *Double Rainbow* now grows with the sun's level. The beam is drawn strong for most of its reach.
  Rain cloud, bots: +47 / 47 → +62 / 75 % (level 1 / 3).
- **Fix – High Pressure and Weather Front did nothing for the sun and the whirlwind**, though the cards say so: their ticks were fixed.
- **Two new extra projectiles** (owner, 2026-12-27): *Säureschauer* / *Acid Shower* (`acidShower`, bursts and corrodes, on bosses too) and
  *Trockenschauer* / *Dry Shower* (`dryShower`, pierces, chills, bursts on its way); not for the acid cloud and Virga, whose attacks they
  are. *Corroded* now wears off on every cloud (`fadeRot`). 76 cards.
- **Four synergies replaced** (owner, 2026-12-27): *Batteriesäure* for *Stromschlag* (thundercell), *Haboob* for *Gewitterböe* (gust cloud),
  *Ätzhagel* for *Saurer Niesel* (acid cloud), *Abendrot* for *Rostniesel* (rust cloud). Older saves drop the retired ones.
- Shared mid-boss helpers moved to `midkit.ts`; the new ones are in `midbosses2.ts` and `midDraw.ts`.
- **Fix – the Weather Guide listed cards a cloud never gets** (2026-12-27): *Hagelschauer* for the hail cloud, *Windhose* for the tornado cloud,
  *Säureschauer* for the acid cloud, *Trockenschauer* for Virga; it only looked at a card's cloud, not at its condition. In the app and on
  the static pages the list now comes from `cardsFor` (`cards.ts`), which follows the shop's rule.
- **Docs, guide and SEO checked** (2026-12-27): the shared picture says twelve clouds; the static guide explains mid-bosses, World Tour, Boss Rush and
  achievements; the campaign pages say that one of the three mid-bosses is drawn and show a picture for the web's knots and the horn's bell;
  the start page's text names the 21 mid-bosses; `x-default` on every page and in the sitemap. The build
  stops when an enemy has no picture there; `check-dist` guards the languages.

## 0.12.3 – the Garbage Maelstrom aims at the cloud; an easier Laser Show; fewer shots in the prairie and the starry night; a mid-boss's wave ends with it; the giant drill stays up longer

- **Garbage Maelstrom harder** (owner, 2026-12-26: far too easy on *Schwer*): nothing in the fight was aimed at the cloud and every
  ring had its gap right at it, so it could almost stand still. Now the knots also throw at the cloud (one shot, two on *Schwer*),
  the eye fires fans of three at it (every 3 s, 2 s on *Schwer*), the rings' gaps lie beside it, the pauses are a fifth shorter, and
  on *Schwer* the rings are denser (`PRESSURE`). Share of the time in which standing still gets hit: 4 → 15 % on *Normal*, 4 → 24 %
  on *Schwer* (the other bosses 9–49 % and 11–57 %). Hit points stay (plan 06).
- **Ocean: waves 2 and 3 fire a little more often** (`SECTION_TUNING`), so every part but the first wave has at least 10 % pressure.
- **Prairie: fewer shots** (owner, 2026-12-26): it fired a third more than the other worlds. From wave 3 on its enemies fire less
  often (`SECTION_TUNING`), and on *Schwer* the extra spray cans and every 3rd other one come as chaff swirls (`HARD_SWAP`). Bots,
  wave 5: 372 → 312 shots on *Normal*, 744 → 467 on *Schwer*; also in the World Tour (plan 11).
- **Laser Show easier** (owner, 2026-12-26): 1.8 s of warning instead of 1.4, beams at 0.75 rad/s instead of 0.9 (about 170° instead
  of 210°), and *Schwer* no longer speeds them up by a fifth. The grid's lines are marked for 1.4 s instead of 1.1 and come every
  3.6 s instead of 3.2. The cloud gets away at a third less speed on *Schwer* (plan 12).
- **Starry night: a few fewer shots** (owner, 2026-12-26): from wave 3 on its enemies fire less often (`SECTION_TUNING`). Bots, wave 5:
  278 → 255 on *Normal*, 652 → 601 on *Schwer* (plan 08).
- **A mid-boss's wave ends as soon as it is beaten** (owner, 2026-12-26): beetles, coal lumps, blast charges, bales and shots left
  on the field go with it (`finishMid`); before, the wave went on until the last of them was gone, and they could still hit.
  They pay no points, flowers bloom. Bosses always ended that way; a test covers all seven now.
- **Giant drill: three volleys before it sinks** (owner, 2026-12-26: it vanished too soon): up for 5 s instead of 3.6 s
  (`DRILL_UP`), with a third volley of three drill bits 1.4 s after the second. Under ground it is as short as before, so it can
  be hit for more of the fight. Bots: fight 37 → 34 s on *Normal*, 57 → 50 s on *Schwer*, about as many shots in all (plan 12).

## 0.12.2 – fixes for the boss rush and the records; fewer shots in the forest; lightning jumps between boss parts

- **Fix – locks were lost between two shops of the boss rush** (owner, 2026-12-21 and 2026-12-25): a fight starts without a
  shop, so its play field had an empty list of locked cards, and its win wrote that over the run's. The same after going on
  with a saved run. The run now keeps the locks itself and only a closing shop changes them (`gather`, `lockedCards`).
  A first fix of 2026-12-21 was pushed after its pull request had been merged and never reached `main`.
- **World tour, no loading screen between worlds** (owner, 2026-12-20; left behind on a branch in the same way): after a
  beaten boss or a finished lap the next world's shop opens at once, as in the boss rush. The next sprites are drawn
  meanwhile; the loading screen shows only if they are not ready 0.6 s after leaving the shop.
- **Fix – *Eisschlot* froze mid-bosses for good** (owner, 2026-12-20; left behind too): in the full funnel a mid-boss froze
  again the moment it thawed and never acted. Mid-bosses and their parts no longer freeze in it, and a stun no longer
  stops a mid-boss on its way in.
- **Boss rush: tougher mid-bosses from pass 2 on** (owner, 2026-12-25: they fell too fast): ×1.8 hit points on top of the
  pass (`RUSH_MID_HP`). In pass 1 they meet a build of a few cards, in pass 2 nearly the finished one. Bots, eight clouds
  with real shops: 16 → 26 s in pass 2 (pass 1: 26 s), 23 → 38 s in pass 3. Pass 1, the bosses and the world tour stay.
- **Boss rush: the Laser Show's beams turn as fast in every pass** (owner, 2026-12-25: far too fast in pass 2). The pass's
  pace (×1.2 in pass 2, up to ×1.6) also sped up their turning, 52°/s → 62°/s and up to 83°/s, and shortened their
  warning; no weather did. Warning, burning and turning now stay as in pass 1, only the pauses and the other attacks get
  faster. On Schwer in the campaigns nothing changes.
- **Virgawolke: the drops of a salvo fall one after another** instead of side by side (owner, 2026-12-25): 0.13 s apart
  (`VIRGA_GAP`), each from where the cloud is then. A higher fire rate shortens the pause between two salvos, not the gap
  between their drops (owner, 2026-12-26); only without any pause left, as in the downburst with *Hochdruck* 2 and *Dichter
  Schleier* 2, do they move closer together. Loading screen, pictogram and texts follow. Damage values unchanged; with
  unsteady aim −3 to +15 % on a single target, waves level (plan 19).
- **Forest on *Schwer*: a third fewer shots** (owner, 2026-12-26): ember sprites fired three quarters of all shots and *Schwer* added
  a third more of them. The extra ones now come as bark beetles, every 3rd other one as a bark beetle or glass shard
  (`HARD_SWAP`). Bots: wave 5 1047 → 716 shots, wave 2 406 → 217; also in later laps of the World Tour (plan 04).
- **Forest a little easier: flowers open sooner** (owner, 2026-12-26): bud 2 → 1 hit, bellflower 3 → 2, sunflower 8 → 5. They soak up
  fewer drops, so the shooters behind them fall sooner; bots count 35 % fewer enemy shots in wave 1 and 13 % fewer in wave 5, on
  Schwer 28 % fewer in wave 4 (plan 04).
- **Giant Combine, phase 2: gaps in the grain stream** (owner, 2026-12-26): the auger pours for 1 s, then stops for 0.4 s. The
  grains came 9 to 15 units apart, the cloud is 26 wide, and the pauses at the ends of a sweep fall outside the field: the
  upper half was closed after 5 to 6 s on every difficulty. The gaps are now about 68 units wide (plan 11).
- **Lightning jumps between boss parts** (owner, 2026-12-26): the chain lightning and *Wetterleuchten* took the whole boss as one
  target, so jumps and *Kettenblitz* did nothing against a boss alone. Now each part with hit points of its own is a target;
  zones that share hit points (Factory Stack) still count once. Bots, thundercell: bosses 144 → 125 s, with *Kettenblitz* 3
  137 → 118 s (rain cloud 81 s; plan 02).
- **Virgawolke: 10 % less reach** (owner, 2026-12-26): drops evaporate after 63 % of the field instead of 70 %, at bosses and in
  the downburst after 72 % instead of 80 %. Every boss can still be hit from the top edge; waves −1 % damage (plan 19).
- **Fix – the start page called a pass of the boss rush finished that was only reached** (owner, 2026-12-26; since 0.8.0):
  "Durchgang 2 geschafft" for a cloud that had got to fight 6 of pass 2. The start page and the choice of clouds now show
  the same record in the same words (`runRecord.ts`); a pass or lap is called finished only if it was the furthest point.
  - The save counts finished passes (`RushRecord.passes`); older records count as pass n − 1, or 1 with a first full pass.
  - **Fix – *Zweiter Durchgang*** was not earned by whoever finished pass 2 and stopped there; it came only in pass 3.
  - World tour: after lap 1 both places show how far lap 2 and later got, not only "Weltreise geschafft".
  - In the choice of clouds the record, points and fastest pass each have a line of their own.
- **Small phones** (owner, 2026-12-26): the start button of the loading screen stays on the screen below 380 px width or 700 px
  height, under each of the 113 tips (measured from 320 × 568 on, de and en); it was cut off at 320 × 640. Long cloud names
  such as *Regenbogenwolke* no longer stick out of their tile: less padding at the sides, a slightly smaller name.
- **Shop at 320 px** (owner, 2026-12-25): *Nächster Abschnitt* no longer sticks out of the screen, both buttons share the
  width; a rarity's name sits between the round lock and info buttons, a little smaller on narrow tiles, instead of under
  them; the short text of *Zerfressen* fits its tile.

## 0.12.1 – the shop says what is still missing for the collections; every cloud's own attack while loading

- **Fix – the boss rush was stuck after its first boss** (fight 8, owner, 2026-12-25): "Weiter" opened the shop, but the
  campaign's win screen lay over it, because a beaten boss leaves the world "won" and the shop shows only when "cleared".
  The same after fight 14 on the way to the next pass. The checkpoint was saved all along.
- **Fix – a mid-boss could be pushed out of the field** (a tester, 2026-12-25): the gust cloud's Orkan blew the bark-beetle
  queen below the edge, where nothing hits her and from where she never returned in phase 1, so the run was stuck. The same
  with the tornado cloud's *Wasserhose* and, held at the edge, the swirl cloud's *Eiswirbel*; the giant drill was moved
  too. Mid-bosses and their parts now keep their place like bosses (`anchored`); damage and effects stay.
- **Schwer: fewer enemy shots** (a tester and the owner, 2026-12-25: the screen was flooded). Enemies fire a quarter more
  often than on Normal instead of half again (`HARD.fire` 0.65 → 0.8), and every 3rd instead of every 2nd small enemy brings a
  second one (`HARD.extraEvery`). Shots on screen with a rain cloud, all campaigns: a quarter fewer on average, still
  about 1.8 times Normal. A wave's coins stay the same (they are a fixed budget). In the world tour from
  lap 2 only the fewer extra enemies apply; its fire rate has a curve of its own and did not change (corrected in 0.12.2).
- **Rostwolke weaker in defence** (owner, 2026-12-25: with a high fire rate it wiped nearly all enemy shots). A shot now
  counts a hit at most every 0.4 s towards dissolving (`RUST_GAP`), and after 2.5 s the rust flakes off and the shot flies
  on at full speed, instead of vanishing after 3 s. Damage and stages unchanged. Bots with *Hochdruck* 3 and *Wucht* 2:
  shots removed 71 % → 34 % in waves, 63 % → 14 % at bosses; hits a minute 2.5 → 7.2 and 4.8 → 10.1 (rain cloud 13.1
  and 10.7).
- **Säurewolke: an acid store** (owner, 2026-12-25). Every pearl dissolved a shot, so fire rate wiped the field, while in
  waves the pearls were spent on shots instead of enemies. The acid now dissolves 2 shots at once and refills by one a second
  (`ACID_STORE`, `ACID_REFILL`); when it is empty the pearls fly through shots. Two dots over the cloud show it. *Zerfressen*
  also refills it 50 % faster (`EAT_REFILL`). Bots with *Hochdruck* 3 and *Wucht* 2: shots removed 75 % → 29 % in waves,
  66 % → 41 % at bosses; hits a minute 3.5 → 17.1 and 4.5 → 6.9; damage in waves 0.85 → 1.00 of the rain cloud.
- **Virgawolke rebuilt** (owner and a tester, 2026-12-25; plan 19, Fassung 2). Its rain ended at half the field and did
  nothing below, so from the top of the field it did 40 % less than the rain cloud to bosses. Now a salvo of 3 big drops
  every 1.1 s: they pierce everything, lose size and force on the way and evaporate at 70 % of the field (80 % at bosses) in
  a small round burst that leaves cold air. *Trockene Fallböe*: 2 drops more per salvo, bursts 60 % wider; the stop and the
  cold air across the field stay. As strong as the rain cloud on single targets and bosses, near and far.
  - The cold layer is drawn as hatched puffs with frost stars instead of outlined capsules (`drawCold`).
  - Cards: *Dichter Schleier* +1 drop per salvo; *Feuchte Luft unten* also widens the burst by 15 %; *Verdunstungskälte*
    1.5 % per big drop (there are far fewer); *Feuchte Schicht*: drops fall on after their burst over wet enemies.
    *Rückenwind* keeps Virga's momentum 2.5 s and counts each hit four times, else it was lost between two salvos.
  - The attack on the loading screen and the card pictogram follow.
- **Loading screen:** the cloud shows its own attack instead of the same fine rain for all twelve (owner, 2026-12-24):
  drops, chain lightning, the rainbow's two beams, hail, swirl rings, gusts, the light curtain, the growing funnel, blood
  flakes, virga with its cold air, etching pearls on their thread, rust drops (`CloudAttack.vue`, `cloudAttacks.ts`).
  Moved by CSS only; a still picture with reduced motion, fainter lightning with reduced flashing.
- Mountains: an arrow at the edge shows which side a gondola or cable car cabin comes from, one second ahead with its
  cable, like the crop duster of the prairie (owner, 2026-12-25).
- Achievements: a key achievement is marked ("Schlüssel: …", coloured frame, the line in its details) only until its cloud is
  unlocked, by the key or by the number of achievements (owner, 2026-12-25). The achievement itself stays in the list.
- Pause menu and the end of a run: all buttons have the same width (owner, 2026-12-25).
- *Hochdruck*: the text now fits the tornado cloud too – there it makes the funnel grow faster, not hit more often
  (owner, 2026-12-25). Text only.
- The shop's detail card says whether the card still counts for *Kartenkenner* and each of its synergies for
  *Synergetiker*, with the progress (owner, 2026-12-24). Nothing is shown once the achievement is earned, for Überladung
  cards and in test runs, which do not count.

## 0.12.0 – a new cloud: the Rostwolke; shorter boss fights; new achievements; a weaker tornado cloud

- **Rostwolke** (owner, 2026-12-24; plan 21): the Säurewolke's first version (0.11.0) is back as a cloud of its own, the
  twelfth. The Säurewolke stays as rebuilt in 0.11.1.
  - *Rosttropfen*: one drop a volley, 35 % larger and 25 % faster than the rain cloud's. It flies on through enemy shots,
    slows them and gains a stage each time (+40 % damage, up to 4; from copper over orange and rust red to dark red, a little larger each time).
  - Slowed shots no longer clog the field: they keep at least half their speed (was 35 %), the third hit dissolves them,
    and they are gone 3 s after the first hit. They turn a dull rust brown with a copper rim that fades.
  - Special *Rostnebel*: 4 s in which every enemy shot flies at half speed (not on top of the rust), two more drops fall
    and every drop starts with 2 stages.
  - Cards: *Weite Tropfen*, *Tiefer Rost*, *Durchgerostet*, *Rostspritzer*. Synergies: *Rostniesel*, *Festgerostet*,
    *Galvanik*, *Rostbad*. All have ids of their own.
  - Unlocked by the new key achievement *Rostschutz* (beat the bosses of 3 campaigns with the Säurewolke, not on
    *Einfach*; counts retroactively) or by 30 achievements.
  - New sprites `rustCloud` (seed 234) and `rustDrop` (seed 232), glyph `rdrop`. Bots: 0.99 of the rain cloud (0.86 on single targets, 1.12 on waves).
- **The Säurewolke and the Rostwolke look like themselves** (owner, 2026-12-24: compared with the rain cloud their attacks
  and specials were not distinct enough; no numbers changed):
  - *Säurenebel* and *Rostnebel* are now visible fog: green puffs with bubbles rise from the bottom, brown ones with
    flakes sink from the top, behind enemies and shots (sprite `fogPuff`, seed 235; still with reduced motion).
  - The boss wears its *Zersetzt* stacks as a green ring round the part hit last.
  - *Ätzperlen* are drawn larger and pull a fine thread of acid.
  - *Rosttropfen* are jagged clots with trailing flakes instead of rain drops; in *Rostnebel* every enemy shot turns rust
    brown. Green now belongs to the Säurewolke alone.
  - Contrast checked in all seven campaigns, attack and special: pearls, clots, rings and the enemy shots inside the fogs
    now reach at least 3:1 against the paper (pearls and rings had 1.0–1.3 on light paper, dark clots 1.0–1.6 on dark).
    Pearls and clots get a contrasting rim; on light paper pearls and rings are dark green, which also sets them apart from
    the prairie's green spray; every enemy shot gets a rim in both fogs; fogs, bubbles and flakes are fainter.
- **Open-pit mine:** the orange enemy shots get a thin pale rim (owner, 2026-12-24): on the mid-brown paper their own
  contrast was about 1.1:1. Looks only, for every cloud.
- **Zersetzt rings:** drawn as short polylines, so phones no longer show stray lines to the field's corner (owner,
  2026-12-24).
- **Two new achievements** (owner, 2026-12-24), 38 in all with *Rostschutz* and the Rostwolke's mastery: *Kein Taler verloren* – win a campaign from wave 1 without
  losing a coin; *Reine Luft* – win a campaign from wave 1 without letting an enemy of its waves get away. Neither counts
  on *Einfach*; for *Reine Luft* flowers, animals, moths, the hard-only enemies (some shrug off whole kinds of shots),
  blast charges and stubble fires (they go off on their own after 1–2 s) and thrown coal lumps do not count, nor the
  boss and mid-boss fights. The simulation counts faded coins and escaped enemies per world, the play field adds them up
  over the run. A new run (*Nochmal*) now also starts its achievement tracking from nothing
  (cards bought for *Sparfuchs* used to carry over).
- **Tornado cloud: 10 % less damage** (owner, 2026-12-24: growing and shrinking fit, the damage was a little too
  high). The funnel deals 4.5 / 7.2 / 11.7 / 16.2 drops a second at stages 0–3 (was 5 / 8 / 13 / 18). Bots: balance
  index 2.17 → 2.02 (single target −10 %, waves −3 %); the target is now 2.0.
- **Shorter boss fights** (owner, 2026-12-24: bosses had too many hit points for the damage, fights lasted too long).
  Bot runs (rain cloud, a typical build for the point of the run, perfect aim, never hit; players need roughly twice
  as long) before → after:
  - World tour lap 1: boss hit points rise to ×2.4 instead of ×3.6 (`TOUR_BOSS_HP` 1, 1.15, 1.35, 1.6, 1.85, 2.1, 2.4);
    late bosses 60–80 s → 45–56 s.
  - World tour from lap 2: boss hit points ×1.15 per lap instead of ×1.3 (`LAP_BOSS_HP`); bosses 90–153 s → 57–76 s.
  - Boss rush: every boss and mid-boss 80 % of its hit points (`RUSH_BOSS_HP`), the growth per pass stays; bosses of
    pass 1 30–65 s → 25–57 s, mid-bosses about 30 s → 27 s.
  - Garbage Maelstrom: a quarter fewer hit points (knots 1500, deep knots 1900, eye 3000; 11 300 instead of 15 000), it
    took about 1.5 times as long as the other bosses (campaign without cards 188 s → 129 s, others 106–124 s).
- **Weather Guide and search pages:** the chosen cloud's weapon and special are explained in words, in the app and on each
  cloud's static page. The static guide now also has *Zersetzt* and the *Wut* gauge, the start page's text says twelve
  clouds (was eight) and names the World Tour, the Boss Rush and the achievements. Every cloud page has a description
  of its own; descriptions are cut between words. `check-dist` checks that the start page names every cloud.
- **Privacy page:** names achievements, records and saved runs among what is stored on the device (owner, 2026-12-24).
- Another slow test (the fire of three *Schwer* sections, about 3 s) gets 30 s as well.

## 0.11.1 – fix: the Laser Show no longer stops the world tour; a new Säurewolke; a stronger hail cloud; fewer achievements needed for the new clouds

- The night's mid-boss wave (*Lasershow*) has no stars, but the section's constellation art was still drawn: its lines
  pointed at stars that did not exist, and the error in every frame stopped the game in the world tour (owner,
  2026-12-23). A world without stars now draws no constellation at all. The same wave on *Schwer* goes through the same
  code and is fixed with it.
- Hail cloud a little stronger (owner, 2026-12-23):
  - **Fire rate +10 %** (a volley every 0.41 s instead of 0.45 s); the bots now put it at 1.08 of the rain cloud (0.98).
  - **The stones of a volley keep their gap:** each stone had its own sideways jitter and scatter angle, so in motion they
    crossed and lay inside each other. Now one offset, lag and angle hold for the whole volley, and the gap is 18 (the
    drawn stone is about 14 wide; the rain's 14 let them touch).
  - **Graupel** shatters on the **first** hit and the stone flies on; on its last hit, after every pass-through, it
    almost never happened.
  - **Eisregen** replaces *Hagelschauer* for the hail cloud (more hail on the hail cloud made no sense): every 2 s a
    wide fan of 5 small ice pellets that chill what they hit (level 2: 7 pellets, level 3: every 1.5 s). Hagelschauer
    stays for every other cloud; one already taken in a run keeps working.
- **Säurewolke rebuilt** (owner, 2026-12-23: too close to the rain cloud, and the slowed shots clogged the field; plan 20,
  Fassung 2, variant B with the splash of variant A as a card):
  - **Ätzperlen** replace the Ätztropfen: a narrow, fast stream of small pearls (a volley every half drop rhythm, 0.4 of a
    drop each). Every hit lays **Zersetzt**: up to 5 stacks, each **+8 % damage from every source** and 6 % slower
    fire; 4 s without a hit and the stacks are gone. A dying enemy passes half its stacks (rounded up) to its two
    nearest neighbours. The boss keeps its own stacks for all its parts.
  - A pearl that meets an enemy shot **dissolves it** and is used up. No more slowed shots, green rims or stages.
  - **Säurenebel**: every enemy on screen and the boss at the most stacks at once; they do not wear off while it lasts.
  - Cards: *Große Perlen* (40 % bigger pearls), *Konzentrat* (+2 most stacks, level 2: +4), *Zerfressen* (a pearl flies
    on after dissolving a shot), *Säurespritzer* (every kill splashes damage and 2 stacks on enemies within 70).
    Synergies: *Saurer Niesel* (the drizzle corrodes), *Saure Kälte* (2 stacks a hit on chilled enemies),
    *Elektrolyse* (sparks corrode), *Säurebad* (12 % a stack on wet enemies). The card ids stay, so saves and runs keep
    them.
  - Green rings round corroded enemies, one piece per stack; a green burst for Säurespritzer; new pearl sprite
    (`acidBead`, seed 233) and glyph; *Zersetzt* in the Weather Guide's statuses once the cloud is unlocked.
  - The bots put it at 0.97 of the rain cloud: 1.11 on single targets (bosses, elites), 0.83 on waves.
- A slow test (every wave with hard-only enemies, about 4 s) gets 30 s, so it no longer times out on a busy runner.
- Achievements (owner, 2026-12-23): *Wetterkundler* (open every Weather Guide section) is gone, 34 achievements remain.
  In return the new clouds need fewer: Blutschnee 12 (was 14), Virga 18 (was 20), the Säurewolke 24 (was 26); the key
  achievements are unchanged. A *Wetterkundler* already earned stays in the save but no longer counts; clouds already
  unlocked stay unlocked.

## 0.11.0 – achievements and three new clouds: Blutschnee, Virga and the Säurewolke

- Achievements (owner, 2026-12-22, plan 17): 35 goals in five groups (campaign, cloud mastery, runs, skill,
  collecting), all visible with their progress on a new *Erfolge* page reached from the start page, and the mastery
  album (campaigns × clouds). They count retroactively: the first start after the update checks the old save once and
  says how many were already earned. A new achievement shows as a strip on the end-of-run screen. Save version 3
  (achievements, what was seen in shop, synergies, weathers and the Weather Guide).
- Unlocking (route C): Blutschnee by *Im Blut* or 14 achievements, Virga by *Unterwegs* or 20, the Säurewolke by
  *Hart gesotten* or 26. The cloud choice shows both ways with the nearer one in bold.
- **Blutschneewolke** (plan 18): *Blutflocken*, three small fast flakes in a narrow fan, five-armed with a red core.
  Kills, elites, boss parts and phases fill the **rage** (0–100, three stages *Gereizt*, *Wütend*, *Raserei*: faster
  fire, pierce from stage 2, less damage per flake); it decays after 2 s without gain. Hits lay *Schliff*, a damage
  over time shown as red scratches. Special *Rote Lawine*: 4 s of *Raserei*, then the Schliff bursts. The cloud turns
  redder with each stage; a rage gauge sits in the HUD.
- **Virgawolke** (plan 19): *Fallstreifen*, dense rain in four streaks that only reaches half the field (60 % in boss
  fights) and evaporates into a **cold layer** that chills and slows enemies passing through. Special *Trockene
  Fallböe*: a downburst that pushes, chills and leaves a wide cold layer.
- **Säurewolke** (plan 20): *Ätztropfen* that slow the enemy shots they pass through and gain a stage each time (green,
  yellow, orange, red-orange; up to 4), dealing more damage. Slowed shots get a green rim. Special *Säurenebel*.
- 12 new cards (4 per cloud) and 12 new synergies with the base weapons.
- Bot runs: Blutschnee first measured twice the rain cloud (the bots keep the rage up, pierce runs through whole
  columns): rage rate +15/30/45 %, pierce +1 from *Wütend*, Schliff 0.1 per stack and second, flakes 0.3 of a drop
  (index 1.2). Virga's drops 0.35 of a rain drop (1.18, nothing beyond half the field). The Säurewolke 1.0.
- Weather Guide: the new clouds, their cards, the rage gauge and an achievements section; a loading-screen tip on
  achievements.

## 0.10.0 – run balance: card places, selling, bonus pools and a gentler curve for the world tour and the boss rush

- Run rules (owner, 2026-12-21, plan 16; the campaigns are unchanged): the thunder cell and full builds melted the
  tour from world 2 or 3 of lap 1. In the tour and the rush now:
  - **Card places:** a card takes one place at any level (*Überladung* none). Tour 5, +1 per beaten boss, +1 per
    further lap; rush 4, +1 per fight, up to 10. With every place taken the shop offers only levels of owned cards and
    *Überladung*; the purse shows *Kartenplätze*.
  - **Selling:** *Meine Upgrades* sells a card for half of what its levels cost and frees its place.
  - **Prices:** level 2 costs ×1.5, level 3 ×2.
  - **Bonus pools:** *Dicke Tropfen*, *Sturmfront* and *Überladung* add up to one damage bonus, *Starkregen*,
    *Dauerregen* and *Überladung* to one rate bonus, *Schwüle Luft* and *Überladung* to one charge bonus, instead of
    multiplying; the shop shows the run values.
  - *Rückenwind* up to +30 % / +50 %, *Überschlag* keeps 75 % per jump, sparks carry half the hit and only a bolt's
    first hit sets one off.
  - **Coins:** waves 50, elites 15, tour bosses 80; coins left at the end count 10 points each.
  - Tour lap 1 health rises to ×4.2 (bosses ×3.6) by world 7, later laps go on from there; rush bosses ×1.5 per pass
    again; the tornado's funnel no longer deals less to rush bosses.
- *Überladung*: at most 5 levels per card, +4 % damage / +3 % rate / +5 % charge per level; *Glanz* is gone. Levels
  over the cap or of *Glanz* in a checkpoint are paid back in coins.
- *Hochspannung* (all modes): sparks jump on once more instead of as often as the chain lightning.
- *Rüttelplatte* (owner): the quake ring's gap opens well inside the field at the cloud's height, 120 px wide, taking
  turns left and right of the middle; it used to open at the field's edge or beyond.

## 0.9.0 – hard-only enemies: two of their own per campaign on Schwer and in the world tour from lap 2

- Hard-only enemies (owner, 2026-12-20, plan 15): every campaign gets two enemies of its own that only come on *Schwer*
  and in the world tour from lap 2, each with a new mechanic – City: *Smog-Ampel* (red light stops every enemy shot,
  then they fly on 20 % faster), *Laubbläser-Drohne* (a blowing cone that pushes the cloud and turns its drops aside);
  Forest: *Dornenranke* (vines that grow towards the cloud, stand as walls and swallow drops), *Zunderschwamm* (sets
  buds on fire, burning buds shoot flames and spread); Mountains: *Eisspiegel* (reflects drops off its mirror face),
  *Raureif-Geist* (frost trail the cloud slides on, ice needle crosses); Ocean: *Vollgesogener Schwamm* (soaks up drops
  and bursts into a ring), *Treibmine* (chained mine with a trigger ring, bursts into shots and an oil slick); Mine:
  *Rüttelplatte* (quake rings with a gap that changes sides), *Grubenlore* (rails across the field, carts down the lit
  branch throw coal); Starry night: *Feuerwerksbatterie* (rockets burst into sideways sparks at the cloud's height),
  *Bewegungsmelder* (fast flight in its cone turns the light on and draws a line of shots); Prairie:
  *Heuschreckenschwarm* (follows the cloud's path with a lag and dashes), *Staubteufel* (catches enemy shots and flings
  them back together).
- They replace extra enemies from wave 2 on (one in waves 2–3, two in wave 4, three in wave 5), never two of a kind at
  once, pay points but no coins, and are not pushed by Orkan, the ring, the twister, the funnel or gust shots. Every
  attack is telegraphed.
- New sprites (MIT) for all of them; loading-screen tips (only on *Schwer* / tour lap 2+), the guide lists them per
  campaign under *Nur auf „Schwer“*, run stats name vines, quakes and carts as causes.
- Test aid: `?debug=1&foe=<kind>` adds a foe to any wave.

## 0.8.1 – hotfix: boss rush balance and start in the shop, no loading screen between rush fights, tour bosses pay 100 coins, every card in every campaign, mid-boss tuning, more loading screen tips, Clear-Cutter flame and phone streak fixes

- Boss rush start (owner): the rush starts in the shop with 120 coins, two free rerolls and a sure rare card, instead of
  a first draft of three free cards and 40 coins.
- Boss rush, no loading screen between fights (owner, 2026-12-20): after a fight the shop opens straight away while the
  next world's sprites are drawn in the background; the loading screen only shows if they are not ready 0.6 s after
  *Zum Kampf*. Enter on a loading screen only starts the run now (it also closed a run's opening shop).
- Boss rush balance (owner, after a video of pass 3 with an empty shop): boss hit points double per pass (×2, ×4, ×8, …
  instead of ×1.5, ×2.25, +50 %); fight rewards ×0.75 in pass 2 and ×0.5 from pass 3; one weather modifier per fight
  in pass 2, two from pass 3 (without *Sauerregen* and *Goldregen*); the tornado cloud's funnel deals 20 % less to
  bosses and mid-bosses in the rush. *Überladung* comes to the rush too, and in both modes it now fills the shop as
  soon as fewer ordinary cards are left than places – no empty tiles.
- World tour (owner, 2026-12-20): every boss pays 100 coins (it left none before).
- Every card in every campaign (owner, 2026-12-20): the forest and the ocean offer the lightning cards (*Wetterleuchten*,
  *Elektrisiert*) and the starry night *Sonne im Rücken*; the campaign texts and the guide no longer say otherwise.
- Mid-boss tuning (owner, 2026-12-20): every mid-boss shrugs off hits until it has reached its starting place. Bark
  beetle queen: her resin flies almost to the top edge. Snow groomer: walls every 4 s in phase 1 (was 8 s), 20 % more
  room between the two walls of phase 2. Giant drill: back up much sooner (0.5 s / 0.3 s underground, 1 s dust ring),
  a third drill bit straight at the cloud, and it no longer stands still after turning to phase 2. Laser Show: its
  beams turn about 210° (was 100°), and the night's mid-boss wave shows no constellation.
- Loading screen tips (owner, 2026-12-20): besides the section's enemies and the boss they now tell of the mid-boss
  (in the tour and the rush), of what a boss sends (pipe drones, hay bales), of the moths with their lamps, of each
  level's features (thirsty flowers, ice shells, animals in need, the sea's shadow and current, pit gusts,
  constellations, being spotted, dust fronts) and the run's weather, plus three general hints (locking cards,
  synergies, the special). Every enemy has a name and a tip now (the run statistics showed raw ids for some). The
  campaign guide pages list the mid-boss with its parts and the features; the moths were listed under the prairie.
- Fix (owner's report): beating the Clear-Cutter could still end the run – its burner flame kept burning through the
  boss's collapse. The flame now goes out when it falls, and nothing can hit the cloud while any boss collapses.
- Fix (owner's video): on some phones long dark streaks ran from the Smoke Dragon's throat and from the maelstrom's oil
  rings to the field's top-left corner. Those arcs were drawn as a start point plus Pixi's arc, which adds the start
  point again; the stroke over the repeated point got NaN corners that such GPUs draw towards the origin. Arcs are now
  drawn as short straight pieces from one start point (`arcPath`).

## 0.8.0 – world tour and boss rush, mid-bosses on Schwer, stronger tornado funnel, Schwer enemies 15 % less health

- World tour (owner; plan 13): a new mode, open once every campaign's boss has fallen. One run through all seven
  worlds in campaign order, each a stage of waves 2 and 4, the mid-boss, wave 5 and the boss, with a shop after every
  step and a sure epic card at every world change; cards, coins, points and the special's charge carry over. One
  difficulty of its own that rises along the tour. Beating the Giant Combine ends lap 1 (*Weltreise geschafft*);
  *Weiter* starts lap 2, 3, … – tougher enemies and bosses, more fire, the *Schwer* extra enemies, more points, and one
  (from lap 3 two) weather modifier per world: Nebelbank, Föhnsturm, Hitzeglocke, Sauerregen, Smogdecke,
  Gewitterfront, Kältewelle, Goldregen. Cards a world forbids sleep there (greyed in *Meine Upgrades*); when every
  card is maxed, four *Überladung* cards can be bought without end. Enemy cap 36 in the laps with extra enemies.
- Boss rush (owner; plan 14): a second new mode, open with the tour. A draft of three cards (one a sure rare) and 40
  coins, then the seven mid-bosses and the seven bosses one after another with a shop between the fights; 30 / 60
  coins per mid-boss / boss and a time bonus of 20 points per second under par (45 s / 110 s). Whoever beats all of
  them gets the next pass with the same build: more boss health, faster bosses and shots, tougher minions.
- Start page (owner): *Spielen* is now *Kampagnen*; under it *Weltreise* and *Bosskampf* side by side, with the best
  record or, while locked, how many bosses have fallen.
- Both modes: a checkpoint after every shop (*Fortsetzen* on the start page; save version 2), records per cloud
  on the start page and in the cloud choice, a share text, the Playtest panel with mode, start world / fight and lap / pass
  (`?mods=` forces modifiers), the Weather Guide and the static hub page explain them.
- Mid-bosses (owner; plan 12): on *Schwer* every campaign has a mid-boss wave of its own between waves 3 and 4 – after
  wave 3's shop, with its own shop after it (*Zwischenboss besiegt*); the HUD says *Zwischenboss* instead of the wave.
  (A first draft brought it at the end of wave 3 on *Normal* too.) **Stauwurm** (city: a bus with armoured cars in tow, honk rings, cars
  that break loose), **Borkenkäfer-Königin** (forest: egg clutches that hatch, arcing resin, a dive up a marked lane),
  **Pistenwalze** (mountains: walls of black snow with a gap), **Geisternetz** (ocean: armoured while its buoys hold
  it, fishing lines, a spinning spiral), **Riesenbohrer** (mine: digs, breaks through where a dust ring marks it, blast
  charges), **Lasershow** (night: sweeping beams, a grid of lines through the cloud) and **Ballenpresse** (prairie: bales
  as cover, burning bales). Every line or lane is announced before it hurts; the HUD shows its health with the phase
  mark and its name, a banner names it as it comes. Beaten: 1500 points, 30 coins, and a rare card is sure in its shop.
  On *Schwer* it has `HARD.bossHp` times the hit points and runs faster, like a boss.
- Tornado cloud, stronger funnel (owner): the lowest stage is now as strong as the second was – 36 % of the field
  long, 1.3 cloud widths, 5 dps; the damage of the other stages is scaled by the same 5/3 (now 5 / 8 / 13 / 18 dps,
  was 3 / 5 / 8 / 11), their length and width spread evenly up to the unchanged stage 3 (only Supercell reaches the
  ground). Moving costs a stage every 0.7 s instead of 0.5 s (Momentum: 1.25 s instead of 0.9 s, card text updated).
  The balance index rises from 1.35 to 2.2 of the rain cloud.
- Schwer (owner): ordinary enemies have 15 % fewer hit points again (`HARD.hp` 1.4 → 1.19) – with the 15 % more
  normal enemies it had become too much. Bosses and mid-bosses keep their factor.

## 0.7.7 – hotfix: funnel gauge for the tornado cloud, 15 % more normal enemies on Schwer

- Schwer, more enemies (owner): besides every second small enemy, 15 % of the normal enemies now come with a second
  one, a moment later and from the other side (`HARD.normalExtra`, `isNormal` in `waves.ts`). Normal is every regular
  enemy that is not small – the sturdier flyers, burst charges, splitting sacks, stubble fires – but no flower, elite,
  ground unit, cable car, conveyor or flung coal lump. The extras are spread evenly over a wave (rounded): +15.0 %
  over all campaigns, every campaign gets its share (Prairie 122 → 140, City 70 → 81, …). The difficulty texts say
  "mehr Gegner".
- Tornado cloud, funnel gauge (owner): the HUD shows the funnel under the coins – a funnel sign, the word *Rüssel* and
  one segment per stage, each a little wider like the funnel (`twisterLevel` in `sim.ts`). Standing still fills the
  next segment towards the next stage; moving drains the top one in yellow and it is empty just as the funnel shrinks
  a stage (`twisterHold`); a stage Momentum keeps stays full, Supercell fills all three. The Weather Guide (in the app
  once the tornado cloud is unlocked, and the static guide) explains it under *Am Bildschirmrand*. Tests follow the
  hold and the gauge through growing and shrinking. (The first try, a bare bar along the top edge, did not say what
  it stood for.)

## 0.7.6 – hotfix: tornado funnel grows sooner and stays big after Supercell, camera cutouts, difficulty on the cloud choice, locked cards stay in a full shop, hatched difficulty badges, clearer modifier signs, Weather Guide back-to-top, soft aurora veil

- Polarlichtwolke's sprite (owner; cloud choice, unlock, play field): a soft light veil hangs from the flat cloud –
  narrow at the cloud, widening, green turning violet, fading out before the cloud tile's crop – instead of seven hard
  wavy lines; a deeper crossing pencil gives it contrast on the light menus. The card pictogram keeps its curtain.
- Wetterkunde (owner): no gap above the sticky chip row while scrolling – the page's top padding let the content
  show through above it; a round "Nach oben" button appears bottom right once the reader has scrolled down.
- Modifier signs (owner): *Öfter* is a clean clockwise circle arrow whose head – a filled triangle set across the
  arc's end – points on along it (the outer tip was turned the wrong way, and then the inner arm of a chevron head lay
  on the arc); the two chevrons of *Schneller* sit inside the disc with room to its rim (the left one
  touched it). Both show on the cards, in the shop, the statistics and the Weather Guide, static pages included.
- Difficulty badges and slider in the game's coloured-pencil hatching (owner): the badges are hatched discs in the
  level's colour with a rough graphite outline and a graphite sign (`difficultyIcon` in `cardIcons.ts`), in two
  drawings – a coarser one for 14–20 px (HUD, the campaign cards' rows), a finer one from 24 px (slider thumb, cloud
  cards). The slider's track is a hatched strip (`hatchStrip`) with a graphite edge, grey under and the level's colour
  up to the thumb. The pencil filters (`IconDefs.vue`) now sit once in `App.vue` instead of in the play field and the
  Weather Guide.
- Difficulty badges, contrast (owner: the small Schwer badge was hard to read): the disc is filled with the level's
  colour and hatched over in its darker pencil, the sign is cut out in paper colour with a graphite edge. Sign against
  disc 4.7–6.0:1 in the light theme, 5.7–7.1:1 in the dark one (graphite on the light hatching was far less). The
  slider's coloured part sits on paper tinted with its colour, so it stands out from the grey part.
- Cloud choice (owner): the difficulty slider stands above the clouds too, so the level can still be changed after
  the campaign is picked. The slider is its own component now (`DifficultySlider.vue`), shared by both screens.
- Shop (owner): a locked new projectile type is no longer dropped when the projectile slots are full. It keeps its
  place and lock and says *Geschoss-Plätze voll*; once Weather Front opens a slot it can be bought (until now it
  vanished at the next reroll or shop).
- Tornado cloud (owner): the funnel grows about 30 % sooner (stages after 0.55 / 1.4 / 2.4 s of standing still, was
  0.8 / 2 / 3.5 s), and after Supercell it stays at stage 3 until the cloud moves (before, it fell back to the stage it
  had before the special). Balance index 1.26 → 1.35; the balance test holds it at 1.35.
- Camera cutouts (owner: the shop was cut by the punch hole of a Galaxy S21 FE): the app runs full screen, so the
  overlays (pause, shop, hit, win), the upgrades and statistics panels, the HUD, the pause and the special button keep
  clear of `env(safe-area-inset-*)`.

## 0.7.5 – hotfix: harder Schwer, Factory Stack phase 3, special button runs down, sharing with the difficulty, whole coins on Einfach, icons in the menus, a tidier start page, docs, SEO, licences and privacy checked

- Licence and privacy check: the repository had no `LICENSE` although app and `package.json` say MIT – added
  (© 2026 Stefan Niedermaier). The bundle drops the packages' licence comments, so the build now writes
  `licences.txt` (`scripts/licences.mjs`, fed by a small plugin in `vite.config.ts` that lists the bundled packages,
  plus the Workbox runtime and the Fredoka font): 24 packages with their full texts (MIT, ISC, BSD-3-Clause, SIL OFL
  1.1); `check-dist` checks it. The licence page names copyright, the shipped libraries and the font and links to
  the file. The privacy notice (app and static pages) now also covers sharing (drawn on the device, handed to the
  device's share menu, nothing sent by Cumulo) and the two short-lived session-storage notes.
- Docs and SEO check: the README rewritten (it still listed the hail cloud and the later campaigns as missing and the
  old Schwer numbers; now a campaign table, the three difficulties, test aids, checks); `plan/README.md` with the
  subtitle and plans 01–03 marked implemented; the static game guide (`/guide/`, `/de/guide/`) and the start page's
  static text name the three difficulties. Two unused texts removed, `@vue/test-utils` (unused) dropped, `esbuild`
  (used by `scripts/prerender.mjs`) listed as a dev dependency.
- Start page tidied (owner): sharing is a round icon button in the top right corner without text (`aria-label`
  "Teilen"), "Über" moved into the footer before Impressum, Wetterkunde (a cloud with a bolt) and Einstellungen
  (sliders) have icons; Spielen stays the plain primary button.
- Menus over the field (pause, hit, win, shop) show a sign before every button's text (owner; `MenuIcon.vue`, line icons
  like the lock and share signs): Weiter ▶, Meine Upgrades (two cards), Zurück (a house), Welle wiederholen and
  Nochmal (an arrow turning back), Neuer Lauf (back to the start mark), Statistik (bars), Nächster Abschnitt (an arrow)
  and Zum Boss (a flag).
- Fixed: on "Einfach" the coin counter showed decimals (owner's screenshot: 67.99999999999999). An elite's pile of
  20 × 1.2 was dropped as five coins of 4.8; it is now 24 in whole coins (5, 5, 5, 5, 4). `scatter` takes the pile's
  total and splits it into whole values.
- Sharing a won run (owner): the text and the picture card name the difficulty instead of the points ("… with the
  Thundercell on "Hard"). Both share buttons (start page, win screen) show the platform's usual share sign
  (`ShareIcon.vue`): the box with an arrow on Apple devices, the three linked dots elsewhere. Inside the share text the boss
  is named in lower case and, in German, in the accusative (`share.bossIn`: "Ich habe den Rauchdrachen … besiegt"; it
  was "Ich habe Der Rauchdrache …").
- Difficulty "Schwer" harder (owner: with the thundercell the City fell far too fast and easily, all but section 1):
  the enemies a section sends have 40 % more hit points (`HARD.hp` 1.4; before, "Schwer" did not touch them), enemies
  fire half again as often (`HARD.fire` 0.65, was 0.75) and bosses run 20 % faster (`HARD.bossPace` 1.2, was 1.15).
- Factory Stack, phase 3 (Kernschmelze), on every difficulty (owner: needed more and harder attacks): besides the
  spirals, a fan of 3 aimed embers at the cloud every 1.9 s (1.4 s from round 3 on), and in every breather between
  rounds a burst of 9 soot balls upwards with lanes between them.
- Special button (owner): while the special runs, the button is filled completely, and the fill sinks from the top
  down as its time runs out (`--left`, measured against the longest time left seen in this special, so an extended
  special fills up again).

## 0.7.4 – hotfix: stronger tornado cloud, loading bar on phones, hint for the locked Schwer, boss hit zones of long parts

- Boss hit zones checked against the drawings with `?hitboxes=1` (owner). Most fit; three long parts were one circle
  each and now are a row of circles along their drawing (`zoneChain`): the Giant Combine's reel halves (was r 30 in
  the middle of each 164-wide half, so 50 units at each end took no hits and the circle stood 11 above the reel; now 5
  circles of r 19 from end to end), its auger (was r 22 on the outer part; now 6 circles of r 11 along the tube from
  near its foot to the tip) and the Excavator's discharge boom (was r 26 in the middle of the slanting bar; now 6
  circles of r 11 along it). Curtain, funnel and swirl rings hit such a part once, however many of its circles they
  touch (`onePerPart`); the swirl's ring guard is kept per part.
- Giant Combine, phase 1: the folded auger no longer stops shots (owner); they fly past it. Only the closed flap over
  the drum still does, until the auger is down.
- Campaign choice: a try for the locked "Schwer" (a tap on it, or the slider dragged there) now shows why (owner): the
  thumb shakes towards it, the lock pops and turns red with the last stop, and the hint below turns red for 3 s and says
  what opens it – also when "Einfach" is chosen, whose own text it replaces meanwhile. The hint is a status for screen
  readers; with reduced motion nothing shakes.
- Loading bar moves again on phones (owner: it stood at 0 for seconds and jumped to 100): drawing the sprites held the
  main thread without a break – the awaits between them were only microtasks – so no frame was painted until all were
  drawn. It now lets the browser paint after every 40 ms of drawing, and fetching the sprite files moves the bar too
  (its first quarter). Measured at 6× CPU slowdown: before one frame in 18 s, now steps of 0.3–4 s (the large
  backgrounds are drawn in one piece each).
- Tornado cloud much stronger (owner): the funnel reaches far further down and is far wider again – 20/36/52/70 % of
  the field (was 10/20/32/45 %) and 1–1.95 cloud widths (was 0.75–1.45) – and hits harder (3/5/8/11 drops per second,
  was 2/4/6/9). Supercell is 2.4 cloud widths wide (was 1.8). Balance index 0.74 → 1.26; the balance test now holds
  the tornado cloud at about a quarter above the rain cloud, as it has to stand still to grow.

## 0.7.3 – hotfix: difficulty Einfach with wave retry, difficulty slider, pause countdown, swirl rings up close, rainbow fans from the feet, drones by turns, ocean and boss fixes

- Light Eater: the sparks of a broken floodlight arm fly clearly farther (owner): 95–160 units/s fast (was 70–120)
  and 3.6 s long (was 2.5 s), so they reach up to about 320 units high instead of 175 – well above the middle of the
  field – and up to about 330 units out to the side.
- Garbage Maelstrom, phase 2: a deep knot no longer surfaces on a place that is taken (owner). Its place was drawn at
  random round the whole orbit, so it could come up on the other knot or its bubbles (a test run found them 22° apart,
  overlapping). It now comes up at least 70° from the other knot while that one is up or bubbling
  (`SURFACE_APART`).
- Garbage Maelstrom, phase 2: fixed an oil-wide dark streak from the field's top left corner down to the first oil ring
  (owner's screenshot). The ring's pieces were drawn as arcs without a `moveTo`: when nothing else had been drawn on that
  layer before in the frame, the path started at (0, 0) and ran straight to the arc.
- Ocean: fixed the waves in the bottom third falling apart into coarse blocks on phones (owner's screenshot). Their
  tile offsets grew with the page's clock without end; after some minutes they were too large for the shader's
  precision on phone GPUs. The offsets now stay within one tile (the motion is the same), and the two wave tiles get
  textures of their own instead of being tiled out of an atlas page. The fade at the top of the sea no longer uses a
  sprite mask (an extra filter pass over the whole sea every frame) but 10 strips with rising alpha – the same look.

- New difficulty "Einfach" / "Easy" (owner), always open, first in the campaign choice (blue, a dot as its badge):
  enemies fire about an eighth less often (`EASY.fire` 1.15), a boss falls after 90 % of its damage, every section
  pays 20 % more coins (elite piles too). A hit no longer ends the run at once: "Welle n wiederholen" restarts the
  section (or the boss fight) with what the run had at its start – cards, coins, points, the special's charge and the
  shop's locked cards; "Neuer Lauf" starts over. Such a run is counted only when it is left or started anew, not at the
  hit. Easy wins are saved apart (`clearedEasy`): the badge shows them, a higher difficulty replaces them, and they do
  not open "Schwer", which now needs every boss beaten on "Normal" (the hint says so).
- Campaign choice: the difficulty is a horizontal slider (owner) – a track with a stop per level, the thumb shows the
  level's badge and colours the track up to it, the names below can be tapped too. It can be dragged, tapped or moved
  with the arrow keys (a range input underneath, read out as "Schwierigkeitsgrad: Normal"); dragged onto a locked
  "Schwer" it springs back.
- Resuming after a pause: the field stays frozen for 1.5 s (owner: time to find the cloud and the enemies again).
  A ring runs down around 3 · 2 · 1 in the middle of the field and lets every touch through; finger moves made
  meanwhile are dropped, the special waits, and screen readers hear "Resuming in 3". The countdown's clock is capped
  per frame, so the first tick after the pause cannot use it up.
- Rainbow cloud: Prisma, Spray Bow and Drizzle Veil now start at the feet of the rainbow instead of the middle of the
  cloud (owner). Prisma fans out from each foot into 4 beams (Spectrum: 5), from straight down outwards, 35 % each
  (was 7 / 9 from the middle at 40 %: the same in all); Spray Bow fans each foot's beam into 2 at 52.5 % (was 3 at
  70 %); Drizzle Veil's droplets fall below the feet by turns.
- Factory Stack, phase 2: the two pipe drones fire by turns instead of together (owner). After one fires, the other
  waits at least half its interval, so their fans come about 1.4 s apart (hard: 1.1 s) and never at once, even when one
  of them is chilled or iced and its own clock runs slower.
- Cloud choice: the badge of the highest difficulty beaten moved from behind the name to the card's top left corner,
  opposite the info button and as big as it, so long names such as "Regenbogenwolke" no longer touch the card's edge
  (owner).
- Swirl cloud: the rings now hit up close too (owner: "no effect in melee"). All rings shared one 0.25 s clock, so a new
  ring had often sunk 45 units before its first hit, and a ring sank farther between two ticks than it is wide: an enemy
  right below the cloud took about half, one 35 units down could be skipped entirely. Now every ring hits the moment it
  appears and then along the whole way it sank since its last tick, at most once per tick per enemy; every distance
  takes the same. Balance index 1.44 → 1.46 (single target −7 %, waves +5 %).

## 0.7.2 – hotfix: two hailstones, twin rainbow beams, Lightning Rod cap, wider tornado funnel, mine fixes

- Lightning Rod (thundercell): destroys at most one enemy shot every 0.8 s (owner: at a high fire rate every bolt took
  one and it cleared the field).
- Tornado cloud: the funnel is wider and shorter (owner). Stages: 10/20/32/45 % of the field long (was 15/35/60 % and
  down to the ground), 0.75/0.95/1.2/1.45 cloud widths (was ½/0.6/0.8/1). Only Supercell still reaches the ground; it
  is 1.8 widths wide (was 1.5).
- Fixed: on the touchpad the tornado's funnel hardly shrank while the cloud moved. The cloud moves only in frames that
  bring a pointer event, and every frame between them counted as standing still and reset the time spent moving. The
  speed that decides it is now smoothed over about 0.15 s.
- Fixed: in the open-pit mine enemies regularly vanished out at the left and right (owner). About a third of the
  flung coal lumps and many wind-blown dust plumes left the field. The sides are now walls: a lump bounces back at
  half its sideways speed, a plume drifting in a gust stays at the edge.
  Mine section 1: its shooters fire a little more often again (`fire` 2.05 → 1.75); the lumps that now stay in the
  field draw the reference bot away from them, and the measured enemy shots had dropped below the City's band.
- Mine: a gust swells and dies down instead of blowing at full strength from the first to the last moment (owner).
  It now lasts 3.3 s, rising smoothly over the first 0.8 s and falling back to calm over the last 0.8 s – a shot
  drifts about as far as before. The dust streaks and the windsock follow its strength.
- Mine: the terraces no longer draw the inner edge of the step above down through the step below (owner).
- Hail cloud: starts with two hailstones side by side a volley instead of one (owner: too weak). Like the rain cloud's
  two drops the second counts 25 % (the volley is worth 1.25 stones), it doubles the front and Graupel's splinters;
  the bots measure the cloud with one stone, as they do the rain cloud with one drop.
- Rainbow cloud: two beams (owner). A rainbow arcs over the cloud, drawn in the beams' own colour bands, and runs on
  seamlessly into a beam straight down from each of its feet, left and right, red on the outside. Each beam deals
  55 % of the old single beam: a big enemy in the middle takes both, a small one sits below one foot (or slips between
  them) – the bots measure it as strong as before. Prisma and Spray Bow still fan out from the middle. In menus the
  cloud keeps its hatched arc.

## 0.7.1 – prairie hotfix: redrawn land, dust gaps instead of holes, coin budget, a little easier

- Prairie a little easier (owner): its enemies fire about 10 % less than the City's in every section (was about the
  same), and sections 2 and 4 send about 10 % fewer hit points; the dust fronts that shield the enemies come on top.
- Prairie redrawn to match the other campaigns (owner: it looked worse than the older ones):
  - a real horizon: far blue hills, a windbreak of poplars, a farmstead with a red barn and a silo, the pivot tower, and
    power poles running into the distance;
  - the field is drawn by hand: its rows run towards the horizon in two alternating tones, with ears of wheat in the
    foreground;
  - a clearer summer sky and a lighter dust haze;
  - the land strip starts at y 400 like the forest's, so the horizon has room for its silhouette;
  - the HUD uses the dark ink of the other light-paper campaigns – the wave and the score were white on light paper;
  - new boss portrait.
- The boss-portrait script keeps the "What's new?" dialog closed.
- Fixed: the prairie's first section paid about a third more coins than every other campaign's (107 instead of 80
  when everything is shot down). A section's coin budget now counts the pieces an enemy splits into – a fertiliser
  sack's three pellets, a big snowball's two halves – which used to come on top of it (`coinWorth`).
- Prairie: a shot washes a gap into a dust front from its top to its bottom instead of a round hole. Gaps that touch
  merge, and the band's mask is only redrawn when a gap changes – before, a band full of holes redrew up to 160 cut
  circles every frame and cost a lot of frame time.
- Prairie: the fertiliser pellets are blue granules (*Blaukorn*) and the Giant Combine's grain is a pointed brown
  wheat kernel with a crease; both were yellow ovals that looked like the coins.

## 0.7.0 – prairie campaign and tornado cloud, difficulty Schwer, What's new dialog, cloud info, shop fixes

- New seventh campaign, **Prärie** / *Prairie* (plan 11): monoculture plains on straw-coloured paper, fields that green
  up section by section. **Dust fronts** (from section 2) rise through the field after a warning at the bottom edge:
  they swallow the cloud's shots, each shot washes a hole that stays open, and only through the holes can anything in
  or behind the band be hit; enemy shots fly through. New enemies: chaff swirls, fertiliser sacks that split into three
  pellets, spray cans, field sprayers with a wide fan, crop dusters that cross at a shown height and leave poison mist,
  stubble fires that flare into a ring and two flames straight up unless put out first, and the irrigation pivot as the
  elite with a turning spiral and rings.
- **Der Riesenmähdrescher** / *The Giant Combine*, the prairie's boss, in a fixed order: the reel throws rows of straw
  bales with one gap (marked just before), then the unloading auger swings out and sweeps a stream of grain across the
  field while crop dusters cross, last the threshing drum behind its flap blows dust fronts in front of itself and
  rings of chaff. New boss portrait.
- **Tornadowolke** / *Tornado cloud* (plan 10), unlocked by beating the Giant Combine: its funnel is the weapon and hurts
  everything it touches; standing still it grows in four stages down to the ground (a dotted line shows the next one),
  every half second of moving costs a stage. Special *Superzelle* / *Supercell*: the full, wider funnel for its
  duration. Four cards of its own (Touchdown, Momentum, Wall Cloud, Updraft) and four synergies (Fire Whirl, Ice Funnel,
  Water Funnel, Snow Devil); the Whirlwind card is not offered to it.
- New difficulty **Schwer** / *Hard*, open once every campaign's boss has been beaten with any cloud; a Normal/Schwer
  switch at the top of the campaign choice, kept for the next runs (`selected.difficulty` in the save). On Schwer every
  enemy fires a third more often (`HARD.fire` 0.75 on the time between volleys), every second small enemy of a wave
  script (up to 30 hit points, no flower, animal, elite, ground unit, cable car or fuse) comes with a second one from the
  other side half a second later, a boss takes 1.5 times the damage to fall (parts and shields included) and runs its
  clock 15 % faster (`difficulty.ts` `HARD`).
- The high-score lists are gone (save, campaign and cloud choice, end of run). Wins are kept per campaign, cloud and
  difficulty (`cleared`, new `clearedHard`); a badge (one chevron for Normal, two for Schwer) shows the highest one on
  the campaign choice, the cloud choice and the cloud's info sheet. Old saves keep their wins, also those only found in
  their old high-score lists. The import preview counts beaten campaigns instead of the best score.
- On Schwer the HUD says so next to the wave, with the difficulty's badge. The locked Schwer button shows the shop's
  padlock (now one component, `LockIcon.vue`).
- Background edges cleaned up.
- **Was ist neu?** / *What's new?* as in Riddles: after an update a dialog lists short player-facing notes of every
  version since the last one seen (`src/releaseNotes.ts`; a fresh install shows nothing); *About → What's new?* shows
  all of them.
- The playtest panel, switched on by seven taps on the version, lasts only until the app is opened next time.
- Cloud choice: every cloud (locked ones too) has an info button with its weapon, its special and what the special
  does, how it is unlocked and whether it has beaten this campaign's boss.
- The back button's arrow is drawn (SVG) and sits in the middle of its square.
- Fixed: in the Clear-Cutter's phase 1, hitting only one saw arm got stuck once that blade was at its floor, and phase
  2 never came. Now further hits on a blade at its floor go to the other one, so both arms stay targets and every hit
  counts; a hit that ends phase 1 stops at its end.
- Clear-Cutter, phase 3: the flame cone is a coloured-pencil sprite now, like the forest's other flames (wavy sides,
  licking tongues, an orange body with a dark-red outline, a yellow middle and a pale core), instead of hatching drawn
  by code with straight edges. It flares up from the nozzle, flickers a little and dies down; its size is the hit area.

- A section ends as soon as its last enemy is down: every coin still out flies to the cloud, and the shop opens at
  once – no more waiting for the section's time to run out.
- The shop's title says which section was cleared: *Abschnitt 3 von 5 geschafft* / *Section 3 of 5 cleared*.
- **Meine Upgrades** / *My upgrades* in the shop and in the pause menu: every card of the run with its level and what
  that level does, and the active synergies.
- Fixed: the limit of 2 extra projectile types (3 with *Großwetterlage*) could be passed by buying two new types from
  the same shop or by locking one until the slots were full. Such an offer now says *Geschoss-Plätze voll* and cannot be
  bought; locked, it gives up its place at the next reroll or shop.
- A locked card opens the next shop in its old place instead of always in the first one.

## 0.6.0 – bosses with three phases of their own, open-pit mine and starry night after the sketches, real constellations, moving sea

- **Smoke Dragon** with three phases of its own (owner's draft), in a fixed order: the wings first – a smoke coat halves
  the damage until a wing beat blows it off, and the beat's gust pushes the cloud and its drops sideways; then the tail –
  every third slam sweeps a fan of spikes, and soot snowballs washed white roll back into it; last the throat – every 7 s
  the dragon breathes in, taking double damage while it draws in smoke and soot flakes that heal it, then breathes out a
  fan with a gap where the cloud was. The health bar has phase marks now.
- **Garbage Maelstrom** with three phases of its own (owner's draft): all three trash knots must fall, and trapped
  animals ride on the arms in front of them – freed, they ram their knot. Then the spiral reverses and two new knots
  surface where bubbles rise, diving in turn, while half rings of oil rise that drops can wash open. Last the ember eye
  fires a turning double spiral and pulls the cloud and its drops towards it; animals come in from the sides and are
  sucked in – each one heals the eye and sets off an extra volley unless freed in time.
- Open-pit mine after the design sketches: dark brown-grey paper, earth terraces stepping down on both sides from the
  rim to the coal seam with its haul road, grass and young birches growing on the steps as the run goes on, the
  windsock on the rim; the Bucket-Wheel Excavator in yellow steel with a grey superstructure, cables and dark crawlers
  (new boss portrait).
- Mine follow-up: the belt boxes stand on a terrace step (belts start at the step heights now); the windsock no longer
  overlaps a birch; the excavator's cab sits low at the foot of the tower under a steel lid that swings open once both
  arms are down; the arms hinge on the superstructure and the cables run from the tower head to the arms.
- Ocean: the sea's surface in the bottom third of the field, fading out upwards – long wave crests with foam and a shadow side, finer ripples in
  between, drifting steadily at two speeds (still with reduced motion); dulled under the oil, clearer as it thins.
- **Light Eater** with three phases of its own (owner's draft): lattice arms carry the floodlight boxes. At half its
  hit points an arm breaks – the lamps shatter, the beam goes out, the box hangs from its cable – and stays a target
  that sprays fans of yellow-white sparks (the torn cable flashes white just before). Once both arms have fallen their
  boxes drop onto the hill and the billboard is the last target. The billboard fires in every phase and shows its ad,
  *MEHR LICHT!* / *MORE LIGHT!*, which loses letters once both arms are broken. New boss portrait.
- Starry night: the background stars are spread evenly over the sky, and each section's constellation is a real one
  (Little Dipper, Cassiopeia, Swan, Orion, Lyre) at its true star positions, its figure drawn faintly in pencil hatching
  behind the stars; the figure grows clearer with each lit star, and a finished constellation draws its lines in gold,
  shows its fainter stars and its name.
- The conveyor belts' boxes have a signal lamp: red while the gate is shut, green from 1 s before it opens until it
  shuts.
- New card **Wolkendecke** (replaces *Aufwind*): a shell of cloud takes one hit and builds up again after 30 s; it
  shimmers around the cloud, bursts when hit and grows back as a dotted arc. New pictogram modifier: shield.
- *Löschwasser* works from a tank now: rare instead of epic, up to 3 levels (1 / 2 / 2 charges, one back every
  4 / 3 / 2 s).
- *Wucht* is pure damage: +25 % per level, no larger shots.
- *Rückenwind* works by **Schwung** (momentum) now: each hit in a row on the same target does 5 % more damage, up to +50 % (level 2:
  +80 %), at most one step every 0.1 s; a target left alone for 1 s starts again. No more damage or speed bonus.
- *Fangring* catches from a tank like *Löschwasser*: rare, up to 3 levels (1 / 2 / 2 shots, one back every 4 / 3 / 2 s).
- Clear-Cutter, phase 3: the burner's fire fills the whole announced cone for 2 s instead of a stream of flame shots,
  drawn in coloured pencil: orange and red hatching, a yellow core, a doubled red outline with tongues at its far end.
- Forest: the glass shard's cone of light and its focus have a dark outline and stronger colours, easy to see on light
  paper.
- *Großwetterlage* is offered only once both extra projectile slots are taken, and also makes every extra projectile
  fire 20 % more often.
- **Balance** (owner's playtest): *Dauertief* doubles the fire rate (was ×3); the thundercell's chain lightning jumps
  once (was twice; *Kettenblitz* 2 / 3 / 4 jumps); the swirl cloud sends twice as many rings; the rainbow beam is 50 %
  wider; the aurora curtain is 20 % wider and 10 % longer.
- The last played campaign and cloud are no longer highlighted with a blue frame; the campaign keeps its "last
  played" note. The two cloud cards of a row in the cloud choice are equally tall.
- Every page's back button is an arrow alone (a 48 px square, still named "Back" for screen readers).
- Campaign choice: the seven clouds share their row evenly, the same distance from both edges, and shrink instead of
  overflowing on narrow phones or with large system fonts; "Beaten with n of 7 clouds" moved into the text beside
  the boss (shown once a cloud has beaten it).
- Static **Weather Guide** for search engines and readers without JavaScript: `/weather-guide/` (how to read a card,
  categories, pictograms, statuses, the screen) and one page per cloud with every card, its levels and the cloud's
  synergies (`/weather-guide/rain-cloud/` …), English and German, with the app's own pictograms and colours. The
  sitemap is now written by the build from every static page (23 addresses); the start page and the game guide link
  the Weather Guide.
- One static page per campaign, `/guide/city/` … `/guide/starry-night/` in English and German: what the campaign is
  about, its boss with portrait and tip, the cloud it unlocks, every enemy with its picture and how to beat it, and
  the cards the shop leaves out there; the game guide links each of them (35 addresses in the sitemap).
- The game guide says how a synergy forms now: a cloud's base weapon plus a matching card.

## 0.5.0 – synergies per cloud, card pictograms, Weather Guide, design system, three-phase Clear-Cutter

- Shop tiles: the rarity band matches the frame for every rarity; the epic band lost its pink gradient and a tile
  you cannot afford fades as a whole instead of greying only its band.
- Shop tiles: the level dots and the price line up with the text again; the start screen's footer rule (`.foot`)
  had leaked into the tiles and pinned them to the left edge (now `.home-foot`).
- Shop tiles: the wide left edge now takes the rarity colour (like the band and the frame) instead of the category
  colour; the category stays as the small square before its name.
- Weather guide: on desktop the section chips can be dragged with the mouse or turned with the wheel, and a thin
  scrollbar shows there is more; a click after dragging no longer jumps to a section.
- Forest meadow: each section adds only a few spots (at most 3, 7, 12, 18, 24 by the end of sections 1–5, all 30 in
  the boss fight), and their colours take turns (pink, white, blue in equal shares) instead of depending on where the
  flower grew.
- Clear-Cutter in three phases: 1 the saw blades are the targets, throw sawdust more often and do not break (each
  keeps 25 %); 2 from half their hit points they are also hurled like boomerangs and now break; 3 the burner, which
  after a 1.4 s warning fires a steady stream of flames into a narrow cone. The cab phase with spark walls and rings
  is gone; the cab wears an armoured roof and is never a target.
- A newly unlocked cloud is shown twice as large.
- Pictograms are now coloured in like the sprites: pencil hatching, crossed shadow strokes, paper grain and a rough
  outline.
- Pages (settings, campaign, clouds, …) are narrower; the selection frame is no longer cut off. Tapping a cloud starts
  the run at once; each cloud shows its best score.
- Wetterkunde: chips at the top jump to each part; every part is a card of its own.
- Shop: tiles use the screen's height, names are never hidden, the category is named above the name; the lock is a
  drawn one-colour lock at the top left (accent when locked); level pips are circles of one size;
  "Gekauft" is centred; the reroll button shows dice and the cost in coins.
- Balance: Wucht +20 % damage and 10 % size per level (was +25 % / 15 %), Rückenwind +20 % damage (was +10 %).
- Nieselschleier is drawn darker on light paper (forest, mountains).
- Mine: a hatched windsock on the left rim hangs limp and stands out with the gust. Conveyor belts sit a little lower,
  start at the rim and are shown from the start of the section; the lumps come out of a box whose gate opens while
  the belt runs (scenery, cannot be hit). Close belts on one side share one lane.
- Starry night: the light dome fades in from above instead of starting at a hard edge.
- **Upgrade cards and synergies** (concept of 2026-12-10): every synergy is now a cloud's base weapon plus one card,
  four per cloud (28 recipes); Löschzug and Wirbelsturm are gone. Seven cards are renamed (Hochdruck, Wucht,
  Rückenwind, Schwüle, Nieselschleier, Dauertief, Kettenblitz); Sprühregen takes the rain cloud's Breite Front (max 3),
  Platzregen takes Pfützen (level 2); no card is barred from a cloud any more. New cards: Blitzableiter, Blendung,
  Fangring, Sturmtief, Lichtschleier.
- Every card has a hand-drawn pictogram (base sign + modifiers, hatched like the sprites, light and dark); the detail
  card explains the card in full, lists its levels and shows its synergies as recipes.
- New menu item **Wetterkunde** (Weather Guide) on the start page: how to read a shop card, the categories and
  rarities, every base sign and modifier of the pictograms, the enemy statuses, the HUD, and every card and synergy of
  each unlocked cloud.
- **Balance from the playtest**: the thundercell's bolts come every 2.5 drop rhythms (was 2.2) and Chain Reaction adds
  one jump per level (was two); the gust cloud's special charges an eighth slower (time and kills).
- **Performance** (hail cloud on slow phones): the blizzard streaks, the mountain snow and the collapse hail are
  sprites from one texture each instead of shapes redrawn every frame; the renderer's resolution is capped at 2 and
  drops by a quarter (down to 1) when frames stay slower than 24 ms for two seconds.
- The campaign choice shows which clouds have beaten each boss (coloured clouds, n/7); the cloud choice ticks the
  clouds that have beaten this campaign. The save keeps the first win per campaign and cloud (`cleared`), filled from
  older high scores.
- The playtest is gone from the menu; it opens with `?debug=1` or `?playtest`, or seven taps on the version in the
  footer (remembered on the device until tapped off again).
- Shop: the rarity is a coloured band across the top of a tile with a matching frame (rare blue, epic purple with a
  glow).
- **Design system** (concept B "sketchbook"): every colour, the type scale, spacing, radii and timings are tokens in
  `src/theme.css`; the menus are paper and graphite, light or dark like the system or fixed in the settings (new
  "Colour scheme"). Fredoka (OFL, bundled, offline) sets the logo and headings. Buttons, cards, the shop tiles, dialogs
  and toasts share one look; `theme.test.ts` forbids colour values in the components and checks WCAG AA contrasts of
  both themes. The static guide and legal pages, the share cards and the PWA colours follow the design.
- **Controls**: a two-finger tap anywhere on the field fires the special; a left-handed option mirrors the HUD, the
  pause and the special buttons; no drag starts in the bottom safe zone (home indicator); short vibrations on defeat,
  a won boss and a ready special (switchable); gamepads work (left stick or d-pad, A special or confirm, Start pause);
  Enter confirms an overlay's main action; the run pauses when the page is hidden or the device turns.
- The records page is gone from the start page; best runs still show in the campaign choice.
- Every cloud may play every campaign; the campaign-only cloud rules are gone (card exclusions stay).
- Pictures: a newly unlocked cloud is shown in the won overlay; the cloud choice shows every cloud (a locked one as a
  silhouette); the campaign choice shows a portrait of each boss (`npm run boss-portraits` takes them from the game).
- Shop: four tiles of one size in a 2 × 2 grid; long texts are cut off, the info button shows the whole text and the
  synergies in an overlay. Tapping a tile still buys it.
- Start page: the best-run line is gone; imprint, privacy, the guide and the version sit at the bottom.
- Static game guide `/guide/` and `/de/guide/` (controls, a run, campaigns with boss portraits, clouds) for search
  engines and readers without JavaScript; the start page's static content is longer; sitemap and check-dist know it.
- Share buttons on the start page and after a defeated boss: a 1200 × 630 picture card (boss portrait, cloud, points)
  goes to the system share sheet; without one the picture is downloaded and text and link copied.
- **One difficulty for every campaign**, with the City as the reference. The knobs are in one place now
  (`src/game/difficulty.ts`): global ones (all hit points, time between enemy volleys) and, per campaign and section,
  a hit-point and a fire knob. The other campaigns are calibrated so each section is about as hard as the City's
  section of the same number: about the same hit points (±15 %) and about the same enemy shots (±25 %), measured in the
  simulation (`DIFFICULTY=1 npx vitest run src/game/difficulty.report.test.ts` prints the table, `difficulty.test.ts`
  keeps the band). Before, the other campaigns fired 1.2 to 3.6 times as many shots as the City, most in sections 1 to 3
  (the forest, the ocean and the mine the most); the starry night sent a quarter less hit points from section 3 on.
  Hit points stay whole hits of the base drop (rounded to tens); the fire knob also delays an enemy's first volley.
  The bosses are unchanged.

## 0.4.4 – new app icon, shop refill, enemy shots in front, aurora curtain, spawn safety

- Shop: when every offer is bought, the shop fills itself again with 4 new cards at once, for free and without raising
  the reroll fee; a short note says so. The playtest statistics count these refills per shop.
- *Whirlwind*: the funnels circling the cloud are drawn smaller (65 %) and half see-through, so they no longer draw the
  eye away from the cloud; the drawn funnel now matches its reach. Damage and reach are unchanged.
- New app icon in the game's coloured-pencil look: the rain cloud with three drops over the dusk sky and the city
  skyline, drawn by the sprite generator (`npm run icons`, scripts/build-icons.mjs); the maskable icon keeps the cloud
  inside the safe zone.
- Drawing order, back to front: the player's own attacks (drops, beams, rings, lightning, the aurora curtain), coins,
  enemies (with their warnings and the hit bursts), the cloud, and on top the enemy shots, so what can hurt the
  player is never hidden behind the cloud, a coin or an own shot. The accessibility outlines stay above everything.
- *Whirlwind* is also a shield: enemy shots that touch a funnel are blown away (bottle caps too). Enemies seldom came
  close enough for its contact damage (one run: no hit in 72 s).
- *Quench* is epic instead of rare (it made the rain cloud trivial); otherwise unchanged.
- City: the smokestacks' shaft reaches down to the bottom edge of the field (visual; the hitbox is unchanged).
- Aurora cloud: the light curtain grows straight out of the cloud, widens downwards and fades out to the sides and
  the bottom; it waves softly instead of showing eight vertical stripes in a framed rectangle. The damage area is
  unchanged.
- The player cloud stands out more on every paper: a soft halo behind it (light on dark paper, a shadow on light
  paper), a thin dark rim, and on dark paper a brighter cloud.
- Coins spin, have a white rim and twinkle, so they no longer look like the round orange enemy shots.
- No more enemies popping up out of nowhere: objects on the ground (smokestacks, grills, cannons, oil rigs, dump trucks,
  searchlights) and blast charges rise from the bottom edge to their place and only start shooting or spitting once
  they stand there. Whatever an enemy or boss spits, throws or leaves behind (puffs, embers, oil slicks, coal lumps,
  snowballs, split pieces) is not spawned in or right next to the cloud; harmless flowers still are.
- The coin magnet's radius is 20 % smaller (64 instead of 80).
- Rain drops and hailstones start a little off their place (about ±3 % of the cloud's width sideways, ±5 % of the gap between
  volleys along their path), so the rain no longer falls in ruler-straight lines.

Balance from the playtest statistics (3 runs in the city: the thundercell killed four to six times faster than the
rain cloud, whose drops missed 62 % of the time; its bolts never miss):
- Rain cloud: starts with **two drops** side by side, like a free Broad Front (a wider front; the volley is worth 1.25
  drops, so each drop does a little less).
- Thundercell: 10 % more time between two bolts.
- Swirl cloud: 5 % more reach (rings live 2.52 s instead of 2.4) and 10 % less time between two rings: fast soot flakes
  slipped between its rings (7 to 14 of about 100 per run).
- City section 3 has fewer drones (21 instead of 27): five of six runs died there, all but one to enemy shots.
- *Sun Behind* is no longer offered to the thundercell: it pays off on the rain cloud through Sunshower, which needs drops.
- The bot balance measures the rain cloud with one base drop (bots aim perfectly and need no help); the thundercell sits
  about 10 % below it on purpose.

## 0.4.3 – balance from the playtest statistics, fading shots

Balance from the playtest statistics (13 runs in the city):
- Section 1 is worth **80 coins** instead of 60: 5 of 13 runs died in section 2, whose enemies have twice the hit points,
  after a first shop that bought only one card.
- Swirl cloud: ring damage per tick 1.45 instead of 1.31 drops (it killed slowest in sections 1 and 2 and died there in
  2 of 3 runs; bots: 1.05 of the rain cloud instead of 0.99).
- *Charged*: 25 % chance per hit instead of 15 %, and the spark carries the hit's full damage instead of half (it did
  1–2 % of a run's damage).
- Playtest statistics: a table *Cards since bought* shows each card's damage and DPS from the moment it was bought,
  for cards with a damage source of their own.

Other changes:
- Every shot with a limited range (drizzle, snow flakes, Sunshower, Aftershower and Sea Spray droplets, Graupel
  splinters) fades out at the end of its range, as the gusts already did.
- Fix: plastic bags and bottles changed their look when the swirl cloud's rings or waterspout pulled them sideways;
  the look is now fixed when they appear.
- Fix: the swirl cloud's rings vanished after 1.4 s but kept hurting until 2.4 s; they now fade out over their last 0.4 s.
- Playtest statistics: droplets and splinters of Sunshower, Aftershower, Graupel and Sea Spray count as their own sources
  (before: as drizzle), and a death by an enemy shot names the enemy kind that fired it.

## 0.4.2 – weaker phones, playtest statistics, free flight

- City boss (Factory Stack): phase 1 has 6000 instead of 12000 hit points (the whole stack 14000 instead of 20000).
- The cloud can fly over the whole field (before: only the upper half), if the player steers it there.
- **Playtest statistics:** after a test run (Playtest screen, boss test, `?section=` / `?cards=`) the end screen has a
  *Statistics* button: damage and DPS in total, per section and per source (each weapon and effect, with hits, empty
  rolls, overkill and missed shots), per enemy kind how many came, were defeated, saved or escaped, their average
  lifetime and the damage they took, every shop visit with the cards bought, rerolls and locks, the coins, specials used
  and the cause of death. It exports as JSON (file or clipboard); the last 20 test runs are kept on the device and can
  be exported together. Normal runs collect nothing.
- Fix: on a Redmi Note 8 the game started with 0.4.1, but the backgrounds, the cloud and the drops stayed empty. Chrome on
  Android had dropped the pixels of GPU canvases under memory pressure. Sprites are now drawn on canvases kept in main
  memory, packed onto the atlas as soon as they are drawn, and uploaded to the GPU before the run starts.
- The forest allows every cloud but the thundercell (before: the rain cloud only).
- Gust cloud: the gusts are drawn turned by 180° and fade out at the end of their range instead of vanishing.
- Fix: the aurora cloud's light curtain was drawn only in the starry night; in every other campaign enemies burst
  for no visible reason. It now shows everywhere, a bit stronger on light paper.
- Fix: after the game was in the background for a long time, all sprites were gone (Android takes the WebGL context
  away and gives it back; the textures were uploaded again from canvases that Chrome had emptied). The canvases now keep
  their pixels, so the sprites come back. While the context is gone the game pauses, and the *could not start* screen
  only appears if it stays gone for 3 s while the game is shown.

## 0.4.1 – start on weaker phones, Orkan fix

- **Start on weaker phones** (the game did not start on a Redmi Note 8; the stress test did):
  - a run draws only its own campaign's sprites (and the shared ones): about 80–110 instead of 260;
  - sprites are drawn at 2 pixels per unit unless the phone reports 8 GB of memory or more (was up to 3);
  - at most 4 sprites are drawn at once, and each sprite's canvas is freed once it is on the atlas page.
  On the Redmi Note 8 that is about 20–27 MB of sprite canvases at the start instead of about 130 MB.
- If the game still cannot start (renderer code, sprites, a lost WebGL context), it says so, with *Reload* and
  *Back*, instead of an endless loading screen. A single sprite that fails is skipped.
- Fix: the gust cloud's *Orkan* no longer pushes hovering drones out of the field. In phase 2 of the Factory Stack the
  pipe drones could then no longer be hit. They now stay in the field and fly back up to their height.

## 0.4.0 – hit feedback, gentler enemy fire, special button bottom left

- A big special button at the bottom left, in addition to the icon at the top right.
- Enemy shots are 30 % smaller (drawn and hit), bosses' included.
- **Hit feedback:** a hit that does damage flashes the enemy red and leaves a small burst (a boss zone lights up);
  a hit on an ice shell chips off pale splinters; a hit that does no damage (stopped by a lid or shield, or an empty
  damage roll) shows only a dull grey ring.
- Coins that come into the magnet's pull fly straight to the cloud and are always collected (before, the magnet
  only bent their path).
- Ordinary enemies wait 20 % longer between their volleys; bosses keep their rhythm.

## 0.3.0 – coins and shop, new HUD, balance

- **Coins and shop:** defeated enemies drop coins that the cloud collects with a magnet (elites drop a pile). After every
  section a shop sells 4 cards (common 25, rare 40, epic 60); buy as many as the coins allow, lock offers, reroll the rest
  for a fee that grows by half each time. The free card picks are gone.
- Start screen: an install box (*Install app* / *Later*; on iOS the Home Screen hint).
- Settings → App: version and a *Check for updates* button that loads and applies a new version by hand.
- **In-game HUD:** the control zone at the bottom is gone. Top left: the wave's progress bar with its number (the boss's
  health in the boss fight) and the score below; top right: the special as a round icon with a charge ring. A tap on the
  icon or on the cloud starts the special.
- Release: CI builds the stress test too; the deploy checks that it is in the site and that the app and `/stress-test/` are
  online after publishing.
- Fix: the menu no longer stays rendered (and catches taps) behind the play field after the loading screen.
- **Balance:** all seven clouds measured in the simulation (single target and waves) and brought within ±3 % of the rain
  cloud; rain and rainbow cloud stay the single-target clouds, the others are stronger against groups. Generic cards work
  the same for every cloud; each cloud's own weapon cards bring about +20 % per level. *Großwetterlage* no longer costs
  damage. Details in plan 02 §8.
- Mountains: the Smoke Dragon's hit zones are natural-looking ember nests instead of orange dots.
- Backgrounds: the bands of every sky blend into each other without a hard edge.
- Mountains: the chair lifts run around the middle of the field.
- Enemies never spawn inside each other: a new one moves a little sideways or starts a bit further down.
- **Loading screen** at the start of a run: a raining cloud, a progress bar and a tip on a random enemy of the section (or the
  boss); tap to start.
- Forest: enemy shots are small flames; the glass shard focuses a cone of sunlight on where the cloud was.
- Forest boss: the Clear-Cutter fights in three phases with their own targets and attacks (saws with a thrown blade, the
  burner's flame sweep, the racing cab with spark walls).
- Forest: the tree silhouette is fully visible; only every 5th bloomed flower stays in the meadow, in fixed slots; matchsticks
  fire salvos; darker whirlwind on light paper.

## 0.2.0 – first playtest release

- Six campaigns (City, Forest, Mountains, Ocean, Open-pit mine, Starry night) with their bosses, seven clouds and 49 cards.
- App shell: start, campaign and cloud choice, records with top-10 high scores, settings, your data (export / import / delete),
  about, imprint and privacy (in-app and as static pages), versioned save, remembered language.
- PWA: offline use, update prompt, install button, maskable icon.
- Accessibility options: reduce motion / flashing, stronger contrast, status markers.
- **Playtest panel** on the start screen: any cloud, campaign, section or boss, start cards, invulnerability, charged special.
  Playtest runs are never recorded. Build with `VITE_PLAYTEST=off` to hide it.
