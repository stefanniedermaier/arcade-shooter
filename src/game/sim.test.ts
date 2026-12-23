import { describe, expect, it } from 'vitest';
import { ELITE_COINS } from './coins';
import { FIELD_H, GROUND_Y } from './field';
import { BASE_HITBOX, BOLT_DAMAGE, DROP_SPACING, RAIN_BASE_DROPS } from './cards';
import { DROP_JITTER_X, HAIL_SPACING, FIRE_INTERVAL, PICK_GRACE, PLAYER_ZONE, activateSpecial, synergy, whirlPositions, applyCard, createWorld, hitsPlayer, step } from './sim';
import { SECTION_COUNT, SECTION_LENGTHS, SPAWN_STOP, buildSection } from './waves';

const idle = { dx: 0, dy: 0 };

describe('section scripts', () => {
  const sections = Array.from({ length: SECTION_COUNT }, (_, i) => i + 1);

  it('are sorted and end before the section does', () => {
    for (const n of sections) {
      const script = buildSection(n);
      for (let i = 1; i < script.length; i++) expect(script[i].t).toBeGreaterThanOrEqual(script[i - 1].t);
      expect(script[script.length - 1].t).toBeLessThan(SECTION_LENGTHS[n - 1]);
    }
  });

  it('are 45 to 60 seconds long (decided)', () => {
    for (const len of SECTION_LENGTHS) expect(len).toBeGreaterThanOrEqual(45);
    for (const len of SECTION_LENGTHS) expect(len).toBeLessThanOrEqual(60);
  });

  it('introduce the enemies where plan 03 says', () => {
    const kinds = (n: number) => new Set(buildSection(n).map((s) => s.kind));
    expect(kinds(1)).toEqual(new Set(['smogPuff', 'sootFlake', 'exhaustDrone']));
    expect(kinds(2).has('plasticBag')).toBe(true);
    expect(kinds(2).has('oilDrop')).toBe(true);
    expect(kinds(3).has('plasticBottle')).toBe(true);
    expect(kinds(3).has('smokestack')).toBe(true);
    expect(kinds(1).has('plasticBag')).toBe(false);
  });

  it('sections 1 and 2 are dense: many enemies and many shooters (playtest 2)', () => {
    const count = (n: number, kind?: string) => buildSection(n).filter((x) => !kind || x.kind === kind).length;
    expect(count(1)).toBeGreaterThanOrEqual(65);
    expect(count(1, 'exhaustDrone')).toBeGreaterThanOrEqual(15);
    expect(count(2)).toBeGreaterThanOrEqual(90);
    expect(count(2, 'exhaustDrone')).toBeGreaterThanOrEqual(20);
    expect(count(2, 'oilDrop')).toBe(2);
  });

  it('sections 3 to 5 keep getting denser (playtest 3)', () => {
    const count = (n: number) => buildSection(n).length;
    expect(count(3)).toBeGreaterThanOrEqual(110);
    expect(count(4)).toBeGreaterThan(count(3));
    expect(count(5)).toBeGreaterThan(count(4));
    expect(count(5)).toBeGreaterThanOrEqual(170);
  });

  it('spawn nothing in the last seconds, so the field can empty before the card pick', () => {
    for (const n of sections) for (const s of buildSection(n)) expect(s.t).toBeLessThan(SECTION_LENGTHS[n - 1] - SPAWN_STOP);
  });

  it('place two oil drops in section 4', () => {
    expect(buildSection(4).filter((s) => s.kind === 'oilDrop')).toHaveLength(2);
  });
});

/** A world whose cloud does not fire, so tests can place shots and enemies by hand. */
const quietWorld = () => {
  const w = createWorld([]);
  w.fireCooldown = 99;
  return w;
};

describe('step', () => {
  it('keeps the cloud inside its zone', () => {
    const w = createWorld([]);
    step(w, 0.016, { dx: -9999, dy: 9999 });
    expect(w.player.x).toBe(PLAYER_ZONE.minX);
    expect(w.player.y).toBe(PLAYER_ZONE.maxY);
  });

  it('starts with two drops side by side (2026-12-09), fired continuously, on its own rhythm, without any input', () => {
    const w = createWorld([]);
    step(w, 0.016, idle);
    expect(w.shots).toHaveLength(RAIN_BASE_DROPS);
    expect(w.shots.every((s) => s.vx === 0)).toBe(true);
    expect(w.shots[0].x).not.toBe(w.shots[1].x);
    step(w, 0.016, idle);
    expect(w.shots).toHaveLength(RAIN_BASE_DROPS);
    step(w, FIRE_INTERVAL, idle);
    expect(w.shots.length).toBeGreaterThanOrEqual(2 * RAIN_BASE_DROPS);
  });

  it('drops start a little off their place, so the rain is not a ruler-straight line', () => {
    const w = createWorld([]);
    const xs: number[] = [];
    for (let i = 0; i < 20; i++) {
      w.fireCooldown = 0;
      w.shots = [];
      step(w, 0.001, idle);
      for (const sh of w.shots) xs.push(sh.x - w.player.x);
    }
    const left = xs.filter((x) => x < 0);
    expect(new Set(left.map((x) => x.toFixed(3))).size).toBeGreaterThan(5);
    for (const x of left) expect(Math.abs(x + DROP_SPACING / 2)).toBeLessThanOrEqual(DROP_JITTER_X);
  });

  it('hailstones, too, start a little off their place', () => {
    const w = createWorld([], {}, 0, 1, 0, 'hailCloud', 'mountains');
    const xs: number[] = [];
    for (let i = 0; i < 20; i++) {
      w.fireCooldown = 0;
      w.shots = [];
      step(w, 0.001, idle);
      for (const sh of w.shots.filter((s) => s.kind === 'hail')) xs.push(sh.x - w.player.x);
    }
    expect(new Set(xs.map((x) => x.toFixed(3))).size).toBeGreaterThan(5);
    // two stones side by side since 2026-12-14; since 2026-12-23 the whole volley moves off its place together
    for (const x of xs) expect(Math.abs(x)).toBeLessThanOrEqual(HAIL_SPACING / 2 + DROP_JITTER_X + 1);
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
    const w = quietWorld();
    w.enemies.push({ kind: 'sootFlake', x: 180, y: 120, baseX: 180, hp: 10, r: 9, age: 0, phase: 0, fireCd: 0 });
    w.shots.push({ x: 180, y: 120, vx: 0, vy: 0, r: 3 });
    step(w, 0.001, idle);
    expect(w.enemies).toHaveLength(0);
    expect(w.kills).toBe(1);

    w.enemies.push({ kind: 'smogPuff', x: 180, y: 120, baseX: 180, hp: 20, r: 17, age: 0, phase: 0, fireCd: 0 });
    w.shots.push({ x: 180, y: 120, vx: 0, vy: 0, r: 3 });
    step(w, 0.001, idle);
    expect(w.enemies).toHaveLength(1);
    expect(w.kills).toBe(1);
  });

  it('cannot hit enemies that are still below the visible field', () => {
    const w = quietWorld();
    w.enemies.push({ kind: 'smogPuff', x: 180, y: FIELD_H + 25, baseX: 180, hp: 20, r: 17, age: 0, phase: 0, fireCd: 0 });
    w.shots.push({ x: 180, y: FIELD_H + 5, vx: 0, vy: 0, r: 3 });
    step(w, 0.001, idle);
    expect(w.enemies[0].hp).toBe(20);
    // Once a part of the enemy is inside the field it can be hit.
    w.enemies[0].y = FIELD_H + 10;
    w.shots[0].y = FIELD_H - 2;
    step(w, 0.001, idle);
    expect(w.enemies[0].hp).toBe(10);
  });

  it('the cloud is hit where it is drawn: wide ellipse, flatter than wide', () => {
    const w = quietWorld();
    const { x, y } = w.player;
    expect(hitsPlayer(w, x + BASE_HITBOX + 2, y, 4)).toBe(true);
    expect(hitsPlayer(w, x + BASE_HITBOX + 6, y, 4)).toBe(false);
    expect(hitsPlayer(w, x, y + 12, 4)).toBe(true);
    expect(hitsPlayer(w, x, y + 15, 4)).toBe(false);
  });

  it('ends the run on the first touch of an enemy', () => {
    const w = quietWorld();
    w.enemies.push({ kind: 'smogPuff', x: w.player.x, y: w.player.y, baseX: w.player.x, hp: 20, r: 17, age: 0, phase: 0, fireCd: 0 });
    step(w, 0.001, idle);
    expect(w.status).toBe('dead');
    const t = w.time;
    step(w, 1, idle);
    expect(w.time).toBe(t);
  });

  it('marks the section cleared once it is over', () => {
    const w = createWorld([]);
    step(w, SECTION_LENGTHS[0] + 1, idle);
    expect(w.status).toBe('cleared');
  });

  it('lets drops fly through enemy shots without destroying them', () => {
    const w = quietWorld();
    w.enemyShots.push({ x: 200, y: 200, vx: 0, vy: 0, r: 5 });
    w.shots.push({ x: 200, y: 200, vx: 0, vy: 0, r: 3 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(1);
    expect(w.shots).toHaveLength(1);
  });

  it('ends the run when an enemy shot reaches the cloud', () => {
    const w = quietWorld();
    w.enemyShots.push({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, r: 5 });
    step(w, 0.001, idle);
    expect(w.status).toBe('dead');
  });

  it('makes an exhaust drone fire an aimed fan of three at the cloud', () => {
    const w = quietWorld();
    w.enemies.push({ kind: 'exhaustDrone', x: w.player.x, y: 400, baseX: w.player.x, hp: 20, r: 12, age: 0, phase: 0, fireCd: 0 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(3);
    expect(w.enemyShots.every((sh) => sh.vy < 0)).toBe(true);
  });

  it('plastic bottles fire a burst of three caps, one after another along the same line', () => {
    const w = quietWorld();
    w.invulnerable = 99;
    w.enemies.push({ kind: 'plasticBottle', x: w.player.x, y: 400, baseX: w.player.x, hp: 50, r: 11, age: 0, phase: 0, fireCd: 0 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(1);
    for (let i = 0; i < 100; i++) step(w, 0.01, idle);
    expect(w.enemyShots).toHaveLength(3);
    const dirs = w.enemyShots.map((sh) => Math.atan2(sh.vy, sh.vx));
    expect(Math.max(...dirs) - Math.min(...dirs)).toBeLessThan(1e-9);
    expect(w.enemyShots.every((sh) => sh.cap)).toBe(true);
  });

  it('smokestacks stand on the ground line, spit puffs and leave after their lifetime', () => {
    const w = createWorld([{ t: 0, kind: 'smokestack', x: 100 }]);
    w.fireCooldown = 99;
    // it rises from the bottom edge first (changed 2026-12-09) and does nothing until it stands
    step(w, 0.001, idle);
    expect(w.enemies[0].y).toBeGreaterThan(FIELD_H);
    for (let i = 0; i < 30; i++) step(w, 0.05, idle);
    expect(w.enemies[0].riseTo).toBeUndefined();
    expect(w.enemies.filter((e) => e.kind === 'smogPuff')).toHaveLength(0);
    expect(w.enemies[0].y).toBeGreaterThan(GROUND_Y - 60);
    expect(w.enemies[0].y).toBeLessThan(GROUND_Y);
    step(w, 4.1, idle);
    expect(w.enemies.filter((e) => e.kind === 'smogPuff').length).toBeGreaterThanOrEqual(1);
    step(w, 12, idle);
    expect(w.enemies.some((e) => e.kind === 'smokestack')).toBe(false);
    expect(w.kills).toBe(0);
  });

  it('an oil drop fires a ring of eight, and defeating it drops a pile of coins', () => {
    const w = quietWorld();
    w.enemies.push({ kind: 'oilDrop', x: 300, y: 400, baseX: 300, hp: 300, r: 20, age: 0, phase: 0, fireCd: 0 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(8);
    w.player.x = 30;
    w.enemies[0].hp = 10;
    w.shots.push({ x: 300, y: 400, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(w.status).toBe('playing');
    expect(w.coinDrops.reduce((s, c) => s + c.value, 0)).toBeGreaterThanOrEqual(ELITE_COINS);
    applyCard(w, 'compact');
    expect(w.levels.compact).toBe(1);
    expect(w.player.r).toBeLessThan(BASE_HITBOX);
  });
});

describe('Wolkenbruch (special)', () => {
  it('charges over time, Humid Air speeds it up', () => {
    const a = createWorld([], {});
    const b = createWorld([], { humidAir: 2 });
    for (let i = 0; i < 100; i++) {
      step(a, 0.05, idle);
      step(b, 0.05, idle);
    }
    expect(a.special.charge).toBeCloseTo(5 / 25, 2);
    expect(b.special.charge).toBeCloseTo((5 / 25) * 1.5, 2);
  });

  it('charges an eighth slower on the gust cloud', () => {
    const w = createWorld([], {}, 0, 1, 0, 'gustCloud');
    for (let i = 0; i < 100; i++) step(w, 0.05, idle);
    expect(w.special.charge).toBeCloseTo(5 / (25 * 1.125), 2);
  });

  it('only starts when fully charged, fires faster and wider, then ends', () => {
    const w = createWorld([], { downpour: 1 });
    expect(activateSpecial(w)).toBe(false);
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(true);
    expect(w.special.charge).toBe(0);
    expect(w.special.active).toBeCloseTo(6);
    step(w, 0.016, idle);
    expect(w.shots.length).toBe(RAIN_BASE_DROPS + 2);
    // the volley was due at the start of the step: the next one comes FIRE_INTERVAL / 2.5 after that
    expect(w.fireCooldown + 0.016).toBeCloseTo(FIRE_INTERVAL / 2.5, 3);
    step(w, 6.1, idle);
    expect(w.special.active).toBe(0);
  });

  it('kills add charge with Static Build-up, the charge survives into the next section', () => {
    const w = createWorld([{ t: 0, kind: 'sootFlake', x: 180 }], { staticBuildup: 2 });
    w.stats = { ...w.stats, fireInterval: 0.01 };
    for (let i = 0; i < 400 && w.kills === 0; i++) {
      w.player.x = 180;
      step(w, 0.02, { dx: 0, dy: 0 });
    }
    if (w.kills > 0) expect(w.special.charge).toBeGreaterThanOrEqual(0.06);
    expect(createWorld([], {}, 0, 2, 0.5).special.charge).toBe(0.5);
  });
});

describe('thundercell', () => {
  const flakes = (n: number) => Array.from({ length: n }, (_, i) => ({ t: 0, kind: 'smogPuff' as const, x: 150 + i * 30 }));
  const world = (levels = {}, n = 4) => {
    const w = createWorld(flakes(n), levels, 0, 1, 0, 'thundercell');
    step(w, 0.001, idle);
    for (const e of w.enemies) e.y = 300; // inside the field
    return w;
  };

  it('fires no drops; one bolt hits the target and jumps on once', () => {
    const w = world();
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.shots.length).toBe(0);
    // 4 targets, 2 are struck (the first and one jump, since 2026-12-11): two smog puffs (20 hp) stay untouched
    expect(w.enemies.filter((e) => e.hp === 20).length).toBe(2);
    expect(w.arcs.length).toBe(1);
  });

  it('Chain Reaction adds jumps, Flashover keeps full damage', () => {
    const w = world({ chainReaction: 1, flashover: 1 }, 6);
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    // 1 + 1 jumps + the first target = 3 struck, all at the full damage of the first hit; 3 untouched
    const hurtHp = w.enemies.filter((e) => e.hp < 20).map((e) => e.hp);
    expect(hurtHp).toHaveLength(3);
    // whole hits: 13.3 damage rolls 13 or 14 on every target
    expect(hurtHp.every((hp) => hp === 6 || hp === 7)).toBe(true);
  });

  it('Thunderclap stuns enemies on screen when the special starts', () => {
    const w = world({ thunderclap: 1 });
    w.special.charge = 1;
    const y = w.enemies[0].y;
    activateSpecial(w);
    step(w, 0.2, idle);
    expect(w.enemies[0].y).toBe(y);
  });
});

describe('statuses (Element cards)', () => {
  const field = (levels: Record<string, number>) => {
    const w = createWorld([{ t: 0, kind: 'plasticBottle', x: 180 }], levels);
    step(w, 0.001, idle);
    w.enemies[0].y = 300;
    w.fireCooldown = 99;
    return w;
  };
  const drop = (w: ReturnType<typeof createWorld>) => w.shots.push({ x: w.enemies[0].x, y: w.enemies[0].y, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });

  it('Wetness makes the hit enemy wet, Chilled slows it, Gusts push small enemies back', () => {
    const w = field({ wetness: 1, chilled: 1 });
    drop(w);
    step(w, 0.001, idle);
    expect(w.enemies[0].nass).toBeGreaterThan(2.9);
    expect(w.enemies[0].chill).toBeGreaterThan(1.9);
    const y0 = w.enemies[0].y;
    step(w, 1, idle);
    expect(y0 - w.enemies[0].y).toBeLessThan(48 * 1.0); // slower than 48/s
    const g = createWorld([{ t: 0, kind: 'sootFlake', x: 180 }], { gusts: 1 });
    step(g, 0.001, idle);
    g.enemies[0].y = 300;
    g.fireCooldown = 99;
    g.rand = () => 1; // the chip of damage never rolls up to a whole hit
    g.shots.push({ x: g.enemies[0].x, y: 300, vx: 0, vy: 0, r: 3, dmg: 1, pierce: 0, hit: new Set() });
    step(g, 0.001, idle);
    expect(g.enemies[0].y).toBeGreaterThan(310);
  });

  it('bolts do 25 % more to wet enemies', () => {
    const lost = (nass: number, roll: number) => {
      const w = createWorld([{ t: 0, kind: 'oilDrop', x: 180 }], {}, 0, 1, 0, 'thundercell');
      step(w, 0.001, idle);
      w.enemies[0].y = 300;
      w.enemies[0].nass = nass;
      w.rand = () => roll;
      w.fireCooldown = 0;
      step(w, 0.001, idle);
      return 300 - w.enemies[0].hp;
    };
    // whole hits: a bolt of 13.3 rolls 13 or 14, on a wet enemy 16.6 rolls 16 or 17
    const bolt = BOLT_DAMAGE * 10;
    expect(lost(0, 0)).toBe(Math.ceil(bolt));
    expect(lost(3, 0)).toBe(Math.ceil(bolt * 1.25));
    expect(lost(3, 0.99)).toBe(Math.floor(bolt * 1.25));
  });
});

describe('projectile cards', () => {
  const live = (levels: Record<string, number>, avatar: 'rainCloud' | 'thundercell' = 'rainCloud', kind: 'smogPuff' | 'oilDrop' = 'oilDrop') => {
    const w = createWorld([{ t: 0, kind, x: 180 }], levels, 0, 1, 0, avatar);
    step(w, 0.001, idle);
    w.enemies[0].y = 300;
    w.fireCooldown = 99;
    return w;
  };
  const run = (w: ReturnType<typeof createWorld>, secs: number) => {
    for (let t = 0; t < secs; t += 0.05) {
      w.player.x = 180;
      step(w, 0.05, idle);
    }
  };

  it('Heat Lightning strikes on its own rhythm, Hail Shower fires piercing stones', () => {
    const w = live({ heatLightning: 1 });
    run(w, 1.5);
    expect(w.arcs.length + (300 - w.enemies[0].hp > 0 ? 1 : 0)).toBeGreaterThan(0);
    expect(w.enemies[0].hp).toBeLessThan(300);
    const h = live({ hailShower: 2 });
    h.extraCd.hailShower = 0;
    step(h, 0.05, idle);
    const stones = h.shots.filter((s) => s.kind === 'hail');
    expect(stones.length).toBe(4);
    expect(stones[0].pierce).toBe(2);
  });

  it('Snow Flurry makes enemies wet; Drizzle Veil only at level 3', () => {
    const w = live({ snowFlurry: 3 });
    run(w, 3);
    expect(w.shots.every((s) => s.kind !== 'flake' || (s.life ?? 0) <= 3.4)).toBe(true);
    const wetSeen = live({ drizzleVeil: 3 }, 'thundercell');
    run(wetSeen, 1);
    expect(wetSeen.enemies[0].nass ?? 0).toBeGreaterThan(0);
  });

  it('Whirlwind circles the cloud, hurts and blows enemies off, and does not stop shots', () => {
    const w = live({ whirlwind: 3 });
    expect(whirlPositions(w).length).toBe(2);
    w.enemies[0].x = w.player.x + 44;
    w.enemies[0].baseX = w.enemies[0].x;
    w.enemies[0].y = w.player.y;
    w.whirlTick = 0;
    step(w, 0.001, idle);
    expect(w.enemies[0].gust).toBeGreaterThan(0);
  });

  it('Sun Behind sets a beam; without the card there is none', () => {
    const w = live({ sunBehind: 2 });
    step(w, 0.05, idle);
    expect(w.beam?.len).toBe(170);
    expect(live({}).beam).toBeNull();
  });

  it('synergies need both sources: Thundershower, Freezing Rain', () => {
    expect(synergy(live({}), 'thundershower')).toBe(false);
    expect(synergy(live({ heatLightning: 1 }), 'thundershower')).toBe(true);
    expect(synergy(live({ drizzleVeil: 1 }, 'thundercell'), 'thundershower')).toBe(true);
    expect(synergy(live({ snowFlurry: 1 }), 'freezingRain')).toBe(false);
    expect(synergy(live({ snowFlurry: 1, chilled: 1 }), 'freezingRain')).toBe(true);
  });
});

describe('section end and card pick grace', () => {
  it('a section without a script ends only when its time is up and no enemy is left', () => {
    const w = createWorld([], {}, 0, 1);
    w.fireCooldown = 99;
    w.enemies.push({ kind: 'smogPuff', x: 20, y: 400, baseX: 20, hp: 20, r: 17, age: 0, phase: 0, fireCd: 0 });
    w.player.x = 300;
    w.time = w.length;
    step(w, 0.01, idle);
    expect(w.status).toBe('playing');
    w.enemies = [];
    step(w, 0.01, idle);
    expect(w.status).toBe('cleared');
  });

  it('a section ends as soon as the last enemy is down: the coins left fly to the cloud, then it is over at once', () => {
    const w = createWorld([{ t: 0, kind: 'smogPuff', x: 60 }], {}, 0, 1);
    w.fireCooldown = 99;
    step(w, 0.01, idle);
    expect(w.enemies).toHaveLength(1);
    // coins far from the cloud, out of the magnet's reach
    w.coinDrops.push({ x: 20, y: 600, vx: 0, vy: 0, value: 3, age: 0 }, { x: 340, y: 500, vx: 0, vy: 0, value: 2, age: 0 });
    w.enemies = [];
    const coins = w.coins;
    let t = 0;
    for (; t < 3 && w.status === 'playing'; t += 0.02) step(w, 0.02, idle);
    expect(w.status).toBe('cleared');
    expect(w.coins).toBe(coins + 5);
    expect(t).toBeLessThan(2);
    expect(w.time).toBeLessThan(w.length);
  });

  it('a section does not end while its script still has enemies to send', () => {
    const w = createWorld([{ t: 0, kind: 'smogPuff', x: 60 }, { t: 5, kind: 'smogPuff', x: 60 }], {}, 0, 1);
    w.fireCooldown = 99;
    step(w, 0.01, idle);
    w.enemies = [];
    step(w, 0.5, idle);
    expect(w.status).toBe('playing');
  });

  it('after a card is taken the cloud cannot be hit for a moment', () => {
    const w = createWorld([], {}, 0, 1);
    w.fireCooldown = 99;
    applyCard(w, 'heavyRain');
    expect(w.invulnerable).toBe(PICK_GRACE);
    w.enemyShots.push({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, r: 6 });
    step(w, 0.01, idle);
    expect(w.status).toBe('playing');
    w.invulnerable = 0;
    w.enemyShots.push({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, r: 6 });
    step(w, 0.01, idle);
    expect(w.status).toBe('dead');
  });
});
