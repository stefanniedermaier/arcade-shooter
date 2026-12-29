import { describe, expect, it } from 'vitest';
import { FIELD_W } from './field';
import { ELITE_COINS } from './coins';
import { CARDS, SYNERGIES, offerCards, type Levels } from './cards';
import { CAMPAIGNS, CAMPAIGN_DEFS, playableAvatar } from './campaigns';
import { FUNNEL_HALF, RING_INTERVAL_FACTOR, RING_LIFE, OCEAN_DRIFT, activateSpecial, applyCard, createBossWorld, createWorld, hitsPlayer, ringRadius, step, type World } from './sim';
import { bossLid, bossZones, damageBoss, setBossHealth, stepBoss } from './boss';
import { AIMED_SPEED, DEEP_HP, EYE_HP, HEAL, KNOT_HP, MAELSTROM_HP, CENTRE, OIL_PIECES, OIL_PIECE_HP, PULL_EVERY, PULL_FLOOR, PULL_TIME, RAM, RIDE_DY, SUCK_GAP, SURFACE_APART, SURFACE_WARN, deepKnots, eyeOpen, eyePart, inOil, knots, knotsDown, maelstromPhase, maelstromVeil, pullState, setMaelstromHealth } from './maelstrom';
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
  it('offers the lightning cards too (every card everywhere since 2026-12-20); every cloud may play', () => {
    expect(CAMPAIGNS).toContain('ocean');
    expect(playableAvatar('ocean', 'thundercell')).toBe('thundercell');
    expect(playableAvatar('ocean', 'swirlCloud')).toBe('swirlCloud');
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) for (const c of offerCards({}, Math.random, 3, undefined, 'rainCloud', 1 + (i % 5))) seen.add(c.id);
    expect(seen.has('heatLightning')).toBe(true);
    expect(seen.has('charged')).toBe(true);
  });

  it('unlocks the swirl cloud, which may play every campaign', () => {
    expect(CAMPAIGN_DEFS.ocean.unlocks).toBe('swirlCloud');
    expect(CAMPAIGN_DEFS.city.avatars).toContain('swirlCloud');
    expect(CAMPAIGN_DEFS.mountains.avatars).toContain('swirlCloud');
    expect(CAMPAIGN_DEFS.forest.avatars).toContain('swirlCloud');
    expect(unlock('swirlCloud')).toBe(true);
    expect(loadUnlocked()).toContain('swirlCloud');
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
    expect(MAELSTROM_HP).toBe(3 * KNOT_HP + 2 * DEEP_HP + EYE_HP);
    expect(bossZones(b)).toHaveLength(3);
    expect(bossZones(b).map((z) => z.part)).toEqual(knots(b));
    expect(maelstromVeil(b)).not.toBeNull();
    expect(bossLid(b)).not.toBeNull();
    const before = knots(b).map((k) => [k.x, k.y]);
    run(w, 2);
    const after = knots(b).map((k) => [k.x, k.y]);
    expect(after[0]).not.toEqual(before[0]);
    // they stay on the orbit around the centre
    for (const k of knots(b)) expect(Math.hypot(k.x - CENTRE.x, (k.y - CENTRE.y) / 0.8)).toBeCloseTo(92, 0);
  });

  it('phase 1: knots throw embers; animals ride in front of them and, freed, ram their knot; all three must go', () => {
    const w = boss();
    const b = w.boss!;
    run(w, 3);
    expect(w.enemyShots.length).toBeGreaterThan(0);
    expect(maelstromPhase(b)).toBe(0);
    const spin1 = b.mael!.angle;
    run(w, 1);
    expect(b.mael!.angle).toBeGreaterThan(spin1); // clockwise
    // a rider sits in front of its knot and moves with it
    const r = b.mael!.riders[0];
    expect(r).toBeDefined();
    expect(ANIMALS).toContain(r.e.kind);
    run(w, 0.5);
    expect(r.e.x).toBeCloseTo(r.knot.x, 5);
    expect(r.e.y).toBeCloseTo(r.knot.y + RIDE_DY, 5);
    // freed: the knot loses a tenth and stops throwing for a while
    const hp = r.knot.hp;
    while (r.e.hp > 0) {
      w.shots.push(drop(r.e.x, r.e.y));
      step(w, 0.001, idle);
    }
    expect(r.e.end).toBe('saved');
    expect(r.knot.hp).toBeCloseTo(hp - KNOT_HP * RAM, 0);
    expect(r.knot.stun).toBeGreaterThan(0);
    // two knots down are not enough any more
    knots(b)[0].hp = 0;
    knots(b)[1].hp = 0;
    run(w, 1);
    expect(maelstromPhase(b)).toBe(0);
    expect(eyeOpen(b)).toBe(false);
  });

  it('phase 2: the spiral reverses, new knots come up where bubbles show, dive in turn, and oil rings rise', () => {
    const w = boss();
    const b = w.boss!;
    for (const k of knots(b)) k.hp = 0;
    step(w, 0.05, idle);
    expect(maelstromPhase(b)).toBe(1);
    // nothing to hit until the first deep knot is up
    expect(bossZones(b)).toHaveLength(0);
    const spin = b.mael!.angle;
    run(w, 0.5);
    expect(b.mael!.angle).toBeLessThan(spin); // reversed
    const [d1, d2] = deepKnots(b);
    run(w, 0.5);
    expect(d1.up).toBe(false);
    expect(d1.under).toBeLessThanOrEqual(SURFACE_WARN + 0.05); // bubbles show
    w.enemyShots = [];
    run(w, 1);
    expect(d1.up).toBe(true);
    expect(w.enemyShots.length).toBeGreaterThan(0); // a ring as it comes up
    expect(bossZones(b).map((z) => z.part)).toEqual([d1]);
    run(w, 3);
    expect(d2.up).toBe(true);
    // oil rings: two gaps of two pieces, drops wash a piece away
    expect(b.mael!.oil.length).toBeGreaterThan(0);
    const o = b.mael!.oil[0];
    expect(o.pieces.filter((p) => p === 0)).toHaveLength(4);
    const i = o.pieces.findIndex((p) => p > 0);
    const a = Math.PI + ((i + 0.5) * Math.PI) / OIL_PIECES;
    for (let n = 0; n < OIL_PIECE_HP; n++) {
      const s = drop(CENTRE.x + Math.cos(a) * o.r, CENTRE.y + Math.sin(a) * o.r);
      w.shots.push(s);
      step(w, 0.001, idle);
    }
    expect(o.pieces[i]).toBe(0);
    // the cloud inside a closed piece is hit; in a gap it is not
    const j = o.pieces.findIndex((p) => p > 0);
    const aj = Math.PI + ((j + 0.5) * Math.PI) / OIL_PIECES;
    expect(inOil(b, CENTRE.x + Math.cos(aj) * o.r, CENTRE.y + Math.sin(aj) * o.r, 0)).toBe(true);
    const g = o.pieces.findIndex((p) => p === 0);
    const ag = Math.PI + ((g + 0.5) * Math.PI) / OIL_PIECES;
    expect(inOil(b, CENTRE.x + Math.cos(ag) * o.r, CENTRE.y + Math.sin(ag) * o.r, 0)).toBe(false);
    // one knot dives only while the other is up: there is always a target
    run(w, 6);
    expect(deepKnots(b).filter((k) => k.up).length).toBeGreaterThanOrEqual(1);
    expect(bossZones(b).length).toBeGreaterThanOrEqual(1);
  });

  it('phase 2: a knot never comes up where the other one is up or its bubbles show', () => {
    for (const r of [0, 0.25, 0.5, 0.75, 0.99]) {
      const w = boss();
      let seed = r;
      w.rand = () => (seed = (seed * 9301 + 0.4927) % 1);
      const b = w.boss!;
      for (const k of knots(b)) k.hp = 0;
      let checked = 0;
      for (let t = 0; t < 40; t += 0.05) {
        step(w, 0.05, idle);
        const shown = deepKnots(b).filter((k) => k.hp > 0 && (k.up || (k.under ?? Infinity) <= SURFACE_WARN));
        if (shown.length < 2) continue;
        const d = Math.abs(Math.atan2(Math.sin(shown[0].off - shown[1].off), Math.cos(shown[0].off - shown[1].off)));
        expect(d).toBeGreaterThanOrEqual(SURFACE_APART - 1e-9);
        checked++;
      }
      expect(checked).toBeGreaterThan(0);
    }
  });

  it('phase 3: the eye opens, fires a double spiral, pulls the cloud and breathes out a ring', () => {
    const w = boss();
    const b = w.boss!;
    for (const k of [...knots(b), ...deepKnots(b)]) k.hp = 0;
    step(w, 0.05, idle);
    expect(maelstromPhase(b)).toBe(2);
    expect(eyeOpen(b)).toBe(true);
    expect(maelstromVeil(b)).toBeNull();
    expect(bossZones(b).map((z) => z.part)).toEqual([eyePart(b)]);
    w.enemyShots = [];
    run(w, 1.5);
    expect(w.enemyShots.length).toBeGreaterThan(0);
    // the pull draws the cloud towards the eye, but never into the bottom third
    w.player.x = 40;
    w.player.y = 300;
    const t0 = b.mael!.pullT;
    run(w, PULL_EVERY - PULL_TIME - t0 + 0.5);
    expect(pullState(b).pull).toBe(true);
    const x0 = w.player.x;
    run(w, 1);
    expect(w.player.x).toBeGreaterThan(x0);
    expect(w.player.y).toBeLessThanOrEqual(PULL_FLOOR);
    // drops bend into the eye while it pulls
    const s = drop(40, 300);
    s.vy = -200;
    w.shots.push(s);
    step(w, 0.05, idle);
    expect(s.vx).toBeGreaterThan(0);
    w.enemyShots = [];
    run(w, 1.6);
    expect(pullState(b).pull).toBe(false);
    expect(w.enemyShots.length).toBeGreaterThan(2); // the breath
  });

  it('phase 3: animals come in from the sides and are sucked in; each one heals the eye and sets off a volley', () => {
    const w = boss();
    const b = w.boss!;
    for (const k of [...knots(b), ...deepKnots(b)]) k.hp = 0;
    const eye = eyePart(b);
    eye.hp = EYE_HP / 2;
    run(w, 2.1);
    const s = b.mael!.suckers[0];
    expect(s).toBeDefined();
    expect(Math.abs(s.e.x - CENTRE.x)).toBeGreaterThan(140); // at a side
    const hp = eye.hp;
    w.enemyShots = [];
    for (let t = 0; t < 12 && s.e.hp > 0; t += 0.05) step(w, 0.05, idle);
    expect(s.e.hp).toBe(0);
    expect(s.e.end).toBeUndefined();
    expect(eye.hp).toBeCloseTo(hp + EYE_HP * HEAL, 0);
    expect(w.enemyShots.length).toBeGreaterThan(4);
    // freed in time it swims off, and the eye gains nothing
    run(w, SUCK_GAP);
    const s2 = b.mael!.suckers[0];
    const hp2 = eye.hp;
    while (s2.e.hp > 0) {
      w.shots.push(drop(s2.e.x, s2.e.y));
      step(w, 0.001, idle);
    }
    expect(s2.e.end).toBe('saved');
    run(w, 1);
    expect(eye.hp).toBeLessThanOrEqual(hp2);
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
    for (const k of deepKnots(b)) damageBoss(b, { x: k.x, y: k.y, r: k.r, part: k }, DEEP_HP);
    expect(b.core.hp).toBe(EYE_HP);
    expect(w.status).toBe('playing');
    damageBoss(b, { x: eye.x, y: eye.y, r: eye.r, part: eye }, EYE_HP);
    run(w, 4);
    expect(w.status).toBe('won');
    expect(setBossHealth).toBeDefined();
    expect(stepBoss).toBeDefined();
  });

  it('aims at the cloud: standing still gets hit in every phase, at the edge too (owner, 2026-12-26)', () => {
    for (const hard of [false, true]) for (const share of [1, 0.55, 0.2]) for (const x of [20, FIELD_W / 2]) {
      const w = createBossWorld({}, 0, 0, 'rainCloud', 'ocean', 0, hard);
      setMaelstromHealth(w.boss!, share);
      w.player.x = x;
      w.player.y = 60;
      for (let t = 0; t < 15; t += 0.05) {
        w.fireCooldown = 99;
        step(w, 0.05, idle);
      }
      expect(w.status, `hard ${hard}, from ${share}, x ${x}`).toBe('dead');
    }
  });

  it('on "Schwer" each knot aims two shots instead of one, and the eye fans more often', () => {
    const aimed = (hard: boolean, share: number) => {
      const w = createBossWorld({}, 0, 0, 'rainCloud', 'ocean', 0, hard);
      setMaelstromHealth(w.boss!, share);
      const seen = new Set<object>();
      let n = 0;
      for (let t = 0; t < 12; t += 1 / 60) {
        w.fireCooldown = 99;
        w.invulnerable = 999;
        step(w, 1 / 60, idle);
        for (const s of w.enemyShots) if (!seen.has(s)) {
          seen.add(s);
          if (Math.abs(Math.hypot(s.vx, s.vy) - AIMED_SPEED) < 1) n++;
        }
      }
      return n;
    };
    for (const share of [1, 0.55, 0.2]) expect(aimed(true, share)).toBeGreaterThan(aimed(false, share) * 1.4);
  });

  it('still leaves lanes on "Schwer": a cloud that looks 0.8 s ahead gets through every phase', () => {
    const dirs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
    for (const share of [1, 0.55, 0.2]) {
      const w = createBossWorld({}, 0, 0, 'rainCloud', 'ocean', 0, true);
      setMaelstromHealth(w.boss!, share);
      let q = 991;
      const rand = () => (q = (q * 16807) % 2147483647) / 2147483647;
      let dir = dirs[0];
      for (let i = 0; i < 15 * 60; i++) {
        if (i % 8 === 0) {
          let best = -Infinity;
          for (const d of dirs) {
            const ahead = structuredClone({ ...w, rand: undefined }) as unknown as World;
            ahead.rand = () => 0.5;
            let k = 0;
            for (; k < 24 && ahead.status === 'playing'; k++) step(ahead, 1 / 30, k < 8 ? { dx: (d[0] * 230) / 30, dy: (d[1] * 230) / 30 } : idle);
            const score = k * 100 - Math.hypot(ahead.player.x - FIELD_W / 2, ahead.player.y - 110) * 0.02;
            if (score > best) {
              best = score;
              dir = d;
            }
          }
        }
        w.rand = rand;
        step(w, 1 / 60, { dx: (dir[0] * 230) / 60, dy: (dir[1] * 230) / 60 });
      }
      expect(w.status, `from ${share}`).toBe('playing');
    }
  }, 30000);
});

describe('Wirbelwolke (plan 06 §8)', () => {
  const swirl = (levels: Levels = {}) => {
    const w = createWorld([], levels, 0, 1, 0, 'swirlCloud', 'ocean');
    w.length = Infinity;
    w.invulnerable = 999;
    w.rand = () => 0.99;
    return w;
  };

  it('a ring hurts at most two different enemies, one more per level of Strudel; a mid-boss always (owner, 2026-12-29)', () => {
    const hurtBy = (levels: Levels, mid = false) => {
      const w = swirl(levels);
      w.fireCooldown = 99;
      w.rings.push({ x: 180, y: 200, age: 1 });
      const foes = [0, 1, 2, 3, 4].map((i) => {
        const e = makeEnemy('oilDrop', 180 + (i - 2) * 6, 230 + i * 12);
        e.hp = 1e6;
        e.fireCd = 1e6;
        if (mid && i === 4) e.mid = true;
        return e;
      });
      w.enemies.push(...foes);
      const at = foes.map((e) => ({ x: e.x, y: e.y }));
      for (let t = 0; t < 1.4; t += 1 / 60) {
        w.fireCooldown = 99;
        foes.forEach((e, i) => { e.x = e.baseX = at[i].x; e.y = at[i].y; });
        step(w, 1 / 60, { dx: 0, dy: 0 });
      }
      return foes.map((e) => e.hp < 1e6);
    };
    expect(hurtBy({}).filter(Boolean)).toHaveLength(2);
    expect(hurtBy({ whirlpool: 1 }).filter(Boolean)).toHaveLength(3);
    expect(hurtBy({ whirlpool: 2 }).filter(Boolean)).toHaveLength(4);
    const mid = hurtBy({}, true);
    expect(mid[4]).toBe(true);
    expect(mid.filter(Boolean)).toHaveLength(3);
  });

  it('fires no drops but a ring every 0.27 s (0.54 before 2026-12-11, 0.6 before 2026-12-09) that grows from 10 to 30 and sinks', () => {
    const w = swirl();
    run(w, 1.3);
    expect(w.shots).toHaveLength(0);
    expect(w.rings.length).toBeGreaterThanOrEqual(2);
    expect(RING_INTERVAL_FACTOR * 0.15).toBeCloseTo(0.27, 2);
    const r = w.rings[0];
    expect(ringRadius(w, 0)).toBe(10);
    expect(ringRadius(w, RING_LIFE)).toBe(30);
    const y = r.y;
    run(w, 0.2);
    expect(r.y).toBeGreaterThan(y);
    run(w, 3);
    expect(w.rings.every((x) => x.age < RING_LIFE)).toBe(true);
  });

  it('a new ring hurts at once, and no distance below the cloud is skipped (owner, 2026-12-14: no effect up close)', () => {
    const w = swirl();
    w.fireCooldown = 99;
    w.rings.push({ x: w.player.x, y: w.player.y + 12, age: 0 });
    const e = makeEnemy('microplastic', w.player.x, w.player.y + 20);
    e.hp = 1e6;
    w.enemies.push(e);
    step(w, 0.02, idle);
    expect(e.hp).toBeLessThan(1e6);
    // a small enemy that stands still, anywhere from right below the cloud down to 120 units, takes as much from the rings
    const taken: number[] = [];
    for (let dy = 15; dy <= 120; dy += 5) {
      const v = swirl();
      const t = makeEnemy('microplastic', v.player.x, v.player.y + dy);
      t.r = 9;
      t.hp = 1e6;
      v.enemies.push(t);
      for (let s = 0; s < 4; s += 0.02) {
        t.x = t.baseX = v.player.x;
        t.y = v.player.y + dy;
        step(v, 0.02, idle);
      }
      taken.push(1e6 - t.hp);
    }
    expect(Math.min(...taken)).toBeGreaterThan(0.85 * Math.max(...taken));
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

  it('Snow Swirl: the rings catch snowflakes and sling them round; Rain Swirl needs Drizzle Veil', () => {
    expect(SYNERGIES.snowSwirl({ snowFlurry: 1 }, 'swirlCloud')).toBe(true);
    expect(SYNERGIES.snowSwirl({ snowFlurry: 1 }, 'rainCloud')).toBe(false);
    expect(SYNERGIES.rainSwirl({ whirlwind: 1 }, 'swirlCloud')).toBe(false);
    expect(SYNERGIES.rainSwirl({ drizzleVeil: 1 }, 'swirlCloud')).toBe(true);
    const w = swirl({ snowFlurry: 1 });
    w.fireCooldown = 99;
    w.extraCd = { snowFlurry: 99 };
    w.rings.push({ x: 180, y: 300, age: 1 });
    w.shots.push({ x: 185, y: 300, vx: 0, vy: 150, r: 4, dmg: 5, pierce: 0, hit: new Set(), kind: 'flake', life: 2, wet: true });
    run(w, 0.02);
    const flake = w.shots.find((s) => s.kind === 'flake')!;
    expect(flake.flung).toBe(true);
    expect(flake.life).toBeGreaterThan(2.5);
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
    expect(en.swirlCloudUnlocked).toBeTruthy();
    expect(de.locked.swirlCloud).toBeTruthy();
    expect(de.synergies.snowSwirl.name).toBe('Schneewirbel');
  });
});
