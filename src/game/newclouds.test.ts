import { describe, expect, it } from 'vitest';
import { type Levels } from './cards';
import { FIELD_H } from './field';
import { ROT_BONUS, ROT_KEEP, ROT_MAX, rotFactor, COLD_LIFE, RAGE_KILL, RAGE_PIERCE, SCOUR_MAX, VIRGA_STREAKS, activateSpecial, createWorld, rageStage, step, virgaReach, type Enemy, type World } from './sim';
import type { AvatarId } from './save';

const idle = { dx: 0, dy: 0 };
function quiet(avatar: AvatarId, levels: Levels = {}): World {
  const w = createWorld([], levels, 0, 1, 0, avatar);
  w.rand = () => 0.5;
  w.invulnerable = 99;
  w.length = Infinity;
  return w;
}
const enemy = (x: number, y: number, hp = 100000, r = 17): Enemy => ({ kind: 'smogPuff', x, y, baseX: x, hp, r, age: 0, phase: 0, fireCd: 99, stun: 0 });
const run = (w: World, s: number) => { for (let t = 0; t < s; t += 1 / 60) step(w, 1 / 60, idle); };

describe('Blutschnee (plan 18)', () => {
  it('fires three flakes that lay Schliff, up to six stacks', () => {
    const w = quiet('bloodSnowCloud');
    step(w, 1 / 60, idle);
    expect(w.shots.filter((s) => s.kind === 'bflake')).toHaveLength(3);
    const e = enemy(w.player.x, w.player.y + 120);
    e.baseX = e.x;
    w.enemies.push(e);
    run(w, 3);
    expect(e.scour).toBe(SCOUR_MAX[0]);
  });

  it('gains rage by kills, pierces with its stages and decays after a pause', () => {
    const w = quiet('bloodSnowCloud');
    for (let i = 0; i < 9; i++) {
      const e = enemy(w.player.x, w.player.y + 60, 1);
      w.enemies.push(e);
      step(w, 1 / 60, idle);
      run(w, 0.3);
    }
    expect(w.rage).toBeGreaterThanOrEqual(RAGE_KILL * 8);
    expect(rageStage(w)).toBeGreaterThanOrEqual(1);
    w.fireCooldown = 0;
    step(w, 1 / 60, idle);
    const flake = w.shots.filter((s) => s.kind === 'bflake').at(-1)!;
    expect(flake.pierce).toBe(RAGE_PIERCE[rageStage(w)]);
    const before = w.rage;
    run(w, 4);
    expect(w.rage).toBeLessThan(before);
  });

  it('Rote Lawine: instant frenzy, then the rage returns', () => {
    const w = quiet('bloodSnowCloud');
    w.special.charge = 1;
    w.rage = 30;
    activateSpecial(w);
    expect(rageStage(w)).toBe(3);
    run(w, 4.2);
    expect(w.rage).toBeLessThanOrEqual(30);
  });
});

describe('Virga (plan 19)', () => {
  it('rains in four streaks only down to half the field, leaving a cold layer that chills', () => {
    const w = quiet('virgaCloud');
    step(w, 1 / 60, idle);
    const drops = w.shots.filter((s) => s.virga !== undefined);
    expect(drops).toHaveLength(VIRGA_STREAKS);
    expect(virgaReach(w)).toBe(FIELD_H * 0.5);
    run(w, 1.5);
    expect(w.shots.every((s) => s.y <= w.player.y + virgaReach(w) + 20)).toBe(true);
    expect(w.colds.length).toBeGreaterThan(0);
    expect(w.colds[0].max).toBe(COLD_LIFE);
    const c = w.colds[0];
    const e = enemy(c.x, c.y);
    w.enemies.push(e);
    step(w, 1 / 60, idle);
    expect(e.chill).toBeGreaterThan(0);
  });

  it('the downburst stops the lower half and lays a layer across the field', () => {
    const w = quiet('virgaCloud');
    const e = enemy(100, FIELD_H - 100);
    w.enemies.push(e);
    w.special.charge = 1;
    activateSpecial(w);
    expect(e.stun).toBeGreaterThan(0);
    expect(w.colds.some((c) => c.w >= 360)).toBe(true);
  });
});

describe('Säurewolke (plan 20, Fassung 2)', () => {
  it('fires a narrow stream of pearls that lay Zersetzt, up to five stacks, and Zersetzt adds damage', () => {
    const w = quiet('acidCloud');
    step(w, 1 / 60, idle);
    expect(w.shots.filter((s) => s.bead)).toHaveLength(1);
    const e = enemy(w.player.x, w.player.y + 120);
    w.enemies.push(e);
    run(w, 3);
    expect(e.rot).toBe(ROT_MAX);
    expect(rotFactor(w, e)).toBeCloseTo(1 + ROT_MAX * ROT_BONUS);
  });

  it('a pearl dissolves the enemy shot it meets and is used up; Zerfressen lets it fly on', () => {
    const w = quiet('acidCloud');
    const es = { x: 0, y: 0, vx: 0, vy: 0, r: 5 };
    w.enemyShots.push(es);
    const bead = { x: 0, y: 0, vx: 0, vy: 0, r: 3, dmg: 4, pierce: 0, hit: new Set<Enemy>(), bead: true };
    w.shots.push(bead);
    step(w, 1 / 60, idle);
    expect(w.enemyShots).not.toContain(es);
    expect(w.shots).not.toContain(bead);
    const c = quiet('acidCloud', { corrode: 1 });
    c.fireCooldown = 99;
    const a = { x: 0, y: 0, vx: 0, vy: 0, r: 5 };
    const b = { x: 0, y: 2, vx: 0, vy: 0, r: 5 };
    c.enemyShots.push(a, b);
    const bead2 = { x: 0, y: 0, vx: 0, vy: 0, r: 3, dmg: 4, pierce: 0, hit: new Set<Enemy>(), bead: true };
    c.shots.push(bead2);
    step(c, 1 / 60, idle);
    expect(c.enemyShots).toHaveLength(0);
    expect(c.shots).toContain(bead2);
  });

  it('stacks wear off after a pause, and a dying enemy passes half of them on', () => {
    const w = quiet('acidCloud');
    w.fireCooldown = 99;
    const a = enemy(200, 400, 1);
    const b = enemy(240, 400);
    a.rot = 5;
    a.rotT = 4;
    w.enemies.push(a, b);
    w.shots.push({ x: 200, y: 400, vx: 0, vy: 0, r: 3, dmg: 50, pierce: 0, hit: new Set(), bead: true });
    step(w, 1 / 60, idle);
    expect(b.rot).toBe(3);
    w.fireCooldown = 99;
    for (let t = 0; t < ROT_KEEP + 0.2; t += 1 / 60) { w.fireCooldown = 99; step(w, 1 / 60, idle); }
    expect(b.rot).toBe(0);
  });

  it('Säurespritzer: a kill splashes stacks and damage on the neighbours', () => {
    const w = quiet('acidCloud', { acidSplash: 1 });
    w.fireCooldown = 99;
    const a = enemy(200, 400, 1);
    const b = enemy(240, 400);
    w.enemies.push(a, b);
    w.shots.push({ x: 200, y: 400, vx: 0, vy: 0, r: 3, dmg: 50, pierce: 0, hit: new Set(), bead: true });
    step(w, 1 / 60, idle);
    expect(b.rot).toBe(2);
    expect(b.hp).toBeLessThan(100000);
    expect(w.splashes).toHaveLength(1);
  });

  it('Säurenebel corrodes every enemy on screen at once and holds the stacks', () => {
    const w = quiet('acidCloud');
    w.special.charge = 1;
    w.fireCooldown = 99;
    const e = enemy(100, 500);
    w.enemies.push(e);
    expect(activateSpecial(w)).toBe(true);
    expect(e.rot).toBe(ROT_MAX);
    for (let t = 0; t < ROT_KEEP + 0.5 && w.special.active > 0; t += 1 / 60) { w.fireCooldown = 99; step(w, 1 / 60, idle); }
    expect(e.rot).toBe(ROT_MAX);
  });
});
