# 20 – Säurewolke / Acid Cloud

Status: **implemented** in 0.11.0 (owner, 2026-12-22: concept *Neue Wolken und Erfolge*, Fassung 2, with the owner's
mechanic: a drop that hits an enemy shot in the air slows it, takes on colour and hits harder, stackable). Numbers are
starting values for bot runs and playtests. Sketch: [sketches-new-clouds.html](../design/sketches/sketches-new-clouds.html).

## 1. Idea

Its *Ätztropfen* break down the dirt in the enemies' shots (soot, oil, smog) and take it up. A drop that hits a shot in
the air slows it, takes on colour and hits harder afterwards. The acid turns the enemies' dirt against them instead of
hurting the landscape. The cloud asks: **do I shoot through their volleys?**

## 2. Fit with the other clouds

Every other cloud only dodges shots. The Säurewolke stands in the volleys and shoots through them; the slowed shots are
easier to fly around afterwards. Nearest is the card *Windhose*, which blows shots away – here it is the base weapon,
and it turns them into damage.

## 3. Look

A round, somewhat heavy cloud in pale yellow-green with a darker olive shade – weather, not poison: no bright toxic
green, no skull. No face.

- **Drops** like rain drops, but green. A drop that hits a shot changes colour by stage: **green, yellow, orange,
  red-orange** (stages 0–4); from stage 3 it has a faint glow.
- **Slowed shots** stay fully visible, only paler with a **green rim** and a shorter trail – never translucent, so no
  one flies into a shot they took for harmless.

## 4. Base weapon, special

| | **Säurewolke** |
| - | -------------- |
| Base weapon | ***Ätztropfen* / Etching Drops**: drops like the rain cloud's, **15 % weaker**. A drop that meets an enemy shot **flies on**: the shot slows by **35 %**, with further hits down to **35 %** of its speed. The drop gains a **stage: +40 % damage**, at most **4** (+160 %). Hitting an enemy uses it up (no piercing). |
| Special | ***Säurenebel* / Acid Fog**: 4 s of fog over the field: every enemy shot, new ones too, flies at half speed, and every drop starts with 2 stages. |
| Special cases | shots stopped by the smog light count (they are still enemy shots); shots thrown back (dust devil, ice mirror) are enemy shots again. |
| Role | strong against enemies and bosses that shoot a lot, a slightly weaker rain cloud against quiet waves. |

## 5. Avatar cards

| # | Name (DE / EN) | R | Effect | Max |
| - | -------------- | - | ------ | --- |
| 62 | Weite Tropfen / Wide Drops | C | drops catch shots in a 40 % larger radius | 1 |
| 63 | Konzentrat / Concentrate | C | +1 stage at most. L2: +2 | 2 |
| 64 | Zersetzen / Corrode | R | a shot hit for the second time dissolves | 1 |
| 65 | Säurespritzer / Acid Splash | R | a drop with 3+ stages splashes two neighbours on impact, 30 % each | 1 |

## 6. Synergies

| Card | Synergy (DE / EN) | Bonus |
| --- | --- | --- |
| Nieselschleier | Saurer Niesel / Acid Drizzle | the drizzle slows shots too (no stages) |
| Unterkühlt | Saure Kälte / Acid Chill | slowed shots almost freeze: down to 20 % speed |
| Elektrisiert | Elektrolyse / Electrolysis | sparks of coloured drops carry their stages |
| Nässe | Säurebad / Acid Bath | a coloured drop that hits a wet enemy gives the next drop a stage |

## 7. Unlock

Key achievement *Hart gesotten* (all 7 bosses on Schwer) or 24 achievements (plan 17; 26 until 0.11.1).

## 8. Risks

- Its strength depends on the enemy: bosses and elites shoot a lot. The bots measure both; the 4-stage cap is the knob.
- Readability of slowed shots (above).
- Name: the tour already has the weather *Sauerregen*, hence *Ätztropfen*.
- Cost: drops against shots is a new check every frame (the hail cloud once had frame drops): measured.
