import { beforeEach, describe, expect, it } from 'vitest';
import { BODY_ZONES, BOSS_HP, COLLAPSE_TIME, OPENING_Y, bossHealth, bossZones } from './boss';
import { CARDS, offerCards, type Levels } from './cards';
import { loadUnlocked, unlock } from './save';
import { createBossWorld, step } from './sim';

const idle = { dx: 0, dy: 0 };
const quietBoss = () => {
  const w = createBossWorld({}, 0);
  w.fireCooldown = 99;
  return w;
};

const run = (w: ReturnType<typeof quietBoss>, secs: number) => {
  for (let t = 0; t < secs; t += 0.05) step(w, 0.05, idle);
};

describe('Factory Stack', () => {
  it('is one stack with one health bar and many more hit points than before', () => {
    const w = quietBoss();
    expect(w.boss!.core.hp).toBe(BOSS_HP);
    expect(BOSS_HP).toBeGreaterThanOrEqual(10000);
    expect(bossHealth(w.boss!)).toBe(1);
  });

  it('phase 1 (Qualm): fans rise from the stack and the side pipes fire aimed bursts', () => {
    const w = quietBoss();
    run(w, 2.2);
    expect(w.boss!.phase).toBe(0);
    expect(w.enemyShots.length).toBeGreaterThanOrEqual(7 + 3);
    expect(w.enemies).toHaveLength(0);
  });

  it('only the glowing opening can be hit in phase 1', () => {
    const w = quietBoss();
    const b = w.boss!;
    const shot = (x: number, y: number) => w.shots.push({ x, y, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });
    shot(b.x, BODY_ZONES[1][0]);
    step(w, 0.001, idle);
    expect(b.core.hp).toBe(BOSS_HP);
    shot(b.x, OPENING_Y);
    step(w, 0.001, idle);
    expect(b.core.hp).toBe(BOSS_HP - 10);
  });

  it('phase 2 (Überdruck): the pipes break off as drones, the stack blows smog walls with a gap', () => {
    const w = quietBoss();
    w.boss!.core.hp = BOSS_HP * 0.6;
    step(w, 0.01, idle);
    expect(w.boss!.phase).toBe(1);
    expect(w.boss!.pipesOut).toBe(true);
    expect(w.enemies.filter((e) => e.kind === 'pipeDrone')).toHaveLength(2);
    w.enemyShots = [];
    run(w, 1.6);
    const wall = w.enemyShots.filter((s) => s.vx === 0 && s.vy < 0);
    expect(wall.length).toBeGreaterThanOrEqual(10);
    const xs = wall.map((s) => s.x).sort((a, b) => a - b);
    const widest = Math.max(...xs.slice(1).map((x, i) => x - xs[i]));
    expect(widest).toBeGreaterThan(60); // a lane the cloud fits through
  });

  it('phase 3 (Kernschmelze): the whole stack can be hit, spirals rise and get faster each round', () => {
    const w = quietBoss();
    w.boss!.core.hp = BOSS_HP * 0.3;
    step(w, 0.01, idle);
    expect(w.boss!.phase).toBe(2);
    expect(bossZones(w.boss!).length).toBeGreaterThan(1);
    w.enemies = []; // only the stack's own pattern
    w.enemyShots = [];
    run(w, 2);
    const first = w.enemyShots.length;
    expect(first).toBeGreaterThan(10);
    expect(w.enemyShots.every((s) => s.vy < 0)).toBe(true);
    // a few rounds later the same two seconds bring more soot balls
    w.boss!.round = 4;
    w.boss!.roundT = 0;
    w.enemyShots = [];
    run(w, 2);
    expect(w.enemyShots.length).toBeGreaterThan(first);
  });

  it('collapses when its hit points are gone: the field is cleared, the run is won after the collapse', () => {
    const w = quietBoss();
    w.boss!.core.hp = 0;
    w.enemyShots.push({ x: 1, y: 1, vx: 0, vy: 0, r: 5 });
    step(w, 0.001, idle);
    expect(w.status).toBe('playing');
    expect(w.enemyShots).toHaveLength(0);
    for (let t = 0; t < COLLAPSE_TIME + 0.1; t += 0.05) step(w, 0.05, idle);
    expect(w.status).toBe('won');
  });

  it('the stack can be hit only by shots, never by flying into it', () => {
    const w = quietBoss();
    w.player.y = 300;
    step(w, 0.5, idle);
    expect(w.status).toBe('playing');
  });
});

describe('offer guarantees', () => {
  it('before the boss at least one epic card is offered', () => {
    for (let i = 0; i < 50; i++) expect(offerCards({}, Math.random, 3, 'epic').some((c) => c.rarity === 'epic')).toBe(true);
  });

  it('after an elite at least one card is rare or better', () => {
    for (let i = 0; i < 50; i++) expect(offerCards({}, Math.random, 3, 'rare').some((c) => c.rarity !== 'common')).toBe(true);
  });

  it('gives up the guarantee when the pool has no such card', () => {
    const levels: Levels = {};
    for (const c of CARDS) if (c.rarity === 'epic') levels[c.id] = c.max;
    expect(offerCards(levels, Math.random, 3, 'epic').length).toBeGreaterThan(0);
  });
});

describe('unlocks', () => {
  beforeEach(() => localStorage.clear());

  it('starts with the rain cloud only and remembers the thundercell', () => {
    expect(loadUnlocked()).toEqual(['rainCloud']);
    expect(unlock('thundercell')).toBe(true);
    expect(unlock('thundercell')).toBe(false);
    expect(loadUnlocked()).toEqual(['rainCloud', 'thundercell']);
  });

  it('ignores broken storage content', () => {
    localStorage.setItem('cumulo.unlocked', '{nope');
    expect(loadUnlocked()).toEqual(['rainCloud']);
  });
});
