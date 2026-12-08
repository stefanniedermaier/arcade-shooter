import { beforeEach, describe, expect, it } from 'vitest';
import { FIELD_H } from './field';
import { buy, openShop, reroll, rerollCost } from './shop';
import { createLog, exportLog, HISTORY_KEY, loadLogs, logBuy, logReroll, logShopLeave, logShopOpen, saveLog, summarize, type RunLog } from './runStats';
import { createWorld, makeEnemy, step, type World } from './sim';
import { buildSection } from './waves';

const idle = { dx: 0, dy: 0 };

function logged(w: World): RunLog {
  w.log = createLog({ version: 'test', campaign: 'city', avatar: 'rainCloud', startSection: w.section, bossTest: false, god: false, charged: false, levels: w.levels });
  return w.log;
}

/** A world with one enemy right below the cloud and no script: the cloud's drops hit it. */
function duel(kind: Parameters<typeof makeEnemy>[0] = 'smogPuff') {
  const w = createWorld([]);
  w.rand = () => 0.5;
  w.length = Infinity;
  const e = makeEnemy(kind, w.player.x, w.player.y + 120);
  w.enemies.push(e);
  return { w, e, log: logged(w) };
}

describe('playtest statistics (plan 09 §13)', () => {
  it('a normal run carries no log', () => {
    const w = createWorld(buildSection(1));
    for (let i = 0; i < 200; i++) step(w, 1 / 60, idle);
    expect(w.log).toBeUndefined();
  });

  it('counts the damage of drops, a kill and the lifetime from first being visible', () => {
    const { w, e, log } = duel();
    e.hp = 3;
    const born = w.time;
    for (let i = 0; i < 600 && e.hp > 0; i++) {
      e.y = w.player.y + 120; // hold it in place
      step(w, 1 / 60, idle);
    }
    step(w, 1 / 60, idle);
    const drop = log.sources.drop!;
    expect(drop.hits).toBeGreaterThan(0);
    expect(drop.damage).toBeCloseTo(3); // overkill not counted
    expect(drop.rolled).toBeGreaterThanOrEqual(drop.damage);
    const s = log.enemies.smogPuff!;
    expect(s).toMatchObject({ spawned: 1, killed: 1, escaped: 0 });
    expect(s.damageTaken).toBeCloseTo(3);
    expect(s.lifeKilled).toBeGreaterThan(0);
    expect(s.lifeKilled).toBeLessThanOrEqual(w.time - born + 1e-9);
  });

  it('an enemy that leaves the field alive escaped', () => {
    const { w, e, log } = duel();
    e.hp = 1e9;
    w.player.x = 20;
    e.x = 300;
    step(w, 1 / 60, idle);
    e.y = -e.r - 20;
    step(w, 1 / 60, idle);
    expect(log.enemies.smogPuff).toMatchObject({ spawned: 1, killed: 0, escaped: 1 });
    expect(log.enemies.smogPuff!.lifeEscaped).toBeGreaterThan(0);
  });

  it('an enemy below the field has no lifetime yet', () => {
    const { w, e, log } = duel();
    e.y = FIELD_H + 200;
    step(w, 1 / 60, idle);
    expect(e.seenAt).toBeUndefined();
    expect(log.enemies.smogPuff!.spawned).toBe(1);
  });

  it('records the death cause and closes the section', () => {
    const { w, e, log } = duel('exhaustDrone');
    e.x = w.player.x;
    e.y = w.player.y;
    w.invulnerable = 0;
    step(w, 1 / 60, idle);
    expect(w.status).toBe('dead');
    expect(log.death?.cause).toBe('contact:exhaustDrone');
    expect(log.result).toBe('dead');
    expect(log.sections).toHaveLength(1);
    expect(log.sections[0]).toMatchObject({ section: 1, result: 'dead' });
    expect(log.time).toBeCloseTo(w.time);
  });

  it('names the enemy kind whose shot ended the run', () => {
    const { w, e, log } = duel('exhaustDrone');
    e.y = FIELD_H + 200;
    w.invulnerable = 0;
    w.enemyShots.push({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, r: 5, from: 'plasticBottle' });
    step(w, 1 / 60, idle);
    expect(log.death?.cause).toBe('shot:plasticBottle');
  });

  it('counts droplets of a card apart from the drizzle', () => {
    const { w, e, log } = duel();
    e.hp = 1e9;
    w.fireCooldown = 99;
    w.shots.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: 3, dmg: 5, pierce: 0, hit: new Set(), kind: 'mist', life: 0.5, src: 'sunshower' });
    step(w, 1 / 60, idle);
    expect(log.sources.sunshower?.hits).toBe(1);
    expect(log.sources.mist).toBeUndefined();
  });

  it('summarizes DPS, shares and average lifetimes', () => {
    const log = createLog({ version: 'test', campaign: 'city', avatar: 'rainCloud', startSection: 1, bossTest: false, god: false, charged: false, levels: {} });
    log.time = 10;
    log.sources.drop = { damage: 30, rolled: 40, hits: 20, empty: 5, ice: 0, boss: 0 };
    log.sources.bolt = { damage: 10, rolled: 10, hits: 2, empty: 0, ice: 0, boss: 0 };
    log.enemies.smogPuff = { spawned: 4, killed: 2, saved: 0, escaped: 2, lifeKilled: 6, lifeEscaped: 10, damageTaken: 40 };
    const s = summarize(log);
    expect(s.dps).toBe(4);
    expect(s.sources[0]).toMatchObject({ id: 'drop', dps: 3, share: 0.75, emptyShare: 0.25, perHit: 2, overkill: 10 });
    expect(s.enemies[0]).toMatchObject({ id: 'smogPuff', avgLifeKilled: 3, avgLifeEscaped: 5, killRate: 0.5 });
  });

  it('records a shop visit: purchases, rerolls, locks and coins', () => {
    const log = createLog({ version: 'test', campaign: 'city', avatar: 'rainCloud', startSection: 1, bossTest: false, god: false, charged: false, levels: {} });
    const ctx = { avatar: 'rainCloud' as const, campaign: 'city' as const, section: 2, random: () => 0.3 };
    let shop = openShop({}, [], ctx);
    let coins = 200;
    logShopOpen(log, 1, coins);
    const card = shop.offers[0]!;
    const b = buy(shop, 0, {}, coins)!;
    logBuy(log, card, coins - b.coins, b.levels[card.id]!);
    shop = b.shop;
    coins = b.coins;
    const r = reroll(shop, b.levels, coins, ctx)!;
    expect(coins - r.coins).toBe(rerollCost(0));
    logReroll(log, coins - r.coins);
    coins = r.coins;
    logShopLeave(log, [], coins);
    expect(log.shops[0]).toMatchObject({ after: 1, coinsBefore: 200, coinsAfter: coins, rerolls: 1, rerollCoins: rerollCost(0) });
    expect(log.shops[0].bought).toEqual([{ id: card.id, rarity: card.rarity, price: 200 - b.coins, level: 1 }]);
    expect(log.coins.spent).toBe(200 - coins);
    expect(summarize(log).bought).toHaveLength(1);
  });

  it('values a card from the moment it was bought', () => {
    const log = createLog({ version: 'test', campaign: 'city', avatar: 'rainCloud', startSection: 1, bossTest: false, god: false, charged: false, levels: { fatDrops: 1 } });
    log.time = 40;
    logShopOpen(log, 1, 60);
    logBuy(log, { id: 'heatStorm', rarity: 'rare' }, 40, 1);
    log.time = 100;
    log.levels = { fatDrops: 1, heatStorm: 1 };
    log.sources.blast = { damage: 300, rolled: 300, hits: 30, empty: 0, ice: 0, boss: 0 };
    const cards = summarize(log).cards;
    expect(cards.find((c) => c.id === 'heatStorm')).toMatchObject({ since: 40, held: 60, damage: 300, dps: 5 });
    expect(cards.find((c) => c.id === 'fatDrops')).toMatchObject({ since: 0, held: 100, damage: null, dps: null });
  });

  it('lightning belongs to no card on the thundercell', () => {
    const log = createLog({ version: 'test', campaign: 'city', avatar: 'thundercell', startSection: 1, bossTest: false, god: false, charged: false, levels: { heatLightning: 1 } });
    log.time = 10;
    log.sources.bolt = { damage: 100, rolled: 100, hits: 10, empty: 0, ice: 0, boss: 0 };
    expect(summarize(log).cards[0]).toMatchObject({ id: 'heatLightning', damage: null });
  });

  describe('kept runs', () => {
    beforeEach(() => localStorage.clear());

    it('keeps the last 20 runs without the running section', () => {
      const log = createLog({ version: 'test', campaign: 'city', avatar: 'rainCloud', startSection: 1, bossTest: false, god: false, charged: false, levels: {} });
      log._section = { damage: 1, kills: 0, coins: 0 };
      for (let i = 0; i < 25; i++) saveLog(log);
      const runs = loadLogs();
      expect(runs).toHaveLength(20);
      expect(runs[0]).not.toHaveProperty('_section');
      expect(runs[0]).toHaveProperty('summary');
      expect(exportLog(log)).not.toHaveProperty('_section');
    });

    it('survives broken storage', () => {
      localStorage.setItem(HISTORY_KEY, '{broken');
      expect(loadLogs()).toEqual([]);
    });
  });
});
