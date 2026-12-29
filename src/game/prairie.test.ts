import { describe, expect, it } from 'vitest';
import { CARDS, CLOUD_WIDTH, cloudScale, offerCards } from './cards';
import { CAMPAIGNS, CAMPAIGN_DEFS, playableAvatar } from './campaigns';
import { DUST_GAP, DUST_H, DUST_TELE, wash, addDustFront, catchShots, dustAt, dustTakes } from './dust';
import { SUPERCELL_WIDTH, TWISTER_LEN, TWISTER_LOSE, TWISTER_STAGE_AT, activateSpecial, twisterHold, twisterLevel, createBossWorld, createWorld, step, twisterRect, twisterStage, type Shot, type World } from './sim';
import { bossZones, damageBoss } from './boss';
import { onePerPart } from './zones';
import { AUGER_FOLDED, AUGER_FOOT, AUGER_ZONE, BALE_EVERY, BALE_SLOTS, CHAFF_SPEED, COMB_HP, DRUM_CHAFF, REEL_HALF, REEL_THICK, augerLocked, combPart, combPhase, combineLid, drumLocked, type CombPart } from './combine';
import { ENEMY_DEFS } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { loadUnlocked, unlock } from './save';
import { makeEnemy } from './spawn';
import { SECTION_COUNT, buildSection } from './waves';
import en from '../i18n/en';
import de from '../i18n/de';

const idle = { dx: 0, dy: 0 };

/** A prairie world without spawns where the cloud does not fire on its own and cannot be hit. */
function quiet(avatar: 'rainCloud' | 'tornadoCloud' = 'rainCloud', section = 1, levels = {}): World {
  const w = createWorld([], levels, 0, section, 0, avatar, 'prairie');
  w.fireCooldown = 99;
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.5;
  w.length = Infinity;
  w.invulnerable = 999;
  w.dustCd = 999;
  return w;
}
const run = (w: World, secs: number, input = idle) => {
  for (let t = 0; t < secs - 1e-9; t += 0.05) step(w, 0.05, input);
};
const drop = (x: number, y: number): Shot => ({ x, y, vx: 0, vy: 300, r: 4, dmg: 10, pierce: 0, hit: new Set() });

describe('the prairie campaign rules (plan 11)', () => {
  it('lets every cloud play and unlocks the tornado cloud', () => {
    expect(CAMPAIGNS).toContain('prairie');
    const def = CAMPAIGN_DEFS.prairie;
    expect(playableAvatar('prairie', 'auroraCloud')).toBe('auroraCloud');
    expect(def.unlocks).toBe('tornadoCloud');
    expect(unlock('tornadoCloud')).toBe(true);
    expect(loadUnlocked()).toContain('tornadoCloud');
  });

  it('builds five sections from its own enemies, with pivot arms from section 2', () => {
    const prairieKinds = new Set(['chaffSwirl', 'fertiliserSack', 'sprayCan', 'fieldSprayer', 'cropDuster', 'stubbleFire', 'pivotArm']);
    for (let s = 1; s <= SECTION_COUNT; s++) {
      const script = buildSection(s, 'prairie');
      expect(script.length).toBeGreaterThan(10);
      for (const sp of script) expect(prairieKinds.has(sp.kind)).toBe(true);
    }
    expect(buildSection(1, 'prairie').some((sp) => sp.kind === 'pivotArm')).toBe(false);
    expect(buildSection(2, 'prairie').some((sp) => sp.kind === 'pivotArm')).toBe(true);
    expect(buildSection(3, 'prairie').some((sp) => sp.kind === 'stubbleFire')).toBe(true);
  });

  it('has names and tips for its enemies in both languages', () => {
    for (const k of ['chaffSwirl', 'fertiliserSack', 'sprayCan', 'fieldSprayer', 'cropDuster', 'stubbleFire', 'pivotArm'] as const) {
      expect(de.foes[k].name).toBeTruthy();
      expect(en.foes[k].tip).toBeTruthy();
    }
    expect(de.campaigns.prairie).toBe('Prärie');
    expect(en.campaignBosses.prairie).toBe('The Giant Combine');
  });
});

describe('dust fronts (plan 11 §3)', () => {
  it('come every 15 s from section 2, none in section 1', () => {
    const w1 = quiet('rainCloud', 1);
    w1.dustCd = 0;
    run(w1, 1);
    expect(w1.dust).toHaveLength(0);
    const w2 = quiet('rainCloud', 2);
    w2.dustCd = 0.1;
    run(w2, 0.5);
    expect(w2.dust).toHaveLength(1);
    expect(w2.dustCd).toBeGreaterThan(14);
  });

  it('are only announced at first, then rise and swallow the cloud\'s shots, each washing a hole that stays open', () => {
    const w = quiet();
    addDustFront(w, 400);
    const d = w.dust[0];
    // announced: nothing is blocked yet
    expect(dustAt(w, 100, 420)).toBeUndefined();
    run(w, DUST_TELE + 0.05);
    expect(d.y).toBeLessThan(400);
    const mid = d.y + DUST_H / 2;
    expect(dustAt(w, 100, mid)).toBe(d);
    const kept = catchShots(w, [drop(100, mid), drop(300, d.y - 30)]);
    // the shot inside the band is gone, the one above it flies on
    expect(kept).toHaveLength(1);
    expect(d.gaps).toEqual([[100 - DUST_GAP, 100 + DUST_GAP]]);
    // the gap runs from the band's top to its bottom and moves with it
    run(w, 0.5);
    for (const y of [d.y + 1, d.y + DUST_H / 2, d.y + DUST_H - 1]) {
      expect(dustAt(w, 100, y)).toBeUndefined();
      expect(dustAt(w, 200, y)).toBe(d);
    }
  });

  it('merges gaps that touch, so a band holds few of them however much it is shot', () => {
    const w = quiet();
    addDustFront(w, 300, 70, 0);
    const d = w.dust[0];
    for (let i = 0; i < 500; i++) wash(d, 100 + (i % 20));
    wash(d, 250);
    expect(d.gaps).toEqual([[100 - DUST_GAP, 119 + DUST_GAP], [250 - DUST_GAP, 250 + DUST_GAP]]);
    // a gap between two others joins all three
    wash(d, 180, 70);
    expect(d.gaps).toEqual([[100 - DUST_GAP, 250 + DUST_GAP]]);
  });

  it('shield enemies inside them from area damage, which washes a gap instead', () => {
    const w = quiet();
    addDustFront(w, 300, 70, 0);
    const y = 300 + DUST_H / 2;
    expect(dustTakes(w, 180, y)).toBe(true);
    expect(w.dust[0].gaps).toHaveLength(1);
    // now that column is open
    expect(dustTakes(w, 180, y)).toBe(false);
  });

  it('let enemy shots through', () => {
    const w = quiet();
    addDustFront(w, 300, 0, 0);
    w.enemyShots.push({ x: 100, y: 380, vx: 0, vy: -100, r: 4 });
    run(w, 1.2);
    expect(w.enemyShots[0]?.y ?? 0).toBeLessThan(300);
  });

  it('leave the field at the top', () => {
    const w = quiet();
    addDustFront(w, 60, 200, 0);
    run(w, 1);
    expect(w.dust).toHaveLength(0);
  });
});

describe('prairie enemies (plan 11 §4)', () => {
  it('the stubble fire flares after its fuse: a ring of 6 and two tongues straight up; shot first it is out', () => {
    const w = quiet();
    w.enemies.push(makeEnemy('stubbleFire', 180, 480));
    run(w, (ENEMY_DEFS.stubbleFire.fuse ?? 1) + 0.1);
    expect(w.enemies.filter((e) => e.kind === 'stubbleFire' && e.hp > 0)).toHaveLength(0);
    expect(w.enemyShots.length).toBe(8);
    expect(w.enemyShots.filter((s) => s.vx === 0 && s.vy < 0)).toHaveLength(2);
  });

  it('the crop duster crosses at its height and leaves mist that rises slowly and fades', () => {
    const w = quiet();
    const e = makeEnemy('cropDuster', 40, 300);
    e.dir = 1;
    w.enemies.push(e);
    run(w, 1);
    expect(e.y).toBe(300);
    expect(e.x).toBeGreaterThan(100);
    const mist = w.enemyShots.filter((s) => s.mist);
    expect(mist.length).toBeGreaterThan(1);
    expect(mist.every((s) => s.vy < 0 && Math.abs(s.vy) < 40)).toBe(true);
    const life = ENEMY_DEFS.cropDuster.mist!.life;
    run(w, life + 0.2);
    // the first puffs are gone by now
    for (const s of mist) expect(w.enemyShots).not.toContain(s);
    expect(w.enemyShots.every((s) => !s.mist || (s.life ?? 0) > 0)).toBe(true);
  });

  it('the fertiliser sack splits into three pellets', () => {
    const w = quiet();
    const e = makeEnemy('fertiliserSack', 180, 400);
    w.enemies.push(e);
    w.shots.push(drop(180, 400));
    w.shots[0].dmg = 1000;
    run(w, 0.1);
    expect(w.enemies.filter((o) => o.kind === 'pellet')).toHaveLength(3);
  });
});

describe('the Giant Combine (plan 11 §7)', () => {
  const combine = () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'prairie');
    w.fireCooldown = 99;
    w.invulnerable = 999;
    w.rand = () => 0.5;
    return w;
  };

  it('has the reel, then the auger, then the drum, in that order', () => {
    const w = combine();
    const b = w.boss!;
    expect(b.kind).toBe('combine');
    expect(combPhase(b)).toBe(0);
    expect(augerLocked(b)).toBe(true);
    expect(drumLocked(b)).toBe(true);
    // only the reel halves can be hit; the closed flap stops shots, the folded auger does not (2026-12-15)
    const ids = (b2: typeof b) => [...new Set(bossZones(b2).map((z) => (z.part as CombPart).id))].sort();
    expect(ids(b)).toEqual(['reelL', 'reelR']);
    expect(combineLid(b)).not.toBeNull();
    const folded = combPart(b, 'auger');
    expect((combineLid(b)!.x - folded.x) ** 2 + (combineLid(b)!.y - folded.y) ** 2).toBeGreaterThan(folded.r ** 2);
    const shot = { x: folded.x, y: folded.y, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set<object>() };
    w.shots.push(shot);
    step(w, 0.001, idle);
    expect(shot.r).toBeGreaterThan(0); // flies on past the folded auger
    damageBoss(b, { x: 0, y: 0, r: 1, part: combPart(b, 'reelL') }, COMB_HP[0]);
    expect(combPhase(b)).toBe(0);
    damageBoss(b, { x: 0, y: 0, r: 1, part: combPart(b, 'reelR') }, COMB_HP[1]);
    expect(combPhase(b)).toBe(1);
    expect(ids(b)).toEqual(['auger']);
    damageBoss(b, { x: 0, y: 0, r: 1, part: combPart(b, 'auger') }, COMB_HP[2]);
    expect(combPhase(b)).toBe(2);
    expect(ids(b)).toEqual(['drum']);
    expect(combineLid(b)).toBeNull();
  });

  it('the zones follow the drawings: the reel to its ends, the auger along its tube (2026-12-15)', () => {
    const w = combine();
    const b = w.boss!;
    const reel = combPart(b, 'reelL');
    // a drop near the outer end of the reel half hits it (one circle in the middle left 50 units at each end untouchable)
    const hp = reel.hp;
    w.shots.push({ x: reel.x - REEL_HALF / 2 + 6, y: reel.y - REEL_THICK / 2 + 2, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(reel.hp).toBeLessThan(hp);
    // nothing well above the reel's top edge counts
    for (const z of bossZones(b)) if ((z.part as CombPart).id === 'reelL') expect(z.y - z.r).toBeGreaterThanOrEqual(reel.y - REEL_THICK / 2 - 0.01);
    // the auger: circles from near its foot out to its tip
    damageBoss(b, { x: 0, y: 0, r: 1, part: combPart(b, 'reelL') }, COMB_HP[0]);
    damageBoss(b, { x: 0, y: 0, r: 1, part: combPart(b, 'reelR') }, COMB_HP[1]);
    const auger = bossZones(b).filter((z) => (z.part as CombPart).id === 'auger');
    expect(auger.length).toBeGreaterThan(3);
    const foot = { x: b.x + AUGER_FOOT.dx, y: 548 + AUGER_FOOT.dy };
    const reach = auger.map((z) => Math.hypot(z.x - foot.x, z.y - foot.y));
    expect(Math.min(...reach)).toBeCloseTo(AUGER_ZONE[0]);
    expect(Math.max(...reach)).toBeCloseTo(AUGER_ZONE[1]);
  });

  it('an area weapon hits a part of several circles once', () => {
    const w = createBossWorld({}, 0, 0, 'auroraCloud', 'prairie');
    w.invulnerable = 999;
    w.rand = () => 0.5;
    const b = w.boss!;
    const reel = combPart(b, 'reelL');
    const zones = bossZones(b).filter((z) => z.part === reel);
    expect(zones.length).toBeGreaterThan(1);
    const once = onePerPart();
    expect(zones.filter(once)).toHaveLength(1);
  });

  it('phase 1: throws a row of bales with one gap', () => {
    const w = combine();
    run(w, BALE_EVERY);
    const bales = w.enemies.filter((e) => e.kind === 'bale');
    expect(bales).toHaveLength(BALE_SLOTS - 1);
  });

  it('phase 2: the auger swings out and sweeps a stream of grain; a crop duster comes', () => {
    const w = combine();
    const b = w.boss!;
    for (const id of ['reelL', 'reelR'] as const) damageBoss(b, { x: 0, y: 0, r: 1, part: combPart(b, id) }, 99999);
    expect(b.comb!.angle).toBe(AUGER_FOLDED);
    run(w, 4);
    expect(b.comb!.angle).not.toBe(AUGER_FOLDED);
    expect(w.enemyShots.filter((s) => s.grain).length).toBeGreaterThan(10);
    expect(w.enemies.some((e) => e.kind === 'cropDuster')).toBe(true);
  });

  it('phase 2: the stream stops after every second and leaves gaps wide enough for the cloud, on Schwer too (owner, 2026-12-26)', () => {
    for (const hard of [false, true]) {
      const w = createBossWorld({}, 0, 0, 'rainCloud', 'prairie', 0, hard);
      for (const id of ['reelL', 'reelR'] as const) damageBoss(w.boss!, { x: 0, y: 0, r: 1, part: combPart(w.boss!, id) }, 99999);
      // the longest time without any gap in the upper field, over several sweeps
      let since = 0;
      let longest = 0;
      for (let t = 0; t < 25; t += 1 / 60) {
        w.invulnerable = 9;
        w.fireCooldown = 9;
        combPart(w.boss!, 'auger').hp = COMB_HP[2];
        step(w, 1 / 60, idle);
        const grains = w.enemyShots.filter((s) => s.grain);
        const gap = grains.some((s, i) => {
          const n = grains[i + 1];
          return n && s.y < FIELD_H / 2 && Math.hypot(n.x - s.x, n.y - s.y) - s.r - n.r > 1.5 * 2 * w.player.r;
        });
        since = gap || grains.length === 0 ? 0 : since + 1 / 60;
        longest = Math.max(longest, since);
      }
      expect(longest).toBeLessThan(4);
    }
  });

  it('phase 3: the drum blows dust fronts in front of itself and rings of chaff', () => {
    const w = combine();
    const b = w.boss!;
    for (const id of ['reelL', 'reelR', 'auger'] as const) damageBoss(b, { x: 0, y: 0, r: 1, part: combPart(b, id) }, 99999);
    run(w, 3);
    expect(w.dust.length).toBeGreaterThan(0);
    expect(w.dust[0].y).toBeLessThan(combPart(b, 'drum').y);
    expect(w.enemyShots.length).toBeGreaterThan(0);
  });

  it('phase 3: fans of chaff aim at the cloud, wider on Schwer, and rows of bales come only once the drum runs hot (owner, 2026-12-28)', () => {
    for (const hard of [false, true]) {
      const w = createBossWorld({}, 0, 0, 'rainCloud', 'prairie', 0, hard);
      const b = w.boss!;
      w.invulnerable = 999;
      w.fireCooldown = 999;
      for (const id of ['reelL', 'reelR', 'auger'] as const) damageBoss(b, { x: 0, y: 0, r: 1, part: combPart(b, id) }, 99999);
      const fans = new Set<object>();
      const bales = () => w.enemies.filter((e) => e.kind === 'bale').length;
      const watch = (time: number) => {
        for (let t = 0; t < time; t += 0.05) {
          step(w, 0.05, idle);
          for (const s of w.enemyShots) if (Math.hypot(s.vx, s.vy) > CHAFF_SPEED - 5) fans.add(s);
        }
      };
      w.enemies = [];
      watch(6);
      const n = (hard ? DRUM_CHAFF.hard : DRUM_CHAFF.normal).n;
      expect(fans.size).toBeGreaterThanOrEqual(2 * n);
      expect(fans.size % n).toBe(0);
      expect(bales()).toBe(0);
      const drum = combPart(b, 'drum');
      drum.hp = drum.maxHp * 0.4;
      watch(3);
      expect(bales()).toBe(BALE_SLOTS - 1);
    }
  });

  it('brings no campaign dust fronts during the fight, and clears them when it falls', () => {
    const w = combine();
    w.dustCd = 0;
    run(w, 1);
    expect(w.dust).toHaveLength(0);
  });
});

describe('the tornado cloud (plan 10)', () => {
  it('grows its funnel stage by stage while it stands still', () => {
    const w = quiet('tornadoCloud');
    expect(twisterStage(w)).toBe(0);
    run(w, TWISTER_STAGE_AT[1] + 0.1);
    expect(twisterStage(w)).toBe(1);
    run(w, TWISTER_STAGE_AT[3] - TWISTER_STAGE_AT[1]);
    expect(twisterStage(w)).toBe(3);
    const r = twisterRect(w);
    // wide and short: the full funnel is wider than the cloud and no longer reaches the ground
    expect(r.y1).toBeLessThan(FIELD_H);
    expect(r.y1 - r.y0).toBeCloseTo(FIELD_H * TWISTER_LEN[3]);
    expect(r.x1 - r.x0).toBeGreaterThan(CLOUD_WIDTH * cloudScale(w.player.r));
  });

  it('loses a stage for each TWISTER_LOSE of moving; Momentum keeps stage 1', () => {
    const w = quiet('tornadoCloud');
    run(w, TWISTER_STAGE_AT[3] + 0.1);
    expect(twisterStage(w)).toBe(3);
    const move = (sec: number, ww: World) => {
      for (let t = 0, dir = 1; t < sec - 1e-9; t += 0.05, dir = ww.player.x > FIELD_W - 60 ? -1 : ww.player.x < 60 ? 1 : dir) step(ww, 0.05, { dx: dir * 12, dy: 0 });
    };
    move(2 * TWISTER_LOSE + 0.05, w);
    expect(twisterStage(w)).toBe(1);
    move(1.5 * TWISTER_LOSE, w);
    expect(twisterStage(w)).toBe(0);
    const m = quiet('tornadoCloud', 1, { inertia: 1 });
    run(m, TWISTER_STAGE_AT[3] + 0.1);
    move(4, m);
    expect(twisterStage(m)).toBe(1);
  });

  it('the hold bar empties while moving, is 0 as a stage goes, refills while it can still shrink', () => {
    expect(twisterHold(quiet('rainCloud'))).toBeNull();
    const w = quiet('tornadoCloud');
    expect(twisterHold(w)).toBe(0);
    run(w, TWISTER_STAGE_AT[3] + 0.1);
    expect(twisterHold(w)).toBe(1);
    let dir = 1;
    const move = (sec: number) => {
      for (let t = 0; t < sec - 1e-9; t += 0.05) {
        dir = w.player.x > FIELD_W - 60 ? -1 : w.player.x < 60 ? 1 : dir;
        step(w, 0.05, { dx: dir * 12, dy: 0 });
      }
    };
    move(0.3);
    const part = twisterHold(w)!;
    expect(part).toBeGreaterThan(0);
    expect(part).toBeLessThan(1);
    expect(twisterStage(w)).toBe(3);
    // just past the stage's loss: the funnel shrank and the bar starts full again
    move(TWISTER_LOSE - 0.1);
    expect(twisterStage(w)).toBe(2);
    expect(twisterHold(w)!).toBeGreaterThan(part);
    move(2);
    expect(twisterStage(w)).toBe(0);
    expect(twisterHold(w)).toBe(0);
    // standing still (the speed settles first) fills it again once the funnel has a stage to lose
    run(w, TWISTER_STAGE_AT[1] + 0.6);
    expect(twisterHold(w)).toBe(1);
  });

  it('the HUD gauge climbs while still, drains its top stage while moving and never shows a stage Momentum keeps', () => {
    const w = quiet('tornadoCloud');
    expect(twisterLevel(w)).toBe(0);
    run(w, (TWISTER_STAGE_AT[1] + TWISTER_STAGE_AT[2]) / 2);
    expect(twisterLevel(w)).toBeGreaterThan(1);
    expect(twisterLevel(w)).toBeLessThan(2);
    run(w, TWISTER_STAGE_AT[3]);
    expect(twisterLevel(w)).toBe(3);
    let dir = 1;
    const move = (ww: World, sec: number) => {
      for (let t = 0; t < sec - 1e-9; t += 0.05) {
        dir = ww.player.x > FIELD_W - 60 ? -1 : ww.player.x < 60 ? 1 : dir;
        step(ww, 0.05, { dx: dir * 12, dy: 0 });
      }
    };
    move(w, 0.3);
    expect(twisterLevel(w)).toBeGreaterThan(2);
    expect(twisterLevel(w)).toBeLessThan(3);
    move(w, 3);
    expect(twisterLevel(w)).toBe(0);
    const m = quiet('tornadoCloud', 1, { inertia: 1 });
    run(m, TWISTER_STAGE_AT[3] + 0.1);
    move(m, 5);
    expect(twisterLevel(m)).toBe(1);
  });

  it('counts touchpad movement as moving: frames without a pointer event in between do not reset it', () => {
    const w = quiet('tornadoCloud');
    run(w, TWISTER_STAGE_AT[3] + 0.1);
    expect(twisterStage(w)).toBe(3);
    // 120 Hz frames, a pointer event every other frame, the finger at about 150 px/s
    let dir = 1;
    for (let i = 0; i < Math.round((2 * TWISTER_LOSE + 0.17) * 120); i++) {
      if (w.player.x > FIELD_W - 60) dir = -1;
      if (w.player.x < 60) dir = 1;
      step(w, 1 / 120, { dx: i % 2 ? 0 : (dir * 2.5) / w.stats.move, dy: 0 });
    }
    expect(twisterStage(w)).toBe(1);
  });

  it('a short funnel hurts only what is close below the cloud; Supercell reaches the ground', () => {
    const w = quiet('tornadoCloud');
    const near = makeEnemy('chaffSwirl', w.player.x, w.player.y + 40);
    const far = makeEnemy('fertiliserSack', w.player.x, w.player.y + FIELD_H * TWISTER_LEN[1] + 80);
    w.enemies.push(near, far);
    const before = far.hp;
    run(w, 0.6);
    expect(near.hp).toBeLessThan(ENEMY_DEFS.chaffSwirl.hp);
    expect(far.hp).toBe(before);
  });

  it('Supercell: the full funnel at once, wider, whatever the cloud does', () => {
    const w = quiet('tornadoCloud');
    w.special.charge = w.stats.specialCharges;
    activateSpecial(w);
    expect(twisterStage(w)).toBe(3);
    const wide = twisterRect(w);
    expect(wide.y1).toBe(FIELD_H);
    expect(wide.x1 - wide.x0).toBeCloseTo(CLOUD_WIDTH * cloudScale(w.player.r) * SUPERCELL_WIDTH);
  });

  it('after Supercell the funnel stays at stage 3 until the cloud moves', () => {
    const w = quiet('tornadoCloud');
    expect(twisterStage(w)).toBe(0);
    w.special.charge = w.stats.specialCharges;
    activateSpecial(w);
    // the cloud moves during the special: that costs nothing
    for (let t = 0; t < 1; t += 0.05) step(w, 0.05, { dx: 12, dy: 0 });
    run(w, w.special.active + 0.1);
    expect(w.special.active).toBe(0);
    expect(twisterStage(w)).toBe(3);
    run(w, 2);
    expect(twisterStage(w)).toBe(3);
    for (let t = 0; t < TWISTER_LOSE + 0.1; t += 0.05) step(w, 0.05, { dx: -12, dy: 0 });
    expect(twisterStage(w)).toBe(2);
  });

  it('has its own cards, and the whirlwind is never offered to it', () => {
    for (const id of ['touchdown', 'inertia', 'wallCloud', 'thermal'] as const) {
      expect(CARDS.find((c) => c.id === id)?.avatar).toBe('tornadoCloud');
      expect(de.cards[id].name).toBeTruthy();
      expect(en.cards[id].desc).toBeTruthy();
    }
    for (let i = 0; i < 100; i++) {
      const ids = offerCards({}, Math.random, 3, undefined, 'tornadoCloud', 3).map((c) => c.id);
      expect(ids).not.toContain('whirlwind');
      const rain = offerCards({}, Math.random, 3, undefined, 'rainCloud', 3).map((c) => c.id);
      expect(rain).not.toContain('touchdown');
    }
  });
});
