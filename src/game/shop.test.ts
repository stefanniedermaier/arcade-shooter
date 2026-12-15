import { describe, expect, it } from 'vitest';
import { CARDS, type Levels } from './cards';
import { COIN_LIFE, COLLECT_R, ELITE_COINS, FIRST_SECTION_COINS, MAGNET_R, SECTION_COINS, coinPoints, coinRate, coinWorth } from './coins';
import { CAMPAIGNS } from './campaigns';
import { ENEMY_DEFS } from './enemies';
import { createWorld, step, type Enemy } from './sim';
import { makeEnemy } from './spawn';
import { PRICES, REROLL_BASE, SHOP_SIZE, buy, keptCards, openShop, priceOf, reroll, rerollCost, toggleLock, type ShopContext } from './shop';
import { SECTION_LENGTHS, buildSection } from './waves';

const ctx: ShopContext = { avatar: 'rainCloud', campaign: 'city', section: 2, random: () => 0.37 };
const idle = { dx: 0, dy: 0 };

describe('the shop (plan 02 §9)', () => {
  it('offers 4 different cards, priced by rarity', () => {
    const shop = openShop({}, [], ctx);
    expect(shop.offers).toHaveLength(SHOP_SIZE);
    expect(new Set(shop.offers.map((c) => c!.id)).size).toBe(SHOP_SIZE);
    expect(PRICES.common).toBeLessThan(PRICES.rare);
    expect(PRICES.rare).toBeLessThan(PRICES.epic);
    for (const c of shop.offers) expect(priceOf(c!)).toBe(PRICES[c!.rarity]);
  });

  it('several cards can be bought while the coins reach; a bought place is sold out', () => {
    const shop = openShop({}, [], ctx);
    const total = shop.offers.reduce((s, c) => s + priceOf(c!), 0);
    let state = { shop, levels: {} as Levels, coins: total };
    for (let i = 0; i < SHOP_SIZE; i++) {
      const r = buy(state.shop, i, state.levels, state.coins)!;
      expect(r).not.toBeNull();
      state = r;
    }
    expect(state.coins).toBe(0);
    expect(state.shop.offers.every((c) => c === null)).toBe(true);
    expect(Object.keys(state.levels)).toHaveLength(SHOP_SIZE);
    expect(buy(state.shop, 0, state.levels, 999)).toBeNull();
    // too dear
    const fresh = openShop({}, [], ctx);
    expect(buy(fresh, 0, {}, priceOf(fresh.offers[0]!) - 1)).toBeNull();
  });

  it('a shop bought empty fills itself again with 4 new offers, for free and without counting as a reroll', () => {
    const shop = openShop({}, [], ctx);
    let state = { shop, levels: {} as Levels, coins: 999, refilled: false };
    for (let i = 0; i < SHOP_SIZE; i++) {
      expect(state.refilled).toBe(false);
      state = buy(state.shop, i, state.levels, state.coins, ctx)!;
    }
    expect(state.refilled).toBe(true);
    expect(state.coins).toBe(999 - shop.offers.reduce((s, c) => s + priceOf(c!), 0));
    expect(state.shop.offers.every((c) => c !== null)).toBe(true);
    expect(new Set(state.shop.offers.map((c) => c!.id)).size).toBe(SHOP_SIZE);
    expect(state.shop.locked.some((l) => l)).toBe(false);
    expect(state.shop.rerolls).toBe(0);
    // none of the new offers is a card at its maximum
    for (const c of state.shop.offers) expect(state.levels[c!.id] ?? 0).toBeLessThan(c!.max);
  });

  it('a reroll costs 1.5× the one before within a shop, and keeps the locked offers', () => {
    expect([0, 1, 2, 3].map(rerollCost)).toEqual([REROLL_BASE, 12, 18, 27]);
    let shop = toggleLock(openShop({}, [], { ...ctx, random: Math.random }), 1);
    const locked = shop.offers[1]!;
    let coins = 100;
    for (let n = 0; n < 3; n++) {
      const r = reroll(shop, {}, coins, { ...ctx, random: Math.random })!;
      expect(r.coins).toBe(coins - rerollCost(n));
      ({ shop, coins } = r);
      expect(shop.offers[1]).toBe(locked);
      expect(shop.locked[1]).toBe(true);
      expect(new Set(shop.offers.map((c) => c!.id)).size).toBe(SHOP_SIZE);
    }
    expect(reroll(shop, {}, rerollCost(3) - 1, ctx)).toBeNull();
    // the next shop starts cheap again and opens with the locked card in its old place (2026-12-12)
    const next = openShop({}, keptCards(shop), ctx);
    expect(next.rerolls).toBe(0);
    expect(next.offers[1]).toBe(locked);
    expect(next.locked).toEqual([false, true, false, false]);
    expect(new Set(next.offers.map((c) => c!.id)).size).toBe(SHOP_SIZE);
  });

  it('a locked card that reached its maximum is not kept', () => {
    const card = CARDS.find((c) => c.id === 'aftershower')!;
    const next = openShop({ aftershower: card.max }, ['aftershower'], ctx);
    expect(next.offers.some((c) => c?.id === 'aftershower')).toBe(false);
  });

  it('a new projectile type cannot be bought once the slots are full, even from the same shop (2026-12-12)', () => {
    const card = (id: string) => CARDS.find((c) => c.id === id)!;
    const shop = { offers: [card('snowFlurry'), card('hailShower'), card('whirlwind'), card('heavyRain')], locked: [false, false, false, false], rerolls: 0 };
    const first = buy(shop, 0, {}, 999)!;
    const second = buy(first.shop, 1, first.levels, first.coins)!;
    expect(second).not.toBeNull();
    // two types owned: the third one stays on offer but cannot be bought
    expect(buy(second.shop, 2, second.levels, second.coins)).toBeNull();
    expect(buy(second.shop, 3, second.levels, second.coins)).not.toBeNull();
    // a level-up of an owned type still can, and Weather Front opens a third slot
    expect(buy({ ...shop, offers: [card('snowFlurry'), null, null, null] }, 0, second.levels, 999)).not.toBeNull();
    expect(buy(second.shop, 2, { ...second.levels, weatherFront: 1 }, second.coins)).not.toBeNull();
  });

  it('a locked projectile type stays while the slots are full: on offer and locked, but not for sale (2026-12-15)', () => {
    const full: Levels = { snowFlurry: 1, hailShower: 1 };
    const next = openShop(full, ['whirlwind', 'snowFlurry'], ctx);
    expect(next.offers[0]?.id).toBe('whirlwind');
    expect(next.locked[0]).toBe(true);
    expect(next.offers.find((c) => c?.id === 'snowFlurry')).toBeDefined();
    expect(buy(next, 0, full, 999)).toBeNull();
    // Weather Front opens a third slot: now it can be bought
    expect(buy(next, 0, { ...full, weatherFront: 1 }, 999)).not.toBeNull();
    const shop = openShop({}, ['whirlwind'], ctx);
    expect(shop.locked[0]).toBe(true);
    const r = reroll(shop, full, 99, ctx)!;
    expect(r.shop.offers[0]?.id).toBe('whirlwind');
    // the rerolled places still bring no new projectile type
    for (const c of r.shop.offers.slice(1)) if (c?.projectile) expect(full[c.id]).toBe(1);
  });

  it('before the boss the shop holds an epic card', () => {
    for (let i = 0; i < 20; i++) expect(openShop({}, [], { ...ctx, section: 6, guarantee: 'epic', random: Math.random }).offers.some((c) => c!.rarity === 'epic')).toBe(true);
  });
});

describe('coins (plan 02 §9)', () => {
  it('section 1 is worth FIRST_SECTION_COINS', () => {
    const script = buildSection(1);
    const points = script.reduce((sum, x) => sum + coinWorth(x.kind), 0);
    expect(points * coinRate(script, 1)).toBeCloseTo(FIRST_SECTION_COINS);
    expect(FIRST_SECTION_COINS).toBeGreaterThan(SECTION_COINS);
  });

  it('a section is worth SECTION_COINS whatever its enemies', () => {
    for (const campaign of CAMPAIGNS) for (const n of [1, 5]) {
      const script = buildSection(n, campaign);
      const points = script.reduce((sum, sp) => sum + coinWorth(sp.kind), 0);
      expect(points * coinRate(script)).toBeCloseTo(SECTION_COINS);
    }
    expect(coinRate([])).toBe(0);
  });

  it('counts the pieces an enemy splits into: a fertiliser sack is worth its three pellets too', () => {
    expect(coinWorth('fertiliserSack')).toBe(coinPoints('fertiliserSack') + 3 * coinPoints('pellet'));
    expect(coinWorth('snowballBig')).toBe(coinPoints('snowballBig') + 2 * coinPoints('snowball'));
    expect(coinWorth('smogPuff')).toBe(coinPoints('smogPuff'));
  });

  it('every campaign\'s first section pays the same when everything is shot down (the prairie paid a third more)', () => {
    for (const c of CAMPAIGNS) {
      const w = createWorld(buildSection(1, c), {}, 0, 1, 0, 'rainCloud', c);
      w.invulnerable = 1e9;
      w.stats.damage = 100;
      w.stats.pierce = 20;
      let s = 1;
      w.rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const seen = new Set<object>();
      let dropped = 0;
      for (let i = 0; i < (SECTION_LENGTHS[0] + 30) * 60 && w.status === 'playing'; i++) {
        // a bot that keeps under the nearest enemy, with drops strong enough to down everything
        let t: Enemy | undefined;
        for (const e of w.enemies) if (e.hp > 0 && e.y >= w.player.y && !ENEMY_DEFS[e.kind].flower && (!t || e.y < t.y)) t = e;
        const dx = t ? Math.max(-4, Math.min(4, t.x - w.player.x)) : 0;
        step(w, 1 / 60, { dx: dx / w.stats.move, dy: (110 - w.player.y) / w.stats.move });
        for (const d of w.coinDrops) if (!seen.has(d)) {
          seen.add(d);
          dropped += d.value;
        }
      }
      expect(w.status, c).toBe('cleared');
      expect(dropped, c).toBeGreaterThanOrEqual(FIRST_SECTION_COINS - 6);
      expect(dropped, c).toBeLessThanOrEqual(FIRST_SECTION_COINS + 1);
    }
  });

  it('defeated enemies drop coins that drift up and fly to the cloud within the magnet radius', () => {
    const w = createWorld(buildSection(1, 'city'), {}, 0, 1);
    w.fireCooldown = 1e9;
    w.rand = () => 0.5;
    w.coinDrops.push({ x: w.player.x, y: w.player.y + MAGNET_R - 5, vx: 0, vy: 0, value: 3, age: 0 });
    w.coinDrops.push({ x: w.player.x + 150, y: 400, vx: 0, vy: 0, value: 1, age: 0 });
    for (let i = 0; i < 60; i++) step(w, 1 / 60, idle);
    expect(w.coins).toBe(3);
    // the far coin rose, it was not pulled
    expect(w.coinDrops).toHaveLength(1);
    expect(w.coinDrops[0].y).toBeLessThan(400);
    expect(Math.abs(w.coinDrops[0].x - (w.player.x + 150))).toBeLessThan(1);
    expect(COLLECT_R).toBeLessThan(MAGNET_R);
  });

  it('a coin once caught by the magnet always reaches the cloud, even when the cloud flees and the coin is old', () => {
    const w = createWorld(buildSection(1, 'city'), {}, 0, 1);
    w.fireCooldown = 1e9;
    // flying past the cloud's edge: one step inside the magnet radius catches it
    w.coinDrops.push({ x: w.player.x + MAGNET_R - 2, y: w.player.y, vx: 300, vy: -200, value: 2, age: COIN_LIFE - 0.05 });
    step(w, 1 / 60, idle);
    expect(w.coinDrops[0].caught).toBe(true);
    // the cloud runs away from it: the coin follows straight on and is collected
    for (let i = 0; i < 120 && w.coins === 0; i++) step(w, 1 / 60, { dx: -1, dy: 0 });
    expect(w.coins).toBe(2);
    expect(w.coinDrops).toHaveLength(0);
  });

  it('an elite drops a pile, and the coins carry no further than the run', () => {
    const w = createWorld([], {}, 0, 1);
    const e = makeEnemy('oilDrop', 180, 400);
    e.hp = 1;
    w.enemies.push(e);
    w.shots.push({ x: 180, y: 400, vx: 0, vy: 0, r: 3, dmg: 10, pierce: 0, hit: new Set() });
    step(w, 0.001, idle);
    expect(w.coinDrops.reduce((s, c) => s + c.value, 0)).toBe(ELITE_COINS);
    expect(SECTION_COINS).toBeGreaterThan(PRICES.common);
  });
});
