import type { AvatarId } from './save';
import { describe, expect, it } from 'vitest';
import { BASE_DAMAGE, BASE_FIRE_INTERVAL, COVER_GRACE, COVER_TIME, MOMENTUM_CAP, MOMENTUM_DECAY, MOMENTUM_EVERY, MOMENTUM_STEP, QUENCH_REFILL, QUENCH_TANK, RAIN_BASE_DROPS, computeStats, newSynergies, offerCards, rarityWeights, type Levels } from './cards';
import { BOTTLE_GAPS } from './enemies';
import { HAZE_RANGE, activateSpecial, createWorld, step, type Enemy, type World } from './sim';

const idle = { dx: 0, dy: 0 };

/** A world without spawns where the cloud does not fire on its own. */
function quiet(levels: Levels = {}, avatar: AvatarId = 'rainCloud'): World {
  const w = createWorld([], levels, 0, 1, 0, avatar);
  w.fireCooldown = 99;
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.99;
  w.length = Infinity; // the section never ends on its own here
  return w;
}

function enemy(x: number, y: number, hp = 20, kind: Enemy['kind'] = 'smogPuff'): Enemy {
  return { kind, x, y, baseX: x, hp, r: 17, age: 0, phase: 0, fireCd: 99 };
}

describe('special cards', () => {
  it('Endless Rain doubles the fire rate (×3 before 2026-12-11) and takes the special away', () => {
    const s = computeStats({ endlessRain: 1 });
    expect(s.fireInterval).toBeCloseTo(BASE_FIRE_INTERVAL / 2);
    expect(s.specialCharges).toBe(0);
    const w = quiet({ endlessRain: 1 });
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(false);
    step(w, 5, idle);
    expect(w.special.charge).toBe(0); // nothing to charge
    for (let i = 0; i < 30; i++) {
      for (const c of offerCards({ endlessRain: 1 })) expect(c.category).not.toBe('special');
    }
  });

  it('Second Cell stores two charges', () => {
    const w = quiet({ secondCell: 1 });
    w.special.charge = 1.5;
    step(w, 60, idle);
    expect(w.special.charge).toBe(2);
    expect(activateSpecial(w)).toBe(true);
    w.special.active = 0;
    expect(activateSpecial(w)).toBe(true);
    w.special.active = 0;
    expect(activateSpecial(w)).toBe(false);
  });

  it('Afterglow: faster fire for 3 s after the special ends', () => {
    const w = quiet({ afterglow: 1 });
    w.special.charge = 1;
    activateSpecial(w);
    step(w, w.special.active + 0.01, idle);
    expect(w.special.afterglow).toBeGreaterThan(2.9);
  });

  it('Downpour level 2 (formerly Puddles): Cloudburst drops make enemies wet', () => {
    const w = quiet({ downpour: 2 });
    w.special.charge = 1;
    activateSpecial(w);
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.shots.length).toBeGreaterThan(0);
    expect(w.shots.every((s) => s.wet)).toBe(true);
  });
});

describe('weapon and control cards', () => {
  it('Aftershower: every 2nd volley splits into 3 droplets on hit', () => {
    const w = quiet({ aftershower: 1 });
    for (let i = 0; i < 5; i++) {
      w.fireCooldown = 0;
      step(w, 0.001, idle);
    }
    // two volleys of two drops each
    const split = w.shots.filter((s) => s.split);
    expect(split).toHaveLength(2 * RAIN_BASE_DROPS);
    w.shots = [split[0]];
    w.enemies.push(enemy(split[0].x, split[0].y, 100));
    step(w, 0.001, idle);
    expect(w.shots.filter((s) => s.kind === 'mist')).toHaveLength(3);
  });

  it('Rückenwind (Schwung): hits on the same target do more and more damage, at most one step per 0.1 s, up to the cap; a target left alone starts again', () => {
    expect(computeStats({ downdraft: 1 }).damage).toBeCloseTo(computeStats({}).damage);
    expect(MOMENTUM_STEP * MOMENTUM_CAP[1]).toBeCloseTo(0.5);
    expect(MOMENTUM_STEP * MOMENTUM_CAP[2]).toBeCloseTo(0.8);
    const w = quiet({ downdraft: 1 });
    const a = enemy(100, 300, 1e6);
    const b = enemy(260, 300, 1e6);
    w.enemies.push(a, b);
    const hit = (e: Enemy) => {
      const before = e.hp;
      // drops deal whole units of BASE_DAMAGE: 100 units grow by whole units per step
      w.shots.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 3, dmg: 100 * BASE_DAMAGE, pierce: 0, hit: new Set() });
      step(w, MOMENTUM_EVERY, idle);
      return Math.round((before - e.hp) / BASE_DAMAGE);
    };
    expect(hit(a)).toBe(100);
    expect(hit(a)).toBe(105);
    expect(hit(a)).toBe(110);
    // the other target has its own momentum
    expect(hit(b)).toBe(100);
    for (let i = 0; i < 20; i++) hit(a);
    expect(hit(a)).toBe(150);
    // b was left alone too long and starts again; two hits in the same moment build only one step
    w.shots.push({ x: b.x, y: b.y, vx: 0, vy: 0, r: 3, dmg: 100 * BASE_DAMAGE, pierce: 0, hit: new Set() }, { x: b.x, y: b.y, vx: 0, vy: 0, r: 3, dmg: 100 * BASE_DAMAGE, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(b.mom).toBe(1);
    step(w, MOMENTUM_DECAY + 0.1, idle);
    expect(hit(a)).toBe(100);
  });

  it('Quench: drops put out soot balls but not bottle caps', () => {
    const w = quiet({ quench: 1 });
    w.shots.push({ x: 100, y: 300, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set() });
    w.enemyShots.push({ x: 100, y: 300, vx: 0, vy: 0, r: 6 }, { x: 250, y: 300, vx: 0, vy: 0, r: 6, cap: true });
    w.shots.push({ x: 250, y: 300, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(1);
    expect(w.enemyShots[0].cap).toBe(true);
  });

  it('Quench with Soaked Through: the drop puts out a soot ball and flies on (Fire Brigade is gone since 2026-12-10)', () => {
    const w = quiet({ quench: 1, soakedThrough: 1 });
    w.shots.push({ x: 100, y: 300, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 1, hit: new Set() });
    w.enemyShots.push({ x: 100, y: 300, vx: 0, vy: 0, r: 6 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(0);
    expect(w.shots).toHaveLength(1);
  });

  it('Haze: enemy shots close to the cloud are 25 % slower', () => {
    const w = quiet({ haze: 1 });
    w.invulnerable = 99;
    const near = { x: w.player.x + HAZE_RANGE - 10, y: w.player.y, vx: 0, vy: 100, r: 6 };
    const far = { x: w.player.x, y: w.player.y + HAZE_RANGE + 100, vx: 0, vy: 100, r: 6 };
    w.enemyShots.push(near, far);
    const y0 = [near.y, far.y];
    step(w, 0.1, idle);
    expect(near.y - y0[0]).toBeCloseTo(7.5);
    expect(far.y - y0[1]).toBeCloseTo(10);
  });

  it('Heat Storm: a defeated enemy explodes and hurts its neighbours; enemy shots are faster', () => {
    expect(computeStats({ heatStorm: 1 }).enemyShotSpeed).toBeCloseTo(1.15);
    const w = quiet({ heatStorm: 1 });
    w.enemies.push(enemy(180, 300, 10), enemy(200, 300, 30));
    w.shots.push({ x: 180, y: 300, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(w.kills).toBe(1);
    expect(w.enemies[0].hp).toBe(30 - BASE_DAMAGE);
    expect(w.blasts).toHaveLength(1);
  });
});

describe('synergies', () => {
  it('Sunshower: a drop crossing the rainbow beam splits into 3 coloured droplets', () => {
    const w = quiet({ sunBehind: 1 });
    w.time = 0;
    // the beam points straight down at the start of the sweep
    w.shots.push({ x: w.player.x, y: w.player.y + 60, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(w.shots.filter((s) => s.prism)).toHaveLength(3);
  });

  it('Hailstorm: hailstones discharge a spark on hit', () => {
    const w = quiet({ heatLightning: 1 }, 'hailCloud');
    w.enemies.push(enemy(180, 300, 100), enemy(220, 300, 100));
    w.shots.push({ x: 180, y: 300, vx: 0, vy: 0, r: 5, dmg: 20, pierce: 0, hit: new Set(), kind: 'hail' });
    step(w, 0.001, idle);
    expect(w.enemies[0].hp).toBe(80);
    expect(w.enemies[1].hp).toBe(90);
  });

  it('Snowstorm (gust cloud + Snow Flurry): gusts make enemies wet and carry flakes along', () => {
    const w = quiet({ snowFlurry: 1 }, 'gustCloud');
    w.enemies.push(enemy(w.player.x, w.player.y + 60, 100));
    w.fireCooldown = 0;
    for (let i = 0; i < 20; i++) step(w, 0.01, idle);
    expect(w.enemies[0].nass).toBeGreaterThan(0);
    w.enemies = [];
    w.fireCooldown = 0;
    step(w, 0.01, idle);
    const g = w.shots.find((s) => s.kind === 'gust')!;
    w.shots.push({ x: g.x, y: g.y, vx: 0, vy: 150, r: 4, dmg: 5, pierce: 0, hit: new Set(), kind: 'flake', life: 2, wet: true });
    w.fireCooldown = 99;
    step(w, 0.001, idle);
    expect(w.shots.at(-1)!.flung).toBe(true);
  });

  it('Whirlwind: enemy shots that touch it are blown away, others fly on', () => {
    const w = quiet({ whirlwind: 1 });
    w.time = 0;
    const [x, y] = [w.player.x + 44, w.player.y];
    w.enemyShots.push({ x, y, vx: 0, vy: 0, r: 6 }, { x, y, vx: 0, vy: 0, r: 6, cap: true }, { x: x + 60, y, vx: 0, vy: 0, r: 6 });
    step(w, 0.0001, idle);
    expect(w.enemyShots).toHaveLength(1);
    expect(w.enemyShots[0].x).toBeCloseTo(x + 60);
  });

  it('High Voltage: sparks jump on like chain lightning', () => {
    const w = quiet({ charged: 2, chainReaction: 1 }, 'thundercell');
    w.rand = () => 0.99;
    const orig = Math.random;
    Math.random = () => 0; // the spark always fires
    try {
      w.enemies.push(enemy(100, 300, 100), enemy(150, 300, 100), enemy(200, 300, 100));
      w.shots.push({ x: 100, y: 300, vx: 0, vy: 0, r: 3, dmg: 20, pierce: 0, hit: new Set() });
      step(w, 0.001, idle);
    } finally {
      Math.random = orig;
    }
    expect(w.enemies[1].hp).toBeLessThan(100);
    expect(w.enemies[2].hp).toBeLessThan(100);
  });

  it('the offer knows which card completes a synergy', () => {
    expect(newSynergies({}, 'sunBehind', 'rainCloud')).toEqual(['sunshower']);
    expect(newSynergies({}, 'sunBehind', 'auroraCloud')).toEqual(['solarWind']);
    expect(newSynergies({}, 'sunBehind', 'thundercell')).toEqual([]);
    expect(newSynergies({}, 'heavyRain', 'rainCloud')).toEqual([]);
  });
});

describe('offer', () => {
  it('shifts a little towards rare cards in later sections', () => {
    expect(rarityWeights(1)).toEqual({ common: 70, rare: 25, epic: 5 });
    expect(rarityWeights(5).rare).toBeGreaterThan(rarityWeights(1).rare);
  });

  it('Quench is only offered when the cloud has drops', () => {
    for (let i = 0; i < 40; i++) {
      expect(offerCards({}, Math.random, 3, undefined, 'thundercell').some((c) => c.id === 'quench')).toBe(false);
    }
  });
});

describe('City enemies (plan 03)', () => {
  it('a drone hovers briefly once it reached its height', () => {
    const w = quiet();
    w.enemies.push({ kind: 'exhaustDrone', x: 180, y: 401, baseX: 180, hp: 20, r: 13, age: 0, phase: 0, fireCd: 99 });
    step(w, 0.05, idle); // reaches 400 and starts hovering
    const y = w.enemies[0].y;
    step(w, 0.5, idle);
    expect(w.enemies[0].y).toBe(y);
    step(w, 1, idle);
    step(w, 0.5, idle);
    expect(w.enemies[0].y).toBeLessThan(y);
  });

  it('the three bottle looks fire their caps at different gaps', () => {
    const gap = (x: number) => {
      const w = quiet();
      w.invulnerable = 99;
      w.enemies.push({ kind: 'plasticBottle', x, y: 500, baseX: x, hp: 50, r: 13, age: 0, phase: 0, fireCd: 0 });
      let t = 0;
      while (w.enemyShots.length < 2 && t < 2) {
        step(w, 0.01, idle);
        t += 0.01;
      }
      return t;
    };
    expect(gap(180)).toBeCloseTo(BOTTLE_GAPS[180 % 3], 1);
    expect(gap(181)).toBeCloseTo(BOTTLE_GAPS[181 % 3], 1);
  });
});

describe('cards of 2026-12-11', () => {
  const shotAt = (w: World) => ({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, r: 6 });

  it('Cloud Cover takes one hit, then the next hit ends the run; after 30 s the shell stands again', () => {
    const w = quiet({ cloudCover: 1 });
    w.enemyShots.push(shotAt(w));
    step(w, 0.01, idle);
    expect(w.status).not.toBe('dead');
    expect(w.coverCd).toBeCloseTo(COVER_TIME, 1);
    expect(w.enemyShots).toHaveLength(0); // the shell used the shot up
    step(w, COVER_GRACE + 0.1, idle);
    w.enemyShots.push(shotAt(w));
    step(w, 0.01, idle);
    expect(w.status).toBe('dead');

    const again = quiet({ cloudCover: 1 });
    again.coverCd = 0.05;
    step(again, 0.1, idle);
    again.enemyShots.push(shotAt(again));
    step(again, 0.01, idle);
    expect(again.status).not.toBe('dead');
  });

  it('two shots in the same frame: the shell takes one, the grace the other', () => {
    const w = quiet({ cloudCover: 1 });
    w.enemyShots.push(shotAt(w), shotAt(w));
    step(w, 0.01, idle);
    expect(w.status).not.toBe('dead');
  });

  it('Quench works from a tank: level 1 puts out one soot ball, then refills in 4 s', () => {
    expect(QUENCH_TANK).toEqual([0, 1, 2, 2]);
    expect(QUENCH_REFILL).toEqual([0, 4, 3, 2]);
    const w = quiet({ quench: 1 });
    for (const x of [100, 200]) {
      w.shots.push({ x, y: 300, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set() });
      w.enemyShots.push({ x, y: 300, vx: 0, vy: 0, r: 6 });
    }
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(1);
    expect(w.tank).toBeLessThan(1);
  });

  it('Impact is pure damage: +25 % per level, the shots keep their size', () => {
    const s = computeStats({ fatDrops: 2 });
    const base = computeStats({});
    expect(s.dropRadius).toBe(base.dropRadius);
    expect(s.damage / base.damage).toBeCloseTo(1.5);
  });

  it('Weather Front is offered only once both slots are taken, and speeds up the extra projectiles by 20 %', () => {
    const offered = (levels: Levels) => {
      for (let i = 0; i < 300; i++) if (offerCards(levels, Math.random, 4).some((c) => c.id === 'weatherFront')) return true;
      return false;
    };
    expect(offered({ heatLightning: 1 })).toBe(false);
    expect(offered({ heatLightning: 1, snowFlurry: 1 })).toBe(true);
    expect(computeStats({ weatherFront: 1 }).extraRate).toBe(1.2);
  });

  it('Updraft is retired: it is never offered, Cloud Cover is', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) for (const c of offerCards({}, Math.random, 4)) seen.add(c.id);
    expect(seen.has('updraft')).toBe(false);
    expect(seen.has('cloudCover')).toBe(true);
  });
});
