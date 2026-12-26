import { beforeEach, describe, expect, it } from 'vitest';
import { BODY_ZONES, BOSS_HP, COLLAPSE_TIME, OPENING_Y, PHASE_AT, PIPE_DX, PIPE_Y, bossHealth, bossLid, bossZones, setBossHealth } from './boss';
import { CAMPAIGNS } from './campaigns';
import { makeEnemy } from './spawn';
import { CARDS, offerCards, type Levels } from './cards';
import { ENEMY_DEFS, fireGap } from './enemies';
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

  it('phase 1: the opening and both side pipes can be hit, all on the one health bar; the tower body cannot', () => {
    const w = quietBoss();
    const b = w.boss!;
    const shot = (x: number, y: number) => w.shots.push({ x, y, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });
    shot(b.x, BODY_ZONES[1][0]);
    step(w, 0.001, idle);
    expect(b.core.hp).toBe(BOSS_HP);
    shot(b.x, OPENING_Y);
    step(w, 0.001, idle);
    expect(b.core.hp).toBe(BOSS_HP - 10);
    shot(b.x - PIPE_DX, PIPE_Y);
    step(w, 0.001, idle);
    shot(b.x + PIPE_DX, PIPE_Y + 40);
    step(w, 0.001, idle);
    expect(b.core.hp).toBe(BOSS_HP - 30);
  });

  it('phase 2 (Überdruck): the pipes break off as two drones with half of the phase each, the stack is lidded', () => {
    const w = quietBoss();
    const b = w.boss!;
    b.core.hp = BOSS_HP * PHASE_AT[0];
    step(w, 0.01, idle);
    expect(b.phase).toBe(1);
    expect(b.pipesOut).toBe(true);
    const drones = w.enemies.filter((e) => e.kind === 'pipeDrone');
    expect(drones).toHaveLength(2);
    const share = (BOSS_HP * (PHASE_AT[0] - PHASE_AT[1])) / 2;
    for (const d of drones) expect(d.hp).toBeCloseTo(share);
    // the lid stops shots at the opening without damage
    const hp = b.core.hp;
    w.shots.push({ x: b.x, y: OPENING_Y, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(b.core.hp).toBe(hp);
    expect(w.shots).toHaveLength(0);
  });

  it('phase 2: damage to a drone comes off the boss health; with both drones down phase 3 starts', () => {
    const w = quietBoss();
    const b = w.boss!;
    b.core.hp = BOSS_HP * PHASE_AT[0];
    step(w, 0.01, idle);
    const [d1, d2] = w.enemies.filter((e) => e.kind === 'pipeDrone');
    const hp = b.core.hp;
    w.shots.push({ x: d1.x, y: d1.y, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(b.core.hp).toBe(hp - 10);
    d1.hp = 0;
    step(w, 0.01, idle);
    expect(b.phase).toBe(1);
    expect(bossHealth(b)).toBeCloseTo((PHASE_AT[0] + PHASE_AT[1]) / 2, 2);
    d2.hp = 0;
    step(w, 0.01, idle);
    expect(b.phase).toBe(2);
    expect(bossHealth(b)).toBeCloseTo(PHASE_AT[1]);
    expect(bossLid(b)).toBeNull();
  });

  it('phase 2: the drones fire by turns, never together, even when one of them is slowed', () => {
    const w = quietBoss();
    const b = w.boss!;
    b.core.hp = BOSS_HP * PHASE_AT[0];
    step(w, 0.01, idle);
    const drones = w.enemies.filter((e) => e.kind === 'pipeDrone');
    const gap = fireGap(ENEMY_DEFS.pipeDrone, w.tune.fire);
    const volleys: [number, number][] = [];
    for (let t = 0; t < 15; t += 0.01) {
      w.invulnerable = 1; // the player stands still and must not die of it
      drones[0].chill = 1; // the left one is slowed the whole time: alone its rhythm would drift onto the other's
      const before = drones.map((d) => d.fireCd);
      step(w, 0.01, idle);
      drones.forEach((d, i) => {
        if (d.fireCd > before[i] + gap / 4 && d.fireCd >= gap - 0.02) volleys.push([i, w.time]);
      });
    }
    expect(volleys.length).toBeGreaterThan(6);
    for (let k = 1; k < volleys.length; k++) {
      expect(volleys[k][0]).not.toBe(volleys[k - 1][0]); // by turns
      expect(volleys[k][1] - volleys[k - 1][1]).toBeGreaterThan(gap / 2 - 0.05); // never together
    }
  });

  it('a huge hit in phase 1 never skips the drones', () => {
    const w = quietBoss();
    w.boss!.core.hp = 100;
    step(w, 0.01, idle);
    expect(w.boss!.phase).toBe(1);
    expect(w.enemies.filter((e) => e.kind === 'pipeDrone')).toHaveLength(2);
  });

  it('phase 2: the stack blows smog walls with a gap the cloud fits through', () => {
    const w = quietBoss();
    w.boss!.core.hp = BOSS_HP * PHASE_AT[0];
    step(w, 0.01, idle);
    w.enemies = [];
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
    w.boss!.core.hp = BOSS_HP * PHASE_AT[0];
    step(w, 0.01, idle);
    for (const e of w.enemies) e.hp = 0; // both drones down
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

  it('phase 3 also fires aimed embers at the cloud and a burst in every breather (2026-12-15)', () => {
    const w = quietBoss();
    const b = w.boss!;
    b.core.hp = BOSS_HP * PHASE_AT[1] * 0.9;
    Object.assign(b, { phase: 2, pipesOut: true, fanCd: 0 });
    w.enemies = [];
    w.enemyShots = [];
    step(w, 0.01, idle);
    // three embers at the cloud: their mean heading points at it
    const aimed = w.enemyShots.slice(0, 3);
    const mx = aimed.reduce((s, e) => s + e.vx, 0) / 3;
    const my = aimed.reduce((s, e) => s + e.vy, 0) / 3;
    const top = b.core.y - 6;
    expect(Math.atan2(my, mx)).toBeCloseTo(Math.atan2(w.player.y - top, w.player.x - b.x), 1);
    // the breather: one burst of 9, only once
    b.roundT = 4.05;
    b.fanCd = 99;
    w.enemyShots = [];
    step(w, 0.01, idle);
    expect(w.enemyShots).toHaveLength(9);
    step(w, 0.3, idle);
    expect(w.enemyShots).toHaveLength(9);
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

describe('the end of a boss fight', () => {
  it('comes with the boss, whatever else is on the field', () => {
    for (const c of CAMPAIGNS) {
      const w = createBossWorld({}, 0, 0, 'rainCloud', c);
      step(w, 1 / 60, { dx: 0, dy: 0 });
      w.enemies.push(makeEnemy('smogPuff', 100, 500), makeEnemy('barkBeetle', w.player.x, w.player.y));
      setBossHealth(w.boss!, 0);
      for (let t = 0; t < COLLAPSE_TIME + 0.2 && w.status === 'playing'; t += 1 / 60) step(w, 1 / 60, { dx: 0, dy: 0 });
      expect(w.status, c).toBe('won');
    }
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
    localStorage.setItem('cumulo.save', '{nope');
    expect(loadUnlocked()).toEqual(['rainCloud']);
  });
});
