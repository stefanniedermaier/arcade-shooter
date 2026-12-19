# 13 – Endless mode (draft)

Owner, 2026-12-19: a draft for an endless mode. Nothing is built yet; the open questions at the end are for the owner.

## Idea

The campaign is a story with an end: five waves, the boss, a healed landscape. The endless mode asks a different
question: **how far does this cloud get in this campaign?** The run goes on in **cycles**; every cycle is a little
harder and a little stranger than the last, and the run ends with the first hit (Cloud Cover aside), as always. What
counts is the wave reached and the points.

It reuses what is there – the campaigns' waves, elites, mid-bosses (plan 12), bosses, the shop and the cards – and
adds three things: **escalation**, **weather modifiers** and **cards past their last level**.

## Access

- Per campaign: the endless mode of a campaign opens once its boss has fallen on *Normal* or *Schwer* (`cleared`), with
  any cloud. A run plays one campaign with one cloud (restricted campaigns keep their cloud rule).
- In the campaign choice a switch **Kampagne / Endlos** next to the difficulty slider; with *Endlos* the slider is
  hidden (the endless mode has its own scaling, see below). The cloud choice and loading stay the same.
- The Playtest panel gets *Endlos* and a start cycle.

## Run structure

One cycle = the campaign's run without its end:

| Step | Content |
| ---- | ------- |
| Waves 1–3 | the campaign's waves 1–3, escalated (see below) |
| Shop after each wave | as now |
| Mid-boss wave | the campaign's mid-boss (plan 12), in **every** cycle |
| Waves 4–5 | waves 4–5, escalated |
| Boss | the campaign's boss with all its phases |
| **Cycle change** | instead of the win screen: a short banner *Zyklus 2*, the weather modifier of the new cycle (below), then the shop with a sure epic card |

The landscape does not heal for good: after the boss the background heals for a moment (the win picture), then the
pollution comes back for the next cycle – the endless mode is the fight that never quite ends. Counting: wave 1 of
cycle 2 is wave 8 overall (5 waves, the mid-boss wave, the boss).

## Escalation per cycle

Cycle 1 plays like *Normal*. Each later cycle `k` (k = 2, 3, …) adds:

| What | Per cycle | Cap |
| ---- | --------- | --- |
| Enemy hit points | ×1.2 (compound: cycle 3 ×1.44, cycle 5 ×2.07) | none – damage cards keep up only so far, that is the end |
| Time between volleys | ×0.92 | 0.55 of Normal |
| Extra enemies | like *Schwer*: from cycle 2 every second small enemy, from cycle 3 also 15 % of the normal ones, from cycle 4 30 % | 30 % |
| Enemy shot speed | +4 % | +25 % |
| Boss and mid-boss | hit points ×1.3, pace ×1.05 | pace ×1.3 |
| Coins | +10 % (the cards get dearer to max out, see below) | none |

Escalation is one function `endlessTuning(cycle, section)` next to `sectionTuning`; the waves come from
`buildSection` with the extras of `withExtras` turned up by cycle. Everything is deterministic per cycle, so balance
tests can play cycles 1–4 with bots (`balance.ts`) and check that a cloud with a typical card set reaches cycle 3.

## Weather modifiers

From cycle 2 each cycle brings one **weather modifier** for its whole cycle, from cycle 4 two. It is announced at the
cycle change with a pictogram (hatched like the cards) and shown as a small sign in the HUD. Only modifiers that fit
the campaign are drawn (no rain on the night sky, no fog in the mine), never the same twice in a row.

| Modifier | Effect | Counter-play |
| -------- | ------ | ------------ |
| **Nebelbank** (fog) | enemies further than 220 px from the cloud are drawn faint, their shots show 0.3 s later | stay low, read the warnings |
| **Föhnsturm** | the wind (as in the mine) blows across the field in all campaigns, enemy shots drift | aim with the wind |
| **Hitzeglocke** | enemy shots 15 % faster, but the cloud's special charges 20 % faster | use the special more |
| **Sauerregen** | elites come twice as often and drop twice the coins | greed vs. risk |
| **Smogdecke** | every 8 s a band of smog drifts down the field; drops inside it lose half their damage | dodge sideways |
| **Gewitterfront** | every 12 s a lightning strike is marked on the field (1 s) and hits there – enemies too | lure enemies under it |
| **Kältewelle** | everything moves 15 % slower – enemies, their shots, the cloud | steadier, but long fights |
| **Goldregen** | coins worth +50 %, but they fall faster and vanish after 5 s | collect actively |

Modifiers are data (`ENDLESS_MODS` with campaign filter, pictogram, i18n) plus small hooks in `step`; the strongest
ones (fog, smog) get their own render layer. Reduced motion and reduced flashing apply to them as everywhere.

## Cards past their last level

In a long run the cards run out: by cycle 3 a good build has maxed what it wants, and coins pile up. So:

- **Überladung** (overcharge): once every card the shop could offer is at its last level, the shop offers
  *Überladung* cards instead – +8 % damage, +5 % fire rate, +6 % special charge, +5 % coin value – that stack without
  a cap but get 25 % dearer each time.
- Rerolls get dearer per cycle (+1 coin), so coins stay worth something.
- No new card pool otherwise: the endless mode should test builds, not need its own.

## Score and records

- Points as in the campaign, times a **cycle multiplier** (cycle 2 ×1.25, cycle 3 ×1.5, … +0.25 per cycle).
- Saved per campaign and cloud: **furthest wave** and **best points** with the date (`endless` in the save data; new
  save version with a migration that adds an empty record). The campaign choice shows the furthest wave under the
  *Endlos* switch; the statistics page gets an *Endlos* table (campaigns × clouds, furthest wave).
- The game-over screen shows: wave reached (*Zyklus 3 · Welle 4*), points, the new record if any, the modifiers of
  the cycle, the cards. Sharing (src/share.ts) gets an endless card: the campaign, the cloud and *Welle 19*.
- `totals` counts endless runs as runs; they never count as a boss win and unlock nothing.

## Long runs

- **Interrupting:** a run can last 30+ minutes. After each shop the run is saved as a **checkpoint** (cycle, wave,
  cards, coins, points, modifiers) like the retry checkpoint of *Einfach*; leaving the app and coming back offers
  *Endlos fortsetzen*. A checkpoint is used once (no save-scumming: a hit deletes it).
- **Performance:** enemy counts grow with the extras; a cap of live enemies (as `MEADOW_CAP` for flowers) keeps phones
  steady, extras wait while the field is full. Hit points stay rounded to tens; points as integers.
- **Numbers:** escalation is compound, so cycle 10 is about 6× the hit points – a natural end even for the strongest
  builds. If testers reach cycle 8+ regularly, raise the rate rather than add a hard stop.

## HUD and texts

- HUD: *Zyklus 2 · Welle 3* instead of *Welle 3/5*; the modifier signs under the coins; the boss bar as usual.
- Banners at the cycle change (*Zyklus 3* and the modifiers' names) – with the screen-reader announcement.
- Weather Guide: a section *Endlos* (escalation in plain words, the modifiers with their pictograms).
- i18n de/en for everything; static SEO page of the Weather Guide gets the section.

## Code sketch

- `src/game/endless.ts`: `ENDLESS_MODS`, `endlessTuning(cycle, section)`, `pickMods(cycle, campaign, rand)`,
  `cycleMultiplier`, overcharge cards.
- `sim.ts`: `World.endless?: { cycle: number; mods: ModId[] }`; `createWorld` / `createMidWorld` / `createBossWorld`
  take it; the tuning and the boss factors read it; mod hooks in `step`.
- `PlayField.vue`: the run's sequence (`next`) loops after the boss instead of ending; HUD, banners, checkpoint.
- `save.ts`: `endless` records, checkpoint, migration. `CampaignScreen.vue`: the switch and the record.
- Tests: tuning grows per cycle and keeps its caps; mods only where they fit; the sequence 1–3, mid, 4–5, boss, cycle 2;
  records and checkpoint; a bot run reaches cycle 2 with a typical build.

## Milestones

1. **Loop:** cycles, escalation, the mid-boss in every cycle, HUD *Zyklus · Welle*, game over with the wave reached.
2. **Records:** save data, campaign choice, statistics, sharing.
3. **Weather modifiers:** four first (Nebelbank, Föhnsturm, Hitzeglocke, Goldregen), then the rest.
4. **Long runs:** overcharge cards, checkpoint, enemy cap.
5. **Balance:** bot runs and playtests; tune the escalation so a good run ends in cycle 3–5.

## Open questions for the owner

1. Access: per campaign after its boss (as drafted), or one endless mode once all campaigns are beaten?
2. Difficulty: one scaling for all (as drafted), or start on *Einfach* / *Normal* / *Schwer* with a points factor?
3. Cycles: always the same campaign (as drafted), or from cycle 2 the next campaign's waves and boss – a world tour?
4. Modifiers: drawn at random (as drafted), or a choice of two at each cycle change, the harder one with more points?
5. Checkpoint for long runs: wanted, or should a run always be played in one go?
