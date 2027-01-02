# 27 – Thundercell: marking a target

Status: **implemented** for 0.16.0. Owner, 2027-01-02: a tap on an enemy marks it as the thundercell's preferred target. Chosen was variant A, **without a time limit**
(B: 3 s and a 2 s pause; C: as a card).

## Rules (`src/game/mark.ts`)

- **Effect:** every bolt of the thundercell strikes the marked target first, however far away it is, then jumps on as ever. Damage, rate and jumps stay. *Wetterleuchten* does not follow the mark.
- **It lasts** until the target is beaten, has left the field, or another one is marked. A boss part that cannot be hit for a while keeps its mark, and the bolt goes for the nearest meanwhile.
- **Touch and mouse:** a short tap on an enemy or a boss part, or up to a finger's width beside it, with the steering or a second finger. What counts is where the finger comes down: until it lifts, a fast enemy has moved on. Of several the shooter wins, then the nearest.
- **The special:** a two-finger tap still fires it, except with the thundercell on an enemy. Taps on the cloud, the button and empty ground fire as before. Flowers, animals and moths cannot be marked.
- **Keyboard E, gamepad X:** the nearest shooter or boss part; pressed again, the next one further away.
- **Look:** a yellow sight with a dark edge round the target; it turns slowly and closes in, with reduced motion or flashing it stands still.
- Told by the cloud's weapon text, the controls in the settings and the guide, and a loading tip only the thundercell gets.

## Measured

Why it helps: the bolt takes the target nearest to the cloud, and small enemies that never fire soak up many of them.

**Upper bound** (prototype, no cards, somebody who marks the nearest shooter at once and without a pause; city, forest, ocean, mine), enemy shots a second: *Schwer* wave 2 9.9 → 5.2, wave 4 22.4 → 17.5;
*Extrem* wave 1 3.9 → 0.6, wave 2 11.3 → 5.5, wave 4 23.2 → 17.8.

**As somebody might tap** (built; dodging bot, six campaigns, two runs each; marks the nearest shooter at most every 3 s or 1.5 s), hits a minute:

| | Wave 1 | Wave 2 | Wave 4 |
| --- | --- | --- | --- |
| *Schwer*, no marks | 6.5 | 17.5 | 17.9 |
| *Schwer*, every 3 s / 1.5 s | 6.1 / 4.3 | 15.4 / 16.9 | 17.4 / 16.3 |
| *Extrem*, no marks | 17.4 | 22.8 | 25.3 |
| *Extrem*, every 3 s / 1.5 s | 16.2 / 13.4 | 21.1 / 22.1 | 23.5 / 23.4 |

So it is a modest help, most of all in wave 1, and the price is that a few more of the small ones get away (up to 8 in 100). Should it turn out too strong in play, variant B is the next step.
