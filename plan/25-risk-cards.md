# 25 – Risk cards / Risiko-Karten

Status: **four cards and the stronger Heat Storm implemented** in 0.15.0 (owner, 2026-12-30). The 13 synergies of §5 are **implemented** for 0.16.0 (owner, 2026-12-30).

## 1. Why

There were four risk cards, and only two epic cards in the whole game (*Sturmfront*, *Dauertief*): each showed up in 68 % of simulated campaigns. Their drawbacks are fixed
costs, so a player buys them and plays on as before. One hit ends a run, so the new risk lies in **how one plays**: always avoidable, always the player's choice.
With two more epics each of them shows up in about 39 %.

## 2. Cards (`cards.ts`, #74–77)

| Card | Gain | Risk |
| --- | --- | --- |
| *Tuchfühlung* / Close Call `closeCall` (epic) | every shot that passes within 26 units of the cloud's edge: +5 % damage, up to +50 % | all gone 3 s after the last one |
| *Tiefflug* / Low Pass `lowPass` (epic) | +60 % damage to everything the circle of 170 units around the cloud touches | −10 % to everything beyond |
| *Überspannung* / Overvoltage `overvoltage` (rare) | the special charges 60 % faster | full and unused for 6 s it blows: charge gone, no attack for 2 s |
| *Kopfgeld* / Bounty `bounty` (rare) | two more of the campaign's elites in every wave, with twice the pile of coins | more pressure, nothing at a boss |

- **One pool:** the damage of *Tuchfühlung* and *Tiefflug* adds to *Sturmfront*'s, in the run modes to every damage card's (`riskFactor`): all three together ×2.7 instead of ×3.8.
- *Überspannung*: with *Zweite Zelle* only the second charge counts as full; the clock stands while no enemy is on the field. Shots in the air still land. The tornado has to grow
  again. Never together with *Dauertief*, not for the Mammatuswolke (its special is its attack).
- *Kopfgeld* comes at 30 and 60 % of a wave. *Sauerregen* does not double its elites. Left out of the last shop of a campaign and of the boss rush (`ShopContext.barred`); a
  locked one stays. In the world tour it is offered before a boss too, since more worlds follow.
- *Hitzegewitter*: its explosion now grows with the damage cards (`damageCards`). Before it did a fixed 10, worth 6 to 12 % in waves and nothing at bosses.

## 3. Look

*Tiefflug*: a dashed pencil circle behind the enemies. *Tuchfühlung*: ten strokes above the cloud, bright ones count and fade as the 3 s run out, a stroke springs from the shot that
missed, and the HUD names the bonus. *Überspannung*: an arc below the cloud and the special button's ring run down and turn red; once blown, dead sparks around the cloud. Reduced motion: the sparks stand still.

## 4. Measurements

Dodging bots, *Schwer*, a build of five to six cards; mean time of five bosses. The gust cloud is left out, its bots stay too far away.

| | rain | thundercell | swirl | rust | mammatus |
| --- | --- | --- | --- | --- | --- |
| without | 157 s | 180 s | 175 s | 147 s | 157 s |
| *Sturmfront* | 119 s | 120 s | 117 s | 113 s | 101 s |
| *Tuchfühlung* | 133 s | 146 s | 136 s | 133 s | 123 s |
| *Tiefflug*, playing as usual | 167 s | 193 s | 188 s | 155 s | 172 s |

- *Tuchfühlung* held 4 to 7 of its ten steps at bosses.
- *Tiefflug* with bots that go close (130 to 140 units): rain 143 → 133 s, hail 170 → 155 s, aurora 151 → 131 s, gust 168 → 162 s.
- *Kopfgeld*: coins dropped per wave 79 → 170 in the campaigns, 64 → 133 in the tour. In the waves the rain cloud took 17.0 instead of 13.7 hits a minute. The coins more than double: **first thing to
  lower** if it is too good (usual pile: about 125).
- The bots do not seek risk; the owner's playtest decides.

## 5. Synergies (built 2026-12-30)

A fifth synergy per cloud, always with a risk card, so the rule "base weapon + one card" stays. Swirl, gust and virga cloud get control instead of damage (area clouds were limited in 0.14.1).

| Cloud | Card | Synergy | Effect |
| --- | --- | --- | --- |
| Regenwolke | *Dauertief* | Landregen | 1 s of cloudburst every 12 s |
| Gewitterzelle | *Hitzegewitter* | Wärmegewitter | explosions throw a spark on |
| Regenbogenwolke | *Tuchfühlung* | Farbenspiel | near misses send a coloured light to the nearest enemy |
| Hagelwolke | *Tiefflug* | Steinschlag | stones pierce one enemy more nearby |
| Wirbelwolke | *Überspannung* | Sogtrichter | the waterspout swallows small shots |
| Böenwolke | *Tiefflug* | Grundböe | enemies hit nearby aim badly for 1 s |
| Polarlichtwolke | *Überspannung* | Protuberanz | a special fired within 2 s of being full lasts 30 % longer |
| Tornadowolke | *Hitzegewitter* | Feuersturm | kills in the funnel hold its stage for 1 s, even on the move |
| Blutschneewolke | *Tuchfühlung* | Blutrausch | rage does not sink while near misses count |
| Virgawolke | *Sturmfront* | Wolkenbank | enemies in the cold air shoot 20 % less often |
| Säurewolke | *Hitzegewitter* | Ätzdampf | explosions lay one stack of Zersetzt |
| Rostwolke | *Hitzegewitter* | Thermit | enemies killed by coloured drops explode 50 % larger |
| Mammatuswolke | *Tuchfühlung* | Unterdruck | near misses lengthen the pour, by 0.5 s at most |

Built in `sim.ts` (`steadyBurst` and what follows it, tests in `riskSynergies.test.ts`). Balance index of card + synergy against the plain cloud (bots that do not dodge, no special), in brackets the
same card on the rain cloud: *Farbenspiel* 1.37 (1.13), *Feuersturm* 1.24 (1.04), *Steinschlag* 1.24 (1.20), *Thermit* 1.08 (1.04), *Wärmegewitter* and *Ätzdampf* 1.07 (1.04); the others only change
control, the special or the pour. *Landregen* at every 8 s added 45 % to *Dauertief* (2.65 instead of 1.83), so it comes every 12 s: about half of the special the card takes away.
*Synergetiker* does not ask for them, *Perfekter Sturm* does.

## 6. Achievements

*Volles Blatt* asks for all 84 cards; already earned ones stay. *Kartenkenner* keeps its 60 cards (`LATE_CARDS`), so no cloud gets harder to unlock. With the synergies *Perfekter Sturm* would grow from 50 to 63, *Synergetiker* would stay.

**Rejected:** revenge shots of defeated enemies and strongly slowed shots (they fill the field), a bonus for moving (wiggling is enough), synergies of two cards (against the rule).
