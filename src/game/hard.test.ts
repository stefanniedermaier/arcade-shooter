import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { bossZones } from './boss';
import { sectionPressure } from './balance';
import { ELITE_COINS, dropCoins } from './coins';
import { makeEnemy } from './spawn';
import { ENEMY_DEFS, HARD_FOES, type EnemyKind } from './enemies';
import { EASY, HARD, HARD_EASE, HARD_SWAP, hardBossHp, sectionTuning } from './difficulty';
import { createBossWorld, createWorld, step } from './sim';
import { HARD_FOE_AT, SECTION_COUNT, SECTION_LENGTHS, buildSection, isNormal, isSmall, withExtras } from './waves';

/** Difficulty "Schwer" (2026-12-13): more enemy fire, more small enemies, a tougher and faster boss. */
describe('difficulty "Schwer"', () => {
  it('shortens the time between volleys in every section', () => {
    for (const c of CAMPAIGNS) for (let n = 1; n <= SECTION_COUNT + 1; n++) {
      expect(sectionTuning(c, n, true).fire).toBeCloseTo(sectionTuning(c, n).fire * HARD.fire * (HARD_EASE[c]?.fire ?? 1));
      expect(sectionTuning(c, n, true).hp).toBeCloseTo(sectionTuning(c, n).hp * HARD.hp * (HARD_EASE[c]?.hp ?? 1));
    }
    // the prairie is a little easier (owner, 2026-12-27; half of it taken back 2026-12-30), its boss too
    // the ocean fires a little more often (owner, 2026-12-28)
    expect(Object.keys(HARD_EASE)).toEqual(['prairie', 'ocean']);
    expect(HARD_EASE.ocean).toEqual({ hp: 1, fire: 0.9, bossHp: 1 });
    expect(hardBossHp('city')).toBe(HARD.bossHp);
    expect(hardBossHp('prairie') / HARD.bossHp).toBeCloseTo(0.96);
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
      // the hard-only enemies (plan 15) take the place of extra ones: A from wave 2 (twice in wave 5), B from wave 4
      const foes = hard.filter((s) => ENEMY_DEFS[s.kind].hard);
      expect(foes.map((s) => s.kind), `${c} ${n}`).toEqual(HARD_FOE_AT[n - 1].flatMap((shares, ab) => shares.map((t) => ({ t, k: HARD_FOES[c][ab] }))).sort((a, b) => a.t - b.t).map((f) => f.k));
      expect(normal.some((s) => ENEMY_DEFS[s.kind].hard)).toBe(false);
      expect(hard.length - small(hard) - sturdy(hard) - foes.length).toBe(normal.length - small(normal) - sturdy(normal));
      expect(hard.every((s, i) => i === 0 || hard[i - 1].t <= s.t)).toBe(true);
      expect(Math.max(...hard.map((s) => s.t))).toBeLessThan(SECTION_LENGTHS[n - 1]);
      // the forest swaps some small shooters for normal enemies on top (HARD_SWAP)
      if (HARD_SWAP[c]?.to.flat().some(isNormal)) continue;
      normals += sturdy(normal);
      hardNormals += sturdy(hard) + hard.filter((s) => ENEMY_DEFS[s.kind].hard).length;
    }
    // over all campaigns: about 15 % more normal enemies, the hard-only ones counted with them (a few late extras fall past a section's last spawn time)
    expect(hardNormals / normals).toBeGreaterThan(1 + HARD.normalExtra - 0.03);
    expect(hardNormals / normals).toBeLessThan(1 + HARD.normalExtra + 0.03);
  });

  it('swaps some of the forest\'s ember sprites for enemies that do not fire (owner, 2026-12-26)', () => {
    const count = (l: ReturnType<typeof buildSection>, k: EnemyKind) => l.filter((s) => s.kind === k).length;
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const normal = buildSection(n, 'forest');
      const hard = buildSection(n, 'forest', true);
      const own = count(normal, 'emberSprite');
      expect(count(hard, 'emberSprite'), `wave ${n}`).toBe(own - Math.floor(own / HARD_SWAP.forest!.every));
      expect(hard.length, `wave ${n}`).toBeGreaterThan(normal.length);
      if (n < 3) expect(count(hard, 'glassShard')).toBe(0);
    }
    for (const kinds of HARD_SWAP.forest!.to) for (const k of kinds) expect(ENEMY_DEFS[k].pattern).toBeUndefined();
    // played, the forest still fires clearly more than on "Normal", but no more than the City on "Schwer" (it was up to 1.5 times)
    for (const n of [2, 5]) {
      const forest = sectionPressure('forest', n, true).played;
      expect(forest / sectionPressure('forest', n).played, `wave ${n}`).toBeGreaterThan(1.15);
      expect(forest, `wave ${n}`).toBeLessThan(sectionPressure('city', n, true).played);
    }
  }, 30000);

  it('turns some of the ocean\'s oil slicks into jelly bags, but not in the world tour (owner, 2026-12-28)', () => {
    const count = (l: ReturnType<typeof buildSection>, k: EnemyKind) => l.filter((s) => s.kind === k).length;
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const normal = buildSection(n, 'ocean');
      const hard = buildSection(n, 'ocean', true);
      const tour = buildSection(n, 'ocean', true, true);
      const own = count(normal, 'oilSlick');
      expect(count(hard, 'oilSlick'), `wave ${n}`).toBe(own - Math.floor(own / HARD_SWAP.ocean!.every));
      expect(count(hard, 'jellyBag'), `wave ${n}`).toBeGreaterThan(count(tour, 'jellyBag'));
      expect(count(tour, 'oilSlick'), `wave ${n}`).toBeGreaterThanOrEqual(own);
      expect(hard.length).toBe(tour.length);
    }
  });

  it('aims a toxic drum\'s ring at the cloud on "Schwer", with 8 shots instead of 6 (owner, 2026-12-28)', () => {
    for (const hard of [false, true]) {
      const w = createWorld([], {}, 0, 2, 0, 'rainCloud', 'ocean', 0, hard);
      w.fireCooldown = 999;
      w.invulnerable = 999;
      const drum = makeEnemy('toxicDrum', 90, 420);
      w.enemies.push(drum);
      for (let t = 0; t < 12 && !w.enemyShots.length; t += 0.02) step(w, 0.02, { dx: 0, dy: 0 });
      expect(w.enemyShots.length).toBe(hard ? 8 : 6);
      if (!hard) continue;
      const s0 = w.enemyShots[0];
      const off = w.enemyShots.map((s) => Math.abs(Math.atan2(s.vy, s.vx) - Math.atan2(w.player.y - s0.y, w.player.x - s0.x)));
      expect(Math.min(...off)).toBeLessThan(0.05);
    }
  });

  it('swaps some of the prairie\'s spray cans for chaff swirls (owner, 2026-12-26)', () => {
    const count = (l: ReturnType<typeof buildSection>, k: EnemyKind) => l.filter((s) => s.kind === k).length;
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const normal = buildSection(n, 'prairie');
      const hard = buildSection(n, 'prairie', true);
      const own = count(normal, 'sprayCan');
      expect(count(hard, 'sprayCan'), `wave ${n}`).toBe(own - Math.floor(own / HARD_SWAP.prairie!.every));
      expect(count(hard, 'chaffSwirl'), `wave ${n}`).toBeGreaterThan(count(normal, 'chaffSwirl'));
    }
    expect(ENEMY_DEFS.chaffSwirl.pattern).toBeUndefined();
    // still more fire than on "Normal"; 1.15 until the prairie was eased (owner, 2026-12-27)
    for (const n of [2, 4]) expect(sectionPressure('prairie', n, true).played / sectionPressure('prairie', n).played, `wave ${n}`).toBeGreaterThan(1.07);
  }, 30000);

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
    // not the forest and the prairie: there some shooters come as other enemies (HARD_SWAP, tested above)
    for (const c of ['city', 'mountains', 'night'] as const) {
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
