import { describe, expect, it } from 'vitest';
import { ELITE_COINS } from './coins';
import { CARDS, SYNERGIES, offerCards, type Levels } from './cards';
import { CAMPAIGNS, CAMPAIGN_DEFS, NO_LIGHTNING, playableAvatar } from './campaigns';
import { FUNNEL_HALF, RING_INTERVAL_FACTOR, RING_LIFE, OCEAN_DRIFT, activateSpecial, applyCard, createBossWorld, createWorld, hitsPlayer, ringRadius, step, type World } from './sim';
import { bossLid, bossZones, damageBoss, setBossHealth, stepBoss } from './boss';
import { EYE_HP, KNOT_HP, MAELSTROM_HP, CENTRE, eyeOpen, eyePart, knots, knotsDown, maelstromVeil } from './maelstrom';
import { ANIMALS, ENEMY_DEFS, shotRadius } from './enemies';
import { loadUnlocked, unlock } from './save';
import { makeEnemy } from './spawn';
import { SECTION_COUNT, SECTION_LENGTHS, SPAWN_STOP, buildSection } from './waves';
import en from '../i18n/en';
import de from '../i18n/de';

const idle = { dx: 0, dy: 0 };

/** An ocean world without spawns where the cloud does not fire on its own and cannot be hit. */
function quiet(levels: Levels = {}, avatar: 'rainCloud' | 'swirlCloud' | 'hailCloud' = 'rainCloud', section = 1): World {
  const w = createWorld([], levels, 0, section, 0, avatar, 'ocean');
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

describe('the ocean campaign rules (plan 06 §7)', () => {
  it('has no lightning: the thundercell cannot play, and the lightning cards are never offered', () => {
    expect(CAMPAIGNS).toContain('ocean');
    const def = CAMPAIGN_DEFS.ocean;
    expect(def.excluded).toEqual(NO_LIGHTNING);
    expect(def.avatars).not.toContain('thundercell');
    expect(playableAvatar('ocean', 'thundercell')).toBe('rainCloud');
    expect(playableAvatar('ocean', 'swirlCloud')).toBe('swirlCloud');
    for (const avatar of ['rainCloud', 'rainbowCloud', 'hailCloud', 'swirlCloud'] as const) {
      for (let i = 0; i < 60; i++) {
        const ids = offerCards({}, Math.random, 3, undefined, avatar, 1 + (i % 5), 'ocean').map((c) => c.id);
        expect(ids).not.toContain('heatLightning');
        expect(ids).not.toContain('charged');
      }
    }
  });

  it('unlocks the swirl cloud, which may play every campaign but cannot take Whirlwind', () => {
    expect(CAMPAIGN_DEFS.ocean.unlocks).toBe('swirlCloud');
    expect(CAMPAIGN_DEFS.city.avatars).toContain('swirlCloud');
    expect(CAMPAIGN_DEFS.mountains.avatars).toContain('swirlCloud');
    expect(CAMPAIGN_DEFS.forest.avatars).toContain('swirlCloud');
    expect(unlock('swirlCloud')).toBe(true);
    expect(loadUnlocked()).toContain('swirlCloud');
    for (let i = 0; i < 80; i++) expect(offerCards({}, Math.random, 3, undefined, 'swirlCloud', 3, 'ocean').map((c) => c.id)).not.toContain('whirlwind');
  });
});

describe('animals in need (plan 06 §3)', () => {
  it('are harmless targets: no contact damage, the plastic takes the drop, then the animal is free', () => {
    for (const kind of ANIMALS) expect(ENEMY_DEFS[kind].flower).toBeTruthy();
    const w = quiet();
    w.invulnerable = 0;
    const fish = makeEnemy('fish', w.player.x, w.player.y);
    w.enemies.push(fish);
    run(w, 0.1);
    expect(w.status).toBe('playing');
    fish.x = 180;
    fish.baseX = 180;
    fish.y = 300;
    for (let i = 0; i < 2; i++) w.shots.push(drop(fish.x, fish.y));
    const before = w.score;
    step(w, 0.001, idle);
    expect(fish.hp).toBeLessThanOrEqual(0);
    expect(w.blooms).toBe(1);
    expect(w.kills).toBe(0);
    expect(w.score).toBe(before + ENEMY_DEFS.fish.flower!.points);
    expect(w.bloomFx[0].kind).toBe('fish');
  });

  it('give 4 % special charge, and 10 % for the dolphin', () => {
    const w = quiet();
    const a = makeEnemy('turtle', 180, 300);
    const d = makeEnemy('dolphin', 100, 300);
    w.enemies.push(a, d);
    a.hp = 1;
    d.hp = 1;
    w.shots.push(drop(180, 300), drop(100, 300));
    w.special.charge = 0;
    step(w, 0.001, idle);
    expect(w.special.charge).toBeCloseTo(0.14, 2);
    expect(ENEMY_DEFS.dolphin.hp).toBeGreaterThan(ENEMY_DEFS.turtle.hp);
  });

  it('are released from the plastic islet: 3 fish, no bud', () => {
    const w = quiet();
    const islet = makeEnemy('plasticIslet', 180, 300);
    w.enemies.push(islet);
    islet.hp = 1;
    w.shots.push(drop(180, 300));
    step(w, 0.001, idle);
    expect(w.coinDrops.reduce((s, c) => s + c.value, 0)).toBeGreaterThanOrEqual(ELITE_COINS);
    expect(w.enemies.filter((e) => e.kind === 'fish')).toHaveLength(3);
    expect(w.enemies.some((e) => e.kind === 'bud')).toBe(false);
  });
});

describe('the evil ones (plan 06 §4)', () => {
  it('toxic drum: the lid pops for 0.8 s, then a ring of 6 embers flies', () => {
    const w = quiet();
    const d = makeEnemy('toxicDrum', 180, 330);
    d.fireCd = 0;
    w.enemies.push(d);
    step(w, 0.05, idle);
    expect(d.tele).toBeDefined();
    expect(w.enemyShots).toHaveLength(0);
    run(w, 0.7);
    expect(w.enemyShots).toHaveLength(0);
    run(w, 0.2);
    expect(w.enemyShots).toHaveLength(6);
    expect(d.tele).toBeUndefined();
  });

  it('jelly bag shoots an aimed fan of 3, the oil rig spits slicks, enemy sparks are the small ones', () => {
    const w = quiet();
    const j = makeEnemy('jellyBag', 180, 300);
    j.fireCd = 0;
    w.enemies.push(j);
    step(w, 0.05, idle);
    expect(w.enemyShots).toHaveLength(3);
    expect(ENEMY_DEFS.oilRig.spawns).toBe('oilSlick');
    expect(shotRadius('ocean')).toBe(shotRadius('forest'));
  });

  it('the current turns from section 4 on: things drift sideways', () => {
    const early = quiet({}, 'rainCloud', 1);
    const late = quiet({}, 'rainCloud', 4);
    for (const w of [early, late]) {
      w.enemies.push(makeEnemy('oilSlick', 180, 500));
      w.time = Math.PI / 0.8; // sin(0.4 t) = 1
    }
    run(early, 1);
    run(late, 1);
    expect(early.enemies[0].baseX).toBe(180);
    expect(Math.abs(late.enemies[0].baseX - 180)).toBeGreaterThan(OCEAN_DRIFT * 0.3);
  });
});

describe('the sections (plan 06 §5)', () => {
  it('every section has spawns within its length, animals in every one, the first in S1..S4', () => {
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const s = buildSection(n, 'ocean');
      expect(s.length).toBeGreaterThan(30);
      expect(Math.max(...s.map((x) => x.t))).toBeLessThan(SECTION_LENGTHS[n - 1] - SPAWN_STOP);
      expect(s.some((x) => ANIMALS.includes(x.kind))).toBe(true);
    }
    const kinds = (n: number) => new Set(buildSection(n, 'ocean').map((x) => x.kind));
    expect(kinds(1).has('fish')).toBe(true);
    expect(kinds(1).has('toxicDrum')).toBe(false);
    expect(kinds(2).has('gull')).toBe(true);
    expect(kinds(2).has('toxicDrum')).toBe(true);
    expect(kinds(2).has('plasticIslet')).toBe(true);
    expect(kinds(3).has('oilRig')).toBe(true);
    expect(kinds(3).has('turtle')).toBe(true);
    expect(kinds(4).has('dolphin')).toBe(true);
    expect(buildSection(4, 'ocean').filter((x) => x.kind === 'plasticIslet')).toHaveLength(2);
    const animalShare = (n: number) => buildSection(n, 'ocean').filter((x) => ANIMALS.includes(x.kind)).length / buildSection(n, 'ocean').length;
    expect(animalShare(1)).toBeGreaterThan(0.2);
    expect(animalShare(1)).toBeGreaterThan(animalShare(5));
  });
});

describe('Garbage Maelstrom (plan 06 §6)', () => {
  const boss = (levels: Levels = {}, avatar: 'rainCloud' | 'swirlCloud' = 'rainCloud') => {
    const w = createBossWorld(levels, 0, 0, avatar, 'ocean');
    w.fireCooldown = 99;
    w.invulnerable = 999;
    w.rand = () => 0.99;
    return w;
  };

  it('is a maelstrom with three orbiting knots, the eye covered at first', () => {
    const w = boss();
    const b = w.boss!;
    expect(b.kind).toBe('maelstrom');
    expect(b.core.hp).toBe(MAELSTROM_HP);
    expect(MAELSTROM_HP).toBe(3 * KNOT_HP + EYE_HP);
    expect(bossZones(b)).toHaveLength(3);
    expect(maelstromVeil(b)).not.toBeNull();
    expect(bossLid(b)).not.toBeNull();
    const before = knots(b).map((k) => [k.x, k.y]);
    run(w, 2);
    const after = knots(b).map((k) => [k.x, k.y]);
    expect(after[0]).not.toEqual(before[0]);
    // they stay on the orbit around the centre
    for (const k of knots(b)) expect(Math.hypot(k.x - CENTRE.x, (k.y - CENTRE.y) / 0.8)).toBeCloseTo(92, 0);
  });

  it('phase 1: the knots throw embers; phase 2: the spiral reverses and oil rises; phase 3: the eye opens', () => {
    const w = boss();
    const b = w.boss!;
    run(w, 3);
    expect(w.enemyShots.length).toBeGreaterThan(0);
    expect(b.phase).toBe(0);
    const spin1 = b.mael!.angle;
    run(w, 1);
    expect(b.mael!.angle).toBeGreaterThan(spin1); // clockwise
    knots(b)[0].hp = 0;
    run(w, 6.5);
    expect(b.phase).toBe(1);
    expect(w.enemies.some((e) => e.kind === 'oilSlick')).toBe(true);
    const spin2 = b.mael!.angle;
    run(w, 1);
    expect(b.mael!.angle).toBeLessThan(spin2); // reversed
    expect(eyeOpen(b)).toBe(false);
    knots(b)[1].hp = 0;
    run(w, 1);
    expect(b.phase).toBe(2);
    expect(eyeOpen(b)).toBe(true);
    expect(maelstromVeil(b)).toBeNull();
    expect(bossZones(b).some((z) => z.part === eyePart(b))).toBe(true);
    w.enemyShots = [];
    run(w, 6);
    expect(w.enemyShots.length).toBeGreaterThan(0);
  });

  it('is won by knots first, the eye last; the eye cannot be hurt before', () => {
    const w = boss();
    const b = w.boss!;
    const eye = eyePart(b);
    w.shots.push({ x: eye.x, y: eye.y, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(eye.hp).toBe(EYE_HP);
    for (const k of knots(b)) damageBoss(b, { x: k.x, y: k.y, r: k.r, part: k }, KNOT_HP);
    expect(knotsDown(b)).toBe(3);
    expect(b.core.hp).toBe(EYE_HP);
    expect(w.status).toBe('playing');
    damageBoss(b, { x: eye.x, y: eye.y, r: eye.r, part: eye }, EYE_HP);
    run(w, 4);
    expect(w.status).toBe('won');
    expect(setBossHealth).toBeDefined();
    expect(stepBoss).toBeDefined();
  });

  it('every pattern leaves lanes: the cloud can sit still at the edge for the whole fight start', () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'ocean');
    w.fireCooldown = 99;
    w.rand = () => 0.99;
    w.player.x = 20;
    w.player.y = 60;
    run(w, 12);
    expect(w.status).toBe('playing');
  });
});

describe('Wirbelwolke (plan 06 §8)', () => {
  const swirl = (levels: Levels = {}) => {
    const w = createWorld([], levels, 0, 1, 0, 'swirlCloud', 'ocean');
    w.length = Infinity;
    w.invulnerable = 999;
    w.rand = () => 0.99;
    return w;
  };

  it('fires no drops but a ring every 0.54 s (0.6 before 2026-12-09) that grows from 10 to 30 and sinks', () => {
    const w = swirl();
    run(w, 1.3);
    expect(w.shots).toHaveLength(0);
    expect(w.rings.length).toBeGreaterThanOrEqual(2);
    expect(RING_INTERVAL_FACTOR * 0.15).toBeCloseTo(0.54, 2);
    const r = w.rings[0];
    expect(ringRadius(w, 0)).toBe(10);
    expect(ringRadius(w, RING_LIFE)).toBe(30);
    const y = r.y;
    run(w, 0.2);
    expect(r.y).toBeGreaterThan(y);
    run(w, 3);
    expect(w.rings.every((x) => x.age < RING_LIFE)).toBe(true);
  });

  it('hurts what is inside a ring every 0.25 s and herds small enemies to its centre', () => {
    const w = swirl();
    w.fireCooldown = 99;
    w.rings.push({ x: 180, y: 300, age: 1 });
    const small = makeEnemy('microplastic', 195, 300);
    const big = makeEnemy('toxicDrum', 205, 300);
    small.baseX = 195;
    big.baseX = 205;
    big.hp = 600;
    w.enemies.push(small, big);
    w.stats.damage = 10;
    run(w, 0.3);
    expect(big.hp).toBeLessThan(600);
    expect(Math.abs(big.baseX - 205)).toBeLessThan(1); // big ones are not pulled
    expect(Math.abs(small.baseX - 180)).toBeLessThan(15);
  });

  it('does not pull or stop enemy shots', () => {
    const w = swirl();
    w.fireCooldown = 99;
    w.rings.push({ x: 180, y: 300, age: 1 });
    w.enemyShots.push({ x: 190, y: 300, vx: 0, vy: 50, r: 5 });
    step(w, 0.1, idle);
    expect(w.enemyShots[0].x).toBe(190);
    expect(w.enemyShots).toHaveLength(1);
  });

  it('Wasserhose: a funnel hurts everything below the cloud, throws small enemies out, rings fire twice as fast', () => {
    const w = swirl();
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(true);
    w.fireCooldown = 99;
    const inside = makeEnemy('toxicDrum', w.player.x + 10, 300);
    inside.baseX = inside.x;
    inside.hp = 600;
    const outside = makeEnemy('toxicDrum', w.player.x + FUNNEL_HALF + 60, 300);
    outside.baseX = outside.x;
    outside.hp = 600;
    const small = makeEnemy('microplastic', w.player.x + 5, 300);
    small.baseX = small.x;
    w.enemies.push(inside, outside, small);
    run(w, 1);
    expect(inside.hp).toBeLessThan(600 - 20); // about 3 hits per second
    expect(outside.hp).toBe(600);
    expect(Math.abs(small.baseX - w.player.x)).toBeGreaterThan(FUNNEL_HALF);
    const w2 = swirl();
    w2.special.charge = 1;
    activateSpecial(w2);
    expect(w2.stats.specialDuration).toBe(4);
    w2.fireCooldown = 0;
    step(w2, 0.001, idle);
    expect(w2.fireCooldown).toBeCloseTo((0.15 * RING_INTERVAL_FACTOR) / 2, 2);
  });

  it('cards: Whirlpool enlarges the rings, Sea Spray bursts them into 6 droplets, Eye of the Storm shrinks the hitbox in Wasserhose', () => {
    expect(CARDS.find((c) => c.id === 'whirlpool')).toMatchObject({ avatar: 'swirlCloud', max: 2 });
    expect(CARDS.find((c) => c.id === 'seaSpray')).toMatchObject({ avatar: 'swirlCloud', max: 1 });
    expect(CARDS.find((c) => c.id === 'stormEye')).toMatchObject({ avatar: 'swirlCloud', max: 1 });
    const w = swirl({ whirlpool: 1 });
    expect(ringRadius(w, 0)).toBeCloseTo(12.5);
    expect(ringRadius(swirl({ whirlpool: 2 }), 0)).toBeCloseTo(15);
    const s = swirl({ seaSpray: 1 });
    s.fireCooldown = 99;
    s.rings.push({ x: 180, y: 200, age: RING_LIFE - 0.01 });
    step(s, 0.05, idle);
    expect(s.shots.filter((x) => x.kind === 'mist')).toHaveLength(6);
    const e = swirl({ stormEye: 1 });
    e.player.r = 20;
    const far = 30; // inside the normal hitbox (20 + 12 wide), outside the smaller one
    expect(hitsPlayer(e, e.player.x + far, e.player.y, 12)).toBe(true);
    e.special.charge = 1;
    activateSpecial(e);
    expect(hitsPlayer(e, e.player.x + far, e.player.y, 12)).toBe(false);
    expect(applyCard).toBeDefined();
  });

  it('Cyclone: rings and Snow Flurry make everything inside a ring wet; Rain Swirl does not apply to it', () => {
    expect(SYNERGIES.cyclone({ snowFlurry: 1 }, 'swirlCloud')).toBe(true);
    expect(SYNERGIES.cyclone({ snowFlurry: 1 }, 'rainCloud')).toBe(false);
    expect(SYNERGIES.rainSwirl({ whirlwind: 1 }, 'swirlCloud')).toBe(false);
    const w = swirl({ snowFlurry: 1 });
    w.fireCooldown = 99;
    w.extraCd = { snowFlurry: 99 };
    w.rings.push({ x: 180, y: 300, age: 1 });
    const e = makeEnemy('toxicDrum', 185, 300);
    w.enemies.push(e);
    run(w, 0.3);
    expect(e.nass).toBeGreaterThan(0);
  });

  it('the swirl cloud can fight the maelstrom with its rings', () => {
    const w = createBossWorld({}, 0, 0, 'swirlCloud', 'ocean');
    w.invulnerable = 999;
    w.rand = () => 0.99;
    w.player.x = CENTRE.x;
    w.player.y = 300;
    // park a ring on a knot
    const k = knots(w.boss!)[0];
    w.fireCooldown = 99;
    w.rings.push({ x: k.x, y: k.y, age: 1.2 });
    const before = k.hp;
    run(w, 0.3);
    expect(k.hp).toBeLessThan(before);
    setBossHealth(w.boss!, 0.5);
    expect(w.boss!.core.hp).toBeCloseTo(MAELSTROM_HP / 2);
  });
});

describe('texts', () => {
  it('all new texts exist in both languages', () => {
    for (const id of ['whirlpool', 'seaSpray', 'stormEye'] as const) {
      expect(en.cards[id].name).toBeTruthy();
      expect(de.cards[id].desc).toBeTruthy();
    }
    expect(de.campaigns.ocean).toBe('Meer');
    expect(de.campaignBosses.ocean).toBe('Der Müll-Mahlstrom');
    expect(en.campaignBosses.ocean).toBe('The Garbage Maelstrom');
    expect(de.noLightningSea).toBe('Kein Blitz über dem Meer voller Tiere');
    expect(en.noLightningSea).toBe('No lightning over a sea full of animals');
    expect(en.swirlCloudUnlocked).toBeTruthy();
    expect(de.locked.swirlCloud).toBeTruthy();
    expect(de.synergies.cyclone).toBe('Wirbelsturm');
  });
});
