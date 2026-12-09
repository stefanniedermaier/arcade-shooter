import { beforeEach, describe, expect, it } from 'vitest';
import { botReference } from './balance';
import { ELITE_COINS } from './coins';
import { CARDS, offerCards, type Levels } from './cards';
import { CAMPAIGN_DEFS, playableAvatar } from './campaigns';
import { createBossWorld, createWorld, activateSpecial, step, type Enemy, type World, WHITEOUT_STUN, BLIZZARD_SLOW, HAIL_INTERVAL_FACTOR, CABLE_TELEGRAPH, HAIL_DAMAGE, HAIL_PIERCE, SPLINTER_DAMAGE } from './sim';
import { bossLid, bossZones, damageBoss, setBossHealth } from './boss';
import { DRAGON_HP, GAP_W, HEAD_HP, TAIL_HP, WING_HP, dragonPart, dragonZones, headLocked, stepDragon, wingsDown } from './dragon';
import { ENEMY_DEFS, ICE_CHILL, ICE_GROW, ICE_HP } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { loadCampaign, loadSelected, loadUnlocked, saveCampaign, saveSelected, unlock } from './save';
import { makeEnemy } from './spawn';
import { SECTION_COUNT, SECTION_LENGTHS, SPAWN_STOP, buildSection } from './waves';
import en from '../i18n/en';
import de from '../i18n/de';

const idle = { dx: 0, dy: 0 };

/** A mountain world without spawns where the cloud does not fire on its own and cannot be hit. */
function quiet(levels: Levels = {}, avatar: 'rainCloud' | 'hailCloud' | 'thundercell' | 'rainbowCloud' = 'rainCloud'): World {
  const w = createWorld([], levels, 0, 1, 0, avatar, 'mountains');
  w.fireCooldown = 99;
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.99;
  w.length = Infinity;
  w.invulnerable = 999;
  return w;
}
const run = (w: World, secs: number) => {
  for (let t = 0; t < secs - 1e-9; t += 0.05) step(w, 0.05, idle);
};
const drop = (x: number, y: number, dmg = 10, pierce = 0) => ({ x, y, vx: 0, vy: 0, r: 5, dmg, pierce, hit: new Set<object>() });
const hailstone = (x: number, y: number, dmg = 30, pierce = 0) => ({ ...drop(x, y, dmg, pierce), kind: 'hail' as const });
const frozen = (kind: Parameters<typeof makeEnemy>[0], x = 180, y = 300): Enemy => makeEnemy(kind, x, y, true);

describe('ice shells (plan 05 §3)', () => {
  it('make the block bigger than the enemy and add a second health bar', () => {
    const e = frozen('cup');
    expect(e.ice).toBe(ICE_HP);
    expect(e.r).toBeCloseTo(ENEMY_DEFS.cup.r * ICE_GROW);
    expect(makeEnemy('cup', 0, 0).ice).toBeUndefined();
  });

  it('keep the enemy from shooting and from hovering; it only drifts up slowly', () => {
    const w = quiet();
    const e = frozen('cup', 180, 350);
    e.fireCd = 0;
    w.enemies.push(e);
    run(w, 3);
    expect(w.enemyShots).toHaveLength(0);
    expect(e.y).toBeLessThan(350);
    expect(e.y).toBeGreaterThan(300); // slowly
  });

  it('take half damage from drops and full damage from piercing shots, hail and lightning', () => {
    // half damage rolls like every fraction of a hit: half the drops do a whole hit, the average is 5
    let total = 0;
    for (let i = 0; i < 400; i++) {
      const half = quiet();
      half.rand = Math.random;
      const a = frozen('snowball');
      half.enemies.push(a);
      half.shots.push(drop(a.x, a.y));
      step(half, 0.001, idle);
      total += ICE_HP - a.ice!;
      expect(a.hp).toBe(ENEMY_DEFS.snowball.hp);
    }
    expect(total / 400).toBeGreaterThan(4);
    expect(total / 400).toBeLessThan(6);

    const full = quiet();
    const b = frozen('snowball');
    full.enemies.push(b, frozen('snowball', 60, 300));
    full.shots.push(drop(b.x, b.y, 10, 1), hailstone(60, 300));
    step(full, 0.001, idle);
    expect(b.ice).toBe(ICE_HP - 10);
    expect(full.enemies[1].ice).toBe(ICE_HP - 30);

    // lightning (the thundercell's bolt) does full damage to the shell
    const bolt = quiet({}, 'thundercell');
    const c = frozen('cup');
    bolt.enemies.push(c);
    bolt.fireCooldown = 0;
    step(bolt, 0.001, idle);
    expect(c.ice).toBeLessThan(ICE_HP - 12);
  });

  it('break: the enemy is free, shrinks back, is chilled for 2 s and the splinters fly', () => {
    const w = quiet();
    const e = frozen('cup');
    w.enemies.push(e);
    w.shots.push(hailstone(e.x, e.y, 50));
    step(w, 0.001, idle);
    expect(e.ice).toBe(0);
    expect(e.r).toBe(ENEMY_DEFS.cup.r);
    expect(e.chill).toBeCloseTo(ICE_CHILL, 1);
    expect(e.hp).toBe(ENEMY_DEFS.cup.hp); // the shell takes the whole hit
    expect(w.shatters).toHaveLength(1);
    // free now: it shoots
    e.fireCd = 0;
    e.y = 300;
    run(w, 0.2);
    expect(w.enemyShots.length).toBeGreaterThan(0);
  });

  it('a hailstone that passes the shell goes on to hit the enemy behind it', () => {
    const w = quiet();
    const front = frozen('blackSnow', 180, 300);
    const back = makeEnemy('snowball', 180, 280);
    w.enemies.push(front, back);
    w.shots.push(hailstone(180, 300, 50, 1));
    step(w, 0.001, idle);
    w.shots[0].y = 280;
    step(w, 0.001, idle);
    expect(front.ice).toBe(0);
    expect(back.hp).toBeLessThan(ENEMY_DEFS.snowball.hp);
  });
});

describe('Mountain enemies (plan 05 §5)', () => {
  it('a gondola shows its cable for a second, then runs sideways along it and shoots while on screen', () => {
    const w = quiet();
    w.script = [{ t: 0.5, kind: 'gondola', x: 0, y: 220 }];
    run(w, 0.6);
    expect(w.cables).toHaveLength(1);
    expect(w.cables[0].y).toBe(220);
    expect(w.enemies).toHaveLength(0);
    run(w, CABLE_TELEGRAPH + 0.1);
    expect(w.cables).toHaveLength(0);
    const g = w.enemies[0];
    expect(g.kind).toBe('gondola');
    const x0 = g.x;
    run(w, 1);
    expect(g.x).toBeGreaterThan(x0 + 80);
    expect(g.y).toBe(220);
    expect(w.enemyShots.length).toBeGreaterThan(0);
    run(w, 6);
    expect(w.enemies).toHaveLength(0); // ran off the other side
  });

  it('a gondola coming from the right runs left, the closed cabin is slower and tougher', () => {
    const w = quiet();
    w.script = [{ t: 0, kind: 'cabin', x: FIELD_W, y: 250 }];
    run(w, 1.3);
    const c = w.enemies[0];
    expect(c.dir).toBe(-1);
    expect(c.x).toBeLessThan(FIELD_W + 30);
    expect(ENEMY_DEFS.cabin.hp).toBeGreaterThan(ENEMY_DEFS.gondola.hp);
    expect(ENEMY_DEFS.cabin.cable!.speed).toBeLessThan(ENEMY_DEFS.gondola.cable!.speed);
  });

  it('a section does not end while a cable is still being drawn', () => {
    const w = quiet();
    w.length = 0.2;
    w.script = [{ t: 0.1, kind: 'gondola', x: 0, y: 200 }];
    run(w, 0.5);
    expect(w.status).toBe('playing');
  });

  it('a big soot snowball splits into two small ones', () => {
    const w = quiet();
    const e = makeEnemy('snowballBig', 180, 300);
    w.enemies.push(e);
    w.shots.push(drop(180, 300, ENEMY_DEFS.snowballBig.hp));
    step(w, 0.001, idle);
    expect(w.kills).toBe(1);
    expect(w.enemies.filter((o) => o.kind === 'snowball')).toHaveLength(2);
  });

  it('the snow cannon sprays a sweeping arc of 6 embers, one after another', () => {
    const w = quiet();
    const e = makeEnemy('cannon', 180, 520);
    e.fireCd = 0;
    w.enemies.push(e);
    run(w, 1.6);
    expect(w.enemyShots).toHaveLength(6);
    const angles = w.enemyShots.map((s) => Math.atan2(s.vy, s.vx));
    for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeGreaterThan(angles[i - 1]);
    expect(angles[5] - angles[0]).toBeGreaterThan(0.8);
  });

  it('the soot yeti rings 8 slow embers and throws a snowball upward every second volley; it is an elite', () => {
    const w = quiet();
    const e = makeEnemy('yeti', 180, 330);
    e.fireCd = 0;
    w.enemies.push(e);
    run(w, 0.1);
    expect(w.enemyShots).toHaveLength(8);
    expect(w.enemies.filter((o) => o.kind === 'snowball')).toHaveLength(0);
    e.fireCd = 0;
    run(w, 0.1);
    expect(w.enemies.filter((o) => o.kind === 'snowball')).toHaveLength(1);
    expect(ENEMY_DEFS.yeti.elite).toBe(true);
    w.shots.push(drop(e.x, e.y, 10000));
    step(w, 0.001, idle);
    expect(w.coinDrops.reduce((s, c) => s + c.value, 0)).toBeGreaterThanOrEqual(ELITE_COINS);
  });
});

describe('mountain waves', () => {
  const sections = Array.from({ length: SECTION_COUNT }, (_, i) => i + 1);
  const all = (n: number) => buildSection(n, 'mountains');
  const count = (n: number, kind: string) => all(n).filter((s) => s.kind === kind).length;

  it('are sorted and spawn nothing in the last seconds', () => {
    for (const n of sections) {
      const s = all(n);
      expect(s.length).toBeGreaterThan(20);
      expect(s.map((x) => x.t)).toEqual([...s.map((x) => x.t)].sort((a, b) => a - b));
      expect(Math.max(...s.map((x) => x.t))).toBeLessThan(SECTION_LENGTHS[n - 1] - SPAWN_STOP);
    }
  });

  it('introduce the roster as in the plan', () => {
    expect(count(1, 'gondola') + count(1, 'cannon') + count(1, 'yeti')).toBe(0);
    expect(count(1, 'blackSnow') * count(1, 'snowball') * count(1, 'cup')).toBeGreaterThan(0);
    expect(count(2, 'gondola')).toBeGreaterThan(0);
    expect(count(2, 'yeti')).toBe(1);
    expect(count(2, 'cannon')).toBe(0);
    expect(count(3, 'cannon')).toBeGreaterThan(0);
    expect(count(3, 'snowballBig')).toBe(0);
    expect(count(4, 'snowballBig')).toBeGreaterThan(0);
    expect(count(4, 'yeti')).toBe(2);
  });

  it('have ice shells from section 3 on, many in section 5, never before', () => {
    const shells = (n: number) => all(n).filter((s) => s.ice).length;
    expect(shells(1)).toBe(0);
    expect(shells(2)).toBe(0);
    expect(shells(3)).toBeGreaterThan(0);
    expect(shells(5)).toBeGreaterThan(shells(3));
  });

  it('run the chair lifts around the middle of the field (about 50 % height), crossing cables apart', () => {
    for (const n of sections) {
      const ys = all(n).filter((s) => ENEMY_DEFS[s.kind].cable).map((s) => s.y!);
      for (const y of ys) {
        expect(y).toBeGreaterThanOrEqual(FIELD_H * 0.44);
        expect(y).toBeLessThanOrEqual(FIELD_H * 0.63);
      }
    }
  });

  it('keep gondola cables out of the control zone and ground enemies on the ground', () => {
    for (const n of sections) for (const s of all(n)) if (ENEMY_DEFS[s.kind].cable) expect(s.y!).toBeLessThan(FIELD_H * 0.806 - 100);
  });

  it('are completable: a section clears once its enemies are gone', () => {
    const w = createWorld(buildSection(1, 'mountains'), {}, 0, 1, 0, 'rainCloud', 'mountains');
    w.fireCooldown = 99;
    w.invulnerable = 999;
    w.script = w.script.slice(0, 3);
    w.length = 1;
    run(w, 5);
    for (const e of w.enemies) e.hp = 0;
    run(w, 1);
    expect(w.status).toBe('cleared');
  });
});

describe('Smoke Dragon (plan 05 §7)', () => {
  const dragonWorld = () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'mountains');
    w.invulnerable = 999;
    w.fireCooldown = 99;
    w.extraCd = {};
    return w;
  };
  const kill = (w: World, id: 'head' | 'wingN' | 'wingF' | 'tail') => {
    const p = dragonPart(w.boss!, id);
    p.hp = 0;
  };

  it('is the boss of the mountains, with one health bar made of its hearths', () => {
    const w = dragonWorld();
    expect(w.boss!.kind).toBe('dragon');
    expect(w.boss!.core.hp).toBe(DRAGON_HP);
    expect(DRAGON_HP).toBe(HEAD_HP + 2 * WING_HP + TAIL_HP);
    const s = bossZones(w.boss!);
    expect(s).toHaveLength(3); // wings (2) and tail; the head is veiled
  });

  it('the head comes last: its veil stops shots until wings and tail are both out', () => {
    const w = dragonWorld();
    const b = w.boss!;
    const head = dragonPart(b, 'head');
    expect(headLocked(b)).toBe(true);
    expect(bossLid(b)).not.toBeNull();
    expect(dragonZones(b).some((z) => z.part === head)).toBe(false);
    w.shots.push(drop(head.x, head.y, 100));
    step(w, 0.001, idle);
    expect(head.hp).toBe(HEAD_HP);
    expect(w.shots).toHaveLength(0); // fizzled on the veil
    kill(w, 'tail');
    expect(headLocked(b)).toBe(true); // wings still up
    kill(w, 'wingN');
    expect(headLocked(b)).toBe(true); // one wing hearth is out, the zone still stands
    kill(w, 'wingF');
    expect(wingsDown(b)).toBe(true);
    expect(headLocked(b)).toBe(false);
    expect(bossLid(b)).toBeNull();
    expect(dragonZones(b).map((z) => z.part)).toEqual([head]);
  });

  it('wings or tail first is the player\'s choice, and a zone that is out stops attacking', () => {
    for (const first of ['tail', 'wings'] as const) {
      const w = dragonWorld();
      const b = w.boss!;
      if (first === 'tail') kill(w, 'tail');
      else {
        kill(w, 'wingN');
        kill(w, 'wingF');
      }
      w.enemyShots = [];
      let shapes = new Set<string | undefined>();
      for (let t = 0; t < 14; t += 0.05) {
        step(w, 0.05, idle);
        w.enemyShots.forEach((s) => shapes.add(s.shape));
        w.enemyShots = w.enemyShots.filter((s) => s.y > 0);
      }
      shapes.delete(undefined);
      expect(shapes.has('smoke')).toBe(true);
      expect(shapes.has(first === 'tail' ? 'spike' : 'gust')).toBe(false);
      expect(shapes.has(first === 'tail' ? 'gust' : 'spike')).toBe(true);
      shapes = new Set();
      expect(b.phase).toBe(1);
    }
  });

  it('phase 1: maw, wings and tail attack in turn, each telegraphed 0.8 s before', () => {
    const w = dragonWorld();
    const d = w.boss!.drg!;
    const order: string[] = [];
    let last: string | null = null;
    for (let t = 0; t < 12; t += 0.02) {
      stepDragon(w, w.boss!, 0.02);
      const now = d.tele ? d.tele.attacks.join('+') : null;
      if (now && now !== last) order.push(now);
      last = now;
    }
    expect(order.slice(0, 4)).toEqual(['maw', 'wings', 'tail', 'maw']);
    expect(w.boss!.phase).toBe(0);
  });

  it('phase 2: the remaining body zone and the maw attack as a pair; the maw blows the curtain with two gaps', () => {
    const w = dragonWorld();
    kill(w, 'tail');
    const d = w.boss!.drg!;
    d.cd = 0;
    stepDragon(w, w.boss!, 0.01);
    expect(d.tele!.attacks).toEqual(['maw', 'wings']);
    d.tele!.left = 0;
    w.enemyShots = [];
    stepDragon(w, w.boss!, 0.01);
    const smoke = w.enemyShots.filter((s) => s.shape === 'smoke' && s.vy < 0 && s.vx === 0);
    expect(smoke.length).toBeGreaterThan(7);
    // two gaps, each at least 2.5 cloud widths wide
    const xs = smoke.map((s) => s.x).sort((a, b) => a - b);
    const holes = xs.slice(1).map((x, i) => x - xs[i]).filter((g) => g > 30);
    const edges = [xs[0], ...xs.slice(1).filter((x, i) => x - xs[i] > 30), xs[xs.length - 1]];
    expect(holes.length).toBeGreaterThanOrEqual(2);
    for (const g of holes) expect(g).toBeGreaterThan(GAP_W - 24);
    expect(edges.length).toBeGreaterThan(2);
  });

  it('phase 3: the veil is gone and the maw attacks faster, fan and curtain in turn', () => {
    const w = dragonWorld();
    kill(w, 'tail');
    kill(w, 'wingN');
    kill(w, 'wingF');
    const d = w.boss!.drg!;
    d.cd = 0;
    stepDragon(w, w.boss!, 0.01);
    expect(d.tele!.attacks).toEqual(['maw']);
    expect(w.boss!.phase).toBe(2);
    d.tele!.left = 0;
    stepDragon(w, w.boss!, 0.01);
    expect(d.cd).toBeCloseTo(1.6, 1);
  });

  it('the three zones fire their own shapes at their own speeds: smoke slow, gust fast and waving, spike fastest', () => {
    const w = dragonWorld();
    const d = w.boss!.drg!;
    const speeds: Record<string, number> = {};
    const waves: Record<string, boolean> = {};
    for (let t = 0; t < 10; t += 0.05) {
      w.enemyShots = [];
      step(w, 0.05, idle);
      for (const s of w.enemyShots) {
        if (s.shape && !(s.shape in speeds)) {
          speeds[s.shape] = Math.hypot(s.vx, s.vy);
          waves[s.shape] = !!s.wave;
        }
      }
      d.cd = Math.min(d.cd, 0.5);
    }
    expect(speeds.smoke).toBeLessThan(speeds.gust);
    expect(speeds.gust).toBeLessThan(speeds.spike);
    expect(waves.gust).toBe(true);
    expect(waves.spike).toBe(false);
    expect(speeds.smoke).toBeCloseTo(60);
  });

  it('wing beat: the dragon hops off the ridge and its hearths rise with it; a V of black snow is shaken off', () => {
    const w = dragonWorld();
    const b = w.boss!;
    const d = b.drg!;
    const y0 = dragonPart(b, 'tail').y;
    d.turn = 1;
    d.cd = 0;
    for (let t = 0; t < 0.95; t += 0.05) step(w, 0.05, idle);
    expect(w.enemies.filter((e) => e.kind === 'blackSnow').length).toBe(3);
    let minY = y0;
    for (let t = 0; t < 0.7; t += 0.05) {
      step(w, 0.05, idle);
      minY = Math.min(minY, dragonPart(b, 'tail').y);
    }
    expect(minY).toBeLessThan(y0 - 20);
    run(w, 1);
    expect(dragonPart(b, 'tail').y).toBeCloseTo(y0);
  });

  it('tail: aimed bursts of 3 spikes and two soot snowballs roll up', () => {
    const w = dragonWorld();
    const d = w.boss!.drg!;
    d.turn = 2;
    d.cd = 0;
    for (let t = 0; t < 1; t += 0.05) step(w, 0.05, idle);
    expect(w.enemyShots.filter((s) => s.shape === 'spike')).toHaveLength(3);
    expect(w.enemies.filter((e) => e.kind === 'snowball')).toHaveLength(2);
  });

  it('damage to a hearth comes off the one health bar; the boss falls and the run is won once the head is out', () => {
    const w = dragonWorld();
    const b = w.boss!;
    const z = bossZones(b).find((q) => q.part === dragonPart(b, 'tail'))!;
    damageBoss(b, z, 1000);
    expect(b.core.hp).toBe(DRAGON_HP - 1000);
    for (const id of ['tail', 'wingN', 'wingF', 'head'] as const) kill(w, id);
    run(w, 2.5);
    expect(w.status).toBe('won');
    expect(w.enemyShots).toHaveLength(0);
  });

  it('can start at a share of its health for the later phases (?bossHp=)', () => {
    const w = dragonWorld();
    setBossHealth(w.boss!, 0.5);
    expect(w.boss!.core.hp).toBeCloseTo(DRAGON_HP / 2);
  });
});

describe('hail cloud (plan 05 §8)', () => {
  beforeEach(() => localStorage.clear());

  it('fires one piercing hailstone every 0.45 s with a little scatter', () => {
    const w = quiet({}, 'hailCloud');
    w.fireCooldown = 0;
    w.rand = () => 0.5;
    step(w, 0.001, idle);
    expect(w.shots).toHaveLength(1);
    const s = w.shots[0];
    expect(s.kind).toBe('hail');
    expect(s.pierce).toBe(HAIL_PIERCE);
    expect(s.dmg).toBeCloseTo(HAIL_DAMAGE * 10);
    expect(s.vy).toBeCloseTo(420);
    expect(w.fireCooldown).toBeCloseTo(0.15 * HAIL_INTERVAL_FACTOR, 1);
    w.fireCooldown = 0;
    w.rand = () => 1;
    step(w, 0.001, idle);
    expect(Math.abs(w.shots[1].vx)).toBeGreaterThan(0);
    expect(Math.abs(w.shots[1].vx)).toBeLessThan(420 * 0.06);
  });

  it('trades single-target damage for piercing: 60 to 85 % of the rain cloud on one target (plan 02 §8)', () => {
    // against the rain cloud as the bots measure it (one base drop, see botReference)
    const dps = (avatar: 'rainCloud' | 'hailCloud') => {
      const w = botReference(quiet({}, avatar));
      const e = makeEnemy('yeti', 180, 400);
      e.hp = 1e6;
      e.fireCd = 99;
      w.enemies.push(e);
      w.player.x = 180;
      w.player.y = 100;
      w.fireCooldown = 0;
      w.rand = Math.random;
      for (let t = 0; t < 60; t += 0.02) {
        step(w, 0.02, idle);
        e.y = 400;
      }
      return (1e6 - e.hp) / 60;
    };
    const rain = dps('rainCloud');
    const hail = dps('hailCloud');
    expect(hail).toBeGreaterThan(rain * 0.6);
    expect(hail).toBeLessThan(rain * 0.85);
  });

  it('Broad Front adds a hailstone, Spray and Hail Shower are not offered, its own cards are', () => {
    const w = quiet({ broadFront: 1 }, 'hailCloud');
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.shots).toHaveLength(2);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) for (const c of offerCards({}, Math.random, 3, undefined, 'hailCloud', 3, 'mountains')) seen.add(c.id);
    expect(seen.has('broadFront')).toBe(true);
    expect(seen.has('spray')).toBe(false);
    expect(seen.has('hailShower')).toBe(false);
    for (const id of ['graupel', 'iceCore', 'whiteout']) expect(seen.has(id)).toBe(true);
    const others = new Set<string>();
    for (let i = 0; i < 400; i++) for (const c of offerCards({}, Math.random, 3, undefined, 'rainCloud', 3, 'mountains')) others.add(c.id);
    for (const id of ['graupel', 'iceCore', 'whiteout']) expect(others.has(id)).toBe(false);
    expect(others.has('hailShower')).toBe(true);
  });

  it('Blizzard: all non-boss enemies and every enemy shot are 40 % slower, the hail comes twice as fast', () => {
    const w = quiet({}, 'hailCloud');
    const e = makeEnemy('snowball', 100, 400);
    const free = makeEnemy('snowball', 260, 400);
    w.enemies.push(e);
    const shot = { x: 50, y: 300, vx: 0, vy: 100, r: 6 };
    w.enemyShots.push(shot);
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(true);
    const y0 = e.y;
    step(w, 0.1, idle);
    expect(y0 - e.y).toBeCloseTo(ENEMY_DEFS.snowball.speed * BLIZZARD_SLOW * 0.1, 1);
    expect(shot.y - 300).toBeCloseTo(100 * BLIZZARD_SLOW * 0.1, 1);
    w.special.active = 0;
    w.enemies = [free];
    const y1 = free.y;
    step(w, 0.1, idle);
    expect(y1 - free.y).toBeCloseTo(ENEMY_DEFS.snowball.speed * 0.1, 1);

    const fast = quiet({}, 'hailCloud');
    fast.special.charge = 1;
    activateSpecial(fast);
    fast.fireCooldown = 0;
    step(fast, 0.001, idle);
    expect(fast.fireCooldown).toBeCloseTo((0.15 * HAIL_INTERVAL_FACTOR) / 2, 2);
  });

  it('Whiteout: Blizzard freezes every enemy on screen for 1 s, the boss is not stunned', () => {
    const w = quiet({ whiteout: 1 }, 'hailCloud');
    w.enemies.push(makeEnemy('cup', 100, 300), makeEnemy('cup', 100, FIELD_H + 100));
    w.special.charge = 1;
    activateSpecial(w);
    expect(w.enemies[0].stun).toBe(WHITEOUT_STUN);
    expect(w.enemies[1].stun).toBeUndefined();
    const none = quiet({}, 'hailCloud');
    none.enemies.push(makeEnemy('cup', 100, 300));
    none.special.charge = 1;
    activateSpecial(none);
    expect(none.enemies[0].stun).toBeUndefined();
  });

  it('Graupel: every 2nd hailstone (level 2: every one) shatters into 4 splinters on its last hit', () => {
    const w = quiet({ graupel: 1 }, 'hailCloud');
    for (let i = 0; i < 4; i++) {
      w.fireCooldown = 0;
      step(w, 0.001, idle);
    }
    const marked = w.shots.filter((s) => s.shatter);
    expect(marked).toHaveLength(2);
    expect(marked.map((m) => w.shots.indexOf(m))).toEqual([1, 3]);
    const l2 = quiet({ graupel: 2 }, 'hailCloud');
    for (let i = 0; i < 6; i++) {
      l2.fireCooldown = 0;
      step(l2, 0.001, idle);
    }
    expect(l2.shots.filter((s) => s.shatter)).toHaveLength(6);
    // on its last hit: splinters of SPLINTER_DAMAGE drops each
    const e = makeEnemy('yeti', 180, 300);
    w.enemies = [e];
    w.shots = [{ ...hailstone(180, 300, 30, 0), shatter: true }];
    step(w, 0.001, idle);
    const splinters = w.shots.filter((s) => s.kind === 'mist');
    expect(splinters).toHaveLength(4);
    expect(splinters.every((s) => s.dmg === SPLINTER_DAMAGE * 10)).toBe(true);
  });

  it('Graupel does not shatter while the hailstone can still pierce', () => {
    const w = quiet({ graupel: 1 }, 'hailCloud');
    w.enemies.push(makeEnemy('yeti', 180, 300));
    w.shots.push({ ...hailstone(180, 300, 30, 2), shatter: true });
    step(w, 0.001, idle);
    expect(w.shots.filter((s) => s.kind === 'mist')).toHaveLength(0);
  });

  it('Ice Core: pierces one more enemy and hits 20 % harder for every enemy passed', () => {
    const w = quiet({ iceCore: 1 }, 'hailCloud');
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.shots[0].pierce).toBe(HAIL_PIERCE + 1);
    const a = makeEnemy('yeti', 180, 300);
    const b = makeEnemy('yeti', 180, 260);
    w.shots = [hailstone(180, 300, 30, 3)];
    w.enemies = [a, b];
    step(w, 0.001, idle);
    expect(w.shots[0].dmg).toBeCloseTo(36);
    w.shots[0].y = 260;
    step(w, 0.001, idle);
    expect(w.shots[0].dmg).toBeCloseTo(43.2);
    expect(b.hp).toBeLessThanOrEqual(300 - 30);
  });

  it('Hailstorm (hail + bolts) works with the hail cloud\'s own hail', () => {
    const w = quiet({ heatLightning: 1 }, 'hailCloud');
    w.enemies.push(makeEnemy('yeti', 180, 300), makeEnemy('yeti', 220, 300));
    w.shots.push(hailstone(180, 300, 20));
    step(w, 0.001, idle);
    expect(w.enemies[1].hp).toBeLessThan(300);
  });
});

describe('campaign, unlock and texts', () => {
  beforeEach(() => localStorage.clear());

  it('the mountains allow every avatar and remove no card; the Smoke Dragon unlocks the hail cloud', () => {
    expect(CAMPAIGN_DEFS.mountains.unlocks).toBe('hailCloud');
    expect(CAMPAIGN_DEFS.mountains.excluded).toEqual([]);
    for (const a of ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud'] as const) expect(playableAvatar('mountains', a)).toBe(a);
    // the forest allows every avatar but the thundercell
    expect(playableAvatar('forest', 'hailCloud')).toBe('hailCloud');
    expect(playableAvatar('forest', 'thundercell')).toBe('rainCloud');
  });

  it('the unlock and the chosen campaign and avatar are stored', () => {
    expect(loadUnlocked()).toEqual(['rainCloud']);
    expect(unlock('hailCloud')).toBe(true);
    expect(unlock('hailCloud')).toBe(false);
    expect(loadUnlocked()).toEqual(['rainCloud', 'hailCloud']);
    saveSelected('hailCloud');
    expect(loadSelected()).toBe('hailCloud');
    saveCampaign('mountains');
    expect(loadCampaign()).toBe('mountains');
    localStorage.setItem('cumulo.save', 'nope');
    expect(loadCampaign()).toBe('city');
  });

  it('cards 38 to 40 and all new texts exist in both languages', () => {
    for (const id of ['graupel', 'iceCore', 'whiteout'] as const) {
      expect(CARDS.some((c) => c.id === id)).toBe(true);
      expect(en.cards[id].name).toBeTruthy();
      expect(de.cards[id].desc).toBeTruthy();
    }
    expect(CARDS.length).toBeGreaterThanOrEqual(40);
    expect(en.campaigns.mountains).toBeTruthy();
    expect(de.campaignBosses.mountains).toBe('Der Rauchdrache');
    expect(en.avatars.hailCloud).toBeTruthy();
    expect(de.specials.hailCloud).toBe('Blizzard');
    expect(en.hailCloudUnlocked).toBeTruthy();
    expect(de.locked.hailCloud).toBeTruthy();
  });
});

describe('mountain runs', () => {
  it('every section can be played through with the rain cloud and the hail cloud (with card picks after the elites)', () => {
    for (const avatar of ['rainCloud', 'hailCloud'] as const) {
      for (let n = 1; n <= SECTION_COUNT; n++) {
        const w = createWorld(buildSection(n, 'mountains'), {}, 0, n, 0, avatar, 'mountains');
        w.invulnerable = 1e9;
        for (let t = 0; t < 260 && w.status !== 'cleared'; t += 0.05) {
          step(w, 0.05, { dx: Math.cos(t * 0.8) * 8, dy: 0 });
        }
        expect(w.status, `${avatar} section ${n}`).toBe('cleared');
        expect(w.score).toBeGreaterThan(0);
      }
    }
  });

  it('the Smoke Dragon can be beaten by aiming at the hearths: wings and tail first, the head last', () => {
    for (const avatar of ['rainCloud', 'hailCloud'] as const) {
      const w = createBossWorld({ heavyRain: 3, fatDrops: 3 }, 0, 0, avatar, 'mountains');
      w.invulnerable = 1e9;
      const order: string[] = [];
      let t = 0;
      for (; t < 500 && w.status === 'playing'; t += 0.05) {
        const aim = w.boss && bossZones(w.boss)[0];
        step(w, 0.05, { dx: aim ? Math.max(-10, Math.min(10, aim.x - w.player.x)) : 0, dy: 0 });
        for (const id of ['tail', 'wingN', 'wingF', 'head'] as const) if (w.boss!.drg!.parts.find((p) => p.id === id)!.hp <= 0 && !order.includes(id)) order.push(id);
      }
      expect(w.status, avatar).toBe('won');
      expect(order[order.length - 1]).toBe('head');
      expect(t).toBeGreaterThan(30);
      expect(t).toBeLessThan(300);
    }
  });
});
