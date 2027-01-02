import { describe, expect, it } from 'vitest';
import { bossZones } from './boss';
import { CAMPAIGNS } from './campaigns';
import { MARK_REACH, markAt, markNext, markSpot, partOf } from './mark';
import { createBossWorld, createWorld, fireBolt, step, type Enemy, type World } from './sim';
import { makeEnemy } from './spawn';
import type { EnemyKind } from './enemies';
import { sectionFeatures } from './tips';

const DT = 1 / 60;
function world(avatar: World['avatar'] = 'thundercell'): World {
  const w = createWorld([], {}, 0, 1, 0, avatar, 'city');
  w.length = Infinity;
  w.invulnerable = 1e9;
  return w;
}
function put(w: World, kind: EnemyKind, x: number, y: number, hp = 1e6): Enemy {
  const e = makeEnemy(kind, x, y);
  e.hp = hp;
  e.fireCd = 1e9;
  w.enemies.push(e);
  return e;
}

/** Marking a target with the thundercell (owner, 2027-01-02; plan 27). */
describe('marked target', () => {
  it('is struck first, however far away it is; the bolt jumps on from there', () => {
    const w = world();
    const near = put(w, 'sootFlake', w.player.x, 150);
    const far = put(w, 'exhaustDrone', 300, 560);
    const beside = put(w, 'sootFlake', 270, 560);
    const hp = () => [near.hp, far.hp, beside.hp];
    fireBolt(w, 0, 10);
    expect(hp()).toEqual([1e6 - 10, 1e6, 1e6]);
    expect(markAt(w, 300, 560)).toBe(true);
    fireBolt(w, 1, 10);
    expect(near.hp).toBe(1e6 - 10);
    expect(far.hp).toBe(1e6 - 10);
    expect(beside.hp).toBeLessThan(1e6);
    // Heat Lightning goes its own way
    fireBolt(w, 0, 10, w.player, true);
    expect(near.hp).toBe(1e6 - 20);
  });

  it('a tap needs to land close by and takes the shooter of two; flowers, animals and empty spots are left to the special', () => {
    const w = world();
    const flake = put(w, 'sootFlake', 100, 300);
    const drone = put(w, 'exhaustDrone', 118, 300);
    put(w, 'bud', 200, 400);
    put(w, 'fish', 250, 400);
    expect(markAt(w, 100, 300)).toBe(true);
    expect(w.mark?.e).toBe(drone);
    drone.x = 300;
    expect(markAt(w, 100, 300)).toBe(true);
    expect(w.mark?.e).toBe(flake);
    for (const [x, y] of [[200, 400], [250, 400], [100, 300 + flake.r + 2 * MARK_REACH]]) expect(markAt(w, x, y)).toBe(false);
    expect(w.mark?.e).toBe(flake);
  });

  it('stays without a time limit, until the target is beaten or gone', () => {
    const w = world();
    const e = put(w, 'exhaustDrone', 200, 400);
    markAt(w, 200, 400);
    for (let t = 0; t < 8; t += DT) {
      e.x = e.baseX = 200;
      e.y = 400;
      step(w, DT, { dx: 0, dy: 0 });
    }
    expect(w.mark?.e).toBe(e);
    expect(markSpot(w)).toBe(e);
    e.hp = 0;
    step(w, DT, { dx: 0, dy: 0 });
    expect(w.mark).toBeNull();
    const gone = put(w, 'exhaustDrone', 200, 400);
    markAt(w, 200, 400);
    gone.y = -100;
    step(w, DT, { dx: 0, dy: 0 });
    expect(w.mark).toBeNull();
  });

  it('works on every boss: each part that can be hit can be marked and is struck first', () => {
    for (const c of CAMPAIGNS) {
      const w = createBossWorld({}, 0, 0, 'thundercell', c);
      w.invulnerable = 1e9;
      for (let t = 0; t < 12; t += DT) { w.fireCooldown = 9; step(w, DT, { dx: 0, dy: 0 }); }
      w.enemies = [];
      const zones = bossZones(w.boss!);
      expect(zones.length, c).toBeGreaterThan(0);
      for (const part of new Set(zones.map((z) => partOf(w, z)))) {
        w.mark = { part };
        const at = markSpot(w)!;
        w.arcs = [];
        fireBolt(w, 0, 0.001);
        expect(w.arcs[0].pts[1], c).toEqual([at.x, at.y]);
        w.mark = null;
        expect(markAt(w, at.x, at.y), c).toBe(true);
        expect((w.mark as World['mark'])?.part, c).toBeDefined();
      }
    }
  });

  it('E and the gamepad walk through the shooters, the nearest first', () => {
    const w = world();
    const a = put(w, 'exhaustDrone', 180, 200);
    const b = put(w, 'exhaustDrone', 180, 400);
    put(w, 'sootFlake', 180, 120);
    const order = [a, b, a].map(() => { markNext(w); return w.mark?.e; });
    expect(order).toEqual([a, b, a]);
  });

  it('is the thundercell\'s alone, and so is its loading tip', () => {
    const w = world('rainCloud');
    put(w, 'exhaustDrone', 200, 400);
    expect(markAt(w, 200, 400)).toBe(false);
    expect(markNext(w)).toBe(false);
    expect(sectionFeatures('city', 1)).not.toContain('mark');
    expect(sectionFeatures('city', 1, [], 'thundercell')).toContain('mark');
  });
});
