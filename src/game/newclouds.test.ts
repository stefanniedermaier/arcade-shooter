import { describe, expect, it } from 'vitest';
import { BASE_DAMAGE, type Levels } from './cards';
import { FIELD_H } from './field';
import { bossZones } from './boss';
import { ACID_STORE, SPLASH_BASE, SPLASH_CARD, createBossWorld, ROT_BONUS, ROT_KEEP, ROT_MAX, rotFactor, COLD_LIFE, RAGE_KILL, RAGE_PIERCE, SCOUR_MAX, EVAP_CHARGE, VIRGA_DROPS, VIRGA_GAP, VIRGA_PAUSE, VIRGA_STORM_DROPS, FLAKE_INTERVAL_FACTOR, VIRGA_INTERVAL_FACTOR, virgaLimit, activateSpecial, createWorld, rageStage, step, virgaReach, type Enemy, type World, RUST_GAP, RUST_KEEP, RUST_MIN, RUST_SLOW, RUST_STAGE, type Shot } from './sim';
import type { AvatarId } from './save';
import { makeEnemy } from './spawn';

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

it('Blutschnee fires 5 % fewer volleys with the same damage per second (owner, 2026-12-27)', () => {
  const w = quiet('bloodSnowCloud');
  let volleys = 0;
  let damage = 0;
  for (let t = 0; t < 20; t += 1 / 60) {
    w.shots = [];
    w.special.charge = 0;
    step(w, 1 / 60, idle);
    if (w.shots.length) volleys++;
    for (const s of w.shots) damage += s.dmg ?? 0;
  }
  expect(FLAKE_INTERVAL_FACTOR).toBeCloseTo(1 / 0.95);
  // three flakes of 0.3 drops in the drop rhythm, as before
  expect(damage / 20 / ((3 * 0.3 * w.stats.damage) / w.stats.fireInterval)).toBeCloseTo(1, 1);
  expect(Math.abs(volleys - (20 / w.stats.fireInterval) * 0.95)).toBeLessThan(1.5);
});

describe('Virga (plan 19)', () => {
  const salvo = (w: World) => w.shots.filter((s) => s.salvo);

  it('fires a salvo of three big drops one after another every 1.1 s that shrink and evaporate at their limit with a burst and cold air', () => {
    const w = quiet('virgaCloud');
    step(w, 1 / 60, idle);
    expect(salvo(w)).toHaveLength(1);
    expect(virgaReach(w)).toBeCloseTo(FIELD_H * 0.63);
    expect(virgaReach(createBossWorld({}, 0, 0, 'virgaCloud', 'city'))).toBeCloseTo(FIELD_H * 0.72);
    const [d] = salvo(w);
    const { r, dmg } = d;
    run(w, 0.5);
    expect(salvo(w)).toHaveLength(VIRGA_DROPS);
    // one below the other in the cloud's lane, VIRGA_GAP apart
    const ys = salvo(w).map((s) => s.y);
    expect(salvo(w).every((s) => s.x === w.player.x)).toBe(true);
    for (let i = 1; i < ys.length; i++) expect(Math.abs((ys[i - 1] - ys[i]) / d.vy - VIRGA_GAP)).toBeLessThan(0.02);
    expect(d.r).toBeLessThan(r);
    expect(d.dmg).toBeLessThan(dmg!);
    // beside the drops' way, within the burst
    const e = enemy(w.player.x + 32, w.player.y + virgaReach(w), 1000);
    w.enemies.push(e);
    for (let t = 0; t < 2 && w.colds.length === 0; t += 1 / 60) step(w, 1 / 60, idle);
    expect(w.bursts.length).toBeGreaterThan(0);
    expect(e.hp).toBeLessThan(1000);
    expect(w.colds[0].max).toBe(COLD_LIFE);
    step(w, 1 / 60, idle);
    expect(e.chill).toBeGreaterThan(0);
    expect(w.shots.every((s) => s.y <= w.player.y + virgaReach(w) + 20)).toBe(true);
  });

  it('each drop of a salvo falls from where the cloud is then', () => {
    const w = quiet('virgaCloud');
    for (let t = 0; t < 0.4; t += 1 / 60) step(w, 1 / 60, { dx: 2, dy: 0 });
    const xs = salvo(w).map((s) => s.x);
    expect(xs).toHaveLength(VIRGA_DROPS);
    expect(xs[1]).toBeGreaterThan(xs[0]);
    expect(xs[2]).toBeGreaterThan(xs[1]);
  });

  it('a higher fire rate shortens the pause between salvos first; a clear pause always stays, and no drop is lost (owner, 2026-12-27)', () => {
    const fired = (levels: Levels, storm = false) => {
      const w = quiet('virgaCloud', levels);
      const seen = new Set<Shot>();
      const at: number[] = [];
      for (let t = 0; t < 6; t += 1 / 60) {
        w.special.charge = 0;
        if (storm) w.special.active = 9;
        step(w, 1 / 60, idle);
        for (const s of salvo(w)) if (!seen.has(s)) { seen.add(s); at.push(t); }
      }
      return at.slice(1).map((t, i) => t - at[i]);
    };
    const cases: [Levels, boolean][] = [[{}, false], [{ heavyRain: 3 }, false], [{ heavyRain: 3, denseVeil: 2 }, false], [{ heavyRain: 3, endlessRain: 1, denseVeil: 2 }, false], [{ heavyRain: 3, denseVeil: 2 }, true]];
    for (const [levels, storm] of cases) {
      const n = VIRGA_DROPS + (levels.denseVeil ?? 0) + (storm ? VIRGA_STORM_DROPS : 0);
      const every = quiet('virgaCloud', levels).stats.fireInterval * VIRGA_INTERVAL_FACTOR;
      const waits = fired(levels, storm);
      const mean = (a: number[]) => a.reduce((p, q) => p + q, 0) / a.length;
      const gap = mean(waits.filter((_, i) => i % n !== n - 1));
      const pause = mean(waits.filter((_, i) => i % n === n - 1));
      expect(gap).toBeLessThan(VIRGA_GAP + 0.01);
      // the video of the owner: with 5 drops and Hochdruck 3 the pause was hardly longer than the gap
      expect(pause / gap).toBeGreaterThan(VIRGA_PAUSE - 0.3);
      expect(Math.abs((waits.length + 1) / (6 / every) - n)).toBeLessThan(0.7);
      // with room for the pause the gap stays as it is
      if (every > VIRGA_GAP * (n - 1 + VIRGA_PAUSE)) expect(Math.abs(gap - VIRGA_GAP)).toBeLessThan(0.01);
    }
  });

  it('every enemy a drop hits halves the way it has left; harmless ones and mid-bosses do not (owner, 2026-12-29)', () => {
    const endsAt = (n: number, change: (e: Enemy) => void = () => {}) => {
      const w = quiet('virgaCloud');
      step(w, 1 / 60, idle);
      const d = salvo(w)[0];
      w.salvo.left = 0;
      w.fireCooldown = 99;
      for (let i = 0; i < n; i++) { const e = enemy(w.player.x, w.player.y + 60 + i * 40, 1e6); change(e); w.enemies.push(e); }
      let y = 0;
      for (let t = 0; t < 2 && d.r > 0; t += 1 / 60) { w.fireCooldown = 99; step(w, 1 / 60, idle); y = d.y - w.player.y; }
      return y;
    };
    const free = endsAt(0);
    const one = endsAt(1);
    const two = endsAt(2);
    expect(Math.abs(free - FIELD_H * 0.63)).toBeLessThan(12);
    expect(one).toBeLessThan(free * 0.68);
    expect(one).toBeGreaterThan(free * 0.5);
    expect(two).toBeLessThan(one * 0.75);
    expect(endsAt(2, (e) => { e.mid = true; })).toBeCloseTo(free);
  });

  it('every enemy a drop hit halves its burst (owner, 2026-12-29)', () => {
    const once = (n: number, roll: number) => {
      const w = quiet('virgaCloud');
      step(w, 1 / 60, idle);
      const d = salvo(w)[0];
      w.salvo.left = 0;
      for (let i = 0; i < n; i++) w.enemies.push(enemy(w.player.x, w.player.y + 60 + i * 40, 1e6));
      while (d.r > 0 && d.y < d.virga! - 15) { w.fireCooldown = 99; step(w, 1 / 60, idle); }
      // beside the drop, within its burst
      const e = enemy(w.player.x + 40, d.virga!, 1e6);
      w.enemies.push(e);
      w.rand = () => roll;
      for (let t = 0; t < 0.2; t += 1 / 60) { w.fireCooldown = 99; step(w, 1 / 60, idle); }
      return 1e6 - e.hp;
    };
    // damage rolls in whole hits: the mean over evenly spread rolls
    const burstAfter = (n: number) => Array.from({ length: 40 }, (_, i) => once(n, (i + 0.5) / 40)).reduce((a, b) => a + b, 0) / 40;
    const full = burstAfter(0);
    expect(full).toBeGreaterThan(13);
    expect(Math.abs(burstAfter(1) - full / 2)).toBeLessThan(0.5);
    expect(Math.abs(burstAfter(2) - full / 4)).toBeLessThan(0.5);
  });

  it('a drop pierces a whole column, and the limit never lies below the field', () => {
    const w = quiet('virgaCloud', { moistBelow: 2 });
    const column = [200, 260, 320].map((y) => enemy(w.player.x, y, 1000));
    w.enemies.push(...column);
    run(w, 1);
    expect(column.every((e) => e.hp < 1000)).toBe(true);
    w.player.y = FIELD_H - 60;
    expect(virgaLimit(w)).toBeLessThan(FIELD_H);
  });

  it('Feuchte Schicht: over a wet enemy a drop bursts once and falls on; Verdunstungskälte charges per drop', () => {
    const w = quiet('virgaCloud', { wetness: 1, evapCooling: 1 });
    w.special.charge = 0;
    const deep = enemy(w.player.x, FIELD_H - 40, 1000);
    deep.nass = 99;
    w.enemies.push(deep);
    step(w, 1 / 60, idle);
    w.fireCooldown = 99;
    let bursts = 0;
    for (let t = 0; t < 1.8; t += 1 / 60) { const n = w.bursts.length; step(w, 1 / 60, idle); bursts += Math.max(0, w.bursts.length - n); }
    expect(bursts).toBe(VIRGA_DROPS);
    expect(deep.hp).toBeLessThan(1000);
    const plain = quiet('virgaCloud', { wetness: 1 });
    plain.special.charge = 0;
    for (let t = 0; t < 1.8 + 1 / 60; t += 1 / 60) step(plain, 1 / 60, idle);
    expect(w.special.charge - plain.special.charge).toBeCloseTo(VIRGA_DROPS * EVAP_CHARGE, 2);
  });

  it('Rückenwind keeps its momentum between two salvos', () => {
    const w = quiet('virgaCloud', { downdraft: 1 });
    const e = enemy(w.player.x, 300, 1e6);
    w.enemies.push(e);
    for (let t = 0; t < 4; t += 1 / 60) { e.x = e.baseX = w.player.x; e.y = 300; step(w, 1 / 60, idle); }
    expect(e.mom).toBe(w.stats.momentum);
  });

  it('the downburst stops the lower half and lays a layer across the field', () => {
    const w = quiet('virgaCloud');
    const e = enemy(100, FIELD_H - 100);
    w.enemies.push(e);
    w.special.charge = 1;
    activateSpecial(w);
    expect(e.stun).toBeGreaterThan(0);
    expect(w.colds.some((c) => c.w >= 360)).toBe(true);
    run(w, 0.75);
    expect(w.shots.filter((q) => q.salvo)).toHaveLength(VIRGA_DROPS + 2);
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

  it('the acid store dissolves two shots, then pearls fly through until it refills; Zerfressen refills faster', () => {
    const left = (levels: Levels, wait: number) => {
      const w = quiet('acidCloud', levels);
      const volley = () => {
        w.fireCooldown = 99;
        w.shots = [];
        w.enemyShots = [];
        for (let i = 0; i < 4; i++) {
          w.enemyShots.push({ x: 40 * i, y: 0, vx: 0, vy: 0, r: 5 });
          w.shots.push({ x: 40 * i, y: 0, vx: 0, vy: 0, r: 3, dmg: 4, pierce: 0, hit: new Set<Enemy>(), bead: true });
        }
        step(w, 1 / 60, idle);
      };
      volley();
      expect(w.enemyShots).toHaveLength(4 - ACID_STORE);
      if (!levels.corrode) expect(w.shots.filter((s) => s.bead)).toHaveLength(4 - ACID_STORE);
      w.enemyShots = [];
      w.shots = [];
      for (let t = 0; t < wait; t += 1 / 60) { w.fireCooldown = 99; step(w, 1 / 60, idle); }
      volley();
      return w.enemyShots.length;
    };
    expect(left({}, 0.5)).toBe(4);
    expect(left({}, 1.1)).toBe(3);
    expect(left({ corrode: 1 }, 0.75)).toBe(3);
    expect(left({}, 9)).toBe(2);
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
    // half of five, rounded up, and the stack of the splash
    expect(b.rot).toBe(3 + SPLASH_BASE.stacks);
    w.fireCooldown = 99;
    for (let t = 0; t < ROT_KEEP + 0.2; t += 1 / 60) { w.fireCooldown = 99; step(w, 1 / 60, idle); }
    expect(b.rot).toBe(0);
  });

  it('every kill splashes its neighbours, further and harder with Säurespritzer', () => {
    const kill = (levels: Levels, dist: number) => {
      const w = quiet('acidCloud', levels);
      w.fireCooldown = 99;
      const a = enemy(150, 400, 1);
      const b = enemy(150 + dist, 400);
      w.enemies.push(a, b);
      w.shots.push({ x: 150, y: 400, vx: 0, vy: 0, r: 3, dmg: 50, pierce: 0, hit: new Set(), bead: true });
      step(w, 1 / 60, idle);
      expect(w.splashes).toHaveLength(1);
      return { rot: b.rot ?? 0, lost: 100000 - b.hp };
    };
    const card = { acidSplash: 1 };
    expect(kill({}, 40)).toEqual({ rot: SPLASH_BASE.stacks, lost: SPLASH_BASE.damage * BASE_DAMAGE });
    const strong = kill(card, 40);
    expect(strong.rot).toBe(SPLASH_CARD.stacks);
    expect(Math.abs(strong.lost - SPLASH_CARD.damage * BASE_DAMAGE)).toBeLessThan(1);
    // between the two reaches only the card gets there
    const between = (SPLASH_BASE.r + SPLASH_CARD.r) / 2;
    expect(kill({}, between).lost).toBe(0);
    expect(kill(card, between).lost).toBeGreaterThan(0);
  });

  it('a kill splashes the two nearest neighbours, three with Säurespritzer; harmless ones do not count (owner, 2026-12-29)', () => {
    const kill = (levels: Levels) => {
      const w = quiet('acidCloud', levels);
      w.fireCooldown = 99;
      const near = [50, 20, 40, 30].map((d) => enemy(150 + d, 400));
      const flower = makeEnemy('bud', 140, 400);
      flower.hp = 1e5;
      w.enemies.push(enemy(150, 400, 1), ...near, flower);
      w.shots.push({ x: 150, y: 400, vx: 0, vy: 0, r: 3, dmg: 50, pierce: 0, hit: new Set(), bead: true });
      step(w, 1 / 60, idle);
      return { near: near.map((e) => (e.rot ?? 0) > 0), flower: flower.hp < 1e5 };
    };
    expect(kill({})).toEqual({ near: [false, true, false, true], flower: true });
    expect(kill({ acidSplash: 1 }).near).toEqual([false, true, true, true]);
  });

  it('the boss keeps the spot a pearl hit last, for its ring of stacks', () => {
    const w = createBossWorld({}, 0, 0, 'acidCloud');
    w.invulnerable = 1e9;
    w.fireCooldown = 99;
    expect(w.bossRotAt).toBeNull();
    const z = bossZones(w.boss!)[0];
    w.shots.push({ x: z.x, y: z.y, vx: 0, vy: 0, r: 3, dmg: 1, pierce: 0, hit: new Set(), bead: true });
    step(w, 1 / 60, idle);
    expect(w.bossRot).toBe(1);
    expect(w.bossRotAt!.y).toBeCloseTo(z.y, 0);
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

describe('Rostwolke (plan 21)', () => {
  const drop = (rust = 0) => ({ x: 0, y: 0, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set<Enemy>(), rust });
  const shot = () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 5 }) as Shot;
  const calm = (levels = {}) => {
    const w = quiet('rustCloud', levels);
    w.fireCooldown = 99;
    return w;
  };

  it('fires one large drop; an enemy shot it passes is slowed and the drop gains a stage', () => {
    const w = quiet('rustCloud');
    step(w, 1 / 60, idle);
    expect(w.shots.filter((s) => s.rust === 0)).toHaveLength(1);
    const c = calm();
    const d = drop();
    const es = shot();
    c.shots.push(d);
    c.enemyShots.push(es);
    step(c, 1 / 60, idle);
    expect(d.r).toBeGreaterThan(0);
    expect(d.rust).toBe(1);
    expect(d.dmg).toBeCloseTo(10 * (1 + RUST_STAGE));
    expect(es.slow).toBeCloseTo(RUST_SLOW);
  });

  it('hits count only every RUST_GAP seconds: the third dissolves the shot (Durchgerostet: the second), whatever the fire rate', () => {
    const run = (w: World, secs: number) => { for (let t = 0; t < secs; t += 1 / 60) { w.fireCooldown = 99; w.shots = [drop()]; step(w, 1 / 60, idle); } };
    const w = calm();
    const es = shot();
    w.enemyShots.push(es);
    // a drop every frame: far more than any fire rate
    run(w, RUST_GAP * 1.9);
    expect(es.slow).toBe(RUST_MIN);
    expect(w.enemyShots).toContain(es);
    run(w, RUST_GAP * 0.3);
    expect(w.enemyShots).not.toContain(es);
    const c = calm({ rustThrough: 1 });
    c.enemyShots.push(shot());
    run(c, RUST_GAP * 0.9);
    expect(c.enemyShots).toHaveLength(1);
    run(c, RUST_GAP * 0.3);
    expect(c.enemyShots).toHaveLength(0);
  });

  it('the rust flakes off: the shot stays, flies at full speed again, and can rust anew', () => {
    const w = calm();
    const es = shot();
    w.enemyShots.push(es);
    w.shots.push(drop(-1), drop(-1), drop(-1), drop(-1));
    step(w, 1 / 60, idle);
    expect(es.slow).toBe(RUST_MIN);
    w.shots = [];
    for (let t = 0; t < RUST_KEEP + 0.1; t += 1 / 60) { w.fireCooldown = 99; step(w, 1 / 60, idle); }
    expect(w.enemyShots).toContain(es);
    expect(es.slow).toBeUndefined();
    const d = drop();
    w.shots.push(d);
    step(w, 1 / 60, idle);
    expect(es.slow).toBe(RUST_SLOW);
    expect(d.rust).toBe(1);
  });

  it('Rostnebel halves every shot, not on top of the rust, and lets drops start with two stages', () => {
    const w = quiet('rustCloud');
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(true);
    const free = { ...shot(), x: 20, y: 700, vy: -100 };
    const rusty = { ...shot(), x: 340, y: 700, vy: -100, slow: RUST_MIN, rustT: 3 };
    w.enemyShots.push(free, rusty);
    step(w, 0.1, idle);
    expect(free.y).toBeCloseTo(695);
    expect(rusty.y).toBeCloseTo(695);
    expect(w.shots.find((s) => s.rust !== undefined)?.rust).toBe(2);
  });

  it('Rostspritzer: a drop with three stages splashes the neighbours', () => {
    const w = calm({ rustSplash: 1 });
    const a = enemy(200, 400);
    const b = enemy(240, 400);
    w.enemies.push(a, b);
    w.shots.push({ ...drop(3), x: 200, y: 400 });
    step(w, 1 / 60, idle);
    expect(b.hp).toBeLessThan(100000);
  });
});
