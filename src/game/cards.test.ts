import { describe, expect, it } from 'vitest';
import { botReference } from './balance';
import { BASE_DAMAGE, BASE_FIRE_INTERVAL, BASE_HITBOX, CARDS, CLOUD_DRAW_SCALE, CLOUD_WIDTH, SHELF_MARGIN, SHELF_MIN_FACTOR, cloudScale, computeStats, offerCards, takeCard, baseDrops, BOLT_INTERVAL_FACTOR, type Levels } from './cards';
import de from '../i18n/de';
import en from '../i18n/en';
import { createWorld, rollDamage, step } from './sim';

const idle = { dx: 0, dy: 0 };

describe('computeStats', () => {
  it('has plain base values without cards', () => {
    const s = computeStats({});
    expect(s.fireInterval).toBe(BASE_FIRE_INTERVAL);
    expect(s.hitbox).toBe(BASE_HITBOX);
    expect(s.drops).toBe(1);
    expect(s.damage).toBe(BASE_DAMAGE);
    expect(s.pierce).toBe(0);
  });

  it('applies the card formulas', () => {
    const s = computeStats({ heavyRain: 1, broadFront: 1, spray: 1, compact: 1, soakedThrough: 2 });
    expect(s.fireInterval).toBeCloseTo(BASE_FIRE_INTERVAL / 1.2);
    expect(s.drops).toBe(4);
    expect(s.damage).toBeCloseTo((BASE_DAMAGE * 1.75) / 4); // 4 drops deal 1.75 drops' worth together
    expect(s.hitbox).toBeCloseTo(BASE_HITBOX * 0.85);
    expect(s.pierce).toBe(2);
  });

  it('storm front trades a bigger hitbox for damage', () => {
    const s = computeStats({ stormFront: 1 });
    expect(s.damage).toBeCloseTo(15);
    expect(s.hitbox).toBeCloseTo(BASE_HITBOX * 1.25);
  });
});

describe('drop front and rain layer', () => {
  it('may be wider than the cloud, and the rain layer always covers it with a margin', () => {
    let widerThanCloud = false;
    for (const broadFront of [0, 1, 2]) {
      for (const spray of [0, 1, 2]) {
        for (const compact of [0, 2]) {
          for (const fatDrops of [0, 3]) {
            const s = computeStats({ broadFront, spray, compact, fatDrops });
            const front = (s.drops - 1) * s.dropSpacing + 2 * s.dropRadius;
            if (front > CLOUD_WIDTH * cloudScale(s.hitbox)) widerThanCloud = true;
            expect(s.shelfWidth).toBeGreaterThanOrEqual(front + 2 * SHELF_MARGIN - 1e-9);
            expect(s.shelfWidth).toBeGreaterThanOrEqual(CLOUD_WIDTH * cloudScale(s.hitbox) * SHELF_MIN_FACTOR - 1e-9);
          }
        }
      }
    }
    expect(widerThanCloud).toBe(true);
  });

  it('starts at one drop and caps at seven; the rain layer grows with the front', () => {
    expect(computeStats({}).drops).toBe(1);
    expect(computeStats({ broadFront: 2, spray: 2 }).drops).toBe(7);
    expect(computeStats({ broadFront: 2, spray: 2, compact: 2 }).shelfWidth).toBeGreaterThan(computeStats({ compact: 2 }).shelfWidth);
  });
});

describe('cloudScale', () => {
  it('draws the cloud in proportion to its hitbox', () => {
    expect(cloudScale(computeStats({}).hitbox)).toBeCloseTo(CLOUD_DRAW_SCALE);
    expect(cloudScale(computeStats({ compact: 2 }).hitbox)).toBeCloseTo(CLOUD_DRAW_SCALE * 0.7225);
    expect(cloudScale(computeStats({ stormFront: 1 }).hitbox)).toBeCloseTo(CLOUD_DRAW_SCALE * 1.25);
  });
});

describe('offerCards', () => {
  it('offers three different cards', () => {
    const o = offerCards({});
    expect(o).toHaveLength(3);
    expect(new Set(o.map((c) => c.id)).size).toBe(3);
  });

  it('never offers a card at its maximum', () => {
    const levels: Levels = {};
    for (const c of CARDS) if (c.id !== 'compact') levels[c.id] = c.max;
    expect(offerCards(levels).map((c) => c.id)).toEqual(['compact']);
  });

  it('weights rarities: a low roll picks common, a high roll the epic', () => {
    expect(offerCards({}, () => 0, 1)[0].rarity).toBe('common');
    expect(offerCards({}, () => 0.999, 1)[0].rarity).toBe('epic');
  });

  it('offers rarities at the stated shares, not by card count (about 70 / 25 / 5 in section 1)', () => {
    const n = 6000;
    const count = { common: 0, rare: 0, epic: 0 };
    for (let i = 0; i < n; i++) count[offerCards({}, Math.random, 1)[0].rarity]++;
    expect(count.common / n).toBeGreaterThan(0.64);
    expect(count.common / n).toBeLessThan(0.76);
    expect(count.epic / n).toBeGreaterThan(0.03);
    expect(count.epic / n).toBeLessThan(0.07);
  });

  it('strong cards are rarer: drop fronts are rare, minor tweaks are common', () => {
    const rarity = (id: string) => CARDS.find((c) => c.id === id)!.rarity;
    expect(rarity('spray')).toBe('rare');
    expect(rarity('broadFront')).toBe('rare');
    expect(rarity('heavyRain')).toBe('common');
  });

  it('takeCard raises the level without mutating', () => {
    const a: Levels = {};
    const b = takeCard(a, 'spray');
    expect(a).toEqual({});
    expect(b.spray).toBe(1);
  });

  it('every card has German and English texts', () => {
    for (const c of CARDS) {
      expect(en.cards[c.id].name).toBeTruthy();
      expect(de.cards[c.id].desc).toBeTruthy();
    }
  });
});

describe('damage rolls', () => {
  it('deal whole hits; the fraction of a hit is the chance of one more', () => {
    const hit = (dmg: number, roll: number) => rollDamage(dmg, () => roll, BASE_DAMAGE);
    expect(hit(10, 0.5)).toBe(10);
    expect(hit(20, 0.99)).toBe(20);
    expect(hit(11, 0.05)).toBe(20);
    expect(hit(11, 0.15)).toBe(10);
    expect(hit(8.5, 0.8)).toBe(10);
    expect(hit(8.5, 0.9)).toBe(0);
  });

  it('roll other damage in single points: mist 2.5 is 2 or 3', () => {
    expect(rollDamage(2.5, () => 0.4)).toBe(3);
    expect(rollDamage(2.5, () => 0.6)).toBe(2);
    expect(rollDamage(16, () => 0)).toBe(16);
  });

  it('keep the average damage, so +10 % damage on drops means +10 % on average', () => {
    for (const dmg of [2.5, 8.5, 11, 13.75, 21]) {
      let sum = 0;
      const n = 1000;
      for (let i = 0; i < n; i++) sum += rollDamage(dmg, () => (i + 0.5) / n, BASE_DAMAGE);
      expect(sum / n).toBeCloseTo(dmg, 1);
    }
  });
});

describe('cards in the simulation', () => {
  it('piercing drops hit a second enemy, plain drops do not', () => {
    for (const pierce of [0, 1]) {
      const w = createWorld([], pierce ? { soakedThrough: 1 } : {});
      w.fireCooldown = 99;
      // two enemies on the same spot: a piercing drop damages both (the second for half: a whole hit, rolled up here), a plain one only the first
      w.rand = () => 0;
      for (let i = 0; i < 2; i++) w.enemies.push({ kind: 'smogPuff', x: 180, y: 150, baseX: 180, hp: 20, r: 17, age: 0, phase: 0, fireCd: 0 });
      w.shots.push({ x: 180, y: 150, vx: 0, vy: 0, r: 3, dmg: 10, pierce: w.stats.pierce, hit: new Set() });
      step(w, 0.001, idle);
      expect(w.enemies.filter((e) => e.hp < 20)).toHaveLength(pierce ? 2 : 1);
    }
  });

  it('Sun Behind is not offered to the thundercell (it pays off through Sunshower, which needs drops) or the aurora cloud', () => {
    let r = 0.1;
    const rand = () => (r = (r * 16807) % 1);
    for (const avatar of ['thundercell', 'auroraCloud'] as const) {
      for (let i = 0; i < 300; i++) expect(offerCards({}, rand, 3, undefined, avatar).map((c) => c.id)).not.toContain('sunBehind');
    }
    expect(offerCards({}, () => 0.999, 60, undefined, 'rainCloud').map((c) => c.id)).toContain('sunBehind');
  });

  it('the rain cloud fires two base drops, every other cloud one; the bolt comes 2.5 drop rhythms apart', () => {
    expect(computeStats({}, baseDrops('rainCloud')).drops).toBe(2);
    expect(computeStats({}, baseDrops('hailCloud')).drops).toBe(1);
    expect(computeStats({ broadFront: 1 }, baseDrops('rainCloud')).drops).toBe(3);
    expect(BOLT_INTERVAL_FACTOR).toBe(2.5);
  });

  it('bigger damage kills a smog puff in one hit', () => {
    // one drop of a single-drop volley (the rain cloud fires two, each worth less)
    const w = botReference(createWorld([], { fatDrops: 3, downdraft: 2 }));
    w.fireCooldown = 99;
    w.enemies.push({ kind: 'smogPuff', x: 180, y: 150, baseX: 180, hp: 20, r: 17, age: 0, phase: 0, fireCd: 0 });
    w.shots.push({ x: 180, y: 150, vx: 0, vy: 0, r: 3, dmg: w.stats.damage, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(w.kills).toBe(1);
  });

  it('a new section keeps cards and kills', () => {
    const w = createWorld([], { heavyRain: 2 }, 7, 3);
    expect(w.kills).toBe(7);
    expect(w.section).toBe(3);
    expect(w.stats.fireInterval).toBeCloseTo(BASE_FIRE_INTERVAL / 1.4);
  });
});

describe('projectile slots', () => {
  it('stop offering new projectile types when two are owned (three with Weather Front)', () => {
    const full: Levels = { snowFlurry: 1, hailShower: 1 };
    const ids = (lv: Levels, avatar: 'rainCloud' | 'thundercell' = 'rainCloud') => new Set(Array.from({ length: 600 }, () => offerCards(lv, Math.random, 3, undefined, avatar)).flat().map((c) => c.id));
    const o = ids(full);
    expect(o.has('whirlwind')).toBe(false);
    expect(o.has('snowFlurry')).toBe(true);
    expect(ids({ ...full, weatherFront: 1 }).has('whirlwind')).toBe(true);
  });

  it('keeps Heat Lightning from the thundercell and Drizzle Veil from the rain cloud', () => {
    const rain = new Set(CARDS.filter((c) => c.not !== 'rainCloud').map((c) => c.id));
    expect(rain.has('drizzleVeil')).toBe(false);
    const all = (avatar: 'rainCloud' | 'thundercell') => new Set(Array.from({ length: 200 }, () => offerCards({}, Math.random, 3, undefined, avatar)).flat().map((c) => c.id));
    expect(all('thundercell').has('heatLightning')).toBe(false);
    expect(all('rainCloud').has('drizzleVeil')).toBe(false);
  });
});
