import { describe, expect, it } from 'vitest';
import { BOSS_HP, OPENING_Y, PHASE_AT } from './boss';
import { HIT_FLASH, HIT_FX_LIFE, createBossWorld, createWorld, step } from './sim';
import { makeEnemy } from './spawn';

const idle = { dx: 0, dy: 0 };
const drop = (x: number, y: number, dmg = 10) => ({ x, y, vx: 0, vy: 0, r: 3, dmg, pierce: 0, hit: new Set<object>() });

describe('hit feedback', () => {
  it('a hit that does damage flashes the enemy and leaves a burst; it fades after a moment', () => {
    const w = createWorld([], {}, 0, 1);
    w.fireCooldown = 1e9;
    const e = makeEnemy('smogPuff', 180, 500);
    w.enemies.push(e);
    w.shots.push(drop(e.x, e.y));
    step(w, 1 / 60, idle);
    expect(e.hp).toBeLessThan(20);
    expect(e.hitAt).toBeDefined();
    expect(w.hitFx.map((f) => f.kind)).toEqual(['hit']);
    for (let t = 0; t < HIT_FX_LIFE + 0.05; t += 1 / 60) step(w, 1 / 60, idle);
    expect(w.hitFx).toHaveLength(0);
  });

  it('a hit whose damage roll comes up empty shows a grey ping, no flash', () => {
    const w = createWorld([], {}, 0, 1);
    w.fireCooldown = 1e9;
    w.rand = () => 0.99;
    const e = makeEnemy('smogPuff', 180, 500);
    w.enemies.push(e);
    w.shots.push(drop(e.x, e.y, 5)); // half a hit: a 50 % chance, and the roll misses
    step(w, 1 / 60, idle);
    expect(e.hp).toBe(20);
    expect(e.hitAt).toBeUndefined();
    expect(w.hitFx.map((f) => f.kind)).toEqual(['block']);
  });

  it('marks a hit at most once per flash, however many drops land', () => {
    const w = createWorld([], {}, 0, 1);
    w.fireCooldown = 1e9;
    const e = makeEnemy('oilDrop', 180, 500);
    w.enemies.push(e);
    for (let i = 0; i < 5; i++) w.shots.push(drop(e.x, e.y));
    step(w, 1 / 60, idle);
    expect(w.hitFx).toHaveLength(1);
    expect(HIT_FLASH).toBeGreaterThan(1 / 60);
  });

  it('a hit on an ice shell chips the ice instead', () => {
    const w = createWorld([], {}, 0, 1);
    w.fireCooldown = 1e9;
    const e = makeEnemy('smogPuff', 180, 500);
    e.ice = 40;
    w.rand = () => 0; // drops do half damage to ice: make the roll land
    w.enemies.push(e);
    w.shots.push(drop(e.x, e.y));
    step(w, 1 / 60, idle);
    expect(e.hp).toBe(20);
    expect(w.hitFx.map((f) => f.kind)).toEqual(['ice']);
  });

  it('a shot stopped by a lid shows a grey ping; a hit on a boss zone lights the zone', () => {
    const w = createBossWorld({}, 0);
    w.fireCooldown = 99;
    const b = w.boss!;
    w.shots.push(drop(b.x, OPENING_Y));
    step(w, 0.001, idle);
    expect(w.hitFx.map((f) => f.kind)).toEqual(['zone']);
    b.core.hp = BOSS_HP * PHASE_AT[0];
    step(w, 0.01, idle);
    w.hitFx = [];
    w.shots.push(drop(b.x, OPENING_Y));
    step(w, 0.001, idle);
    expect(w.hitFx.map((f) => f.kind)).toEqual(['block']);
  });
});
