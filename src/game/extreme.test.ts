import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { coinWorth } from './coins';
import { EXTREME, HARD, hardBossHp, sectionTuning } from './difficulty';
import { ENEMY_DEFS, HARD_FOES } from './enemies';
import { midsOf } from './midboss';
import { makeEnemy } from './spawn';
import { createBossWorld, createMidWorld, createWorld, makeExtreme, step, type World } from './sim';
import { CROWD, SECTION_COUNT, buildSection, isHarmlessSmall } from './waves';
import { sectionKinds } from './tips';

const seq = (n: number) => { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
/** Runs `s` seconds without the cloud firing or being hit. */
const run = (w: World, s: number, each: () => void = () => {}) => {
  for (let t = 0; t < s; t += 0.02) { w.fireCooldown = 9; w.invulnerable = 9; each(); step(w, 0.02, { dx: 0, dy: 0 }); }
};

/** Difficulty "Extrem" (owner, 2026-12-28; plan 23): "Schwer" and a crowd of small enemies that never fire. */
describe('difficulty "Extrem"', () => {
  it('doubles the small enemies that never fire (half as many more in waves 1 and 2) and leaves the rest of "Schwer" as it is', () => {
    for (const c of CAMPAIGNS) for (let n = 1; n <= SECTION_COUNT; n++) {
      const hard = buildSection(n, c, true), extreme = buildSection(n, c, true, false, true);
      const crowd = extreme.filter((s) => s.crowd);
      if (n >= 4) expect(extreme.filter((s) => !s.crowd), `${c} ${n}`).toEqual(hard);
      else expect(extreme.filter((s) => !s.crowd && !ENEMY_DEFS[s.kind].hard).length, `${c} ${n}`).toBe(hard.length - 2);
      // a few late ones fall past the wave's last spawn time
      const small = hard.filter((s) => isHarmlessSmall(s.kind)).length;
      const share = n <= 2 ? EXTREME.early : EXTREME.crowd;
      expect(crowd.length / small, `${c} ${n}`).toBeGreaterThan(0.86 * share);
      expect(crowd.length).toBeLessThanOrEqual(small * share);
      for (const s of crowd) {
        expect(ENEMY_DEFS[s.kind].pattern).toBeUndefined();
        expect(CROWD[c]).toContain(s.kind);
        expect(s.x).toBeGreaterThan(20);
        expect(s.x).toBeLessThan(340);
      }
      expect(extreme.every((s, i) => i === 0 || extreme[i - 1].t <= s.t)).toBe(true);
    }
    for (const kinds of Object.values(CROWD)) for (const k of kinds) expect(isHarmlessSmall(k), k).toBe(true);
  });

  it('brings both hard-only enemies of the campaign from wave 1 on, and no more enemies for it (owner, 2027-01-02)', () => {
    for (const c of CAMPAIGNS) for (let n = 1; n <= 3; n++) {
      const hard = buildSection(n, c, true), extreme = buildSection(n, c, true, false, true).filter((s) => !s.crowd);
      const foes = extreme.filter((s) => ENEMY_DEFS[s.kind].hard);
      expect(foes.map((s) => s.kind), `${c} ${n}`).toEqual(HARD_FOES[c]);
      expect(foes[1].t - foes[0].t).toBeGreaterThan(8);
      expect(extreme.length, `${c} ${n}`).toBe(hard.length);
      expect(sectionKinds(c, n, true, true)).toEqual(expect.arrayContaining([...HARD_FOES[c]]));
    }
  });

  it('brings no more coins: the wave\'s budget is spread over more enemies', () => {
    const worth = (extreme: boolean) => {
      const script = buildSection(3, 'city', true, false, extreme);
      return createWorld(script, {}, 0, 3, 0, 'rainCloud', 'city', 0, true).coinRate * script.reduce((q, s) => q + coinWorth(s.kind), 0);
    };
    expect(worth(true)).toBeCloseTo(worth(false));
  });

  it('gives the prairie none of what makes it easier on "Schwer"; the other campaigns keep the values of "Schwer"', () => {
    for (const c of CAMPAIGNS) for (let n = 1; n <= SECTION_COUNT; n++) {
      const [hard, extreme] = [createWorld([], {}, 0, n, 0, 'rainCloud', c, 0, true), makeExtreme(createWorld([], {}, 0, n, 0, 'rainCloud', c, 0, true))];
      if (c !== 'prairie') { expect(extreme.tune).toEqual(hard.tune); continue; }
      expect(extreme.tune.hp).toBeCloseTo(sectionTuning(c, n).hp * HARD.hp);
      expect(extreme.tune.fire).toBeCloseTo(sectionTuning(c, n).fire * HARD.fire);
      expect(hard.tune.hp).toBeLessThan(extreme.tune.hp);
      expect(hard.tune.fire).toBeGreaterThan(extreme.tune.fire);
    }
    expect(hardBossHp('prairie', true)).toBe(HARD.bossHp);
    expect(hardBossHp('prairie')).toBeLessThan(HARD.bossHp);
    expect(hardBossHp('ocean', true)).toBe(hardBossHp('ocean'));
  });

  it('holds the crowd back while the field is full; the others come on time, and nobody is lost', () => {
    const w = makeExtreme(createWorld([{ t: 0.1, kind: 'sootFlake', x: 100, crowd: true }, { t: 0.2, kind: 'exhaustDrone', x: 200 }, { t: 9, kind: 'smogPuff', x: 100 }], {}, 0, 3, 0, 'rainCloud', 'city', 0, true));
    for (let i = 0; i < EXTREME.cap; i++) w.enemies.push(makeEnemy('smogPuff', 20 + (i % 9) * 40, 300 + Math.floor(i / 9) * 50));
    run(w, 1);
    expect(w.enemies.some((e) => e.kind === 'exhaustDrone')).toBe(true);
    expect(w.enemies.some((e) => e.kind === 'sootFlake')).toBe(false);
    w.enemies.splice(0, 9);
    run(w, 0.1);
    expect(w.enemies.some((e) => e.kind === 'sootFlake')).toBe(true);
  });

  it('sends groups of small harmless enemies at bosses and mid-bosses, only on "Extrem", and none once they have fallen', () => {
    for (const c of CAMPAIGNS) for (const extreme of [true, false]) {
      for (const make of [createBossWorld, createMidWorld]) {
        const w = make({}, 0, 0, 'rainCloud', c, 0, true);
        w.rand = seq(7);
        if (extreme) makeExtreme(w);
        const seen = new Set<object>();
        run(w, 14, () => { for (const e of w.enemies) if (CROWD[c].includes(e.kind)) seen.add(e); });
        if (extreme) expect(seen.size, `${c} ${make.name}`).toBeGreaterThanOrEqual(2 * EXTREME.group);
        const foe = w.boss?.core ?? w.mid!.e;
        const n = w.extreme?.cd;
        // some bosses have several bars and get up again: only the fallen ones
        run(w, 0.5, () => { foe.hp = 0; });
        if (extreme) expect(w.extreme!.cd, `${c} ${make.name}`).toBeGreaterThan(n! - 0.05);
      }
    }
  });

  it('gives the first of its two mid-bosses fewer hit points, the second those of "Schwer" (owner, 2026-12-28)', () => {
    for (const c of CAMPAIGNS) for (const kind of midsOf(c)) {
      const hp = (section: number, extreme: boolean) => {
        const w = createMidWorld({}, 0, 0, 'rainCloud', c, 0, true, false, kind, section);
        if (extreme) makeExtreme(w);
        run(w, 3);
        return w.mid!.maxHp;
      };
      // the prairie's hold out longer on "Extrem": nothing there makes them easier (owner, 2026-12-30)
      const second = hp(3, false) * (hardBossHp(c, true) / hardBossHp(c));
      expect(Math.abs(hp(2, true) - second * EXTREME.firstMid), kind).toBeLessThanOrEqual(1);
      expect(Math.abs(hp(4, true) - second), kind).toBeLessThanOrEqual(c === 'prairie' ? 1 : 0);
    }
  });
});
