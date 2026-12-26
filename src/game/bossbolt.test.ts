import { describe, expect, it } from 'vitest';
import type { CampaignId } from './campaigns';
import type { Levels } from './cards';
import { bossZones } from './boss';
import type { AvatarId } from './save';
import { createBossWorld, step, type World } from './sim';

/** A boss world with every hit zone of the first phase open and nothing but the boss to hit. */
function open(campaign: CampaignId, levels: Levels = {}, avatar: AvatarId = 'thundercell'): World {
  const w = createBossWorld(levels, 0, 0, avatar, campaign);
  w.rand = () => 0.5;
  for (let t = 0; t < 20 && bossZones(w.boss!).length < 2; t += 1 / 60) {
    w.invulnerable = 9;
    w.fireCooldown = 9;
    step(w, 1 / 60, { dx: 0, dy: 0 });
  }
  w.enemies = [];
  w.arcs = [];
  return w;
}
/** One bolt; returns how many boss parts (or the shared core) lost hit points, and how many points the arc has. */
function bolt(w: World): { hurt: number; arc: number } {
  const own = [...new Set(bossZones(w.boss!).flatMap((z) => (z.part ? [z.part] : [])))];
  const parts = own.length ? own : [w.boss!.core];
  const before = parts.map((p) => p.hp);
  w.fireCooldown = 0;
  w.invulnerable = 9;
  step(w, 1 / 60, { dx: 0, dy: 0 });
  return { hurt: parts.filter((p, i) => p.hp < before[i]).length, arc: Math.max(0, ...w.arcs.map((a) => a.pts.length - 1)) };
}

/** Owner, 2026-12-26: the whole boss was one target, so jumps did nothing against it. */
describe('lightning on bosses', () => {
  it('jumps on to other parts with hit points of their own', () => {
    expect(bolt(open('mountains'))).toEqual({ hurt: 2, arc: 2 });
  });

  it('hits every part at most once, however often it jumps', () => {
    const w = open('mountains', { chainReaction: 3 });
    const parts = new Set(bossZones(w.boss!).map((z) => z.part)).size;
    expect(bolt(w)).toEqual({ hurt: parts, arc: parts });
    const c = open('prairie', { chainReaction: 3 });
    const own = new Set(bossZones(c.boss!).map((z) => z.part)).size;
    expect(bossZones(c.boss!).length).toBeGreaterThan(own);
    expect(bolt(c).arc).toBe(own);
  });

  it('counts zones that share hit points once (Factory Stack)', () => {
    const w = open('city', { chainReaction: 3 });
    expect(bossZones(w.boss!).length).toBeGreaterThan(1);
    expect(bolt(w)).toEqual({ hurt: 1, arc: 1 });
  });
});
