import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { ENEMY_DEFS } from './enemies';
import { HARD } from './difficulty';
import { MID_OF, MID_SECTION, midDue, midHealth } from './midboss';
import { MID_CALM, createMidWorld, createWorld, sectionDone, step } from './sim';
import { SECTION_COUNT } from './waves';

const still = { dx: 0, dy: 0 };
/** The mid-boss wave past its moment of calm: the mid-boss comes in the next step. */
const ready = (campaign: (typeof CAMPAIGNS)[number], hard = false) => {
  const w = createMidWorld({}, 0, 0, 'rainCloud', campaign, 0, hard);
  w.time = w.length;
  w.invulnerable = Infinity;
  return w;
};

/** Mid-bosses between waves 3 and 4 (owner, 2026-12-19; plan 12). */
describe('mid-bosses', () => {
  it('come in a wave of their own after wave 3, only on "Schwer"; no ordinary wave has one', () => {
    expect(midDue(true)).toBe(true);
    expect(midDue(false)).toBe(false);
    for (const c of CAMPAIGNS) {
      const w = createMidWorld({}, 0, 0, 'rainCloud', c, 0, true);
      expect(w.midWave).toBe(true);
      expect(w.section).toBe(MID_SECTION);
      expect(w.script).toEqual([]);
      expect(w.midState).toBe('pending');
      for (let n = 1; n <= SECTION_COUNT; n++) for (const hard of [false, true]) {
        const o = createWorld([], {}, 0, n, 0, 'rainCloud', c, 0, hard);
        expect(o.midState).toBe('none');
        expect(o.midWave).toBe(false);
      }
    }
  });

  it('arrives after a moment of calm', () => {
    const w = createMidWorld({}, 0, 0, 'rainCloud', 'city', 0, true);
    for (let t = 0; t < MID_CALM - 0.1; t += 1 / 60) step(w, 1 / 60, still);
    expect(w.midState).toBe('pending');
    for (let t = 0; t < 0.2; t += 1 / 60) step(w, 1 / 60, still);
    expect(w.midState).toBe('active');
  });

  it('gives every campaign its own mid-boss', () => {
    expect(new Set(Object.values(MID_OF)).size).toBe(CAMPAIGNS.length);
    for (const c of CAMPAIGNS) expect(MID_OF[c]).toBeTruthy();
  });

  it('holds its wave open until it is beaten, and on "Schwer" it is tougher like a boss', () => {
    for (const c of CAMPAIGNS) {
      const w = ready(c);
      expect(sectionDone(w)).toBe(false);
      step(w, 1 / 60, still);
      expect(w.midState).toBe('active');
      expect(midHealth(w)).toBe(1);
      expect(w.mid!.maxHp).toBe(ENEMY_DEFS[MID_OF[c]].hp);
      expect(ready(c, true).midState).toBe('pending');
      const h = ready(c, true);
      step(h, 1 / 60, still);
      expect(h.mid!.maxHp).toBe(Math.round(ENEMY_DEFS[MID_OF[c]].hp * HARD.bossHp));
    }
  });

  it('runs every attack of both phases without breaking, and drops its coins when beaten', () => {
    for (const c of CAMPAIGNS) {
      for (const hard of [false, true]) {
        const w = ready(c, hard);
        w.rand = (() => {
          let s = 7;
          return () => ((s = (s * 16807) % 2147483647) / 2147483647);
        })();
        step(w, 1 / 60, still);
        const m = w.mid!;
        let shots = 0, fx = 0, minions = 0;
        for (let i = 0; i < 60 * 25; i++) {
          step(w, 1 / 60, still);
          shots = Math.max(shots, w.enemyShots.length);
          fx = Math.max(fx, w.midFx.length);
          minions = Math.max(minions, w.enemies.filter((e) => !e.mid && !e.part).length);
          w.enemyShots = [];
        }
        expect(w.status, c).toBe('playing');
        expect(shots + fx + minions, c).toBeGreaterThan(0);
        // into the second phase: buoys gone, half its health gone
        for (const p of m.parts) if (m.kind === 'ghostNet') p.hp = 0;
        m.e.hp = Math.floor(m.maxHp * 0.45);
        for (let i = 0; i < 60 * 25; i++) {
          step(w, 1 / 60, still);
          w.enemyShots = [];
        }
        expect(m.phase, c).toBe(2);
        expect(w.status, c).toBe('playing');
        // beaten: the wave can end and a pile of coins drops
        const before = w.coinDrops.length;
        m.e.hp = 0;
        step(w, 1 / 60, still);
        expect(w.midState, c).toBe('done');
        expect(w.coinDrops.length, c).toBeGreaterThan(before);
        for (let i = 0; i < 60 * 20 && !sectionDone(w); i++) {
          for (const e of w.enemies) e.hp = 0;
          w.enemyShots = [];
          step(w, 1 / 60, still);
        }
        expect(sectionDone(w), c).toBe(true);
      }
    }
  });

  it('bounces hits off its armour: the jam cars, the net while a buoy holds it', () => {
    const w = ready('ocean');
    step(w, 1 / 60, still);
    for (let i = 0; i < 200; i++) step(w, 1 / 60, still);
    const net = w.mid!.e;
    const hp = net.hp;
    // a drop straight into the net
    w.shots.push({ x: net.x, y: net.y + 4, vx: 0, vy: 0, r: 4, dmg: 50 });
    step(w, 1 / 60, still);
    expect(net.hp).toBe(hp);
  });
});
