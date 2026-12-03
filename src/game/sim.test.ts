import { describe, expect, it } from 'vitest';
import { FIELD_H } from './field';
import { FIRE_INTERVAL, PLAYER_ZONE, createWorld, step } from './sim';
import { SECTION_1_LENGTH, buildSection1 } from './waves';

const idle = { dx: 0, dy: 0, firing: false };

describe('section 1 script', () => {
  const script = buildSection1();

  it('is sorted and fits into the section length', () => {
    for (let i = 1; i < script.length; i++) expect(script[i].t).toBeGreaterThanOrEqual(script[i - 1].t);
    expect(script[script.length - 1].t).toBeLessThan(SECTION_1_LENGTH);
  });

  it('introduces both enemy kinds', () => {
    expect(new Set(script.map((s) => s.kind))).toEqual(new Set(['smogPuff', 'sootFlake', 'exhaustDrone']));
  });
});

describe('step', () => {
  it('keeps the cloud inside its zone', () => {
    const w = createWorld([]);
    step(w, 0.016, { dx: -9999, dy: 9999, firing: false });
    expect(w.player.x).toBe(PLAYER_ZONE.minX);
    expect(w.player.y).toBe(PLAYER_ZONE.maxY);
  });

  it('fires three parallel drops only while firing, on its own rhythm', () => {
    const w = createWorld([]);
    step(w, 0.016, idle);
    expect(w.shots).toHaveLength(0);
    step(w, 0.016, { ...idle, firing: true });
    expect(w.shots).toHaveLength(3);
    expect(w.shots.every((s) => s.vx === 0)).toBe(true);
    step(w, 0.016, { ...idle, firing: true });
    expect(w.shots).toHaveLength(3);
    step(w, FIRE_INTERVAL, { ...idle, firing: true });
    expect(w.shots.length).toBeGreaterThanOrEqual(6);
  });

  it('spawns enemies just below the field edge at their scheduled time', () => {
    const w = createWorld([{ t: 1, kind: 'smogPuff', x: 100 }]);
    step(w, 0.5, idle);
    expect(w.enemies).toHaveLength(0);
    step(w, 0.6, idle);
    expect(w.enemies).toHaveLength(1);
    expect(w.enemies[0].y).toBeGreaterThan(FIELD_H - 50);
  });

  it('kills a soot flake with one hit and a smog puff with two', () => {
    const w = createWorld([]);
    w.enemies.push({ kind: 'sootFlake', x: 180, y: 120, baseX: 180, hp: 1, r: 9, age: 0, phase: 0, fireCd: 0 });
    w.shots.push({ x: 180, y: 120, vx: 0, vy: 0, r: 3 });
    step(w, 0.001, idle);
    expect(w.enemies).toHaveLength(0);
    expect(w.kills).toBe(1);

    w.enemies.push({ kind: 'smogPuff', x: 180, y: 120, baseX: 180, hp: 2, r: 17, age: 0, phase: 0, fireCd: 0 });
    w.shots.push({ x: 180, y: 120, vx: 0, vy: 0, r: 3 });
    step(w, 0.001, idle);
    expect(w.enemies).toHaveLength(1);
    expect(w.kills).toBe(1);
  });

  it('ends the run on the first touch of an enemy', () => {
    const w = createWorld([]);
    w.enemies.push({ kind: 'smogPuff', x: w.player.x, y: w.player.y, baseX: w.player.x, hp: 2, r: 17, age: 0, phase: 0, fireCd: 0 });
    step(w, 0.001, idle);
    expect(w.status).toBe('dead');
    const t = w.time;
    step(w, 1, idle);
    expect(w.time).toBe(t);
  });

  it('marks the section cleared once it is over', () => {
    const w = createWorld([]);
    step(w, SECTION_1_LENGTH + 1, idle);
    expect(w.status).toBe('cleared');
  });

  it('lets drops destroy enemy shots, both disappear', () => {
    const w = createWorld([]);
    w.enemyShots.push({ x: 200, y: 200, vx: 0, vy: 0, r: 5 });
    w.shots.push({ x: 200, y: 200, vx: 0, vy: 0, r: 3 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(0);
    expect(w.shots).toHaveLength(0);
    expect(w.status).toBe('playing');
  });

  it('ends the run when an enemy shot reaches the cloud', () => {
    const w = createWorld([]);
    w.enemyShots.push({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, r: 5 });
    step(w, 0.001, idle);
    expect(w.status).toBe('dead');
  });

  it('makes an exhaust drone fire an aimed shot at the cloud', () => {
    const w = createWorld([]);
    w.enemies.push({ kind: 'exhaustDrone', x: w.player.x, y: 400, baseX: w.player.x, hp: 2, r: 12, age: 0, phase: 0, fireCd: 0 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(1);
    expect(w.enemyShots[0].vy).toBeLessThan(0);
  });
});
