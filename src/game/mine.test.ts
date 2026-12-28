import { describe, expect, it } from 'vitest';
import { CARDS, type Levels } from './cards';
import { CAMPAIGNS, CAMPAIGN_DEFS, playableAvatar } from './campaigns';
import { FAN_INTERVAL_FACTOR, FAN_RANGE, FAN_SPEED, GALE_DAMAGE, SLIPSTREAM, WIND_EVERY, WIND_LEN, WIND_RAMP, WIND_SPEED, WIND_TELE, windStrength, activateSpecial, beltLanes, beltLampGreen, beltOnStep, BELT_BOX, BELT_BOX_FOOT, BELT_LAMP_LEAD, BELT_LOWER, createBossWorld, createWorld, step, windNow, type World } from './sim';
import { BOSS_HP, PHASE_AT, bossLid, bossZones, damageBoss } from './boss';
import { BOOM_FROM, BOOM_R, BOOM_TO, CAB_SECOND, EXCAVATOR_HP, ZONE_HP, armsDown, cabLocked, excPart, excavatorScreen } from './excavator';
import { ENEMY_DEFS } from './enemies';
import { FIELD_H, FIELD_W, pitStep } from './field';
import { loadUnlocked, unlock } from './save';
import { makeEnemy } from './spawn';
import { SECTION_COUNT, SECTION_LENGTHS, SPAWN_STOP, buildSection } from './waves';
import en from '../i18n/en';
import de from '../i18n/de';

const idle = { dx: 0, dy: 0 };

/** A mine world without spawns where the cloud does not fire on its own and cannot be hit. */
function quiet(levels: Levels = {}, avatar: 'rainCloud' | 'gustCloud' = 'rainCloud', section = 1): World {
  const w = createWorld([], levels, 0, section, 0, avatar, 'mine');
  w.fireCooldown = 99;
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.99;
  w.length = Infinity;
  w.invulnerable = 999;
  w.gustCd = 9999;
  return w;
}
const run = (w: World, secs: number) => {
  for (let t = 0; t < secs - 1e-9; t += 0.05) step(w, 0.05, idle);
};
const drop = (x: number, y: number, dmg = 10, pierce = 0) => ({ x, y, vx: 0, vy: 0, r: 5, dmg, pierce, hit: new Set<object>() });

describe('the mine campaign rules (plan 07 §4)', () => {
  it('lets every avatar play without removing a card, and unlocks the gust cloud', () => {
    expect(CAMPAIGNS).toContain('mine');
    const def = CAMPAIGN_DEFS.mine;
    for (const a of ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud'] as const) expect(playableAvatar('mine', a)).toBe(a);
    expect(def.unlocks).toBe('gustCloud');
    expect(unlock('gustCloud')).toBe(true);
    expect(loadUnlocked()).toContain('gustCloud');
  });
});

describe('gusts out of the pit (plan 07 §3)', () => {
  it('none in section 1; later one is announced for 1 s, swells, blows, dies down and moves enemy shots, not the cloud', () => {
    expect(WIND_EVERY[0]).toBe(0);
    const w1 = createWorld([], {}, 0, 1, 0, 'rainCloud', 'mine');
    w1.invulnerable = 999;
    w1.fireCooldown = 99;
    w1.length = Infinity;
    run(w1, 30);
    expect(w1.gust).toBeNull();

    const w = createWorld([], {}, 0, 2, 0, 'rainCloud', 'mine');
    w.invulnerable = 999;
    w.fireCooldown = 99;
    w.length = Infinity;
    w.rand = () => 0.99;
    w.gustCd = 0.01;
    w.enemyShots.push({ x: 100, y: 300, vx: 0, vy: 0, r: 5 });
    const px = w.player.x;
    step(w, 0.05, idle);
    expect(w.gust).not.toBeNull();
    expect(windNow(w)).toBe(0); // only announced
    run(w, WIND_TELE - 0.1);
    expect(w.enemyShots[0].x).toBe(100);
    run(w, 0.3);
    // it swells: still weak just after it starts, full strength in the middle, and it dies down at the end
    const early = windNow(w);
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(WIND_SPEED * 0.5);
    expect(w.enemyShots[0].x).toBeGreaterThan(100);
    expect(w.player.x).toBe(px);
    run(w, WIND_RAMP);
    expect(windNow(w)).toBe(WIND_SPEED);
    run(w, WIND_LEN - 2 * WIND_RAMP + 0.2);
    const late = windNow(w);
    expect(late).toBeGreaterThan(0);
    expect(late).toBeLessThan(WIND_SPEED);
    run(w, 1);
    expect(w.gust).toBeNull();
    // over the whole gust a shot drifts about as far as with the old 2.5 s at full strength
    let full = 0;
    for (let t = 0; t < WIND_LEN; t += 0.001) full += windStrength(WIND_LEN - t) * 0.001;
    expect(full).toBeGreaterThan(2.4);
    expect(full).toBeLessThan(2.8);
    expect(w.gustCd).toBeGreaterThan(11);
  });

  it('keeps wind-blown and flung enemies inside the field: lumps bounce off the sides, plumes stay at the edge', () => {
    const w = quiet();
    const lump = makeEnemy('coalLump', FIELD_W - 30, 500);
    lump.bvx = 200;
    const plume = makeEnemy('dustPlume', 40, 500);
    w.enemies.push(lump, plume);
    w.gust = { dir: -1, tele: 0, left: 99 };
    for (let t = 0; t < 1.5; t += 0.05) {
      step(w, 0.05, idle);
      for (const e of w.enemies) {
        expect(e.x).toBeGreaterThanOrEqual(e.r);
        expect(e.x).toBeLessThanOrEqual(FIELD_W - e.r);
      }
    }
    expect(lump.bvx).toBeLessThan(0);
    expect(w.enemies).toContain(plume);
  });

  it('light enemies drift with the wind, heavy ones do not', () => {
    const w = quiet({}, 'rainCloud', 2);
    w.gust = { dir: -1, tele: 0, left: 2 };
    const plume = makeEnemy('dustPlume', 180, 400);
    const briq = makeEnemy('briquette', 180, 400);
    const swayless = (e: ReturnType<typeof makeEnemy>) => e.baseX;
    w.enemies.push(plume, briq);
    run(w, 1);
    expect(swayless(plume)).toBeLessThan(180 - WIND_SPEED * 0.8);
    expect(swayless(briq)).toBe(180);
  });

  it('are more frequent later and in the boss fight', () => {
    expect(WIND_EVERY[3]).toBeLessThan(WIND_EVERY[1]);
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'mine');
    w.invulnerable = 999;
    w.fireCooldown = 99;
    w.rand = () => 0.99;
    w.gustCd = 0.01;
    run(w, 1.1);
    expect(w.gust).not.toBeNull();
  });
});

describe('coal, dust and machines (plan 07 §5)', () => {
  it('coal lumps are flung up, slow down and fall back out of the pit (no kill)', () => {
    const w = quiet();
    const lump = makeEnemy('coalLump', 180, FIELD_H + 14);
    w.enemies.push(lump);
    let top = lump.y;
    let sawUp = false;
    let sawDown = false;
    for (let i = 0; i < 400 && w.enemies.length > 0; i++) {
      step(w, 0.05, idle);
      top = Math.min(top, lump.y);
      if ((lump.bvy ?? 0) < 0) sawUp = true;
      if ((lump.bvy ?? 0) > 0) sawDown = true;
    }
    expect(sawUp && sawDown).toBe(true);
    expect(top).toBeLessThan(FIELD_H - 150);
    expect(w.enemies).toHaveLength(0);
    expect(w.kills).toBe(0);
    expect(ENEMY_DEFS.coalLump.light).toBe(true);
  });

  it('a volley fans out, and lumps can be shot', () => {
    const s = buildSection(1, 'mine').filter((x) => x.kind === 'coalLump');
    expect(s.length).toBeGreaterThanOrEqual(8);
    const vxs = new Set(s.map((x) => x.vx));
    expect(vxs.size).toBeGreaterThan(3);
    const w = quiet();
    const lump = makeEnemy('coalLump', 180, 300);
    w.enemies.push(lump);
    w.shots.push(drop(lump.x, lump.y));
    step(w, 0.001, idle);
    expect(w.kills).toBe(1);
  });

  it('briquette shoots a fan of 3; the dump truck drives to and fro and tips lumps', () => {
    const w = quiet();
    const b = makeEnemy('briquette', 180, 300);
    b.fireCd = 0;
    w.enemies.push(b);
    step(w, 0.05, idle);
    expect(w.enemyShots).toHaveLength(3);
    const w2 = quiet();
    const t = makeEnemy('dumpTruck', 100, 500);
    w2.enemies.push(t);
    const x0 = t.baseX;
    run(w2, 1);
    expect(t.baseX).toBeGreaterThan(x0);
    expect(w2.enemies.filter((e) => e.kind === 'coalLump').length).toBeGreaterThanOrEqual(3);
    t.baseX = 350;
    run(w2, 0.5);
    expect(t.dir).toBe(-1);
  });

  it('blast charge: laid at a height, bursts after its fuse into a ring of 6 and 4 lumps; shot before, it is defused', () => {
    const w = createWorld([{ t: 0, kind: 'blastCharge', x: 180, y: 260 }], {}, 0, 3, 0, 'rainCloud', 'mine');
    w.invulnerable = 999;
    w.fireCooldown = 99;
    w.length = Infinity;
    w.gustCd = 9999;
    step(w, 0.05, idle);
    // it rises from the bottom edge to its height first (changed 2026-12-09); the fuse starts once it is there
    expect(w.enemies[0].y).toBeGreaterThan(FIELD_H);
    while (w.enemies[0].riseTo !== undefined) step(w, 0.05, idle);
    expect(w.enemies[0].y).toBe(260);
    run(w, 1);
    expect(w.enemyShots).toHaveLength(0);
    run(w, 1.2);
    expect(w.enemyShots).toHaveLength(6);
    expect(w.enemies.filter((e) => e.kind === 'coalLump')).toHaveLength(4);
    expect(w.kills).toBe(0);

    const d = quiet();
    const c = makeEnemy('blastCharge', 180, 260);
    d.enemies.push(c);
    c.hp = 1;
    run(d, 0.5);
    d.shots.push(drop(180, 260));
    step(d, 0.05, idle);
    run(d, 3);
    expect(d.kills).toBe(1);
    expect(d.enemyShots).toHaveLength(0);
  });

  it('a conveyor belt carries lumps along its diagonal and lets them fall at its end', () => {
    const w = createWorld([{ t: 0, kind: 'conveyor', x: 0, y: 200 }], {}, 0, 3, 0, 'rainCloud', 'mine');
    w.invulnerable = 999;
    w.fireCooldown = 99;
    w.length = Infinity;
    w.gustCd = 9999;
    step(w, 0.05, idle);
    expect(w.belts).toHaveLength(1);
    expect(ENEMY_DEFS.conveyor.hp).toBe(0);
    run(w, 1.2);
    const lump = w.enemies.find((e) => e.kind === 'beltLump')!;
    expect(lump).toBeDefined();
    expect(lump.y).toBeGreaterThan(200); // runs downwards along the diagonal
    expect(lump.baseX).toBeGreaterThan(24);
    run(w, 4);
    // past the end of the belt they fall
    expect(w.enemies.some((e) => e.kind === 'beltLump' && e.g === ENEMY_DEFS.beltLump.ballistic!.g)).toBe(true);
    run(w, 10);
    expect(w.belts).toHaveLength(0);
  });

  it('the lamp on a belt box is red while the gate is shut, green from 1 s before it opens until it shuts', () => {
    const w = createWorld([{ t: 3, kind: 'conveyor', x: 0, y: 200 }], {}, 0, 3, 0, 'rainCloud', 'mine');
    w.gustCd = 9999;
    const lane = beltLanes(w.script)[0];
    expect(BELT_LAMP_LEAD).toBe(1);
    run(w, 1.8);
    expect(beltLampGreen(w, lane)).toBe(false);
    run(w, 0.4);
    expect(w.belts).toHaveLength(0);
    expect(beltLampGreen(w, lane)).toBe(true);
    run(w, 1);
    expect(w.belts).toHaveLength(1);
    expect(beltLampGreen(w, lane)).toBe(true);
    run(w, ENEMY_DEFS.conveyor.belt!.time + 0.5);
    expect(w.belts).toHaveLength(0);
    expect(beltLampGreen(w, lane)).toBe(false);
  });

  it('belt lanes start at the rim, a little lower, and close belts on one side share a lane', () => {
    const lanes = beltLanes([
      { t: 0, kind: 'conveyor', x: 0, y: 200 },
      { t: 5, kind: 'conveyor', x: FIELD_W, y: 230 },
      { t: 9, kind: 'conveyor', x: 0, y: 210 },
    ]);
    expect(lanes).toHaveLength(2);
    expect(lanes[0]).toMatchObject({ x0: 0, y0: beltOnStep(200 + BELT_LOWER) });
    expect(lanes[1]).toMatchObject({ x0: FIELD_W, y0: beltOnStep(230 + BELT_LOWER) });
    // every box stands on a terrace step wide enough for it
    for (const l of lanes) {
      const i = [1, 2, 3].find((k) => pitStep(k).y === l.y0 + BELT_BOX_FOOT);
      expect(i).toBeDefined();
      expect(pitStep(i!).w).toBeGreaterThanOrEqual(BELT_BOX + 2);
    }
    // the third belt runs on the first lane
    const w = createWorld([{ t: 0, kind: 'conveyor', x: 0, y: 200 }, { t: 0.1, kind: 'conveyor', x: 0, y: 210 }], {}, 0, 3, 0, 'rainCloud', 'mine');
    w.gustCd = 9999;
    run(w, 0.3);
    expect(w.belts.map((b) => b.y0)).toEqual([beltOnStep(200 + BELT_LOWER), beltOnStep(200 + BELT_LOWER)]);
    // lumps come out of the box's gate
    const lump = w.enemies.find((e) => e.kind === 'beltLump')!;
    expect(lump.baseX).toBeGreaterThanOrEqual(BELT_BOX - 1);
  });

  it('smouldering seam: elite with a ring of 8, every second volley lumps', () => {
    const w = quiet();
    const s = makeEnemy('smoulderingSeam', 180, 300);
    s.fireCd = 0;
    w.enemies.push(s);
    step(w, 0.05, idle);
    expect(w.enemyShots).toHaveLength(8);
    expect(w.enemies.filter((e) => e.kind === 'coalLump')).toHaveLength(0);
    s.fireCd = 0;
    step(w, 0.05, idle);
    expect(w.enemies.filter((e) => e.kind === 'coalLump')).toHaveLength(1);
  });
});

describe('the sections (plan 07 §6)', () => {
  it('have the planned newcomers and the elites', () => {
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const s = buildSection(n, 'mine');
      expect(s.length).toBeGreaterThan(25);
      expect(Math.max(...s.map((x) => x.t))).toBeLessThan(SECTION_LENGTHS[n - 1] - SPAWN_STOP);
    }
    const kinds = (n: number) => new Set(buildSection(n, 'mine').map((x) => x.kind));
    expect(kinds(1).has('dumpTruck')).toBe(false);
    expect(kinds(1).has('briquette')).toBe(true);
    expect(kinds(2).has('dumpTruck')).toBe(true);
    expect(kinds(2).has('smoulderingSeam')).toBe(true);
    expect(kinds(3).has('blastCharge')).toBe(true);
    expect(kinds(3).has('conveyor')).toBe(true);
    expect(buildSection(4, 'mine').filter((x) => x.kind === 'smoulderingSeam')).toHaveLength(2);
    expect(kinds(5).has('conveyor')).toBe(true);
  });
});

describe('Bucket-Wheel Excavator (plan 07 §7)', () => {
  const boss = (avatar: 'rainCloud' | 'gustCloud' = 'rainCloud') => {
    const w = createBossWorld({}, 0, 0, avatar, 'mine');
    w.fireCooldown = 99;
    w.invulnerable = 999;
    w.rand = () => 0.99;
    w.gustCd = 9999;
    return w;
  };

  it('has three zones and a dust screen over the cab until both arms are down', () => {
    const w = boss();
    const b = w.boss!;
    expect(b.kind).toBe('excavator');
    expect(b.core.hp).toBe(EXCAVATOR_HP);
    expect(new Set(bossZones(b).map((z) => z.part)).size).toBe(2);
    expect(cabLocked(b)).toBe(true);
    expect(excavatorScreen(b)).not.toBeNull();
    expect(bossLid(b)).not.toBeNull();
    const cab = excPart(b, 'cab');
    w.shots.push({ x: cab.x, y: cab.y, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(cab.hp).toBe(ZONE_HP);
  });

  it('the boom is hit along its whole slanting bar, not only in its middle (2026-12-15)', () => {
    const w = boss();
    const b = w.boss!;
    const boom = excPart(b, 'boom');
    const zones = bossZones(b).filter((z) => z.part === boom);
    expect(zones.length).toBeGreaterThan(3);
    for (const end of [BOOM_FROM, BOOM_TO]) {
      const hp = boom.hp;
      w.shots.push({ x: boom.x + end.dx, y: boom.y + end.dy - BOOM_R, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set() });
      step(w, 0.001, idle);
      expect(boom.hp).toBeLessThan(hp);
    }
  });

  it('attacks in turn (wheel, boom, cab), then in pairs, and the cab with the wrecked wheel at the end; the arms fall in either order', () => {
    const w = boss();
    const b = w.boss!;
    run(w, 2.4);
    expect(b.exc!.tele).not.toBeNull(); // the first attack is announced
    run(w, 1);
    expect(w.enemies.filter((e) => e.kind === 'coalLump').length).toBeGreaterThanOrEqual(3); // the wheel's fountain
    run(w, 3.5);
    expect(w.enemies.filter((e) => e.kind === 'coalLump').length).toBeGreaterThan(5); // the boom's line
    w.enemyShots = [];
    run(w, 3.5);
    expect(w.enemyShots.length).toBeGreaterThan(0); // cab burst or curtain
    const wheel = excPart(b, 'wheel');
    damageBoss(b, { x: wheel.x, y: wheel.y, r: wheel.r, part: wheel }, ZONE_HP);
    run(w, 0.1);
    expect(b.phase).toBe(1);
    expect(armsDown(b)).toBe(1);
    expect(cabLocked(b)).toBe(true);
    const boom = excPart(b, 'boom');
    damageBoss(b, { x: boom.x, y: boom.y, r: boom.r, part: boom }, ZONE_HP);
    run(w, 0.1);
    expect(b.phase).toBe(2);
    expect(cabLocked(b)).toBe(false);
    expect(excavatorScreen(b)).toBeNull();
    const cab = excPart(b, 'cab');
    expect(bossZones(b).some((z) => z.part === cab)).toBe(true);
    // phase 3 (owner, 2026-12-28): two volleys at once, a fast and a slow one, and the wreck throws lumps every second time
    w.enemies = [];
    w.enemyShots = [];
    const speeds = new Set<number>();
    let lumps = 0;
    for (let t = 0; t < 6; t += 0.05) {
      step(w, 0.05, idle);
      for (const s of w.enemyShots) speeds.add(Math.round(Math.hypot(s.vx, s.vy)));
      lumps = Math.max(lumps, w.enemies.filter((e) => e.kind === 'coalLump').length);
    }
    expect(speeds.has(CAB_SECOND.speed)).toBe(true);
    expect(speeds.has(100)).toBe(true);
    expect(lumps).toBeGreaterThanOrEqual(3);
    damageBoss(b, { x: cab.x, y: cab.y, r: cab.r, part: cab }, ZONE_HP);
    run(w, 4);
    expect(w.status).toBe('won');
  });
});

describe('Böenwolke (plan 07 §8)', () => {
  const gust = (levels: Levels = {}) => {
    const w = createWorld([], levels, 0, 1, 0, 'gustCloud', 'mine');
    w.length = Infinity;
    w.invulnerable = 999;
    w.rand = () => 0.99;
    w.gustCd = 9999;
    return w;
  };

  it('fires a fan of 3 short gusts every 0.35 s that fade at half the field', () => {
    expect(FAN_INTERVAL_FACTOR * 0.15).toBeCloseTo(0.35, 2);
    const w = gust();
    step(w, 0.05, idle);
    const shots = w.shots.filter((s) => s.kind === 'gust');
    expect(shots).toHaveLength(3);
    expect(w.rings).toHaveLength(0);
    // the volley was due at the start of the step: the next one 0.35 s after that
    expect(w.fireCooldown + 0.05).toBeCloseTo(0.35, 2);
    expect((shots[0].life! + 0.05) * FAN_SPEED).toBeCloseTo(FAN_RANGE);
    run(w, 1);
    expect(w.shots.every((s) => s.y < w.player.y + FAN_RANGE + 60)).toBe(true);
  });

  it('pushes small enemies back (Verweht) but not big ones', () => {
    const w = gust();
    w.fireCooldown = 99;
    const small = makeEnemy('coalLump', 180, 300);
    const big = makeEnemy('dumpTruck', 100, 300);
    big.hp = 600;
    w.enemies.push(small, big);
    small.hp = 100;
    w.shots.push({ ...drop(180, 300), kind: 'gust' as const, life: 1 }, { ...drop(100, 300), kind: 'gust' as const, life: 1 });
    const y = small.y;
    step(w, 0.001, idle);
    expect(small.gust).toBeGreaterThan(0);
    expect(small.y).toBeGreaterThan(y + 10);
    expect(big.gust).toBeUndefined();
  });

  it('Downburst flies further: +25 % per level', () => {
    const range = (l: number) => {
      const w = gust({ downburst: l });
      step(w, 0.05, idle);
      return (w.shots.find((s) => s.kind === 'gust')!.life! + 0.05) * FAN_SPEED;
    };
    expect(range(1)).toBeCloseTo(FAN_RANGE * 1.25);
    expect(range(2)).toBeCloseTo(FAN_RANGE * 1.5);
  });

  it('Orkan: 7 gusts over the whole field, every non-boss enemy is pushed down', () => {
    const w = gust();
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(true);
    const e = makeEnemy('dustPlume', 180, 300);
    w.enemies.push(e);
    step(w, 0.05, idle);
    const shots = w.shots.filter((s) => s.kind === 'gust');
    expect(shots).toHaveLength(7);
    expect((shots[0].life! + 0.05) * FAN_SPEED).toBeCloseTo(FIELD_H);
    const y = e.y;
    run(w, 1);
    expect(e.y).toBeGreaterThan(y);
  });

  it('Orkan in the Factory Stack phase 2: the pipe drones are pushed down but stay hittable and fly back up', () => {
    const w = createBossWorld({}, 0, 1, 'gustCloud', 'city');
    w.fireCooldown = 99;
    w.invulnerable = 999;
    const b = w.boss!;
    b.core.hp = BOSS_HP * PHASE_AT[0];
    step(w, 0.01, idle);
    const drones = w.enemies.filter((e) => e.kind === 'pipeDrone');
    expect(drones).toHaveLength(2);
    // they rise to their hover height and stay there
    run(w, 3);
    for (const d of drones) expect(d.hoverLeft).toBe(Infinity);
    const start = drones.map((d) => d.y);
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(true);
    for (let t = 0; t < 30 && w.special.active > 0; t += 0.05) {
      step(w, 0.05, idle);
      // never pushed out of the field, where shots cannot reach them
      for (const d of drones) expect(d.y + d.r).toBeLessThan(FIELD_H);
    }
    expect(drones.some((d, i) => d.y > start[i] + 20)).toBe(true);
    run(w, 15);
    drones.forEach((d, i) => expect(d.y).toBeCloseTo(start[i], 0));
  });

  it('Slipstream slows enemy shots below the cloud; Gale Warning hurts both enemies of a crash', () => {
    const w = gust({ slipstream: 1 });
    w.fireCooldown = 99;
    w.enemyShots.push({ x: w.player.x, y: 300, vx: 0, vy: 100, r: 5 }, { x: w.player.x - 120, y: 300, vx: 0, vy: 100, r: 5 });
    step(w, 0.1, idle);
    expect(w.enemyShots[0].y - 300).toBeCloseTo(10 * SLIPSTREAM, 1);
    expect(w.enemyShots[1].y - 300).toBeCloseTo(10, 1);

    const g = gust({ galeWarning: 1 });
    g.fireCooldown = 99;
    const a = makeEnemy('coalLump', 180, 300);
    const o = makeEnemy('dumpTruck', 190, 300);
    a.hp = 100;
    o.hp = 600;
    a.gust = 1;
    a.gale = true;
    g.enemies.push(a, o);
    step(g, 0.001, idle);
    expect(a.hp).toBeLessThanOrEqual(100 - GALE_DAMAGE);
    expect(o.hp).toBeLessThanOrEqual(600 - GALE_DAMAGE);
  });

  it('cards: avatar-only', () => {
    for (const id of ['downburst', 'slipstream', 'galeWarning'] as const) {
      expect(CARDS.find((c) => c.id === id)!.avatar).toBe('gustCloud');
      expect(en.cards[id].name).toBeTruthy();
      expect(de.cards[id].desc).toBeTruthy();
    }
  });
});

describe('texts', () => {
  it('exist in both languages', () => {
    expect(de.campaigns.mine).toBe('Tagebau');
    expect(de.campaignBosses.mine).toBe('Der Schaufelradbagger');
    expect(en.campaignBosses.mine).toBe('The Bucket-Wheel Excavator');
    expect(en.gustCloudUnlocked).toBeTruthy();
    expect(de.specials.gustCloud).toBe('Orkan');
    expect(de.locked.gustCloud).toBeTruthy();
  });
});
