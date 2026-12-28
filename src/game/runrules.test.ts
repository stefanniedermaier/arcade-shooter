import { describe, expect, it } from 'vitest';
import { singleTargetDps } from './balance';
import { BASE_FIRE_INTERVAL, CARDS, OVER_MAX, RUN_FLASHOVER, RUN_SPARK, canTake, computeStats, offerCards, usedSlots, type CardId, type Levels } from './cards';
import { COIN_POINTS, RUN_COINS, RUSH_SLOTS, TOUR_BOSS_HP, TOUR_HP, TOUR_SLOTS, WORLDS, cardSlots, newRun, tourFactors, validateRun } from './modes';
import { OVER_PRICE, PRICES, buy, openShop, priceOf, sell, sellValue, swap, swappable, toggleLock } from './shop';
import { SECTION_COINS } from './coins';
import { applyRun, createWorld } from './sim';
import { buildSection } from './waves';
import type { AvatarId } from './save';

const card = (id: CardId) => CARDS.find((c) => c.id === id)!;
const seq = (n: number) => {
  let s = n;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

describe('the run modes\' rules (plan 16)', () => {
  it('adds damage, fire rate and charge in one pool each instead of multiplying them', () => {
    const full: Levels = { fatDrops: 3, stormFront: 1, overDamage: 5, heavyRain: 3, endlessRain: 1, overRate: 5 };
    const camp = computeStats(full, 1);
    const run = computeStats(full, 1, true);
    const base = computeStats({}, 1);
    expect(run.damage / base.damage).toBeCloseTo(1 + 0.45 + 0.6 + 0.2);
    expect(BASE_FIRE_INTERVAL / run.fireInterval).toBeCloseTo(1 + 0.45 + 0.6 + 0.15);
    // the campaigns keep their factors
    expect(camp.damage / base.damage).toBeCloseTo(1.75 * 1.6 * 1.08 ** 5);
    expect(computeStats({ humidAir: 3, overCharge: 5 }, 1, true).chargeRate).toBeCloseTo(1 + 0.45 + 0.25);
    expect(computeStats({ flashover: 1 }, 1, true).jumpKeep).toBe(RUN_FLASHOVER);
    expect(computeStats({ flashover: 1 }, 1).jumpKeep).toBe(1);
    expect(computeStats({ charged: 1 }, 1, true).sparkShare).toBe(RUN_SPARK);
    expect(computeStats({ downdraft: 2 }, 1, true).momentum).toBeLessThan(computeStats({ downdraft: 2 }, 1).momentum);
  });

  it('gives a world of a run the run\'s stats and fewer coins per wave', () => {
    const plain = createWorld(buildSection(2, 'city'), { fatDrops: 3 }, 0, 2, 0, 'rainCloud', 'city');
    const run = applyRun(createWorld(buildSection(2, 'city'), { fatDrops: 3 }, 0, 2, 0, 'rainCloud', 'city'), tourFactors(0, 1));
    expect(run.stats.run).toBe(true);
    expect(run.stats.damage).toBeLessThan(plain.stats.damage);
    expect(run.coinRate / plain.coinRate).toBeCloseTo(RUN_COINS.wave / SECTION_COINS);
  });

  it('has card places: 5 in the tour plus one per beaten boss, then one per lap; 4 in the rush plus one per fight up to 10', () => {
    expect([0, 1, 6].map((at) => cardSlots({ mode: 'tour', round: 1, at }))).toEqual([TOUR_SLOTS, TOUR_SLOTS + 1, TOUR_SLOTS + 6]);
    expect(cardSlots({ mode: 'tour', round: 2, at: 0 })).toBe(TOUR_SLOTS + WORLDS);
    expect(cardSlots({ mode: 'tour', round: 3, at: 5 })).toBe(TOUR_SLOTS + WORLDS + 1);
    expect(cardSlots({ mode: 'rush', round: 1, at: 0 })).toBe(RUSH_SLOTS.start);
    expect(cardSlots({ mode: 'rush', round: 1, at: 3 })).toBe(RUSH_SLOTS.start + 3);
    expect(cardSlots({ mode: 'rush', round: 2, at: 0 })).toBe(RUSH_SLOTS.max);
  });

  it('offers and sells only level-ups once the places are full; Überladung takes no place', () => {
    const levels: Levels = { heavyRain: 1, fatDrops: 1, compact: 1, wetness: 1, haze: 1 };
    expect(usedSlots(levels)).toBe(5);
    expect(canTake(card('downdraft'), levels, 5)).toBe(false);
    expect(canTake(card('downdraft'), levels, 6)).toBe(true);
    expect(canTake(card('heavyRain'), levels, 5)).toBe(true);
    expect(canTake(card('overDamage'), levels, 5)).toBe(true);
    for (let i = 1; i < 30; i++) {
      const offer = offerCards(levels, seq(i), 4, undefined, 'rainCloud', 4, [], true, 5);
      expect(offer.every((c) => c.overcharge || (levels[c.id] ?? 0) > 0)).toBe(true);
    }
    const ctx = { avatar: 'rainCloud' as AvatarId, campaign: 'city' as const, section: 4, overcharge: true, slots: 5, run: true, random: seq(3) };
    const shop = openShop(levels, ['downdraft', null, null, null], ctx);
    // a locked new card stays, but cannot be bought while the places are full
    expect(shop.offers[0]?.id).toBe('downdraft');
    expect(buy(shop, 0, levels, 999, ctx)).toBeNull();
  });

  it('lets Überladung grow by five levels per lap of the tour, also in an old checkpoint (owner, 2026-12-27)', () => {
    const levels: Levels = { overDamage: 5 };
    expect(canTake(card('overDamage'), levels, 5)).toBe(false);
    expect(canTake(card('overDamage'), levels, 5, 10)).toBe(true);
    expect(canTake(card('overCoins'), {}, 5, 10)).toBe(false);
    const lap2 = validateRun({ ...newRun('tour', 'rainCloud'), round: 2, coins: 5, levels: { overDamage: 7 } })!;
    expect(lap2.levels).toEqual({ overDamage: 7 });
    expect(lap2.coins).toBe(5);
  });

  it('fills places nothing else fills with random swap cards: one of the build goes for it (owner, 2026-12-27)', () => {
    const levels: Levels = { heavyRain: 3, fatDrops: 3, compact: card('compact').max, wetness: card('wetness').max, haze: card('haze').max, overDamage: 5, overRate: 5, overCharge: 5 };
    const ctx = { avatar: 'rainCloud' as AvatarId, campaign: 'city' as const, section: 4, overcharge: true, slots: 5, run: true, overMax: 5 };
    const seen = new Set<CardId>();
    for (let n = 1; n < 30; n++) {
      const shop = openShop(levels, [], { ...ctx, random: seq(n) });
      expect(shop.offers.every((c) => !!c && !(levels[c.id] ?? 0) && !c.overcharge)).toBe(true);
      expect(new Set(shop.offers).size).toBe(4);
      for (const c of shop.offers) seen.add(c!.id);
    }
    expect(seen.size).toBeGreaterThan(8);
    const shop = toggleLock(openShop(levels, [], { ...ctx, random: seq(3) }), 0);
    const offer = shop.offers[0]!;
    const price = priceOf(offer, {}, true);
    expect(buy(shop, 0, levels, 999, ctx)).toBeNull();
    const choices = swappable(offer, levels, price, ctx);
    expect(choices.some((c) => c.overcharge)).toBe(false);
    const out = choices[0];
    const r = swap(shop, 0, out.id, levels, price, ctx)!;
    expect(r.coins).toBe(sellValue(out, levels));
    expect(r.levels[out.id]).toBeUndefined();
    expect(r.levels[offer.id]).toBe(1);
    expect(usedSlots(r.levels)).toBe(5);
    // the bought place is sold; a place that was empty all along is not
    expect(r.shop.sold).toEqual([true, false, false, false]);
    // too poor even with the half that comes back, or not a card of the build
    expect(swap(shop, 0, out.id, levels, Math.max(0, price - sellValue(out, levels) - 1), ctx) === null).toBe(sellValue(out, levels) < price);
    expect(swap(shop, 0, 'downdraft', levels, 999, ctx)).toBeNull();
    // campaigns have no swap cards
    expect(swappable(offer, levels, 999, { ...ctx, run: false })).toEqual([]);
  });

  it('makes higher levels dearer, pays back half when a card is sold, and frees its place', () => {
    expect(priceOf(card('fatDrops'), {}, true)).toBe(PRICES.common);
    expect(priceOf(card('fatDrops'), { fatDrops: 1 }, true)).toBe(Math.round(PRICES.common * 1.5));
    expect(priceOf(card('fatDrops'), { fatDrops: 2 }, true)).toBe(PRICES.common * 2);
    expect(priceOf(card('fatDrops'), { fatDrops: 2 })).toBe(PRICES.common);
    const levels: Levels = { fatDrops: 3, heavyRain: 1 };
    expect(sellValue(card('fatDrops'), levels)).toBe(Math.floor((25 + 38 + 50) / 2));
    const r = sell(levels, 'fatDrops', 10)!;
    expect(r.levels).toEqual({ heavyRain: 1 });
    expect(r.coins).toBe(10 + 56);
    expect(sell(levels, 'downdraft', 10)).toBeNull();
    expect(sell({ overDamage: 2 }, 'overDamage', 10)).toBeNull();
  });

  it('caps Überladung at five levels, no longer offers Glanz, and pays back what an old checkpoint held beyond', () => {
    expect(card('overDamage').max).toBe(OVER_MAX);
    const all: Levels = {};
    for (const c of CARDS) if (!c.overcharge) all[c.id] = c.max;
    for (let i = 1; i < 20; i++) expect(offerCards(all, seq(i), 4, undefined, 'rainCloud', 5, [], true).some((c) => c.id === 'overCoins')).toBe(false);
    const old = validateRun({ ...newRun('tour', 'rainCloud'), coins: 5, levels: { overDamage: 7, overCoins: 2 } })!;
    expect(old.levels).toEqual({ overDamage: 5 });
    const refund = Math.round(OVER_PRICE * 1.25 ** 5) + Math.round(OVER_PRICE * 1.25 ** 6) + OVER_PRICE + Math.round(OVER_PRICE * 1.25);
    expect(old.coins).toBe(5 + refund);
    expect(COIN_POINTS).toBeGreaterThan(0);
  });

  it('makes Storm Front worth more than two levels of Wucht, which cost about the same and have no drawback', () => {
    const damage = (l: Levels) => computeStats(l, 1, true).damage;
    expect(damage({ stormFront: 1 })).toBeGreaterThan(damage({ fatDrops: 2 }) * 1.2);
  });

  it('keeps a bot build\'s boss damage per boss hit point within a band along lap 1 of the tour', () => {
    // what a sensible bot buys with a lap's coins (about 300 per world), within the places
    const order: CardId[] = ['heavyRain', 'fatDrops', 'spray', 'heavyRain', 'fatDrops', 'charged', 'soakedThrough', 'heavyRain', 'fatDrops', 'downdraft', 'heatLightning', 'downdraft', 'heatLightning', 'stormFront', 'endlessRain', 'overDamage', 'overRate', 'overDamage', 'overRate'];
    const buildFor = (budget: number, slots: number) => {
      const l: Levels = {};
      for (const id of order) {
        if (!canTake(card(id), l, slots)) continue;
        const p = priceOf(card(id), l, true);
        if (budget < p) break;
        budget -= p;
        l[id] = (l[id] ?? 0) + 1;
      }
      return l;
    };
    const ratio = (k: number) => singleTargetDps('rainCloud', buildFor(300 * (k + 1), cardSlots({ mode: 'tour', round: 1, at: k })), 250, 4, true) / TOUR_BOSS_HP[k];
    const first = ratio(0);
    for (const k of [2, 4, 6]) {
      const r = ratio(k) / first;
      expect(r).toBeGreaterThan(0.75);
      // 2 until 2026-12-28: Storm Front's +60 % lifts world 5, where it meets Endless Low, to 2.05 (owner: the card was too weak)
      expect(r).toBeLessThan(2.1);
    }
    expect(TOUR_HP[6]).toBeGreaterThan(TOUR_BOSS_HP[6]);
  });
});
