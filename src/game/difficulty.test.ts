import { describe, expect, it } from 'vitest';
import { pressureRatio, sectionPressure } from './balance';
import { CAMPAIGNS } from './campaigns';
import { DIFFICULTY, SECTION_TUNING, sectionTuning } from './difficulty';
import { ENEMY_DEFS } from './enemies';
import { createWorld, step } from './sim';
import { SECTION_COUNT } from './waves';

describe('difficulty (difficulty.ts)', () => {
  it('the City is the reference: no section knobs, only the global ones', () => {
    for (let n = 1; n <= SECTION_COUNT; n++) expect(sectionTuning('city', n)).toEqual({ hp: DIFFICULTY.hp, fire: DIFFICULTY.fire });
    for (const c of CAMPAIGNS) expect(SECTION_TUNING[c]).toHaveLength(SECTION_COUNT);
    expect(sectionTuning('forest', SECTION_COUNT + 1)).toEqual({ hp: DIFFICULTY.hp, fire: DIFFICULTY.fire });
  });

  it("a section knob scales the hit points of the script's enemies, rounded to tens, and delays their volleys", () => {
    const w = createWorld([{ t: 0, kind: 'cup', x: 180 }, { t: 0, kind: 'blackSnow', x: 60, ice: true }], {}, 0, 1, 0, 'rainCloud', 'mountains');
    w.tune = { hp: 1.5, fire: DIFFICULTY.fire * 2 };
    step(w, 0.001, { dx: 0, dy: 0 });
    const cup = w.enemies.find((e) => e.kind === 'cup')!;
    const snow = w.enemies.find((e) => e.kind === 'blackSnow')!;
    expect(cup.hp).toBe(30);
    expect(snow.hp).toBe(20);
    expect(snow.ice).toBe(60);
    expect(cup.fireCd).toBeCloseTo(Math.min(ENEMY_DEFS.cup.fireInterval, 0.5) * 2, 2);
  });

  it('every campaign stays close to the City, section by section (hit points ±15 %, enemy shots ±25 %, the prairie fewer)', () => {
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const city = sectionPressure('city', n);
      for (const c of CAMPAIGNS) {
        if (c === 'city') continue;
        const r = pressureRatio(sectionPressure(c, n), city);
        expect(r.hp, `${c} section ${n}: hit points`).toBeGreaterThan(0.85);
        expect(r.hp, `${c} section ${n}: hit points`).toBeLessThan(1.15);
        // this counts the shots while little is shot down; in play the prairie, whose enemies live long, fired the most by far (owner, 2026-12-26)
        expect(r.shots, `${c} section ${n}: enemy shots`).toBeGreaterThan(c === 'prairie' ? 0.67 : 0.75);
        expect(r.shots, `${c} section ${n}: enemy shots`).toBeLessThan(1.25);
      }
    }
  }, 120000);
});
