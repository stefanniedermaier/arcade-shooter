# 15 – Hard-only enemies

Owner, 2026-12-20: every campaign gets **two enemies of its own that only come on *Schwer***, each with a new kind of
attack or mechanic. The concept (artifact *Schwer-Gegner Konzept*) was accepted as it stood: the names fit, the foes
also come in the world tour from lap 2, and all fourteen ship in one release (0.9.0).

## Rules

- **When:** only on *Schwer* and *Extrem* (plan 23) (and in the world tour as extras: from lap 2, since 0.13.1 from world 4 of lap 1, plan 16). They replace one of the wave's extra
  enemies (`withExtras` marks them `extra`), never a scripted one. Per wave (`HARD_FOE_AT`, a share of the wave's length):
  wave 1 none, waves 2 and 3 foe A at 35 %, wave 4 A at 30 % and B at 58 %, wave 5 A at 22 % and 72 % and B at 48 %.
  On *Extrem* both come from wave 1 on (`EXTREME_FOE_AT`, owner, 2027-01-02; plan 23).
  Never two of a kind alive at once (a spawn is skipped while one is).
- **No coins:** they pay points (180–220), never coins – *Schwer* should not become richer.
- **Not pushed:** Orkan, the ring's pull, the twister's lift, the funnel's throw and gust shots leave them where they are;
  their mechanics need their place.
- **Warnings:** every attack that is not a plain shot is announced (a dashed line, a ring, a glow) before it hurts.
- **Tips and guide:** each has a loading-screen tip (only shown on *Schwer* / where the tour sends them) and the guide lists them per
  campaign under *Nur auf „Schwer“ und „Extrem“*.

## The fourteen

| Campaign | Foe | Mechanic |
| -------- | --- | -------- |
| City | **Smog-Ampel** | green 3 s, amber 0.8 s (shots get a yellow rim), red 2 s: every enemy shot stops in the air, then all fly on 20 % faster |
| City | **Laubbläser-Drohne** | hovers halfway up, aims a dashed cone, then blows for 1.5 s: pushes the cloud and turns its drops aside |
| Forest | **Dornenranke** | a root on the ground; a dashed path shows where a vine grows towards the cloud; it stands 5 s as a wall, swallows drops and hits on contact; put out the root and every vine withers |
| Forest | **Zunderschwamm** | aims an arc of sparks at the nearest bud and sets it on fire; a burning bud shoots flames and lights its neighbours until 3 hits douse it |
| Mountains | **Eisspiegel** | turns slowly; drops on its mirror face bounce back as shots (rate-limited); edges, back, hail, bolts and piercing shots hurt it |
| Mountains | **Raureif-Geist** | snakes through the field leaving frost; on frost the cloud slides (grip 0.3); a cross of ice needles every 3 s; put out, its trail thaws |
| Ocean | **Vollgesogener Schwamm** | soaks up drops (40 % damage from rain and flakes) and swells; full, it bursts into a ring of one shot per 2 drops |
| Ocean | **Treibmine** | rises on a chain with a trigger ring; flown into or hit, it blinks 1 s and bursts into 10 shots and an oil slick |
| Mine | **Rüttelplatte** | stamps every 3.5 s: a quake ring with a marked gap crosses the field; the gap changes sides every time |
| Mine | **Grubenlore** | a switch box lays rails across the field; 1.2 s before each cart the branch it takes lights up; carts throw coal |
| Starry night | **Feuerwerksbatterie** | a dashed line marks the cloud's height, then three rockets climb there and burst into sideways sparks; each rocket put out lights a star |
| Starry night | **Bewegungsmelder** | fly fast inside its sensor cone and the light comes on for 2 s (every shooter sees you) and it fires a fast line |
| Prairie | **Heuschreckenschwarm** | flies to where the cloud was 1.2 s ago (a ring shows it), gathers and dashes every 4 s; every hit thins it out |
| Prairie | **Staubteufel** | catches enemy shots nearby and spins them; after 3 s they glow and it flings them all at the cloud |

## Deviations from the concept

- The **Rüttelplatte** does not shake coal off the belts, and its quake's gap alternates between two upper directions
  instead of turning by 90°. Owner, 2026-12-21: the gap is aimed at 32 % and 68 % of the field's width at the cloud's
  height and is 120 px wide there (`quakeGap`); it pointed 40° off straight up and was 50° wide, so at the cloud's height
  it opened at the edge or beyond.
- The **Vollgesogener Schwamm** takes 40 % damage from drops, so a plain rain cloud can still beat it.
- The **Grubenlore**'s cart throws its coal as four shots; the box leaves after 22 s.
- The **Bewegungsmelder**'s cone is narrower (half angle 0.3 rad).
- The **Treibmine** leaves an oil slick that swallows drops for 3 s.

## Code

`src/game/hardfoes.ts` (behaviour, world effects, tuning constants), defs in `enemies.ts` (`hard: true`), the schedule in
`waves.ts` (`withHardFoes`), drawing in `PlayField.vue` (`drawFoes`, `foeLook`), sprites in `scripts/sprites/lib.js`
(`HARD`). `?foe=<kind>` with `?debug=1` adds the foe three times to any wave, for testing.
