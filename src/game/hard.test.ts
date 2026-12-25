import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { bossZones } from './boss';
import { sectionPressure } from './balance';
import { ELITE_COINS, dropCoins } from './coins';
import { makeEnemy } from './spawn';
import { ENEMY_DEFS, HARD_FOES, type EnemyKind } from './enemies';
import { EASY, HARD, sectionTuning } from './difficulty';
import { createBossWorld, createWorld, step } from './sim';
import { HARD_FOE_AT, SECTION_COUNT, SECTION_LENGTHS, buildSection, isNormal, isSmall, withExtras } from './waves';

/** Difficulty "Schwer" (2026-12-13): more enemy fire, more small enemies, a tougher and faster boss. */
describe('difficulty "Schwer"', () => {
  it('shortens the time between volleys in every section', () => {
    for (const c of CAMPAIGNS) for (let n = 1; n <= SECTION_COUNT + 1; n++) {
      expect(sectionTuning(c, n, true).fire).toBeCloseTo(sectionTuning(c, n).fire * HARD.fire);
      expect(sectionTuning(c, n, true).hp).toBeCloseTo(sectionTuning(c, n).hp * HARD.hp);
    }
    expect(createWorld([], {}, 0, 2, 0, 'rainCloud', 'forest', 0, true).tune.fire).toBeLessThan(createWorld([], {}, 0, 2, 0, 'rainCloud', 'forest').tune.fire);
  });

  it('adds small enemies to every section, about 15 % more normal ones, and keeps everything else', () => {
    let normals = 0, hardNormals = 0;
    for (const c of CAMPAIGNS) for (let n = 1; n <= SECTION_COUNT; n++) {
      const normal = buildSection(n, c);
      const hard = buildSection(n, c, true);
      const small = (l: typeof normal) => l.filter((s) => isSmall(s.kind)).length;
      const sturdy = (l: typeof normal) => l.filter((s) => isNormal(s.kind)).length;
      expect(small(hard), `${c} ${n}`).toBeGreaterThan(small(normal));
      expect(sturdy(hard), `${c} ${n}`).toBeGreaterThanOrEqual(sturdy(normal));
      normals += sturdy(normal);
      hardNormals += sturdy(hard) + hard.filter((s) => ENEMY_DEFS[s.kind].hard).length;
      // the hard-only enemies (plan 15) take the place of extra ones: A from wave 2 (twice in wave 5), B from wave 4
      const foes = hard.filter((s) => ENEMY_DEFS[s.kind].hard);
      expect(foes.map((s) => s.kind), `${c} ${n}`).toEqual(HARD_FOE_AT[n - 1].flatMap((shares, ab) => shares.map((t) => ({ t, k: HARD_FOES[c][ab] }))).sort((a, b) => a.t - b.t).map((f) => f.k));
      expect(normal.some((s) => ENEMY_DEFS[s.kind].hard)).toBe(false);
      expect(hard.length - small(hard) - sturdy(hard) - foes.length).toBe(normal.length - small(normal) - sturdy(normal));
      expect(hard.every((s, i) => i === 0 || hard[i - 1].t <= s.t)).toBe(true);
      expect(Math.max(...hard.map((s) => s.t))).toBeLessThan(SECTION_LENGTHS[n - 1]);
    }
    // over all campaigns: about 15 % more normal enemies, the hard-only ones counted with them (a few late extras fall past a section's last spawn time)
    expect(hardNormals / normals).toBeGreaterThan(1 + HARD.normalExtra - 0.03);
    expect(hardNormals / normals).toBeLessThan(1 + HARD.normalExtra + 0.03);
  });

  it('brings a second small enemy from the other side, never a flower, elite or ground unit', () => {
    const out = withExtras([
      { t: 1, kind: 'smogPuff', x: 60 },
      { t: 1.2, kind: 'smogPuff', x: 60 },
      { t: 2, kind: 'smogPuff', x: 170 },
      { t: 3, kind: 'sunflower', x: 100 },
      { t: 4, kind: 'oilDrop', x: 100 },
      { t: 5, kind: 'smokestack', x: 100 },
    ]);
    expect(out).toHaveLength(7);
    expect(out[3]).toEqual({ t: 2 + HARD.extraDelay, kind: 'smogPuff', x: 230, extra: true });
    expect((['sunflower', 'oilDrop', 'smokestack'] as const).map(isSmall)).toEqual([false, false, false]);
  });

  it('brings a second normal enemy for every 15 % of them, spread over the wave', () => {
    const kind = (Object.keys(ENEMY_DEFS) as EnemyKind[]).find(isNormal)!;
    const out = withExtras(Array.from({ length: 20 }, (_, i) => ({ t: i, kind, x: 60 })));
    expect(out).toHaveLength(23);
    expect(out.filter((s) => s.x !== 60).every((s) => s.x === 300 && s.t % 1 === HARD.extraDelay)).toBe(true);
  });

  it('makes the enemies of a section fire clearly more', () => {
    for (const c of ['city', 'forest', 'prairie'] as const) {
      const normal = sectionPressure(c, 3);
      const hard = sectionPressure(c, 3, true);
      expect(hard.threat / normal.threat, c).toBeGreaterThan(1.3);
      expect(hard.enemies).toBeGreaterThan(normal.enemies);
    }
    // plays six sections: about 3 s alone, more than the default 5 s on a busy runner
  }, 30000);

  it('lets a boss take half as much damage again', () => {
    const hit = (hard: boolean) => {
      const w = createBossWorld({}, 0, 0, 'rainCloud', 'city', 0, hard);
      w.rand = () => 0;
      const z = bossZones(w.boss!)[0];
      const before = w.boss!.core.hp;
      w.shots.push({ x: z.x, y: z.y, vx: 0, vy: 0, r: 4, dmg: 300, pierce: 0, hit: new Set() });
      w.fireCooldown = 1e9;
      step(w, 1 / 60, { dx: 0, dy: 0 });
      return before - w.boss!.core.hp;
    };
    expect(hit(false)).toBe(300);
    expect(hit(true)).toBeCloseTo(300 / HARD.bossHp);
  });

  it('runs the boss clock faster', () => {
    const normal = createBossWorld({}, 0, 0, 'rainCloud', 'mine');
    const hard = createBossWorld({}, 0, 0, 'rainCloud', 'mine', 0, true);
    for (const w of [normal, hard]) {
      w.invulnerable = 1e9;
      for (let i = 0; i < 60; i++) step(w, 1 / 60, { dx: 0, dy: 0 });
    }
    expect(hard.boss!.t).toBeCloseTo(normal.boss!.t * HARD.bossPace);
  });
});

/** Difficulty "Einfach" (2026-12-14): a little less enemy fire, a boss that falls sooner, more coins. */
describe('difficulty "Einfach"', () => {
  it('lengthens the time between volleys a little and keeps the enemies', () => {
    for (const c of CAMPAIGNS) for (let n = 1; n <= SECTION_COUNT + 1; n++) {
      expect(sectionTuning(c, n, false, true).fire).toBeCloseTo(sectionTuning(c, n).fire * EASY.fire);
      expect(sectionTuning(c, n, false, true).hp).toBe(sectionTuning(c, n).hp);
    }
    expect(EASY.fire).toBeGreaterThan(1);
    expect(EASY.fire).toBeLessThan(1.25);
    const easy = createWorld(buildSection(2, 'forest'), {}, 0, 2, 0, 'rainCloud', 'forest', 0, false, true);
    const normal = createWorld(buildSection(2, 'forest'), {}, 0, 2, 0, 'rainCloud', 'forest');
    expect(easy.easy).toBe(true);
    expect(easy.tune.fire).toBeGreaterThan(normal.tune.fire);
    expect(easy.coinRate).toBeCloseTo(normal.coinRate * EASY.coins);
    // "Schwer" wins if both are asked for
    expect(createWorld([], {}, 0, 2, 0, 'rainCloud', 'forest', 0, true, true).easy).toBe(false);
  });

  it('the pile of an elite on "Einfach" is whole coins (2026-12-15: they were five coins of 4.8)', () => {
    const w = createWorld([], {}, 0, 2, 0, 'rainCloud', 'forest', 0, false, true);
    w.coinRate = 0;
    dropCoins(w, makeEnemy('emberCone', 180, 300));
    const values = w.coinDrops.map((c) => c.value);
    expect(values).toHaveLength(5);
    expect(values.every(Number.isInteger)).toBe(true);
    expect(values.reduce((a, b) => a + b, 0)).toBe(Math.round(ELITE_COINS * EASY.coins));
  });

  it('lets a boss fall a little sooner', () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'city', 0, false, true);
    w.rand = () => 0;
    const z = bossZones(w.boss!)[0];
    const before = w.boss!.core.hp;
    w.shots.push({ x: z.x, y: z.y, vx: 0, vy: 0, r: 4, dmg: 300, pierce: 0, hit: new Set() });
    w.fireCooldown = 1e9;
    step(w, 1 / 60, { dx: 0, dy: 0 });
    expect(before - w.boss!.core.hp).toBeCloseTo(300 / EASY.bossHp);
  });
});
