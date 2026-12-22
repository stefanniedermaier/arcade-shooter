import { describe, expect, it } from 'vitest';
import { type Levels } from './cards';
import { FIELD_H } from './field';
import { ACID_MIN, ACID_SLOW, COLD_LIFE, RAGE_KILL, RAGE_PIERCE, SCOUR_MAX, VIRGA_STREAKS, activateSpecial, createWorld, rageStage, step, virgaReach, type Enemy, type World } from './sim';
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

describe('Säurewolke (plan 20)', () => {
  it('a drop slows an enemy shot, flies on and gains a stage', () => {
    const w = quiet('acidCloud');
    step(w, 1 / 60, idle);
    const drop = w.shots.find((s) => s.acid !== undefined)!;
    expect(drop.acid).toBe(0);
    const dmg = drop.dmg!;
    w.enemyShots.push({ x: drop.x, y: drop.y + 3, vx: 0, vy: 0, r: 5 });
    step(w, 1 / 60, idle);
    expect(drop.r).toBeGreaterThan(0);
    expect(drop.acid).toBe(1);
    expect(drop.dmg).toBeCloseTo(dmg * 1.4);
    expect(w.enemyShots[0].slow).toBeCloseTo(ACID_SLOW);
  });

  it('slows a shot no further than its floor, and Zersetzen dissolves it on the second hit', () => {
    const w = quiet('acidCloud');
    const es = { x: 0, y: 0, vx: 0, vy: 0, r: 5, slow: ACID_MIN };
    w.enemyShots.push(es);
    for (let i = 0; i < 3; i++) w.shots.push({ x: 0, y: 0, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set(), acid: 0 });
    step(w, 1 / 60, idle);
    expect(es.slow).toBe(ACID_MIN);
    const c = quiet('acidCloud', { corrode: 1 });
    const es2 = { x: 0, y: 0, vx: 0, vy: 0, r: 5 };
    c.enemyShots.push(es2);
    for (let i = 0; i < 2; i++) c.shots.push({ x: 0, y: 0, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set(), acid: 0 });
    step(c, 1 / 60, idle);
    expect(c.enemyShots).not.toContain(es2);
  });
});
