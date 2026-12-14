import { describe, expect, it } from 'vitest';
import { botReference } from './balance';
import { twinTarget, BEAM_DAMAGE, BEAM_TWIN_OFFSET, BEAM_TWIN_REACH, BEAM_TWIN_SHARE, PRISM_BEAMS, PRISM_BEAMS_SPECTRUM, REFRACT_SHARE, TRAIL_TIME, aimBeams, createBossWorld, createWorld, step, type World } from './sim';
import { cloudScale, computeStats, type Levels } from './cards';
import { makeEnemy } from './spawn';
import { bossZones } from './boss';

const idle = { dx: 0, dy: 0 };

function rainbow(levels: Levels = {}, campaign: 'city' | 'forest' = 'city'): World {
  const w = createWorld([], levels, 0, 1, 0, 'rainbowCloud', campaign);
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.99;
  w.length = Infinity;
  w.invulnerable = 999;
  return w;
}

const target = (w: World, dx: number, y: number, hp = 100000) => {
  const e = makeEnemy('sunflower', w.player.x + dx, y);
  e.hp = hp;
  w.enemies.push(e);
  return e;
};

describe('rainbow cloud', () => {
  it('casts two beams from the feet of the rainbow, left and right of the cloud, straight down when nothing is in reach', () => {
    const w = rainbow();
    step(w, 0.05, idle);
    expect(w.rbeams).toHaveLength(2);
    const off = BEAM_TWIN_OFFSET * cloudScale(w.player.r);
    w.rbeams.forEach(([from, to], i) => {
      expect(from[0]).toBeCloseTo(w.player.x + (i ? off : -off));
      expect(to[0]).toBeCloseTo(from[0]);
      expect(to[1]).toBeGreaterThan(600);
    });
    expect(w.shots).toHaveLength(0); // no drops
  });

  it('each beam swings onto the enemy below it: one in the middle takes both, each with half the damage', () => {
    const hold = (w: World, e: ReturnType<typeof target>, x: number, y: number) => {
      for (let t = 0; t < 1; t += 0.05) {
        step(w, 0.05, idle);
        e.x = e.baseX = x;
        e.y = y;
      }
    };
    const w = rainbow();
    const mid = makeEnemy('sootFlake', w.player.x, 300);
    mid.hp = 1e6;
    w.enemies.push(mid);
    hold(w, mid, w.player.x, 300);
    // both beams lean inwards onto it and end at it
    expect(w.twinAim[0]).toBeLessThan(Math.PI / 2);
    expect(w.twinAim[1]).toBeGreaterThan(Math.PI / 2);
    for (const b of w.rbeams) expect(b[1][1]).toBeLessThan(300);
    const both = 1e6 - mid.hp;
    expect(both).toBeGreaterThan(0);
    // one enemy far out on the right: only the right beam reaches it, for half as much
    const r = rainbow();
    const side = makeEnemy('sootFlake', r.player.x + 90, 300);
    side.hp = 1e6;
    r.enemies.push(side);
    hold(r, side, r.player.x + 90, 300);
    expect(r.twinAim[0]).toBeCloseTo(Math.PI / 2);
    expect(1e6 - side.hp).toBeGreaterThan(both * 0.35);
    expect(1e6 - side.hp).toBeLessThan(both * 0.65);
    expect(BEAM_TWIN_SHARE).toBe(0.5);
  });

  it('a beam turns at most BEAM_TWIN_REACH from straight down', () => {
    const w = rainbow();
    target(w, -120, 200);
    run(w, 2);
    expect(Math.abs(w.twinAim[0] - Math.PI / 2)).toBeLessThanOrEqual(BEAM_TWIN_REACH + 1e-9);
  });

  it('the beam stops at the first target: what stands behind it is untouched', () => {
    const w = rainbow();
    const near = target(w, 0, 250);
    const far = target(w, 0, 400);
    run(w, 1);
    expect(near.hp).toBeLessThan(100000);
    expect(far.hp).toBe(100000);
  });

  it('misses what is off to the side', () => {
    const w = rainbow();
    const e = target(w, 150, 300);
    run(w, 1);
    expect(e.hp).toBe(100000);
    // it reaches the bottom edge of the field
    for (const b of w.rbeams) expect(b[1][1]).toBeGreaterThan(600);
  });

  it('does as much damage to one target as the rain cloud', () => {
    // against the rain cloud as the bots measure it (one base drop, see botReference)
    const dmg = (avatar: 'rainCloud' | 'rainbowCloud') => {
      const w = botReference(createWorld([], {}, 0, 1, 0, avatar, 'city'));
      w.length = Infinity;
      w.invulnerable = 999;
      const e = makeEnemy('sunflower', w.player.x, 330);
      e.hp = 1e7;
      w.enemies.push(e);
      for (let t = 0; t < 4; t += 0.02) {
        step(w, 0.02, idle);
        e.y = 330; // hold it in place
      }
      return 1e7 - e.hp;
    };
    const rain = dmg('rainCloud');
    const beam = dmg('rainbowCloud');
    expect(beam / rain).toBeGreaterThan(0.8);
    expect(beam / rain).toBeLessThan(1.25);
    expect(BEAM_DAMAGE).toBe(0.5);
  });

  it('Prisma fans out into 7 beams, Spectrum makes it 9', () => {
    const w = rainbow();
    expect(aimBeams(w, false)).toHaveLength(2);
    expect(aimBeams(w, true)).toHaveLength(PRISM_BEAMS);
    expect(PRISM_BEAMS).toBe(7);
    const s = rainbow({ spectrum: 1 });
    expect(aimBeams(s, true)).toHaveLength(PRISM_BEAMS_SPECTRUM);
    expect(PRISM_BEAMS_SPECTRUM).toBe(9);
  });

  it('the special (Prisma) shows the fan while it runs and the two beams afterwards', () => {
    const w = rainbow();
    w.special.charge = 1;
    w.special.active = 4;
    step(w, 0.05, idle);
    expect(w.rbeams).toHaveLength(7);
    step(w, 4.2, idle);
    step(w, 0.05, idle);
    expect(w.rbeams).toHaveLength(2);
  });

  it('Prisma hits several enemies side by side', () => {
    const w = rainbow();
    w.special.charge = 1;
    w.special.active = 4;
    // two enemies on the rays of the fan, left and right of the middle
    const left = target(w, -68, 400, 1e6);
    const right = target(w, 68, 400, 1e6);
    run(w, 0.5);
    expect(left.hp).toBeLessThan(1e6);
    expect(right.hp).toBeLessThan(1e6);
  });

  it('Refraction bends the beam on to a second enemy near its target (and a third at level 2)', () => {
    const one = rainbow({ refraction: 1 });
    const a = target(one, 0, 300);
    const b = target(one, 60, 330);
    const c = target(one, 100, 380);
    one.twinAim = [twinTarget(one, 0), twinTarget(one, 1)];
    step(one, 0.05, idle);
    expect(a.hp).toBeLessThan(100000);
    expect(b.hp).toBeLessThan(100000);
    expect(c.hp).toBe(100000);
    expect(one.rbeams[0]).toHaveLength(3); // cloud, first target, second target
    expect(100000 - b.hp).toBeCloseTo((100000 - a.hp) * REFRACT_SHARE, 0);

    const two = rainbow({ refraction: 2 });
    target(two, 0, 300);
    target(two, 60, 330);
    const third = target(two, 100, 380);
    two.twinAim = [twinTarget(two, 0), twinTarget(two, 1)];
    // each of the two beams deals half: on the third target that is 0.9 hit points a tick, which rolls in whole hits
    two.rand = () => 0.5;
    run(two, 0.5);
    expect(third.hp).toBeLessThan(100000);
    expect(two.rbeams[0]).toHaveLength(4);
  });

  it('Refraction does not reach enemies far away', () => {
    const w = rainbow({ refraction: 2 });
    target(w, 0, 300);
    const far = target(w, 200, 300);
    step(w, 0.05, idle);
    expect(far.hp).toBe(100000);
  });

  it('Afterimage: the colour trail keeps hurting for 0.5 s after the beam moved on', () => {
    const w = rainbow({ afterimage: 1 });
    const e = target(w, 0, 300);
    step(w, 0.05, idle);
    expect(e.trail).toBeCloseTo(TRAIL_TIME, 1);
    // the cloud moves away; the trail carries on
    w.fireCooldown = 99;
    w.player.x = 20;
    const hp = e.hp;
    run(w, 0.3);
    expect(e.hp).toBeLessThan(hp);
    run(w, 0.4); // the trail is over by now
    const after = e.hp;
    run(w, 0.5);
    expect(e.hp).toBe(after);
  });

  it('without Afterimage nothing lingers', () => {
    const w = rainbow();
    const e = target(w, 0, 300);
    step(w, 0.05, idle);
    w.fireCooldown = 99;
    w.player.x = 20;
    const hp = e.hp;
    run(w, 0.5);
    expect(e.hp).toBe(hp);
  });

  it('hurts the bosses too, through the zone it touches', () => {
    for (const campaign of ['city', 'forest'] as const) {
      const w = createBossWorld({}, 0, 0, 'rainbowCloud', campaign);
      w.invulnerable = 999;
      const z = bossZones(w.boss!)[0];
      w.player.x = z.x;
      const hp = w.boss!.core.hp;
      run(w, 1);
      expect(w.boss!.core.hp).toBeLessThan(hp);
    }
  });

  it('the cab / lid stops the beam without damage', () => {
    const w = createBossWorld({}, 0, 0, 'rainbowCloud', 'forest');
    w.invulnerable = 999;
    // both feet above the cab, the beams straight down: the cab stops them, nothing behind it is hit
    w.player.x = w.boss!.x;
    w.twinAim = [Math.PI / 2, Math.PI / 2];
    const beams = aimBeams(w, false);
    expect(beams).toHaveLength(2);
    for (const b of beams) {
      expect(b.blocked).toBe(true);
      expect(b.hits).toHaveLength(0);
    }
  });

  it('is unaffected by the drop cards', () => {
    expect(computeStats({ broadFront: 1 }).drops).toBe(2);
    const w = rainbow({ broadFront: 1 });
    const e = target(w, 0, 300);
    step(w, 0.05, idle);
    expect(w.shots).toHaveLength(0);
    expect(e.hp).toBeLessThan(100000);
  });
});

function run(w: World, secs: number) {
  for (let t = 0; t < secs - 1e-9; t += 0.05) step(w, 0.05, idle);
}
