import { beforeEach, describe, expect, it } from 'vitest';
import { CHIMNEY_HP, COLLAPSE_TIME, bossHealth } from './boss';
import { CARDS, offerCards, type Levels } from './cards';
import { loadUnlocked, unlock } from './save';
import { createBossWorld, step } from './sim';

const idle = { dx: 0, dy: 0 };
const quietBoss = () => {
  const w = createBossWorld({}, 0);
  w.fireCooldown = 99;
  return w;
};

describe('Factory Stack', () => {
  it('has three chimneys and full health at the start', () => {
    const w = quietBoss();
    expect(w.boss!.chimneys).toHaveLength(3);
    expect(w.boss!.chimneys.every((c) => c.hp === CHIMNEY_HP)).toBe(true);
    expect(bossHealth(w.boss!)).toBe(1);
  });

  it('phase 1: chimneys fire fans of five at the cloud; the base needs no hit to keep fighting', () => {
    const w = quietBoss();
    step(w, 2, idle);
    expect(w.enemyShots.length).toBeGreaterThanOrEqual(5);
    expect(w.boss!.phase).toBe(0);
    expect(w.enemies).toHaveLength(0);
  });

  it('shots damage a chimney; a destroyed chimney starts phase 2 with bottle lines', () => {
    const w = quietBoss();
    const c = w.boss!.chimneys[0];
    c.hp = 10;
    w.shots.push({ x: c.x, y: c.y, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(c.hp).toBe(0);
    step(w, 3, idle);
    expect(w.boss!.phase).toBe(1);
    expect(w.enemies.filter((e) => e.kind === 'plasticBottle').length).toBeGreaterThanOrEqual(3);
  });

  it('phase 3: only one chimney left, with denser fans and rings', () => {
    const w = quietBoss();
    w.boss!.chimneys[0].hp = 0;
    w.boss!.chimneys[1].hp = 0;
    step(w, 3.5, idle);
    expect(w.boss!.phase).toBe(2);
    expect(w.enemyShots.length).toBeGreaterThanOrEqual(7);
  });

  it('collapses when the last chimney falls: the field is cleared, the run is won after the collapse', () => {
    const w = quietBoss();
    for (const c of w.boss!.chimneys) c.hp = 0;
    w.enemyShots.push({ x: 1, y: 1, vx: 0, vy: 0, r: 5 });
    step(w, 0.001, idle);
    expect(w.status).toBe('playing');
    expect(w.enemyShots).toHaveLength(0);
    for (let t = 0; t < COLLAPSE_TIME + 0.1; t += 0.05) step(w, 0.05, idle);
    expect(w.status).toBe('won');
  });

  it('chimneys can be hit only by shots, never by flying into the base', () => {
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
