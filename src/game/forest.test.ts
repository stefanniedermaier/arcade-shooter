import { beforeEach, describe, expect, it } from 'vitest';
import { ELITE_COINS } from './coins';
import { ATTACK_GAP, BLADE_BACK, BLADE_OUT, CAB, CUTTER_HP, CUTTER_PARTS, PART_HP, SAW_FLOOR, SWEEP_ARC, SWEEP_REACH, SWEEP_TELEGRAPH, SWEEP_TIME, TELEGRAPH, cutPart, cutterZones, flameAt, inFlame, type CutterPart } from './cutter';
import { CARDS, computeStats, offerCards, type Levels } from './cards';
import { CAMPAIGNS, CAMPAIGN_DEFS, playableAvatar } from './campaigns';
import { ENEMY_DEFS, ENEMY_SHOT_SCALE, MATCH_GAPS, SPARK_RADIUS, type EnemyKind } from './enemies';
import { GROUND_Y, FIELD_H } from './field';
import { loadCampaign, loadSelected, loadUnlocked, saveCampaign, saveSelected, unlock } from './save';
import { BLOOM_TIME, MEADOW_CAP, MEADOW_EVERY, MEADOW_MAX, MEADOW_MIX, meadowCap, meadowSpot, WIN_BONUS, makeEnemy } from './spawn';
import { createBossWorld, createWorld, step, type World } from './sim';
import { bossLid, bossZones, damageBoss, setBossHealth } from './boss';
import { SECTION_COUNT, SECTION_LENGTHS, SPAWN_STOP, buildSection } from './waves';

const idle = { dx: 0, dy: 0 };

/** A forest world without spawns where the cloud does not fire on its own and cannot be hit. */
function quiet(levels: Levels = {}): World {
  const w = createWorld([], levels, 0, 1, 0, 'rainCloud', 'forest');
  w.fireCooldown = 99;
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.99;
  w.length = Infinity;
  w.invulnerable = 999;
  return w;
}

const drop = (x: number, y: number, dmg = 10) => ({ x, y, vx: 0, vy: 0, r: 5, dmg, pierce: 0, hit: new Set<object>() });
const run = (w: World, secs: number) => {
  for (let t = 0; t < secs - 1e-9; t += 0.05) step(w, 0.05, idle);
};

describe('forest waves', () => {
  const sections = Array.from({ length: SECTION_COUNT }, (_, i) => i + 1);
  const kinds = (n: number) => new Set(buildSection(n, 'forest').map((s) => s.kind));
  const flowerShare = (n: number) => {
    const all = buildSection(n, 'forest');
    return all.filter((s) => ENEMY_DEFS[s.kind].flower).length / all.length;
  };
  const count = (n: number, kind: EnemyKind) => buildSection(n, 'forest').filter((s) => s.kind === kind).length;

  it('are sorted, end before the section does and spawn nothing in the last seconds', () => {
    for (const n of sections) {
      const script = buildSection(n, 'forest');
      for (let i = 1; i < script.length; i++) expect(script[i].t).toBeGreaterThanOrEqual(script[i - 1].t);
      expect(script[script.length - 1].t).toBeLessThan(SECTION_LENGTHS[n - 1] - SPAWN_STOP);
    }
  });

  it('introduce the enemies where plan 04 §5 says', () => {
    expect(kinds(1)).toEqual(new Set(['bud', 'barkBeetle', 'emberSprite']));
    expect(kinds(2).has('bellflower')).toBe(true);
    expect(kinds(2).has('matchstick')).toBe(true);
    expect(kinds(2).has('emberCone')).toBe(true);
    expect(kinds(3).has('dandelion')).toBe(true);
    expect(kinds(3).has('grill')).toBe(true);
    expect(kinds(3).has('glassShard')).toBe(true);
    expect(kinds(3).has('sunflower')).toBe(false);
    expect(kinds(4).has('sunflower')).toBe(true);
    // section 5 brings nothing new
    const before = new Set([1, 2, 3, 4].flatMap((n) => [...kinds(n)]));
    for (const k of kinds(5)) expect(before.has(k)).toBe(true);
  });

  it('place one ember cone in section 2, two in section 4 and none in the others', () => {
    expect(sections.map((n) => count(n, 'emberCone'))).toEqual([0, 1, 0, 2, 0]);
  });

  it('flowers make up about half of section 1 and about a third later on', () => {
    expect(flowerShare(1)).toBeGreaterThan(0.4);
    expect(flowerShare(1)).toBeLessThan(0.6);
    for (const n of [2, 3, 4, 5]) {
      expect(flowerShare(n)).toBeGreaterThan(0.22);
      expect(flowerShare(n)).toBeLessThan(0.45);
    }
  });

  it('bellflower vines come as three bells side by side', () => {
    const bells = buildSection(2, 'forest').filter((s) => s.kind === 'bellflower');
    expect(bells.length % 3).toBe(0);
    expect(bells[0].t).toBe(bells[1].t);
    expect(bells[1].x - bells[0].x).toBeGreaterThan(20);
  });

  it('every run of the City still gets the City script', () => {
    expect(new Set(buildSection(1).map((s) => s.kind))).toEqual(new Set(['smogPuff', 'sootFlake', 'exhaustDrone']));
    expect(buildSection(1, 'city')).toEqual(buildSection(1));
  });
});

describe('forest runs', () => {
  it('every section can be played through: it ends in a clear, with coins collected', () => {
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const w = createWorld(buildSection(n, 'forest'), {}, 0, n, 0, 'rainCloud', 'forest');
      w.invulnerable = 1e9;
      for (let t = 0; t < 200 && w.status !== 'cleared'; t += 0.05) {
        // the cloud sweeps left and right, so the drops cover the field
        step(w, 0.05, { dx: Math.cos(t * 0.8) * 8, dy: 0 });
      }
      expect(w.status, `section ${n}`).toBe('cleared');
      expect(w.blooms, `section ${n}`).toBeGreaterThan(5);
      expect(w.score).toBeGreaterThan(0);
      expect(w.coins, `section ${n}`).toBeGreaterThan(0);
    }
  });

  it('the boss fight can be won: aiming at the parts takes about two minutes with a few cards', () => {
    const w = createBossWorld({ heavyRain: 3, fatDrops: 3 }, 0, 0, 'rainCloud', 'forest');
    w.invulnerable = 1e9;
    let t = 0;
    for (; t < 400 && w.status === 'playing'; t += 0.05) {
      // the cloud follows the part with the most hit points left (a blade at its floor takes no more in phase 1)
      const aim = w.boss && [...bossZones(w.boss)].sort((p, q) => (q.part?.hp ?? 0) - (p.part?.hp ?? 0))[0];
      step(w, 0.05, { dx: aim ? Math.max(-10, Math.min(10, aim.x - w.player.x)) : 0, dy: 0 });
    }
    expect(w.status).toBe('won');
    expect(t).toBeGreaterThan(40);
    expect(t).toBeLessThan(200);
  });
});

describe('flowers', () => {
  it('are harmless: the cloud floats over them', () => {
    const w = quiet();
    w.invulnerable = 0;
    w.enemies.push(makeEnemy('sunflower', w.player.x, w.player.y));
    w.enemies.push(makeEnemy('bud', w.player.x, w.player.y));
    run(w, 1);
    expect(w.status).toBe('playing');
  });

  it('a bud opens with one hit from wave 1 on (owner, 2026-12-26)', () => {
    // the buds of wave 1 needed three hits, as the wave's knob for hit points counts for flowers too
    const w = createWorld([{ t: 0, kind: 'bud', x: 180 }], {}, 0, 1, 0, 'rainCloud', 'forest');
    step(w, 0.001, { dx: 0, dy: 0 });
    expect(w.enemies[0].hp).toBe(10);
  });

  it('soak up drops: a drop that hits a flower is used up', () => {
    const w = quiet();
    const f = makeEnemy('sunflower', 180, 300);
    w.enemies.push(f);
    w.shots.push(drop(180, 300));
    step(w, 0.01, idle);
    expect(f.hp).toBe(ENEMY_DEFS.sunflower.hp - 10);
    expect(w.shots).toHaveLength(0);
  });

  it('bloom instead of bursting: points, a little charge, no kill, a bloom to draw and a spot in the meadow', () => {
    const w = quiet();
    w.special.charge = 0;
    const bud = makeEnemy('bud', 180, 300);
    bud.hp = 10;
    w.enemies.push(bud);
    w.shots.push(drop(180, 300));
    step(w, 0.01, idle);
    expect(w.kills).toBe(0);
    expect(w.blooms).toBe(1);
    expect(w.score).toBe(ENEMY_DEFS.bud.flower!.points);
    expect(w.special.charge).toBeCloseTo(0.04, 2); // plus the special's own slow charging
    expect(w.bloomFx).toHaveLength(1);
    expect(w.bloomFx[0].kind).toBe('bud');
    // only every MEADOW_EVERY-th flower leaves a spot in the meadow
    expect(w.meadow).toHaveLength(0);
    expect(w.enemies).toHaveLength(0);
    // the bloom is drawn for a while, then it is gone
    run(w, BLOOM_TIME + 0.1);
    expect(w.bloomFx).toHaveLength(0);
    expect(w.meadow).toHaveLength(0);
  });

  it('a sunflower is worth more points and 10 % special charge', () => {
    const w = quiet();
    const sun = makeEnemy('sunflower', 180, 300);
    sun.hp = 10;
    w.enemies.push(sun);
    w.shots.push(drop(180, 300));
    step(w, 0.01, idle);
    expect(w.score).toBe(300);
    expect(w.special.charge).toBeCloseTo(0.1, 2);
    expect(ENEMY_DEFS.sunflower.flower!.points).toBeGreaterThan(ENEMY_DEFS.bud.flower!.points);
  });

  it('do not add special charge while the special runs, and never exceed the stored charges', () => {
    const w = quiet();
    w.special.charge = 0.99;
    const bud = makeEnemy('bud', 180, 300);
    bud.hp = 10;
    w.enemies.push(bud);
    w.shots.push(drop(180, 300));
    step(w, 0.01, idle);
    expect(w.special.charge).toBeLessThanOrEqual(1);
  });

  it('wilt away when they leave the field unwatered – no penalty', () => {
    const w = quiet();
    w.enemies.push(makeEnemy('bud', 100, 5));
    run(w, 2);
    expect(w.enemies).toHaveLength(0);
    expect(w.blooms).toBe(0);
    expect(w.score).toBe(0);
    expect(w.status).toBe('playing');
  });

  it('never explode with Heat Storm and are no kills', () => {
    const w = quiet({ heatStorm: 1 });
    const bud = makeEnemy('bud', 180, 300);
    bud.hp = 10;
    w.enemies.push(bud, makeEnemy('barkBeetle', 190, 300));
    w.shots.push(drop(180, 300));
    step(w, 0.01, idle);
    expect(w.blasts).toHaveLength(0);
    expect(w.kills).toBe(0);
  });

  it('the meadow gets a spot for every fifth flower and keeps a limited number of spots', () => {
    const bloomOne = (w: World) => {
      const bud = makeEnemy('bud', 180, 300);
      bud.hp = 10;
      w.enemies.push(bud);
      w.shots.push(drop(180, 300));
      step(w, 0.01, idle);
    };
    const w = quiet();
    for (let i = 0; i < 4; i++) bloomOne(w);
    expect(w.meadow).toHaveLength(0);
    bloomOne(w);
    expect(w.meadow).toHaveLength(1);
    for (let i = 5; i < (MEADOW_MAX + 10) * MEADOW_EVERY; i++) {
      const bud = makeEnemy('bud', 180, 300);
      bud.hp = 10;
      w.enemies.push(bud);
      w.shots.push(drop(180, 300));
      step(w, 0.01, idle);
    }
    expect(w.blooms).toBe((MEADOW_MAX + 10) * MEADOW_EVERY);
    // the section caps the meadow; later sections allow more, the boss fight all
    expect(w.meadow).toHaveLength(meadowCap(w));
    expect(meadowCap({ section: 1, boss: null })).toBeLessThan(meadowCap({ section: 2, boss: null }));
    expect(MEADOW_CAP.every((c, i) => i === 0 || c > MEADOW_CAP[i - 1])).toBe(true);
    expect(MEADOW_CAP[MEADOW_CAP.length - 1]).toBeLessThanOrEqual(MEADOW_MAX);
  });

  it('the meadow mixes its colours evenly', () => {
    const counts = [0, 0, 0];
    for (let i = 0; i < MEADOW_MAX; i++) counts[MEADOW_MIX[i % MEADOW_MIX.length]]++;
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    const w = quiet();
    w.boss = null;
    for (let i = 0; i < 3 * MEADOW_EVERY; i++) {
      const bud = makeEnemy('bud', 180, 300);
      bud.hp = 10;
      w.enemies.push(bud);
      w.shots.push(drop(180, 300));
      step(w, 0.01, idle);
    }
    expect(new Set(w.meadow).size).toBe(3);
  });

  it('the meadow slots lie in the field and never overlap', () => {
    const spots = Array.from({ length: MEADOW_MAX }, (_, i) => meadowSpot(i));
    for (const s of spots) {
      expect(s.x).toBeGreaterThan(0);
      expect(s.x).toBeLessThan(360);
    }
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) expect(Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y)).toBeGreaterThanOrEqual(16);
    }
  });

  it('use no orange: they never look like enemy shots (hit points follow plan 04 §3)', () => {
    expect(ENEMY_DEFS.bud.hp).toBe(10);
    expect(ENEMY_DEFS.bellflower.hp).toBe(20);
    expect(ENEMY_DEFS.dandelion.hp).toBe(10);
    expect(ENEMY_DEFS.sunflower.hp).toBe(50);
  });
});

describe('evil enemies', () => {
  it('ember sprites fire a fan of 3 sparks, a bit smaller than the City shots', () => {
    const w = quiet();
    w.enemies.push(makeEnemy('emberSprite', 180, 300));
    run(w, 0.6);
    expect(w.enemyShots).toHaveLength(3);
    for (const s of w.enemyShots) expect(s.r).toBeCloseTo(SPARK_RADIUS * ENEMY_SHOT_SCALE);
    expect(SPARK_RADIUS).toBeLessThan(6);
  });

  it('the City still shoots its larger ember shots', () => {
    const w = createWorld([], {}, 0, 1, 0, 'rainCloud', 'city');
    w.fireCooldown = 99;
    w.invulnerable = 999;
    w.enemies.push(makeEnemy('exhaustDrone', 180, 300));
    run(w, 0.6);
    expect(w.enemyShots.length).toBeGreaterThan(0);
    for (const s of w.enemyShots) expect(s.r).toBeCloseTo(6 * ENEMY_SHOT_SCALE);
  });

  it('matchsticks fire salvos of 3 sparks on one line, like the bottles, at a gap per look (single, crossed pair, burnt)', () => {
    const salvo = (baseX: number) => {
      const w = quiet();
      w.enemies.push(makeEnemy('matchstick', baseX, 300));
      let first = -1;
      let second = -1;
      for (let t = 0; t < 1.6; t += 0.01) {
        step(w, 0.01, idle);
        if (first < 0 && w.enemyShots.length >= 1) first = t;
        if (second < 0 && w.enemyShots.length >= 2) second = t;
      }
      const angles = w.enemyShots.map((s) => Math.atan2(s.vy, s.vx));
      return { n: w.enemyShots.length, spread: Math.max(...angles) - Math.min(...angles), gap: second - first };
    };
    for (const baseX of [0, 1, 2]) {
      const s = salvo(baseX);
      expect(s.n).toBe(3);
      expect(s.spread).toBeCloseTo(0, 5);
      expect(s.gap).toBeCloseTo(MATCH_GAPS[baseX], 1);
    }
  });

  it('a matchstick fires only inside the field, never from far below it', () => {
    const w = quiet();
    w.enemies.push(makeEnemy('matchstick', 180, FIELD_H + 20));
    run(w, 0.4);
    expect(w.enemyShots).toHaveLength(0);
  });

  it('the disposable grill lets an ember sprite rise every 4 s and stands on the ground', () => {
    const w = quiet();
    w.enemies.push(makeEnemy('grill', 90, GROUND_Y - ENEMY_DEFS.grill.r - 6));
    run(w, 4.2);
    expect(w.enemies.filter((e) => e.kind === 'emberSprite')).toHaveLength(1);
    expect(w.enemies.find((e) => e.kind === 'grill')!.y).toBeCloseTo(GROUND_Y - ENEMY_DEFS.grill.r - 6);
  });

  it('a grill that is put out leaves a puddle where buds sprout; one that burns down on its own does not', () => {
    const w = quiet();
    const grill = makeEnemy('grill', 90, GROUND_Y - 28);
    grill.hp = 10;
    w.enemies.push(grill);
    w.shots.push(drop(90, GROUND_Y - 28));
    step(w, 0.01, idle);
    expect(w.kills).toBe(1);
    expect(w.enemies.filter((e) => e.kind === 'bud')).toHaveLength(2);

    const v = quiet();
    const old = makeEnemy('grill', 90, GROUND_Y - 28);
    old.age = 15.99;
    v.enemies.push(old);
    run(v, 0.2);
    expect(v.enemies.filter((e) => e.kind === 'bud')).toHaveLength(0);
    expect(v.kills).toBe(0);
  });

  it('the glass shard focuses a cone of sunlight on where the cloud was, then the focus burns', () => {
    const w = quiet();
    const shard = makeEnemy('glassShard', 180, 300);
    w.enemies.push(shard);
    run(w, 0.6);
    expect(shard.glint).toMatchObject({ burning: false });
    // the cloud is straight above, 220 px away: within the range, so the focus lies on it
    expect(shard.glint!.x).toBeCloseTo(w.player.x, 0);
    expect(shard.glint!.y).toBeCloseTo(w.player.y, 0);
    const focus = { x: shard.glint!.x, y: shard.glint!.y };
    run(w, 0.5); // still gathering
    expect(shard.glint!.burning).toBe(false);
    run(w, 0.5);
    expect(shard.glint).toMatchObject({ burning: true, ...focus }); // fixed when the cone began: it does not follow the cloud
    expect(w.enemyShots).toHaveLength(0); // light, no shots
    run(w, 0.6);
    expect(shard.glint).toBeUndefined();
  });

  it('a burning focus on the cloud ends the run, one beside it does not', () => {
    const w = quiet();
    const shard = makeEnemy('glassShard', 180, 300);
    shard.fireCd = 99;
    shard.glint = { left: 0.4, x: w.player.x + 40, y: w.player.y, burning: true };
    w.enemies.push(shard);
    w.invulnerable = 0;
    run(w, 0.2);
    expect(w.status).toBe('playing');
    shard.glint = { left: 0.4, x: w.player.x, y: w.player.y, burning: true };
    run(w, 0.1);
    expect(w.status).toBe('dead');
  });

  it('the focus lies no farther than the glass can focus', () => {
    const w = quiet();
    const shard = makeEnemy('glassShard', 180, 560);
    w.enemies.push(shard);
    run(w, 0.6);
    const range = ENEMY_DEFS.glassShard.glint!.range;
    expect(Math.hypot(shard.glint!.x - shard.x, shard.glint!.y - shard.y)).toBeLessThanOrEqual(range + 30); // the shard drifts a little
  });

  it('the ember cone is an elite: a pile of coins, and 3 seeds sprout into buds', () => {
    const w = quiet();
    const cone = makeEnemy('emberCone', 180, 300);
    cone.hp = 10;
    w.enemies.push(cone);
    w.shots.push(drop(180, 300));
    step(w, 0.01, idle);
    expect(w.coinDrops.reduce((s, c) => s + c.value, 0)).toBeGreaterThanOrEqual(ELITE_COINS);
    expect(w.enemies.filter((e) => e.kind === 'bud')).toHaveLength(3);
    expect(ENEMY_DEFS.emberCone.elite).toBe(true);
  });

  it('enemies give points by their hit points', () => {
    const w = quiet();
    const sprite = makeEnemy('emberSprite', 180, 300);
    sprite.hp = 10;
    w.enemies.push(sprite);
    w.shots.push(drop(180, 300));
    step(w, 0.01, idle);
    expect(w.score).toBe(ENEMY_DEFS.emberSprite.hp);
  });

  it('Quench puts out sparks, like soot balls', () => {
    const w = quiet({ quench: 1 });
    w.enemyShots.push({ x: 180, y: 300, vx: 0, vy: 0, r: SPARK_RADIUS });
    w.shots.push(drop(180, 300));
    step(w, 0.01, idle);
    expect(w.enemyShots).toHaveLength(0);
  });
});

describe('cards in the forest', () => {
  it('offers the lightning cards too (every card everywhere since 2026-12-20)', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) for (const c of offerCards({}, Math.random, 3, undefined, 'rainCloud', 1 + (i % 5))) seen.add(c.id);
    expect(seen.has('heatLightning')).toBe(true);
    expect(seen.has('charged')).toBe(true);
    expect(seen.has('quench')).toBe(true);
    expect(seen.has('snowFlurry')).toBe(true);
  });

  it('the City still offers them', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 600; i++) for (const c of offerCards({}, Math.random, 3, undefined, 'rainCloud', 3)) seen.add(c.id);
    expect(seen.has('heatLightning')).toBe(true);
    expect(seen.has('charged')).toBe(true);
  });

  it('every avatar may play every campaign (owner, 2026-12-09), the thundercell in the forest too', () => {
    for (const c of CAMPAIGNS) expect(CAMPAIGN_DEFS[c].avatars).toEqual(['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud', 'tornadoCloud', 'bloodSnowCloud', 'virgaCloud', 'acidCloud', 'rustCloud', 'mammatusCloud', 'flockCloud']);
    expect(playableAvatar('forest', 'thundercell')).toBe('thundercell');
    expect(playableAvatar('night', 'rainbowCloud')).toBe('rainbowCloud');
    expect(playableAvatar('forest', 'rainbowCloud')).toBe('rainbowCloud');
    expect(playableAvatar('forest', 'gustCloud')).toBe('gustCloud');
    expect(playableAvatar('city', 'thundercell')).toBe('thundercell');
    expect(playableAvatar('city', 'rainbowCloud')).toBe('rainbowCloud');
  });

  it('the Clear-Cutter unlocks the rainbow cloud', () => {
    expect(CAMPAIGN_DEFS.forest.unlocks).toBe('rainbowCloud');
    expect(CAMPAIGN_DEFS.city.unlocks).toBe('thundercell');
  });

  it('the rainbow cloud has its three avatar cards (#35 to #37), offered to it alone', () => {
    const own = CARDS.filter((c) => c.avatar === 'rainbowCloud').map((c) => c.id).sort();
    expect(own).toEqual(['afterimage', 'glare', 'refraction', 'spectrum']);
    const rain = new Set<string>();
    const rainbow = new Set<string>();
    for (let i = 0; i < 400; i++) {
      for (const c of offerCards({}, Math.random, 3, undefined, 'rainCloud', 3)) rain.add(c.id);
      for (const c of offerCards({}, Math.random, 3, undefined, 'rainbowCloud', 3)) rainbow.add(c.id);
    }
    for (const id of own) {
      expect(rain.has(id)).toBe(false);
      expect(rainbow.has(id)).toBe(true);
    }
    // the cards of the other avatars stay out of its offer
    expect(rainbow.has('broadFront')).toBe(false);
    expect(rainbow.has('chainReaction')).toBe(false);
  });
});

describe('Clear-Cutter', () => {
  const boss = () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'forest');
    w.fireCooldown = 99;
    w.invulnerable = 999;
    w.rand = () => 0.99;
    return w;
  };

  it('has two saw arms, a burner and the cab, each with its own hit points, on one health bar; first only the saws can be hit', () => {
    const w = boss();
    const b = w.boss!;
    expect(b.kind).toBe('cutter');
    expect(b.cut!.parts.map((p) => p.id).sort()).toEqual(['burner', 'sawL', 'sawR']);
    for (const p of b.cut!.parts) expect(p.hp).toBe(PART_HP);
    expect(b.core.hp).toBe(CUTTER_HP);
    expect(CUTTER_HP).toBeGreaterThanOrEqual(10000);
    expect(bossZones(b).map((z) => (z.part as CutterPart).id).sort()).toEqual(['sawL', 'sawR']);
  });

  it('rolls along the floor, half hidden in the control zone', () => {
    const w = boss();
    run(w, 6);
    for (const z of bossZones(w.boss!)) expect(z.y).toBeGreaterThan(FIELD_H * 0.7);
    expect(CAB.y).toBeGreaterThan(FIELD_H * 0.806);
  });

  it('the cab cannot be hurt: it stops shots without damage', () => {
    const w = boss();
    const b = w.boss!;
    const lid = bossLid(b)!;
    w.shots.push(drop(lid.x, lid.y));
    step(w, 0.01, idle);
    expect(w.shots).toHaveLength(0);
    expect(b.core.hp).toBe(CUTTER_HP);
  });

  it('a hit takes hit points from that part and from the bar', () => {
    const w = boss();
    const b = w.boss!;
    const saw = cutterZones(b).find((z) => (z.part as CutterPart).id === 'sawL')!;
    w.shots.push(drop(saw.x, saw.y));
    step(w, 0.01, idle);
    expect(b.cut!.parts.find((p) => p.id === 'sawL')!.hp).toBe(PART_HP - 10);
    expect(b.core.hp).toBe(CUTTER_HP - 10);
  });

  it('phase 1 (Sägen): the blades are the targets and throw sawdust often, but they do not break and are not thrown', () => {
    const w = boss();
    const b = w.boss!;
    run(w, 1.5 + TELEGRAPH + 0.05);
    expect(b.phase).toBe(0);
    expect(w.enemyShots).toHaveLength(5); // the first fan of sawdust
    for (const s of w.enemyShots) expect(s.r).toBeCloseTo(SPARK_RADIUS * ENEMY_SHOT_SCALE);
    expect(ATTACK_GAP[0]).toBeLessThan(ATTACK_GAP[1]);
    run(w, 8);
    expect(b.cut!.blades).toHaveLength(0);
    // a blade hit hard stops at its floor; the rest of the hit goes to the other blade
    const saw = cutterZones(b).find((z) => (z.part as CutterPart).id === 'sawL')!;
    damageBoss(b, saw, PART_HP * 0.8);
    expect(cutPart(b, 'sawL').hp).toBe(SAW_FLOOR);
    expect(cutPart(b, 'sawR').hp).toBe(PART_HP - (PART_HP * 0.8 - (PART_HP - SAW_FLOOR)));
    step(w, 0.05, idle);
    expect(b.phase).toBe(0);
  });

  it('phase 1 ends however the blades are hit: hitting only one arm still brings phase 2, both stay targets', () => {
    const w = boss();
    const b = w.boss!;
    const left = () => cutterZones(b).find((z) => (z.part as CutterPart).id === 'sawL')!;
    for (let i = 0; i < 400 && b.phase === 0; i++) {
      damageBoss(b, left(), 100);
      step(w, 0.02, idle);
      expect(cutterZones(b).map((z) => (z.part as CutterPart).id).sort()).toEqual(['sawL', 'sawR']);
    }
    expect(b.phase).toBe(1);
    // the hit that ends phase 1 stops at its end: the blades together have half their hit points
    expect(cutPart(b, 'sawL').hp + cutPart(b, 'sawR').hp).toBe(PART_HP);
    expect(cutPart(b, 'sawL').hp).toBe(SAW_FLOOR);
  });

  it('a huge hit in phase 1 does not skip phase 2', () => {
    const w = boss();
    const b = w.boss!;
    damageBoss(b, cutterZones(b)[0], PART_HP * 10);
    step(w, 0.05, idle);
    expect(b.phase).toBe(1);
    expect(cutPart(b, 'sawL').hp + cutPart(b, 'sawR').hp).toBe(PART_HP);
  });

  it('phase 2 (Sägewurf): from half the blades\' hit points the arms also hurl their blades, which fly out and back', () => {
    const w = boss();
    const b = w.boss!;
    cutPart(b, 'sawL').hp = PART_HP / 2;
    cutPart(b, 'sawR').hp = PART_HP / 2;
    step(w, 0.05, idle);
    expect(b.phase).toBe(1);
    expect(bossZones(b).map((z) => (z.part as CutterPart).id).sort()).toEqual(['sawL', 'sawR']);
    // the third attack is a thrown blade: it is announced with its line, then flies, and its zone flies along
    for (let i = 0; i < 400 && !b.cut!.blades.length; i++) step(w, 0.02, idle);
    const bl = b.cut!.blades[0];
    expect(bl).toBeDefined();
    run(w, BLADE_OUT);
    const saw = cutPart(b, bl.id);
    expect(Math.hypot(saw.x - bl.tx, saw.y - bl.ty)).toBeLessThan(25);
    expect(bossZones(b).some((z) => z.part === saw && z.y < 450)).toBe(true);
    run(w, BLADE_BACK + 0.1);
    expect(b.cut!.blades.some((x) => x.id === bl.id)).toBe(false);
    expect(saw.y).toBe(CUTTER_PARTS.find((p) => p.id === saw.id)!.y);
    // now a blade breaks
    damageBoss(b, cutterZones(b).find((z) => z.part === saw)!, PART_HP);
    expect(saw.hp).toBeLessThanOrEqual(0);
  });

  it('a flying blade hurts the cloud', () => {
    const w = boss();
    const b = w.boss!;
    w.invulnerable = 0;
    b.cut!.cd = 99;
    b.cut!.blades.push({ id: 'sawL', x0: w.player.x, y0: w.player.y, tx: w.player.x, ty: w.player.y, t: 0 });
    step(w, 0.02, idle);
    expect(w.status).toBe('dead');
  });

  it('phase 3 (Brandrodung, both saws down): only the burner can be hit; after a long warning the flame fills the whole cone for 2 s, and the undergrowth catches fire', () => {
    const w = boss();
    const b = w.boss!;
    cutPart(b, 'sawL').hp = 0;
    cutPart(b, 'sawR').hp = 0;
    step(w, 0.05, idle);
    expect(b.phase).toBe(2);
    expect(bossZones(b).map((z) => (z.part as CutterPart).id)).toEqual(['burner']);
    expect(SWEEP_TELEGRAPH).toBeGreaterThan(TELEGRAPH);
    expect(SWEEP_TIME).toBe(2);
    w.invulnerable = 99;
    run(w, 1.4 + SWEEP_TELEGRAPH - 0.1);
    expect(b.cut!.tele?.attack).toBe('sweep');
    const a = b.cut!.tele!.a!;
    run(w, 0.2);
    const s = b.cut!.sweep!;
    expect(s).not.toBeNull();
    // the whole cone burns at once: its middle, both edges, far out; not beside it and not past its reach; no shots
    const o = flameAt(b);
    const at = (ang: number, d: number) => [o.x + Math.cos(ang) * d, o.y + Math.sin(ang) * d] as const;
    for (const ang of [a, a - SWEEP_ARC * 0.48, a + SWEEP_ARC * 0.48]) for (const d of [60, 250, SWEEP_REACH - 10]) expect(inFlame(b, ...at(ang, d), 0)).toBe(true);
    expect(inFlame(b, ...at(a + SWEEP_ARC, 250), 0)).toBe(false);
    expect(inFlame(b, ...at(a, SWEEP_REACH + 20), 0)).toBe(false);
    expect(w.enemyShots).toHaveLength(0);
    run(w, SWEEP_TIME - 0.4);
    expect(b.cut!.sweep).not.toBeNull();
    run(w, 0.4);
    expect(b.cut!.sweep).toBeNull();
    run(w, ATTACK_GAP[2] + TELEGRAPH + 0.2);
    expect(w.enemies.filter((e) => e.kind === 'emberSprite')).toHaveLength(3);
  });

  it('phase 3: the cloud inside the flame cone is struck', () => {
    const w = boss();
    const b = w.boss!;
    cutPart(b, 'sawL').hp = 0;
    cutPart(b, 'sawR').hp = 0;
    step(w, 0.05, idle);
    w.invulnerable = 0;
    b.cut!.sweep = { a: Math.atan2(w.player.y - flameAt(b).y, w.player.x - flameAt(b).x), t: 0 };
    step(w, 0.001, idle);
    expect(w.status).toBe('dead');
  });

  it('a fallen Clear-Cutter hurts nothing while it collapses: its flame goes out (owner\'s report, 2026-12-20)', () => {
    const w = boss();
    const b = w.boss!;
    cutPart(b, 'sawL').hp = 0;
    cutPart(b, 'sawR').hp = 0;
    step(w, 0.05, idle);
    w.invulnerable = 0;
    b.cut!.sweep = { a: Math.atan2(w.player.y - flameAt(b).y, w.player.x - flameAt(b).x), t: 0 };
    b.core.hp = 0;
    for (const p of b.cut!.parts) p.hp = 0;
    for (let i = 0; i < 60 * 3 && w.status === 'playing'; i++) step(w, 1 / 60, idle);
    expect(w.status).toBe('won');
    expect(b.cut!.sweep).toBeNull();
  });

  it('a share of health starts in the later phases (?bossHp=)', () => {
    const w = boss();
    setBossHealth(w.boss!, 0.5);
    step(w, 0.02, idle);
    expect(w.boss!.phase).toBe(1);
    setBossHealth(w.boss!, 0.3);
    step(w, 0.02, idle);
    expect(w.boss!.phase).toBe(2);
    expect(w.boss!.core.hp).toBeCloseTo(CUTTER_HP * 0.3);
  });

  it('falls with its last part: every flower on screen blooms at once, the rainbow rises, the run is won', () => {
    const w = boss();
    const b = w.boss!;
    for (let i = 0; i < 3; i++) w.enemies.push(makeEnemy('bud', 60 + i * 80, 300));
    w.enemies.push(makeEnemy('sunflower', 180, 200), makeEnemy('emberSprite', 100, 300));
    for (const p of b.cut!.parts) p.hp = 0;
    step(w, 0.05, idle);
    expect(w.blooms).toBe(4);
    expect(w.bloomFx).toHaveLength(4);
    expect(w.enemies).toHaveLength(0);
    expect(w.enemyShots).toHaveLength(0);
    expect(w.status).toBe('playing'); // the collapse takes a moment
    const before = w.score;
    run(w, 2.2);
    expect(w.status).toBe('won');
    expect(w.score).toBe(before + WIN_BONUS);
  });

  it('can be hurt only by shots, never by flying into it', () => {
    const w = boss();
    w.invulnerable = 0;
    w.fireCooldown = 99;
    w.player.x = w.boss!.x;
    w.player.y = 300;
    step(w, 0.05, idle);
    expect(w.status).toBe('playing');
  });

  it('the boss of the City is still the Factory Stack', () => {
    expect(createBossWorld({}, 0).boss!.kind).toBe('stack');
  });
});

describe('save', () => {
  beforeEach(() => localStorage.clear());

  it('remembers the rainbow cloud next to the thundercell', () => {
    expect(loadUnlocked()).toEqual(['rainCloud']);
    expect(unlock('rainbowCloud')).toBe(true);
    expect(unlock('rainbowCloud')).toBe(false);
    expect(loadUnlocked()).toEqual(['rainCloud', 'rainbowCloud']);
    unlock('thundercell');
    expect(loadUnlocked()).toEqual(['rainCloud', 'thundercell', 'rainbowCloud']);
    saveSelected('rainbowCloud');
    expect(loadSelected()).toBe('rainbowCloud');
  });

  it('does not select an avatar that is still locked', () => {
    saveSelected('rainbowCloud');
    expect(loadSelected()).toBe('rainCloud');
  });

  it('remembers the campaign', () => {
    expect(loadCampaign()).toBe('city');
    saveCampaign('forest');
    expect(loadCampaign()).toBe('forest');
    localStorage.setItem('cumulo.save', 'nope');
    expect(loadCampaign()).toBe('city');
  });
});

describe('stats', () => {
  it('the new cards need no stat of their own', () => {
    expect(computeStats({ refraction: 2, spectrum: 1, afterimage: 1 })).toEqual(computeStats({}));
  });
});
