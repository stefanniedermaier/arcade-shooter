import { describe, expect, it } from 'vitest';
import { CARDS, canTake, cardsFor, needsStart, offerCards, PAIR_IDS, pairsOf, projectileSlots, startOffer, starters, synergiesOf, usedSlots, type CardId, type Levels } from './cards';
import { loaded } from './extras';
import { FLOCK, FLOCK_PACE, bellwether, flockPace, herdOf, pickGuests, tuftAlpha, tuftOf } from './flock';
import { FIELD_W } from './field';
import { newRun, validateRun } from './modes';
import { sell, swappable } from './shop';
import { activateSpecial, createBossWorld, createMidWorld, createWorld, extraFrom, lv, step, synergy, type World } from './sim';
import { makeEnemy } from './spawn';

const DT = 1 / 60;
const STILL = { dx: 0, dy: 0 };
const card = (id: CardId) => CARDS.find((c) => c.id === id)!;
function herd(levels: Levels = { heatLightning: 1, hailShower: 1 }): World {
  const w = createWorld([], levels, 0, 1, 0, 'flockCloud', 'city');
  w.invulnerable = 1e9;
  w.length = Infinity;
  return w;
}
const run = (w: World, secs: number, input = STILL) => { for (let t = 0; t < secs; t += DT) step(w, DT, input); };

describe('Herdentrieb: two guests', () => {
  it('picks two other extras, each a partner of one that is there, never the Windhose', () => {
    const ids = herdOf(Object.fromEntries(cardsFor('flockCloud').filter((c) => c.projectile).map((c) => [c.id, 1])));
    for (const a of ids) for (const b of ids) for (const r of [0, 0.5, 0.999]) {
      const guests = pickGuests({ [a]: 1, [b]: 1 }, () => r);
      expect(new Set([a, b, ...guests]).size).toBe(a === b ? 3 : 4);
      expect(guests).not.toContain('whirlwind');
      const all = new Set([a, b, ...guests]);
      for (const g of guests) expect(pairsOf('flockCloud').some(({ cards }) => cards.includes(g) && cards.every((c) => all.has(c))), `${a}+${b}: ${g}`).toBe(true);
    }
  });
  it('fire with their synergies while the special runs, and leave no card behind', () => {
    const w = herd({ heatLightning: 1, hailShower: 1 });
    w.rand = () => 0;
    w.special.charge = 1;
    const before = { ...w.levels };
    expect(activateSpecial(w)).toBe(true);
    expect(w.guests).toHaveLength(FLOCK.guests);
    const guests = [...w.guests];
    run(w, 1);
    expect(w.tufts).toHaveLength(4);
    for (const id of guests) {
      expect(lv(w, id)).toBe(1);
      expect(tuftAlpha(w, tuftOf(w, id)!)).toBe(1);
    }
    expect(PAIR_IDS.filter((id) => synergy(w, id)).length).toBeGreaterThanOrEqual(FLOCK.guests);
    expect(w.levels).toEqual(before);
    run(w, 4);
    expect(w.guests).toEqual([]);
    expect(w.tufts.map((t) => t.id)).toEqual(['heatLightning', 'hailShower']);
    expect(PAIR_IDS.some((id) => synergy(w, id))).toBe(false);
  });
  it('a pour or a beam of a guest ends with it', () => {
    for (const id of ['pouchPour', 'sunBehind', 'lightCurtain'] as const) {
      const w = herd();
      w.special.charge = 1;
      activateSpecial(w);
      w.guests = [id, 'rustShower'];
      run(w, 5);
      expect(w.beam, id).toBeNull();
      expect(w.extra.pouch.left, id).toBe(0);
      expect(lv(w, id)).toBe(0);
    }
  });
});

describe('Schäfchenwolke: the herd', () => {
  it('fires faster at a boss and a mid-boss, where its spread-out shots miss more', () => {
    const levels: Levels = { hailShower: 1, heatLightning: 2 };
    const wave = flockPace(herd(levels), 'hailShower');
    expect(flockPace(createBossWorld(levels, 0, 0, 'flockCloud', 'city'), 'hailShower')).toBeCloseTo(wave * FLOCK.boss);
    const mid = createMidWorld(levels, 0, 0, 'flockCloud', 'city');
    for (let t = 0; t < 10 && !mid.mid; t += DT) step(mid, DT, STILL);
    expect(mid.mid).not.toBeNull();
    expect(flockPace(mid, 'hailShower')).toBeCloseTo(wave * FLOCK.boss);
  });

  it('has no attack without extras, and one small cloud for each of them', () => {
    const none = herd({});
    run(none, 3);
    expect(none.shots).toEqual([]);
    expect(none.tufts).toEqual([]);
    const w = herd({ hailShower: 1, heatLightning: 2 });
    run(w, 1);
    expect(w.tufts.map((t) => t.id)).toEqual(['hailShower', 'heatLightning']);
  });
  it('lets each extra start at its small cloud; other clouds start them at their own middle', () => {
    const w = herd({ rustShower: 1, hailShower: 1 });
    run(w, 1);
    const [a, b] = w.tufts;
    expect(a.x).toBeCloseTo(w.player.x - FLOCK.gap, 0);
    expect(b.x).toBeCloseTo(w.player.x + FLOCK.gap, 0);
    expect(extraFrom(w, 'rustShower').x).toBe(a.x);
    const rust = w.shots.find((s) => s.kind === 'rust');
    expect(Math.abs((rust?.x ?? 0) - a.x)).toBeLessThan(1);
    const rain = createWorld([], { rustShower: 1 }, 0, 1, 0, 'rainCloud', 'city');
    expect(extraFrom(rain, 'rustShower')).toBe(rain.player);
  });
  it('follows the big cloud a moment later and stays on the field', () => {
    const w = herd({ rustShower: 1, hailShower: 1, dryShower: 1, acidShower: 1 });
    run(w, 1);
    for (let i = 0; i < 6; i++) step(w, DT, { dx: -20, dy: 0 });
    expect(w.tufts[1].x - w.player.x).toBeGreaterThan(FLOCK.gap);
    for (let i = 0; i < 90; i++) step(w, DT, { dx: -20, dy: 0 });
    for (const t of w.tufts) expect(t.x).toBeGreaterThanOrEqual(FLOCK.edge - 0.01);
  });
  it('is hit only at the big cloud', () => {
    const w = herd();
    run(w, 1);
    w.invulnerable = 0;
    w.enemyShots.push({ x: w.tufts[0].x, y: w.tufts[0].y, vx: 0, vy: 0, r: 4 });
    step(w, DT, STILL);
    expect(w.status).toBe('playing');
  });
  it('shows how far an extra is loaded', () => {
    const w = herd({ rustShower: 1, drizzleVeil: 1 });
    run(w, 0.45);
    expect(loaded(w, 'rustShower')).toBeLessThan(0.3);
    expect(loaded(w, 'drizzleVeil')).toBe(1);
  });
  it('knows a pace for every extra it can carry', () => {
    for (const c of cardsFor('flockCloud').filter((k) => k.projectile)) expect(FLOCK_PACE[c.id], c.id).toBeGreaterThan(0);
  });
});

describe('Schäfchenwolke: special and cards', () => {
  it('spreads over the whole width and fires twice as fast during Herdentrieb', () => {
    const w = herd({ rustShower: 1, hailShower: 1, dryShower: 1, acidShower: 1 });
    run(w, 0.5);
    const before = flockPace(w, 'rustShower');
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(true);
    expect(flockPace(w, 'rustShower')).toBeCloseTo(before * FLOCK.stampede);
    run(w, 1.5);
    const xs = w.tufts.map((t) => t.x).sort((a, b) => a - b);
    expect(xs[0]).toBeLessThan(FIELD_W * 0.2);
    expect(xs.at(-1)).toBeGreaterThan(FIELD_W * 0.8);
    // nobody crosses over: who flew on the left stays on the left
    expect(tuftOf(w, 'rustShower')!.x).toBeLessThan(tuftOf(w, 'hailShower')!.x);
  });
  it('Leittier speeds up the extra with the highest level, Dichte Herde all of them', () => {
    const levels: Levels = { hailShower: 1, rustShower: 2, bellwether: 1 };
    expect(bellwether(levels)).toBe('rustShower');
    expect(bellwether({ hailShower: 1, rustShower: 1, bellwether: 1 })).toBe('hailShower');
    const w = herd(levels);
    expect(flockPace(w, 'rustShower')).toBeCloseTo(FLOCK_PACE.rustShower! * FLOCK.bellwether);
    expect(flockPace(w, 'hailShower')).toBeCloseTo(FLOCK_PACE.hailShower!);
    expect(flockPace(herd({ hailShower: 1, tightFlock: 2 }), 'hailShower')).toBeCloseTo(FLOCK_PACE.hailShower! * (1 + 2 * FLOCK.tight));
  });
  it('Weite Weide moves the small clouds apart', () => {
    const w = herd({ hailShower: 1, rustShower: 1, widePasture: 1 });
    run(w, 1);
    expect(w.tufts[1].x - w.player.x).toBeCloseTo(FLOCK.gap * FLOCK.wide, 0);
  });
  it('Wollknäuel catches one small shot per small cloud, again after a while', () => {
    const w = herd({ lightCurtain: 1, rustShower: 1, ballOfWool: 1 });
    run(w, 1);
    const shoot = () => w.enemyShots.push({ x: w.tufts[0].x, y: w.tufts[0].y, vx: 0, vy: 0, r: 4, from: 'smogPuff' });
    shoot();
    step(w, DT, STILL);
    expect(w.enemyShots.filter((s) => s.r > 0)).toHaveLength(0);
    shoot();
    step(w, DT, STILL);
    expect(w.enemyShots.filter((s) => s.r > 0)).toHaveLength(1);
    expect(w.tufts[1].wool).toBe(0);
    run(w, FLOCK.wool);
    expect(w.enemyShots.filter((s) => s.r > 0)).toHaveLength(0);
  });
  it('hurts enemies below the herd with every extra', () => {
    for (const c of cardsFor('flockCloud').filter((k) => k.projectile)) {
      const w = herd({ [c.id]: 1 });
      const e = makeEnemy('oilDrop', w.player.x, w.player.y + 60);
      e.hp = 1e6;
      e.fireCd = 1e9;
      w.enemies.push(e);
      for (let i = 0; i < 600; i++) {
        step(w, DT, STILL);
        const t = tuftOf(w, c.id)!;
        e.x = e.baseX = t.x;
        e.y = t.y + 60;
      }
      expect(e.hp, c.id).toBeLessThan(1e6);
    }
  });
});

describe('Schäfchenwolke: places and the start', () => {
  it('has four places, and offers Großwetterlage only once they are taken', () => {
    const three: Levels = { hailShower: 1, rustShower: 1, dryShower: 1 };
    const four: Levels = { ...three, acidShower: 1 };
    expect(projectileSlots(four, 'flockCloud')).toEqual({ used: 4, max: 4 });
    expect(canTake(card('acidShower'), three, undefined, undefined, 'flockCloud')).toBe(true);
    expect(canTake(card('snowFlurry'), four, undefined, undefined, 'flockCloud')).toBe(false);
    expect(canTake(card('snowFlurry'), { ...four, weatherFront: 1 }, undefined, undefined, 'flockCloud')).toBe(true);
    const seen = (levels: Levels) => Array.from({ length: 300 }, () => offerCards(levels, Math.random, 4, undefined, 'flockCloud')).flat().some((c) => c.id === 'weatherFront');
    expect(seen(three)).toBe(false);
    expect(seen(four)).toBe(true);
    expect(cardsFor('flockCloud').some((c) => c.id === 'weatherFront')).toBe(true);
  });
  it('starts with a choice of four different extras, never the Windhose', () => {
    for (let i = 0; i < 200; i++) {
      const offer = startOffer({});
      expect(new Set(offer.map((c) => c.id)).size).toBe(4);
      expect(offer.every((c) => c.projectile && c.id !== 'whirlwind')).toBe(true);
    }
    expect(needsStart({}, 'flockCloud')).toBe(true);
    expect(needsStart({ hailShower: 1 }, 'flockCloud')).toBe(true);
    expect(needsStart({ hailShower: 1, rustShower: 1 }, 'flockCloud')).toBe(false);
    expect(needsStart({}, 'rainCloud')).toBe(false);
  });
  it('keeps the first two out of the card places, the sale and the swap', () => {
    const levels: Levels = { rustShower: 1, hailShower: 2, fatDrops: 1, dryShower: 1 };
    expect(starters(levels, 'flockCloud')).toEqual(['rustShower', 'hailShower']);
    expect(usedSlots(levels, 'flockCloud')).toBe(2);
    expect(usedSlots(levels)).toBe(4);
    expect(sell(levels, 'hailShower', 0, 'flockCloud')).toBeNull();
    expect(sell(levels, 'dryShower', 0, 'flockCloud')).not.toBeNull();
    const out = swappable(card('compact'), levels, 1000, { slots: 2, run: true, avatar: 'flockCloud' }).map((c) => c.id);
    expect(out.sort()).toEqual(['dryShower', 'fatDrops']);
  });
  it('remembers them in a saved run', () => {
    const r = newRun('tour', 'flockCloud');
    r.levels = { rustShower: 1, hailShower: 2, dryShower: 1 };
    const back = validateRun(JSON.parse(JSON.stringify(r)));
    expect(starters(back!.levels, 'flockCloud')).toEqual(['rustShower', 'hailShower']);
  });
  it('makes its synergies from pairs of extras, all fourteen', () => {
    expect(synergiesOf('flockCloud')).toEqual([]);
    expect(pairsOf('flockCloud').map((p) => p.id)).toEqual(PAIR_IDS);
  });
});
