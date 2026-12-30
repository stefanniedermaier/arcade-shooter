import { describe, expect, it } from 'vitest';
import { CAMPAIGN_CARDS, collected } from './achievements';
import { bossZones } from './boss';
import { CAMPAIGNS } from './campaigns';
import { CARDS, CLOSE_CALL, LOW_PASS, OVERVOLTAGE, cardsFor, computeStats, offerCards, type CardId, type Levels } from './cards';
import { BOUNTY, BOUNTY_ELITE, ELITE_COINS, dropCoins } from './coins';
import { ENEMY_DEFS } from './enemies';
import { ALL_AVATARS, emptySave, type AvatarId } from './save';
import { openShop } from './shop';
import { activateSpecial, createBossWorld, createWorld, makeEnemy, riskFactor, step, type World } from './sim';
import { buildSection } from './waves';

const DT = 1 / 60;
const STILL = { dx: 0, dy: 0 };
/** A world without spawns that lasts, with a harmless target far down so that it does not end. */
function world(levels: Levels, avatar: AvatarId = 'rainCloud'): World {
  const w = createWorld([], levels, 0, 2, 0, avatar);
  w.length = 1e9;
  w.rand = () => 0.5;
  return w;
}
const run = (w: World, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) step(w, DT, STILL); };
const passing = (w: World, off: number) => w.enemyShots.push({ x: w.player.x + w.player.r + off, y: w.player.y, vx: 0, vy: 0, r: 4 });

describe('Close Call', () => {
  it('counts each near miss once, up to its cap, and forgets them all some seconds after the last one', () => {
    const w = world({ closeCall: 1 });
    w.fireCooldown = 1e9;
    passing(w, 18);
    run(w, 0.5);
    expect(w.close.n).toBe(1);
    expect(riskFactor(w, 180, 600, 10)).toBeCloseTo(1 + CLOSE_CALL.step);
    w.enemyShots = [];
    for (let i = 0; i < 20; i++) passing(w, 18);
    run(w, DT);
    expect(w.close.n).toBe(CLOSE_CALL.max);
    w.enemyShots = [];
    run(w, CLOSE_CALL.time - 0.2);
    expect(w.close.n).toBe(CLOSE_CALL.max);
    run(w, 0.4);
    expect(w.close.n).toBe(0);
  });

  it('does not count shots further away, and nothing without the card', () => {
    const far = world({ closeCall: 1 });
    passing(far, 60);
    run(far, 0.1);
    expect(far.close.n).toBe(0);
    const none = world({});
    passing(none, 18);
    run(none, 0.1);
    expect(none.close.n).toBe(0);
  });
});

describe('Low Pass', () => {
  it('hits what touches the circle harder and everything beyond a little less, bosses too', () => {
    const w = world({ lowPass: 1 });
    const { x, y } = w.player;
    expect(riskFactor(w, x, y + LOW_PASS.reach + 9, 10)).toBeCloseTo(1.6);
    expect(riskFactor(w, x, y + LOW_PASS.reach + 11, 10)).toBeCloseTo(0.9);
    const loss = (levels: Levels) => {
      const b = createBossWorld(levels, 0, 0, 'rainCloud', 'city');
      b.rand = () => 0;
      b.fireCooldown = 1e9;
      const z = bossZones(b.boss!)[0];
      const before = b.boss!.core.hp;
      b.shots.push({ x: z.x, y: z.y, vx: 0, vy: 0, r: 4, dmg: 300, pierce: 0, hit: new Set() });
      step(b, DT, STILL);
      return before - b.boss!.core.hp;
    };
    expect(loss({ lowPass: 1 })).toBeCloseTo(0.9 * loss({}));
  });

  it('adds to Storm Front instead of multiplying with it', () => {
    const w = world({ lowPass: 1, closeCall: 1, stormFront: 1 });
    w.close.n = CLOSE_CALL.max;
    const near = riskFactor(w, w.player.x, w.player.y + 50, 10) * w.stats.damageCards;
    expect(near).toBeCloseTo(1 + 0.6 + 0.6 + 0.5);
    // the run modes: one pool with every damage card
    w.stats = computeStats({ fatDrops: 2, stormFront: 1 }, 1, true);
    expect(riskFactor(w, w.player.x, w.player.y + 50, 10) * w.stats.damageCards).toBeCloseTo(1 + 0.3 + 0.6 + 0.6 + 0.5);
  });
});

describe('Overvoltage', () => {
  const full = (avatar: AvatarId = 'rainCloud', more: Levels = {}) => {
    const w = world({ overvoltage: 1, ...more }, avatar);
    w.special.charge = 1 + (more.secondCell ?? 0);
    const e = makeEnemy('oilDrop', 40, 600);
    e.hp = 1e9;
    w.enemies.push(e);
    w.invulnerable = 1e9;
    return w;
  };
  it('charges faster', () => {
    expect(computeStats({ overvoltage: 1 }).chargeRate).toBeCloseTo(1 + OVERVOLTAGE.charge);
    expect(computeStats({ overvoltage: 1, humidAir: 1 }, 1, true).chargeRate).toBeCloseTo(1.75);
  });

  it('blows when a full special waits too long', () => {
    const w = full();
    run(w, OVERVOLTAGE.hold - 0.1);
    expect(w.special.charge).toBe(1);
    run(w, 0.2);
    expect(w.special.charge).toBeLessThan(0.05);
    expect(w.over.short).toBeGreaterThan(OVERVOLTAGE.short - 0.2);
  });

  it('does not blow when it is used, with one of two charges, or while nothing is there to use it on', () => {
    const used = full();
    run(used, OVERVOLTAGE.hold - 0.5);
    expect(activateSpecial(used)).toBe(true);
    run(used, 2);
    expect(used.over).toEqual({ full: 0, short: 0 });
    const half = full('rainCloud', { secondCell: 1 });
    half.special.charge = 1;
    run(half, OVERVOLTAGE.hold + 1);
    expect(half.over.short).toBe(0);
    const empty = full();
    empty.enemies = [];
    run(empty, OVERVOLTAGE.hold + 2);
    expect(empty.special.charge).toBe(1);
  });

  it.each(ALL_AVATARS.filter((a) => a !== 'mammatusCloud'))('stops every attack of %s for a moment', (avatar) => {
    const w = full(avatar, { heatLightning: 1 });
    const e = w.enemies[0];
    const hold = () => { e.x = w.player.x; e.y = w.player.y + 90; };
    for (let i = 0; i < 120; i++) { hold(); step(w, DT, STILL); }
    expect(e.hp).toBeLessThan(1e9);
    w.over.full = OVERVOLTAGE.hold;
    w.special.charge = 1;
    hold();
    step(w, DT, STILL);
    expect(w.over.short).toBeGreaterThan(0);
    // what was in the air already still lands
    w.shots = [];
    w.rings = [];
    // what the enemy caught before (Schliff, Zersetzt) may still work
    e.scour = 0;
    const hp = e.hp;
    for (let i = 0; i < 90; i++) { hold(); step(w, DT, STILL); }
    expect(e.hp).toBe(hp);
    for (let i = 0; i < 240; i++) { hold(); step(w, DT, STILL); }
    expect(e.hp).toBeLessThan(hp);
  });

  it('never meets Endless Low or the mammatus cloud', () => {
    const offered = (levels: Levels, avatar: AvatarId, id: CardId) => Array.from({ length: 400 }, () => offerCards(levels, Math.random, 4, undefined, avatar)).some((o) => o.some((c) => c.id === id));
    expect(offered({}, 'rainCloud', 'overvoltage')).toBe(true);
    expect(offered({ endlessRain: 1 }, 'rainCloud', 'overvoltage')).toBe(false);
    expect(offered({ overvoltage: 1 }, 'rainCloud', 'endlessRain')).toBe(false);
    expect(cardsFor('mammatusCloud').some((c) => c.id === 'overvoltage')).toBe(false);
  });
});

describe('Bounty', () => {
  it.each(CAMPAIGNS)('sends two more elites in every wave of %s', (campaign) => {
    for (const n of [2, 3, 4, 5]) {
      const script = buildSection(n, campaign);
      const w = createWorld(script, { bounty: 1 }, 0, n, 0, 'rainCloud', campaign);
      const more = w.script.filter((s) => s.bounty);
      expect(more.map((s) => s.kind)).toEqual([BOUNTY_ELITE[campaign], BOUNTY_ELITE[campaign]]);
      expect(ENEMY_DEFS[more[0].kind].elite).toBe(true);
      expect(w.script).toHaveLength(script.length + 2);
      expect(w.script.every((s, i) => i === 0 || s.t >= w.script[i - 1].t)).toBe(true);
      // the wave's own coins stay what they were
      expect(w.coinRate).toBe(createWorld(script, {}, 0, n, 0, 'rainCloud', campaign).coinRate);
    }
    expect(createWorld([], { bounty: 1 }).script).toEqual([]);
  });

  it('pays twice the usual pile', () => {
    const w = createWorld(buildSection(2), { bounty: 1 }, 0, 2);
    w.coinRate = 0;
    dropCoins(w, { ...makeEnemy('oilDrop', 180, 300), bounty: true });
    expect(w.coinDrops.reduce((s, c) => s + c.value, 0)).toBe(ELITE_COINS * BOUNTY.coins);
    // the enemy keeps its mark on the way from the script to the field
    run(w, w.script.find((s) => s.bounty)!.t + 0.1 - w.time);
    expect(w.status === 'dead' || w.enemies.some((e) => e.bounty)).toBe(true);
  });

  it('is not offered where no wave follows; a locked one stays', () => {
    const ctx = { avatar: 'rainCloud' as const, campaign: 'city' as const, section: 5 };
    const has = (barred: CardId[]) => Array.from({ length: 400 }, () => openShop({}, [], { ...ctx, barred })).some((s) => s.offers.some((c) => c?.id === 'bounty'));
    expect(has([])).toBe(true);
    expect(has(['bounty'])).toBe(false);
    expect(openShop({}, ['bounty'], { ...ctx, barred: ['bounty'] }).offers[0]?.id).toBe('bounty');
  });
});

describe('risk cards', () => {
  it('lets the explosion of Heat Storm grow with the damage cards', () => {
    const blast = (levels: Levels) => {
      const w = world({ heatStorm: 1, ...levels });
      w.fireCooldown = 1e9;
      const [a, b] = [makeEnemy('oilDrop', 180, 300), makeEnemy('oilDrop', 200, 300)];
      a.hp = 1;
      b.hp = 1000;
      w.enemies.push(a, b);
      w.shots.push({ x: 180, y: 300, vx: 0, vy: 0, r: 20, dmg: 10, pierce: 0, hit: new Set([b]) });
      step(w, DT, STILL);
      return 1000 - b.hp;
    };
    expect(blast({})).toBeCloseTo(10);
    expect(blast({ fatDrops: 2 })).toBeCloseTo(15);
  });

  it('only counts the new ones towards Full Deck, so no cloud gets harder to unlock', () => {
    const late: CardId[] = ['closeCall', 'lowPass', 'overvoltage', 'bounty'];
    for (const id of late) {
      expect(CARDS.find((c) => c.id === id)?.category).toBe('risk');
      expect(CAMPAIGN_CARDS).not.toContain(id);
      expect(collected('card', id, emptySave())?.ach).toBe('fullDeck');
    }
  });
});
