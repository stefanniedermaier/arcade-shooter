import { describe, expect, it } from 'vitest';
import { botReference } from './balance';
import { BEAM_DAMAGE, BEAM_THROUGH, BEAM_TWIN_OFFSET, BEAM_TWIN_SHARE, PRISM_BEAMS, PRISM_BEAMS_SPECTRUM, PRISM_SHARE, SPRAY_BOW_BEAMS, SPRAY_BOW_SHARE, REFRACT_SHARE, TRAIL_TIME, aimBeams, createBossWorld, createWorld, step, type World } from './sim';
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

  it('each beam goes straight down from its foot: a small enemy below one foot takes one beam, one between them none', () => {
    const hit = (dx: number, kind: 'sootFlake' | 'sunflower' = 'sootFlake') => {
      const w = rainbow();
      const e = makeEnemy(kind, w.player.x + dx, 300);
      e.hp = 1e6;
      w.enemies.push(e);
      for (let t = 0; t < 1; t += 0.05) {
        step(w, 0.05, idle);
        e.x = e.baseX = w.player.x + dx; // hold it in place
        e.y = 300;
      }
      for (const [from, to] of w.rbeams) expect(to[0]).toBeCloseTo(from[0]); // never leaning
      return 1e6 - e.hp;
    };
    const off = BEAM_TWIN_OFFSET * cloudScale(rainbow().player.r);
    const left = hit(-off);
    const right = hit(off);
    expect(left).toBeGreaterThan(0);
    expect(right).toBeCloseTo(left, -1);
    expect(hit(0)).toBe(0); // a small flake right below the middle slips between the beams
    // a big enemy in the middle touches both
    expect(hit(0, 'sunflower')).toBeGreaterThan(left * 1.5);
    expect(BEAM_TWIN_SHARE).toBe(0.65);
  });

  it('the beam goes through the first enemy to the next one at half its damage, and no further', () => {
    const w = rainbow();
    const near = target(w, 0, 250);
    const far = target(w, 0, 400);
    const last = target(w, 0, 550);
    const [beam] = aimBeams(w, false);
    expect(beam.hits.map((h) => [h.e, h.share])).toEqual([[near, 1], [far, BEAM_THROUGH]]);
    expect(BEAM_THROUGH).toBe(0.5);
    // the weaker part is drawn from behind the first enemy to the second
    expect(beam.tail![0][1]).toBeGreaterThan(250);
    expect(beam.tail![1][1]).toBeLessThan(400);
    run(w, 1);
    expect(near.hp).toBeLessThan(far.hp);
    expect(far.hp).toBeLessThan(100000);
    expect(last.hp).toBe(100000);
  });

  it('nothing behind the first enemy: the weaker beam runs on to the edge of the field', () => {
    const w = rainbow();
    target(w, 0, 250);
    step(w, 0.05, idle);
    expect(w.rtails).toHaveLength(2);
    for (const t of w.rtails) expect(t[1][1]).toBeGreaterThan(600);
  });

  it('a boss part stops the beam, and is hit through an enemy in front of it', () => {
    const w = createBossWorld({}, 0, 0, 'rainbowCloud', 'city');
    w.invulnerable = 999;
    for (let t = 0; t < 20 && !bossZones(w.boss!).length; t += 0.05) step(w, 0.05, idle);
    w.enemies = [];
    const z = [...bossZones(w.boss!)].sort((a, b) => a.y - a.r - (b.y - b.r))[0];
    w.player.x = z.x - BEAM_TWIN_OFFSET * cloudScale(w.player.r);
    const alone = aimBeams(w, false)[1];
    expect(alone.hits).toHaveLength(1);
    expect(alone.hits[0].zone).toBeDefined();
    expect(alone.tail).toBeUndefined();
    const e = makeEnemy('sootFlake', z.x, 200);
    w.enemies.push(e);
    const through = aimBeams(w, false)[1];
    expect(through.hits[0].e).toBe(e);
    expect(through.hits[1].zone).toEqual(alone.hits[0].zone);
    expect(through.hits[1].share).toBe(BEAM_THROUGH);
  });

  it('Refraction bends to an enemy the beam does not already go through to', () => {
    const w = rainbow({ refraction: 1 });
    const near = target(w, 0, 300);
    const behind = target(w, 0, 360);
    const side = target(w, 90, 320);
    const hits = aimBeams(w, false)[0].hits.map((h) => h.e);
    expect(hits).toEqual([near, behind, side]);
  });

  it('misses what is off to the side', () => {
    const w = rainbow();
    const e = target(w, 150, 300);
    run(w, 1);
    expect(e.hp).toBe(100000);
    // it reaches the bottom edge of the field
    for (const b of w.rbeams) expect(b[1][1]).toBeGreaterThan(600);
  });

  it('does about two fifths more damage than the rain cloud to a wide target both beams hit', () => {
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
    // only wide targets take both beams; most take one, or none between them (owner, 2026-12-27: 65 % a beam)
    expect(beam / rain).toBeGreaterThan(1.2);
    expect(beam / rain).toBeLessThan(1.5);
    expect(BEAM_DAMAGE).toBe(0.5);
  });

  it('Prisma fans out from both feet of the rainbow: 4 beams each, Spectrum makes it 5', () => {
    const w = rainbow();
    expect(aimBeams(w, false)).toHaveLength(2);
    const fan = aimBeams(w, true);
    expect(fan).toHaveLength(2 * PRISM_BEAMS);
    expect(PRISM_BEAMS).toBe(4);
    const off = BEAM_TWIN_OFFSET * cloudScale(w.player.r);
    fan.forEach((b, i) => {
      const left = i < PRISM_BEAMS;
      const [[x0], [x1]] = b.pts;
      // every beam starts at its foot, none from the middle, and leans outwards (the first of each straight down)
      expect(x0).toBeCloseTo(w.player.x + (left ? -off : off));
      if (i % PRISM_BEAMS === 0) expect(x1).toBeCloseTo(x0);
      else expect(left ? x1 < x0 : x1 > x0).toBe(true);
    });
    const s = rainbow({ spectrum: 1 });
    expect(aimBeams(s, true)).toHaveLength(2 * PRISM_BEAMS_SPECTRUM);
    expect(PRISM_BEAMS_SPECTRUM).toBe(5);
    // as much damage in all as the old 7 (9) beams from the middle at 40 %
    expect(2 * PRISM_BEAMS * PRISM_SHARE).toBeCloseTo(7 * 0.4);
  });

  it('Spray Bow: each foot fans into 2 beams for a moment, from the feet too', () => {
    const w = rainbow({ drizzleVeil: 1 });
    w.fan = 0.2;
    const fan = aimBeams(w, false);
    expect(fan).toHaveLength(2 * SPRAY_BOW_BEAMS);
    const off = BEAM_TWIN_OFFSET * cloudScale(w.player.r);
    for (const b of fan) expect(Math.abs(Math.abs(b.pts[0][0] - w.player.x) - off)).toBeLessThan(1e-6);
    expect(2 * SPRAY_BOW_BEAMS * SPRAY_BOW_SHARE).toBeCloseTo(3 * 0.7);
  });

  it('the drizzle of Drizzle Veil falls below the feet, not the middle', () => {
    const w = rainbow({ drizzleVeil: 1 });
    const xs: number[] = [];
    for (let i = 0; i < 40; i++) {
      w.extraCd.drizzleVeil = 0;
      w.shots = [];
      step(w, 0.001, idle);
      for (const m of w.shots.filter((sh) => sh.kind === 'mist')) xs.push(m.x - w.player.x);
    }
    expect(xs.length).toBe(40);
    const off = BEAM_TWIN_OFFSET * cloudScale(w.player.r);
    // each droplet within 12 units of a foot, and both feet get some
    for (const x of xs) expect(Math.abs(Math.abs(x) - off)).toBeLessThanOrEqual(12.1);
    expect(xs.some((x) => x < 0) && xs.some((x) => x > 0)).toBe(true);
  });

  it('the special (Prisma) shows the fan while it runs and the two beams afterwards', () => {
    const w = rainbow();
    w.special.charge = 1;
    w.special.active = 4;
    step(w, 0.05, idle);
    expect(w.rbeams).toHaveLength(2 * PRISM_BEAMS);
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
    step(one, 0.05, idle);
    expect(a.hp).toBeLessThan(100000);
    expect(b.hp).toBeLessThan(100000);
    expect(c.hp).toBe(100000);
    expect(one.rbeams[0]).toHaveLength(3); // cloud, first target, second target
    expect(aimBeams(one, false)[0].hits.map((h) => h.share)).toEqual([1, REFRACT_SHARE]);

    const two = rainbow({ refraction: 2 });
    target(two, 0, 300);
    target(two, 60, 330);
    const third = target(two, 100, 380);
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
    // both feet above the cab: the cab stops both beams, nothing behind it is hit
    w.player.x = w.boss!.x;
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
